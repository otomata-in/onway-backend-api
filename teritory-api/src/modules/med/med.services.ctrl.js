const prisma = require('../../config/prisma');
const ApiResponse = require('../../utils/ApiResponse');
const ApiError = require('../../utils/ApiError');
const { haversineDistanceKm } = require('../../utils/geo');
const { notify, notifyMany } = require('../notifications/notifications.service');
const {
  MED_ORDER_TYPES,
  MED_ORDER_STATUSES,
  BLOOD_GROUPS,
  BLOOD_COMPATIBLE_DONORS,
  SAFE_USER_SELECT,
  parseCoords,
  parseGeoQuery,
  parseNumber,
  parseRequiredString,
  parseOptionalString,
  parseBooleanFlag,
  parseEnum,
  parseDateYYYYMMDD,
  parseTransportMode,
  parseStringArray,
  parseJsonArray,
  parseOptionalDate,
  emitMedEvent,
} = require('./med.validation');
const { computeMultiModalEta, etaForTransport } = require('./med.etaService');
const { resolveOwnedFacility } = require('./med.controller');

// ─── LAB TESTS & SERVICE ORDERS (PHARMACY RX / LAB / HOME CARE) ──────

const searchLabTests = async (req, res, next) => {
  try {
    const geo = parseGeoQuery(req.query, 15);
    const transport = parseTransportMode(req.query.transport, '2W');
    const q = parseOptionalString(req.query.q, 'q', { defaultValue: '' });
    const category = parseOptionalString(req.query.category, 'category');
    const homeCollection = parseBooleanFlag(req.query.homeCollection, false);

    const where = {};
    if (q) {
      where.OR = [
        { testName: { contains: q, mode: 'insensitive' } },
        { category: { contains: q, mode: 'insensitive' } },
      ];
    }
    if (category) {
      where.category = { equals: category, mode: 'insensitive' };
    }
    if (homeCollection) {
      where.homeCollectionAvailable = true;
    }
    if (geo.hasCoords) {
      where.facility = {
        lat: { gte: geo.box.minLat, lte: geo.box.maxLat },
        lng: { gte: geo.box.minLng, lte: geo.box.maxLng },
      };
    }

    const rawTests = await prisma.diagnosticTestCatalog.findMany({
      where,
      include: {
        facility: {
          select: {
            id: true,
            name: true,
            facilityType: true,
            locality: true,
            address: true,
            phone: true,
            timezone: true,
            lat: true,
            lng: true,
            rating: true,
            homeVisitSupported: true,
            is24x7: true,
          },
        },
      },
      take: 200,
    });

    const tests = rawTests
      .map((test) => {
        if (!geo.hasCoords) {
          return { ...test, distanceKm: null, etaMinutes: null, _rawKm: Infinity };
        }
        const rawKm = haversineDistanceKm(
          geo.centerLat,
          geo.centerLng,
          test.facility.lat,
          test.facility.lng,
        );
        if (rawKm > geo.radiusKm) return null;
        const eta = computeMultiModalEta(rawKm, test.facility.timezone);
        return {
          ...test,
          distanceKm: Math.round(rawKm * 10) / 10,
          etaMinutes: etaForTransport(eta, transport),
          _rawKm: rawKm,
        };
      })
      .filter(Boolean)
      .sort((a, b) => a._rawKm - b._rawKm || a.price - b.price)
      .map(({ _rawKm, ...rest }) => rest);

    return ApiResponse.success(res, { tests });
  } catch (err) {
    next(err);
  }
};

const createServiceOrder = async (req, res, next) => {
  try {
    const orderType = parseEnum(req.body.orderType, MED_ORDER_TYPES, 'orderType', {
      required: true,
    });

    // Support single `facilityId` OR `facilityIds` array (up to 3 facilities for Rx forwarding)
    let rawFacilityIds = [];
    if (Array.isArray(req.body.facilityIds)) {
      rawFacilityIds = req.body.facilityIds.map((id) => String(id || '').trim()).filter(Boolean);
    } else if (req.body.facilityId) {
      rawFacilityIds = [String(req.body.facilityId).trim()];
    }

    const targetFacilityIds = Array.from(new Set(rawFacilityIds));
    if (targetFacilityIds.length === 0 || targetFacilityIds.length > 3) {
      throw ApiError.badRequest('Provide between 1 and 3 target facility IDs');
    }

    const title = parseRequiredString(
      req.body.title || orderType.replace(/_/g, ' '),
      'title',
      { maxLength: 200 },
    );
    const notes = parseOptionalString(req.body.notes, 'notes', {
      defaultValue: '',
      maxLength: 2000,
    });
    const itemsJson = parseJsonArray(req.body.itemsJson, 'itemsJson', { defaultValue: [] });
    const attachments = parseStringArray(req.body.attachments, 'attachments', {
      defaultValue: [],
    });
    const scheduledDate = parseDateYYYYMMDD(req.body.scheduledDate, 'scheduledDate', {
      required: false,
    });
    const scheduledWindow = parseOptionalString(req.body.scheduledWindow, 'scheduledWindow', {
      defaultValue: null,
      allowNull: true,
      maxLength: 80,
    });
    const isHomeService = parseBooleanFlag(req.body.isHomeService, false);
    const coords = parseCoords(req.body.lat, req.body.lng, { required: false });
    const address = parseOptionalString(req.body.address, 'address', {
      defaultValue: '',
      maxLength: 500,
    });

    const facilities = await prisma.medicalFacility.findMany({
      where: { id: { in: targetFacilityIds } },
      select: { id: true, ownerId: true, name: true },
    });
    if (facilities.length !== targetFacilityIds.length) {
      throw ApiError.notFound('One or more selected facilities were not found');
    }

    const orders = await prisma.$transaction(
      targetFacilityIds.map((facilityId) =>
        prisma.medServiceOrder.create({
          data: {
            userId: req.user.id,
            facilityId,
            orderType,
            title,
            notes,
            itemsJson,
            attachments,
            scheduledDate,
            scheduledWindow,
            isHomeService,
            lat: coords ? coords.lat : null,
            lng: coords ? coords.lng : null,
            address,
            status: 'REQUESTED',
          },
          include: {
            facility: {
              select: {
                id: true,
                ownerId: true,
                name: true,
                facilityType: true,
                locality: true,
                phone: true,
              },
            },
          },
        }),
      ),
    );

    const ownerNotifications = orders
      .filter((o) => o.facility.ownerId !== req.user.id)
      .map((o) => ({
        userId: o.facility.ownerId,
        type: 'SYSTEM',
        title: 'New Medical Service Request',
        body: `${req.user.displayName} sent a ${orderType.replace(/_/g, ' ').toLowerCase()} request (${title}) to ${o.facility.name}.`,
        actionUrl: `/med/desk/orders`,
      }));
    if (ownerNotifications.length > 0) {
      await notifyMany(ownerNotifications);
    }

    for (const o of orders) {
      emitMedEvent(req, `facility:${o.facilityId}`, 'med_order_created', {
        facilityId: o.facilityId,
        orderId: o.id,
        orderType: o.orderType,
      });
    }

    return ApiResponse.created(
      res,
      { order: orders[0], orders },
      orders.length > 1
        ? `Request forwarded to ${orders.length} facilities`
        : 'Service order submitted successfully',
    );
  } catch (err) {
    next(err);
  }
};

const getMyServiceOrders = async (req, res, next) => {
  try {
    const orderType = parseEnum(req.query.orderType, MED_ORDER_TYPES, 'orderType', {
      required: false,
    });
    const status = parseEnum(req.query.status, MED_ORDER_STATUSES, 'status', {
      required: false,
    });

    const orders = await prisma.medServiceOrder.findMany({
      where: {
        userId: req.user.id,
        ...(orderType ? { orderType } : {}),
        ...(status ? { status } : {}),
      },
      orderBy: { createdAt: 'desc' },
      include: {
        facility: {
          select: {
            id: true,
            name: true,
            facilityType: true,
            locality: true,
            address: true,
            phone: true,
            lat: true,
            lng: true,
          },
        },
      },
    });

    return ApiResponse.success(res, { orders });
  } catch (err) {
    next(err);
  }
};

const getDeskOrders = async (req, res, next) => {
  try {
    const facility = await resolveOwnedFacility(req.user.id, req.query.facilityId);
    const orderType = parseEnum(req.query.orderType, MED_ORDER_TYPES, 'orderType', {
      required: false,
    });
    const status = parseEnum(req.query.status, MED_ORDER_STATUSES, 'status', {
      required: false,
    });

    const orders = await prisma.medServiceOrder.findMany({
      where: {
        facilityId: facility.id,
        ...(orderType ? { orderType } : {}),
        ...(status ? { status } : {}),
      },
      orderBy: { createdAt: 'desc' },
      include: {
        user: { select: SAFE_USER_SELECT },
      },
    });

    return ApiResponse.success(res, { facilityId: facility.id, orders });
  } catch (err) {
    next(err);
  }
};

const quoteOrUpdateOrder = async (req, res, next) => {
  try {
    const { id } = req.params;
    const existing = await prisma.medServiceOrder.findUnique({
      where: { id },
      include: {
        facility: { select: { id: true, ownerId: true, name: true } },
      },
    });
    if (!existing) {
      throw ApiError.notFound('Service order not found');
    }

    const isFacilityOwner = existing.facility.ownerId === req.user.id;
    const isRequester = existing.userId === req.user.id;
    if (!isFacilityOwner && !isRequester) {
      throw ApiError.forbidden('You do not have permission to update this order');
    }

    const nextStatus = parseEnum(req.body.status, MED_ORDER_STATUSES, 'status', {
      required: false,
    });

    if (!isFacilityOwner) {
      // Customer can only confirm a quote or cancel their own order
      if (!nextStatus || !['CONFIRMED', 'CANCELLED'].includes(nextStatus)) {
        throw ApiError.forbidden('Only the facility owner can quote or fulfill this order');
      }
    }

    const quotedAmount = isFacilityOwner
      ? parseNumber(req.body.quotedAmount, 'quotedAmount', {
          required: false,
          min: 0,
          max: 500000,
        })
      : undefined;
    const estimatedReadyMin = isFacilityOwner
      ? parseNumber(req.body.estimatedReadyMin, 'estimatedReadyMin', {
          required: false,
          min: 1,
          max: 20000,
          integer: true,
        })
      : undefined;
    const resultUrl = isFacilityOwner
      ? parseOptionalString(req.body.resultUrl, 'resultUrl', {
          allowNull: true,
          maxLength: 1000,
        })
      : undefined;
    const notes = parseOptionalString(req.body.notes, 'notes', { maxLength: 2000 });

    const data = {};
    if (quotedAmount !== undefined) data.quotedAmount = quotedAmount;
    if (estimatedReadyMin !== undefined) data.estimatedReadyMin = estimatedReadyMin;
    if (resultUrl !== undefined) data.resultUrl = resultUrl;
    if (notes !== undefined) data.notes = notes;
    if (nextStatus !== undefined) {
      data.status = nextStatus;
    } else if (quotedAmount !== undefined && existing.status === 'REQUESTED') {
      data.status = 'QUOTED';
    } else if (resultUrl) {
      data.status = 'READY_OR_COMPLETED';
    }

    const updated = await prisma.medServiceOrder.update({
      where: { id },
      data,
      include: {
        facility: { select: { id: true, name: true, locality: true, phone: true } },
      },
    });

    if (isFacilityOwner) {
      if (updated.status === 'READY_OR_COMPLETED' || resultUrl) {
        await notify({
          userId: existing.userId,
          type: 'MED_PRESCRIPTION_READY',
          title:
            existing.orderType === 'LAB_TEST'
              ? 'Lab Report Ready'
              : 'Order Ready for Pickup / Delivery',
          body: `${existing.facility.name} marked "${existing.title}" as ready.`,
          actionUrl: existing.orderType === 'LAB_TEST' ? '/med/locker' : '/med/orders',
        });
      } else if (updated.status === 'QUOTED' || quotedAmount !== undefined) {
        const pricePart =
          updated.quotedAmount !== null ? ` ₹${updated.quotedAmount}` : '';
        const etaPart = updated.estimatedReadyMin
          ? ` (ready in ~${updated.estimatedReadyMin}m)`
          : '';
        await notify({
          userId: existing.userId,
          type: 'MED_RX_QUOTED',
          title: 'Quote Received',
          body: `${existing.facility.name} quoted${pricePart} for "${existing.title}"${etaPart}.`,
          actionUrl: '/med/orders',
        });
      }
    }

    emitMedEvent(req, `facility:${existing.facilityId}`, 'med_order_updated', {
      orderId: updated.id,
      status: updated.status,
    });
    emitMedEvent(req, `user:${existing.userId}`, 'med_order_updated', {
      orderId: updated.id,
      status: updated.status,
    });

    return ApiResponse.success(res, updated, 'Service order updated');
  } catch (err) {
    next(err);
  }
};

// ─── FAMILY PROFILES & HEALTH LOCKER ─────────────────────────────────

const getFamilyMembers = async (req, res, next) => {
  try {
    const members = await prisma.patientMember.findMany({
      where: { userId: req.user.id },
      orderBy: [{ isDefault: 'desc' }, { createdAt: 'asc' }],
    });
    return ApiResponse.success(res, { members });
  } catch (err) {
    next(err);
  }
};

const upsertFamilyMember = async (req, res, next) => {
  try {
    const memberId = req.body.id ? String(req.body.id).trim() : null;
    const name = parseRequiredString(req.body.name, 'name', { maxLength: 140 });
    const relation =
      parseOptionalString(req.body.relation, 'relation', {
        defaultValue: 'Self',
        maxLength: 60,
      }) || 'Self';
    const age = parseNumber(req.body.age, 'age', {
      required: false,
      min: 0,
      max: 130,
      integer: true,
      defaultValue: null,
    });
    const gender = parseOptionalString(req.body.gender, 'gender', {
      defaultValue: null,
      allowNull: true,
      maxLength: 32,
    });
    const bloodGroup = parseEnum(req.body.bloodGroup, BLOOD_GROUPS, 'bloodGroup', {
      required: false,
      defaultValue: null,
    });
    const phone = parseOptionalString(req.body.phone, 'phone', {
      defaultValue: null,
      allowNull: true,
      maxLength: 32,
    });
    const allergies =
      parseOptionalString(req.body.allergies, 'allergies', {
        defaultValue: '',
        maxLength: 500,
      }) || '';
    const chronicConditions =
      parseOptionalString(req.body.chronicConditions, 'chronicConditions', {
        defaultValue: '',
        maxLength: 500,
      }) || '';
    const isDefault = parseBooleanFlag(req.body.isDefault, false);

    if (memberId) {
      const existing = await prisma.patientMember.findUnique({ where: { id: memberId } });
      if (!existing) {
        throw ApiError.notFound('Family member not found');
      }
      if (existing.userId !== req.user.id) {
        throw ApiError.forbidden('You cannot edit another user’s family member');
      }
    }

    const member = await prisma.$transaction(async (tx) => {
      if (isDefault) {
        await tx.patientMember.updateMany({
          where: { userId: req.user.id },
          data: { isDefault: false },
        });
      }

      if (memberId) {
        return tx.patientMember.update({
          where: { id: memberId },
          data: {
            name,
            relation,
            age,
            gender,
            bloodGroup,
            phone,
            allergies,
            chronicConditions,
            isDefault,
          },
        });
      }

      return tx.patientMember.create({
        data: {
          userId: req.user.id,
          name,
          relation,
          age,
          gender,
          bloodGroup,
          phone,
          allergies,
          chronicConditions,
          isDefault,
        },
      });
    }, { maxWait: 10000, timeout: 25000 });

    if (memberId) {
      return ApiResponse.success(res, member, 'Family member updated');
    }
    return ApiResponse.created(res, member, 'Family member added');
  } catch (err) {
    next(err);
  }
};

const deleteFamilyMember = async (req, res, next) => {
  try {
    const { id } = req.params;
    const member = await prisma.patientMember.findUnique({ where: { id } });
    if (!member) {
      throw ApiError.notFound('Family member not found');
    }
    if (member.userId !== req.user.id) {
      throw ApiError.forbidden('You cannot delete another user’s family member');
    }

    await prisma.patientMember.delete({ where: { id } });
    return ApiResponse.success(res, { deleted: true, id }, 'Family member removed');
  } catch (err) {
    next(err);
  }
};

const getHealthLocker = async (req, res, next) => {
  try {
    const [prescriptions, labReports, familyMembers] = await Promise.all([
      prisma.clinicAppointment.findMany({
        where: {
          userId: req.user.id,
          OR: [
            { prescriptionUrl: { not: null } },
            { diagnosisSummary: { not: '' } },
            { status: 'COMPLETED' },
          ],
        },
        orderBy: [{ appointmentDate: 'desc' }, { createdAt: 'desc' }],
        include: {
          doctor: { select: { id: true, name: true, qualification: true, specialty: true } },
          facility: { select: { id: true, name: true, locality: true, phone: true } },
          patientMember: { select: { id: true, name: true, relation: true } },
        },
      }),
      prisma.medServiceOrder.findMany({
        where: {
          userId: req.user.id,
          OR: [{ orderType: 'LAB_TEST' }, { resultUrl: { not: null } }],
        },
        orderBy: { createdAt: 'desc' },
        include: {
          facility: { select: { id: true, name: true, locality: true, phone: true } },
        },
      }),
      prisma.patientMember.findMany({
        where: { userId: req.user.id },
        orderBy: [{ isDefault: 'desc' }, { createdAt: 'asc' }],
      }),
    ]);

    return ApiResponse.success(res, {
      prescriptions,
      labReports,
      familyMembers,
    });
  } catch (err) {
    next(err);
  }
};

// ─── BLOOD DONOR & SOS ───────────────────────────────────────────────

const upsertBloodDonor = async (req, res, next) => {
  try {
    const bloodGroup = parseEnum(req.body.bloodGroup, BLOOD_GROUPS, 'bloodGroup', {
      required: true,
    });
    const lastDonatedAt = parseOptionalDate(req.body.lastDonatedAt, 'lastDonatedAt');
    const isAvailable = parseBooleanFlag(req.body.isAvailable, true);
    const radiusKm = parseNumber(req.body.radiusKm, 'radiusKm', {
      required: false,
      min: 1,
      max: 150,
      defaultValue: 10,
    });
    const coords = parseCoords(req.body.lat, req.body.lng, { required: false });

    const profile = await prisma.bloodDonorProfile.upsert({
      where: { userId: req.user.id },
      create: {
        userId: req.user.id,
        bloodGroup,
        lastDonatedAt: lastDonatedAt ?? null,
        isAvailable,
        radiusKm,
        lat: coords ? coords.lat : req.user.lastLatitude ?? null,
        lng: coords ? coords.lng : req.user.lastLongitude ?? null,
      },
      update: {
        bloodGroup,
        ...(lastDonatedAt !== undefined && { lastDonatedAt }),
        isAvailable,
        radiusKm,
        ...(coords && { lat: coords.lat, lng: coords.lng }),
      },
    });

    return ApiResponse.success(res, profile, 'Blood donor profile saved');
  } catch (err) {
    next(err);
  }
};

const getMyBloodDonor = async (req, res, next) => {
  try {
    const profile = await prisma.bloodDonorProfile.findUnique({
      where: { userId: req.user.id },
    });
    return ApiResponse.success(res, profile);
  } catch (err) {
    next(err);
  }
};

const createBloodSos = async (req, res, next) => {
  try {
    const bloodGroup = parseEnum(req.body.bloodGroup, BLOOD_GROUPS, 'bloodGroup', {
      required: true,
    });
    const unitsNeeded = parseNumber(req.body.unitsNeeded, 'unitsNeeded', {
      required: false,
      min: 1,
      max: 20,
      integer: true,
      defaultValue: 1,
    });
    const hospitalName = parseRequiredString(req.body.hospitalName, 'hospitalName', {
      maxLength: 180,
    });
    const locality =
      parseOptionalString(req.body.locality, 'locality', { defaultValue: '' }) || '';
    const coords = parseCoords(req.body.lat, req.body.lng, { required: true });
    const contactPhone = parseRequiredString(
      req.body.contactPhone || req.user.phone,
      'contactPhone',
      { maxLength: 32 },
    );
    const urgency = parseEnum(
      req.body.urgency,
      ['CRITICAL', 'URGENT', 'STANDARD'],
      'urgency',
      { required: false, defaultValue: 'URGENT' },
    );
    const expiresHours = parseNumber(req.body.expiresHours, 'expiresHours', {
      required: false,
      min: 1,
      max: 72,
      defaultValue: 24,
    });

    const expiresAt = new Date(Date.now() + expiresHours * 3600 * 1000);

    const sos = await prisma.bloodSosRequest.create({
      data: {
        requesterId: req.user.id,
        bloodGroup,
        unitsNeeded,
        hospitalName,
        locality,
        lat: coords.lat,
        lng: coords.lng,
        contactPhone,
        urgency,
        isActive: true,
        expiresAt,
      },
    });

    // Notify nearby compatible active blood donors
    const compatibleGroups = BLOOD_COMPATIBLE_DONORS[bloodGroup] || [bloodGroup];
    const candidateDonors = await prisma.bloodDonorProfile.findMany({
      where: {
        userId: { not: req.user.id },
        isAvailable: true,
        bloodGroup: { in: compatibleGroups },
      },
    });

    const matchedDonors = candidateDonors.filter((donor) => {
      if (donor.lat == null || donor.lng == null) return true;
      const distKm = haversineDistanceKm(coords.lat, coords.lng, donor.lat, donor.lng);
      return distKm <= Math.max(donor.radiusKm || 10, 15);
    });

    if (matchedDonors.length > 0) {
      const readableGroup = bloodGroup.replace('_POS', '+').replace('_NEG', '-');
      await notifyMany(
        matchedDonors.map((donor) => ({
          userId: donor.userId,
          type: 'MED_BLOOD_SOS',
          title: `${urgency}: ${readableGroup} Blood Needed`,
          body: `${unitsNeeded} unit(s) of ${readableGroup} needed at ${hospitalName}${locality ? ` (${locality})` : ''}. Call ${contactPhone}.`,
          actionUrl: `/med/blood-sos/${sos.id}`,
        })),
      );
    }

    return ApiResponse.created(
      res,
      { sos, notifiedDonorsCount: matchedDonors.length },
      'Blood SOS broadcast sent',
    );
  } catch (err) {
    next(err);
  }
};

const getNearbyBloodSos = async (req, res, next) => {
  try {
    const geo = parseGeoQuery(req.query, 25);
    const bloodGroup = parseEnum(req.query.bloodGroup, BLOOD_GROUPS, 'bloodGroup', {
      required: false,
    });

    const where = {
      isActive: true,
      expiresAt: { gt: new Date() },
      ...(bloodGroup ? { bloodGroup } : {}),
    };
    if (geo.hasCoords) {
      where.lat = { gte: geo.box.minLat, lte: geo.box.maxLat };
      where.lng = { gte: geo.box.minLng, lte: geo.box.maxLng };
    }

    const rawRequests = await prisma.bloodSosRequest.findMany({
      where,
      orderBy: { createdAt: 'desc' },
      include: {
        requester: { select: SAFE_USER_SELECT },
      },
      take: 100,
    });

    const requests = rawRequests
      .map((reqItem) => {
        if (!geo.hasCoords) {
          return { ...reqItem, distanceKm: null, _rawKm: Infinity };
        }
        const rawKm = haversineDistanceKm(
          geo.centerLat,
          geo.centerLng,
          reqItem.lat,
          reqItem.lng,
        );
        if (rawKm > geo.radiusKm) return null;
        return {
          ...reqItem,
          distanceKm: Math.round(rawKm * 10) / 10,
          _rawKm: rawKm,
        };
      })
      .filter(Boolean)
      .sort((a, b) => a._rawKm - b._rawKm || b.createdAt - a.createdAt)
      .map(({ _rawKm, ...rest }) => rest);

    return ApiResponse.success(res, { requests });
  } catch (err) {
    next(err);
  }
};

module.exports = {
  searchLabTests,
  createServiceOrder,
  getMyServiceOrders,
  getDeskOrders,
  quoteOrUpdateOrder,
  getFamilyMembers,
  upsertFamilyMember,
  deleteFamilyMember,
  getHealthLocker,
  upsertBloodDonor,
  getMyBloodDonor,
  createBloodSos,
  getNearbyBloodSos,
};
