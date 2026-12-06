import 'package:cached_network_image/cached_network_image.dart';
import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:google_fonts/google_fonts.dart';
import 'package:intl/intl.dart';
import 'package:url_launcher/url_launcher.dart';

import '../../../../core/services/api_service.dart';
import '../../../../core/theme/mode_theme.dart';
import '../../../../core/theme/teritory_theme.dart';
import '../../application/med_provider.dart';
import '../../data/med_models.dart';
import 'quick_book_sheet.dart';
import 'rx_forward_sheet.dart';

/// Rich medical facility detail sheet with live consulting status, multimodal
/// travel ETAs, doctor switcher, 5-day reachable slot matrix, lab catalog,
/// and verified patient reviews.
class ClinicDetailSheet extends ConsumerStatefulWidget {
  const ClinicDetailSheet({
    super.key,
    required this.facilityId,
    this.initialFacility,
    this.dateStr,
    this.transport = MedTransportMode.twoWheeler,
  });

  final String facilityId;
  final MedFacilityModel? initialFacility;
  final String? dateStr;
  final MedTransportMode transport;

  static Future<void> show(
    BuildContext context, {
    required String facilityId,
    MedFacilityModel? initialFacility,
    String? dateStr,
    MedTransportMode transport = MedTransportMode.twoWheeler,
  }) {
    return showModalBottomSheet<void>(
      context: context,
      isScrollControlled: true,
      useSafeArea: true,
      backgroundColor: Colors.transparent,
      builder: (_) => ClinicDetailSheet(
        facilityId: facilityId,
        initialFacility: initialFacility,
        dateStr: dateStr,
        transport: transport,
      ),
    );
  }

  @override
  ConsumerState<ClinicDetailSheet> createState() => _ClinicDetailSheetState();
}

class _ClinicDetailSheetState extends ConsumerState<ClinicDetailSheet> {
  late final List<_DateOption> _dateOptions;
  late String _activeDateStr;
  int _selectedDoctorIndex = 0;

  bool? _savedOverride;
  bool _togglingSave = false;
  bool _joiningWaitlist = false;
  final Set<String> _waitlistJoinedKeys = {};

  Color get _primary => TeritoryModeTheme.med.primary;
  Color get _primaryLight => TeritoryModeTheme.med.primaryLight;
  Color get _primaryDark => TeritoryModeTheme.med.primaryDark;

  @override
  void initState() {
    super.initState();
    _dateOptions = _buildFiveDayOptions();
    final initial = widget.dateStr?.trim() ?? '';
    final matchesPreset = _dateOptions.any((d) => d.dateStr == initial);
    _activeDateStr =
        matchesPreset ? initial : _dateOptions.first.dateStr;
  }

  List<_DateOption> _buildFiveDayOptions() {
    final now = DateTime.now();
    final today = DateTime(now.year, now.month, now.day);
    return List.generate(5, (offset) {
      final dt = today.add(Duration(days: offset));
      final dateStr =
          '${dt.year.toString().padLeft(4, '0')}-'
          '${dt.month.toString().padLeft(2, '0')}-'
          '${dt.day.toString().padLeft(2, '0')}';
      final dayLabel = switch (offset) {
        0 => 'Today',
        1 => 'Tomorrow',
        _ => DateFormat('EEE').format(dt),
      };
      final subLabel = DateFormat('d MMM').format(dt);
      return _DateOption(
        dateStr: dateStr,
        dayLabel: dayLabel,
        subLabel: subLabel,
      );
    });
  }

  void _showSnack(String message, {bool isError = false}) {
    if (!mounted) return;
    ScaffoldMessenger.of(context).showSnackBar(
      SnackBar(
        content: Text(message),
        backgroundColor: isError ? TeritoryColors.expiredRed : null,
      ),
    );
  }

  Future<void> _toggleSave(MedFacilityModel facility) async {
    if (_togglingSave) return;
    final currentSaved = _savedOverride ?? facility.isSaved;
    setState(() {
      _togglingSave = true;
      _savedOverride = !currentSaved;
    });
    try {
      final saved =
          await toggleSaveMedClinicAcrossProviders(ref, facility);
      if (!mounted) return;
      setState(() {
        _savedOverride = saved;
        _togglingSave = false;
      });
    } on ApiException catch (e) {
      if (!mounted) return;
      setState(() {
        _savedOverride = currentSaved;
        _togglingSave = false;
      });
      _showSnack(e.message, isError: true);
    } catch (_) {
      if (!mounted) return;
      setState(() {
        _savedOverride = currentSaved;
        _togglingSave = false;
      });
      _showSnack('Could not update saved clinic', isError: true);
    }
  }

  Future<void> _callFacility(MedFacilityModel facility) async {
    final raw = (facility.phone ?? facility.whatsappPhone ?? '').trim();
    if (raw.isEmpty) {
      _showSnack('Phone number is unavailable for this facility.');
      return;
    }
    final sanitized = raw.replaceAll(RegExp(r'[^\d+]'), '');
    final uri = Uri(scheme: 'tel', path: sanitized.isNotEmpty ? sanitized : raw);
    if (await canLaunchUrl(uri)) {
      await launchUrl(uri, mode: LaunchMode.externalApplication);
    } else {
      _showSnack('Cannot open phone dialer on this device.', isError: true);
    }
  }

  Future<void> _openDirections(MedFacilityModel facility) async {
    final uri = Uri.parse(
      'https://www.google.com/maps/dir/?api=1&destination=${facility.lat},${facility.lng}',
    );
    if (await canLaunchUrl(uri)) {
      await launchUrl(uri, mode: LaunchMode.externalApplication);
    } else {
      _showSnack('Could not open Google Maps.', isError: true);
    }
  }

  Future<void> _openBookingSheet({
    required MedFacilityModel facility,
    required MedDoctorModel doctor,
    MedSlotPreview? slot,
    DoctorSlotsMatrix? matrix,
  }) async {
    final effectiveFacility =
        (facility.etaFor(widget.transport) == null && matrix?.travelEtaMin != null)
            ? facility.copyWith(selectedEtaMin: matrix!.travelEtaMin)
            : facility;

    final effectiveDoctor = _mergeDoctorWithMatrix(doctor, matrix);

    final created = await QuickBookSheet.show(
      context,
      facility: effectiveFacility,
      doctor: effectiveDoctor,
      preselectedSlot: slot,
      dateStr: _activeDateStr,
      transport: widget.transport,
    );

    if (created != null && mounted) {
      ref.invalidate(doctorSlotsProvider);
      ref.invalidate(clinicDetailProvider(widget.facilityId));
      final code = created.bookingCode.isNotEmpty
          ? ' (${created.bookingCode})'
          : '';
      _showSnack('Booking confirmed$code');
    }
  }

  MedDoctorModel _mergeDoctorWithMatrix(
    MedDoctorModel base,
    DoctorSlotsMatrix? matrix,
  ) {
    if (matrix == null) return base;
    final src = matrix.doctor ?? base;
    return MedDoctorModel(
      id: src.id,
      facilityId: src.facilityId.isNotEmpty ? src.facilityId : base.facilityId,
      userId: src.userId ?? base.userId,
      name: src.name,
      qualification: src.qualification.isNotEmpty
          ? src.qualification
          : base.qualification,
      specialty: src.specialty,
      councilRegNo: src.councilRegNo ?? base.councilRegNo,
      experienceYears: src.experienceYears,
      consultationFee: src.consultationFee,
      followUpFee: src.followUpFee ?? base.followUpFee,
      followUpValidDays: src.followUpValidDays,
      languages: src.languages,
      bookingMode: matrix.bookingMode,
      slotDurationMin: src.slotDurationMin,
      currentServingToken: matrix.currentServingToken,
      delayMinutes: matrix.delayMinutes,
      delayUpdatedAt: src.delayUpdatedAt ?? base.delayUpdatedAt,
      isAvailableToday: src.isAvailableToday,
      avatarUrl: src.avatarUrl.isNotEmpty ? src.avatarUrl : base.avatarUrl,
      schedules: src.schedules.isNotEmpty ? src.schedules : base.schedules,
      overrides: src.overrides.isNotEmpty ? src.overrides : base.overrides,
      freeSlotsToday: matrix.availableCount,
      reachableSlotsCount: matrix.reachableCount,
      nextAvailableSlot: base.nextAvailableSlot,
      tokenSummary: matrix.tokenSummary ?? base.tokenSummary,
      todayHoursLabel: base.todayHoursLabel,
      isConsultingNow: base.isConsultingNow,
    );
  }

  Future<void> _joinWaitlist(MedDoctorModel doctor) async {
    final key = '${doctor.id}:$_activeDateStr';
    if (_joiningWaitlist || _waitlistJoinedKeys.contains(key)) return;
    setState(() => _joiningWaitlist = true);
    try {
      await ref.read(myMedAppointmentsProvider.notifier).joinWaitlist(
            doctor.id,
            appointmentDate: _activeDateStr,
          );
      if (!mounted) return;
      setState(() {
        _joiningWaitlist = false;
        _waitlistJoinedKeys.add(key);
      });
      _showSnack(
        'Added to waitlist for ${doctor.name}. We\'ll notify you if a slot opens.',
      );
    } on ApiException catch (e) {
      if (!mounted) return;
      setState(() => _joiningWaitlist = false);
      _showSnack(e.message, isError: true);
    } catch (_) {
      if (!mounted) return;
      setState(() => _joiningWaitlist = false);
      _showSnack('Could not join waitlist right now.', isError: true);
    }
  }

  @override
  Widget build(BuildContext context) {
    final detailAsync = ref.watch(clinicDetailProvider(widget.facilityId));
    final facility = detailAsync.valueOrNull ?? widget.initialFacility;
    final sheetHeight = MediaQuery.of(context).size.height * 0.90;

    return Container(
      height: sheetHeight,
      decoration: const BoxDecoration(
        color: Colors.white,
        borderRadius: BorderRadius.vertical(top: Radius.circular(28)),
      ),
      child: Column(
        children: [
          const SizedBox(height: 10),
          Container(
            width: 44,
            height: 4,
            decoration: BoxDecoration(
              color: Colors.grey.shade300,
              borderRadius: BorderRadius.circular(10),
            ),
          ),
          const SizedBox(height: 4),
          Expanded(
            child: facility == null
                ? _buildMissingState(detailAsync)
                : _buildBody(context, facility, detailAsync),
          ),
        ],
      ),
    );
  }

  Widget _buildMissingState(AsyncValue<MedFacilityModel> detailAsync) {
    if (detailAsync.hasError) {
      return Center(
        child: Padding(
          padding: const EdgeInsets.all(24),
          child: Column(
            mainAxisSize: MainAxisSize.min,
            children: [
              Icon(
                Icons.local_hospital_outlined,
                size: 46,
                color: TeritoryColors.textMuted,
              ),
              const SizedBox(height: 12),
              Text(
                'Unable to load facility details',
                style: GoogleFonts.plusJakartaSans(
                  fontSize: 16,
                  fontWeight: FontWeight.w800,
                  color: TeritoryColors.textPrimary,
                ),
              ),
              const SizedBox(height: 6),
              Text(
                'Please check your connection and try again.',
                textAlign: TextAlign.center,
                style: GoogleFonts.plusJakartaSans(
                  fontSize: 13,
                  color: TeritoryColors.textSecondary,
                ),
              ),
              const SizedBox(height: 14),
              FilledButton.icon(
                onPressed: () =>
                    ref.invalidate(clinicDetailProvider(widget.facilityId)),
                style: FilledButton.styleFrom(backgroundColor: _primary),
                icon: const Icon(Icons.refresh_rounded, size: 18),
                label: const Text('Retry'),
              ),
            ],
          ),
        ),
      );
    }
    return Center(
      child: CircularProgressIndicator(color: _primary),
    );
  }

  Widget _buildBody(
    BuildContext context,
    MedFacilityModel facility,
    AsyncValue<MedFacilityModel> detailAsync,
  ) {
    final doctors = facility.doctors;
    final safeDoctorIdx =
        doctors.isEmpty ? 0 : _selectedDoctorIndex.clamp(0, doctors.length - 1);
    final selectedDoctor = doctors.isNotEmpty ? doctors[safeDoctorIdx] : null;
    final isSaved = _savedOverride ?? facility.isSaved;

    return ListView(
      padding: const EdgeInsets.fromLTRB(18, 8, 18, 28),
      children: [
        _buildHeroSection(context, facility, isSaved),
        const SizedBox(height: 14),
        _buildTravelAndStatusCard(facility),
        const SizedBox(height: 14),
        _buildAmenitiesAndAddressCard(facility),
        if (detailAsync.isLoading && doctors.isEmpty && facility.labCatalog.isEmpty) ...[
          const SizedBox(height: 14),
          LinearProgressIndicator(
            color: _primary,
            backgroundColor: _primaryLight,
            minHeight: 3,
            borderRadius: BorderRadius.circular(4),
          ),
        ],
        if (selectedDoctor != null) ...[
          const SizedBox(height: 18),
          _buildDoctorsSection(doctors, safeDoctorIdx, selectedDoctor),
          const SizedBox(height: 16),
          _buildDateAndSlotsSection(facility, selectedDoctor),
        ],
        if (facility.labCatalog.isNotEmpty) ...[
          const SizedBox(height: 20),
          _buildDiagnosticCatalogSection(facility),
        ],
        if (doctors.isEmpty || facility.facilityType.isServiceOnly) ...[
          const SizedBox(height: 18),
          _buildServiceOrderCtaCard(facility),
        ],
        const SizedBox(height: 20),
        _buildReviewsSection(facility),
      ],
    );
  }

  Widget _buildHeroSection(
    BuildContext context,
    MedFacilityModel facility,
    bool isSaved,
  ) {
    final hasPhoto = facility.photos.isNotEmpty;

    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        Stack(
          children: [
            ClipRRect(
              borderRadius: BorderRadius.circular(20),
              child: hasPhoto
                  ? SizedBox(
                      height: 158,
                      width: double.infinity,
                      child: CachedNetworkImage(
                        imageUrl: facility.photos.first,
                        fit: BoxFit.cover,
                        placeholder: (_, _) => _SpecialtyBanner(
                          facility: facility,
                          primary: _primary,
                          primaryLight: _primaryLight,
                        ),
                        errorWidget: (_, _, _) => _SpecialtyBanner(
                          facility: facility,
                          primary: _primary,
                          primaryLight: _primaryLight,
                        ),
                      ),
                    )
                  : _SpecialtyBanner(
                      facility: facility,
                      primary: _primary,
                      primaryLight: _primaryLight,
                    ),
            ),
            Positioned.fill(
              child: DecoratedBox(
                decoration: BoxDecoration(
                  borderRadius: BorderRadius.circular(20),
                  gradient: LinearGradient(
                    begin: Alignment.topCenter,
                    end: Alignment.bottomCenter,
                    colors: [
                      Colors.black.withValues(alpha: 0.20),
                      Colors.transparent,
                      Colors.black.withValues(alpha: 0.35),
                    ],
                  ),
                ),
              ),
            ),
            Positioned(
              top: 10,
              left: 10,
              child: Container(
                padding:
                    const EdgeInsets.symmetric(horizontal: 10, vertical: 5),
                decoration: BoxDecoration(
                  color: Colors.white.withValues(alpha: 0.94),
                  borderRadius: BorderRadius.circular(20),
                ),
                child: Row(
                  mainAxisSize: MainAxisSize.min,
                  children: [
                    Icon(facility.facilityType.icon, size: 14, color: _primary),
                    const SizedBox(width: 5),
                    Text(
                      facility.facilityType.label,
                      style: GoogleFonts.plusJakartaSans(
                        fontSize: 11.5,
                        fontWeight: FontWeight.w800,
                        color: TeritoryColors.textPrimary,
                      ),
                    ),
                  ],
                ),
              ),
            ),
            Positioned(
              top: 8,
              right: 8,
              child: Row(
                mainAxisSize: MainAxisSize.min,
                children: [
                  _CircleOverlayButton(
                    icon: isSaved
                        ? Icons.bookmark_rounded
                        : Icons.bookmark_border_rounded,
                    iconColor: isSaved ? _primary : TeritoryColors.textPrimary,
                    tooltip: isSaved ? 'Saved' : 'Save clinic',
                    onTap: () => _toggleSave(facility),
                  ),
                  const SizedBox(width: 8),
                  _CircleOverlayButton(
                    icon: Icons.close_rounded,
                    iconColor: TeritoryColors.textPrimary,
                    tooltip: 'Close',
                    onTap: () => Navigator.of(context).pop(),
                  ),
                ],
              ),
            ),
          ],
        ),
        const SizedBox(height: 12),
        Row(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Expanded(
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Row(
                    crossAxisAlignment: CrossAxisAlignment.center,
                    children: [
                      Flexible(
                        child: Text(
                          facility.name,
                          style: GoogleFonts.plusJakartaSans(
                            fontSize: 19,
                            fontWeight: FontWeight.w800,
                            color: TeritoryColors.textPrimary,
                          ),
                        ),
                      ),
                      if (facility.isVerified) ...[
                        const SizedBox(width: 6),
                        Icon(
                          Icons.verified_rounded,
                          size: 19,
                          color: _primary,
                        ),
                      ],
                    ],
                  ),
                  const SizedBox(height: 4),
                  Text(
                    facility.primarySpecialty.bilingualLabel,
                    style: GoogleFonts.plusJakartaSans(
                      fontSize: 12.5,
                      fontWeight: FontWeight.w600,
                      color: _primaryDark,
                    ),
                  ),
                ],
              ),
            ),
            const SizedBox(width: 10),
            Container(
              padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 6),
              decoration: BoxDecoration(
                color: TeritoryColors.majorGoldLight,
                borderRadius: BorderRadius.circular(12),
              ),
              child: Row(
                mainAxisSize: MainAxisSize.min,
                children: [
                  const Icon(
                    Icons.star_rounded,
                    size: 16,
                    color: TeritoryColors.majorGoldDark,
                  ),
                  const SizedBox(width: 4),
                  Text(
                    facility.rating.toStringAsFixed(1),
                    style: GoogleFonts.plusJakartaSans(
                      fontSize: 13,
                      fontWeight: FontWeight.w800,
                      color: TeritoryColors.textPrimary,
                    ),
                  ),
                  Text(
                    ' (${facility.reviewCount})',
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
        if (facility.description.trim().isNotEmpty) ...[
          const SizedBox(height: 8),
          Text(
            facility.description,
            style: GoogleFonts.plusJakartaSans(
              fontSize: 12.5,
              height: 1.4,
              color: TeritoryColors.textSecondary,
            ),
          ),
        ],
        const SizedBox(height: 12),
        Row(
          children: [
            Expanded(
              child: OutlinedButton.icon(
                onPressed: () => _callFacility(facility),
                style: OutlinedButton.styleFrom(
                  foregroundColor: TeritoryColors.textPrimary,
                  side: const BorderSide(color: TeritoryColors.border),
                  padding: const EdgeInsets.symmetric(vertical: 11),
                  shape: RoundedRectangleBorder(
                    borderRadius: BorderRadius.circular(14),
                  ),
                ),
                icon: Icon(Icons.call_rounded, size: 18, color: _primary),
                label: Text(
                  'Call',
                  style: GoogleFonts.plusJakartaSans(
                    fontSize: 13.5,
                    fontWeight: FontWeight.w700,
                  ),
                ),
              ),
            ),
            const SizedBox(width: 10),
            Expanded(
              child: FilledButton.icon(
                onPressed: () => _openDirections(facility),
                style: FilledButton.styleFrom(
                  backgroundColor: _primary,
                  foregroundColor: Colors.white,
                  padding: const EdgeInsets.symmetric(vertical: 11),
                  shape: RoundedRectangleBorder(
                    borderRadius: BorderRadius.circular(14),
                  ),
                  elevation: 0,
                ),
                icon: const Icon(Icons.directions_rounded, size: 18),
                label: Text(
                  'Directions',
                  style: GoogleFonts.plusJakartaSans(
                    fontSize: 13.5,
                    fontWeight: FontWeight.w700,
                  ),
                ),
              ),
            ),
          ],
        ),
      ],
    );
  }

  Widget _buildTravelAndStatusCard(MedFacilityModel facility) {
    final statusBadge = _statusBadgeStyle(facility);
    final eta = facility.etaMinutes;
    final twoW = eta?.twoWheelerMin ?? facility.selectedEtaMin;
    final car = eta?.carMin;
    final walk = eta?.walkMin;
    final dist = facility.distanceLabel;

    return Container(
      padding: const EdgeInsets.all(14),
      decoration: BoxDecoration(
        color: TeritoryColors.background,
        borderRadius: BorderRadius.circular(18),
        border: Border.all(color: TeritoryColors.border),
      ),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Wrap(
            spacing: 8,
            runSpacing: 8,
            crossAxisAlignment: WrapCrossAlignment.center,
            children: [
              Container(
                padding:
                    const EdgeInsets.symmetric(horizontal: 10, vertical: 5),
                decoration: BoxDecoration(
                  color: statusBadge.bgColor,
                  borderRadius: BorderRadius.circular(20),
                  border: Border.all(color: statusBadge.borderColor),
                ),
                child: Row(
                  mainAxisSize: MainAxisSize.min,
                  children: [
                    Container(
                      width: 7,
                      height: 7,
                      decoration: BoxDecoration(
                        color: statusBadge.fgColor,
                        shape: BoxShape.circle,
                      ),
                    ),
                    const SizedBox(width: 6),
                    Text(
                      statusBadge.label,
                      style: GoogleFonts.plusJakartaSans(
                        fontSize: 11.5,
                        fontWeight: FontWeight.w800,
                        color: statusBadge.fgColor,
                      ),
                    ),
                  ],
                ),
              ),
              if (facility.todayHoursLabel.trim().isNotEmpty)
                Text(
                  facility.todayHoursLabel,
                  style: GoogleFonts.plusJakartaSans(
                    fontSize: 12.5,
                    fontWeight: FontWeight.w600,
                    color: TeritoryColors.textPrimary,
                  ),
                ),
            ],
          ),
          if (facility.nextOpensAt != null &&
              facility.nextOpensAt!.trim().isNotEmpty &&
              !facility.isOpenNow) ...[
            const SizedBox(height: 6),
            Text(
              'Next consulting window: ${facility.nextOpensAt}',
              style: GoogleFonts.plusJakartaSans(
                fontSize: 12,
                fontWeight: FontWeight.w600,
                color: _primaryDark,
              ),
            ),
          ],
          const SizedBox(height: 12),
          Row(
            children: [
              if (dist.isNotEmpty) ...[
                Icon(
                  Icons.near_me_rounded,
                  size: 16,
                  color: _primary,
                ),
                const SizedBox(width: 5),
                Text(
                  '$dist away',
                  style: GoogleFonts.plusJakartaSans(
                    fontSize: 12.5,
                    fontWeight: FontWeight.w700,
                    color: TeritoryColors.textPrimary,
                  ),
                ),
                const SizedBox(width: 10),
              ],
              Expanded(
                child: Wrap(
                  spacing: 6,
                  runSpacing: 6,
                  children: [
                    _EtaPill(
                      emoji: '🛵',
                      label: twoW != null ? '$twoW min' : '--',
                      highlighted:
                          widget.transport == MedTransportMode.twoWheeler,
                      primary: _primary,
                      primaryLight: _primaryLight,
                      primaryDark: _primaryDark,
                    ),
                    _EtaPill(
                      emoji: '🚗',
                      label: car != null ? '$car min' : '--',
                      highlighted: widget.transport == MedTransportMode.car,
                      primary: _primary,
                      primaryLight: _primaryLight,
                      primaryDark: _primaryDark,
                    ),
                    _EtaPill(
                      emoji: '🚶',
                      label: walk != null ? '$walk min' : '--',
                      highlighted: widget.transport == MedTransportMode.walk,
                      primary: _primary,
                      primaryLight: _primaryLight,
                      primaryDark: _primaryDark,
                    ),
                  ],
                ),
              ),
            ],
          ),
        ],
      ),
    );
  }

  _StatusBadgeStyle _statusBadgeStyle(MedFacilityModel facility) {
    final status = facility.consultingStatus.trim().toUpperCase();
    return switch (status) {
      'OPEN_24X7' || '24X7' || '24×7' => _StatusBadgeStyle(
          label: '24×7 Open',
          bgColor: _primaryLight,
          borderColor: _primary.withValues(alpha: 0.35),
          fgColor: _primaryDark,
        ),
      'OPEN_NOW' || 'OPEN' => _StatusBadgeStyle(
          label: 'Open Now',
          bgColor: TeritoryColors.emeraldGreen.withValues(alpha: 0.12),
          borderColor: TeritoryColors.emeraldGreen.withValues(alpha: 0.35),
          fgColor: const Color(0xFF047857),
        ),
      'CLOSING_SOON' => _StatusBadgeStyle(
          label: 'Closing Soon',
          bgColor: Colors.amber.shade50,
          borderColor: Colors.amber.shade300,
          fgColor: Colors.amber.shade900,
        ),
      'ON_BREAK' => _StatusBadgeStyle(
          label: 'On Break',
          bgColor: Colors.amber.shade50,
          borderColor: Colors.amber.shade300,
          fgColor: Colors.amber.shade900,
        ),
      'OPENS_LATER' => _StatusBadgeStyle(
          label: facility.nextOpensAt != null &&
                  facility.nextOpensAt!.trim().isNotEmpty
              ? 'Opens ${facility.nextOpensAt}'
              : 'Opens Later',
          bgColor: TeritoryColors.sapphireBlue.withValues(alpha: 0.10),
          borderColor: TeritoryColors.sapphireBlue.withValues(alpha: 0.30),
          fgColor: const Color(0xFF1D4ED8),
        ),
      _ => _StatusBadgeStyle(
          label: 'Closed Today',
          bgColor: TeritoryColors.surfaceContainer,
          borderColor: TeritoryColors.border,
          fgColor: TeritoryColors.textSecondary,
        ),
    };
  }

  Widget _buildAmenitiesAndAddressCard(MedFacilityModel facility) {
    final fullAddress = [
      facility.address,
      facility.locality,
      facility.district,
    ].where((s) => s.trim().isNotEmpty).join(', ');

    final pills = <String>[
      ...facility.amenities,
      if (facility.emergencySupported &&
          !facility.amenities.any((a) => a.toLowerCase().contains('emerg')))
        'Emergency Care',
      if (facility.homeVisitSupported &&
          !facility.amenities.any((a) => a.toLowerCase().contains('home')))
        'Home Visit',
      if (facility.is24x7 &&
          !facility.amenities.any((a) => a.toLowerCase().contains('24')))
        '24×7 Open',
    ];

    return Container(
      padding: const EdgeInsets.all(14),
      decoration: BoxDecoration(
        color: Colors.white,
        borderRadius: BorderRadius.circular(18),
        border: Border.all(color: TeritoryColors.border),
      ),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          if (fullAddress.isNotEmpty) ...[
            Row(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Icon(
                  Icons.location_on_rounded,
                  size: 18,
                  color: _primary,
                ),
                const SizedBox(width: 8),
                Expanded(
                  child: Text(
                    fullAddress,
                    style: GoogleFonts.plusJakartaSans(
                      fontSize: 12.5,
                      fontWeight: FontWeight.w600,
                      color: TeritoryColors.textPrimary,
                    ),
                  ),
                ),
              ],
            ),
            if (pills.isNotEmpty) const SizedBox(height: 12),
          ],
          if (pills.isNotEmpty)
            Wrap(
              spacing: 6,
              runSpacing: 6,
              children: pills.map((amenity) {
                return Container(
                  padding: const EdgeInsets.symmetric(
                    horizontal: 9,
                    vertical: 5,
                  ),
                  decoration: BoxDecoration(
                    color: TeritoryColors.surfaceContainer,
                    borderRadius: BorderRadius.circular(10),
                  ),
                  child: Row(
                    mainAxisSize: MainAxisSize.min,
                    children: [
                      Icon(
                        _iconForAmenity(amenity),
                        size: 13.5,
                        color: _primaryDark,
                      ),
                      const SizedBox(width: 5),
                      Text(
                        amenity,
                        style: GoogleFonts.plusJakartaSans(
                          fontSize: 11.5,
                          fontWeight: FontWeight.w600,
                          color: TeritoryColors.textPrimary,
                        ),
                      ),
                    ],
                  ),
                );
              }).toList(),
            ),
        ],
      ),
    );
  }

  IconData _iconForAmenity(String amenity) {
    final lower = amenity.toLowerCase();
    if (lower.contains('park')) return Icons.local_parking_rounded;
    if (lower.contains('wheelchair') || lower.contains('ramp')) {
      return Icons.accessible_rounded;
    }
    if (lower.contains('upi')) return Icons.qr_code_scanner_rounded;
    if (lower.contains('pharmacy') || lower.contains('medicine')) {
      return Icons.local_pharmacy_rounded;
    }
    if (lower.contains('lab') || lower.contains('blood')) {
      return Icons.biotech_rounded;
    }
    if (lower.contains('x-ray') || lower.contains('xray') || lower.contains('scan')) {
      return Icons.document_scanner_rounded;
    }
    if (lower.contains('ac')) return Icons.ac_unit_rounded;
    if (lower.contains('emerg')) return Icons.emergency_rounded;
    if (lower.contains('home')) return Icons.home_work_rounded;
    if (lower.contains('token') || lower.contains('queue')) {
      return Icons.confirmation_number_rounded;
    }
    return Icons.check_circle_outline_rounded;
  }

  Widget _buildDoctorsSection(
    List<MedDoctorModel> doctors,
    int selectedIdx,
    MedDoctorModel doctor,
  ) {
    final scheduleSummaries = _summarizeSchedules(doctor.schedules);

    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        Text(
          doctors.length > 1
              ? 'Consulting Doctors (${doctors.length})'
              : 'Consulting Doctor',
          style: GoogleFonts.plusJakartaSans(
            fontSize: 15.5,
            fontWeight: FontWeight.w800,
            color: TeritoryColors.textPrimary,
          ),
        ),
        if (doctors.length > 1) ...[
          const SizedBox(height: 10),
          SingleChildScrollView(
            scrollDirection: Axis.horizontal,
            child: Row(
              children: [
                for (var i = 0; i < doctors.length; i++) ...[
                  ChoiceChip(
                    label: Text(
                      '${doctors[i].name} · ${doctors[i].specialty.shortLabel}',
                    ),
                    selected: i == selectedIdx,
                    onSelected: (_) => setState(() => _selectedDoctorIndex = i),
                    labelStyle: GoogleFonts.plusJakartaSans(
                      fontSize: 12,
                      fontWeight: FontWeight.w700,
                      color: i == selectedIdx
                          ? Colors.white
                          : TeritoryColors.textPrimary,
                    ),
                    selectedColor: _primary,
                    backgroundColor: TeritoryColors.surfaceContainer,
                    side: BorderSide(
                      color: i == selectedIdx
                          ? _primary
                          : TeritoryColors.border,
                    ),
                  ),
                  const SizedBox(width: 8),
                ],
              ],
            ),
          ),
        ],
        const SizedBox(height: 10),
        Container(
          padding: const EdgeInsets.all(14),
          decoration: BoxDecoration(
            color: Colors.white,
            borderRadius: BorderRadius.circular(18),
            border: Border.all(color: _primary.withValues(alpha: 0.28)),
          ),
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Row(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  _DoctorPhoto(
                    url: doctor.avatarUrl,
                    icon: doctor.specialty.icon,
                    primary: _primary,
                    primaryLight: _primaryLight,
                  ),
                  const SizedBox(width: 12),
                  Expanded(
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        Text(
                          doctor.name,
                          style: GoogleFonts.plusJakartaSans(
                            fontSize: 15.5,
                            fontWeight: FontWeight.w800,
                            color: TeritoryColors.textPrimary,
                          ),
                        ),
                        if (doctor.qualification.trim().isNotEmpty) ...[
                          const SizedBox(height: 2),
                          Text(
                            doctor.qualification,
                            style: GoogleFonts.plusJakartaSans(
                              fontSize: 12,
                              fontWeight: FontWeight.w600,
                              color: TeritoryColors.textSecondary,
                            ),
                          ),
                        ],
                        const SizedBox(height: 3),
                        Text(
                          doctor.specialty.bilingualLabel,
                          style: GoogleFonts.plusJakartaSans(
                            fontSize: 12,
                            fontWeight: FontWeight.w600,
                            color: _primaryDark,
                          ),
                        ),
                      ],
                    ),
                  ),
                ],
              ),
              const SizedBox(height: 10),
              Wrap(
                spacing: 8,
                runSpacing: 6,
                children: [
                  _DoctorMetaPill(
                    icon: Icons.work_history_outlined,
                    label: '${doctor.experienceYears} yrs exp',
                  ),
                  _DoctorMetaPill(
                    icon: Icons.payments_outlined,
                    label: doctor.followUpFee != null
                        ? '${doctor.feeLabel} (Follow-up ${formatMedFee(doctor.followUpFee)})'
                        : '${doctor.feeLabel} fee',
                  ),
                  _DoctorMetaPill(
                    icon: Icons.translate_rounded,
                    label: doctor.languagesLabel,
                  ),
                  if (doctor.delayMinutes > 0)
                    Container(
                      padding: const EdgeInsets.symmetric(
                        horizontal: 8,
                        vertical: 4,
                      ),
                      decoration: BoxDecoration(
                        color: Colors.amber.shade50,
                        borderRadius: BorderRadius.circular(8),
                        border: Border.all(color: Colors.amber.shade300),
                      ),
                      child: Text(
                        'Running ~${doctor.delayMinutes}m late',
                        style: GoogleFonts.plusJakartaSans(
                          fontSize: 11,
                          fontWeight: FontWeight.w700,
                          color: Colors.amber.shade900,
                        ),
                      ),
                    ),
                ],
              ),
              if (scheduleSummaries.isNotEmpty) ...[
                const SizedBox(height: 12),
                Container(
                  width: double.infinity,
                  padding: const EdgeInsets.all(10),
                  decoration: BoxDecoration(
                    color: TeritoryColors.background,
                    borderRadius: BorderRadius.circular(12),
                  ),
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      Text(
                        'Weekly Consulting Hours',
                        style: GoogleFonts.plusJakartaSans(
                          fontSize: 11.5,
                          fontWeight: FontWeight.w800,
                          color: TeritoryColors.textSecondary,
                        ),
                      ),
                      const SizedBox(height: 5),
                      for (final row in scheduleSummaries) ...[
                        Padding(
                          padding: const EdgeInsets.only(bottom: 3),
                          child: Row(
                            crossAxisAlignment: CrossAxisAlignment.start,
                            children: [
                              SizedBox(
                                width: 78,
                                child: Text(
                                  row.dayLabel,
                                  style: GoogleFonts.plusJakartaSans(
                                    fontSize: 11.5,
                                    fontWeight: FontWeight.w700,
                                    color: TeritoryColors.textPrimary,
                                  ),
                                ),
                              ),
                              Expanded(
                                child: Text(
                                  row.hoursLabel,
                                  style: GoogleFonts.plusJakartaSans(
                                    fontSize: 11.5,
                                    fontWeight: FontWeight.w500,
                                    color: TeritoryColors.textSecondary,
                                  ),
                                ),
                              ),
                            ],
                          ),
                        ),
                      ],
                    ],
                  ),
                ),
              ],
            ],
          ),
        ),
      ],
    );
  }

  List<_ScheduleRow> _summarizeSchedules(List<MedScheduleRuleModel> rules) {
    final active = rules.where((r) => r.isActive).toList();
    if (active.isEmpty) return const [];

    const dayOrder = [1, 2, 3, 4, 5, 6, 0];
    const dayNames = {
      0: 'Sun',
      1: 'Mon',
      2: 'Tue',
      3: 'Wed',
      4: 'Thu',
      5: 'Fri',
      6: 'Sat',
    };

    final byDay = <int, List<MedScheduleRuleModel>>{};
    for (final r in active) {
      byDay.putIfAbsent(r.dayOfWeek, () => []).add(r);
    }

    final perDayText = <int, String>{};
    for (final day in dayOrder) {
      final list = byDay[day];
      if (list == null || list.isEmpty) continue;
      list.sort((a, b) => a.startTime.compareTo(b.startTime));
      perDayText[day] = list
          .map(
            (r) =>
                '${r.session.label} ${_formatHHmmTo12h(r.startTime)}–${_formatHHmmTo12h(r.endTime)}',
          )
          .join(', ');
    }

    // Group consecutive days with identical schedule windows
    final result = <_ScheduleRow>[];
    var i = 0;
    while (i < dayOrder.length) {
      final day = dayOrder[i];
      final text = perDayText[day];
      if (text == null) {
        i++;
        continue;
      }
      var endIdx = i;
      while (endIdx + 1 < dayOrder.length &&
          perDayText[dayOrder[endIdx + 1]] == text) {
        endIdx++;
      }
      final startName = dayNames[dayOrder[i]]!;
      final endName = dayNames[dayOrder[endIdx]]!;
      final label = i == endIdx ? startName : '$startName–$endName';
      result.add(_ScheduleRow(dayLabel: label, hoursLabel: text));
      i = endIdx + 1;
    }
    return result;
  }

  String _formatHHmmTo12h(String hhmm) {
    final match = RegExp(r'^(\d{1,2}):(\d{2})$').firstMatch(hhmm.trim());
    if (match == null) return hhmm;
    final h24 = int.tryParse(match.group(1)!);
    final m = int.tryParse(match.group(2)!);
    if (h24 == null || m == null) return hhmm;
    final period = h24 >= 12 ? 'PM' : 'AM';
    final h12 = h24 % 12 == 0 ? 12 : h24 % 12;
    return '$h12:${m.toString().padLeft(2, '0')} $period';
  }

  Widget _buildDateAndSlotsSection(
    MedFacilityModel facility,
    MedDoctorModel selectedDoctor,
  ) {
    final slotsQuery = (
      doctorId: selectedDoctor.id,
      dateStr: _activeDateStr,
      transport: widget.transport,
    );
    final slotsAsync = ref.watch(doctorSlotsProvider(slotsQuery));

    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        Row(
          children: [
            Expanded(
              child: Text(
                'Pick Date & Slot',
                style: GoogleFonts.plusJakartaSans(
                  fontSize: 15.5,
                  fontWeight: FontWeight.w800,
                  color: TeritoryColors.textPrimary,
                ),
              ),
            ),
            Text(
              'Reach via ${widget.transport.shortLabel}',
              style: GoogleFonts.plusJakartaSans(
                fontSize: 12,
                fontWeight: FontWeight.w600,
                color: _primaryDark,
              ),
            ),
          ],
        ),
        const SizedBox(height: 10),
        SingleChildScrollView(
          scrollDirection: Axis.horizontal,
          child: Row(
            children: [
              for (final opt in _dateOptions) ...[
                _DateChip(
                  option: opt,
                  selected: opt.dateStr == _activeDateStr,
                  primary: _primary,
                  primaryLight: _primaryLight,
                  primaryDark: _primaryDark,
                  onTap: () => setState(() => _activeDateStr = opt.dateStr),
                ),
                const SizedBox(width: 8),
              ],
            ],
          ),
        ),
        const SizedBox(height: 14),
        slotsAsync.when(
          loading: () => Container(
            padding: const EdgeInsets.symmetric(vertical: 28),
            alignment: Alignment.center,
            child: CircularProgressIndicator(color: _primary, strokeWidth: 2.5),
          ),
          error: (err, _) => Container(
            padding: const EdgeInsets.all(14),
            decoration: BoxDecoration(
              color: TeritoryColors.expiredRed.withValues(alpha: 0.06),
              borderRadius: BorderRadius.circular(14),
              border: Border.all(
                color: TeritoryColors.expiredRed.withValues(alpha: 0.25),
              ),
            ),
            child: Row(
              children: [
                const Icon(
                  Icons.error_outline_rounded,
                  color: TeritoryColors.expiredRed,
                  size: 20,
                ),
                const SizedBox(width: 10),
                Expanded(
                  child: Text(
                    err is ApiException
                        ? err.message
                        : 'Could not load consultation slots.',
                    style: GoogleFonts.plusJakartaSans(
                      fontSize: 12.5,
                      fontWeight: FontWeight.w600,
                      color: TeritoryColors.expiredRed,
                    ),
                  ),
                ),
                TextButton(
                  onPressed: () =>
                      ref.invalidate(doctorSlotsProvider(slotsQuery)),
                  child: const Text('Retry'),
                ),
              ],
            ),
          ),
          data: (matrix) => _buildSlotMatrixContent(
            facility: facility,
            selectedDoctor: selectedDoctor,
            matrix: matrix,
          ),
        ),
      ],
    );
  }

  Widget _buildSlotMatrixContent({
    required MedFacilityModel facility,
    required MedDoctorModel selectedDoctor,
    required DoctorSlotsMatrix matrix,
  }) {
    final bookingMode = matrix.bookingMode;
    final showTokenBanner =
        bookingMode == MedBookingMode.tokenQueue ||
        bookingMode == MedBookingMode.both ||
        matrix.tokenSummary != null;
    final showSlotGrid = bookingMode != MedBookingMode.tokenQueue;

    final tokenSummary = matrix.tokenSummary ?? selectedDoctor.tokenSummary;
    final grouped = matrix.sessions;
    final pastCount = matrix.slots.where((s) => s.isPast).length;
    final waitlistKey = '${selectedDoctor.id}:$_activeDateStr';
    final alreadyWaitlisted = _waitlistJoinedKeys.contains(waitlistKey);

    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        if (showTokenBanner && !matrix.isClosed) ...[
          _buildLiveQueueBanner(
            facility: facility,
            selectedDoctor: selectedDoctor,
            matrix: matrix,
            tokenSummary: tokenSummary,
          ),
          if (showSlotGrid) const SizedBox(height: 14),
        ],
        if (matrix.isClosed) ...[
          _buildNoSlotsOrClosedCard(
            message: matrix.closedReason ??
                'Doctor is not consulting on this date.',
            selectedDoctor: selectedDoctor,
            alreadyWaitlisted: alreadyWaitlisted,
          ),
        ] else if (showSlotGrid) ...[
          if (matrix.availableCount == 0) ...[
            _buildNoSlotsOrClosedCard(
              message: 'All consultation slots are booked or have passed.',
              selectedDoctor: selectedDoctor,
              alreadyWaitlisted: alreadyWaitlisted,
            ),
          ] else ...[
            Wrap(
              spacing: 14,
              runSpacing: 6,
              children: [
                _LegendDot(
                  color: _primary,
                  fillColor: _primaryLight,
                  label: 'Reachable',
                ),
                _LegendDot(
                  color: Colors.amber.shade600,
                  fillColor: Colors.amber.shade50,
                  label: 'Tight ETA',
                ),
                _LegendDot(
                  color: Colors.grey.shade400,
                  fillColor: Colors.grey.shade200,
                  label: 'Booked',
                ),
              ],
            ),
            if (pastCount > 0) ...[
              const SizedBox(height: 6),
              Text(
                '$pastCount earlier ${pastCount == 1 ? 'slot has' : 'slots have'} already passed today',
                style: GoogleFonts.plusJakartaSans(
                  fontSize: 11.5,
                  fontWeight: FontWeight.w500,
                  color: TeritoryColors.textMuted,
                ),
              ),
            ],
            const SizedBox(height: 12),
            for (final session in MedSessionPeriod.values) ...[
              if ((grouped[session] ?? const [])
                  .where((s) => !s.isPast)
                  .isNotEmpty) ...[
                _buildSessionSlotGrid(
                  session: session,
                  slots: grouped[session]!.where((s) => !s.isPast).toList(),
                  facility: facility,
                  selectedDoctor: selectedDoctor,
                  matrix: matrix,
                ),
                const SizedBox(height: 14),
              ],
            ],
          ],
        ],
      ],
    );
  }

  Widget _buildLiveQueueBanner({
    required MedFacilityModel facility,
    required MedDoctorModel selectedDoctor,
    required DoctorSlotsMatrix matrix,
    MedTokenSummary? tokenSummary,
  }) {
    final serving =
        tokenSummary?.currentServingToken ?? matrix.currentServingToken;
    final nextToken = tokenSummary?.nextTokenNumber ?? (serving + 1);
    final estWait = tokenSummary?.estimatedWaitMin ??
        (selectedDoctor.slotDurationMin > 0
            ? selectedDoctor.slotDurationMin
            : 15);
    final isFull =
        tokenSummary != null &&
        tokenSummary.maxTokens > 0 &&
        tokenSummary.totalIssued >= tokenSummary.maxTokens;

    return Container(
      padding: const EdgeInsets.all(14),
      decoration: BoxDecoration(
        color: _primaryLight,
        borderRadius: BorderRadius.circular(18),
        border: Border.all(color: _primary.withValues(alpha: 0.30)),
      ),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Row(
            children: [
              Container(
                padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 3),
                decoration: BoxDecoration(
                  color: _primary,
                  borderRadius: BorderRadius.circular(8),
                ),
                child: Text(
                  'LIVE OP QUEUE',
                  style: GoogleFonts.plusJakartaSans(
                    fontSize: 10.5,
                    fontWeight: FontWeight.w800,
                    letterSpacing: 0.5,
                    color: Colors.white,
                  ),
                ),
              ),
              const SizedBox(width: 8),
              Expanded(
                child: Text(
                  'Now Serving #$serving · Next #$nextToken · Est. Wait ~${estWait}m',
                  style: GoogleFonts.plusJakartaSans(
                    fontSize: 12.5,
                    fontWeight: FontWeight.w700,
                    color: _primaryDark,
                  ),
                ),
              ),
            ],
          ),
          const SizedBox(height: 10),
          SizedBox(
            width: double.infinity,
            child: FilledButton.icon(
              onPressed: isFull
                  ? null
                  : () => _openBookingSheet(
                        facility: facility,
                        doctor: selectedDoctor,
                        slot: null,
                        matrix: matrix,
                      ),
              style: FilledButton.styleFrom(
                backgroundColor: _primary,
                foregroundColor: Colors.white,
                padding: const EdgeInsets.symmetric(vertical: 11),
                shape: RoundedRectangleBorder(
                  borderRadius: BorderRadius.circular(12),
                ),
                elevation: 0,
              ),
              icon: const Icon(Icons.confirmation_number_rounded, size: 18),
              label: Text(
                isFull ? 'OP Queue Full Today' : 'Take Live OP Token',
                style: GoogleFonts.plusJakartaSans(
                  fontSize: 13.5,
                  fontWeight: FontWeight.w800,
                ),
              ),
            ),
          ),
        ],
      ),
    );
  }

  Widget _buildSessionSlotGrid({
    required MedSessionPeriod session,
    required List<MedSlotEntry> slots,
    required MedFacilityModel facility,
    required MedDoctorModel selectedDoctor,
    required DoctorSlotsMatrix matrix,
  }) {
    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        Row(
          children: [
            Icon(
              _iconForSession(session),
              size: 16,
              color: _primaryDark,
            ),
            const SizedBox(width: 6),
            Text(
              session.label,
              style: GoogleFonts.plusJakartaSans(
                fontSize: 13,
                fontWeight: FontWeight.w800,
                color: TeritoryColors.textPrimary,
              ),
            ),
            const SizedBox(width: 6),
            Text(
              '(${slots.where((s) => s.isAvailable).length} open)',
              style: GoogleFonts.plusJakartaSans(
                fontSize: 11.5,
                fontWeight: FontWeight.w600,
                color: TeritoryColors.textSecondary,
              ),
            ),
          ],
        ),
        const SizedBox(height: 8),
        LayoutBuilder(
          builder: (context, constraints) {
            final cols = constraints.maxWidth >= 330 ? 3 : 2;
            const spacing = 8.0;
            final itemWidth =
                (constraints.maxWidth - (spacing * (cols - 1))) / cols;

            return Wrap(
              spacing: spacing,
              runSpacing: spacing,
              children: slots.map((slot) {
                final isBooked = slot.isBooked || !slot.isAvailable;
                final isTight = slot.isAvailable && !slot.isReachable;

                final bgColor = isBooked
                    ? Colors.grey.shade100
                    : (isTight
                        ? Colors.amber.shade50
                        : _primaryLight.withValues(alpha: 0.7));
                final borderColor = isBooked
                    ? Colors.grey.shade300
                    : (isTight ? Colors.amber.shade400 : _primary);
                final textColor = isBooked
                    ? TeritoryColors.textMuted
                    : (isTight ? Colors.amber.shade900 : _primaryDark);

                return SizedBox(
                  width: itemWidth,
                  child: InkWell(
                    onTap: isBooked
                        ? null
                        : () => _openBookingSheet(
                              facility: facility,
                              doctor: selectedDoctor,
                              matrix: matrix,
                              slot: MedSlotPreview(
                                doctorId: selectedDoctor.id,
                                doctorName: selectedDoctor.name,
                                session: slot.session,
                                startTime: slot.startTime,
                                endTime: slot.endTime,
                                displayLabel: slot.label,
                                dateStr: _activeDateStr,
                                isAvailable: slot.isAvailable,
                                isReachable: slot.isReachable,
                                status: slot.status,
                                tokenNumber: slot.tokenNumber,
                                bookingMode: MedBookingMode.timeSlot,
                                consultationFee: selectedDoctor.consultationFee,
                              ),
                            ),
                    borderRadius: BorderRadius.circular(12),
                    child: Container(
                      padding: const EdgeInsets.symmetric(
                        horizontal: 8,
                        vertical: 10,
                      ),
                      decoration: BoxDecoration(
                        color: bgColor,
                        borderRadius: BorderRadius.circular(12),
                        border: Border.all(
                          color: borderColor,
                          width: isBooked ? 1 : 1.25,
                        ),
                      ),
                      child: FittedBox(
                        fit: BoxFit.scaleDown,
                        child: Row(
                          mainAxisAlignment: MainAxisAlignment.center,
                          mainAxisSize: MainAxisSize.min,
                          children: [
                            if (isTight) ...[
                              Icon(
                                Icons.schedule_rounded,
                                size: 13,
                                color: Colors.amber.shade900,
                              ),
                              const SizedBox(width: 4),
                            ],
                            Text(
                              slot.label,
                              style: GoogleFonts.plusJakartaSans(
                                fontSize: 12.5,
                                fontWeight: FontWeight.w700,
                                color: textColor,
                                decoration: isBooked
                                    ? TextDecoration.lineThrough
                                    : null,
                              ),
                            ),
                          ],
                        ),
                      ),
                    ),
                  ),
                );
              }).toList(),
            );
          },
        ),
      ],
    );
  }

  IconData _iconForSession(MedSessionPeriod session) => switch (session) {
        MedSessionPeriod.morning => Icons.wb_sunny_outlined,
        MedSessionPeriod.afternoon => Icons.wb_cloudy_outlined,
        MedSessionPeriod.evening => Icons.nights_stay_outlined,
        MedSessionPeriod.night => Icons.bedtime_outlined,
      };

  Widget _buildNoSlotsOrClosedCard({
    required String message,
    required MedDoctorModel selectedDoctor,
    required bool alreadyWaitlisted,
  }) {
    return Container(
      width: double.infinity,
      padding: const EdgeInsets.all(14),
      decoration: BoxDecoration(
        color: TeritoryColors.background,
        borderRadius: BorderRadius.circular(16),
        border: Border.all(color: TeritoryColors.border),
      ),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Row(
            children: [
              Icon(
                Icons.event_busy_rounded,
                size: 20,
                color: TeritoryColors.textSecondary,
              ),
              const SizedBox(width: 8),
              Expanded(
                child: Text(
                  message,
                  style: GoogleFonts.plusJakartaSans(
                    fontSize: 13,
                    fontWeight: FontWeight.w600,
                    color: TeritoryColors.textPrimary,
                  ),
                ),
              ),
            ],
          ),
          const SizedBox(height: 12),
          SizedBox(
            width: double.infinity,
            child: OutlinedButton.icon(
              onPressed: (_joiningWaitlist || alreadyWaitlisted)
                  ? null
                  : () => _joinWaitlist(selectedDoctor),
              style: OutlinedButton.styleFrom(
                foregroundColor: _primaryDark,
                side: BorderSide(color: _primary),
                padding: const EdgeInsets.symmetric(vertical: 11),
                shape: RoundedRectangleBorder(
                  borderRadius: BorderRadius.circular(12),
                ),
              ),
              icon: _joiningWaitlist
                  ? SizedBox(
                      width: 16,
                      height: 16,
                      child: CircularProgressIndicator(
                        strokeWidth: 2,
                        color: _primary,
                      ),
                    )
                  : Icon(
                      alreadyWaitlisted
                          ? Icons.notifications_active_rounded
                          : Icons.notifications_none_rounded,
                      size: 18,
                    ),
              label: Text(
                alreadyWaitlisted
                    ? 'Waitlist Alert Enabled'
                    : 'Notify Me If Slot Opens',
                style: GoogleFonts.plusJakartaSans(
                  fontSize: 13,
                  fontWeight: FontWeight.w700,
                ),
              ),
            ),
          ),
        ],
      ),
    );
  }

  Widget _buildDiagnosticCatalogSection(MedFacilityModel facility) {
    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        Text(
          'Diagnostic & Lab Tests (${facility.labCatalog.length})',
          style: GoogleFonts.plusJakartaSans(
            fontSize: 15.5,
            fontWeight: FontWeight.w800,
            color: TeritoryColors.textPrimary,
          ),
        ),
        const SizedBox(height: 10),
        for (final test in facility.labCatalog) ...[
          Container(
            margin: const EdgeInsets.only(bottom: 10),
            padding: const EdgeInsets.all(13),
            decoration: BoxDecoration(
              color: Colors.white,
              borderRadius: BorderRadius.circular(16),
              border: Border.all(color: TeritoryColors.border),
            ),
            child: Row(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Container(
                  width: 38,
                  height: 38,
                  decoration: BoxDecoration(
                    color: _primaryLight,
                    borderRadius: BorderRadius.circular(11),
                  ),
                  child: Icon(
                    Icons.biotech_rounded,
                    color: _primary,
                    size: 20,
                  ),
                ),
                const SizedBox(width: 11),
                Expanded(
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      Text(
                        test.testName,
                        style: GoogleFonts.plusJakartaSans(
                          fontSize: 13.5,
                          fontWeight: FontWeight.w800,
                          color: TeritoryColors.textPrimary,
                        ),
                      ),
                      const SizedBox(height: 4),
                      Wrap(
                        spacing: 6,
                        runSpacing: 4,
                        children: [
                          Text(
                            '${test.priceLabel} · Report in ${test.reportTurnaroundHours}h',
                            style: GoogleFonts.plusJakartaSans(
                              fontSize: 12,
                              fontWeight: FontWeight.w700,
                              color: _primaryDark,
                            ),
                          ),
                          if (test.homeCollectionAvailable)
                            _TinyBadge(
                              label: test.homeCollectionFee > 0
                                  ? 'Home Collection (+${formatMedFee(test.homeCollectionFee)})'
                                  : 'Free Home Collection',
                              bgColor: TeritoryColors.emeraldGreen
                                  .withValues(alpha: 0.12),
                              fgColor: const Color(0xFF047857),
                            ),
                          if (test.fastingRequired)
                            _TinyBadge(
                              label: 'Fasting Required',
                              bgColor: Colors.amber.shade50,
                              fgColor: Colors.amber.shade900,
                            ),
                        ],
                      ),
                    ],
                  ),
                ),
                const SizedBox(width: 8),
                FilledButton(
                  onPressed: () {
                    RxForwardSheet.show(
                      context,
                      preselectedFacility: facility,
                      initialOrderType: MedServiceOrderType.labTest,
                      preselectedTest: test,
                    );
                  },
                  style: FilledButton.styleFrom(
                    backgroundColor: _primary,
                    foregroundColor: Colors.white,
                    padding: const EdgeInsets.symmetric(
                      horizontal: 14,
                      vertical: 8,
                    ),
                    minimumSize: const Size(0, 36),
                    shape: RoundedRectangleBorder(
                      borderRadius: BorderRadius.circular(10),
                    ),
                    elevation: 0,
                  ),
                  child: Text(
                    'Book',
                    style: GoogleFonts.plusJakartaSans(
                      fontSize: 12.5,
                      fontWeight: FontWeight.w800,
                    ),
                  ),
                ),
              ],
            ),
          ),
        ],
      ],
    );
  }

  Widget _buildServiceOrderCtaCard(MedFacilityModel facility) {
    final orderType = switch (facility.facilityType) {
      MedFacilityType.pharmacy => MedServiceOrderType.pharmacyRx,
      MedFacilityType.diagnosticLab ||
      MedFacilityType.scanCenter =>
        MedServiceOrderType.labTest,
      MedFacilityType.medicalEquipment => MedServiceOrderType.equipmentRental,
      MedFacilityType.homeCareAgency => MedServiceOrderType.homeCare,
      _ => MedServiceOrderType.pharmacyRx,
    };

    final ctaTitle = switch (orderType) {
      MedServiceOrderType.pharmacyRx => 'Forward Prescription to Pharmacy',
      MedServiceOrderType.labTest => 'Book Lab Test / Upload Rx',
      MedServiceOrderType.equipmentRental => 'Request Medical Equipment',
      MedServiceOrderType.homeCare => 'Book Home Care / Nurse Visit',
    };

    return Container(
      padding: const EdgeInsets.all(14),
      decoration: BoxDecoration(
        color: _primaryLight.withValues(alpha: 0.7),
        borderRadius: BorderRadius.circular(18),
        border: Border.all(color: _primary.withValues(alpha: 0.25)),
      ),
      child: Row(
        children: [
          Container(
            width: 42,
            height: 42,
            decoration: BoxDecoration(
              color: Colors.white,
              borderRadius: BorderRadius.circular(12),
            ),
            child: Icon(orderType.icon, color: _primary, size: 22),
          ),
          const SizedBox(width: 12),
          Expanded(
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Text(
                  ctaTitle,
                  style: GoogleFonts.plusJakartaSans(
                    fontSize: 13.5,
                    fontWeight: FontWeight.w800,
                    color: TeritoryColors.textPrimary,
                  ),
                ),
                const SizedBox(height: 2),
                Text(
                  'Send prescription or service request directly to ${facility.name}',
                  style: GoogleFonts.plusJakartaSans(
                    fontSize: 11.5,
                    color: TeritoryColors.textSecondary,
                  ),
                ),
              ],
            ),
          ),
          const SizedBox(width: 8),
          FilledButton(
            onPressed: () {
              RxForwardSheet.show(
                context,
                preselectedFacility: facility,
                initialOrderType: orderType,
              );
            },
            style: FilledButton.styleFrom(
              backgroundColor: _primary,
              foregroundColor: Colors.white,
              padding: const EdgeInsets.symmetric(horizontal: 14, vertical: 10),
              shape: RoundedRectangleBorder(
                borderRadius: BorderRadius.circular(12),
              ),
              elevation: 0,
            ),
            child: Text(
              'Order',
              style: GoogleFonts.plusJakartaSans(
                fontSize: 12.5,
                fontWeight: FontWeight.w800,
              ),
            ),
          ),
        ],
      ),
    );
  }

  Widget _buildReviewsSection(MedFacilityModel facility) {
    final reviews = facility.reviews;
    final avgWait = reviews.isEmpty
        ? null
        : reviews.map((r) => r.waitTimeAccuracy).reduce((a, b) => a + b) /
            reviews.length;
    final avgClean = reviews.isEmpty
        ? null
        : reviews.map((r) => r.cleanliness).reduce((a, b) => a + b) /
            reviews.length;

    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        Text(
          'Verified Patient Reviews',
          style: GoogleFonts.plusJakartaSans(
            fontSize: 15.5,
            fontWeight: FontWeight.w800,
            color: TeritoryColors.textPrimary,
          ),
        ),
        const SizedBox(height: 10),
        Container(
          padding: const EdgeInsets.all(14),
          decoration: BoxDecoration(
            color: TeritoryColors.background,
            borderRadius: BorderRadius.circular(16),
            border: Border.all(color: TeritoryColors.border),
          ),
          child: Row(
            children: [
              Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Row(
                    children: [
                      const Icon(
                        Icons.star_rounded,
                        size: 22,
                        color: TeritoryColors.majorGold,
                      ),
                      const SizedBox(width: 4),
                      Text(
                        facility.rating.toStringAsFixed(1),
                        style: GoogleFonts.plusJakartaSans(
                          fontSize: 20,
                          fontWeight: FontWeight.w900,
                          color: TeritoryColors.textPrimary,
                        ),
                      ),
                    ],
                  ),
                  Text(
                    '${facility.reviewCount} verified ${facility.reviewCount == 1 ? 'review' : 'reviews'}',
                    style: GoogleFonts.plusJakartaSans(
                      fontSize: 11.5,
                      fontWeight: FontWeight.w600,
                      color: TeritoryColors.textSecondary,
                    ),
                  ),
                ],
              ),
              const SizedBox(width: 16),
              Expanded(
                child: Wrap(
                  spacing: 8,
                  runSpacing: 6,
                  alignment: WrapAlignment.end,
                  children: [
                    _ReviewScorePill(
                      label: 'Wait Accuracy',
                      score: avgWait != null
                          ? avgWait.toStringAsFixed(1)
                          : facility.rating.toStringAsFixed(1),
                    ),
                    _ReviewScorePill(
                      label: 'Cleanliness',
                      score: avgClean != null
                          ? avgClean.toStringAsFixed(1)
                          : facility.rating.toStringAsFixed(1),
                    ),
                  ],
                ),
              ),
            ],
          ),
        ),
        const SizedBox(height: 10),
        if (reviews.isEmpty)
          Text(
            'Reviews appear here once patients complete their clinic visits.',
            style: GoogleFonts.plusJakartaSans(
              fontSize: 12.5,
              color: TeritoryColors.textSecondary,
            ),
          )
        else
          for (final rev in reviews) ...[
            Container(
              margin: const EdgeInsets.only(bottom: 10),
              padding: const EdgeInsets.all(13),
              decoration: BoxDecoration(
                color: Colors.white,
                borderRadius: BorderRadius.circular(16),
                border: Border.all(color: TeritoryColors.border),
              ),
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Row(
                    children: [
                      CircleAvatar(
                        radius: 15,
                        backgroundColor: _primaryLight,
                        child: Text(
                          (rev.user?.displayName ?? 'V').characters.first.toUpperCase(),
                          style: GoogleFonts.plusJakartaSans(
                            fontSize: 12,
                            fontWeight: FontWeight.w800,
                            color: _primaryDark,
                          ),
                        ),
                      ),
                      const SizedBox(width: 9),
                      Expanded(
                        child: Column(
                          crossAxisAlignment: CrossAxisAlignment.start,
                          children: [
                            Text(
                              rev.user?.displayName ?? 'Verified Patient',
                              style: GoogleFonts.plusJakartaSans(
                                fontSize: 13,
                                fontWeight: FontWeight.w700,
                                color: TeritoryColors.textPrimary,
                              ),
                            ),
                            Text(
                              DateFormat('d MMM yyyy').format(rev.createdAt),
                              style: GoogleFonts.plusJakartaSans(
                                fontSize: 11,
                                color: TeritoryColors.textMuted,
                              ),
                            ),
                          ],
                        ),
                      ),
                      Container(
                        padding: const EdgeInsets.symmetric(
                          horizontal: 8,
                          vertical: 4,
                        ),
                        decoration: BoxDecoration(
                          color: TeritoryColors.majorGoldLight,
                          borderRadius: BorderRadius.circular(8),
                        ),
                        child: Row(
                          mainAxisSize: MainAxisSize.min,
                          children: [
                            const Icon(
                              Icons.star_rounded,
                              size: 14,
                              color: TeritoryColors.majorGoldDark,
                            ),
                            const SizedBox(width: 3),
                            Text(
                              '${rev.overallRating}',
                              style: GoogleFonts.plusJakartaSans(
                                fontSize: 12,
                                fontWeight: FontWeight.w800,
                                color: TeritoryColors.textPrimary,
                              ),
                            ),
                          ],
                        ),
                      ),
                    ],
                  ),
                  if (rev.comment.trim().isNotEmpty) ...[
                    const SizedBox(height: 8),
                    Text(
                      rev.comment,
                      style: GoogleFonts.plusJakartaSans(
                        fontSize: 12.5,
                        height: 1.4,
                        color: TeritoryColors.textPrimary,
                      ),
                    ),
                  ],
                  const SizedBox(height: 8),
                  Wrap(
                    spacing: 8,
                    runSpacing: 4,
                    children: [
                      _TinyBadge(
                        label: 'Wait accuracy ${rev.waitTimeAccuracy}/5',
                        bgColor: TeritoryColors.surfaceContainer,
                        fgColor: TeritoryColors.textSecondary,
                      ),
                      _TinyBadge(
                        label: 'Cleanliness ${rev.cleanliness}/5',
                        bgColor: TeritoryColors.surfaceContainer,
                        fgColor: TeritoryColors.textSecondary,
                      ),
                    ],
                  ),
                ],
              ),
            ),
          ],
      ],
    );
  }
}

class _DateOption {
  const _DateOption({
    required this.dateStr,
    required this.dayLabel,
    required this.subLabel,
  });

  final String dateStr;
  final String dayLabel;
  final String subLabel;
}

class _ScheduleRow {
  const _ScheduleRow({
    required this.dayLabel,
    required this.hoursLabel,
  });

  final String dayLabel;
  final String hoursLabel;
}

class _StatusBadgeStyle {
  const _StatusBadgeStyle({
    required this.label,
    required this.bgColor,
    required this.borderColor,
    required this.fgColor,
  });

  final String label;
  final Color bgColor;
  final Color borderColor;
  final Color fgColor;
}

class _SpecialtyBanner extends StatelessWidget {
  const _SpecialtyBanner({
    required this.facility,
    required this.primary,
    required this.primaryLight,
  });

  final MedFacilityModel facility;
  final Color primary;
  final Color primaryLight;

  @override
  Widget build(BuildContext context) {
    return Container(
      height: 142,
      width: double.infinity,
      decoration: BoxDecoration(
        gradient: LinearGradient(
          begin: Alignment.topLeft,
          end: Alignment.bottomRight,
          colors: [
            primaryLight,
            primary.withValues(alpha: 0.22),
          ],
        ),
      ),
      child: Center(
        child: Container(
          width: 68,
          height: 68,
          decoration: BoxDecoration(
            color: Colors.white.withValues(alpha: 0.9),
            shape: BoxShape.circle,
          ),
          child: Icon(
            facility.primarySpecialty.icon,
            size: 36,
            color: primary,
          ),
        ),
      ),
    );
  }
}

class _CircleOverlayButton extends StatelessWidget {
  const _CircleOverlayButton({
    required this.icon,
    required this.iconColor,
    required this.tooltip,
    required this.onTap,
  });

  final IconData icon;
  final Color iconColor;
  final String tooltip;
  final VoidCallback onTap;

  @override
  Widget build(BuildContext context) {
    return Material(
      color: Colors.white.withValues(alpha: 0.94),
      shape: const CircleBorder(),
      child: InkWell(
        customBorder: const CircleBorder(),
        onTap: onTap,
        child: Tooltip(
          message: tooltip,
          child: SizedBox(
            width: 36,
            height: 36,
            child: Icon(icon, size: 19, color: iconColor),
          ),
        ),
      ),
    );
  }
}

class _EtaPill extends StatelessWidget {
  const _EtaPill({
    required this.emoji,
    required this.label,
    required this.highlighted,
    required this.primary,
    required this.primaryLight,
    required this.primaryDark,
  });

  final String emoji;
  final String label;
  final bool highlighted;
  final Color primary;
  final Color primaryLight;
  final Color primaryDark;

  @override
  Widget build(BuildContext context) {
    return Container(
      padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 4),
      decoration: BoxDecoration(
        color: highlighted ? primaryLight : Colors.white,
        borderRadius: BorderRadius.circular(10),
        border: Border.all(
          color: highlighted ? primary : TeritoryColors.border,
        ),
      ),
      child: Text(
        '$emoji $label',
        style: GoogleFonts.plusJakartaSans(
          fontSize: 11.5,
          fontWeight: FontWeight.w700,
          color: highlighted ? primaryDark : TeritoryColors.textPrimary,
        ),
      ),
    );
  }
}

class _DoctorPhoto extends StatelessWidget {
  const _DoctorPhoto({
    required this.url,
    required this.icon,
    required this.primary,
    required this.primaryLight,
  });

  final String url;
  final IconData icon;
  final Color primary;
  final Color primaryLight;

  @override
  Widget build(BuildContext context) {
    if (url.trim().isNotEmpty) {
      return ClipRRect(
        borderRadius: BorderRadius.circular(14),
        child: CachedNetworkImage(
          imageUrl: url,
          width: 52,
          height: 52,
          fit: BoxFit.cover,
          placeholder: (_, _) => _placeholder(),
          errorWidget: (_, _, _) => _placeholder(),
        ),
      );
    }
    return _placeholder();
  }

  Widget _placeholder() {
    return Container(
      width: 52,
      height: 52,
      decoration: BoxDecoration(
        color: primaryLight,
        borderRadius: BorderRadius.circular(14),
      ),
      child: Icon(icon, color: primary, size: 26),
    );
  }
}

class _DoctorMetaPill extends StatelessWidget {
  const _DoctorMetaPill({
    required this.icon,
    required this.label,
  });

  final IconData icon;
  final String label;

  @override
  Widget build(BuildContext context) {
    return Container(
      padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 4),
      decoration: BoxDecoration(
        color: TeritoryColors.surfaceContainer,
        borderRadius: BorderRadius.circular(8),
      ),
      child: Row(
        mainAxisSize: MainAxisSize.min,
        children: [
          Icon(icon, size: 13.5, color: TeritoryColors.textSecondary),
          const SizedBox(width: 5),
          Flexible(
            child: Text(
              label,
              style: GoogleFonts.plusJakartaSans(
                fontSize: 11.5,
                fontWeight: FontWeight.w600,
                color: TeritoryColors.textPrimary,
              ),
            ),
          ),
        ],
      ),
    );
  }
}

class _DateChip extends StatelessWidget {
  const _DateChip({
    required this.option,
    required this.selected,
    required this.primary,
    required this.primaryLight,
    required this.primaryDark,
    required this.onTap,
  });

  final _DateOption option;
  final bool selected;
  final Color primary;
  final Color primaryLight;
  final Color primaryDark;
  final VoidCallback onTap;

  @override
  Widget build(BuildContext context) {
    return InkWell(
      onTap: onTap,
      borderRadius: BorderRadius.circular(14),
      child: AnimatedContainer(
        duration: const Duration(milliseconds: 160),
        padding: const EdgeInsets.symmetric(horizontal: 14, vertical: 9),
        decoration: BoxDecoration(
          color: selected ? primary : Colors.white,
          borderRadius: BorderRadius.circular(14),
          border: Border.all(
            color: selected ? primary : TeritoryColors.border,
          ),
        ),
        child: Column(
          mainAxisSize: MainAxisSize.min,
          children: [
            Text(
              option.dayLabel,
              style: GoogleFonts.plusJakartaSans(
                fontSize: 12,
                fontWeight: FontWeight.w800,
                color: selected ? Colors.white : TeritoryColors.textPrimary,
              ),
            ),
            const SizedBox(height: 1),
            Text(
              option.subLabel,
              style: GoogleFonts.plusJakartaSans(
                fontSize: 11,
                fontWeight: FontWeight.w600,
                color: selected
                    ? Colors.white.withValues(alpha: 0.90)
                    : TeritoryColors.textSecondary,
              ),
            ),
          ],
        ),
      ),
    );
  }
}

class _LegendDot extends StatelessWidget {
  const _LegendDot({
    required this.color,
    required this.fillColor,
    required this.label,
  });

  final Color color;
  final Color fillColor;
  final String label;

  @override
  Widget build(BuildContext context) {
    return Row(
      mainAxisSize: MainAxisSize.min,
      children: [
        Container(
          width: 11,
          height: 11,
          decoration: BoxDecoration(
            color: fillColor,
            borderRadius: BorderRadius.circular(3.5),
            border: Border.all(color: color, width: 1.3),
          ),
        ),
        const SizedBox(width: 5),
        Text(
          label,
          style: GoogleFonts.plusJakartaSans(
            fontSize: 11.5,
            fontWeight: FontWeight.w600,
            color: TeritoryColors.textSecondary,
          ),
        ),
      ],
    );
  }
}

class _TinyBadge extends StatelessWidget {
  const _TinyBadge({
    required this.label,
    required this.bgColor,
    required this.fgColor,
  });

  final String label;
  final Color bgColor;
  final Color fgColor;

  @override
  Widget build(BuildContext context) {
    return Container(
      padding: const EdgeInsets.symmetric(horizontal: 7, vertical: 3),
      decoration: BoxDecoration(
        color: bgColor,
        borderRadius: BorderRadius.circular(7),
      ),
      child: Text(
        label,
        style: GoogleFonts.plusJakartaSans(
          fontSize: 10.5,
          fontWeight: FontWeight.w700,
          color: fgColor,
        ),
      ),
    );
  }
}

class _ReviewScorePill extends StatelessWidget {
  const _ReviewScorePill({
    required this.label,
    required this.score,
  });

  final String label;
  final String score;

  @override
  Widget build(BuildContext context) {
    return Container(
      padding: const EdgeInsets.symmetric(horizontal: 9, vertical: 6),
      decoration: BoxDecoration(
        color: Colors.white,
        borderRadius: BorderRadius.circular(10),
        border: Border.all(color: TeritoryColors.border),
      ),
      child: Column(
        mainAxisSize: MainAxisSize.min,
        children: [
          Text(
            '$score/5',
            style: GoogleFonts.plusJakartaSans(
              fontSize: 12.5,
              fontWeight: FontWeight.w800,
              color: TeritoryColors.textPrimary,
            ),
          ),
          Text(
            label,
            style: GoogleFonts.plusJakartaSans(
              fontSize: 10.5,
              fontWeight: FontWeight.w600,
              color: TeritoryColors.textSecondary,
            ),
          ),
        ],
      ),
    );
  }
}
