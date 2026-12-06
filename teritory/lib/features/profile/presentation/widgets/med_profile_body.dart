import 'package:cached_network_image/cached_network_image.dart';
import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';
import 'package:google_fonts/google_fonts.dart';
import 'package:intl/intl.dart';
import 'package:latlong2/latlong.dart';
import 'package:url_launcher/url_launcher.dart';

import '../../../../core/models/api_user.dart';
import '../../../../core/providers/app_mode_provider.dart';
import '../../../../core/providers/location_provider.dart';
import '../../../../core/services/api_service.dart';
import '../../../../core/services/location_service.dart';
import '../../../../core/theme/mode_theme.dart';
import '../../../../core/theme/teritory_theme.dart';
import '../../../med/application/med_provider.dart';
import '../../../med/data/med_models.dart';
import '../../../med/presentation/sheets/clinic_desk_sheet.dart';
import '../../../med/presentation/sheets/clinic_detail_sheet.dart';
import '../../../med/presentation/sheets/register_facility_sheet.dart';
import 'profile_shared_header.dart';

const Color _kMedTealDeep = Color(0xFF083344);
const Color _kMedTealDark = Color(0xFF0E7490);
const Color _kCrimson = Color(0xFFDC2626);
const Color _kCrimsonDark = Color(0xFFB91C1C);
const Color _kCrimsonLight = Color(0xFFFEF2F2);

/// Teritory Med mode profile body displaying patient/partner identity,
/// 4-metric care KPIs, Partner Facility & Clinic Desk controls, Blood Donor
/// SOS availability, Family Patient Members, Health Locker summary, and
/// saved clinics/pharmacies.
class MedProfileBody extends ConsumerStatefulWidget {
  const MedProfileBody({
    super.key,
    required this.profile,
    required this.onRefreshProfile,
  });

  final ApiUser profile;
  final Future<void> Function() onRefreshProfile;

  @override
  ConsumerState<MedProfileBody> createState() => _MedProfileBodyState();
}

class _MedProfileBodyState extends ConsumerState<MedProfileBody> {
  bool _togglingBloodDonor = false;
  String? _deletingMemberId;

  Future<void> _refreshAll() async {
    ref.invalidate(savedMedClinicsProvider);
    await Future.wait([
      widget.onRefreshProfile(),
      ref.read(myMedAppointmentsProvider.notifier).refresh(),
      ref.read(myMedFacilityProvider.notifier).refresh(),
      ref.read(myFamilyMembersProvider.notifier).refresh(),
      ref.read(myHealthLockerProvider.notifier).refresh(),
      ref.read(myBloodDonorProvider.notifier).refresh(),
      ref
          .read(savedMedClinicsProvider.future)
          .then<void>((_) {}, onError: (_) {}),
    ]);
  }

  void _showMessage(String message) {
    if (!mounted) return;
    ScaffoldMessenger.of(context).showSnackBar(
      SnackBar(content: Text(message)),
    );
  }

  Future<void> _toggleBloodDonorAvailability(bool value) async {
    if (_togglingBloodDonor) return;
    setState(() => _togglingBloodDonor = true);
    try {
      await ref.read(myBloodDonorProvider.notifier).toggleAvailability(value);
      _showMessage(
        value
            ? 'You are now available for nearby Blood SOS alerts'
            : 'Paused from Blood SOS alerts',
      );
    } catch (e) {
      _showMessage(
        e is ApiException
            ? e.message
            : 'Could not update Blood SOS availability: $e',
      );
    } finally {
      if (mounted) {
        setState(() => _togglingBloodDonor = false);
      }
    }
  }

  Future<void> _openBloodDonorDialog({BloodDonorProfileModel? existing}) async {
    final mapLoc = ref.read(mapLocationProvider).valueOrNull;
    await showDialog<void>(
      context: context,
      builder: (dialogCtx) => _BloodDonorDialog(
        existing: existing,
        onSave: (group, radiusKm, isAvailable, lastDonatedAt) async {
          await ref.read(myBloodDonorProvider.notifier).upsertDonor(
                bloodGroup: group,
                radiusKm: radiusKm,
                isAvailable: isAvailable,
                lastDonatedAt: lastDonatedAt,
                lat: (mapLoc != null && mapLoc.isDeviceLocation)
                    ? mapLoc.coordinates.latitude
                    : existing?.lat,
                lng: (mapLoc != null && mapLoc.isDeviceLocation)
                    ? mapLoc.coordinates.longitude
                    : existing?.lng,
              );
          if (dialogCtx.mounted) {
            Navigator.of(dialogCtx).pop();
          }
          _showMessage(
            existing == null
                ? 'Joined local Blood Donor Network (${group.label})'
                : 'Updated Blood Donor profile (${group.label})',
          );
        },
      ),
    );
  }

  Future<void> _openFamilyMemberModal({PatientMemberModel? existing}) async {
    await showModalBottomSheet<void>(
      context: context,
      isScrollControlled: true,
      backgroundColor: Colors.transparent,
      builder: (sheetCtx) => _FamilyMemberSheet(
        existing: existing,
        onSave: ({
          required String name,
          required String relation,
          int? age,
          String? gender,
          BloodGroup? bloodGroup,
          String? phone,
          required String allergies,
          required String chronicConditions,
          required bool isDefault,
        }) async {
          await ref.read(myFamilyMembersProvider.notifier).upsertMember(
                id: existing?.id,
                name: name,
                relation: relation,
                age: age,
                gender: gender,
                bloodGroup: bloodGroup,
                phone: phone,
                allergies: allergies,
                chronicConditions: chronicConditions,
                isDefault: isDefault,
              );
          if (sheetCtx.mounted) {
            Navigator.of(sheetCtx).pop();
          }
          _showMessage(
            existing == null
                ? '$name added to Family Members'
                : 'Updated $name\'s patient profile',
          );
        },
      ),
    );
  }

  Future<void> _confirmDeleteMember(PatientMemberModel member) async {
    final confirmed = await showDialog<bool>(
      context: context,
      builder: (ctx) => AlertDialog(
        backgroundColor: Colors.white,
        shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(20)),
        title: Text(
          'Remove ${member.name}?',
          style: GoogleFonts.plusJakartaSans(
            fontSize: 17,
            fontWeight: FontWeight.w800,
            color: TeritoryColors.textPrimary,
          ),
        ),
        content: Text(
          'This removes ${member.name} (${member.relation}) from your saved family patients list.',
          style: GoogleFonts.plusJakartaSans(
            fontSize: 13,
            color: TeritoryColors.textSecondary,
            height: 1.4,
          ),
        ),
        actions: [
          TextButton(
            onPressed: () => Navigator.of(ctx).pop(false),
            child: const Text('Cancel'),
          ),
          FilledButton(
            style: FilledButton.styleFrom(backgroundColor: _kCrimson),
            onPressed: () => Navigator.of(ctx).pop(true),
            child: const Text('Remove'),
          ),
        ],
      ),
    );

    if (confirmed != true || !mounted) return;
    setState(() => _deletingMemberId = member.id);
    try {
      await ref.read(myFamilyMembersProvider.notifier).deleteMember(member.id);
      _showMessage('Removed ${member.name}');
    } catch (e) {
      _showMessage(
        e is ApiException ? e.message : 'Could not remove family member: $e',
      );
    } finally {
      if (mounted) {
        setState(() => _deletingMemberId = null);
      }
    }
  }

  Future<void> _openExternalUrl(String rawUrl) async {
    final uri = Uri.tryParse(rawUrl);
    if (uri == null || !uri.hasScheme) {
      _showMessage('Attachment link is unavailable');
      return;
    }
    try {
      final launched = await launchUrl(
        uri,
        mode: LaunchMode.externalApplication,
      );
      if (!launched) {
        _showMessage('Could not open attachment');
      }
    } catch (_) {
      _showMessage('Could not open attachment');
    }
  }

  void _showHealthRecordDetail(_HealthLockerPreviewEntry entry) {
    showModalBottomSheet<void>(
      context: context,
      isScrollControlled: true,
      backgroundColor: Colors.transparent,
      builder: (ctx) => _HealthRecordDetailSheet(
        entry: entry,
        onOpenUrl: _openExternalUrl,
        onOpenFacility: entry.facilityId.isNotEmpty
            ? () {
                Navigator.of(ctx).pop();
                final filter = ref.read(medMapFilterProvider);
                ClinicDetailSheet.show(
                  context,
                  facilityId: entry.facilityId,
                  initialFacility: entry.facility,
                  dateStr: filter.effectiveDateStr,
                  transport: filter.transport,
                );
              }
            : null,
      ),
    );
  }

  @override
  Widget build(BuildContext context) {
    const modeTheme = TeritoryModeTheme.med;
    final appointmentsAsync = ref.watch(myMedAppointmentsProvider);
    final facilityAsync = ref.watch(myMedFacilityProvider);
    final membersAsync = ref.watch(myFamilyMembersProvider);
    final lockerAsync = ref.watch(myHealthLockerProvider);
    final donorAsync = ref.watch(myBloodDonorProvider);
    final savedAsync = ref.watch(savedMedClinicsProvider);

    final mapLocation =
        ref.watch(mapLocationProvider).valueOrNull ?? MapLocation.fallback;
    final center = mapLocation.coordinates;
    final transport = ref.watch(
      medMapFilterProvider.select((f) => f.transport),
    );
    final effectiveDateStr = ref.watch(
      medMapFilterProvider.select((f) => f.effectiveDateStr),
    );

    final facility = facilityAsync.valueOrNull;
    final donor = donorAsync.valueOrNull;
    final appointments = appointmentsAsync.valueOrNull;
    final members = membersAsync.valueOrNull ?? const <PatientMemberModel>[];
    final savedClinics = savedAsync.valueOrNull ?? const <MedFacilityModel>[];

    final completedVisitsCount = appointments?.all
            .where((a) => a.status == MedAppointmentStatus.completed)
            .length ??
        0;

    final bottomClearance = MediaQuery.of(context).padding.bottom + 110;

    return RefreshIndicator(
      color: modeTheme.primary,
      onRefresh: _refreshAll,
      child: ListView(
        physics: const AlwaysScrollableScrollPhysics(),
        padding: EdgeInsets.only(bottom: bottomClearance),
        children: [
          ProfileSharedHeader(
            profile: widget.profile,
            mode: TeritoryMode.med,
            ringColor: modeTheme.primary,
            rolePill: _MedRolePill(
              facility: facility,
              donor: donor,
              modeTheme: modeTheme,
            ),
            primaryActionLabel: 'Appointments',
            primaryActionIcon: Icons.calendar_month_rounded,
            onPrimaryAction: () => context.go('/trips'),
            secondaryActionLabel: 'Labs & Care',
            secondaryActionIcon: Icons.biotech_rounded,
            onSecondaryAction: () => context.go('/rankings'),
          ),
          const SizedBox(height: 16),

          // ── Med KPI Grid (4 Metrics) ──────────────────────────────────
          Padding(
            padding: const EdgeInsets.symmetric(horizontal: 16),
            child: _MedKpiGrid(
              upcomingValue: appointmentsAsync.hasValue
                  ? '${appointments!.upcoming.length}'
                  : (appointmentsAsync.isLoading ? '—' : '0'),
              completedValue: appointmentsAsync.hasValue
                  ? '$completedVisitsCount'
                  : (appointmentsAsync.isLoading ? '—' : '0'),
              familyValue: membersAsync.hasValue
                  ? '${members.length}'
                  : (membersAsync.isLoading ? '—' : '0'),
              savedValue: savedAsync.hasValue
                  ? '${savedClinics.length}'
                  : (savedAsync.isLoading ? '—' : '0'),
              modeTheme: modeTheme,
            ),
          ),
          const SizedBox(height: 18),

          // ── Partner Facility / Clinic Desk Card ───────────────────────
          Padding(
            padding: const EdgeInsets.symmetric(horizontal: 16),
            child: _PartnerFacilitySection(
              facilityAsync: facilityAsync,
              center: center,
              modeTheme: modeTheme,
              onRetry: () => ref.read(myMedFacilityProvider.notifier).refresh(),
              onOpenDesk: (fac) =>
                  ClinicDeskSheet.show(context, initialFacility: fac),
              onRegisterOrEdit: (existing) => RegisterFacilitySheet.show(
                context,
                existingFacility: existing,
                initialCenter: (existing != null &&
                        (existing.lat != 0 || existing.lng != 0))
                    ? existing.coordinates
                    : center,
              ),
            ),
          ),
          const SizedBox(height: 18),

          // ── Blood Donor & Emergency Identity Card ─────────────────────
          Padding(
            padding: const EdgeInsets.symmetric(horizontal: 16),
            child: _BloodDonorSection(
              donorAsync: donorAsync,
              togglingAvailability: _togglingBloodDonor,
              onToggleAvailability: _toggleBloodDonorAvailability,
              onOpenSetupOrEdit: (existing) =>
                  _openBloodDonorDialog(existing: existing),
              onRetry: () => ref.read(myBloodDonorProvider.notifier).refresh(),
            ),
          ),
          const SizedBox(height: 22),

          // ── Family Patient Members Section ────────────────────────────
          _SectionHeader(
            title: 'Family Patient Members',
            actionLabel: '+ Add Member',
            onAction: () => _openFamilyMemberModal(),
          ),
          const SizedBox(height: 10),
          _FamilyMembersSection(
            membersAsync: membersAsync,
            deletingMemberId: _deletingMemberId,
            modeTheme: modeTheme,
            onAddMember: () => _openFamilyMemberModal(),
            onEditMember: (member) => _openFamilyMemberModal(existing: member),
            onDeleteMember: _confirmDeleteMember,
            onRetry: () => ref.read(myFamilyMembersProvider.notifier).refresh(),
          ),
          const SizedBox(height: 22),

          // ── Health Locker Summary ─────────────────────────────────────
          _SectionHeader(
            title: 'Health Locker',
            actionLabel: 'Labs & Care',
            onAction: () => context.go('/rankings'),
          ),
          const SizedBox(height: 10),
          Padding(
            padding: const EdgeInsets.symmetric(horizontal: 16),
            child: _HealthLockerSection(
              lockerAsync: lockerAsync,
              modeTheme: modeTheme,
              onRetry: () => ref.read(myHealthLockerProvider.notifier).refresh(),
              onTapEntry: _showHealthRecordDetail,
            ),
          ),
          const SizedBox(height: 22),

          // ── Saved Clinics & Pharmacies ────────────────────────────────
          _SectionHeader(
            title: 'Saved Clinics & Pharmacies',
            actionLabel: savedClinics.isNotEmpty ? 'Care Map' : null,
            onAction: savedClinics.isNotEmpty ? () => context.go('/') : null,
          ),
          const SizedBox(height: 10),
          Padding(
            padding: const EdgeInsets.symmetric(horizontal: 16),
            child: _SavedClinicsSection(
              savedAsync: savedAsync,
              transport: transport,
              modeTheme: modeTheme,
              onRetry: () => ref.invalidate(savedMedClinicsProvider),
              onOpenClinic: (clinic) => ClinicDetailSheet.show(
                context,
                facilityId: clinic.id,
                initialFacility: clinic,
                dateStr: effectiveDateStr,
                transport: transport,
              ),
            ),
          ),
        ],
      ),
    );
  }
}

// ─── Role Pill & KPI Grid ─────────────────────────────────────────────────

class _MedRolePill extends StatelessWidget {
  const _MedRolePill({
    required this.facility,
    required this.donor,
    required this.modeTheme,
  });

  final MedFacilityModel? facility;
  final BloodDonorProfileModel? donor;
  final ModeThemeData modeTheme;

  @override
  Widget build(BuildContext context) {
    final String label;
    final IconData icon;
    final Color bg;
    final Color border;
    final Color fg;

    if (facility != null) {
      label = 'Clinic Partner · ${facility!.name}';
      icon = facility!.isVerified
          ? Icons.verified_rounded
          : facility!.facilityType.icon;
      bg = modeTheme.primaryLight;
      border = modeTheme.primary.withValues(alpha: 0.30);
      fg = modeTheme.primaryDark;
    } else if (donor != null) {
      label = 'Blood Donor · ${donor!.bloodGroup.label}';
      icon = Icons.bloodtype_rounded;
      bg = _kCrimsonLight;
      border = _kCrimson.withValues(alpha: 0.30);
      fg = _kCrimsonDark;
    } else {
      label = 'Patient & Family Care';
      icon = Icons.health_and_safety_rounded;
      bg = modeTheme.primaryLight;
      border = modeTheme.primary.withValues(alpha: 0.28);
      fg = modeTheme.primaryDark;
    }

    return Container(
      padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 4),
      decoration: BoxDecoration(
        color: bg,
        borderRadius: BorderRadius.circular(20),
        border: Border.all(color: border),
      ),
      child: Row(
        mainAxisSize: MainAxisSize.min,
        children: [
          Icon(icon, size: 13.5, color: fg),
          const SizedBox(width: 5),
          Flexible(
            child: Text(
              label,
              maxLines: 1,
              overflow: TextOverflow.ellipsis,
              style: GoogleFonts.plusJakartaSans(
                fontSize: 11.5,
                fontWeight: FontWeight.w700,
                color: fg,
              ),
            ),
          ),
        ],
      ),
    );
  }
}

class _MedKpiGrid extends StatelessWidget {
  const _MedKpiGrid({
    required this.upcomingValue,
    required this.completedValue,
    required this.familyValue,
    required this.savedValue,
    required this.modeTheme,
  });

  final String upcomingValue;
  final String completedValue;
  final String familyValue;
  final String savedValue;
  final ModeThemeData modeTheme;

  @override
  Widget build(BuildContext context) {
    return Column(
      children: [
        Row(
          children: [
            Expanded(
              child: ProfileKpiCard(
                value: upcomingValue,
                label: 'Upcoming',
                icon: Icons.event_available_rounded,
                color: modeTheme.primary,
              ),
            ),
            const SizedBox(width: 10),
            Expanded(
              child: ProfileKpiCard(
                value: completedValue,
                label: 'Completed',
                icon: Icons.task_alt_rounded,
                color: TeritoryColors.emeraldGreen,
              ),
            ),
          ],
        ),
        const SizedBox(height: 10),
        Row(
          children: [
            Expanded(
              child: ProfileKpiCard(
                value: familyValue,
                label: 'Family',
                icon: Icons.family_restroom_rounded,
                color: TeritoryColors.sapphireBlue,
              ),
            ),
            const SizedBox(width: 10),
            Expanded(
              child: ProfileKpiCard(
                value: savedValue,
                label: 'Saved',
                icon: Icons.bookmark_rounded,
                color: TeritoryColors.expiredRed,
              ),
            ),
          ],
        ),
      ],
    );
  }
}

// ─── Partner Facility / Clinic Desk Card ──────────────────────────────────

class _PartnerFacilitySection extends StatelessWidget {
  const _PartnerFacilitySection({
    required this.facilityAsync,
    required this.center,
    required this.modeTheme,
    required this.onRetry,
    required this.onOpenDesk,
    required this.onRegisterOrEdit,
  });

  final AsyncValue<MedFacilityModel?> facilityAsync;
  final LatLng center;
  final ModeThemeData modeTheme;
  final VoidCallback onRetry;
  final ValueChanged<MedFacilityModel> onOpenDesk;
  final ValueChanged<MedFacilityModel?> onRegisterOrEdit;

  @override
  Widget build(BuildContext context) {
    if (facilityAsync.isLoading && !facilityAsync.hasValue) {
      return _SectionLoadingCard(color: modeTheme.primary);
    }

    if (facilityAsync.hasError && !facilityAsync.hasValue) {
      return _SectionErrorCard(
        message: facilityAsync.error is ApiException
            ? (facilityAsync.error as ApiException).message
            : 'Could not load your clinic or pharmacy profile.',
        onRetry: onRetry,
        accentColor: modeTheme.primaryDark,
      );
    }

    final facility = facilityAsync.valueOrNull;
    if (facility == null) {
      return _RegisterFacilityPromptCard(
        modeTheme: modeTheme,
        onRegister: () => onRegisterOrEdit(null),
      );
    }

    final doctorsCount = facility.doctors.length;
    final appointmentsCount = facility.appointmentsCount;
    final isOpen = facility.isOpenNow;

    return Container(
      padding: const EdgeInsets.all(16),
      decoration: BoxDecoration(
        gradient: const LinearGradient(
          colors: [_kMedTealDeep, _kMedTealDark],
          begin: Alignment.topLeft,
          end: Alignment.bottomRight,
        ),
        borderRadius: BorderRadius.circular(20),
        boxShadow: [
          BoxShadow(
            color: _kMedTealDeep.withValues(alpha: 0.24),
            blurRadius: 16,
            offset: const Offset(0, 6),
          ),
        ],
      ),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Row(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Container(
                padding: const EdgeInsets.all(10),
                decoration: BoxDecoration(
                  color: Colors.white.withValues(alpha: 0.15),
                  borderRadius: BorderRadius.circular(14),
                ),
                child: Icon(
                  facility.facilityType.icon,
                  color: Colors.white,
                  size: 24,
                ),
              ),
              const SizedBox(width: 12),
              Expanded(
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Text(
                      facility.name,
                      maxLines: 2,
                      overflow: TextOverflow.ellipsis,
                      style: GoogleFonts.plusJakartaSans(
                        fontSize: 16.5,
                        fontWeight: FontWeight.w800,
                        color: Colors.white,
                      ),
                    ),
                    const SizedBox(height: 6),
                    Wrap(
                      spacing: 6,
                      runSpacing: 6,
                      children: [
                        _DarkBadge(
                          icon: facility.facilityType.icon,
                          label: facility.facilityType.label,
                        ),
                        _DarkBadge(
                          icon: facility.isVerified
                              ? Icons.verified_rounded
                              : Icons.pending_outlined,
                          label: facility.isVerified
                              ? 'Verified Partner'
                              : 'Pending Verification',
                          iconColor: facility.isVerified
                              ? const Color(0xFF6EE7B7)
                              : const Color(0xFFFDE68A),
                        ),
                        Container(
                          padding: const EdgeInsets.symmetric(
                            horizontal: 8,
                            vertical: 3,
                          ),
                          decoration: BoxDecoration(
                            color: Colors.black.withValues(alpha: 0.22),
                            borderRadius: BorderRadius.circular(10),
                          ),
                          child: Row(
                            mainAxisSize: MainAxisSize.min,
                            children: [
                              Container(
                                width: 7,
                                height: 7,
                                decoration: BoxDecoration(
                                  color: isOpen
                                      ? const Color(0xFF34D399)
                                      : const Color(0xFFF87171),
                                  shape: BoxShape.circle,
                                ),
                              ),
                              const SizedBox(width: 5),
                              Text(
                                isOpen ? 'Open Now' : 'Closed',
                                style: GoogleFonts.plusJakartaSans(
                                  fontSize: 11,
                                  fontWeight: FontWeight.w700,
                                  color: Colors.white,
                                ),
                              ),
                            ],
                          ),
                        ),
                      ],
                    ),
                  ],
                ),
              ),
            ],
          ),
          const SizedBox(height: 14),
          Wrap(
            spacing: 8,
            runSpacing: 8,
            children: [
              _DarkMetaChip(
                icon: Icons.medical_services_outlined,
                label:
                    '$doctorsCount ${doctorsCount == 1 ? 'Doctor' : 'Doctors'}',
              ),
              _DarkMetaChip(
                icon: Icons.calendar_today_rounded,
                label:
                    '$appointmentsCount ${appointmentsCount == 1 ? 'Appointment' : 'Appointments'}',
              ),
              if (facility.locality.trim().isNotEmpty)
                _DarkMetaChip(
                  icon: Icons.place_outlined,
                  label: facility.locality.trim(),
                ),
            ],
          ),
          const SizedBox(height: 14),
          Row(
            children: [
              Expanded(
                child: ElevatedButton.icon(
                  onPressed: () => onOpenDesk(facility),
                  icon: const Icon(Icons.medical_information_rounded, size: 17),
                  label: Text(
                    'Open Clinic Desk',
                    maxLines: 1,
                    overflow: TextOverflow.ellipsis,
                    style: GoogleFonts.plusJakartaSans(
                      fontSize: 12.5,
                      fontWeight: FontWeight.w800,
                    ),
                  ),
                  style: ElevatedButton.styleFrom(
                    backgroundColor: Colors.white,
                    foregroundColor: _kMedTealDeep,
                    elevation: 0,
                    padding: const EdgeInsets.symmetric(vertical: 11),
                    shape: RoundedRectangleBorder(
                      borderRadius: BorderRadius.circular(12),
                    ),
                  ),
                ),
              ),
              const SizedBox(width: 10),
              Expanded(
                child: OutlinedButton.icon(
                  onPressed: () => onRegisterOrEdit(facility),
                  icon: const Icon(Icons.edit_outlined, size: 16),
                  label: Text(
                    'Edit Facility',
                    maxLines: 1,
                    overflow: TextOverflow.ellipsis,
                    style: GoogleFonts.plusJakartaSans(
                      fontSize: 12.5,
                      fontWeight: FontWeight.w700,
                    ),
                  ),
                  style: OutlinedButton.styleFrom(
                    foregroundColor: Colors.white,
                    backgroundColor: Colors.white.withValues(alpha: 0.12),
                    side: BorderSide(
                      color: Colors.white.withValues(alpha: 0.38),
                    ),
                    padding: const EdgeInsets.symmetric(vertical: 11),
                    shape: RoundedRectangleBorder(
                      borderRadius: BorderRadius.circular(12),
                    ),
                  ),
                ),
              ),
            ],
          ),
        ],
      ),
    );
  }
}

class _RegisterFacilityPromptCard extends StatelessWidget {
  const _RegisterFacilityPromptCard({
    required this.modeTheme,
    required this.onRegister,
  });

  final ModeThemeData modeTheme;
  final VoidCallback onRegister;

  @override
  Widget build(BuildContext context) {
    return Container(
      padding: const EdgeInsets.all(16),
      decoration: BoxDecoration(
        gradient: LinearGradient(
          colors: [modeTheme.primaryLight, const Color(0xFFCFFAFE)],
          begin: Alignment.topLeft,
          end: Alignment.bottomRight,
        ),
        borderRadius: BorderRadius.circular(20),
        border: Border.all(color: modeTheme.primary.withValues(alpha: 0.28)),
      ),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Row(
            children: [
              Container(
                padding: const EdgeInsets.all(10),
                decoration: BoxDecoration(
                  color: modeTheme.primary,
                  borderRadius: BorderRadius.circular(13),
                ),
                child: const Icon(
                  Icons.local_hospital_rounded,
                  color: Colors.white,
                  size: 22,
                ),
              ),
              const SizedBox(width: 12),
              Expanded(
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Text(
                      'Register Your Clinic, Lab or Pharmacy',
                      style: GoogleFonts.plusJakartaSans(
                        fontSize: 15,
                        fontWeight: FontWeight.w800,
                        color: _kMedTealDeep,
                      ),
                    ),
                    const SizedBox(height: 2),
                    Text(
                      'Single-map live slots, token queue & ETA',
                      style: GoogleFonts.plusJakartaSans(
                        fontSize: 12,
                        fontWeight: FontWeight.w700,
                        color: modeTheme.primaryDark,
                      ),
                    ),
                  ],
                ),
              ),
            ],
          ),
          const SizedBox(height: 10),
          Text(
            'Go live on Teritory Med\'s single map so nearby patients can see your real-time open slots, live token queue, and road ETA—or send lab and pharmacy orders directly.',
            style: GoogleFonts.plusJakartaSans(
              fontSize: 12.5,
              color: TeritoryColors.textSecondary,
              height: 1.4,
            ),
          ),
          const SizedBox(height: 14),
          SizedBox(
            width: double.infinity,
            child: FilledButton.icon(
              onPressed: onRegister,
              icon: const Icon(Icons.add_business_rounded, size: 18),
              label: Text(
                'Register Clinic, Lab or Pharmacy',
                style: GoogleFonts.plusJakartaSans(
                  fontSize: 13,
                  fontWeight: FontWeight.w800,
                ),
              ),
              style: FilledButton.styleFrom(
                backgroundColor: modeTheme.primary,
                foregroundColor: Colors.white,
                padding: const EdgeInsets.symmetric(vertical: 12),
                shape: RoundedRectangleBorder(
                  borderRadius: BorderRadius.circular(12),
                ),
              ),
            ),
          ),
        ],
      ),
    );
  }
}

class _DarkBadge extends StatelessWidget {
  const _DarkBadge({
    required this.icon,
    required this.label,
    this.iconColor = const Color(0xFFA5F3FC),
  });

  final IconData icon;
  final String label;
  final Color iconColor;

  @override
  Widget build(BuildContext context) {
    return Container(
      padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 3),
      decoration: BoxDecoration(
        color: Colors.black.withValues(alpha: 0.22),
        borderRadius: BorderRadius.circular(10),
      ),
      child: Row(
        mainAxisSize: MainAxisSize.min,
        children: [
          Icon(icon, size: 12.5, color: iconColor),
          const SizedBox(width: 4),
          Text(
            label,
            style: GoogleFonts.plusJakartaSans(
              fontSize: 11,
              fontWeight: FontWeight.w700,
              color: Colors.white,
            ),
          ),
        ],
      ),
    );
  }
}

class _DarkMetaChip extends StatelessWidget {
  const _DarkMetaChip({required this.icon, required this.label});

  final IconData icon;
  final String label;

  @override
  Widget build(BuildContext context) {
    return Container(
      padding: const EdgeInsets.symmetric(horizontal: 9, vertical: 5),
      decoration: BoxDecoration(
        color: Colors.white.withValues(alpha: 0.14),
        borderRadius: BorderRadius.circular(12),
      ),
      child: Row(
        mainAxisSize: MainAxisSize.min,
        children: [
          Icon(icon, size: 13, color: const Color(0xFFA5F3FC)),
          const SizedBox(width: 5),
          Text(
            label,
            style: GoogleFonts.plusJakartaSans(
              fontSize: 11.5,
              fontWeight: FontWeight.w700,
              color: Colors.white,
            ),
          ),
        ],
      ),
    );
  }
}

// ─── Blood Donor & Emergency Identity Section ─────────────────────────────

class _BloodDonorSection extends StatelessWidget {
  const _BloodDonorSection({
    required this.donorAsync,
    required this.togglingAvailability,
    required this.onToggleAvailability,
    required this.onOpenSetupOrEdit,
    required this.onRetry,
  });

  final AsyncValue<BloodDonorProfileModel?> donorAsync;
  final bool togglingAvailability;
  final ValueChanged<bool> onToggleAvailability;
  final ValueChanged<BloodDonorProfileModel?> onOpenSetupOrEdit;
  final VoidCallback onRetry;

  @override
  Widget build(BuildContext context) {
    if (donorAsync.isLoading && !donorAsync.hasValue) {
      return const _SectionLoadingCard(color: _kCrimson);
    }

    if (donorAsync.hasError && !donorAsync.hasValue) {
      return _SectionErrorCard(
        message: donorAsync.error is ApiException
            ? (donorAsync.error as ApiException).message
            : 'Could not load your Blood Donor profile.',
        onRetry: onRetry,
        accentColor: _kCrimsonDark,
      );
    }

    final donor = donorAsync.valueOrNull;
    if (donor == null) {
      return Container(
        padding: const EdgeInsets.all(16),
        decoration: BoxDecoration(
          gradient: const LinearGradient(
            colors: [_kCrimsonLight, Colors.white],
            begin: Alignment.topLeft,
            end: Alignment.bottomRight,
          ),
          borderRadius: BorderRadius.circular(18),
          border: Border.all(color: _kCrimson.withValues(alpha: 0.25)),
        ),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Row(
              children: [
                Container(
                  padding: const EdgeInsets.all(9),
                  decoration: BoxDecoration(
                    color: _kCrimson.withValues(alpha: 0.12),
                    borderRadius: BorderRadius.circular(12),
                  ),
                  child: const Icon(
                    Icons.bloodtype_rounded,
                    size: 21,
                    color: _kCrimson,
                  ),
                ),
                const SizedBox(width: 12),
                Expanded(
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      Text(
                        'Blood Donor & Emergency Identity',
                        style: GoogleFonts.plusJakartaSans(
                          fontSize: 14.5,
                          fontWeight: FontWeight.w800,
                          color: TeritoryColors.textPrimary,
                        ),
                      ),
                      const SizedBox(height: 2),
                      Text(
                        'Respond to verified nearby Blood SOS alerts within your radius.',
                        style: GoogleFonts.plusJakartaSans(
                          fontSize: 12,
                          color: TeritoryColors.textSecondary,
                          height: 1.35,
                        ),
                      ),
                    ],
                  ),
                ),
              ],
            ),
            const SizedBox(height: 14),
            SizedBox(
              width: double.infinity,
              child: FilledButton.icon(
                onPressed: () => onOpenSetupOrEdit(null),
                icon: const Icon(Icons.bloodtype_rounded, size: 18),
                label: Text(
                  'Join Local Blood Donor Network',
                  style: GoogleFonts.plusJakartaSans(
                    fontSize: 13,
                    fontWeight: FontWeight.w800,
                  ),
                ),
                style: FilledButton.styleFrom(
                  backgroundColor: _kCrimson,
                  foregroundColor: Colors.white,
                  padding: const EdgeInsets.symmetric(vertical: 11),
                  shape: RoundedRectangleBorder(
                    borderRadius: BorderRadius.circular(12),
                  ),
                ),
              ),
            ),
          ],
        ),
      );
    }

    final radiusText = '${donor.radiusKm.round()} km radius';
    final donatedText = donor.lastDonatedAt != null
        ? ' · Last donated ${DateFormat('dd MMM yy').format(donor.lastDonatedAt!)}'
        : '';

    return Container(
      padding: const EdgeInsets.all(15),
      decoration: BoxDecoration(
        color: Colors.white,
        borderRadius: BorderRadius.circular(18),
        border: Border.all(color: TeritoryColors.border),
      ),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Row(
            children: [
              Container(
                width: 48,
                height: 48,
                decoration: BoxDecoration(
                  color: _kCrimsonLight,
                  borderRadius: BorderRadius.circular(14),
                  border: Border.all(color: _kCrimson.withValues(alpha: 0.35)),
                ),
                alignment: Alignment.center,
                child: Text(
                  donor.bloodGroup.label,
                  style: GoogleFonts.plusJakartaSans(
                    fontSize: 16,
                    fontWeight: FontWeight.w900,
                    color: _kCrimsonDark,
                  ),
                ),
              ),
              const SizedBox(width: 12),
              Expanded(
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Text(
                      'Blood Donor Identity',
                      style: GoogleFonts.plusJakartaSans(
                        fontSize: 14.5,
                        fontWeight: FontWeight.w800,
                        color: TeritoryColors.textPrimary,
                      ),
                    ),
                    const SizedBox(height: 2),
                    Text(
                      '$radiusText$donatedText',
                      maxLines: 1,
                      overflow: TextOverflow.ellipsis,
                      style: GoogleFonts.plusJakartaSans(
                        fontSize: 12,
                        fontWeight: FontWeight.w600,
                        color: TeritoryColors.textSecondary,
                      ),
                    ),
                  ],
                ),
              ),
              OutlinedButton.icon(
                onPressed: () => onOpenSetupOrEdit(donor),
                icon: const Icon(Icons.edit_outlined, size: 15),
                label: Text(
                  'Edit',
                  style: GoogleFonts.plusJakartaSans(
                    fontSize: 12,
                    fontWeight: FontWeight.w700,
                  ),
                ),
                style: OutlinedButton.styleFrom(
                  foregroundColor: TeritoryColors.textPrimary,
                  side: const BorderSide(color: TeritoryColors.border),
                  visualDensity: VisualDensity.compact,
                  padding: const EdgeInsets.symmetric(
                    horizontal: 10,
                    vertical: 6,
                  ),
                  shape: RoundedRectangleBorder(
                    borderRadius: BorderRadius.circular(10),
                  ),
                ),
              ),
            ],
          ),
          const SizedBox(height: 12),
          Container(
            padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 8),
            decoration: BoxDecoration(
              color: donor.isAvailable
                  ? const Color(0xFFECFDF5)
                  : TeritoryColors.surfaceContainer,
              borderRadius: BorderRadius.circular(14),
              border: Border.all(
                color: donor.isAvailable
                    ? TeritoryColors.validatedGreen.withValues(alpha: 0.35)
                    : TeritoryColors.border,
              ),
            ),
            child: Row(
              children: [
                Container(
                  width: 9,
                  height: 9,
                  decoration: BoxDecoration(
                    color: donor.isAvailable
                        ? TeritoryColors.validatedGreen
                        : TeritoryColors.textMuted,
                    shape: BoxShape.circle,
                  ),
                ),
                const SizedBox(width: 9),
                Expanded(
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      Text(
                        'Available for Blood SOS',
                        style: GoogleFonts.plusJakartaSans(
                          fontSize: 13,
                          fontWeight: FontWeight.w800,
                          color: TeritoryColors.textPrimary,
                        ),
                      ),
                      Text(
                        donor.isAvailable
                            ? 'Receiving urgent local requests within ${donor.radiusKm.round()} km'
                            : 'Paused from emergency Blood SOS notifications',
                        style: GoogleFonts.plusJakartaSans(
                          fontSize: 11,
                          color: TeritoryColors.textSecondary,
                        ),
                      ),
                    ],
                  ),
                ),
                if (togglingAvailability)
                  const Padding(
                    padding: EdgeInsets.symmetric(horizontal: 12),
                    child: SizedBox(
                      width: 20,
                      height: 20,
                      child: CircularProgressIndicator(
                        strokeWidth: 2,
                        color: _kCrimson,
                      ),
                    ),
                  )
                else
                  Switch(
                    value: donor.isAvailable,
                    activeThumbColor: TeritoryColors.validatedGreen,
                    activeTrackColor: const Color(0xFFA7F3D0),
                    inactiveThumbColor: Colors.white,
                    inactiveTrackColor: TeritoryColors.border,
                    onChanged: onToggleAvailability,
                  ),
              ],
            ),
          ),
        ],
      ),
    );
  }
}

class _BloodDonorDialog extends StatefulWidget {
  const _BloodDonorDialog({
    required this.existing,
    required this.onSave,
  });

  final BloodDonorProfileModel? existing;
  final Future<void> Function(
    BloodGroup bloodGroup,
    double radiusKm,
    bool isAvailable,
    DateTime? lastDonatedAt,
  ) onSave;

  @override
  State<_BloodDonorDialog> createState() => _BloodDonorDialogState();
}

class _BloodDonorDialogState extends State<_BloodDonorDialog> {
  late BloodGroup _selectedGroup;
  late double _radiusKm;
  late bool _isAvailable;
  DateTime? _lastDonatedAt;
  bool _saving = false;
  String? _error;

  @override
  void initState() {
    super.initState();
    _selectedGroup = widget.existing?.bloodGroup ?? BloodGroup.oPos;
    _radiusKm = (widget.existing?.radiusKm ?? 10).clamp(2.0, 50.0);
    _isAvailable = widget.existing?.isAvailable ?? true;
    _lastDonatedAt = widget.existing?.lastDonatedAt;
  }

  Future<void> _pickLastDonatedDate() async {
    final now = DateTime.now();
    final picked = await showDatePicker(
      context: context,
      initialDate: _lastDonatedAt ?? now,
      firstDate: DateTime(now.year - 5),
      lastDate: now,
    );
    if (picked != null && mounted) {
      setState(() => _lastDonatedAt = picked);
    }
  }

  Future<void> _submit() async {
    if (_saving) return;
    setState(() {
      _saving = true;
      _error = null;
    });
    try {
      await widget.onSave(_selectedGroup, _radiusKm, _isAvailable, _lastDonatedAt);
    } catch (e) {
      if (!mounted) return;
      setState(() {
        _saving = false;
        _error = e is ApiException
            ? e.message
            : 'Could not save blood donor profile: $e';
      });
    }
  }

  @override
  Widget build(BuildContext context) {
    return AlertDialog(
      backgroundColor: Colors.white,
      shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(22)),
      title: Row(
        children: [
          Container(
            padding: const EdgeInsets.all(8),
            decoration: BoxDecoration(
              color: _kCrimsonLight,
              borderRadius: BorderRadius.circular(10),
            ),
            child: const Icon(
              Icons.bloodtype_rounded,
              color: _kCrimson,
              size: 20,
            ),
          ),
          const SizedBox(width: 10),
          Expanded(
            child: Text(
              widget.existing == null
                  ? 'Join Blood Donor Network'
                  : 'Edit Blood Donor Profile',
              style: GoogleFonts.plusJakartaSans(
                fontSize: 16.5,
                fontWeight: FontWeight.w800,
                color: TeritoryColors.textPrimary,
              ),
            ),
          ),
        ],
      ),
      content: SingleChildScrollView(
        child: Column(
          mainAxisSize: MainAxisSize.min,
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Text(
              'Blood Group',
              style: GoogleFonts.plusJakartaSans(
                fontSize: 12.5,
                fontWeight: FontWeight.w700,
                color: TeritoryColors.textSecondary,
              ),
            ),
            const SizedBox(height: 8),
            Wrap(
              spacing: 8,
              runSpacing: 8,
              children: BloodGroup.values.map((group) {
                final selected = group == _selectedGroup;
                return ChoiceChip(
                  label: Text(group.label),
                  selected: selected,
                  onSelected: _saving
                      ? null
                      : (_) => setState(() => _selectedGroup = group),
                  selectedColor: _kCrimsonLight,
                  labelStyle: GoogleFonts.plusJakartaSans(
                    fontSize: 12.5,
                    fontWeight: FontWeight.w800,
                    color: selected ? _kCrimsonDark : TeritoryColors.textPrimary,
                  ),
                  side: BorderSide(
                    color: selected ? _kCrimson : TeritoryColors.border,
                  ),
                );
              }).toList(),
            ),
            const SizedBox(height: 16),
            Row(
              mainAxisAlignment: MainAxisAlignment.spaceBetween,
              children: [
                Text(
                  'SOS Alert Radius',
                  style: GoogleFonts.plusJakartaSans(
                    fontSize: 12.5,
                    fontWeight: FontWeight.w700,
                    color: TeritoryColors.textSecondary,
                  ),
                ),
                Text(
                  '${_radiusKm.round()} km',
                  style: GoogleFonts.plusJakartaSans(
                    fontSize: 13.5,
                    fontWeight: FontWeight.w800,
                    color: _kCrimsonDark,
                  ),
                ),
              ],
            ),
            Slider(
              value: _radiusKm,
              min: 2,
              max: 50,
              divisions: 48,
              activeColor: _kCrimson,
              onChanged: _saving
                  ? null
                  : (v) => setState(() => _radiusKm = v.roundToDouble()),
            ),
            Wrap(
              spacing: 6,
              children: [5, 10, 15, 25, 50].map((km) {
                final selected = _radiusKm.round() == km;
                return ChoiceChip(
                  label: Text('$km km'),
                  selected: selected,
                  visualDensity: VisualDensity.compact,
                  selectedColor: _kCrimsonLight,
                  labelStyle: GoogleFonts.plusJakartaSans(
                    fontSize: 11,
                    fontWeight: FontWeight.w700,
                    color: selected ? _kCrimsonDark : TeritoryColors.textSecondary,
                  ),
                  onSelected: _saving
                      ? null
                      : (_) => setState(() => _radiusKm = km.toDouble()),
                );
              }).toList(),
            ),
            const SizedBox(height: 12),
            InkWell(
              onTap: _saving ? null : _pickLastDonatedDate,
              borderRadius: BorderRadius.circular(12),
              child: Container(
                padding: const EdgeInsets.symmetric(
                  horizontal: 12,
                  vertical: 10,
                ),
                decoration: BoxDecoration(
                  color: TeritoryColors.surfaceContainer,
                  borderRadius: BorderRadius.circular(12),
                  border: Border.all(color: TeritoryColors.border),
                ),
                child: Row(
                  children: [
                    const Icon(
                      Icons.calendar_today_rounded,
                      size: 16,
                      color: TeritoryColors.textSecondary,
                    ),
                    const SizedBox(width: 8),
                    Expanded(
                      child: Text(
                        _lastDonatedAt != null
                            ? 'Last donated: ${DateFormat('dd MMM yyyy').format(_lastDonatedAt!)}'
                            : 'Last donated date (optional)',
                        style: GoogleFonts.plusJakartaSans(
                          fontSize: 12,
                          fontWeight: FontWeight.w600,
                          color: _lastDonatedAt != null
                              ? TeritoryColors.textPrimary
                              : TeritoryColors.textSecondary,
                        ),
                      ),
                    ),
                    if (_lastDonatedAt != null)
                      IconButton(
                        icon: const Icon(Icons.close_rounded, size: 16),
                        visualDensity: VisualDensity.compact,
                        padding: EdgeInsets.zero,
                        constraints: const BoxConstraints(),
                        onPressed: _saving
                            ? null
                            : () => setState(() => _lastDonatedAt = null),
                      ),
                  ],
                ),
              ),
            ),
            const SizedBox(height: 10),
            SwitchListTile.adaptive(
              value: _isAvailable,
              contentPadding: EdgeInsets.zero,
              activeTrackColor: const Color(0xFFA7F3D0),
              activeThumbColor: TeritoryColors.validatedGreen,
              title: Text(
                'Available for Blood SOS',
                style: GoogleFonts.plusJakartaSans(
                  fontSize: 13,
                  fontWeight: FontWeight.w700,
                ),
              ),
              onChanged: _saving
                  ? null
                  : (val) => setState(() => _isAvailable = val),
            ),
            if (_error != null) ...[
              const SizedBox(height: 6),
              Text(
                _error!,
                style: GoogleFonts.plusJakartaSans(
                  fontSize: 12,
                  color: _kCrimsonDark,
                  fontWeight: FontWeight.w600,
                ),
              ),
            ],
          ],
        ),
      ),
      actions: [
        TextButton(
          onPressed: _saving ? null : () => Navigator.of(context).pop(),
          child: const Text('Cancel'),
        ),
        FilledButton(
          style: FilledButton.styleFrom(backgroundColor: _kCrimson),
          onPressed: _saving ? null : _submit,
          child: _saving
              ? const SizedBox(
                  width: 16,
                  height: 16,
                  child: CircularProgressIndicator(
                    strokeWidth: 2,
                    color: Colors.white,
                  ),
                )
              : const Text('Save Donor'),
        ),
      ],
    );
  }
}

// ─── Family Patient Members Section ───────────────────────────────────────

class _FamilyMembersSection extends StatelessWidget {
  const _FamilyMembersSection({
    required this.membersAsync,
    required this.deletingMemberId,
    required this.modeTheme,
    required this.onAddMember,
    required this.onEditMember,
    required this.onDeleteMember,
    required this.onRetry,
  });

  final AsyncValue<List<PatientMemberModel>> membersAsync;
  final String? deletingMemberId;
  final ModeThemeData modeTheme;
  final VoidCallback onAddMember;
  final ValueChanged<PatientMemberModel> onEditMember;
  final ValueChanged<PatientMemberModel> onDeleteMember;
  final VoidCallback onRetry;

  @override
  Widget build(BuildContext context) {
    return membersAsync.when(
      loading: () => Padding(
        padding: const EdgeInsets.symmetric(horizontal: 16),
        child: _SectionLoadingCard(color: modeTheme.primary),
      ),
      error: (err, _) => Padding(
        padding: const EdgeInsets.symmetric(horizontal: 16),
        child: _SectionErrorCard(
          message: err is ApiException
              ? err.message
              : 'Could not load family patient members.',
          onRetry: onRetry,
          accentColor: modeTheme.primaryDark,
        ),
      ),
      data: (members) {
        if (members.isEmpty) {
          return Padding(
            padding: const EdgeInsets.symmetric(horizontal: 16),
            child: Container(
              padding: const EdgeInsets.all(16),
              decoration: BoxDecoration(
                color: Colors.white,
                borderRadius: BorderRadius.circular(18),
                border: Border.all(color: TeritoryColors.border),
              ),
              child: Row(
                children: [
                  Container(
                    padding: const EdgeInsets.all(10),
                    decoration: BoxDecoration(
                      color: modeTheme.primaryLight,
                      borderRadius: BorderRadius.circular(12),
                    ),
                    child: Icon(
                      Icons.family_restroom_rounded,
                      color: modeTheme.primaryDark,
                      size: 22,
                    ),
                  ),
                  const SizedBox(width: 12),
                  Expanded(
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        Text(
                          'No family members added yet',
                          style: GoogleFonts.plusJakartaSans(
                            fontSize: 13.5,
                            fontWeight: FontWeight.w800,
                            color: TeritoryColors.textPrimary,
                          ),
                        ),
                        const SizedBox(height: 2),
                        Text(
                          'Save parents, kids, or dependents with blood group & allergies for 1-tap booking.',
                          style: GoogleFonts.plusJakartaSans(
                            fontSize: 12,
                            color: TeritoryColors.textSecondary,
                            height: 1.35,
                          ),
                        ),
                      ],
                    ),
                  ),
                  const SizedBox(width: 8),
                  FilledButton(
                    onPressed: onAddMember,
                    style: FilledButton.styleFrom(
                      backgroundColor: modeTheme.primary,
                      visualDensity: VisualDensity.compact,
                      shape: RoundedRectangleBorder(
                        borderRadius: BorderRadius.circular(10),
                      ),
                    ),
                    child: const Text('Add'),
                  ),
                ],
              ),
            ),
          );
        }

        return SizedBox(
          height: 170,
          child: ListView.separated(
            scrollDirection: Axis.horizontal,
            padding: const EdgeInsets.symmetric(horizontal: 16),
            itemCount: members.length,
            separatorBuilder: (_, _) => const SizedBox(width: 12),
            itemBuilder: (_, idx) {
              final member = members[idx];
              return _FamilyMemberCard(
                member: member,
                isDeleting: deletingMemberId == member.id,
                modeTheme: modeTheme,
                onTap: () => onEditMember(member),
                onDelete: () => onDeleteMember(member),
              );
            },
          ),
        );
      },
    );
  }
}

class _FamilyMemberCard extends StatelessWidget {
  const _FamilyMemberCard({
    required this.member,
    required this.isDeleting,
    required this.modeTheme,
    required this.onTap,
    required this.onDelete,
  });

  final PatientMemberModel member;
  final bool isDeleting;
  final ModeThemeData modeTheme;
  final VoidCallback onTap;
  final VoidCallback onDelete;

  @override
  Widget build(BuildContext context) {
    final initial = member.name.trim().isNotEmpty
        ? member.name.trim()[0].toUpperCase()
        : 'M';
    final hasAllergies = member.allergies.trim().isNotEmpty;
    final hasConditions = member.chronicConditions.trim().isNotEmpty;
    final metaParts = <String>[
      if (member.age != null) '${member.age} yrs',
      if (member.gender != null && member.gender!.trim().isNotEmpty)
        member.gender!.trim(),
    ];

    return SizedBox(
      width: 236,
      child: Material(
        color: Colors.white,
        borderRadius: BorderRadius.circular(18),
        child: InkWell(
          onTap: onTap,
          borderRadius: BorderRadius.circular(18),
          child: Container(
            padding: const EdgeInsets.all(13),
            decoration: BoxDecoration(
              borderRadius: BorderRadius.circular(18),
              border: Border.all(
                color: member.isDefault
                    ? modeTheme.primary.withValues(alpha: 0.45)
                    : TeritoryColors.border,
              ),
            ),
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              mainAxisAlignment: MainAxisAlignment.spaceBetween,
              children: [
                Row(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    CircleAvatar(
                      radius: 18,
                      backgroundColor: modeTheme.primaryLight,
                      child: Text(
                        initial,
                        style: GoogleFonts.plusJakartaSans(
                          fontSize: 14,
                          fontWeight: FontWeight.w800,
                          color: modeTheme.primaryDark,
                        ),
                      ),
                    ),
                    const SizedBox(width: 9),
                    Expanded(
                      child: Column(
                        crossAxisAlignment: CrossAxisAlignment.start,
                        children: [
                          Text(
                            member.name,
                            maxLines: 1,
                            overflow: TextOverflow.ellipsis,
                            style: GoogleFonts.plusJakartaSans(
                              fontSize: 13.5,
                              fontWeight: FontWeight.w800,
                              color: TeritoryColors.textPrimary,
                            ),
                          ),
                          const SizedBox(height: 2),
                          Row(
                            children: [
                              Flexible(
                                child: Container(
                                  padding: const EdgeInsets.symmetric(
                                    horizontal: 7,
                                    vertical: 2,
                                  ),
                                  decoration: BoxDecoration(
                                    color: modeTheme.primaryLight,
                                    borderRadius: BorderRadius.circular(8),
                                  ),
                                  child: Text(
                                    member.relation,
                                    maxLines: 1,
                                    overflow: TextOverflow.ellipsis,
                                    style: GoogleFonts.plusJakartaSans(
                                      fontSize: 10.5,
                                      fontWeight: FontWeight.w700,
                                      color: modeTheme.primaryDark,
                                    ),
                                  ),
                                ),
                              ),
                              if (member.isDefault) ...[
                                const SizedBox(width: 4),
                                Icon(
                                  Icons.star_rounded,
                                  size: 14,
                                  color: TeritoryColors.majorGold,
                                ),
                              ],
                            ],
                          ),
                        ],
                      ),
                    ),
                    if (isDeleting)
                      const SizedBox(
                        width: 24,
                        height: 24,
                        child: Padding(
                          padding: EdgeInsets.all(4),
                          child: CircularProgressIndicator(strokeWidth: 2),
                        ),
                      )
                    else
                      IconButton(
                        onPressed: onDelete,
                        tooltip: 'Delete member',
                        icon: const Icon(
                          Icons.delete_outline_rounded,
                          size: 18,
                          color: TeritoryColors.textMuted,
                        ),
                        visualDensity: VisualDensity.compact,
                        padding: EdgeInsets.zero,
                        constraints: const BoxConstraints(
                          minWidth: 28,
                          minHeight: 28,
                        ),
                      ),
                  ],
                ),
                Row(
                  children: [
                    if (metaParts.isNotEmpty)
                      Expanded(
                        child: Text(
                          metaParts.join(' · '),
                          maxLines: 1,
                          overflow: TextOverflow.ellipsis,
                          style: GoogleFonts.plusJakartaSans(
                            fontSize: 12,
                            fontWeight: FontWeight.w600,
                            color: TeritoryColors.textSecondary,
                          ),
                        ),
                      )
                    else
                      Expanded(
                        child: Text(
                          'Age not set',
                          style: GoogleFonts.plusJakartaSans(
                            fontSize: 11.5,
                            color: TeritoryColors.textMuted,
                          ),
                        ),
                      ),
                    if (member.bloodGroup != null)
                      Container(
                        padding: const EdgeInsets.symmetric(
                          horizontal: 8,
                          vertical: 3,
                        ),
                        decoration: BoxDecoration(
                          color: _kCrimsonLight,
                          borderRadius: BorderRadius.circular(8),
                          border: Border.all(
                            color: _kCrimson.withValues(alpha: 0.28),
                          ),
                        ),
                        child: Text(
                          member.bloodGroup!.label,
                          style: GoogleFonts.plusJakartaSans(
                            fontSize: 11,
                            fontWeight: FontWeight.w800,
                            color: _kCrimsonDark,
                          ),
                        ),
                      ),
                  ],
                ),
                if (hasAllergies)
                  Container(
                    width: double.infinity,
                    padding: const EdgeInsets.symmetric(
                      horizontal: 8,
                      vertical: 5,
                    ),
                    decoration: BoxDecoration(
                      color: const Color(0xFFFEF3C7),
                      borderRadius: BorderRadius.circular(10),
                      border: Border.all(
                        color: const Color(0xFFF59E0B).withValues(alpha: 0.45),
                      ),
                    ),
                    child: Row(
                      children: [
                        const Icon(
                          Icons.warning_amber_rounded,
                          size: 13.5,
                          color: Color(0xFFB45309),
                        ),
                        const SizedBox(width: 5),
                        Expanded(
                          child: Text(
                            'Allergy: ${member.allergies.trim()}',
                            maxLines: 1,
                            overflow: TextOverflow.ellipsis,
                            style: GoogleFonts.plusJakartaSans(
                              fontSize: 11,
                              fontWeight: FontWeight.w700,
                              color: const Color(0xFF92400E),
                            ),
                          ),
                        ),
                      ],
                    ),
                  )
                else if (hasConditions)
                  Container(
                    width: double.infinity,
                    padding: const EdgeInsets.symmetric(
                      horizontal: 8,
                      vertical: 5,
                    ),
                    decoration: BoxDecoration(
                      color: TeritoryColors.surfaceContainer,
                      borderRadius: BorderRadius.circular(10),
                    ),
                    child: Text(
                      member.chronicConditions.trim(),
                      maxLines: 1,
                      overflow: TextOverflow.ellipsis,
                      style: GoogleFonts.plusJakartaSans(
                        fontSize: 11,
                        fontWeight: FontWeight.w600,
                        color: TeritoryColors.textSecondary,
                      ),
                    ),
                  )
                else
                  Text(
                    'No known allergies · Tap to edit',
                    maxLines: 1,
                    overflow: TextOverflow.ellipsis,
                    style: GoogleFonts.plusJakartaSans(
                      fontSize: 11,
                      color: TeritoryColors.textMuted,
                    ),
                  ),
              ],
            ),
          ),
        ),
      ),
    );
  }
}

class _FamilyMemberSheet extends StatefulWidget {
  const _FamilyMemberSheet({
    required this.existing,
    required this.onSave,
  });

  final PatientMemberModel? existing;
  final Future<void> Function({
    required String name,
    required String relation,
    int? age,
    String? gender,
    BloodGroup? bloodGroup,
    String? phone,
    required String allergies,
    required String chronicConditions,
    required bool isDefault,
  }) onSave;

  @override
  State<_FamilyMemberSheet> createState() => _FamilyMemberSheetState();
}

class _FamilyMemberSheetState extends State<_FamilyMemberSheet> {
  final _formKey = GlobalKey<FormState>();
  late final TextEditingController _nameCtrl;
  late final TextEditingController _ageCtrl;
  late final TextEditingController _phoneCtrl;
  late final TextEditingController _allergiesCtrl;
  late final TextEditingController _conditionsCtrl;

  late String _relation;
  String? _gender;
  BloodGroup? _bloodGroup;
  late bool _isDefault;
  bool _saving = false;
  String? _error;

  static const _presetRelations = [
    'Self',
    'Spouse',
    'Child',
    'Parent',
    'Sibling',
    'Other',
  ];

  static const _genderOptions = ['Female', 'Male', 'Other'];

  @override
  void initState() {
    super.initState();
    final e = widget.existing;
    _nameCtrl = TextEditingController(text: e?.name ?? '');
    _ageCtrl = TextEditingController(
      text: e?.age != null ? e!.age.toString() : '',
    );
    _phoneCtrl = TextEditingController(text: e?.phone ?? '');
    _allergiesCtrl = TextEditingController(text: e?.allergies ?? '');
    _conditionsCtrl = TextEditingController(text: e?.chronicConditions ?? '');
    _relation = (e?.relation.trim().isNotEmpty ?? false)
        ? e!.relation.trim()
        : 'Self';
    _gender = _normalizeGender(e?.gender);
    _bloodGroup = e?.bloodGroup;
    _isDefault = e?.isDefault ?? false;
  }

  String? _normalizeGender(String? raw) {
    final trimmed = raw?.trim() ?? '';
    if (trimmed.isEmpty) return null;
    for (final opt in _genderOptions) {
      if (opt.toLowerCase() == trimmed.toLowerCase()) return opt;
    }
    return trimmed;
  }

  @override
  void dispose() {
    _nameCtrl.dispose();
    _ageCtrl.dispose();
    _phoneCtrl.dispose();
    _allergiesCtrl.dispose();
    _conditionsCtrl.dispose();
    super.dispose();
  }

  Future<void> _submit() async {
    if (!_formKey.currentState!.validate() || _saving) return;
    setState(() {
      _saving = true;
      _error = null;
    });

    final ageText = _ageCtrl.text.trim();
    final parsedAge = ageText.isNotEmpty ? int.tryParse(ageText) : null;
    final phoneText = _phoneCtrl.text.trim();

    try {
      await widget.onSave(
        name: _nameCtrl.text.trim(),
        relation: _relation,
        age: parsedAge,
        gender: _gender,
        bloodGroup: _bloodGroup,
        phone: phoneText.isNotEmpty ? phoneText : null,
        allergies: _allergiesCtrl.text.trim(),
        chronicConditions: _conditionsCtrl.text.trim(),
        isDefault: _isDefault,
      );
    } catch (e) {
      if (!mounted) return;
      setState(() {
        _saving = false;
        _error = e is ApiException
            ? e.message
            : 'Could not save family member: $e';
      });
    }
  }

  @override
  Widget build(BuildContext context) {
    const modeTheme = TeritoryModeTheme.med;
    final relations = [
      ..._presetRelations,
      if (!_presetRelations.contains(_relation)) _relation,
    ];
    final genders = [
      ..._genderOptions,
      if (_gender != null && !_genderOptions.contains(_gender)) _gender!,
    ];
    final bottomInset = MediaQuery.of(context).viewInsets.bottom;

    return Container(
      decoration: const BoxDecoration(
        color: Colors.white,
        borderRadius: BorderRadius.vertical(top: Radius.circular(24)),
      ),
      padding: EdgeInsets.fromLTRB(18, 12, 18, 18 + bottomInset),
      child: SafeArea(
        top: false,
        child: Form(
          key: _formKey,
          child: SingleChildScrollView(
            child: Column(
              mainAxisSize: MainAxisSize.min,
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Center(
                  child: Container(
                    width: 40,
                    height: 4,
                    decoration: BoxDecoration(
                      color: TeritoryColors.border,
                      borderRadius: BorderRadius.circular(4),
                    ),
                  ),
                ),
                const SizedBox(height: 14),
                Text(
                  widget.existing == null
                      ? 'Add Family Member'
                      : 'Edit Family Member',
                  style: GoogleFonts.plusJakartaSans(
                    fontSize: 17.5,
                    fontWeight: FontWeight.w800,
                    color: TeritoryColors.textPrimary,
                  ),
                ),
                const SizedBox(height: 14),
                TextFormField(
                  controller: _nameCtrl,
                  textCapitalization: TextCapitalization.words,
                  decoration: const InputDecoration(
                    labelText: 'Full Name *',
                    border: OutlineInputBorder(),
                    isDense: true,
                  ),
                  validator: (v) =>
                      (v == null || v.trim().isEmpty) ? 'Enter a name' : null,
                ),
                const SizedBox(height: 12),
                Text(
                  'Relation',
                  style: GoogleFonts.plusJakartaSans(
                    fontSize: 12,
                    fontWeight: FontWeight.w700,
                    color: TeritoryColors.textSecondary,
                  ),
                ),
                const SizedBox(height: 6),
                Wrap(
                  spacing: 7,
                  runSpacing: 6,
                  children: relations.map((rel) {
                    final selected = _relation == rel;
                    return ChoiceChip(
                      label: Text(rel),
                      selected: selected,
                      visualDensity: VisualDensity.compact,
                      selectedColor: modeTheme.primaryLight,
                      labelStyle: GoogleFonts.plusJakartaSans(
                        fontSize: 12,
                        fontWeight: FontWeight.w700,
                        color: selected
                            ? modeTheme.primaryDark
                            : TeritoryColors.textPrimary,
                      ),
                      onSelected: _saving
                          ? null
                          : (_) => setState(() => _relation = rel),
                    );
                  }).toList(),
                ),
                const SizedBox(height: 12),
                Row(
                  children: [
                    SizedBox(
                      width: 110,
                      child: TextFormField(
                        controller: _ageCtrl,
                        keyboardType: TextInputType.number,
                        decoration: const InputDecoration(
                          labelText: 'Age',
                          border: OutlineInputBorder(),
                          isDense: true,
                        ),
                        validator: (v) {
                          final trimmed = v?.trim() ?? '';
                          if (trimmed.isEmpty) return null;
                          final parsed = int.tryParse(trimmed);
                          if (parsed == null || parsed < 0 || parsed > 130) {
                            return 'Invalid';
                          }
                          return null;
                        },
                      ),
                    ),
                    const SizedBox(width: 10),
                    Expanded(
                      child: TextFormField(
                        controller: _phoneCtrl,
                        keyboardType: TextInputType.phone,
                        decoration: const InputDecoration(
                          labelText: 'Phone (optional)',
                          border: OutlineInputBorder(),
                          isDense: true,
                        ),
                      ),
                    ),
                  ],
                ),
                const SizedBox(height: 12),
                Text(
                  'Gender (optional)',
                  style: GoogleFonts.plusJakartaSans(
                    fontSize: 12,
                    fontWeight: FontWeight.w700,
                    color: TeritoryColors.textSecondary,
                  ),
                ),
                const SizedBox(height: 6),
                Wrap(
                  spacing: 7,
                  children: genders.map((g) {
                    final selected = _gender == g;
                    return ChoiceChip(
                      label: Text(g),
                      selected: selected,
                      visualDensity: VisualDensity.compact,
                      selectedColor: modeTheme.primaryLight,
                      labelStyle: GoogleFonts.plusJakartaSans(
                        fontSize: 12,
                        fontWeight: FontWeight.w700,
                        color: selected
                            ? modeTheme.primaryDark
                            : TeritoryColors.textPrimary,
                      ),
                      onSelected: _saving
                          ? null
                          : (val) => setState(() => _gender = val ? g : null),
                    );
                  }).toList(),
                ),
                const SizedBox(height: 12),
                Text(
                  'Blood Group (optional)',
                  style: GoogleFonts.plusJakartaSans(
                    fontSize: 12,
                    fontWeight: FontWeight.w700,
                    color: TeritoryColors.textSecondary,
                  ),
                ),
                const SizedBox(height: 6),
                Wrap(
                  spacing: 7,
                  runSpacing: 6,
                  children: BloodGroup.values.map((group) {
                    final selected = _bloodGroup == group;
                    return ChoiceChip(
                      label: Text(group.label),
                      selected: selected,
                      visualDensity: VisualDensity.compact,
                      selectedColor: _kCrimsonLight,
                      labelStyle: GoogleFonts.plusJakartaSans(
                        fontSize: 12,
                        fontWeight: FontWeight.w800,
                        color: selected
                            ? _kCrimsonDark
                            : TeritoryColors.textPrimary,
                      ),
                      onSelected: _saving
                          ? null
                          : (val) =>
                              setState(() => _bloodGroup = val ? group : null),
                    );
                  }).toList(),
                ),
                const SizedBox(height: 12),
                TextFormField(
                  controller: _allergiesCtrl,
                  decoration: const InputDecoration(
                    labelText: 'Allergies (shown as warning chip)',
                    hintText: 'e.g. Penicillin, Sulfa, Peanuts',
                    border: OutlineInputBorder(),
                    isDense: true,
                  ),
                ),
                const SizedBox(height: 12),
                TextFormField(
                  controller: _conditionsCtrl,
                  decoration: const InputDecoration(
                    labelText: 'Chronic Conditions (optional)',
                    hintText: 'e.g. Diabetes, Hypertension, Asthma',
                    border: OutlineInputBorder(),
                    isDense: true,
                  ),
                ),
                const SizedBox(height: 6),
                SwitchListTile.adaptive(
                  value: _isDefault,
                  contentPadding: EdgeInsets.zero,
                  activeThumbColor: modeTheme.primary,
                  activeTrackColor: modeTheme.primaryLight,
                  title: Text(
                    'Set as default patient for quick booking',
                    style: GoogleFonts.plusJakartaSans(
                      fontSize: 13,
                      fontWeight: FontWeight.w700,
                    ),
                  ),
                  onChanged: _saving
                      ? null
                      : (v) => setState(() => _isDefault = v),
                ),
                if (_error != null) ...[
                  const SizedBox(height: 6),
                  Text(
                    _error!,
                    style: GoogleFonts.plusJakartaSans(
                      fontSize: 12,
                      fontWeight: FontWeight.w600,
                      color: _kCrimsonDark,
                    ),
                  ),
                ],
                const SizedBox(height: 10),
                SizedBox(
                  width: double.infinity,
                  child: FilledButton(
                    style: FilledButton.styleFrom(
                      backgroundColor: modeTheme.primary,
                      padding: const EdgeInsets.symmetric(vertical: 13),
                      shape: RoundedRectangleBorder(
                        borderRadius: BorderRadius.circular(14),
                      ),
                    ),
                    onPressed: _saving ? null : _submit,
                    child: _saving
                        ? const SizedBox(
                            width: 18,
                            height: 18,
                            child: CircularProgressIndicator(
                              strokeWidth: 2,
                              color: Colors.white,
                            ),
                          )
                        : Text(
                            widget.existing == null
                                ? 'Save Family Member'
                                : 'Update Family Member',
                            style: GoogleFonts.plusJakartaSans(
                              fontSize: 13.5,
                              fontWeight: FontWeight.w800,
                            ),
                          ),
                  ),
                ),
              ],
            ),
          ),
        ),
      ),
    );
  }
}

// ─── Health Locker Summary Section ────────────────────────────────────────

class _HealthLockerPreviewEntry {
  final bool isPrescription;
  final String facilityId;
  final MedFacilityModel? facility;
  final String facilityName;
  final String primaryText;
  final String badgeLabel;
  final DateTime sortDate;
  final DateTime? followUpDate;
  final String? fallbackDateLabel;
  final MedAppointmentModel? appointment;
  final MedServiceOrderModel? order;

  const _HealthLockerPreviewEntry({
    required this.isPrescription,
    required this.facilityId,
    this.facility,
    required this.facilityName,
    required this.primaryText,
    required this.badgeLabel,
    required this.sortDate,
    this.followUpDate,
    this.fallbackDateLabel,
    this.appointment,
    this.order,
  });
}

class _HealthLockerSection extends StatelessWidget {
  const _HealthLockerSection({
    required this.lockerAsync,
    required this.modeTheme,
    required this.onRetry,
    required this.onTapEntry,
  });

  final AsyncValue<HealthLockerSnapshot> lockerAsync;
  final ModeThemeData modeTheme;
  final VoidCallback onRetry;
  final ValueChanged<_HealthLockerPreviewEntry> onTapEntry;

  @override
  Widget build(BuildContext context) {
    return lockerAsync.when(
      loading: () => _SectionLoadingCard(color: modeTheme.primary),
      error: (err, _) => _SectionErrorCard(
        message: err is ApiException
            ? err.message
            : 'Could not load Health Locker summary.',
        onRetry: onRetry,
        accentColor: modeTheme.primaryDark,
      ),
      data: (locker) {
        final entries = <_HealthLockerPreviewEntry>[
          for (final rx in locker.prescriptions)
            _HealthLockerPreviewEntry(
              isPrescription: true,
              facilityId: rx.facilityId,
              facility: rx.facility,
              facilityName: rx.facility?.name ?? 'Clinic Consultation',
              primaryText: rx.diagnosisSummary.trim().isNotEmpty
                  ? rx.diagnosisSummary.trim()
                  : (rx.medicines.isNotEmpty
                      ? rx.medicines.map((m) => m.name).join(', ')
                      : (rx.doctor?.name ?? 'Consultation Prescription')),
              badgeLabel: 'RX',
              sortDate: rx.completedAt ?? rx.updatedAt,
              followUpDate: rx.followUpDate,
              fallbackDateLabel: rx.appointmentDate.isNotEmpty
                  ? rx.appointmentDate
                  : DateFormat('dd MMM').format(rx.createdAt),
              appointment: rx,
            ),
          for (final order in locker.labReports)
            _HealthLockerPreviewEntry(
              isPrescription: false,
              facilityId: order.facilityId,
              facility: order.facility,
              facilityName: order.facility?.name ?? 'Diagnostic Center',
              primaryText: order.title,
              badgeLabel: order.orderType == MedServiceOrderType.pharmacyRx
                  ? 'PHARMACY'
                  : 'REPORT',
              sortDate: order.updatedAt,
              fallbackDateLabel: order.scheduledDate?.isNotEmpty == true
                  ? order.scheduledDate
                  : DateFormat('dd MMM').format(order.createdAt),
              order: order,
            ),
        ]..sort((a, b) => b.sortDate.compareTo(a.sortDate));

        final recentRows = entries.take(5).toList();

        return Column(
          children: [
            Row(
              children: [
                Expanded(
                  child: _LockerCountTile(
                    icon: Icons.medication_rounded,
                    count: locker.prescriptions.length,
                    label: 'Prescriptions',
                    color: modeTheme.primary,
                    bgColor: modeTheme.primaryLight,
                  ),
                ),
                const SizedBox(width: 10),
                Expanded(
                  child: _LockerCountTile(
                    icon: Icons.biotech_rounded,
                    count: locker.labReports.length,
                    label: 'Lab Reports',
                    color: TeritoryColors.sapphireBlue,
                    bgColor: const Color(0xFFEFF6FF),
                  ),
                ),
              ],
            ),
            const SizedBox(height: 10),
            if (recentRows.isEmpty)
              Container(
                padding: const EdgeInsets.symmetric(
                  horizontal: 14,
                  vertical: 14,
                ),
                decoration: BoxDecoration(
                  color: Colors.white,
                  borderRadius: BorderRadius.circular(16),
                  border: Border.all(color: TeritoryColors.border),
                ),
                child: Row(
                  children: [
                    Icon(
                      Icons.folder_shared_outlined,
                      size: 22,
                      color: modeTheme.primary,
                    ),
                    const SizedBox(width: 10),
                    Expanded(
                      child: Text(
                        'No prescriptions or lab reports saved yet. Completed clinic visits and diagnostic reports will appear here.',
                        style: GoogleFonts.plusJakartaSans(
                          fontSize: 12,
                          color: TeritoryColors.textSecondary,
                          height: 1.35,
                        ),
                      ),
                    ),
                  ],
                ),
              )
            else
              Column(
                children: [
                  for (int i = 0; i < recentRows.length; i++) ...[
                    _LockerPreviewTile(
                      entry: recentRows[i],
                      modeTheme: modeTheme,
                      onTap: () => onTapEntry(recentRows[i]),
                    ),
                    if (i < recentRows.length - 1) const SizedBox(height: 8),
                  ],
                ],
              ),
          ],
        );
      },
    );
  }
}

class _LockerCountTile extends StatelessWidget {
  const _LockerCountTile({
    required this.icon,
    required this.count,
    required this.label,
    required this.color,
    required this.bgColor,
  });

  final IconData icon;
  final int count;
  final String label;
  final Color color;
  final Color bgColor;

  @override
  Widget build(BuildContext context) {
    return Container(
      padding: const EdgeInsets.symmetric(horizontal: 13, vertical: 12),
      decoration: BoxDecoration(
        color: Colors.white,
        borderRadius: BorderRadius.circular(16),
        border: Border.all(color: TeritoryColors.border),
      ),
      child: Row(
        children: [
          Container(
            padding: const EdgeInsets.all(8),
            decoration: BoxDecoration(
              color: bgColor,
              borderRadius: BorderRadius.circular(10),
            ),
            child: Icon(icon, size: 18, color: color),
          ),
          const SizedBox(width: 10),
          Expanded(
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Text(
                  '$count',
                  style: GoogleFonts.plusJakartaSans(
                    fontSize: 17,
                    fontWeight: FontWeight.w900,
                    color: TeritoryColors.textPrimary,
                  ),
                ),
                Text(
                  label,
                  maxLines: 1,
                  overflow: TextOverflow.ellipsis,
                  style: GoogleFonts.plusJakartaSans(
                    fontSize: 11.5,
                    fontWeight: FontWeight.w600,
                    color: TeritoryColors.textSecondary,
                  ),
                ),
              ],
            ),
          ),
        ],
      ),
    );
  }
}

class _LockerPreviewTile extends StatelessWidget {
  const _LockerPreviewTile({
    required this.entry,
    required this.modeTheme,
    required this.onTap,
  });

  final _HealthLockerPreviewEntry entry;
  final ModeThemeData modeTheme;
  final VoidCallback onTap;

  @override
  Widget build(BuildContext context) {
    final badgeBg = entry.isPrescription
        ? modeTheme.primaryLight
        : const Color(0xFFEFF6FF);
    final badgeFg = entry.isPrescription
        ? modeTheme.primaryDark
        : const Color(0xFF1D4ED8);

    final hasFollowUp = entry.followUpDate != null;
    final dateChipText = hasFollowUp
        ? 'Follow-up ${DateFormat('dd MMM').format(entry.followUpDate!)}'
        : (entry.fallbackDateLabel ?? '');

    return Material(
      color: Colors.white,
      borderRadius: BorderRadius.circular(16),
      child: InkWell(
        onTap: onTap,
        borderRadius: BorderRadius.circular(16),
        child: Container(
          padding: const EdgeInsets.all(13),
          decoration: BoxDecoration(
            borderRadius: BorderRadius.circular(16),
            border: Border.all(color: TeritoryColors.border),
          ),
          child: Row(
            children: [
              Container(
                padding: const EdgeInsets.all(9),
                decoration: BoxDecoration(
                  color: badgeBg,
                  borderRadius: BorderRadius.circular(12),
                ),
                child: Icon(
                  entry.isPrescription
                      ? Icons.description_outlined
                      : Icons.biotech_rounded,
                  size: 19,
                  color: badgeFg,
                ),
              ),
              const SizedBox(width: 11),
              Expanded(
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Row(
                      children: [
                        Container(
                          padding: const EdgeInsets.symmetric(
                            horizontal: 6,
                            vertical: 2,
                          ),
                          decoration: BoxDecoration(
                            color: badgeBg,
                            borderRadius: BorderRadius.circular(6),
                          ),
                          child: Text(
                            entry.badgeLabel,
                            style: GoogleFonts.plusJakartaSans(
                              fontSize: 9.5,
                              fontWeight: FontWeight.w800,
                              color: badgeFg,
                            ),
                          ),
                        ),
                        const SizedBox(width: 6),
                        Expanded(
                          child: Text(
                            entry.facilityName,
                            maxLines: 1,
                            overflow: TextOverflow.ellipsis,
                            style: GoogleFonts.plusJakartaSans(
                              fontSize: 13.5,
                              fontWeight: FontWeight.w800,
                              color: TeritoryColors.textPrimary,
                            ),
                          ),
                        ),
                      ],
                    ),
                    const SizedBox(height: 3),
                    Text(
                      entry.primaryText,
                      maxLines: 1,
                      overflow: TextOverflow.ellipsis,
                      style: GoogleFonts.plusJakartaSans(
                        fontSize: 12,
                        color: TeritoryColors.textSecondary,
                      ),
                    ),
                  ],
                ),
              ),
              if (dateChipText.isNotEmpty) ...[
                const SizedBox(width: 8),
                Container(
                  padding: const EdgeInsets.symmetric(
                    horizontal: 8,
                    vertical: 4,
                  ),
                  decoration: BoxDecoration(
                    color: hasFollowUp
                        ? const Color(0xFFFEF3C7)
                        : TeritoryColors.surfaceContainer,
                    borderRadius: BorderRadius.circular(8),
                  ),
                  child: Text(
                    dateChipText,
                    style: GoogleFonts.plusJakartaSans(
                      fontSize: 10.5,
                      fontWeight: FontWeight.w700,
                      color: hasFollowUp
                          ? const Color(0xFFB45309)
                          : TeritoryColors.textSecondary,
                    ),
                  ),
                ),
              ],
            ],
          ),
        ),
      ),
    );
  }
}

class _HealthRecordDetailSheet extends StatelessWidget {
  const _HealthRecordDetailSheet({
    required this.entry,
    required this.onOpenUrl,
    this.onOpenFacility,
  });

  final _HealthLockerPreviewEntry entry;
  final ValueChanged<String> onOpenUrl;
  final VoidCallback? onOpenFacility;

  @override
  Widget build(BuildContext context) {
    const modeTheme = TeritoryModeTheme.med;
    final rx = entry.appointment;
    final order = entry.order;
    final attachmentUrl = rx?.prescriptionUrl ?? order?.resultUrl;

    return Container(
      decoration: const BoxDecoration(
        color: Colors.white,
        borderRadius: BorderRadius.vertical(top: Radius.circular(24)),
      ),
      padding: const EdgeInsets.fromLTRB(18, 12, 18, 22),
      child: SafeArea(
        top: false,
        child: SingleChildScrollView(
          child: Column(
            mainAxisSize: MainAxisSize.min,
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Center(
                child: Container(
                  width: 40,
                  height: 4,
                  decoration: BoxDecoration(
                    color: TeritoryColors.border,
                    borderRadius: BorderRadius.circular(4),
                  ),
                ),
              ),
              const SizedBox(height: 14),
              Text(
                entry.facilityName,
                style: GoogleFonts.plusJakartaSans(
                  fontSize: 17,
                  fontWeight: FontWeight.w800,
                  color: TeritoryColors.textPrimary,
                ),
              ),
              const SizedBox(height: 4),
              Text(
                entry.primaryText,
                style: GoogleFonts.plusJakartaSans(
                  fontSize: 13.5,
                  fontWeight: FontWeight.w600,
                  color: modeTheme.primaryDark,
                ),
              ),
              if (rx != null) ...[
                const SizedBox(height: 12),
                if (rx.doctor != null)
                  _DetailLine(label: 'Doctor', value: rx.doctor!.name),
                _DetailLine(label: 'Patient', value: rx.patientName),
                if (rx.appointmentDate.isNotEmpty)
                  _DetailLine(label: 'Visit Date', value: rx.appointmentDate),
                if (rx.followUpDate != null)
                  _DetailLine(
                    label: 'Follow-up',
                    value: DateFormat('dd MMM yyyy').format(rx.followUpDate!),
                  ),
                if (rx.medicines.isNotEmpty) ...[
                  const SizedBox(height: 10),
                  Text(
                    'Medicines',
                    style: GoogleFonts.plusJakartaSans(
                      fontSize: 12.5,
                      fontWeight: FontWeight.w800,
                      color: TeritoryColors.textPrimary,
                    ),
                  ),
                  const SizedBox(height: 6),
                  ...rx.medicines.map((med) {
                    final details = [
                      med.dosage,
                      med.frequency,
                      med.duration,
                    ].where((s) => s.trim().isNotEmpty).join(' · ');
                    return Container(
                      width: double.infinity,
                      margin: const EdgeInsets.only(bottom: 6),
                      padding: const EdgeInsets.all(10),
                      decoration: BoxDecoration(
                        color: TeritoryColors.surfaceContainer,
                        borderRadius: BorderRadius.circular(10),
                      ),
                      child: Column(
                        crossAxisAlignment: CrossAxisAlignment.start,
                        children: [
                          Text(
                            med.name,
                            style: GoogleFonts.plusJakartaSans(
                              fontSize: 12.5,
                              fontWeight: FontWeight.w700,
                              color: TeritoryColors.textPrimary,
                            ),
                          ),
                          if (details.isNotEmpty)
                            Text(
                              details,
                              style: GoogleFonts.plusJakartaSans(
                                fontSize: 11.5,
                                color: TeritoryColors.textSecondary,
                              ),
                            ),
                        ],
                      ),
                    );
                  }),
                ],
              ] else if (order != null) ...[
                const SizedBox(height: 12),
                _DetailLine(label: 'Type', value: order.orderType.label),
                _DetailLine(label: 'Status', value: order.status.label),
                if (order.notes.trim().isNotEmpty)
                  _DetailLine(label: 'Notes', value: order.notes.trim()),
                if (order.quotedAmount != null)
                  _DetailLine(
                    label: 'Amount',
                    value: formatMedFee(order.quotedAmount),
                  ),
              ],
              const SizedBox(height: 14),
              Row(
                children: [
                  if (attachmentUrl != null && attachmentUrl.isNotEmpty) ...[
                    Expanded(
                      child: OutlinedButton.icon(
                        onPressed: () => onOpenUrl(attachmentUrl),
                        icon: const Icon(Icons.open_in_new_rounded, size: 17),
                        label: const Text('Open File'),
                        style: OutlinedButton.styleFrom(
                          foregroundColor: modeTheme.primaryDark,
                          side: BorderSide(color: modeTheme.primary),
                          padding: const EdgeInsets.symmetric(vertical: 11),
                          shape: RoundedRectangleBorder(
                            borderRadius: BorderRadius.circular(12),
                          ),
                        ),
                      ),
                    ),
                    if (onOpenFacility != null) const SizedBox(width: 10),
                  ],
                  if (onOpenFacility != null)
                    Expanded(
                      child: FilledButton.icon(
                        onPressed: onOpenFacility,
                        icon: const Icon(Icons.local_hospital_rounded, size: 17),
                        label: const Text('View Clinic'),
                        style: FilledButton.styleFrom(
                          backgroundColor: modeTheme.primary,
                          padding: const EdgeInsets.symmetric(vertical: 11),
                          shape: RoundedRectangleBorder(
                            borderRadius: BorderRadius.circular(12),
                          ),
                        ),
                      ),
                    ),
                ],
              ),
            ],
          ),
        ),
      ),
    );
  }
}

class _DetailLine extends StatelessWidget {
  const _DetailLine({required this.label, required this.value});

  final String label;
  final String value;

  @override
  Widget build(BuildContext context) {
    return Padding(
      padding: const EdgeInsets.only(bottom: 5),
      child: Row(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          SizedBox(
            width: 88,
            child: Text(
              label,
              style: GoogleFonts.plusJakartaSans(
                fontSize: 12,
                fontWeight: FontWeight.w600,
                color: TeritoryColors.textSecondary,
              ),
            ),
          ),
          Expanded(
            child: Text(
              value,
              style: GoogleFonts.plusJakartaSans(
                fontSize: 12.5,
                fontWeight: FontWeight.w700,
                color: TeritoryColors.textPrimary,
              ),
            ),
          ),
        ],
      ),
    );
  }
}

// ─── Saved Clinics & Pharmacies Section ───────────────────────────────────

class _SavedClinicsSection extends StatelessWidget {
  const _SavedClinicsSection({
    required this.savedAsync,
    required this.transport,
    required this.modeTheme,
    required this.onRetry,
    required this.onOpenClinic,
  });

  final AsyncValue<List<MedFacilityModel>> savedAsync;
  final MedTransportMode transport;
  final ModeThemeData modeTheme;
  final VoidCallback onRetry;
  final ValueChanged<MedFacilityModel> onOpenClinic;

  @override
  Widget build(BuildContext context) {
    return savedAsync.when(
      loading: () => _SectionLoadingCard(color: modeTheme.primary),
      error: (err, _) => _SectionErrorCard(
        message: err is ApiException
            ? err.message
            : 'Could not load saved clinics & pharmacies.',
        onRetry: onRetry,
        accentColor: modeTheme.primaryDark,
      ),
      data: (clinics) {
        if (clinics.isEmpty) {
          return Container(
            padding: const EdgeInsets.symmetric(horizontal: 14, vertical: 14),
            decoration: BoxDecoration(
              color: Colors.white,
              borderRadius: BorderRadius.circular(16),
              border: Border.all(color: TeritoryColors.border),
            ),
            child: Row(
              children: [
                Icon(
                  Icons.bookmark_border_rounded,
                  size: 22,
                  color: modeTheme.primary,
                ),
                const SizedBox(width: 10),
                Expanded(
                  child: Text(
                    'No saved clinics or pharmacies yet. Bookmark any facility on the Med Map to access it quickly here.',
                    style: GoogleFonts.plusJakartaSans(
                      fontSize: 12,
                      color: TeritoryColors.textSecondary,
                      height: 1.35,
                    ),
                  ),
                ),
              ],
            ),
          );
        }

        return Column(
          children: [
            for (int i = 0; i < clinics.length; i++) ...[
              _SavedClinicCompactCard(
                clinic: clinics[i],
                transport: transport,
                modeTheme: modeTheme,
                onTap: () => onOpenClinic(clinics[i]),
              ),
              if (i < clinics.length - 1) const SizedBox(height: 10),
            ],
          ],
        );
      },
    );
  }
}

class _SavedClinicCompactCard extends StatelessWidget {
  const _SavedClinicCompactCard({
    required this.clinic,
    required this.transport,
    required this.modeTheme,
    required this.onTap,
  });

  final MedFacilityModel clinic;
  final MedTransportMode transport;
  final ModeThemeData modeTheme;
  final VoidCallback onTap;

  @override
  Widget build(BuildContext context) {
    final etaMin = clinic.etaFor(transport);
    final isOpen = clinic.isOpenNow;
    final subtitleParts = <String>[
      clinic.facilityType.shortLabel,
      if (!clinic.facilityType.isServiceOnly)
        clinic.primarySpecialty.shortLabel,
      if (clinic.locality.trim().isNotEmpty) clinic.locality.trim(),
    ];

    return Material(
      color: Colors.white,
      borderRadius: BorderRadius.circular(16),
      child: InkWell(
        onTap: onTap,
        borderRadius: BorderRadius.circular(16),
        child: Container(
          padding: const EdgeInsets.all(12),
          decoration: BoxDecoration(
            borderRadius: BorderRadius.circular(16),
            border: Border.all(color: TeritoryColors.border),
          ),
          child: Row(
            children: [
              ClipRRect(
                borderRadius: BorderRadius.circular(12),
                child: SizedBox(
                  width: 56,
                  height: 56,
                  child: clinic.photos.isNotEmpty
                      ? CachedNetworkImage(
                          imageUrl: clinic.photos.first,
                          fit: BoxFit.cover,
                          errorWidget: (_, _, _) => _ClinicThumbPlaceholder(
                            icon: clinic.facilityType.icon,
                            modeTheme: modeTheme,
                          ),
                        )
                      : _ClinicThumbPlaceholder(
                          icon: clinic.facilityType.icon,
                          modeTheme: modeTheme,
                        ),
                ),
              ),
              const SizedBox(width: 12),
              Expanded(
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Row(
                      children: [
                        Expanded(
                          child: Text(
                            clinic.name,
                            maxLines: 1,
                            overflow: TextOverflow.ellipsis,
                            style: GoogleFonts.plusJakartaSans(
                              fontSize: 13.5,
                              fontWeight: FontWeight.w800,
                              color: TeritoryColors.textPrimary,
                            ),
                          ),
                        ),
                        if (clinic.isVerified) ...[
                          const SizedBox(width: 4),
                          Icon(
                            Icons.verified_rounded,
                            size: 14,
                            color: modeTheme.primary,
                          ),
                        ],
                      ],
                    ),
                    const SizedBox(height: 2),
                    Text(
                      subtitleParts.join(' · '),
                      maxLines: 1,
                      overflow: TextOverflow.ellipsis,
                      style: GoogleFonts.plusJakartaSans(
                        fontSize: 11.5,
                        color: TeritoryColors.textSecondary,
                      ),
                    ),
                    const SizedBox(height: 5),
                    Wrap(
                      spacing: 8,
                      runSpacing: 4,
                      crossAxisAlignment: WrapCrossAlignment.center,
                      children: [
                        Container(
                          padding: const EdgeInsets.symmetric(
                            horizontal: 7,
                            vertical: 2,
                          ),
                          decoration: BoxDecoration(
                            color: isOpen
                                ? const Color(0xFFECFDF5)
                                : TeritoryColors.surfaceContainer,
                            borderRadius: BorderRadius.circular(6),
                          ),
                          child: Text(
                            isOpen ? 'OPEN' : 'CLOSED',
                            style: GoogleFonts.plusJakartaSans(
                              fontSize: 9.5,
                              fontWeight: FontWeight.w800,
                              color: isOpen
                                  ? const Color(0xFF047857)
                                  : TeritoryColors.textSecondary,
                            ),
                          ),
                        ),
                        Row(
                          mainAxisSize: MainAxisSize.min,
                          children: [
                            const Icon(
                              Icons.star_rounded,
                              size: 13,
                              color: TeritoryColors.majorGold,
                            ),
                            const SizedBox(width: 2),
                            Text(
                              clinic.rating.toStringAsFixed(1),
                              style: GoogleFonts.plusJakartaSans(
                                fontSize: 11,
                                fontWeight: FontWeight.w700,
                                color: TeritoryColors.textPrimary,
                              ),
                            ),
                          ],
                        ),
                        if (etaMin != null)
                          Text(
                            '$etaMin min',
                            style: GoogleFonts.plusJakartaSans(
                              fontSize: 11,
                              fontWeight: FontWeight.w700,
                              color: modeTheme.primaryDark,
                            ),
                          )
                        else if (clinic.totalFreeSlotsToday > 0)
                          Text(
                            '${clinic.totalFreeSlotsToday} slots',
                            style: GoogleFonts.plusJakartaSans(
                              fontSize: 11,
                              fontWeight: FontWeight.w700,
                              color: modeTheme.primaryDark,
                            ),
                          ),
                      ],
                    ),
                  ],
                ),
              ),
              const SizedBox(width: 6),
              const Icon(
                Icons.chevron_right_rounded,
                color: TeritoryColors.textMuted,
              ),
            ],
          ),
        ),
      ),
    );
  }
}

class _ClinicThumbPlaceholder extends StatelessWidget {
  const _ClinicThumbPlaceholder({
    required this.icon,
    required this.modeTheme,
  });

  final IconData icon;
  final ModeThemeData modeTheme;

  @override
  Widget build(BuildContext context) {
    return Container(
      color: modeTheme.primaryLight,
      child: Center(
        child: Icon(icon, size: 24, color: modeTheme.primaryDark),
      ),
    );
  }
}

// ─── Shared Section Helpers ───────────────────────────────────────────────

class _SectionHeader extends StatelessWidget {
  const _SectionHeader({
    required this.title,
    this.actionLabel,
    this.onAction,
  });

  final String title;
  final String? actionLabel;
  final VoidCallback? onAction;

  @override
  Widget build(BuildContext context) {
    const modeTheme = TeritoryModeTheme.med;

    return Padding(
      padding: const EdgeInsets.symmetric(horizontal: 16),
      child: Row(
        children: [
          Expanded(
            child: Text(
              title,
              style: GoogleFonts.plusJakartaSans(
                fontSize: 15.5,
                fontWeight: FontWeight.w800,
                color: TeritoryColors.textPrimary,
              ),
            ),
          ),
          if (actionLabel != null && onAction != null)
            TextButton(
              onPressed: onAction,
              style: TextButton.styleFrom(
                foregroundColor: modeTheme.primaryDark,
                padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 4),
                minimumSize: Size.zero,
                tapTargetSize: MaterialTapTargetSize.shrinkWrap,
              ),
              child: Text(
                actionLabel!,
                style: GoogleFonts.plusJakartaSans(
                  fontSize: 12.5,
                  fontWeight: FontWeight.w700,
                ),
              ),
            ),
        ],
      ),
    );
  }
}

class _SectionLoadingCard extends StatelessWidget {
  const _SectionLoadingCard({required this.color});

  final Color color;

  @override
  Widget build(BuildContext context) {
    return Container(
      padding: const EdgeInsets.symmetric(vertical: 24),
      decoration: BoxDecoration(
        color: Colors.white,
        borderRadius: BorderRadius.circular(18),
        border: Border.all(color: TeritoryColors.border),
      ),
      child: Center(
        child: SizedBox(
          width: 22,
          height: 22,
          child: CircularProgressIndicator(
            strokeWidth: 2.2,
            color: color,
          ),
        ),
      ),
    );
  }
}

class _SectionErrorCard extends StatelessWidget {
  const _SectionErrorCard({
    required this.message,
    required this.onRetry,
    required this.accentColor,
  });

  final String message;
  final VoidCallback onRetry;
  final Color accentColor;

  @override
  Widget build(BuildContext context) {
    return Container(
      padding: const EdgeInsets.symmetric(horizontal: 14, vertical: 12),
      decoration: BoxDecoration(
        color: Colors.white,
        borderRadius: BorderRadius.circular(16),
        border: Border.all(color: TeritoryColors.border),
      ),
      child: Row(
        children: [
          const Icon(
            Icons.cloud_off_rounded,
            size: 20,
            color: TeritoryColors.textMuted,
          ),
          const SizedBox(width: 10),
          Expanded(
            child: Text(
              message,
              style: GoogleFonts.plusJakartaSans(
                fontSize: 12.5,
                color: TeritoryColors.textSecondary,
              ),
            ),
          ),
          TextButton(
            onPressed: onRetry,
            style: TextButton.styleFrom(foregroundColor: accentColor),
            child: const Text('Retry'),
          ),
        ],
      ),
    );
  }
}
