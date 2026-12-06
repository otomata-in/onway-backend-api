import 'dart:async';
import 'dart:math' as math;

import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:google_fonts/google_fonts.dart';
import 'package:url_launcher/url_launcher.dart';

import '../../../core/providers/auth_provider.dart';
import '../../../core/providers/location_provider.dart';
import '../../../core/services/api_service.dart';
import '../../../core/services/location_service.dart';
import '../../../core/theme/mode_theme.dart';
import '../../../core/theme/teritory_theme.dart';
import '../../../core/widgets/mode_top_bar.dart';
import '../application/med_provider.dart';
import '../data/med_models.dart';
import 'sheets/clinic_detail_sheet.dart';
import 'sheets/rx_forward_sheet.dart';

class CareServicesScreen extends ConsumerStatefulWidget {
  const CareServicesScreen({super.key});

  @override
  ConsumerState<CareServicesScreen> createState() => _CareServicesScreenState();
}

class _CareServicesScreenState extends ConsumerState<CareServicesScreen>
    with SingleTickerProviderStateMixin {
  late final TabController _tabController;
  final TextEditingController _labSearchCtrl = TextEditingController();
  Timer? _labSearchDebounce;
  final _modeTheme = TeritoryModeTheme.med;
  BloodGroup? _selectedSosGroup;

  static const _labCategories = ['All', 'BLOOD', 'IMAGING', 'CARDIAC', 'PANEL'];

  @override
  void initState() {
    super.initState();
    _tabController = TabController(length: 4, vsync: this);
    final initialQuery = ref.read(labTestSearchFilterProvider).query;
    if (initialQuery.isNotEmpty) {
      _labSearchCtrl.text = initialQuery;
    }
  }

  @override
  void dispose() {
    _labSearchDebounce?.cancel();
    _labSearchCtrl.dispose();
    _tabController.dispose();
    super.dispose();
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

  Future<void> _launchPhone(String? phone) async {
    final cleaned = (phone ?? '').trim();
    if (cleaned.isEmpty) {
      _showSnack('Contact phone number is not listed yet.');
      return;
    }
    final uri = Uri(scheme: 'tel', path: cleaned);
    final launched = await launchUrl(uri, mode: LaunchMode.externalApplication);
    if (!launched) {
      _showSnack('Could not open the phone dialer.', isError: true);
    }
  }

  Future<void> _launchNavigate(MedFacilityModel facility) async {
    final hasCoords = facility.lat != 0.0 || facility.lng != 0.0;
    final uri = hasCoords
        ? Uri.parse(
            'https://www.google.com/maps/dir/?api=1'
            '&destination=${facility.lat},${facility.lng}'
            '&travelmode=driving',
          )
        : Uri.parse(
            'https://www.google.com/maps/search/?api=1'
            '&query=${Uri.encodeComponent("${facility.name} ${facility.address} ${facility.locality}".trim())}',
          );
    final launched = await launchUrl(uri, mode: LaunchMode.externalApplication);
    if (!launched) {
      _showSnack('Could not open maps for navigation.', isError: true);
    }
  }

  void _onLabQueryChanged(String value) {
    _labSearchDebounce?.cancel();
    setState(() {});
    _labSearchDebounce = Timer(const Duration(milliseconds: 260), () {
      if (!mounted) return;
      ref.read(labTestSearchFilterProvider.notifier).setQuery(value);
    });
  }

  Future<void> _openBroadcastBloodSosModal() async {
    final created = await showModalBottomSheet<bool>(
      context: context,
      isScrollControlled: true,
      backgroundColor: Colors.transparent,
      builder: (_) => const _BroadcastBloodSosSheet(),
    );
    if (created == true) {
      _showSnack('Blood SOS broadcast sent to nearby donors!');
    }
  }

  @override
  Widget build(BuildContext context) {
    final bottomPad = MediaQuery.of(context).padding.bottom;
    final transport = ref.watch(
      medMapFilterProvider.select((f) => f.transport),
    );

    return Scaffold(
      backgroundColor: TeritoryColors.background,
      appBar: AppBar(
        backgroundColor: Colors.white,
        surfaceTintColor: Colors.white,
        elevation: 0,
        titleSpacing: 16,
        title: Text(
          'Labs, Meds & Emergency',
          maxLines: 1,
          overflow: TextOverflow.ellipsis,
          style: GoogleFonts.plusJakartaSans(
            fontSize: 17.5,
            fontWeight: FontWeight.w800,
            color: TeritoryColors.textPrimary,
          ),
        ),
        actions: const [
          Padding(
            padding: EdgeInsets.only(right: 14),
            child: Center(child: ModeSwitcherPill()),
          ),
        ],
        bottom: TabBar(
          controller: _tabController,
          isScrollable: true,
          tabAlignment: TabAlignment.start,
          indicatorColor: _modeTheme.primary,
          indicatorWeight: 3,
          labelColor: _modeTheme.primaryDark,
          unselectedLabelColor: TeritoryColors.textSecondary,
          labelStyle: GoogleFonts.plusJakartaSans(
            fontSize: 13,
            fontWeight: FontWeight.w800,
          ),
          unselectedLabelStyle: GoogleFonts.plusJakartaSans(
            fontSize: 13,
            fontWeight: FontWeight.w600,
          ),
          tabs: const [
            Tab(text: '🧪 Labs'),
            Tab(text: '💊 Pharmacies'),
            Tab(text: '🚑 Emergency & Care'),
            Tab(text: '🩸 Blood SOS'),
          ],
        ),
      ),
      body: TabBarView(
        controller: _tabController,
        children: [
          _buildLabsTab(transport, bottomPad),
          _buildPharmaciesTab(transport, bottomPad),
          _buildEmergencyAndCareTab(transport, bottomPad),
          _buildBloodSosTab(bottomPad),
        ],
      ),
    );
  }

  // ─── TAB 1: DIAGNOSTIC LABS & SCANS ───────────────────────────────────

  Widget _buildLabsTab(MedTransportMode transport, double bottomPad) {
    final filter = ref.watch(labTestSearchFilterProvider);
    final testsAsync = ref.watch(labTestSearchProvider);

    return Column(
      children: [
        Container(
          color: Colors.white,
          padding: const EdgeInsets.fromLTRB(16, 10, 16, 10),
          child: Column(
            children: [
              TextField(
                controller: _labSearchCtrl,
                onChanged: _onLabQueryChanged,
                textInputAction: TextInputAction.search,
                onSubmitted: (v) {
                  _labSearchDebounce?.cancel();
                  ref.read(labTestSearchFilterProvider.notifier).setQuery(v);
                },
                decoration: InputDecoration(
                  hintText: 'CBC, HbA1c, Thyroid, X-Ray, Dengue...',
                  hintStyle: GoogleFonts.plusJakartaSans(
                    fontSize: 13,
                    color: TeritoryColors.textMuted,
                  ),
                  prefixIcon:
                      Icon(Icons.search_rounded, color: _modeTheme.primary),
                  suffixIcon: _labSearchCtrl.text.isNotEmpty
                      ? IconButton(
                          icon: const Icon(Icons.close_rounded, size: 18),
                          onPressed: () {
                            _labSearchDebounce?.cancel();
                            _labSearchCtrl.clear();
                            ref
                                .read(labTestSearchFilterProvider.notifier)
                                .setQuery('');
                            setState(() {});
                          },
                        )
                      : null,
                  filled: true,
                  fillColor: TeritoryColors.background,
                  contentPadding: const EdgeInsets.symmetric(vertical: 10),
                  border: OutlineInputBorder(
                    borderRadius: BorderRadius.circular(14),
                    borderSide: const BorderSide(color: TeritoryColors.border),
                  ),
                  enabledBorder: OutlineInputBorder(
                    borderRadius: BorderRadius.circular(14),
                    borderSide: const BorderSide(color: TeritoryColors.border),
                  ),
                  focusedBorder: OutlineInputBorder(
                    borderRadius: BorderRadius.circular(14),
                    borderSide: BorderSide(color: _modeTheme.primary),
                  ),
                ),
              ),
              const SizedBox(height: 10),
              SizedBox(
                height: 36,
                child: ListView.separated(
                  scrollDirection: Axis.horizontal,
                  itemCount: _labCategories.length,
                  separatorBuilder: (_, _) => const SizedBox(width: 8),
                  itemBuilder: (ctx, i) {
                    final cat = _labCategories[i];
                    final selected = (cat == 'All' &&
                            (filter.category == null ||
                                filter.category!.isEmpty)) ||
                        filter.category?.toUpperCase() == cat;
                    return ChoiceChip(
                      label: Text(cat),
                      selected: selected,
                      showCheckmark: false,
                      selectedColor: _modeTheme.primary,
                      backgroundColor: TeritoryColors.surfaceContainer,
                      labelStyle: GoogleFonts.plusJakartaSans(
                        fontSize: 11.5,
                        fontWeight: FontWeight.w700,
                        color:
                            selected ? Colors.white : TeritoryColors.textPrimary,
                      ),
                      onSelected: (_) => ref
                          .read(labTestSearchFilterProvider.notifier)
                          .setCategory(cat == 'All' ? null : cat),
                    );
                  },
                ),
              ),
              const SizedBox(height: 8),
              InkWell(
                onTap: () => ref
                    .read(labTestSearchFilterProvider.notifier)
                    .setHomeCollectionOnly(!filter.homeCollectionOnly),
                borderRadius: BorderRadius.circular(12),
                child: Container(
                  padding:
                      const EdgeInsets.symmetric(horizontal: 12, vertical: 6),
                  decoration: BoxDecoration(
                    color: filter.homeCollectionOnly
                        ? _modeTheme.primaryLight
                        : TeritoryColors.surfaceContainer,
                    borderRadius: BorderRadius.circular(12),
                    border: Border.all(
                      color: filter.homeCollectionOnly
                          ? _modeTheme.primary.withValues(alpha: 0.4)
                          : TeritoryColors.border,
                    ),
                  ),
                  child: Row(
                    children: [
                      Icon(
                        Icons.home_work_rounded,
                        size: 16,
                        color: filter.homeCollectionOnly
                            ? _modeTheme.primaryDark
                            : TeritoryColors.textSecondary,
                      ),
                      const SizedBox(width: 8),
                      Expanded(
                        child: Text(
                          'Home Sample Pickup Only',
                          style: GoogleFonts.plusJakartaSans(
                            fontSize: 12.5,
                            fontWeight: FontWeight.w700,
                            color: filter.homeCollectionOnly
                                ? _modeTheme.primaryDark
                                : TeritoryColors.textPrimary,
                          ),
                        ),
                      ),
                      Switch.adaptive(
                        value: filter.homeCollectionOnly,
                        activeThumbColor: _modeTheme.primary,
                        onChanged: (v) => ref
                            .read(labTestSearchFilterProvider.notifier)
                            .setHomeCollectionOnly(v),
                      ),
                    ],
                  ),
                ),
              ),
            ],
          ),
        ),
        Expanded(
          child: testsAsync.when(
            loading: () => Center(
              child: CircularProgressIndicator(color: _modeTheme.primary),
            ),
            error: (err, _) => _ServiceErrorView(
              message: err is ApiException
                  ? err.message
                  : 'Failed to search diagnostic lab tests.',
              accent: _modeTheme.primary,
              onRetry: () => ref.read(labTestSearchProvider.notifier).refresh(),
            ),
            data: (tests) {
              if (tests.isEmpty) {
                return RefreshIndicator(
                  color: _modeTheme.primary,
                  onRefresh: () =>
                      ref.read(labTestSearchProvider.notifier).refresh(),
                  child: ListView(
                    physics: const AlwaysScrollableScrollPhysics(),
                    padding: EdgeInsets.fromLTRB(24, 48, 24, bottomPad + 110),
                    children: [
                      _ServiceEmptyView(
                        icon: Icons.biotech_rounded,
                        title: 'No matching lab tests found',
                        subtitle:
                            'Try another test keyword like CBC, Thyroid, HbA1c, or toggle off Home Sample Pickup.',
                        accent: _modeTheme.primary,
                        accentLight: _modeTheme.primaryLight,
                        actionLabel: 'Reset Lab Filters',
                        onAction: () {
                          _labSearchCtrl.clear();
                          ref
                              .read(labTestSearchFilterProvider.notifier)
                              .reset();
                        },
                      ),
                    ],
                  ),
                );
              }

              return RefreshIndicator(
                color: _modeTheme.primary,
                onRefresh: () =>
                    ref.read(labTestSearchProvider.notifier).refresh(),
                child: ListView.builder(
                  physics: const AlwaysScrollableScrollPhysics(),
                  padding: EdgeInsets.fromLTRB(16, 14, 16, bottomPad + 110),
                  itemCount: tests.length,
                  itemBuilder: (ctx, i) {
                    final test = tests[i];
                    return _LabTestCompareCard(
                      test: test,
                      modeTheme: _modeTheme,
                      transport: transport,
                      onOpenLab: test.facilityId.isNotEmpty
                          ? () => ClinicDetailSheet.show(
                                context,
                                facilityId: test.facilityId,
                                initialFacility: test.facility,
                                transport: transport,
                              )
                          : null,
                      onBookTest: () => RxForwardSheet.show(
                        context,
                        initialOrderType: MedServiceOrderType.labTest,
                        initialTitle: test.testName,
                        preselectedTest: test,
                        preselectedFacility: test.facility,
                      ),
                    );
                  },
                ),
              );
            },
          ),
        ),
      ],
    );
  }

  // ─── TAB 2: PHARMACIES & RX FORWARDER ─────────────────────────────────

  Widget _buildPharmaciesTab(MedTransportMode transport, double bottomPad) {
    final clinicsAsync = ref.watch(nearbyMedClinicsProvider);
    final filter = ref.watch(medMapFilterProvider);

    return clinicsAsync.when(
      loading: () => Center(
        child: CircularProgressIndicator(color: _modeTheme.primary),
      ),
      error: (err, _) => _ServiceErrorView(
        message: err is ApiException
            ? err.message
            : 'Could not load nearby pharmacies.',
        accent: _modeTheme.primary,
        onRetry: () => ref.read(nearbyMedClinicsProvider.notifier).refresh(),
      ),
      data: (clinics) {
        final pharmacies = clinics
            .where((c) => c.facilityType == MedFacilityType.pharmacy)
            .toList()
          ..sort(
            (a, b) => (a.etaFor(transport) ?? 9999)
                .compareTo(b.etaFor(transport) ?? 9999),
          );

        return RefreshIndicator(
          color: _modeTheme.primary,
          onRefresh: () =>
              ref.read(nearbyMedClinicsProvider.notifier).refresh(),
          child: ListView(
            physics: const AlwaysScrollableScrollPhysics(),
            padding: EdgeInsets.fromLTRB(16, 14, 16, bottomPad + 110),
            children: [
              // Prominent Rx Forwarder Banner
              Container(
                padding: const EdgeInsets.all(18),
                decoration: BoxDecoration(
                  gradient: LinearGradient(
                    begin: Alignment.topLeft,
                    end: Alignment.bottomRight,
                    colors: [_modeTheme.primaryDark, _modeTheme.primary],
                  ),
                  borderRadius: BorderRadius.circular(22),
                  boxShadow: [
                    BoxShadow(
                      color: _modeTheme.primary.withValues(alpha: 0.24),
                      blurRadius: 16,
                      offset: const Offset(0, 6),
                    ),
                  ],
                ),
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Row(
                      children: [
                        Container(
                          padding: const EdgeInsets.all(10),
                          decoration: BoxDecoration(
                            color: Colors.white.withValues(alpha: 0.2),
                            borderRadius: BorderRadius.circular(14),
                          ),
                          child: const Icon(
                            Icons.local_pharmacy_rounded,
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
                                'Forward Prescription to Nearby Pharmacies',
                                style: GoogleFonts.plusJakartaSans(
                                  fontSize: 15.5,
                                  fontWeight: FontWeight.w800,
                                  color: Colors.white,
                                ),
                              ),
                              const SizedBox(height: 3),
                              Text(
                                'Upload your Rx once — get stock confirmation, quote & ready ETA.',
                                style: GoogleFonts.plusJakartaSans(
                                  fontSize: 12,
                                  color: Colors.white.withValues(alpha: 0.9),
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
                        onPressed: () => RxForwardSheet.show(
                          context,
                          initialOrderType: MedServiceOrderType.pharmacyRx,
                        ),
                        style: FilledButton.styleFrom(
                          backgroundColor: Colors.white,
                          foregroundColor: _modeTheme.primaryDark,
                          padding: const EdgeInsets.symmetric(vertical: 12),
                          shape: RoundedRectangleBorder(
                            borderRadius: BorderRadius.circular(14),
                          ),
                        ),
                        icon: const Icon(Icons.upload_file_rounded, size: 18),
                        label: Text(
                          'Upload & Forward Prescription',
                          style: GoogleFonts.plusJakartaSans(
                            fontSize: 13,
                            fontWeight: FontWeight.w800,
                          ),
                        ),
                      ),
                    ),
                  ],
                ),
              ),

              const SizedBox(height: 18),
              Row(
                children: [
                  Expanded(
                    child: Text(
                      'NEARBY PHARMACIES & JAN AUSHADHI (${pharmacies.length})',
                      style: GoogleFonts.plusJakartaSans(
                        fontSize: 11.5,
                        fontWeight: FontWeight.w800,
                        letterSpacing: 0.7,
                        color: TeritoryColors.textSecondary,
                      ),
                    ),
                  ),
                  if (filter.hasActiveFilters)
                    TextButton(
                      onPressed: () =>
                          ref.read(medMapFilterProvider.notifier).resetFilters(),
                      child: Text(
                        'Clear Map Filter',
                        style: GoogleFonts.plusJakartaSans(
                          fontSize: 11.5,
                          fontWeight: FontWeight.w700,
                          color: _modeTheme.primary,
                        ),
                      ),
                    ),
                ],
              ),
              const SizedBox(height: 8),

              if (pharmacies.isEmpty)
                Padding(
                  padding: const EdgeInsets.symmetric(vertical: 28),
                  child: _ServiceEmptyView(
                    icon: Icons.local_pharmacy_rounded,
                    title: 'No pharmacies in current map view',
                    subtitle: filter.hasActiveFilters
                        ? 'Your Care Map filter may be hiding pharmacies. Reset filters to load nearby medical stores.'
                        : 'Try refreshing or widening your search area.',
                    accent: _modeTheme.primary,
                    accentLight: _modeTheme.primaryLight,
                    actionLabel: filter.hasActiveFilters
                        ? 'Show All Nearby Pharmacies'
                        : 'Refresh',
                    onAction: () {
                      if (filter.hasActiveFilters) {
                        ref.read(medMapFilterProvider.notifier).resetFilters();
                      } else {
                        ref.read(nearbyMedClinicsProvider.notifier).refresh();
                      }
                    },
                  ),
                )
              else
                for (final pharmacy in pharmacies)
                  _PharmacyCard(
                    facility: pharmacy,
                    modeTheme: _modeTheme,
                    transport: transport,
                    onTap: () => ClinicDetailSheet.show(
                      context,
                      facilityId: pharmacy.id,
                      initialFacility: pharmacy,
                      transport: transport,
                    ),
                    onUploadRx: () => RxForwardSheet.show(
                      context,
                      initialOrderType: MedServiceOrderType.pharmacyRx,
                      preselectedFacility: pharmacy,
                    ),
                    onCall: () => _launchPhone(
                      pharmacy.phone ?? pharmacy.whatsappPhone,
                    ),
                    onNavigate: () => _launchNavigate(pharmacy),
                  ),
            ],
          ),
        );
      },
    );
  }

  // ─── TAB 3: 24x7 EMERGENCY, AMBULANCE, RENTALS & HOME CARE ────────────

  Widget _buildEmergencyAndCareTab(
    MedTransportMode transport,
    double bottomPad,
  ) {
    final clinicsAsync = ref.watch(nearbyMedClinicsProvider);
    final clinics = clinicsAsync.valueOrNull ?? const <MedFacilityModel>[];
    final emergencyClinics = clinics
        .where(
          (c) =>
              c.emergencySupported ||
              c.is24x7 ||
              c.facilityType == MedFacilityType.emergencyCenter,
        )
        .toList()
      ..sort((a, b) {
        final etaCmp = (a.etaFor(transport) ?? 9999)
            .compareTo(b.etaFor(transport) ?? 9999);
        if (etaCmp != 0) return etaCmp;
        return (a.distanceKm ?? 9999).compareTo(b.distanceKm ?? 9999);
      });

    MedFacilityModel? firstByType(MedFacilityType type) {
      for (final c in clinics) {
        if (c.facilityType == type) return c;
      }
      return null;
    }

    final nearestEquipment = firstByType(MedFacilityType.medicalEquipment);
    final nearestHomeCare = firstByType(MedFacilityType.homeCareAgency);

    return RefreshIndicator(
      color: _modeTheme.primary,
      onRefresh: () => ref.read(nearbyMedClinicsProvider.notifier).refresh(),
      child: ListView(
        physics: const AlwaysScrollableScrollPhysics(),
        padding: EdgeInsets.fromLTRB(16, 14, 16, bottomPad + 110),
        children: [
          // Red Emergency Banner
          Container(
            padding: const EdgeInsets.all(18),
            decoration: BoxDecoration(
              gradient: const LinearGradient(
                begin: Alignment.topLeft,
                end: Alignment.bottomRight,
                colors: [Color(0xFFB91C1C), Color(0xFFEF4444)],
              ),
              borderRadius: BorderRadius.circular(22),
              boxShadow: [
                BoxShadow(
                  color: const Color(0xFFDC2626).withValues(alpha: 0.28),
                  blurRadius: 18,
                  offset: const Offset(0, 6),
                ),
              ],
            ),
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Row(
                  children: [
                    Container(
                      padding: const EdgeInsets.all(9),
                      decoration: BoxDecoration(
                        color: Colors.white.withValues(alpha: 0.2),
                        borderRadius: BorderRadius.circular(12),
                      ),
                      child: const Icon(
                        Icons.emergency_rounded,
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
                            '24x7 Emergency & Ambulance',
                            style: GoogleFonts.plusJakartaSans(
                              fontSize: 16.5,
                              fontWeight: FontWeight.w900,
                              color: Colors.white,
                            ),
                          ),
                          const SizedBox(height: 2),
                          Text(
                            'Instant one-tap emergency helpline & nearest casualty centers',
                            style: GoogleFonts.plusJakartaSans(
                              fontSize: 12,
                              color: Colors.white.withValues(alpha: 0.9),
                            ),
                          ),
                        ],
                      ),
                    ),
                  ],
                ),
                const SizedBox(height: 14),
                Row(
                  children: [
                    Expanded(
                      child: FilledButton.icon(
                        onPressed: () => _launchPhone('108'),
                        style: FilledButton.styleFrom(
                          backgroundColor: Colors.white,
                          foregroundColor: const Color(0xFFB91C1C),
                          padding: const EdgeInsets.symmetric(
                            horizontal: 8,
                            vertical: 12,
                          ),
                          shape: RoundedRectangleBorder(
                            borderRadius: BorderRadius.circular(13),
                          ),
                        ),
                        icon: const Icon(Icons.local_shipping_rounded, size: 16),
                        label: FittedBox(
                          fit: BoxFit.scaleDown,
                          child: Text(
                            'Call 108 (Ambulance)',
                            maxLines: 1,
                            style: GoogleFonts.plusJakartaSans(
                              fontSize: 12,
                              fontWeight: FontWeight.w800,
                            ),
                          ),
                        ),
                      ),
                    ),
                    const SizedBox(width: 10),
                    Expanded(
                      child: FilledButton.icon(
                        onPressed: () => _launchPhone('112'),
                        style: FilledButton.styleFrom(
                          backgroundColor: const Color(0xFF7F1D1D),
                          foregroundColor: Colors.white,
                          padding: const EdgeInsets.symmetric(
                            horizontal: 8,
                            vertical: 12,
                          ),
                          shape: RoundedRectangleBorder(
                            borderRadius: BorderRadius.circular(13),
                          ),
                        ),
                        icon: const Icon(Icons.call_rounded, size: 16),
                        label: FittedBox(
                          fit: BoxFit.scaleDown,
                          child: Text(
                            'Call 112 (Emergency)',
                            maxLines: 1,
                            style: GoogleFonts.plusJakartaSans(
                              fontSize: 12,
                              fontWeight: FontWeight.w800,
                            ),
                          ),
                        ),
                      ),
                    ),
                  ],
                ),
              ],
            ),
          ),

          const SizedBox(height: 18),
          Text(
            'EQUIPMENT RENTALS & HOME NURSING',
            style: GoogleFonts.plusJakartaSans(
              fontSize: 11.5,
              fontWeight: FontWeight.w800,
              letterSpacing: 0.7,
              color: TeritoryColors.textSecondary,
            ),
          ),
          const SizedBox(height: 10),
          Row(
            children: [
              Expanded(
                child: _QuickServiceTile(
                  icon: Icons.wheelchair_pickup_rounded,
                  title: 'Equipment Rental',
                  subtitle: 'Wheelchair, Oxygen, Bed, CPAP',
                  accent: _modeTheme.primaryDark,
                  accentLight: _modeTheme.primaryLight,
                  ctaLabel: 'Request Rental',
                  onTap: () => RxForwardSheet.show(
                    context,
                    initialOrderType: MedServiceOrderType.equipmentRental,
                    initialTitle: 'Medical Equipment Rental',
                    preselectedFacility: nearestEquipment,
                  ),
                ),
              ),
              const SizedBox(width: 12),
              Expanded(
                child: _QuickServiceTile(
                  icon: Icons.elderly_rounded,
                  title: 'Home Nursing',
                  subtitle: 'Nurse visit, IV, Wound dressing',
                  accent: const Color(0xFF059669),
                  accentLight: const Color(0xFFECFDF5),
                  ctaLabel: 'Book Home Care',
                  onTap: () => RxForwardSheet.show(
                    context,
                    initialOrderType: MedServiceOrderType.homeCare,
                    initialTitle: 'Home Nursing / Care Request',
                    preselectedFacility: nearestHomeCare,
                  ),
                ),
              ),
            ],
          ),

          const SizedBox(height: 20),
          Text(
            'NEARBY 24x7 CASUALTY & EMERGENCY (${emergencyClinics.length})',
            style: GoogleFonts.plusJakartaSans(
              fontSize: 11.5,
              fontWeight: FontWeight.w800,
              letterSpacing: 0.7,
              color: TeritoryColors.textSecondary,
            ),
          ),
          const SizedBox(height: 10),

          if (clinicsAsync.isLoading && clinics.isEmpty)
            Padding(
              padding: const EdgeInsets.all(24),
              child: Center(
                child: CircularProgressIndicator(color: _modeTheme.primary),
              ),
            )
          else if (emergencyClinics.isEmpty)
            Container(
              padding: const EdgeInsets.all(20),
              decoration: BoxDecoration(
                color: Colors.white,
                borderRadius: BorderRadius.circular(18),
                border: Border.all(color: TeritoryColors.border),
              ),
              child: Column(
                children: [
                  const Icon(
                    Icons.local_hospital_rounded,
                    size: 34,
                    color: Color(0xFFEF4444),
                  ),
                  const SizedBox(height: 8),
                  Text(
                    'No 24x7 casualty clinics matched current filters',
                    textAlign: TextAlign.center,
                    style: GoogleFonts.plusJakartaSans(
                      fontSize: 13.5,
                      fontWeight: FontWeight.w700,
                    ),
                  ),
                  const SizedBox(height: 8),
                  TextButton(
                    onPressed: () {
                      ref.read(medMapFilterProvider.notifier).resetFilters();
                      ref.read(nearbyMedClinicsProvider.notifier).refresh();
                    },
                    child: const Text('Reset Filters & Refresh'),
                  ),
                ],
              ),
            )
          else
            for (final clinic in emergencyClinics)
              _EmergencyClinicCard(
                facility: clinic,
                modeTheme: _modeTheme,
                transport: transport,
                onTap: () => ClinicDetailSheet.show(
                  context,
                  facilityId: clinic.id,
                  initialFacility: clinic,
                  transport: transport,
                ),
                onCall: () =>
                    _launchPhone(clinic.phone ?? clinic.whatsappPhone),
                onNavigate: () => _launchNavigate(clinic),
              ),
        ],
      ),
    );
  }

  // ─── TAB 4: TERITORY BLOOD SOS NETWORK ─────────────────────────────────

  Widget _buildBloodSosTab(double bottomPad) {
    final sosAsync = ref.watch(nearbyBloodSosProvider);

    return Column(
      children: [
        Container(
          color: Colors.white,
          padding: const EdgeInsets.fromLTRB(16, 12, 16, 12),
          child: Column(
            children: [
              Container(
                padding: const EdgeInsets.all(14),
                decoration: BoxDecoration(
                  gradient: const LinearGradient(
                    colors: [Color(0xFF991B1B), Color(0xFFDC2626)],
                  ),
                  borderRadius: BorderRadius.circular(18),
                ),
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Row(
                      children: [
                        Container(
                          padding: const EdgeInsets.all(9),
                          decoration: BoxDecoration(
                            color: Colors.white.withValues(alpha: 0.2),
                            shape: BoxShape.circle,
                          ),
                          child: const Icon(
                            Icons.bloodtype_rounded,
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
                                'Teritory Blood SOS Network',
                                style: GoogleFonts.plusJakartaSans(
                                  fontSize: 15,
                                  fontWeight: FontWeight.w800,
                                  color: Colors.white,
                                ),
                              ),
                              Text(
                                'Alert verified nearby donors within seconds',
                                style: GoogleFonts.plusJakartaSans(
                                  fontSize: 11.5,
                                  color: Colors.white.withValues(alpha: 0.9),
                                ),
                              ),
                            ],
                          ),
                        ),
                      ],
                    ),
                    const SizedBox(height: 12),
                    SizedBox(
                      width: double.infinity,
                      child: FilledButton.icon(
                        onPressed: _openBroadcastBloodSosModal,
                        style: FilledButton.styleFrom(
                          backgroundColor: Colors.white,
                          foregroundColor: const Color(0xFF991B1B),
                          padding: const EdgeInsets.symmetric(vertical: 11),
                          shape: RoundedRectangleBorder(
                            borderRadius: BorderRadius.circular(12),
                          ),
                        ),
                        icon: const Icon(Icons.add_rounded, size: 18),
                        label: Text(
                          'Broadcast Blood SOS',
                          style: GoogleFonts.plusJakartaSans(
                            fontSize: 12.5,
                            fontWeight: FontWeight.w800,
                          ),
                        ),
                      ),
                    ),
                  ],
                ),
              ),
              const SizedBox(height: 10),
              SizedBox(
                height: 34,
                child: ListView(
                  scrollDirection: Axis.horizontal,
                  children: [
                    Padding(
                      padding: const EdgeInsets.only(right: 8),
                      child: ChoiceChip(
                        label: const Text('All Groups'),
                        selected: _selectedSosGroup == null,
                        showCheckmark: false,
                        selectedColor: const Color(0xFFDC2626),
                        labelStyle: GoogleFonts.plusJakartaSans(
                          fontSize: 11.5,
                          fontWeight: FontWeight.w700,
                          color: _selectedSosGroup == null
                              ? Colors.white
                              : TeritoryColors.textPrimary,
                        ),
                        onSelected: (_) =>
                            setState(() => _selectedSosGroup = null),
                      ),
                    ),
                    for (final group in BloodGroup.values)
                      Padding(
                        padding: const EdgeInsets.only(right: 8),
                        child: ChoiceChip(
                          label: Text(group.label),
                          selected: _selectedSosGroup == group,
                          showCheckmark: false,
                          selectedColor: const Color(0xFFDC2626),
                          labelStyle: GoogleFonts.plusJakartaSans(
                            fontSize: 11.5,
                            fontWeight: FontWeight.w700,
                            color: _selectedSosGroup == group
                                ? Colors.white
                                : TeritoryColors.textPrimary,
                          ),
                          onSelected: (_) =>
                              setState(() => _selectedSosGroup = group),
                        ),
                      ),
                  ],
                ),
              ),
            ],
          ),
        ),
        Expanded(
          child: sosAsync.when(
            loading: () => const Center(
              child: CircularProgressIndicator(color: Color(0xFFDC2626)),
            ),
            error: (err, _) => _ServiceErrorView(
              message: err is ApiException
                  ? err.message
                  : 'Could not load nearby Blood SOS requests.',
              accent: const Color(0xFFDC2626),
              onRetry: () => ref.read(nearbyBloodSosProvider.notifier).refresh(),
            ),
            data: (requests) {
              final filtered = _selectedSosGroup == null
                  ? requests
                  : requests
                      .where((r) => r.bloodGroup == _selectedSosGroup)
                      .toList();

              if (filtered.isEmpty) {
                return RefreshIndicator(
                  color: const Color(0xFFDC2626),
                  onRefresh: () =>
                      ref.read(nearbyBloodSosProvider.notifier).refresh(),
                  child: ListView(
                    physics: const AlwaysScrollableScrollPhysics(),
                    padding: EdgeInsets.fromLTRB(24, 48, 24, bottomPad + 110),
                    children: [
                      _ServiceEmptyView(
                        icon: Icons.bloodtype_rounded,
                        title: _selectedSosGroup == null
                            ? 'No active Blood SOS nearby'
                            : 'No active ${_selectedSosGroup!.label} requests nearby',
                        subtitle:
                            'If someone needs urgent blood, tap "+ Broadcast Blood SOS" above to alert nearby donors.',
                        accent: const Color(0xFFDC2626),
                        accentLight: const Color(0xFFFEF2F2),
                        actionLabel: '+ Broadcast Blood SOS',
                        onAction: _openBroadcastBloodSosModal,
                      ),
                    ],
                  ),
                );
              }

              return RefreshIndicator(
                color: const Color(0xFFDC2626),
                onRefresh: () =>
                    ref.read(nearbyBloodSosProvider.notifier).refresh(),
                child: ListView.builder(
                  physics: const AlwaysScrollableScrollPhysics(),
                  padding: EdgeInsets.fromLTRB(16, 14, 16, bottomPad + 110),
                  itemCount: filtered.length,
                  itemBuilder: (ctx, i) {
                    final sos = filtered[i];
                    return _BloodSosCard(
                      sos: sos,
                      onCallRequester: () => _launchPhone(sos.contactPhone),
                    );
                  },
                ),
              );
            },
          ),
        ),
      ],
    );
  }
}

// ─── Lab Test Compare Card ───────────────────────────────────────────────

class _LabTestCompareCard extends StatelessWidget {
  final DiagnosticTestModel test;
  final ModeThemeData modeTheme;
  final MedTransportMode transport;
  final VoidCallback? onOpenLab;
  final VoidCallback onBookTest;

  const _LabTestCompareCard({
    required this.test,
    required this.modeTheme,
    required this.transport,
    required this.onOpenLab,
    required this.onBookTest,
  });

  @override
  Widget build(BuildContext context) {
    final etaMin = test.etaMinutes?.minutesFor(transport) ??
        test.facility?.etaFor(transport);
    final distKm = test.distanceKm ?? test.facility?.distanceKm;
    final labName = test.facilityName?.trim().isNotEmpty == true
        ? test.facilityName!.trim()
        : (test.facility?.name ?? 'Diagnostic Lab');
    final locality = test.facilityLocality?.trim().isNotEmpty == true
        ? test.facilityLocality!.trim()
        : (test.facility?.locality ?? '');

    return Container(
      margin: const EdgeInsets.only(bottom: 12),
      padding: const EdgeInsets.all(15),
      decoration: BoxDecoration(
        color: Colors.white,
        borderRadius: BorderRadius.circular(18),
        border: Border.all(color: TeritoryColors.border),
        boxShadow: [
          BoxShadow(
            color: Colors.black.withValues(alpha: 0.03),
            blurRadius: 10,
            offset: const Offset(0, 3),
          ),
        ],
      ),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Row(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Expanded(
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Row(
                      children: [
                        Container(
                          padding: const EdgeInsets.symmetric(
                            horizontal: 8,
                            vertical: 3,
                          ),
                          decoration: BoxDecoration(
                            color: modeTheme.primaryLight,
                            borderRadius: BorderRadius.circular(8),
                          ),
                          child: Text(
                            test.category,
                            style: GoogleFonts.plusJakartaSans(
                              fontSize: 10,
                              fontWeight: FontWeight.w800,
                              color: modeTheme.primaryDark,
                            ),
                          ),
                        ),
                        if (test.fastingRequired) ...[
                          const SizedBox(width: 6),
                          Container(
                            padding: const EdgeInsets.symmetric(
                              horizontal: 8,
                              vertical: 3,
                            ),
                            decoration: BoxDecoration(
                              color: const Color(0xFFFEF3C7),
                              borderRadius: BorderRadius.circular(8),
                            ),
                            child: Text(
                              'Fasting',
                              style: GoogleFonts.plusJakartaSans(
                                fontSize: 10,
                                fontWeight: FontWeight.w800,
                                color: const Color(0xFFB45309),
                              ),
                            ),
                          ),
                        ],
                      ],
                    ),
                    const SizedBox(height: 6),
                    Text(
                      test.testName,
                      style: GoogleFonts.plusJakartaSans(
                        fontSize: 15.5,
                        fontWeight: FontWeight.w800,
                        color: TeritoryColors.textPrimary,
                      ),
                    ),
                  ],
                ),
              ),
              const SizedBox(width: 10),
              Column(
                crossAxisAlignment: CrossAxisAlignment.end,
                children: [
                  Text(
                    test.priceLabel,
                    style: GoogleFonts.plusJakartaSans(
                      fontSize: 18,
                      fontWeight: FontWeight.w900,
                      color: modeTheme.primaryDark,
                    ),
                  ),
                  Text(
                    '${test.reportTurnaroundHours}h report',
                    style: GoogleFonts.plusJakartaSans(
                      fontSize: 11,
                      fontWeight: FontWeight.w700,
                      color: TeritoryColors.textSecondary,
                    ),
                  ),
                ],
              ),
            ],
          ),
          const SizedBox(height: 10),
          InkWell(
            onTap: onOpenLab,
            borderRadius: BorderRadius.circular(10),
            child: Row(
              children: [
                Icon(
                  Icons.biotech_rounded,
                  size: 16,
                  color: modeTheme.primary,
                ),
                const SizedBox(width: 6),
                Expanded(
                  child: Text(
                    '$labName${locality.isNotEmpty ? ' · $locality' : ''}',
                    maxLines: 1,
                    overflow: TextOverflow.ellipsis,
                    style: GoogleFonts.plusJakartaSans(
                      fontSize: 12.5,
                      fontWeight: FontWeight.w700,
                      color: TeritoryColors.textPrimary,
                    ),
                  ),
                ),
              ],
            ),
          ),
          const SizedBox(height: 8),
          Wrap(
            spacing: 8,
            runSpacing: 6,
            children: [
              if (distKm != null || etaMin != null)
                _CompactTag(
                  icon: transport.icon,
                  label: [
                    if (distKm != null) _formatDistance(distKm),
                    if (etaMin != null) '~$etaMin min',
                  ].join(' · '),
                  bgColor: TeritoryColors.surfaceContainer,
                  fgColor: TeritoryColors.textSecondary,
                ),
              _CompactTag(
                icon: test.homeCollectionAvailable
                    ? Icons.home_rounded
                    : Icons.storefront_rounded,
                label: test.homeCollectionAvailable
                    ? (test.homeCollectionFee <= 0
                        ? 'Home Sample: Free'
                        : 'Home Sample: ₹${test.homeCollectionFee.round()}')
                    : 'Walk-in Lab Only',
                bgColor: test.homeCollectionAvailable
                    ? const Color(0xFFECFDF5)
                    : TeritoryColors.surfaceContainer,
                fgColor: test.homeCollectionAvailable
                    ? const Color(0xFF047857)
                    : TeritoryColors.textSecondary,
              ),
            ],
          ),
          const SizedBox(height: 12),
          SizedBox(
            width: double.infinity,
            child: FilledButton.icon(
              onPressed: onBookTest,
              style: FilledButton.styleFrom(
                backgroundColor: modeTheme.primary,
                padding: const EdgeInsets.symmetric(vertical: 11),
                shape: RoundedRectangleBorder(
                  borderRadius: BorderRadius.circular(12),
                ),
              ),
              icon: const Icon(Icons.calendar_today_rounded, size: 15),
              label: Text(
                'Book Test / Home Pickup',
                style: GoogleFonts.plusJakartaSans(
                  fontSize: 12.5,
                  fontWeight: FontWeight.w800,
                ),
              ),
            ),
          ),
        ],
      ),
    );
  }
}

// ─── Pharmacy Card ───────────────────────────────────────────────────────

class _PharmacyCard extends StatelessWidget {
  final MedFacilityModel facility;
  final ModeThemeData modeTheme;
  final MedTransportMode transport;
  final VoidCallback onTap;
  final VoidCallback onUploadRx;
  final VoidCallback onCall;
  final VoidCallback onNavigate;

  const _PharmacyCard({
    required this.facility,
    required this.modeTheme,
    required this.transport,
    required this.onTap,
    required this.onUploadRx,
    required this.onCall,
    required this.onNavigate,
  });

  @override
  Widget build(BuildContext context) {
    final eta = facility.etaFor(transport);
    final isJanAushadhi =
        facility.name.toLowerCase().contains('aushadhi');

    return InkWell(
      onTap: onTap,
      borderRadius: BorderRadius.circular(18),
      child: Container(
        margin: const EdgeInsets.only(bottom: 12),
        padding: const EdgeInsets.all(15),
        decoration: BoxDecoration(
          color: Colors.white,
          borderRadius: BorderRadius.circular(18),
          border: Border.all(color: TeritoryColors.border),
          boxShadow: [
            BoxShadow(
              color: Colors.black.withValues(alpha: 0.03),
              blurRadius: 10,
              offset: const Offset(0, 3),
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
                  width: 42,
                  height: 42,
                  decoration: BoxDecoration(
                    color: modeTheme.primaryLight,
                    borderRadius: BorderRadius.circular(13),
                  ),
                  child: Icon(
                    Icons.local_pharmacy_rounded,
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
                        facility.name,
                        style: GoogleFonts.plusJakartaSans(
                          fontSize: 15,
                          fontWeight: FontWeight.w800,
                          color: TeritoryColors.textPrimary,
                        ),
                      ),
                      const SizedBox(height: 2),
                      Text(
                        facility.locality.isNotEmpty
                            ? facility.locality
                            : facility.address,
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
                Container(
                  padding:
                      const EdgeInsets.symmetric(horizontal: 8, vertical: 4),
                  decoration: BoxDecoration(
                    color: facility.isOpenNow
                        ? const Color(0xFFECFDF5)
                        : const Color(0xFFFEF2F2),
                    borderRadius: BorderRadius.circular(9),
                  ),
                  child: Text(
                    facility.isOpenNow ? 'Open' : 'Closed',
                    style: GoogleFonts.plusJakartaSans(
                      fontSize: 10.5,
                      fontWeight: FontWeight.w800,
                      color: facility.isOpenNow
                          ? const Color(0xFF047857)
                          : TeritoryColors.expiredRed,
                    ),
                  ),
                ),
              ],
            ),
            const SizedBox(height: 10),
            Wrap(
              spacing: 8,
              runSpacing: 6,
              children: [
                if (facility.is24x7)
                  const _CompactTag(
                    icon: Icons.all_inclusive_rounded,
                    label: '24x7 Open',
                    bgColor: Color(0xFFECFDF5),
                    fgColor: Color(0xFF047857),
                  ),
                if (isJanAushadhi)
                  const _CompactTag(
                    icon: Icons.verified_rounded,
                    label: 'Jan Aushadhi',
                    bgColor: Color(0xFFEFF6FF),
                    fgColor: TeritoryColors.sapphireBlue,
                  ),
                if (eta != null || facility.distanceLabel.isNotEmpty)
                  _CompactTag(
                    icon: transport.icon,
                    label: [
                      if (eta != null) '~$eta min',
                      if (facility.distanceLabel.isNotEmpty)
                        facility.distanceLabel,
                    ].join(' · '),
                    bgColor: modeTheme.primaryLight,
                    fgColor: modeTheme.primaryDark,
                  ),
                if (facility.todayHoursLabel.isNotEmpty)
                  _CompactTag(
                    icon: Icons.schedule_rounded,
                    label: facility.todayHoursLabel,
                    bgColor: TeritoryColors.surfaceContainer,
                    fgColor: TeritoryColors.textSecondary,
                  ),
              ],
            ),
            const SizedBox(height: 12),
            Row(
              children: [
                Expanded(
                  child: FilledButton.icon(
                    onPressed: onUploadRx,
                    style: FilledButton.styleFrom(
                      backgroundColor: modeTheme.primary,
                      padding: const EdgeInsets.symmetric(vertical: 10),
                      shape: RoundedRectangleBorder(
                        borderRadius: BorderRadius.circular(11),
                      ),
                    ),
                    icon: const Icon(Icons.upload_file_rounded, size: 16),
                    label: Text(
                      'Upload Rx',
                      style: GoogleFonts.plusJakartaSans(
                        fontSize: 12,
                        fontWeight: FontWeight.w800,
                      ),
                    ),
                  ),
                ),
                const SizedBox(width: 8),
                OutlinedButton.icon(
                  onPressed: onCall,
                  style: OutlinedButton.styleFrom(
                    foregroundColor: modeTheme.primaryDark,
                    side: BorderSide(
                      color: modeTheme.primary.withValues(alpha: 0.4),
                    ),
                    padding: const EdgeInsets.symmetric(
                      horizontal: 12,
                      vertical: 10,
                    ),
                    shape: RoundedRectangleBorder(
                      borderRadius: BorderRadius.circular(11),
                    ),
                  ),
                  icon: const Icon(Icons.call_rounded, size: 16),
                  label: const Text('Call'),
                ),
                const SizedBox(width: 8),
                IconButton.filledTonal(
                  onPressed: onNavigate,
                  tooltip: 'Navigate',
                  style: IconButton.styleFrom(
                    backgroundColor: const Color(0xFFEFF6FF),
                    foregroundColor: TeritoryColors.sapphireBlue,
                  ),
                  icon: const Icon(Icons.directions_rounded, size: 19),
                ),
              ],
            ),
          ],
        ),
      ),
    );
  }
}

// ─── Emergency Clinic & Quick Care Widgets ───────────────────────────────

class _EmergencyClinicCard extends StatelessWidget {
  final MedFacilityModel facility;
  final ModeThemeData modeTheme;
  final MedTransportMode transport;
  final VoidCallback onTap;
  final VoidCallback onCall;
  final VoidCallback onNavigate;

  const _EmergencyClinicCard({
    required this.facility,
    required this.modeTheme,
    required this.transport,
    required this.onTap,
    required this.onCall,
    required this.onNavigate,
  });

  @override
  Widget build(BuildContext context) {
    final eta = facility.etaFor(transport);

    return InkWell(
      onTap: onTap,
      borderRadius: BorderRadius.circular(18),
      child: Container(
        margin: const EdgeInsets.only(bottom: 12),
        padding: const EdgeInsets.all(15),
        decoration: BoxDecoration(
          color: Colors.white,
          borderRadius: BorderRadius.circular(18),
          border: Border.all(
            color: const Color(0xFFEF4444).withValues(alpha: 0.25),
          ),
          boxShadow: [
            BoxShadow(
              color: Colors.black.withValues(alpha: 0.03),
              blurRadius: 10,
              offset: const Offset(0, 3),
            ),
          ],
        ),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Row(
              children: [
                Container(
                  width: 40,
                  height: 40,
                  decoration: BoxDecoration(
                    color: const Color(0xFFFEF2F2),
                    borderRadius: BorderRadius.circular(12),
                  ),
                  child: const Icon(
                    Icons.local_hospital_rounded,
                    color: Color(0xFFDC2626),
                    size: 22,
                  ),
                ),
                const SizedBox(width: 11),
                Expanded(
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      Text(
                        facility.name,
                        style: GoogleFonts.plusJakartaSans(
                          fontSize: 15,
                          fontWeight: FontWeight.w800,
                          color: TeritoryColors.textPrimary,
                        ),
                      ),
                      Text(
                        facility.locality.isNotEmpty
                            ? facility.locality
                            : facility.address,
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
                if (eta != null)
                  Container(
                    padding: const EdgeInsets.symmetric(
                      horizontal: 9,
                      vertical: 5,
                    ),
                    decoration: BoxDecoration(
                      color: const Color(0xFFFEF2F2),
                      borderRadius: BorderRadius.circular(10),
                    ),
                    child: Text(
                      '~$eta min',
                      style: GoogleFonts.plusJakartaSans(
                        fontSize: 12,
                        fontWeight: FontWeight.w900,
                        color: const Color(0xFFB91C1C),
                      ),
                    ),
                  ),
              ],
            ),
            const SizedBox(height: 10),
            Wrap(
              spacing: 8,
              runSpacing: 6,
              children: [
                if (facility.is24x7)
                  const _CompactTag(
                    icon: Icons.all_inclusive_rounded,
                    label: '24x7 Casualty',
                    bgColor: Color(0xFFFEF2F2),
                    fgColor: Color(0xFFB91C1C),
                  ),
                if (facility.emergencySupported)
                  const _CompactTag(
                    icon: Icons.emergency_rounded,
                    label: 'Emergency Care',
                    bgColor: Color(0xFFFEF3C7),
                    fgColor: Color(0xFFB45309),
                  ),
                if (facility.distanceLabel.isNotEmpty)
                  _CompactTag(
                    icon: Icons.near_me_rounded,
                    label: facility.distanceLabel,
                    bgColor: TeritoryColors.surfaceContainer,
                    fgColor: TeritoryColors.textSecondary,
                  ),
              ],
            ),
            const SizedBox(height: 12),
            Row(
              children: [
                Expanded(
                  child: OutlinedButton.icon(
                    onPressed: onCall,
                    style: OutlinedButton.styleFrom(
                      foregroundColor: const Color(0xFFB91C1C),
                      side: const BorderSide(color: Color(0xFFFCA5A5)),
                      padding: const EdgeInsets.symmetric(vertical: 10),
                      shape: RoundedRectangleBorder(
                        borderRadius: BorderRadius.circular(11),
                      ),
                    ),
                    icon: const Icon(Icons.call_rounded, size: 16),
                    label: const Text('Call'),
                  ),
                ),
                const SizedBox(width: 8),
                Expanded(
                  child: FilledButton.icon(
                    onPressed: onNavigate,
                    style: FilledButton.styleFrom(
                      backgroundColor: const Color(0xFFDC2626),
                      padding: const EdgeInsets.symmetric(vertical: 10),
                      shape: RoundedRectangleBorder(
                        borderRadius: BorderRadius.circular(11),
                      ),
                    ),
                    icon: const Icon(Icons.directions_rounded, size: 16),
                    label: const Text('Navigate'),
                  ),
                ),
              ],
            ),
          ],
        ),
      ),
    );
  }
}

class _QuickServiceTile extends StatelessWidget {
  final IconData icon;
  final String title;
  final String subtitle;
  final Color accent;
  final Color accentLight;
  final String ctaLabel;
  final VoidCallback onTap;

  const _QuickServiceTile({
    required this.icon,
    required this.title,
    required this.subtitle,
    required this.accent,
    required this.accentLight,
    required this.ctaLabel,
    required this.onTap,
  });

  @override
  Widget build(BuildContext context) {
    return InkWell(
      onTap: onTap,
      borderRadius: BorderRadius.circular(18),
      child: Container(
        padding: const EdgeInsets.all(14),
        decoration: BoxDecoration(
          color: Colors.white,
          borderRadius: BorderRadius.circular(18),
          border: Border.all(color: accent.withValues(alpha: 0.25)),
          boxShadow: [
            BoxShadow(
              color: Colors.black.withValues(alpha: 0.03),
              blurRadius: 10,
              offset: const Offset(0, 3),
            ),
          ],
        ),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Container(
              padding: const EdgeInsets.all(9),
              decoration: BoxDecoration(
                color: accentLight,
                borderRadius: BorderRadius.circular(12),
              ),
              child: Icon(icon, size: 22, color: accent),
            ),
            const SizedBox(height: 10),
            Text(
              title,
              style: GoogleFonts.plusJakartaSans(
                fontSize: 14,
                fontWeight: FontWeight.w800,
                color: TeritoryColors.textPrimary,
              ),
            ),
            const SizedBox(height: 3),
            Text(
              subtitle,
              maxLines: 2,
              overflow: TextOverflow.ellipsis,
              style: GoogleFonts.plusJakartaSans(
                fontSize: 11.5,
                color: TeritoryColors.textSecondary,
              ),
            ),
            const SizedBox(height: 10),
            Container(
              width: double.infinity,
              padding: const EdgeInsets.symmetric(vertical: 7),
              decoration: BoxDecoration(
                color: accentLight,
                borderRadius: BorderRadius.circular(10),
              ),
              alignment: Alignment.center,
              child: Text(
                ctaLabel,
                style: GoogleFonts.plusJakartaSans(
                  fontSize: 11.5,
                  fontWeight: FontWeight.w800,
                  color: accent,
                ),
              ),
            ),
          ],
        ),
      ),
    );
  }
}

// ─── Blood SOS Card & Broadcast Modal ────────────────────────────────────

class _BloodSosCard extends StatelessWidget {
  final BloodSosModel sos;
  final VoidCallback onCallRequester;

  const _BloodSosCard({
    required this.sos,
    required this.onCallRequester,
  });

  @override
  Widget build(BuildContext context) {
    final isCritical = sos.urgency.toUpperCase() == 'CRITICAL';

    return Container(
      margin: const EdgeInsets.only(bottom: 12),
      padding: const EdgeInsets.all(15),
      decoration: BoxDecoration(
        color: Colors.white,
        borderRadius: BorderRadius.circular(18),
        border: Border.all(
          color: isCritical
              ? const Color(0xFFDC2626).withValues(alpha: 0.45)
              : TeritoryColors.border,
          width: isCritical ? 1.4 : 1,
        ),
        boxShadow: [
          BoxShadow(
            color: Colors.black.withValues(alpha: 0.03),
            blurRadius: 10,
            offset: const Offset(0, 3),
          ),
        ],
      ),
      child: Row(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Container(
            width: 54,
            height: 54,
            decoration: BoxDecoration(
              gradient: const LinearGradient(
                begin: Alignment.topLeft,
                end: Alignment.bottomRight,
                colors: [Color(0xFF991B1B), Color(0xFFEF4444)],
              ),
              borderRadius: BorderRadius.circular(16),
            ),
            alignment: Alignment.center,
            child: Text(
              sos.bloodGroup.label,
              style: GoogleFonts.plusJakartaSans(
                fontSize: 18,
                fontWeight: FontWeight.w900,
                color: Colors.white,
              ),
            ),
          ),
          const SizedBox(width: 13),
          Expanded(
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Row(
                  children: [
                    Container(
                      padding: const EdgeInsets.symmetric(
                        horizontal: 8,
                        vertical: 3,
                      ),
                      decoration: BoxDecoration(
                        color: isCritical
                            ? const Color(0xFFFEF2F2)
                            : const Color(0xFFFEF3C7),
                        borderRadius: BorderRadius.circular(8),
                      ),
                      child: Text(
                        sos.urgency.toUpperCase(),
                        style: GoogleFonts.plusJakartaSans(
                          fontSize: 10,
                          fontWeight: FontWeight.w900,
                          color: isCritical
                              ? const Color(0xFFB91C1C)
                              : const Color(0xFFB45309),
                        ),
                      ),
                    ),
                    const SizedBox(width: 8),
                    Text(
                      '${sos.unitsNeeded} unit${sos.unitsNeeded == 1 ? '' : 's'} needed',
                      style: GoogleFonts.plusJakartaSans(
                        fontSize: 12,
                        fontWeight: FontWeight.w800,
                        color: const Color(0xFFB91C1C),
                      ),
                    ),
                    if (sos.distanceKm != null) ...[
                      const Spacer(),
                      Text(
                        _formatDistance(sos.distanceKm!),
                        style: GoogleFonts.plusJakartaSans(
                          fontSize: 11.5,
                          fontWeight: FontWeight.w700,
                          color: TeritoryColors.textSecondary,
                        ),
                      ),
                    ],
                  ],
                ),
                const SizedBox(height: 6),
                Text(
                  sos.hospitalName,
                  style: GoogleFonts.plusJakartaSans(
                    fontSize: 15,
                    fontWeight: FontWeight.w800,
                    color: TeritoryColors.textPrimary,
                  ),
                ),
                if (sos.locality.isNotEmpty) ...[
                  const SizedBox(height: 2),
                  Text(
                    sos.locality,
                    style: GoogleFonts.plusJakartaSans(
                      fontSize: 12,
                      color: TeritoryColors.textSecondary,
                    ),
                  ),
                ],
                const SizedBox(height: 10),
                SizedBox(
                  width: double.infinity,
                  child: FilledButton.icon(
                    onPressed: onCallRequester,
                    style: FilledButton.styleFrom(
                      backgroundColor: const Color(0xFFDC2626),
                      padding: const EdgeInsets.symmetric(vertical: 10),
                      shape: RoundedRectangleBorder(
                        borderRadius: BorderRadius.circular(11),
                      ),
                    ),
                    icon: const Icon(Icons.call_rounded, size: 16),
                    label: Text(
                      'Call Requester',
                      style: GoogleFonts.plusJakartaSans(
                        fontSize: 12.5,
                        fontWeight: FontWeight.w800,
                      ),
                    ),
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

class _BroadcastBloodSosSheet extends ConsumerStatefulWidget {
  const _BroadcastBloodSosSheet();

  @override
  ConsumerState<_BroadcastBloodSosSheet> createState() =>
      _BroadcastBloodSosSheetState();
}

class _BroadcastBloodSosSheetState
    extends ConsumerState<_BroadcastBloodSosSheet> {
  final _formKey = GlobalKey<FormState>();
  final _hospitalCtrl = TextEditingController();
  final _localityCtrl = TextEditingController();
  final _phoneCtrl = TextEditingController();

  BloodGroup _bloodGroup = BloodGroup.oPos;
  int _unitsNeeded = 1;
  String _urgency = 'CRITICAL';
  bool _submitting = false;

  @override
  void initState() {
    super.initState();
    final userPhone = ref.read(currentUserProvider).phone.trim();
    if (userPhone.isNotEmpty) {
      _phoneCtrl.text = userPhone;
    }
  }

  @override
  void dispose() {
    _hospitalCtrl.dispose();
    _localityCtrl.dispose();
    _phoneCtrl.dispose();
    super.dispose();
  }

  Future<void> _submit() async {
    if (!_formKey.currentState!.validate() || _submitting) return;
    setState(() => _submitting = true);

    final center = ref.read(mapLocationProvider).valueOrNull?.coordinates ??
        MapLocation.fallback.coordinates;

    try {
      await ref.read(nearbyBloodSosProvider.notifier).createSos(
            bloodGroup: _bloodGroup,
            unitsNeeded: _unitsNeeded,
            hospitalName: _hospitalCtrl.text.trim(),
            locality: _localityCtrl.text.trim(),
            lat: center.latitude,
            lng: center.longitude,
            contactPhone: _phoneCtrl.text.trim(),
            urgency: _urgency,
          );
      if (!mounted) return;
      Navigator.of(context).pop(true);
    } catch (e) {
      if (!mounted) return;
      setState(() => _submitting = false);
      ScaffoldMessenger.of(context).showSnackBar(
        SnackBar(
          content: Text(
            e is ApiException ? e.message : 'Could not broadcast Blood SOS: $e',
          ),
          backgroundColor: TeritoryColors.expiredRed,
        ),
      );
    }
  }

  @override
  Widget build(BuildContext context) {
    final bottomInset = MediaQuery.of(context).viewInsets.bottom;
    final bottomSafe = MediaQuery.of(context).padding.bottom;

    return Container(
      padding: EdgeInsets.fromLTRB(
        20,
        12,
        20,
        math.max(18, bottomInset + bottomSafe + 12),
      ),
      decoration: const BoxDecoration(
        color: Colors.white,
        borderRadius: BorderRadius.vertical(top: Radius.circular(26)),
      ),
      child: SingleChildScrollView(
        child: Form(
          key: _formKey,
          child: Column(
            mainAxisSize: MainAxisSize.min,
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Center(
                child: Container(
                  width: 42,
                  height: 4,
                  decoration: BoxDecoration(
                    color: TeritoryColors.border,
                    borderRadius: BorderRadius.circular(2),
                  ),
                ),
              ),
              const SizedBox(height: 14),
              Row(
                children: [
                  const Icon(
                    Icons.bloodtype_rounded,
                    color: Color(0xFFDC2626),
                    size: 24,
                  ),
                  const SizedBox(width: 8),
                  Expanded(
                    child: Text(
                      'Broadcast Blood SOS',
                      style: GoogleFonts.plusJakartaSans(
                        fontSize: 18,
                        fontWeight: FontWeight.w800,
                        color: TeritoryColors.textPrimary,
                      ),
                    ),
                  ),
                  IconButton(
                    onPressed: () => Navigator.of(context).pop(false),
                    icon: const Icon(Icons.close_rounded),
                  ),
                ],
              ),
              const SizedBox(height: 10),
              Text(
                'BLOOD GROUP NEEDED',
                style: GoogleFonts.plusJakartaSans(
                  fontSize: 11,
                  fontWeight: FontWeight.w800,
                  letterSpacing: 0.7,
                  color: TeritoryColors.textSecondary,
                ),
              ),
              const SizedBox(height: 8),
              Wrap(
                spacing: 8,
                runSpacing: 8,
                children: [
                  for (final group in BloodGroup.values)
                    ChoiceChip(
                      label: Text(group.label),
                      selected: _bloodGroup == group,
                      showCheckmark: false,
                      selectedColor: const Color(0xFFDC2626),
                      labelStyle: GoogleFonts.plusJakartaSans(
                        fontSize: 12.5,
                        fontWeight: FontWeight.w800,
                        color: _bloodGroup == group
                            ? Colors.white
                            : TeritoryColors.textPrimary,
                      ),
                      onSelected: (_) => setState(() => _bloodGroup = group),
                    ),
                ],
              ),
              const SizedBox(height: 14),
              Row(
                children: [
                  Expanded(
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        Text(
                          'UNITS NEEDED',
                          style: GoogleFonts.plusJakartaSans(
                            fontSize: 11,
                            fontWeight: FontWeight.w800,
                            letterSpacing: 0.7,
                            color: TeritoryColors.textSecondary,
                          ),
                        ),
                        const SizedBox(height: 6),
                        Container(
                          padding: const EdgeInsets.symmetric(
                            horizontal: 8,
                            vertical: 4,
                          ),
                          decoration: BoxDecoration(
                            color: TeritoryColors.surfaceContainer,
                            borderRadius: BorderRadius.circular(12),
                          ),
                          child: Row(
                            mainAxisSize: MainAxisSize.min,
                            children: [
                              IconButton(
                                visualDensity: VisualDensity.compact,
                                onPressed: _unitsNeeded > 1
                                    ? () => setState(() => _unitsNeeded--)
                                    : null,
                                icon: const Icon(Icons.remove_rounded),
                              ),
                              Text(
                                '$_unitsNeeded',
                                style: GoogleFonts.plusJakartaSans(
                                  fontSize: 15,
                                  fontWeight: FontWeight.w900,
                                ),
                              ),
                              IconButton(
                                visualDensity: VisualDensity.compact,
                                onPressed: _unitsNeeded < 10
                                    ? () => setState(() => _unitsNeeded++)
                                    : null,
                                icon: const Icon(Icons.add_rounded),
                              ),
                            ],
                          ),
                        ),
                      ],
                    ),
                  ),
                  const SizedBox(width: 12),
                  Expanded(
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        Text(
                          'URGENCY',
                          style: GoogleFonts.plusJakartaSans(
                            fontSize: 11,
                            fontWeight: FontWeight.w800,
                            letterSpacing: 0.7,
                            color: TeritoryColors.textSecondary,
                          ),
                        ),
                        const SizedBox(height: 6),
                        Wrap(
                          spacing: 6,
                          children: [
                            for (final u in const ['CRITICAL', 'URGENT'])
                              ChoiceChip(
                                label: Text(u),
                                selected: _urgency == u,
                                showCheckmark: false,
                                selectedColor: u == 'CRITICAL'
                                    ? const Color(0xFFDC2626)
                                    : const Color(0xFFD97706),
                                labelStyle: GoogleFonts.plusJakartaSans(
                                  fontSize: 11,
                                  fontWeight: FontWeight.w800,
                                  color: _urgency == u
                                      ? Colors.white
                                      : TeritoryColors.textPrimary,
                                ),
                                onSelected: (_) => setState(() => _urgency = u),
                              ),
                          ],
                        ),
                      ],
                    ),
                  ),
                ],
              ),
              const SizedBox(height: 14),
              TextFormField(
                controller: _hospitalCtrl,
                decoration: InputDecoration(
                  labelText: 'Hospital Name *',
                  hintText: 'e.g. KIMS Health / Medical College',
                  border: OutlineInputBorder(
                    borderRadius: BorderRadius.circular(12),
                  ),
                ),
                validator: (v) => (v == null || v.trim().isEmpty)
                    ? 'Enter hospital name'
                    : null,
              ),
              const SizedBox(height: 10),
              TextFormField(
                controller: _localityCtrl,
                decoration: InputDecoration(
                  labelText: 'Locality / Ward (Optional)',
                  hintText: 'e.g. Kazhakkoottam / ICU Block B',
                  border: OutlineInputBorder(
                    borderRadius: BorderRadius.circular(12),
                  ),
                ),
              ),
              const SizedBox(height: 10),
              TextFormField(
                controller: _phoneCtrl,
                keyboardType: TextInputType.phone,
                decoration: InputDecoration(
                  labelText: 'Contact Phone *',
                  hintText: '10-digit mobile number',
                  border: OutlineInputBorder(
                    borderRadius: BorderRadius.circular(12),
                  ),
                ),
                validator: (v) => (v == null || v.trim().length < 7)
                    ? 'Enter a valid contact phone'
                    : null,
              ),
              const SizedBox(height: 16),
              SizedBox(
                width: double.infinity,
                child: FilledButton.icon(
                  onPressed: _submitting ? null : _submit,
                  style: FilledButton.styleFrom(
                    backgroundColor: const Color(0xFFDC2626),
                    padding: const EdgeInsets.symmetric(vertical: 14),
                    shape: RoundedRectangleBorder(
                      borderRadius: BorderRadius.circular(14),
                    ),
                  ),
                  icon: _submitting
                      ? const SizedBox(
                          width: 18,
                          height: 18,
                          child: CircularProgressIndicator(
                            strokeWidth: 2,
                            color: Colors.white,
                          ),
                        )
                      : const Icon(Icons.campaign_rounded, size: 19),
                  label: Text(
                    _submitting ? 'Broadcasting...' : 'Broadcast Blood SOS',
                    style: GoogleFonts.plusJakartaSans(
                      fontSize: 14,
                      fontWeight: FontWeight.w800,
                    ),
                  ),
                ),
              ),
            ],
          ),
        ),
      ),
    );
  }
}

// ─── Shared Helpers ──────────────────────────────────────────────────────

class _CompactTag extends StatelessWidget {
  final IconData icon;
  final String label;
  final Color bgColor;
  final Color fgColor;

  const _CompactTag({
    required this.icon,
    required this.label,
    required this.bgColor,
    required this.fgColor,
  });

  @override
  Widget build(BuildContext context) {
    return Container(
      padding: const EdgeInsets.symmetric(horizontal: 9, vertical: 5),
      decoration: BoxDecoration(
        color: bgColor,
        borderRadius: BorderRadius.circular(10),
      ),
      child: Row(
        mainAxisSize: MainAxisSize.min,
        children: [
          Icon(icon, size: 13.5, color: fgColor),
          const SizedBox(width: 5),
          Text(
            label,
            style: GoogleFonts.plusJakartaSans(
              fontSize: 11.5,
              fontWeight: FontWeight.w700,
              color: fgColor,
            ),
          ),
        ],
      ),
    );
  }
}

class _ServiceErrorView extends StatelessWidget {
  final String message;
  final Color accent;
  final VoidCallback onRetry;

  const _ServiceErrorView({
    required this.message,
    required this.accent,
    required this.onRetry,
  });

  @override
  Widget build(BuildContext context) {
    return Center(
      child: Padding(
        padding: const EdgeInsets.all(24),
        child: Column(
          mainAxisSize: MainAxisSize.min,
          children: [
            Icon(Icons.error_outline_rounded, size: 40, color: accent),
            const SizedBox(height: 10),
            Text(
              message,
              textAlign: TextAlign.center,
              style: GoogleFonts.plusJakartaSans(
                fontSize: 13.5,
                fontWeight: FontWeight.w600,
                color: TeritoryColors.textSecondary,
              ),
            ),
            const SizedBox(height: 12),
            FilledButton(
              onPressed: onRetry,
              style: FilledButton.styleFrom(backgroundColor: accent),
              child: const Text('Retry'),
            ),
          ],
        ),
      ),
    );
  }
}

class _ServiceEmptyView extends StatelessWidget {
  final IconData icon;
  final String title;
  final String subtitle;
  final Color accent;
  final Color accentLight;
  final String? actionLabel;
  final VoidCallback? onAction;

  const _ServiceEmptyView({
    required this.icon,
    required this.title,
    required this.subtitle,
    required this.accent,
    required this.accentLight,
    this.actionLabel,
    this.onAction,
  });

  @override
  Widget build(BuildContext context) {
    return Column(
      mainAxisSize: MainAxisSize.min,
      children: [
        Container(
          padding: const EdgeInsets.all(18),
          decoration: BoxDecoration(
            color: accentLight,
            shape: BoxShape.circle,
          ),
          child: Icon(icon, size: 38, color: accent),
        ),
        const SizedBox(height: 14),
        Text(
          title,
          textAlign: TextAlign.center,
          style: GoogleFonts.plusJakartaSans(
            fontSize: 16.5,
            fontWeight: FontWeight.w800,
            color: TeritoryColors.textPrimary,
          ),
        ),
        const SizedBox(height: 6),
        Text(
          subtitle,
          textAlign: TextAlign.center,
          style: GoogleFonts.plusJakartaSans(
            fontSize: 13,
            color: TeritoryColors.textSecondary,
          ),
        ),
        if (actionLabel != null && onAction != null) ...[
          const SizedBox(height: 16),
          FilledButton(
            onPressed: onAction,
            style: FilledButton.styleFrom(backgroundColor: accent),
            child: Text(actionLabel!),
          ),
        ],
      ],
    );
  }
}

String _formatDistance(double km) {
  if (km < 1) return '${(km * 1000).round()} m';
  return '${km.toStringAsFixed(1)} km';
}
