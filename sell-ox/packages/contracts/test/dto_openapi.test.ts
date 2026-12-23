import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import {
  AuthSessionResponseSchema,
  CategoryNodeDtoSchema,
  CompareListingsQuerySchema,
  CompareListingsResponseSchema,
  CompleteUploadBodySchema,
  CreateListingDraftBodySchema,
  DeleteMeBodySchema,
  GoogleAuthBodySchema,
  HealthStatusDtoSchema,
  ListingCardDtoSchema,
  ListingDetailDtoSchema,
  ListingMediaDtoSchema,
  ListingSellerSummaryDtoSchema,
  LocalityDtoSchema,
  LocalitySearchQuerySchema,
  LogoutBodySchema,
  MAX_IMAGE_UPLOAD_BYTES,
  MarkSoldBodySchema,
  MetaLegalDtoSchema,
  MetaVersionDtoSchema,
  ModeSummaryDtoSchema,
  OtpRequestBodySchema,
  OtpRequestResponseSchema,
  OtpVerifyBodySchema,
  PresignUploadBodySchema,
  PresignUploadResponseSchema,
  PublishListingBodySchema,
  ReadinessStatusDtoSchema,
  RefreshBodySchema,
  RegisterDeviceBodySchema,
  ReorderMediaBodySchema,
  SellerPublicDtoSchema,
  SellerStatsSummaryDtoSchema,
  UpdateListingBodySchema,
  UpdateMeBodySchema,
  UserDeviceDtoSchema,
  UserMeDtoSchema,
  UserQuotasDtoSchema,
  buildOpenApiDocument,
  getCanonicalOpenApiOutputPath,
  serializeOpenApiDocument,
} from '../src/index.js';

const FORBIDDEN_PUBLIC_LISTING_KEYS = [
  'location',
  'privateLocation',
  'exactLocation',
  'lat',
  'lng',
  'phone',
  'phoneE164',
  'phoneMasked',
  'email',
  'passwordHash',
  'riskScore',
] as const;

const FORBIDDEN_PUBLIC_SELLER_KEYS = [
  'phone',
  'phoneE164',
  'phoneMasked',
  'email',
  'govtIdNumber',
  'kycDocumentUrl',
  'riskScore',
] as const;

describe('@sellox/contracts — Phase 0 DTOs & Deterministic OpenAPI 3.1 (P0-CNTR-04)', () => {
  describe('Auth & Session DTOs (04 §2.2)', () => {
    it('validates E.164 phone OTP requests, 6-digit OTP verification, Google auth, refresh, and logout', () => {
      const otpReq = OtpRequestBodySchema.parse({ phone: '+919876543210' });
      expect(otpReq).toEqual({ phone: '+919876543210', purpose: 'LOGIN' });

      expect(
        OtpRequestBodySchema.safeParse({ phone: '9876543210' }).success,
      ).toBe(false);

      const otpRes = OtpRequestResponseSchema.parse({
        challengeId: '5d8d09f4-9b7d-4e92-9234-1b2c3d4e5f60',
        expiresAt: '2026-12-13T12:42:37.000Z',
        resendAfterSec: 60,
        maskedPhone: '+91******3210',
      });
      expect(otpRes.resendAfterSec).toBe(60);

      expect(
        OtpVerifyBodySchema.safeParse({
          challengeId: '5d8d09f4-9b7d-4e92-9234-1b2c3d4e5f60',
          otp: '482910',
          deviceName: 'Pixel 9',
        }).success,
      ).toBe(true);
      expect(
        OtpVerifyBodySchema.safeParse({
          challengeId: '5d8d09f4-9b7d-4e92-9234-1b2c3d4e5f60',
          otp: '12345',
        }).success,
      ).toBe(false);

      expect(
        GoogleAuthBodySchema.safeParse({
          idToken: 'eyJhbGciOiJSUzI1NiIsImtpZCI6IjEifQ.payload.signature',
        }).success,
      ).toBe(true);

      expect(
        AuthSessionResponseSchema.safeParse({
          accessToken: 'eyJhbGciOiJIUzI1NiJ9.payload.sig',
          refreshToken: 'sx_rt_9f8e7d6c5b4a3210abcdef',
          expiresInSec: 900,
          isNewUser: true,
          user: {
            id: 'a1b2c3d4-0000-4000-8000-000000000001',
            displayName: 'Anjali Nair',
            phoneMasked: '+91******3210',
            language: 'ml',
            role: 'USER',
            status: 'ACTIVE',
            verifications: ['PHONE'],
          },
        }).success,
      ).toBe(true);

      expect(
        RefreshBodySchema.safeParse({ refreshToken: 'short' }).success,
      ).toBe(false);
      expect(LogoutBodySchema.parse({})).toEqual({ allDevices: false });
    });
  });

  describe('Me, Quotas, Devices & Seller Stats DTOs (04 §2.2)', () => {
    it('validates UserMeDto, UpdateMeBody, RegisterDeviceBody (case-insensitive platform), and SellerStats', () => {
      const quotas = UserQuotasDtoSchema.parse({
        activeListingsUsed: 3,
        activeListingsLimit: 20,
        savedSearchesUsed: 2,
        savedSearchesLimit: 25,
      });
      expect(quotas.savedSearchesLimit).toBe(25);

      const me = UserMeDtoSchema.parse({
        id: 'a1b2c3d4-0000-4000-8000-000000000001',
        displayName: 'Anjali Nair',
        avatarUrl: 'https://cdn.onwaymarket.in/uploads/u1/thumb_320.webp',
        phoneMasked: '+91******3210',
        email: 'anjali@example.com',
        language: 'en',
        role: 'USER',
        status: 'ACTIVE',
        isProSeller: false,
        verifications: [
          {
            type: 'PHONE',
            status: 'VERIFIED',
            verifiedAt: '2026-12-01T10:00:00.000Z',
          },
        ],
        preferences: {
          defaultLocationPrecision: 'APPROXIMATE',
          preferredMode: 'all',
          defaultRadiusKm: 5,
          showPhoneOnApproved: false,
          lowDataMode: false,
          quietHours: { enabled: true, startIst: '22:00', endIst: '07:00' },
          notifications: { newMatch: true, messages: true },
        },
        quotas,
        createdAt: '2026-12-01T10:00:00.000Z',
      });
      expect(me.preferences.defaultLocationPrecision).toBe('APPROXIMATE');

      expect(
        UpdateMeBodySchema.safeParse({
          displayName: 'Anjali N.',
          language: 'ml',
          preferences: { defaultRadiusKm: 15 },
        }).success,
      ).toBe(true);

      const regLower = RegisterDeviceBodySchema.parse({
        deviceId: 'dev_install_0001',
        pushToken: 'fcm_token_0123456789abcdefghij',
        platform: 'android',
        appVersion: '1.0.0+1',
      });
      expect(regLower.platform).toBe('ANDROID');
      expect(regLower.locale).toBe('en');

      expect(
        UserDeviceDtoSchema.safeParse({
          id: 'a1b2c3d4-0000-4000-8000-000000000099',
          deviceId: 'dev_install_0001',
          platform: 'IOS',
          registeredAt: '2026-12-13T12:37:37.000Z',
        }).success,
      ).toBe(true);

      expect(
        DeleteMeBodySchema.safeParse({ confirmText: 'DELETE' }).success,
      ).toBe(true);
      expect(
        DeleteMeBodySchema.safeParse({ confirmText: 'yes' }).success,
      ).toBe(false);

      expect(
        SellerStatsSummaryDtoSchema.safeParse({
          activeCount: 3,
          draftCount: 1,
          soldCount: 5,
          quotaLimit: 20,
          windowDays: 30,
          totalViews: 1240,
          totalSaves: 88,
          totalChats: 29,
          avgResponseTimeMinutes: 18,
          ratingAvg: 4.8,
          ratingCount: 4,
        }).success,
      ).toBe(true);
    });
  });

  describe('Health, Meta, Legal, Modes, Categories & Localities DTOs (04 §2.1, §2.3, 11 §10.4)', () => {
    it('validates HealthStatus, ReadinessStatus, MetaVersion, MetaLegal, ModeSummary, CategoryNode, and Locality', () => {
      expect(
        HealthStatusDtoSchema.safeParse({
          status: 'ok',
          service: 'sellox-api',
          version: '0.1.0',
          uptimeSec: 120.5,
          timestamp: '2026-12-13T12:37:37.000Z',
        }).success,
      ).toBe(true);

      expect(
        ReadinessStatusDtoSchema.safeParse({
          status: 'ready',
          checks: {
            postgres: { ok: true, latencyMs: 4 },
            redis: { ok: true, latencyMs: 2 },
            storage: { ok: true, latencyMs: 15 },
          },
        }).success,
      ).toBe(true);

      expect(
        MetaVersionDtoSchema.safeParse({
          minSupportedVersion: { android: '1.0.0', ios: '1.0.0' },
          latestVersion: { android: '1.0.0', ios: '1.0.0' },
          forceUpdate: false,
          map: {
            tileUrl: 'https://tiles.onwaymarket.in/light/{z}/{x}/{y}.png',
            darkTileUrl: 'https://tiles.onwaymarket.in/dark/{z}/{x}/{y}.png',
            attribution: '© OpenStreetMap contributors',
            defaultCenter: { lat: 8.5581, lng: 76.8816 },
            defaultZoom: 14,
          },
          serviceArea: {
            sellAllowedDistricts: ['Thiruvananthapuram'],
            browseRestricted: false,
          },
          features: {
            aiListingDraft: false,
            fairPriceBands: false,
            structuredOffers: false,
            maskedCalls: false,
            visits: false,
            boosts: false,
            mcpWrites: false,
            videoUploads: false,
          },
          limits: {
            maxPhotosPerListing: 15,
            maxImageBytes: 15728640,
            maxVideoBytes: 104857600,
            maxActiveListingsFree: 20,
            maxActiveListingsPro: 200,
          },
        }).success,
      ).toBe(true);

      expect(
        MetaLegalDtoSchema.safeParse({
          privacyPolicy: {
            version: '1.0',
            updatedAt: '2026-12-13T00:00:00.000Z',
            title: { en: 'Privacy Policy', ml: 'സ്വകാര്യതാ നയം' },
            summary: {
              en: 'DPDP Act 2023 compliant privacy policy',
              ml: 'ഡിപിഡിപി നിയമം അനുസരിച്ചുള്ള സ്വകാര്യതാ നയം',
            },
            url: 'https://onwaymarket.in/legal/privacy',
          },
          termsOfService: {
            version: '1.0',
            updatedAt: '2026-12-13T00:00:00.000Z',
            title: { en: 'Terms of Service', ml: 'സേവന നിബന്ധനകൾ' },
            summary: {
              en: 'Marketplace rules and user responsibilities',
              ml: 'സേവന നിബന്ധനകളും ഉത്തരവാദിത്തങ്ങളും',
            },
            url: 'https://onwaymarket.in/legal/terms',
          },
          grievanceOfficer: {
            name: 'Grievance Officer — Sell-Ox India',
            designation: {
              en: 'Grievance Officer (IT Rules 2021)',
              ml: 'ഗ്രീവൻസ് ഓഫീസർ (IT Rules 2021)',
            },
            email: 'grievance@sellox.app',
            address: {
              en: 'Technopark Campus, Kazhakkoottam, Thiruvananthapuram, Kerala 695581',
              ml: 'ടെക്നോപാർക്ക് ക്യാമ്പസ്, കഴക്കൂട്ടം, തിരുവനന്തപുരം, കേരളം 695581',
            },
            grievanceEndpoint: '/v1/grievances',
            acknowledgementHours: 24,
            resolutionDays: 15,
          },
          jurisdiction: {
            en: 'Courts in Thiruvananthapuram, Kerala',
            ml: 'തിരുവനന്തപുരം, കേരളം',
          },
        }).success,
      ).toBe(true);

      expect(
        ModeSummaryDtoSchema.safeParse({
          key: 'motors',
          name: 'Motors',
          names: { en: 'Motors', ml: 'വാഹനങ്ങൾ' },
          themePrimary: '#DC2626',
          iconKey: 'directions_car',
          defaultRadiusKm: 15,
          displayOrder: 2,
          enabled: true,
          isVirtual: false,
        }).success,
      ).toBe(true);

      expect(
        CategoryNodeDtoSchema.safeParse({
          key: 'motors.bike',
          parentKey: 'motors',
          modeKey: 'motors',
          name: 'Motorcycles & Bikes',
          names: { en: 'Motorcycles & Bikes', ml: 'ബൈക്കുകൾ' },
          iconKey: 'two_wheeler',
          schemaVersion: 1,
          enabled: true,
          activeCountApprox: 312,
        }).success,
      ).toBe(true);

      const query = LocalitySearchQuerySchema.parse({
        q: 'kazhakootam',
        lat: '8.5667',
        lng: '76.8731',
        limit: '12',
      });
      expect(query.lat).toBe(8.5667);
      expect(query.limit).toBe(12);

      expect(
        LocalityDtoSchema.safeParse({
          id: 'f47ac10b-58cc-4372-a567-0e02b2c3d479',
          name: 'Kazhakkoottam',
          names: { en: 'Kazhakkoottam', ml: 'കഴക്കൂട്ടം' },
          district: 'Thiruvananthapuram',
          state: 'Kerala',
          center: { lat: 8.5667, lng: 76.8731 },
          defaultRadiusKm: 5,
          activeListingsCount: 248,
        }).success,
      ).toBe(true);
    });
  });

  describe('Listings, Media & Zero-Private-Location Privacy Invariant (00 D-21, D-26, 04 §2.5–2.6)', () => {
    const sampleMedia = {
      id: '7c9e6679-7425-40de-944b-e07fc1f90ae7',
      type: 'IMAGE' as const,
      status: 'READY' as const,
      sortOrder: 0,
      width: 1440,
      height: 1080,
      blurHash: 'LEHV6nWB2yk8pyo0adR*.7kCMdnj',
      takenInApp: true,
      variants: {
        thumb320: 'https://cdn.onwaymarket.in/listings/1/thumb_320.webp',
        card720: 'https://cdn.onwaymarket.in/listings/1/card_720.webp',
        full1440: 'https://cdn.onwaymarket.in/listings/1/full_1440.webp',
      },
    };

    const sampleSeller = {
      id: 'a1b2c3d4-0000-4000-8000-000000000001',
      displayName: 'Rahul Menon',
      avatarUrl: null,
      verifications: ['PHONE' as const],
      ratingAvg: 4.9,
      ratingCount: 12,
      soldCount: 8,
      activeListingCount: 2,
      responseTimeMinutes: 14,
      memberSince: '2026-10-01T09:00:00.000Z',
      lastActiveAt: '2026-12-13T12:00:00.000Z',
      isProSeller: false,
    };

    const sampleDetail = {
      id: 'b1c2d3e4-f5a6-47b8-9c0d-1e2f3a4b5c6d',
      publicCode: 'SX-7K3P9Q',
      modeKey: 'motors' as const,
      categoryKey: 'motors.scooter',
      listingType: 'SALE' as const,
      status: 'ACTIVE' as const,
      title: '2021 Honda Activa 6G DLX',
      description: 'Single owner, Technopark commute scooter in pristine condition.',
      schemaVersion: 1,
      attributes: { brand: 'Honda', model: 'Activa 6G', year: 2021, km_driven: 14500 },
      price: {
        amountInr: 54000,
        formatted: '₹54,000',
        shortFormatted: '₹54k',
        negotiable: true,
        listingType: 'SALE' as const,
      },
      fairPriceVerdict: 'GOOD' as const,
      condition: 'GOOD' as const,
      openToExchange: false,
      thumbnail: sampleMedia,
      media: [sampleMedia],
      mediaCount: 1,
      cardSpecs: [
        { key: 'year', label: 'Year', valueText: '2021', iconKey: 'calendar' },
      ],
      localityName: 'Kazhakkoottam',
      district: 'Thiruvananthapuram',
      publicPoint: { lat: 8.5667, lng: 76.8731 },
      locationPrecision: 'APPROXIMATE' as const,
      hasBoundary: false,
      boundary: null,
      approxRadiusMeters: 500,
      fairPriceBand: null,
      priceChangeCount: 0,
      relistCount: 0,
      riskNotice: null,
      isPromoted: false,
      seller: sampleSeller,
      stats: { views: 48, saves: 7 },
      publishedAt: '2026-12-13T10:00:00.000Z',
      expiresAt: '2027-01-12T10:00:00.000Z',
      createdAt: '2026-12-13T09:50:00.000Z',
      updatedAt: '2026-12-13T10:00:00.000Z',
    };

    it('enforces real_estate condition=null, GIVEAWAY priceInr=0, and integer INR on listing draft & update DTOs', () => {
      // Valid real_estate draft (condition omitted or null)
      expect(
        CreateListingDraftBodySchema.safeParse({
          categoryKey: 'real_estate.land',
          listingType: 'SALE',
          priceInr: 4500000,
          condition: null,
          location: { lat: 8.5581, lng: 76.8816 },
        }).success,
      ).toBe(true);

      // Invalid real_estate draft with non-null condition
      expect(
        CreateListingDraftBodySchema.safeParse({
          categoryKey: 'real_estate.land',
          listingType: 'SALE',
          condition: 'GOOD',
          location: { lat: 8.5581, lng: 76.8816 },
        }).success,
      ).toBe(false);

      // Invalid GIVEAWAY draft with non-zero price
      expect(
        CreateListingDraftBodySchema.safeParse({
          categoryKey: 'furniture.sofa',
          listingType: 'GIVEAWAY',
          priceInr: 500,
          location: { lat: 8.5581, lng: 76.8816 },
        }).success,
      ).toBe(false);

      // Float INR rejected (00 D-21 whole rupees only)
      expect(
        UpdateListingBodySchema.safeParse({
          priceInr: 54000.5,
        }).success,
      ).toBe(false);

      expect(PublishListingBodySchema.parse({})).toEqual({
        acceptWarnings: false,
      });
      expect(MarkSoldBodySchema.parse({ soldPriceInr: 52000 })).toEqual({
        soldPriceInr: 52000,
        channel: 'SELLOX_CHAT',
      });
    });

    it('validates ListingCardDto, ListingDetailDto, and CompareListingsResponse', () => {
      expect(ListingMediaDtoSchema.safeParse(sampleMedia).success).toBe(true);
      expect(ListingDetailDtoSchema.safeParse(sampleDetail).success).toBe(true);
      expect(ListingCardDtoSchema.safeParse(sampleDetail).success).toBe(true);

      expect(
        CompareListingsQuerySchema.safeParse({ ids: 'SX-7K3P9Q' }).success,
      ).toBe(false);
      expect(
        CompareListingsQuerySchema.safeParse({ ids: 'SX-7K3P9Q,SX-8M4R2T' })
          .success,
      ).toBe(true);

      expect(
        CompareListingsResponseSchema.safeParse({
          listings: [
            sampleDetail,
            { ...sampleDetail, id: 'c2d3e4f5-a6b7-48c9-8d0e-2f3a4b5c6d7e' },
          ],
          attributeRows: [
            {
              key: 'km_driven',
              label: 'KM Driven',
              unit: 'km',
              bestListingId: sampleDetail.id,
              values: {
                [sampleDetail.id]: 14500,
                'c2d3e4f5-a6b7-48c9-8d0e-2f3a4b5c6d7e': 28000,
              },
            },
          ],
          priceComparison: {
            lowestPriceId: sampleDetail.id,
            bestValueId: sampleDetail.id,
          },
        }).success,
      ).toBe(true);
    });

    it('verifies ZERO private location or PII fields exist on public listing and seller DTOs', () => {
      const cardKeys = Object.keys(ListingCardDtoSchema.shape);
      const detailKeys = Object.keys(ListingDetailDtoSchema.shape);
      const sellerKeys = Object.keys(SellerPublicDtoSchema.shape);
      const sellerSummaryKeys = Object.keys(ListingSellerSummaryDtoSchema.shape);

      expect(cardKeys).toContain('publicPoint');
      expect(detailKeys).toContain('publicPoint');

      for (const forbidden of FORBIDDEN_PUBLIC_LISTING_KEYS) {
        expect(cardKeys, `ListingCardDto leaked '${forbidden}'`).not.toContain(
          forbidden,
        );
        expect(
          detailKeys,
          `ListingDetailDto leaked '${forbidden}'`,
        ).not.toContain(forbidden);
      }

      for (const forbidden of FORBIDDEN_PUBLIC_SELLER_KEYS) {
        expect(
          sellerKeys,
          `SellerPublicDto leaked '${forbidden}'`,
        ).not.toContain(forbidden);
        expect(
          sellerSummaryKeys,
          `ListingSellerSummaryDto leaked '${forbidden}'`,
        ).not.toContain(forbidden);
      }
    });

    it('enforces media upload security invariants (no SVG, <=15MB image, LISTING requires listingId, no duplicate reorder IDs)', () => {
      // Valid listing photo presign
      expect(
        PresignUploadBodySchema.safeParse({
          purpose: 'LISTING',
          listingId: 'b1c2d3e4-f5a6-47b8-9c0d-1e2f3a4b5c6d',
          mimeType: 'image/webp',
          sizeBytes: 1_200_000,
          takenInApp: true,
        }).success,
      ).toBe(true);

      // Rejects SVG (AGENTS.md §4 XSS defense)
      expect(
        PresignUploadBodySchema.safeParse({
          purpose: 'AVATAR',
          mimeType: 'image/svg+xml',
          sizeBytes: 12_000,
        }).success,
      ).toBe(false);

      // Rejects LISTING purpose without listingId
      expect(
        PresignUploadBodySchema.safeParse({
          purpose: 'LISTING',
          mimeType: 'image/jpeg',
          sizeBytes: 500_000,
        }).success,
      ).toBe(false);

      // Rejects IMAGE > 15 MB
      expect(
        PresignUploadBodySchema.safeParse({
          purpose: 'AVATAR',
          type: 'IMAGE',
          mimeType: 'image/jpeg',
          sizeBytes: MAX_IMAGE_UPLOAD_BYTES + 1,
        }).success,
      ).toBe(false);

      // Allows VIDEO <= 100 MB with video/mp4
      expect(
        PresignUploadBodySchema.safeParse({
          purpose: 'LISTING',
          listingId: 'b1c2d3e4-f5a6-47b8-9c0d-1e2f3a4b5c6d',
          type: 'VIDEO',
          mimeType: 'video/mp4',
          sizeBytes: 40 * 1024 * 1024,
        }).success,
      ).toBe(true);

      expect(
        PresignUploadResponseSchema.safeParse({
          mediaId: '7c9e6679-7425-40de-944b-e07fc1f90ae7',
          uploadUrl: 'https://r2.onwaymarket.in/sellox-media/orig?sig=123',
          method: 'PUT',
          requiredHeaders: { 'Content-Type': 'image/webp' },
          objectKey: 'listings/b1c2/7c9e/orig',
          expiresAt: '2026-12-13T12:42:37.000Z',
        }).success,
      ).toBe(true);

      expect(CompleteUploadBodySchema.parse({ etag: '"abc123"' })).toEqual({
        etag: '"abc123"',
      });

      // Duplicate mediaIds rejected on reorder
      expect(
        ReorderMediaBodySchema.safeParse({
          mediaIds: [
            '7c9e6679-7425-40de-944b-e07fc1f90ae7',
            '7c9e6679-7425-40de-944b-e07fc1f90ae7',
          ],
        }).success,
      ).toBe(false);
    });
  });

  describe('Deterministic OpenAPI 3.1 Export & Zero-Drift Disk Check (04 §7)', () => {
    it('emits deterministic canonical sorted OpenAPI 3.1 JSON matching committed openapi.json', () => {
      const firstRun = serializeOpenApiDocument();
      const secondRun = serializeOpenApiDocument();
      expect(secondRun).toBe(firstRun);

      const diskContents = readFileSync(getCanonicalOpenApiOutputPath(), 'utf8');
      expect(diskContents).toBe(firstRun);

      const doc = buildOpenApiDocument();
      expect(doc.openapi).toBe('3.1.0');

      const paths = Object.keys(doc.paths ?? {});
      const expectedPhase0Paths = [
        '/health',
        '/readyz',
        '/v1/meta/version',
        '/v1/meta/legal',
        '/v1/modes',
        '/v1/categories',
        '/v1/categories/{key}/schema',
        '/v1/localities/search',
        '/v1/auth/otp/request',
        '/v1/auth/otp/verify',
        '/v1/auth/google',
        '/v1/auth/refresh',
        '/v1/auth/logout',
        '/v1/me',
        '/v1/me/devices',
        '/v1/me/devices/{id}',
        '/v1/me/listings',
        '/v1/me/stats',
        '/v1/listings',
        '/v1/listings/compare',
        '/v1/listings/{id}',
        '/v1/listings/{id}/publish',
        '/v1/listings/{id}/pause',
        '/v1/listings/{id}/mark-sold',
        '/v1/listings/{id}/reserve',
        '/v1/listings/{id}/renew',
        '/v1/listings/{id}/view',
        '/v1/listings/{id}/similar',
        '/v1/listings/{id}/media/order',
        '/v1/media/upload-url',
        '/v1/media/{id}/complete',
        '/v1/media/{id}',
      ];

      for (const expectedPath of expectedPhase0Paths) {
        expect(paths, `Missing OpenAPI path ${expectedPath}`).toContain(
          expectedPath,
        );
      }

      const expectedPhase2To4Paths = [
        // Phase 2
        '/v1/conversations/{id}/offers',
        '/v1/offers/{id}/accept',
        '/v1/offers/{id}/decline',
        '/v1/offers/{id}/counter',
        '/v1/offers/{id}/withdraw',
        '/v1/conversations/{id}/call',
        '/v1/listings/{id}/questions',
        '/v1/questions/{id}/answer',
        '/v1/intel/price-estimate',
        '/v1/intel/price-trend',
        '/v1/map/heatmap',
        '/v1/listings/{id}/price-insight',
        '/v1/ai/listing-draft',
        '/v1/ai/jobs/{id}',
        '/v1/ai/chat',
        '/v1/search/image',
        '/v1/agent-actions',
        '/v1/agent-actions/{id}',
        '/v1/agent-actions/{id}/approve',
        '/v1/agent-actions/{id}/reject',
        '/v1/boosts/plans',
        '/v1/boosts/checkout',
        '/v1/me/boosts',
        '/v1/payments/webhook',
        '/v1/me/mcp-clients',
        '/v1/me/mcp-clients/{clientId}',
        // Phase 3
        '/v1/conversations/{id}/visits',
        '/v1/visits/{id}/confirm',
        '/v1/visits/{id}/reschedule',
        '/v1/visits/{id}/cancel',
        '/v1/visits/{id}/complete',
        '/v1/safe-meet-spots',
        '/v1/conversations/{id}/review',
        '/v1/reviews/{id}',
        '/v1/users/{id}/reviews',
        '/v1/me/analytics',
        '/v1/me/appeals',
        '/v1/listings/batch-draft',
        '/v1/verification/govt-id/init',
        '/v1/verification/govt-id/status',
        '/v1/me/mcp-client-policies',
        '/v1/me/mcp-client-policies/{clientId}',
        '/v1/admin/appeals',
        '/v1/admin/appeals/{id}/decide',
        '/v1/admin/localities/{id}',
        '/v1/admin/categories/{key}/schema',
        '/v1/admin/mcp-usage',
        '/v1/admin/api-tokens/{id}',
        // Phase 4
        '/v1/me/public-api-keys',
        '/v1/me/public-api-keys/{id}',
        '/v1/partners/quotes',
        '/v1/partners/bookings',
        '/v1/listings/{id}/inspection',
        '/v1/reservations',
        '/v1/reservations/{id}',
        '/v1/reservations/{id}/capture',
        '/v1/reservations/{id}/release',
        '/v1/reservations/{id}/refund',
      ];

      for (const expectedPath of expectedPhase2To4Paths) {
        expect(paths, `Missing Phase 2-4 OpenAPI path ${expectedPath}`).toContain(
          expectedPath,
        );
      }

      // Verify OpenAPI component schemas for public listing/seller DTOs also contain zero private location/PII properties
      const schemas = (doc.components?.schemas ?? {}) as Record<
        string,
        { properties?: Record<string, unknown> }
      >;

      const expectedPhase2To4Schemas = [
        'CreateOfferRequest',
        'OfferActionResponse',
        'MaskedCallStatus',
        'MaskedCallResponse',
        'ListingQuestionDto',
        'PriceInsightDto',
        'PriceEstimateResponse',
        'PriceTrendResponse',
        'HeatmapMetric',
        'HeatmapResponse',
        'AiDraftJobDto',
        'AiChatRequest',
        'AiChatSseEventDto',
        'ImageSearchResponse',
        'AgentActionDto',
        'BoostPlanDto',
        'BoostCheckoutResponse',
        'ConnectedOAuthClientDto',
        'SafeMeetSpotType',
        'SafeMeetSpotDto',
        'VisitDto',
        'DealReviewTag',
        'DealReviewDto',
        'ModerationAppealDto',
        'BatchCreateListingDraftsRequest',
        'McpClientApprovalRule',
        'McpClientPolicyDto',
        'SellerAnalyticsWindow',
        'SellerFunnelAnalyticsDto',
        'GovtIdDocumentType',
        'GovtIdVerificationStatusDto',
        'AdminLocalityDto',
        'AdminMcpUsageResponse',
        'PublicApiTier',
        'PublicApiKeyDto',
        'PublicListingDto',
        'PartnerType',
        'PartnerQuoteDto',
        'PartnerBookingDto',
        'ListingInspectionStatusDto',
        'ReservationHoldStatus',
        'ReservationHoldDto',
      ];

      for (const schemaName of expectedPhase2To4Schemas) {
        expect(
          schemas[schemaName],
          `Missing Phase 2-4 component schema ${schemaName}`,
        ).toBeDefined();
      }
      for (const publicSchemaName of ['ListingCardDto', 'ListingDetailDto']) {
        const props = Object.keys(schemas[publicSchemaName]?.properties ?? {});
        expect(props).toContain('publicPoint');
        for (const forbidden of FORBIDDEN_PUBLIC_LISTING_KEYS) {
          expect(props).not.toContain(forbidden);
        }
      }
      for (const sellerSchemaName of [
        'SellerPublicDto',
        'ListingSellerSummaryDto',
      ]) {
        const props = Object.keys(schemas[sellerSchemaName]?.properties ?? {});
        for (const forbidden of FORBIDDEN_PUBLIC_SELLER_KEYS) {
          expect(props).not.toContain(forbidden);
        }
      }
    });
  });
});

