import 'dart:async';
import 'dart:math' as math;

import 'package:flutter/material.dart';
import 'package:flutter/services.dart';
import 'package:flutter_map/flutter_map.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:google_fonts/google_fonts.dart';
import 'package:intl/intl.dart';
import 'package:latlong2/latlong.dart' hide Path;
import 'package:url_launcher/url_launcher.dart';

import '../../../core/providers/app_mode_provider.dart';
import '../../../core/providers/location_provider.dart';
import '../../../core/services/api_service.dart';
import '../../../core/services/location_service.dart';
import '../../../core/theme/teritory_theme.dart';
import '../../../core/widgets/mode_top_bar.dart';
import '../application/med_provider.dart';
import '../data/med_models.dart';
import '../data/symptom_specialty_map.dart';
import 'sheets/clinic_desk_sheet.dart';
import 'sheets/clinic_detail_sheet.dart';
import 'sheets/quick_book_sheet.dart';
import 'sheets/register_facility_sheet.dart';

const Color _kMedCyan = Color(0xFF0891B2);
const Color _kMedCyanDark = Color(0xFF0E7490);
const Color _kMedCyanLight = Color(0xFFECFEFF);
const Color _kMedEmergencyRed = Color(0xFFEF4444);
const Color _kMedTokenBlue = Color(0xFF2563EB);
const Color _kMedClosedSlate = Color(0xFF64748B);
const Color _kMedOpenGreen = Color(0xFF059669);

const List<double> _kRadiusOptions = [5, 10, 15, 25];

const List<MedSpecialty> _kPrioritySpecialties = [
  MedSpecialty.ent,
  MedSpecialty.dental,
  MedSpecialty.generalPhysician,
  MedSpecialty.pediatrics,
  MedSpecialty.ophthalmology,
  MedSpecialty.orthopedics,
  MedSpecialty.dermatology,
  MedSpecialty.gynecology,
  MedSpecialty.cardiology,
  MedSpecialty.diabetology,
  MedSpecialty.ayurveda,
  MedSpecialty.homeopathy,
  MedSpecialty.diagnosticLab,
  MedSpecialty.pharmacy,
  MedSpecialty.emergencyCare,
  MedSpecialty.pulmonology,
  MedSpecialty.gastroenterology,
  MedSpecialty.neurology,
  MedSpecialty.psychiatry,
  MedSpecialty.urology,
  MedSpecialty.physiotherapy,
  MedSpecialty.scanImaging,
  MedSpecialty.homeCare,
  MedSpecialty.nutrition,
  MedSpecialty.audiology,
  MedSpecialty.veterinary,
];

List<MedSpecialty> get _orderedSpecialties => [
      ..._kPrioritySpecialties,
      ...MedSpecialty.values.where((s) => !_kPrioritySpecialties.contains(s)),
    ];

/// Tab 0 Hero Screen for Teritory Med:
/// Single-Map-View showing nearby clinics/labs/pharmacies, live consulting hours,
/// road ETA per transport mode, live slots / token queues, and quick booking.
class MedMapScreen extends ConsumerStatefulWidget {
  const MedMapScreen({super.key});

  @override
  ConsumerState<MedMapScreen> createState() => _MedMapScreenState();
}

class _MedMapScreenState extends ConsumerState<MedMapScreen>
    with SingleTickerProviderStateMixin {
  late final MapController _mapController;
  late final PageController _pageController;
  late final AnimationController _pulseController;

  bool _isMapReady = false;
  bool _hasCenteredOnDevice = false;
  bool _showSearchHere = false;
  bool _isProgrammaticPageScroll = false;
  int? _targetCarouselPage;
  double _currentZoom = 13.8;
  LatLng? _lastDraggedCenter;
  final Set<String> _savingFacilityIds = <String>{};

  @override
  void initState() {
    super.initState();
    _mapController = MapController();
    _pageController = PageController(viewportFraction: 0.90);
    _pulseController = AnimationController(
      vsync: this,
      duration: const Duration(milliseconds: 2200),
    )..repeat();
  }

  @override
  void dispose() {
    _pulseController.dispose();
    _pageController.dispose();
    _mapController.dispose();
    super.dispose();
  }

  String _formatDateStr(DateTime date) {
    final y = date.year.toString().padLeft(4, '0');
    final m = date.month.toString().padLeft(2, '0');
    final d = date.day.toString().padLeft(2, '0');
    return '$y-$m-$d';
  }

  String _dateChipLabel(String dateStr) {
    final now = DateTime.now();
    final today = _formatDateStr(now);
    final tomorrow = _formatDateStr(now.add(const Duration(days: 1)));
    if (dateStr.isEmpty || dateStr == today) return 'Today';
    if (dateStr == tomorrow) return 'Tomorrow';
    final parsed = DateTime.tryParse(dateStr);
    if (parsed == null) return dateStr;
    return DateFormat('d MMM').format(parsed);
  }

  void _focusMapOnClinic(MedFacilityModel clinic, {double minZoom = 14.8}) {
    if (!_isMapReady) return;
    final targetZoom = math.max(_currentZoom, minZoom).clamp(13.0, 17.5);
    // Offset camera south of the pin so the clinic sits cleanly above the carousel.
    final target = LatLng(clinic.lat - 0.002, clinic.lng);
    _mapController.move(target, targetZoom);
  }

  Future<void> _animateCarouselToIndex(int index) async {
    if (!_pageController.hasClients) return;
    if (_isProgrammaticPageScroll && _targetCarouselPage == index) return;
    final currentPage = _pageController.page?.round();
    if (!_isProgrammaticPageScroll && currentPage == index) return;

    _isProgrammaticPageScroll = true;
    _targetCarouselPage = index;
    try {
      await _pageController.animateToPage(
        index,
        duration: const Duration(milliseconds: 300),
        curve: Curves.easeOutCubic,
      );
    } finally {
      if (mounted && _targetCarouselPage == index) {
        _isProgrammaticPageScroll = false;
        _targetCarouselPage = null;
      }
    }
  }

  void _selectClinicFromPin(MedFacilityModel clinic, int index) {
    HapticFeedback.lightImpact();
    ref.read(selectedMedClinicIdProvider.notifier).select(clinic.id);
    _focusMapOnClinic(clinic, minZoom: 14.8);
    unawaited(_animateCarouselToIndex(index));
  }

  void _onCarouselPageChanged(int index, List<MedFacilityModel> clinics) {
    if (_isProgrammaticPageScroll) return;
    if (index < 0 || index >= clinics.length) return;
    final clinic = clinics[index];
    HapticFeedback.selectionClick();
    ref.read(selectedMedClinicIdProvider.notifier).select(clinic.id);
    _focusMapOnClinic(clinic, minZoom: 14.4);
  }

  void _recenterToUser(MapLocation userLocation) {
    HapticFeedback.lightImpact();
    ref.read(medMapFilterProvider.notifier).setCustomCenter(null);
    setState(() => _showSearchHere = false);
    if (_isMapReady) {
      _mapController.move(userLocation.coordinates, 14.0);
    }
    if (!userLocation.isDeviceLocation) {
      final notice = userLocation.notice ?? 'Using default Kochi/TVM center';
      ScaffoldMessenger.of(context).showSnackBar(
        SnackBar(
          content: Text('$notice · Tap Retry to refresh GPS'),
          action: SnackBarAction(
            label: 'Retry',
            onPressed: () => ref.invalidate(mapLocationProvider),
          ),
        ),
      );
    }
  }

  void _applySearchHere() {
    final target = _lastDraggedCenter ??
        (_isMapReady ? _mapController.camera.center : null);
    if (target == null) return;
    HapticFeedback.selectionClick();
    ref.read(medMapFilterProvider.notifier).setCustomCenter(target);
    setState(() => _showSearchHere = false);
  }

  void _cycleRadius(double currentRadius) {
    HapticFeedback.selectionClick();
    final idx = _kRadiusOptions.indexWhere(
      (r) => (r - currentRadius).abs() < 0.5,
    );
    final nextRadius =
        idx == -1 ? _kRadiusOptions[2] : _kRadiusOptions[(idx + 1) % _kRadiusOptions.length];
    ref.read(medMapFilterProvider.notifier).setRadiusKm(nextRadius);
  }

  Future<void> _openDateSelector(MedMapFilterState filter) async {
    HapticFeedback.selectionClick();
    final now = DateTime.now();
    final todayStr = _formatDateStr(now);
    final tomorrow = now.add(const Duration(days: 1));
    final tomorrowStr = _formatDateStr(tomorrow);
    final current = filter.effectiveDateStr;

    final action = await showModalBottomSheet<String>(
      context: context,
      backgroundColor: Colors.transparent,
      builder: (ctx) => Container(
        padding: const EdgeInsets.fromLTRB(20, 12, 20, 20),
        decoration: const BoxDecoration(
          color: Colors.white,
          borderRadius: BorderRadius.vertical(top: Radius.circular(24)),
        ),
        child: SafeArea(
          top: false,
          child: Column(
            mainAxisSize: MainAxisSize.min,
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Center(
                child: Container(
                  width: 40,
                  height: 4,
                  decoration: BoxDecoration(
                    color: const Color(0xFFCBD5E1),
                    borderRadius: BorderRadius.circular(2),
                  ),
                ),
              ),
              const SizedBox(height: 14),
              Text(
                'Check Live Slots For',
                style: GoogleFonts.plusJakartaSans(
                  fontSize: 16,
                  fontWeight: FontWeight.w800,
                  color: TeritoryColors.textPrimary,
                ),
              ),
              const SizedBox(height: 12),
              _DateOptionTile(
                icon: Icons.today_rounded,
                title: 'Today',
                subtitle: DateFormat('EEEE, d MMM').format(now),
                selected: current == todayStr,
                onTap: () => Navigator.of(ctx).pop(todayStr),
              ),
              const SizedBox(height: 8),
              _DateOptionTile(
                icon: Icons.event_rounded,
                title: 'Tomorrow',
                subtitle: DateFormat('EEEE, d MMM').format(tomorrow),
                selected: current == tomorrowStr,
                onTap: () => Navigator.of(ctx).pop(tomorrowStr),
              ),
              const SizedBox(height: 8),
              _DateOptionTile(
                icon: Icons.calendar_month_rounded,
                title: 'Choose Another Date',
                subtitle: 'Pick up to 30 days ahead',
                selected: current != todayStr && current != tomorrowStr,
                onTap: () => Navigator.of(ctx).pop('PICK_DATE'),
              ),
            ],
          ),
        ),
      ),
    );

    if (!mounted || action == null) return;
    if (action == 'PICK_DATE') {
      final initial = DateTime.tryParse(current) ?? now;
      final picked = await showDatePicker(
        context: context,
        initialDate: initial.isBefore(now) ? now : initial,
        firstDate: DateTime(now.year, now.month, now.day),
        lastDate: now.add(const Duration(days: 30)),
        builder: (context, child) {
          return Theme(
            data: Theme.of(context).copyWith(
              colorScheme: Theme.of(context).colorScheme.copyWith(
                    primary: _kMedCyan,
                    onPrimary: Colors.white,
                  ),
            ),
            child: child ?? const SizedBox.shrink(),
          );
        },
      );
      if (picked != null && mounted) {
        ref
            .read(medMapFilterProvider.notifier)
            .setDateStr(_formatDateStr(picked));
      }
    } else {
      ref.read(medMapFilterProvider.notifier).setDateStr(action);
    }
  }

  Future<void> _openSearchSheet() async {
    final currentQuery = ref.read(medMapFilterProvider).searchQuery;
    final result = await showModalBottomSheet<_MedSearchSelection>(
      context: context,
      isScrollControlled: true,
      backgroundColor: Colors.transparent,
      builder: (_) => _MedSearchSheet(initialQuery: currentQuery),
    );
    if (!mounted || result == null) return;

    final notifier = ref.read(medMapFilterProvider.notifier);
    if (result.specialty != null) {
      notifier.setSpecialty(result.specialty);
      if (currentQuery.isNotEmpty) {
        notifier.setSearchQuery('');
      }
    } else if (result.query != null) {
      notifier.setSearchQuery(result.query!);
    }
  }

  Future<void> _toggleSaveClinic(MedFacilityModel facility) async {
    if (_savingFacilityIds.contains(facility.id)) return;
    HapticFeedback.selectionClick();
    setState(() => _savingFacilityIds.add(facility.id));
    try {
      final saved = await toggleSaveMedClinicAcrossProviders(ref, facility);
      if (!mounted) return;
      ScaffoldMessenger.of(context).showSnackBar(
        SnackBar(
          content: Text(
            saved
                ? 'Saved ${facility.name} to Health Locker'
                : 'Removed ${facility.name} from saved centers',
          ),
          duration: const Duration(seconds: 2),
        ),
      );
    } on ApiException catch (e) {
      if (!mounted) return;
      ScaffoldMessenger.of(context).showSnackBar(
        SnackBar(content: Text(e.message)),
      );
    } catch (_) {
      if (!mounted) return;
      ScaffoldMessenger.of(context).showSnackBar(
        const SnackBar(content: Text('Could not update saved clinic')),
      );
    } finally {
      if (mounted) {
        setState(() => _savingFacilityIds.remove(facility.id));
      }
    }
  }

  MedDoctorModel? _resolveDoctorForSlot(
    MedFacilityModel facility,
    MedSlotPreview? slot,
  ) {
    if (slot?.doctorId != null && slot!.doctorId!.isNotEmpty) {
      for (final d in facility.doctors) {
        if (d.id == slot.doctorId) return d;
      }
      return MedDoctorModel(
        id: slot.doctorId!,
        facilityId: facility.id,
        name: slot.doctorName?.trim().isNotEmpty == true
            ? slot.doctorName!.trim()
            : (facility.doctors.isNotEmpty
                ? facility.doctors.first.name
                : facility.name),
        specialty: facility.primarySpecialty,
        consultationFee:
            slot.consultationFee ?? facility.startingFee ?? 300.0,
        bookingMode: slot.bookingMode,
      );
    }
    if (facility.doctors.isNotEmpty) {
      return facility.doctors.first;
    }
    return null;
  }

  Future<void> _openQuickBook(
    MedFacilityModel facility, {
    MedSlotPreview? preselectedSlot,
  }) async {
    final filter = ref.read(medMapFilterProvider);
    final doctor = _resolveDoctorForSlot(facility, preselectedSlot);
    if (doctor == null) {
      await _openClinicDetail(facility);
      return;
    }
    HapticFeedback.lightImpact();
    await QuickBookSheet.show(
      context,
      facility: facility,
      doctor: doctor,
      preselectedSlot: preselectedSlot,
      dateStr: preselectedSlot?.dateStr?.isNotEmpty == true
          ? preselectedSlot!.dateStr!
          : filter.effectiveDateStr,
      transport: filter.transport,
    );
  }

  Future<void> _openClinicDetail(MedFacilityModel facility) async {
    final filter = ref.read(medMapFilterProvider);
    HapticFeedback.selectionClick();
    await ClinicDetailSheet.show(
      context,
      facilityId: facility.id,
      initialFacility: facility,
      dateStr: filter.effectiveDateStr,
      transport: filter.transport,
    );
  }

  Future<void> _callFacility(MedFacilityModel facility) async {
    final raw = (facility.phone ?? facility.whatsappPhone ?? '').trim();
    if (raw.isEmpty) {
      ScaffoldMessenger.of(context).showSnackBar(
        SnackBar(content: Text('Phone number unavailable for ${facility.name}')),
      );
      return;
    }
    final uri = Uri(scheme: 'tel', path: raw);
    final ok = await launchUrl(uri, mode: LaunchMode.externalApplication);
    if (!ok && mounted) {
      ScaffoldMessenger.of(context).showSnackBar(
        SnackBar(content: Text('Could not open dialer for $raw')),
      );
    }
  }

  Future<void> _launchRouteDirections(
    MedFacilityModel facility,
    MedTransportMode transport,
  ) async {
    final travelMode = switch (transport) {
      MedTransportMode.twoWheeler => 'two_wheeler',
      MedTransportMode.car => 'driving',
      MedTransportMode.walk => 'walking',
    };
    final uri = Uri.parse(
      'https://www.google.com/maps/dir/?api=1&destination=${facility.lat},${facility.lng}&travelmode=$travelMode',
    );
    final ok = await launchUrl(uri, mode: LaunchMode.externalApplication);
    if (!ok && mounted) {
      ScaffoldMessenger.of(context).showSnackBar(
        const SnackBar(content: Text('Could not launch Google Maps directions')),
      );
    }
  }

  Future<void> _openPartnerAction(
    MedFacilityModel? myFacility,
    LatLng fallbackCenter,
  ) async {
    HapticFeedback.mediumImpact();
    if (myFacility != null) {
      await ClinicDeskSheet.show(context, initialFacility: myFacility);
    } else {
      final center = _isMapReady ? _mapController.camera.center : fallbackCenter;
      await RegisterFacilitySheet.show(context, initialCenter: center);
    }
  }

  @override
  Widget build(BuildContext context) {
    final locationAsync = ref.watch(mapLocationProvider);
    final userLocation = locationAsync.valueOrNull ?? MapLocation.fallback;
    final filter = ref.watch(medMapFilterProvider);
    final activeCenter = filter.customCenter ?? userLocation.coordinates;

    final clinicsAsync = ref.watch(nearbyMedClinicsProvider);
    final clinics = clinicsAsync.valueOrNull ?? const <MedFacilityModel>[];
    final selectedClinicId = ref.watch(selectedMedClinicIdProvider);
    final routeEtaAsync = ref.watch(selectedMedRouteEtaProvider);
    final routeEta = routeEtaAsync.valueOrNull;
    final myFacility = ref.watch(myMedFacilityProvider).valueOrNull;

    // Auto-center once when the first real GPS fix arrives.
    if (userLocation.isDeviceLocation &&
        !_hasCenteredOnDevice &&
        filter.customCenter == null) {
      _hasCenteredOnDevice = true;
      WidgetsBinding.instance.addPostFrameCallback((_) {
        if (mounted && _isMapReady) {
          _mapController.move(userLocation.coordinates, 13.8);
        }
      });
    }

    // Keep selected clinic + PageView in sync when the nearby clinics list updates.
    ref.listen<AsyncValue<List<MedFacilityModel>>>(
      nearbyMedClinicsProvider,
      (_, next) {
        final list = next.valueOrNull;
        if (list == null) return;
        WidgetsBinding.instance.addPostFrameCallback((_) {
          if (!mounted) return;
          if (list.isEmpty) {
            if (ref.read(selectedMedClinicIdProvider) != null) {
              ref.read(selectedMedClinicIdProvider.notifier).clear();
            }
            return;
          }
          final currentSel = ref.read(selectedMedClinicIdProvider);
          final idx = currentSel == null
              ? -1
              : list.indexWhere((c) => c.id == currentSel);
          if (idx == -1) {
            ref.read(selectedMedClinicIdProvider.notifier).select(list.first.id);
            if (_pageController.hasClients) {
              _isProgrammaticPageScroll = true;
              _pageController.jumpToPage(0);
              _isProgrammaticPageScroll = false;
            }
          } else if (_pageController.hasClients &&
              _pageController.page?.round() != idx) {
            _isProgrammaticPageScroll = true;
            _pageController.jumpToPage(idx);
            _isProgrammaticPageScroll = false;
          }
        });
      },
    );

    // Sync PageView if selectedMedClinicIdProvider changes externally.
    ref.listen<String?>(selectedMedClinicIdProvider, (_, nextId) {
      if (nextId == null) return;
      final list = ref.read(nearbyMedClinicsProvider).valueOrNull ?? const [];
      final idx = list.indexWhere((c) => c.id == nextId);
      if (idx != -1) {
        WidgetsBinding.instance.addPostFrameCallback((_) {
          if (mounted) unawaited(_animateCarouselToIndex(idx));
        });
      }
    });

    MedFacilityModel? selectedClinic;
    if (clinics.isNotEmpty) {
      for (final c in clinics) {
        if (c.id == selectedClinicId) {
          selectedClinic = c;
          break;
        }
      }
      selectedClinic ??= clinics.first;
    }

    // Sort markers so the selected pin draws last (on top).
    final indexedClinics = clinics.asMap().entries.toList()
      ..sort((a, b) {
        final aSel = a.value.id == selectedClinic?.id ? 1 : 0;
        final bSel = b.value.id == selectedClinic?.id ? 1 : 0;
        return aSel.compareTo(bSel);
      });

    final polylines = <Polyline>[];
    if (selectedClinic != null) {
      final pts = routeEta?.polylineCoords ?? const <LatLng>[];
      if (pts.length >= 2) {
        polylines.add(
          Polyline(
            points: pts,
            color: Colors.white.withValues(alpha: 0.85),
            strokeWidth: 7.0,
            pattern: const StrokePattern.solid(),
          ),
        );
        polylines.add(
          Polyline(
            points: pts,
            color: _kMedCyan,
            strokeWidth: 4.5,
            pattern: const StrokePattern.solid(),
          ),
        );
      } else {
        polylines.add(
          Polyline(
            points: [activeCenter, selectedClinic.coordinates],
            color: _kMedCyan.withValues(alpha: 0.85),
            strokeWidth: 3.5,
            pattern: StrokePattern.dashed(segments: const [10, 7]),
          ),
        );
      }
    }

    final bottomPadding = MediaQuery.of(context).padding.bottom;
    final textScale =
        MediaQuery.textScalerOf(context).scale(1.0).clamp(1.0, 1.3);
    final carouselHeight = (190.0 * textScale).ceilToDouble();
    final carouselBottom = bottomPadding + 92.0;
    final floatingControlsBottom = clinics.isNotEmpty
        ? carouselBottom + carouselHeight + 10.0
        : carouselBottom + 86.0;

    return Scaffold(
      extendBodyBehindAppBar: true,
      body: Stack(
        children: [
          // ── 1. Interactive Single-Map View ──
          FlutterMap(
            mapController: _mapController,
            options: MapOptions(
              initialCenter: activeCenter,
              initialZoom: _currentZoom,
              minZoom: 4.0,
              maxZoom: 18.0,
              onMapReady: () => _isMapReady = true,
              onPositionChanged: (camera, hasGesture) {
                _currentZoom = camera.zoom;
                if (hasGesture) {
                  _lastDraggedCenter = camera.center;
                  final meters = const Distance().as(
                    LengthUnit.Meter,
                    camera.center,
                    activeCenter,
                  );
                  final shouldShow = meters > 850;
                  if (shouldShow != _showSearchHere && mounted) {
                    setState(() => _showSearchHere = shouldShow);
                  }
                }
              },
            ),
            children: [
              TileLayer(
                urlTemplate: 'https://tile.openstreetmap.org/{z}/{x}/{y}.png',
                userAgentPackageName: 'com.teritory.app',
              ),
              if (polylines.isNotEmpty) PolylineLayer(polylines: polylines),
              MarkerLayer(
                markers: [
                  // Current GPS Marker with cyan pulse
                  Marker(
                    point: userLocation.coordinates,
                    width: 48,
                    height: 48,
                    alignment: Alignment.center,
                    child: _CyanGpsPulseMarker(animation: _pulseController),
                  ),
                  // Custom Search Center pin if user searched a different neighborhood
                  if (filter.customCenter != null)
                    Marker(
                      point: filter.customCenter!,
                      width: 32,
                      height: 32,
                      alignment: Alignment.center,
                      child: Container(
                        decoration: BoxDecoration(
                          color: Colors.white,
                          shape: BoxShape.circle,
                          border: Border.all(color: _kMedCyanDark, width: 2.5),
                          boxShadow: [
                            BoxShadow(
                              color: Colors.black.withValues(alpha: 0.16),
                              blurRadius: 6,
                            ),
                          ],
                        ),
                        child: const Icon(
                          Icons.radar_rounded,
                          size: 16,
                          color: _kMedCyanDark,
                        ),
                      ),
                    ),
                  // Nearby Medical Center Pins
                  for (final entry in indexedClinics)
                    Marker(
                      point: entry.value.coordinates,
                      width: 156,
                      height: 76,
                      alignment: Alignment.topCenter,
                      child: _MedClinicPin(
                        facility: entry.value,
                        transport: filter.transport,
                        isSelected: entry.value.id == selectedClinic?.id,
                        routeEta: entry.value.id == selectedClinic?.id
                            ? routeEta
                            : null,
                        onTap: () =>
                            _selectClinicFromPin(entry.value, entry.key),
                      ),
                    ),
                ],
              ),
            ],
          ),

          // ── 2. Top Overlay (TopBar + Quick Filters + Bilingual Specialties + Transport Summary) ──
          SafeArea(
            bottom: false,
            child: Padding(
              padding: const EdgeInsets.fromLTRB(12, 8, 12, 0),
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                mainAxisSize: MainAxisSize.min,
                children: [
                  ModeTopBar(
                    mode: TeritoryMode.med,
                    onSearchTap: _openSearchSheet,
                    searchTooltip:
                        'Search clinics, ENT, dental, symptoms...',
                  ),
                  const SizedBox(height: 8),

                  // Smart Quick Filter Strip
                  SizedBox(
                    height: 36,
                    child: ListView(
                      scrollDirection: Axis.horizontal,
                      children: [
                        _QuickFilterChip(
                          label: '24x7 ER',
                          icon: Icons.emergency_rounded,
                          selected: filter.emergencyOnly,
                          accentColor: _kMedEmergencyRed,
                          onTap: () {
                            HapticFeedback.selectionClick();
                            ref
                                .read(medMapFilterProvider.notifier)
                                .toggleEmergencyOnly();
                          },
                        ),
                        _QuickFilterChip(
                          label: 'Reachable',
                          icon: Icons.bolt_rounded,
                          selected: filter.reachableOnly,
                          accentColor: _kMedCyan,
                          onTap: () {
                            HapticFeedback.selectionClick();
                            ref
                                .read(medMapFilterProvider.notifier)
                                .toggleReachableOnly();
                          },
                        ),
                        _QuickFilterChip(
                          label: 'Open Now',
                          icon: Icons.access_time_filled_rounded,
                          selected: filter.openNow,
                          accentColor: _kMedOpenGreen,
                          onTap: () {
                            HapticFeedback.selectionClick();
                            ref
                                .read(medMapFilterProvider.notifier)
                                .toggleOpenNow();
                          },
                        ),
                        _QuickFilterChip(
                          label: 'Home Lab',
                          icon: Icons.biotech_rounded,
                          selected: filter.homeCollection,
                          accentColor: _kMedCyanDark,
                          onTap: () {
                            HapticFeedback.selectionClick();
                            ref
                                .read(medMapFilterProvider.notifier)
                                .toggleHomeCollection();
                          },
                        ),
                        _QuickActionPill(
                          label: _dateChipLabel(filter.effectiveDateStr),
                          icon: Icons.calendar_today_rounded,
                          trailingIcon: Icons.keyboard_arrow_down_rounded,
                          accentColor: _kMedCyanDark,
                          highlighted: _dateChipLabel(filter.effectiveDateStr) !=
                              'Today',
                          onTap: () => _openDateSelector(filter),
                        ),
                        _QuickActionPill(
                          label: '${filter.radiusKm.round()} km',
                          icon: Icons.radar_rounded,
                          accentColor: _kMedCyan,
                          onTap: () => _cycleRadius(filter.radiusKm),
                        ),
                      ],
                    ),
                  ),
                  const SizedBox(height: 6),

                  // Bilingual Specialty Filter Strip (All + 26 MedSpecialty)
                  SizedBox(
                    height: 36,
                    child: ListView(
                      scrollDirection: Axis.horizontal,
                      children: [
                        Padding(
                          padding: const EdgeInsets.only(right: 7),
                          child: _SpecialtyChip(
                            label: 'All • എല്ലാം',
                            icon: Icons.local_hospital_rounded,
                            selected: filter.specialty == null,
                            onTap: () {
                              HapticFeedback.selectionClick();
                              ref
                                  .read(medMapFilterProvider.notifier)
                                  .setSpecialty(null);
                            },
                          ),
                        ),
                        for (final spec in _orderedSpecialties)
                          Padding(
                            padding: const EdgeInsets.only(right: 7),
                            child: _SpecialtyChip(
                              label: spec.bilingualLabel,
                              icon: spec.icon,
                              selected: filter.specialty == spec,
                              onTap: () {
                                HapticFeedback.selectionClick();
                                ref
                                    .read(medMapFilterProvider.notifier)
                                    .setSpecialty(
                                      filter.specialty == spec ? null : spec,
                                    );
                              },
                            ),
                          ),
                      ],
                    ),
                  ),
                  const SizedBox(height: 6),

                  // Compact Live Summary & Transport Selector Bar
                  Row(
                    children: [
                      Flexible(
                        child: _LiveSummaryPill(
                          clinicsAsync: clinicsAsync,
                          searchQuery: filter.searchQuery,
                          onRetry: () => ref
                              .read(nearbyMedClinicsProvider.notifier)
                              .refresh(),
                          onClearSearch: () => ref
                              .read(medMapFilterProvider.notifier)
                              .setSearchQuery(''),
                        ),
                      ),
                      const SizedBox(width: 8),
                      _TransportSelectorPill(
                        selected: filter.transport,
                        onSelect: (mode) {
                          HapticFeedback.selectionClick();
                          ref
                              .read(medMapFilterProvider.notifier)
                              .setTransport(mode);
                        },
                      ),
                    ],
                  ),

                  // "Search Here" Floating Pill after map pan/drag
                  if (_showSearchHere) ...[
                    const SizedBox(height: 8),
                    Center(
                      child: Material(
                        color: TeritoryColors.surfaceDark,
                        borderRadius: BorderRadius.circular(22),
                        elevation: 5,
                        shadowColor: Colors.black.withValues(alpha: 0.25),
                        child: InkWell(
                          onTap: _applySearchHere,
                          borderRadius: BorderRadius.circular(22),
                          child: Padding(
                            padding: const EdgeInsets.symmetric(
                              horizontal: 14,
                              vertical: 8,
                            ),
                            child: Row(
                              mainAxisSize: MainAxisSize.min,
                              children: [
                                const Icon(
                                  Icons.search_rounded,
                                  size: 16,
                                  color: Color(0xFF22D3EE),
                                ),
                                const SizedBox(width: 6),
                                Text(
                                  'Search Here',
                                  style: GoogleFonts.plusJakartaSans(
                                    fontSize: 12,
                                    fontWeight: FontWeight.w800,
                                    color: Colors.white,
                                  ),
                                ),
                              ],
                            ),
                          ),
                        ),
                      ),
                    ),
                  ],
                ],
              ),
            ),
          ),

          // ── 3. Floating Map Controls (Above Carousel, Left & Right Edges) ──
          Positioned(
            bottom: floatingControlsBottom,
            left: 14,
            right: 14,
            child: Row(
              mainAxisAlignment: MainAxisAlignment.spaceBetween,
              children: [
                Row(
                  mainAxisSize: MainAxisSize.min,
                  children: [
                    _MapCircleButton(
                      icon: Icons.refresh_rounded,
                      tooltip: 'Refresh nearby clinics',
                      isSpinning: clinicsAsync.isLoading,
                      onTap: () {
                        HapticFeedback.lightImpact();
                        ref.read(nearbyMedClinicsProvider.notifier).refresh();
                      },
                    ),
                    const SizedBox(width: 8),
                    _MapCircleButton(
                      icon: Icons.my_location_rounded,
                      tooltip: 'Recenter to my location',
                      onTap: () => _recenterToUser(userLocation),
                    ),
                  ],
                ),
                _PartnerActionPill(
                  hasFacility: myFacility != null,
                  onTap: () => _openPartnerAction(myFacility, activeCenter),
                ),
              ],
            ),
          ),

          // ── 4. Map-Synced Horizontal Clinic & Live Slot Carousel ──
          Positioned(
            left: 0,
            right: 0,
            bottom: carouselBottom,
            child: clinics.isNotEmpty
                ? SizedBox(
                    height: carouselHeight,
                    child: PageView.builder(
                      controller: _pageController,
                      itemCount: clinics.length,
                      onPageChanged: (idx) =>
                          _onCarouselPageChanged(idx, clinics),
                      itemBuilder: (context, idx) {
                        final facility = clinics[idx];
                        final isSelected = facility.id == selectedClinic?.id;
                        return _MedCarouselCard(
                          facility: facility,
                          transport: filter.transport,
                          routeEta: isSelected ? routeEta : null,
                          isSelected: isSelected,
                          isSaving:
                              _savingFacilityIds.contains(facility.id),
                          onCardTap: () => _openClinicDetail(facility),
                          onToggleSave: () => _toggleSaveClinic(facility),
                          onSlotTap: (slot) => _openQuickBook(
                            facility,
                            preselectedSlot: slot,
                          ),
                          onTakeTokenTap: () => _openQuickBook(
                            facility,
                            preselectedSlot: facility.nextAvailableSlot,
                          ),
                          onDetailsTap: () => _openClinicDetail(facility),
                          onCallTap: () => _callFacility(facility),
                          onRouteTap: () => _launchRouteDirections(
                            facility,
                            filter.transport,
                          ),
                        );
                      },
                    ),
                  )
                : _EmptyCarouselBanner(
                    clinicsAsync: clinicsAsync,
                    hasActiveFilters: filter.hasActiveFilters,
                    onResetFilters: () =>
                        ref.read(medMapFilterProvider.notifier).resetFilters(),
                    onRetry: () =>
                        ref.read(nearbyMedClinicsProvider.notifier).refresh(),
                  ),
          ),
        ],
      ),
    );
  }
}

// ─── Map Pins & Pulse Marker ────────────────────────────────────────────────

class _CyanGpsPulseMarker extends StatelessWidget {
  final Animation<double> animation;

  const _CyanGpsPulseMarker({required this.animation});

  @override
  Widget build(BuildContext context) {
    return AnimatedBuilder(
      animation: animation,
      builder: (context, _) {
        final t = animation.value;
        final ringSize = 20.0 + (t * 24.0);
        final ringAlpha = (1.0 - t).clamp(0.0, 1.0) * 0.45;
        return SizedBox(
          width: 48,
          height: 48,
          child: Stack(
            alignment: Alignment.center,
            children: [
              Container(
                width: ringSize,
                height: ringSize,
                decoration: BoxDecoration(
                  shape: BoxShape.circle,
                  color: const Color(0xFF06B6D4).withValues(alpha: ringAlpha),
                ),
              ),
              Container(
                width: 17,
                height: 17,
                decoration: BoxDecoration(
                  shape: BoxShape.circle,
                  color: _kMedCyan,
                  border: Border.all(color: Colors.white, width: 3),
                  boxShadow: [
                    BoxShadow(
                      color: _kMedCyan.withValues(alpha: 0.45),
                      blurRadius: 8,
                    ),
                  ],
                ),
              ),
            ],
          ),
        );
      },
    );
  }
}

class _MedClinicPin extends StatelessWidget {
  final MedFacilityModel facility;
  final MedTransportMode transport;
  final bool isSelected;
  final MedRouteEtaResult? routeEta;
  final VoidCallback onTap;

  const _MedClinicPin({
    required this.facility,
    required this.transport,
    required this.isSelected,
    this.routeEta,
    required this.onTap,
  });

  Color _pinColor() {
    if (!facility.isOpenNow && !facility.is24x7) {
      return _kMedClosedSlate;
    }
    if (facility.is24x7 ||
        facility.emergencySupported ||
        facility.primarySpecialty == MedSpecialty.emergencyCare) {
      return _kMedEmergencyRed;
    }
    final isTokenMode = facility.tokenSummary != null &&
        (facility.previewSlots.isEmpty ||
            facility.tokenSummary!.bookingMode == MedBookingMode.tokenQueue);
    if (isTokenMode) {
      return _kMedTokenBlue;
    }
    return _kMedCyan;
  }

  String _compactTime(String raw) {
    final firstPart = raw.split(RegExp(r'\s*[-–]\s*')).first.trim();
    if (firstPart.isEmpty) return '';
    if (firstPart.length <= 8) return firstPart;
    return firstPart.substring(0, 8).trim();
  }

  String _pillText(int? etaMin) {
    final etaSuffix = etaMin != null ? ' · ~${etaMin}m' : '';
    if (!facility.isOpenNow && !facility.is24x7) {
      final opens = facility.nextOpensAt?.trim();
      if (opens != null && opens.isNotEmpty) {
        return 'Opens $opens';
      }
      return 'Closed$etaSuffix';
    }
    if (facility.is24x7) {
      return 'Open 24x7$etaSuffix';
    }
    final slotCount = facility.totalFreeSlotsToday > 0
        ? facility.totalFreeSlotsToday
        : facility.previewSlots.where((s) => s.isAvailable).length;
    if (slotCount > 0) {
      final nextSlot = facility.nextAvailableSlot ??
          facility.previewSlots.where((s) => s.isAvailable).firstOrNull;
      final time = nextSlot != null ? _compactTime(nextSlot.label) : '';
      final slotPart = '$slotCount ${slotCount == 1 ? 'slot' : 'slots'}';
      if (time.isNotEmpty) return '$slotPart · $time';
      return '$slotPart$etaSuffix';
    }
    final token = facility.tokenSummary;
    if (token != null) {
      final nextTok = token.nextTokenNumber ?? (token.currentServingToken + 1);
      final waitOrEta = token.estimatedWaitMin > 0
          ? token.estimatedWaitMin
          : etaMin;
      final waitPart = waitOrEta != null ? ' · ~${waitOrEta}m' : '';
      return 'Token #$nextTok$waitPart';
    }
    return 'Open$etaSuffix';
  }

  @override
  Widget build(BuildContext context) {
    final color = _pinColor();
    final etaMin = (routeEta != null && routeEta!.durationMin > 0)
        ? routeEta!.durationMin
        : facility.etaFor(transport);
    final label = _pillText(etaMin);

    return GestureDetector(
      onTap: onTap,
      behavior: HitTestBehavior.opaque,
      child: AnimatedScale(
        scale: isSelected ? 1.12 : 1.0,
        duration: const Duration(milliseconds: 180),
        curve: Curves.easeOutBack,
        alignment: Alignment.bottomCenter,
        child: Column(
          mainAxisSize: MainAxisSize.min,
          mainAxisAlignment: MainAxisAlignment.end,
          children: [
            Container(
              constraints: const BoxConstraints(maxWidth: 148),
              padding: const EdgeInsets.symmetric(horizontal: 7, vertical: 3),
              decoration: BoxDecoration(
                color: isSelected ? color : Colors.white,
                borderRadius: BorderRadius.circular(10),
                border: Border.all(
                  color: isSelected
                      ? Colors.white
                      : color.withValues(alpha: 0.45),
                  width: isSelected ? 1.8 : 1.1,
                ),
                boxShadow: [
                  BoxShadow(
                    color: Colors.black.withValues(alpha: isSelected ? 0.24 : 0.14),
                    blurRadius: isSelected ? 8 : 5,
                    offset: const Offset(0, 2),
                  ),
                ],
              ),
              child: Text(
                label,
                maxLines: 1,
                overflow: TextOverflow.ellipsis,
                style: GoogleFonts.plusJakartaSans(
                  fontSize: 10,
                  fontWeight: FontWeight.w800,
                  color: isSelected ? Colors.white : color,
                  height: 1.15,
                ),
              ),
            ),
            const SizedBox(height: 3),
            Container(
              width: isSelected ? 38 : 34,
              height: isSelected ? 38 : 34,
              decoration: BoxDecoration(
                shape: BoxShape.circle,
                color: color,
                border: Border.all(
                  color: Colors.white,
                  width: isSelected ? 2.8 : 2.2,
                ),
                boxShadow: [
                  BoxShadow(
                    color: color.withValues(alpha: isSelected ? 0.48 : 0.34),
                    blurRadius: isSelected ? 12 : 7,
                    offset: const Offset(0, 3),
                  ),
                ],
              ),
              child: Icon(
                facility.is24x7 || facility.emergencySupported
                    ? Icons.emergency_rounded
                    : facility.primarySpecialty.icon,
                size: isSelected ? 19 : 17,
                color: Colors.white,
              ),
            ),
            CustomPaint(
              size: const Size(10, 6),
              painter: _PinTipPainter(color: color),
            ),
          ],
        ),
      ),
    );
  }
}

class _PinTipPainter extends CustomPainter {
  final Color color;
  const _PinTipPainter({required this.color});

  @override
  void paint(Canvas canvas, Size size) {
    final path = Path()
      ..moveTo(0, 0)
      ..lineTo(size.width / 2, size.height)
      ..lineTo(size.width, 0)
      ..close();
    canvas.drawPath(
      path,
      Paint()
        ..color = color
        ..style = PaintingStyle.fill,
    );
  }

  @override
  bool shouldRepaint(covariant _PinTipPainter oldDelegate) =>
      oldDelegate.color != color;
}

// ─── Top Filter & Transport Controls ────────────────────────────────────────

class _QuickFilterChip extends StatelessWidget {
  final String label;
  final IconData icon;
  final bool selected;
  final Color accentColor;
  final VoidCallback onTap;

  const _QuickFilterChip({
    required this.label,
    required this.icon,
    required this.selected,
    required this.accentColor,
    required this.onTap,
  });

  @override
  Widget build(BuildContext context) {
    return Padding(
      padding: const EdgeInsets.only(right: 7),
      child: Material(
        color: selected ? accentColor : Colors.white.withValues(alpha: 0.96),
        borderRadius: BorderRadius.circular(18),
        elevation: 2,
        shadowColor: Colors.black.withValues(alpha: 0.10),
        child: InkWell(
          onTap: onTap,
          borderRadius: BorderRadius.circular(18),
          child: Container(
            padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 7),
            decoration: BoxDecoration(
              borderRadius: BorderRadius.circular(18),
              border: Border.all(
                color: selected
                    ? accentColor
                    : accentColor.withValues(alpha: 0.30),
              ),
            ),
            child: Row(
              mainAxisSize: MainAxisSize.min,
              children: [
                Icon(
                  icon,
                  size: 14,
                  color: selected ? Colors.white : accentColor,
                ),
                const SizedBox(width: 5),
                Text(
                  label,
                  style: GoogleFonts.plusJakartaSans(
                    fontSize: 11.5,
                    fontWeight: FontWeight.w700,
                    color: selected ? Colors.white : TeritoryColors.textPrimary,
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

class _QuickActionPill extends StatelessWidget {
  final String label;
  final IconData icon;
  final IconData? trailingIcon;
  final Color accentColor;
  final bool highlighted;
  final VoidCallback onTap;

  const _QuickActionPill({
    required this.label,
    required this.icon,
    this.trailingIcon,
    required this.accentColor,
    this.highlighted = false,
    required this.onTap,
  });

  @override
  Widget build(BuildContext context) {
    return Padding(
      padding: const EdgeInsets.only(right: 7),
      child: Material(
        color: highlighted ? _kMedCyanLight : Colors.white.withValues(alpha: 0.96),
        borderRadius: BorderRadius.circular(18),
        elevation: 2,
        shadowColor: Colors.black.withValues(alpha: 0.10),
        child: InkWell(
          onTap: onTap,
          borderRadius: BorderRadius.circular(18),
          child: Container(
            padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 7),
            decoration: BoxDecoration(
              borderRadius: BorderRadius.circular(18),
              border: Border.all(
                color: highlighted
                    ? accentColor
                    : accentColor.withValues(alpha: 0.28),
              ),
            ),
            child: Row(
              mainAxisSize: MainAxisSize.min,
              children: [
                Icon(icon, size: 13.5, color: accentColor),
                const SizedBox(width: 5),
                Text(
                  label,
                  style: GoogleFonts.plusJakartaSans(
                    fontSize: 11.5,
                    fontWeight: FontWeight.w700,
                    color: highlighted ? accentColor : TeritoryColors.textPrimary,
                  ),
                ),
                if (trailingIcon != null) ...[
                  const SizedBox(width: 2),
                  Icon(trailingIcon, size: 14, color: accentColor),
                ],
              ],
            ),
          ),
        ),
      ),
    );
  }
}

class _SpecialtyChip extends StatelessWidget {
  final String label;
  final IconData icon;
  final bool selected;
  final VoidCallback onTap;

  const _SpecialtyChip({
    required this.label,
    required this.icon,
    required this.selected,
    required this.onTap,
  });

  @override
  Widget build(BuildContext context) {
    return Material(
      color: selected ? _kMedCyan : Colors.white.withValues(alpha: 0.96),
      borderRadius: BorderRadius.circular(18),
      elevation: 2,
      shadowColor: Colors.black.withValues(alpha: 0.08),
      child: InkWell(
        onTap: onTap,
        borderRadius: BorderRadius.circular(18),
        child: Container(
          padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 7),
          decoration: BoxDecoration(
            borderRadius: BorderRadius.circular(18),
            border: Border.all(
              color: selected
                  ? _kMedCyan
                  : _kMedCyan.withValues(alpha: 0.25),
            ),
          ),
          child: Row(
            mainAxisSize: MainAxisSize.min,
            children: [
              Icon(
                icon,
                size: 14,
                color: selected ? Colors.white : _kMedCyan,
              ),
              const SizedBox(width: 5),
              Text(
                label,
                style: GoogleFonts.plusJakartaSans(
                  fontSize: 11.5,
                  fontWeight: selected ? FontWeight.w800 : FontWeight.w600,
                  color: selected ? Colors.white : TeritoryColors.textPrimary,
                ),
              ),
            ],
          ),
        ),
      ),
    );
  }
}

class _LiveSummaryPill extends StatelessWidget {
  final AsyncValue<List<MedFacilityModel>> clinicsAsync;
  final String searchQuery;
  final VoidCallback onRetry;
  final VoidCallback onClearSearch;

  const _LiveSummaryPill({
    required this.clinicsAsync,
    required this.searchQuery,
    required this.onRetry,
    required this.onClearSearch,
  });

  @override
  Widget build(BuildContext context) {
    final trimmed = searchQuery.trim();
    return Container(
      padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 6),
      decoration: BoxDecoration(
        color: Colors.white.withValues(alpha: 0.96),
        borderRadius: BorderRadius.circular(18),
        boxShadow: [
          BoxShadow(
            color: Colors.black.withValues(alpha: 0.08),
            blurRadius: 8,
            offset: const Offset(0, 2),
          ),
        ],
      ),
      child: clinicsAsync.when(
        loading: () => Row(
          mainAxisSize: MainAxisSize.min,
          children: [
            const SizedBox(
              width: 12,
              height: 12,
              child: CircularProgressIndicator(
                strokeWidth: 2,
                color: _kMedCyan,
              ),
            ),
            const SizedBox(width: 6),
            Flexible(
              child: Text(
                'Finding centers...',
                maxLines: 1,
                overflow: TextOverflow.ellipsis,
                style: GoogleFonts.plusJakartaSans(
                  fontSize: 11,
                  fontWeight: FontWeight.w700,
                  color: TeritoryColors.textSecondary,
                ),
              ),
            ),
          ],
        ),
        error: (err, _) => InkWell(
          onTap: onRetry,
          child: Row(
            mainAxisSize: MainAxisSize.min,
            children: [
              const Icon(
                Icons.refresh_rounded,
                size: 14,
                color: _kMedEmergencyRed,
              ),
              const SizedBox(width: 5),
              Flexible(
                child: Text(
                  err is ApiException ? 'Retry (${err.message})' : 'Tap to retry',
                  maxLines: 1,
                  overflow: TextOverflow.ellipsis,
                  style: GoogleFonts.plusJakartaSans(
                    fontSize: 11,
                    fontWeight: FontWeight.w700,
                    color: _kMedEmergencyRed,
                  ),
                ),
              ),
            ],
          ),
        ),
        data: (list) => Row(
          mainAxisSize: MainAxisSize.min,
          children: [
            const Icon(
              Icons.local_hospital_rounded,
              size: 13.5,
              color: _kMedCyan,
            ),
            const SizedBox(width: 5),
            Flexible(
              child: Text(
                '${list.length} ${list.length == 1 ? 'center' : 'centers'} nearby',
                maxLines: 1,
                overflow: TextOverflow.ellipsis,
                style: GoogleFonts.plusJakartaSans(
                  fontSize: 11,
                  fontWeight: FontWeight.w800,
                  color: TeritoryColors.textPrimary,
                ),
              ),
            ),
            if (trimmed.isNotEmpty) ...[
              const SizedBox(width: 6),
              InkWell(
                onTap: onClearSearch,
                borderRadius: BorderRadius.circular(10),
                child: Container(
                  padding: const EdgeInsets.symmetric(
                    horizontal: 6,
                    vertical: 2,
                  ),
                  decoration: BoxDecoration(
                    color: _kMedCyanLight,
                    borderRadius: BorderRadius.circular(10),
                  ),
                  child: Row(
                    mainAxisSize: MainAxisSize.min,
                    children: [
                      ConstrainedBox(
                        constraints: const BoxConstraints(maxWidth: 72),
                        child: Text(
                          trimmed,
                          maxLines: 1,
                          overflow: TextOverflow.ellipsis,
                          style: GoogleFonts.plusJakartaSans(
                            fontSize: 10,
                            fontWeight: FontWeight.w700,
                            color: _kMedCyanDark,
                          ),
                        ),
                      ),
                      const SizedBox(width: 3),
                      const Icon(
                        Icons.close_rounded,
                        size: 11,
                        color: _kMedCyanDark,
                      ),
                    ],
                  ),
                ),
              ),
            ],
          ],
        ),
      ),
    );
  }
}

class _TransportSelectorPill extends StatelessWidget {
  final MedTransportMode selected;
  final ValueChanged<MedTransportMode> onSelect;

  const _TransportSelectorPill({
    required this.selected,
    required this.onSelect,
  });

  @override
  Widget build(BuildContext context) {
    return Container(
      padding: const EdgeInsets.all(3),
      decoration: BoxDecoration(
        color: Colors.white.withValues(alpha: 0.96),
        borderRadius: BorderRadius.circular(18),
        boxShadow: [
          BoxShadow(
            color: Colors.black.withValues(alpha: 0.08),
            blurRadius: 8,
            offset: const Offset(0, 2),
          ),
        ],
      ),
      child: Row(
        mainAxisSize: MainAxisSize.min,
        children: [
          for (final mode in MedTransportMode.values)
            GestureDetector(
              onTap: () => onSelect(mode),
              behavior: HitTestBehavior.opaque,
              child: AnimatedContainer(
                duration: const Duration(milliseconds: 160),
                padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 4),
                decoration: BoxDecoration(
                  color: selected == mode ? _kMedCyan : Colors.transparent,
                  borderRadius: BorderRadius.circular(14),
                ),
                child: Row(
                  mainAxisSize: MainAxisSize.min,
                  children: [
                    Icon(
                      mode.icon,
                      size: 13.5,
                      color: selected == mode
                          ? Colors.white
                          : TeritoryColors.textSecondary,
                    ),
                    const SizedBox(width: 3),
                    Text(
                      mode.shortLabel,
                      style: GoogleFonts.plusJakartaSans(
                        fontSize: 10.5,
                        fontWeight: FontWeight.w800,
                        color: selected == mode
                            ? Colors.white
                            : TeritoryColors.textPrimary,
                      ),
                    ),
                  ],
                ),
              ),
            ),
        ],
      ),
    );
  }
}

// ─── Floating Map Buttons ───────────────────────────────────────────────────

class _MapCircleButton extends StatelessWidget {
  final IconData icon;
  final String tooltip;
  final bool isSpinning;
  final VoidCallback onTap;

  const _MapCircleButton({
    required this.icon,
    required this.tooltip,
    this.isSpinning = false,
    required this.onTap,
  });

  @override
  Widget build(BuildContext context) {
    return Tooltip(
      message: tooltip,
      child: Material(
        color: Colors.white,
        shape: const CircleBorder(),
        elevation: 4,
        shadowColor: Colors.black.withValues(alpha: 0.16),
        child: InkWell(
          onTap: onTap,
          customBorder: const CircleBorder(),
          child: SizedBox(
            width: 40,
            height: 40,
            child: Center(
              child: isSpinning
                  ? const SizedBox(
                      width: 17,
                      height: 17,
                      child: CircularProgressIndicator(
                        strokeWidth: 2,
                        color: _kMedCyan,
                      ),
                    )
                  : Icon(icon, size: 20, color: _kMedCyan),
            ),
          ),
        ),
      ),
    );
  }
}

class _PartnerActionPill extends StatelessWidget {
  final bool hasFacility;
  final VoidCallback onTap;

  const _PartnerActionPill({
    required this.hasFacility,
    required this.onTap,
  });

  @override
  Widget build(BuildContext context) {
    return Material(
      color: hasFacility ? TeritoryColors.surfaceDark : _kMedCyan,
      borderRadius: BorderRadius.circular(20),
      elevation: 4,
      shadowColor: Colors.black.withValues(alpha: 0.20),
      child: InkWell(
        onTap: onTap,
        borderRadius: BorderRadius.circular(20),
        child: Padding(
          padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 9),
          child: Row(
            mainAxisSize: MainAxisSize.min,
            children: [
              Icon(
                hasFacility
                    ? Icons.medical_information_rounded
                    : Icons.add_business_rounded,
                size: 16,
                color: Colors.white,
              ),
              const SizedBox(width: 6),
              Text(
                hasFacility ? 'Clinic Desk' : '+ Register Clinic',
                style: GoogleFonts.plusJakartaSans(
                  fontSize: 12,
                  fontWeight: FontWeight.w800,
                  color: Colors.white,
                ),
              ),
            ],
          ),
        ),
      ),
    );
  }
}

// ─── Carousel Card & Empty Banner ───────────────────────────────────────────

class _MedCarouselCard extends StatelessWidget {
  final MedFacilityModel facility;
  final MedTransportMode transport;
  final MedRouteEtaResult? routeEta;
  final bool isSelected;
  final bool isSaving;
  final VoidCallback onCardTap;
  final VoidCallback onToggleSave;
  final ValueChanged<MedSlotPreview> onSlotTap;
  final VoidCallback onTakeTokenTap;
  final VoidCallback onDetailsTap;
  final VoidCallback onCallTap;
  final VoidCallback onRouteTap;

  const _MedCarouselCard({
    required this.facility,
    required this.transport,
    required this.routeEta,
    required this.isSelected,
    required this.isSaving,
    required this.onCardTap,
    required this.onToggleSave,
    required this.onSlotTap,
    required this.onTakeTokenTap,
    required this.onDetailsTap,
    required this.onCallTap,
    required this.onRouteTap,
  });

  ({String label, Color bg, Color fg}) _statusBadge() {
    final upper = facility.consultingStatus.toUpperCase();
    if (facility.is24x7) {
      return (
        label: '24x7 Open',
        bg: const Color(0xFFECFDF5),
        fg: _kMedOpenGreen,
      );
    }
    if (upper.contains('CLOSING')) {
      return (
        label: 'Closing Soon',
        bg: const Color(0xFFFFFBEB),
        fg: const Color(0xFFB45309),
      );
    }
    if (facility.isOpenNow) {
      return (
        label: 'Open Now',
        bg: const Color(0xFFECFDF5),
        fg: _kMedOpenGreen,
      );
    }
    final nextOpens = facility.nextOpensAt?.trim();
    if (nextOpens != null && nextOpens.isNotEmpty) {
      return (
        label: 'Opens $nextOpens',
        bg: const Color(0xFFF1F5F9),
        fg: _kMedClosedSlate,
      );
    }
    return (
      label: 'Closed',
      bg: const Color(0xFFF1F5F9),
      fg: _kMedClosedSlate,
    );
  }

  String _distanceDisplay() {
    final km = (routeEta != null && routeEta!.roadDistanceKm > 0)
        ? routeEta!.roadDistanceKm
        : facility.distanceKm;
    if (km == null) return facility.distanceLabel;
    if (km < 1) return '${(km * 1000).round()} m';
    return '${km.toStringAsFixed(1)} km';
  }

  @override
  Widget build(BuildContext context) {
    final etaMin = (routeEta != null && routeEta!.durationMin > 0)
        ? routeEta!.durationMin
        : facility.etaFor(transport);
    final distText = _distanceDisplay();
    final status = _statusBadge();
    final firstDoctor = facility.doctors.firstOrNull;
    final hoursText = facility.todayHoursLabel.trim().isNotEmpty
        ? facility.todayHoursLabel.trim()
        : (facility.is24x7 ? 'Open 24 Hours' : 'Hours on inquiry');

    return Padding(
      padding: const EdgeInsets.symmetric(horizontal: 5, vertical: 3),
      child: Material(
        color: Colors.white,
        borderRadius: BorderRadius.circular(20),
        elevation: isSelected ? 8 : 4,
        shadowColor: Colors.black.withValues(alpha: isSelected ? 0.18 : 0.10),
        child: InkWell(
          onTap: onCardTap,
          borderRadius: BorderRadius.circular(20),
          child: Container(
            padding: const EdgeInsets.fromLTRB(12, 10, 12, 8),
            decoration: BoxDecoration(
              borderRadius: BorderRadius.circular(20),
              border: Border.all(
                color: isSelected
                    ? _kMedCyan.withValues(alpha: 0.65)
                    : TeritoryColors.border,
                width: isSelected ? 1.5 : 1.0,
              ),
            ),
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                // 1. Clinic Name + Verified + Specialty + Save Heart
                Row(
                  children: [
                    Container(
                      width: 24,
                      height: 24,
                      decoration: BoxDecoration(
                        color: facility.is24x7
                            ? const Color(0xFFFEF2F2)
                            : _kMedCyanLight,
                        borderRadius: BorderRadius.circular(8),
                      ),
                      child: Icon(
                        facility.primarySpecialty.icon,
                        size: 14,
                        color: facility.is24x7 ? _kMedEmergencyRed : _kMedCyan,
                      ),
                    ),
                    const SizedBox(width: 7),
                    Expanded(
                      child: Row(
                        children: [
                          Flexible(
                            child: Text(
                              facility.name,
                              maxLines: 1,
                              overflow: TextOverflow.ellipsis,
                              style: GoogleFonts.plusJakartaSans(
                                fontSize: 13.5,
                                fontWeight: FontWeight.w800,
                                color: TeritoryColors.textPrimary,
                              ),
                            ),
                          ),
                          if (facility.isVerified) ...[
                            const SizedBox(width: 4),
                            const Icon(
                              Icons.verified_rounded,
                              size: 14,
                              color: _kMedCyan,
                            ),
                          ],
                        ],
                      ),
                    ),
                    const SizedBox(width: 6),
                    Container(
                      padding: const EdgeInsets.symmetric(
                        horizontal: 7,
                        vertical: 2.5,
                      ),
                      decoration: BoxDecoration(
                        color: _kMedCyanLight,
                        borderRadius: BorderRadius.circular(8),
                      ),
                      child: Text(
                        facility.primarySpecialty.shortLabel,
                        maxLines: 1,
                        overflow: TextOverflow.ellipsis,
                        style: GoogleFonts.plusJakartaSans(
                          fontSize: 10,
                          fontWeight: FontWeight.w800,
                          color: _kMedCyanDark,
                        ),
                      ),
                    ),
                    const SizedBox(width: 4),
                    InkWell(
                      onTap: onToggleSave,
                      borderRadius: BorderRadius.circular(14),
                      child: Padding(
                        padding: const EdgeInsets.all(3),
                        child: isSaving
                            ? const SizedBox(
                                width: 16,
                                height: 16,
                                child: CircularProgressIndicator(
                                  strokeWidth: 2,
                                  color: _kMedCyan,
                                ),
                              )
                            : Icon(
                                facility.isSaved
                                    ? Icons.favorite_rounded
                                    : Icons.favorite_border_rounded,
                                size: 18,
                                color: facility.isSaved
                                    ? _kMedEmergencyRed
                                    : TeritoryColors.textMuted,
                              ),
                      ),
                    ),
                  ],
                ),
                const SizedBox(height: 4),

                // 2. Distance + Expected Reach Time ETA + Rating + Starting Fee
                Row(
                  children: [
                    Expanded(
                      child: Row(
                        children: [
                          Icon(transport.icon, size: 13.5, color: _kMedCyan),
                          const SizedBox(width: 4),
                          Flexible(
                            child: Text(
                              etaMin != null ? 'Reach in ~$etaMin min' : 'ETA --',
                              maxLines: 1,
                              overflow: TextOverflow.ellipsis,
                              style: GoogleFonts.plusJakartaSans(
                                fontSize: 11.5,
                                fontWeight: FontWeight.w800,
                                color: _kMedCyanDark,
                              ),
                            ),
                          ),
                          if (distText.isNotEmpty)
                            Text(
                              ' · $distText',
                              maxLines: 1,
                              style: GoogleFonts.plusJakartaSans(
                                fontSize: 11,
                                fontWeight: FontWeight.w600,
                                color: TeritoryColors.textSecondary,
                              ),
                            ),
                          if (facility.reviewCount > 0 ||
                              facility.rating > 0) ...[
                            const SizedBox(width: 6),
                            const Icon(
                              Icons.star_rounded,
                              size: 13,
                              color: Color(0xFFF59E0B),
                            ),
                            const SizedBox(width: 2),
                            Text(
                              facility.rating.toStringAsFixed(1),
                              style: GoogleFonts.plusJakartaSans(
                                fontSize: 11,
                                fontWeight: FontWeight.w700,
                                color: TeritoryColors.textPrimary,
                              ),
                            ),
                          ],
                        ],
                      ),
                    ),
                    const SizedBox(width: 8),
                    ConstrainedBox(
                      constraints: const BoxConstraints(maxWidth: 110),
                      child: Text(
                        facility.startingFeeLabel,
                        maxLines: 1,
                        overflow: TextOverflow.ellipsis,
                        textAlign: TextAlign.right,
                        style: GoogleFonts.plusJakartaSans(
                          fontSize: 12,
                          fontWeight: FontWeight.w800,
                          color: TeritoryColors.textPrimary,
                        ),
                      ),
                    ),
                  ],
                ),
                const SizedBox(height: 5),

                // 3. Status Pill + Consulting Hours + Primary Doctor Name
                Row(
                  children: [
                    Container(
                      padding: const EdgeInsets.symmetric(
                        horizontal: 6,
                        vertical: 2,
                      ),
                      decoration: BoxDecoration(
                        color: status.bg,
                        borderRadius: BorderRadius.circular(6),
                      ),
                      child: Text(
                        status.label,
                        style: GoogleFonts.plusJakartaSans(
                          fontSize: 9.5,
                          fontWeight: FontWeight.w800,
                          color: status.fg,
                        ),
                      ),
                    ),
                    const SizedBox(width: 6),
                    Expanded(
                      child: Text(
                        firstDoctor != null
                            ? '$hoursText · ${firstDoctor.name}'
                            : hoursText,
                        maxLines: 1,
                        overflow: TextOverflow.ellipsis,
                        style: GoogleFonts.plusJakartaSans(
                          fontSize: 11,
                          fontWeight: FontWeight.w600,
                          color: TeritoryColors.textSecondary,
                        ),
                      ),
                    ),
                  ],
                ),
                const SizedBox(height: 7),

                // 4. Inline Tappable Live Slots / Token / Lab-Pharmacy Action Row
                SizedBox(
                  height: (32.0 *
                          MediaQuery.textScalerOf(context)
                              .scale(1.0)
                              .clamp(1.0, 1.3))
                      .ceilToDouble(),
                  child: _buildLiveSlotRow(),
                ),
                const SizedBox(height: 7),

                // 5. Bottom Mini-Row: Details, Call, Route
                SizedBox(
                  height: (28.0 *
                          MediaQuery.textScalerOf(context)
                              .scale(1.0)
                              .clamp(1.0, 1.3))
                      .ceilToDouble(),
                  child: Row(
                    children: [
                      Expanded(
                        child: _MiniCardButton(
                          icon: Icons.info_outline_rounded,
                          label: 'Details',
                          color: _kMedCyanDark,
                          bg: _kMedCyanLight,
                          onTap: onDetailsTap,
                        ),
                      ),
                      const SizedBox(width: 7),
                      Expanded(
                        child: _MiniCardButton(
                          icon: Icons.call_rounded,
                          label: 'Call',
                          color: _kMedOpenGreen,
                          bg: const Color(0xFFECFDF5),
                          onTap: onCallTap,
                        ),
                      ),
                      const SizedBox(width: 7),
                      Expanded(
                        child: _MiniCardButton(
                          icon: Icons.directions_rounded,
                          label: 'Route',
                          color: _kMedTokenBlue,
                          bg: const Color(0xFFEFF6FF),
                          onTap: onRouteTap,
                        ),
                      ),
                    ],
                  ),
                ),
              ],
            ),
          ),
        ),
      ),
    );
  }

  Widget _buildLiveSlotRow() {
    if (facility.previewSlots.isNotEmpty) {
      return ListView.separated(
        scrollDirection: Axis.horizontal,
        itemCount: facility.previewSlots.length,
        separatorBuilder: (_, _) => const SizedBox(width: 6),
        itemBuilder: (context, idx) {
          final slot = facility.previewSlots[idx];
          final reachable = slot.isAvailable && slot.isReachable;
          final tooSoon = slot.isAvailable && !slot.isReachable;

          final Color bg;
          final Color border;
          final Color fg;
          if (reachable) {
            bg = const Color(0xFFECFDF5);
            border = const Color(0xFF10B981);
            fg = const Color(0xFF047857);
          } else if (tooSoon) {
            bg = const Color(0xFFFFFBEB);
            border = const Color(0xFFF59E0B);
            fg = const Color(0xFFB45309);
          } else {
            bg = const Color(0xFFF1F5F9);
            border = const Color(0xFFCBD5E1);
            fg = const Color(0xFF94A3B8);
          }

          return Material(
            color: bg,
            borderRadius: BorderRadius.circular(10),
            child: InkWell(
              onTap: slot.isAvailable ? () => onSlotTap(slot) : null,
              borderRadius: BorderRadius.circular(10),
              child: Container(
                padding: const EdgeInsets.symmetric(horizontal: 9, vertical: 6),
                decoration: BoxDecoration(
                  borderRadius: BorderRadius.circular(10),
                  border: Border.all(color: border.withValues(alpha: 0.75)),
                ),
                child: Row(
                  mainAxisSize: MainAxisSize.min,
                  children: [
                    Icon(
                      reachable
                          ? Icons.event_available_rounded
                          : (tooSoon
                              ? Icons.schedule_rounded
                              : Icons.block_rounded),
                      size: 12.5,
                      color: fg,
                    ),
                    const SizedBox(width: 4),
                    Text(
                      tooSoon ? '${slot.label} · Tight' : slot.label,
                      style: GoogleFonts.plusJakartaSans(
                        fontSize: 11,
                        fontWeight: FontWeight.w800,
                        color: fg,
                      ),
                    ),
                  ],
                ),
              ),
            ),
          );
        },
      );
    }

    final token = facility.tokenSummary;
    final hasTokenDoctor = facility.doctors.any(
      (d) =>
          d.bookingMode == MedBookingMode.tokenQueue ||
          d.bookingMode == MedBookingMode.both,
    );
    if (token != null || hasTokenDoctor) {
      final nextToken =
          token?.nextTokenNumber ?? ((token?.currentServingToken ?? 0) + 1);
      final waitMin = token?.estimatedWaitMin ?? 15;
      return Align(
        alignment: Alignment.centerLeft,
        child: Material(
          color: const Color(0xFFEFF6FF),
          borderRadius: BorderRadius.circular(10),
          child: InkWell(
            onTap: onTakeTokenTap,
            borderRadius: BorderRadius.circular(10),
            child: Container(
              padding: const EdgeInsets.symmetric(horizontal: 11, vertical: 6),
              decoration: BoxDecoration(
                borderRadius: BorderRadius.circular(10),
                border: Border.all(
                  color: _kMedTokenBlue.withValues(alpha: 0.55),
                ),
              ),
              child: Row(
                mainAxisSize: MainAxisSize.min,
                children: [
                  const Icon(
                    Icons.confirmation_number_rounded,
                    size: 14,
                    color: _kMedTokenBlue,
                  ),
                  const SizedBox(width: 6),
                  Text(
                    'Take Token #$nextToken · ~${waitMin}m wait',
                    style: GoogleFonts.plusJakartaSans(
                      fontSize: 11.5,
                      fontWeight: FontWeight.w800,
                      color: const Color(0xFF1D4ED8),
                    ),
                  ),
                ],
              ),
            ),
          ),
        ),
      );
    }

    if (facility.facilityType.isLabOrScan ||
        facility.facilityType.isPharmacy ||
        facility.facilityType.isServiceOnly) {
      return Align(
        alignment: Alignment.centerLeft,
        child: Material(
          color: _kMedCyanLight,
          borderRadius: BorderRadius.circular(10),
          child: InkWell(
            onTap: onDetailsTap,
            borderRadius: BorderRadius.circular(10),
            child: Container(
              padding: const EdgeInsets.symmetric(horizontal: 11, vertical: 6),
              decoration: BoxDecoration(
                borderRadius: BorderRadius.circular(10),
                border: Border.all(color: _kMedCyan.withValues(alpha: 0.45)),
              ),
              child: Row(
                mainAxisSize: MainAxisSize.min,
                children: [
                  Icon(
                    facility.facilityType.isPharmacy
                        ? Icons.local_pharmacy_rounded
                        : Icons.biotech_rounded,
                    size: 14,
                    color: _kMedCyanDark,
                  ),
                  const SizedBox(width: 6),
                  Text(
                    'Book Lab / Upload Rx',
                    style: GoogleFonts.plusJakartaSans(
                      fontSize: 11.5,
                      fontWeight: FontWeight.w800,
                      color: _kMedCyanDark,
                    ),
                  ),
                ],
              ),
            ),
          ),
        ),
      );
    }

    return Align(
      alignment: Alignment.centerLeft,
      child: Material(
        color: TeritoryColors.surfaceContainer,
        borderRadius: BorderRadius.circular(10),
        child: InkWell(
          onTap: onDetailsTap,
          borderRadius: BorderRadius.circular(10),
          child: Container(
            padding: const EdgeInsets.symmetric(horizontal: 11, vertical: 6),
            decoration: BoxDecoration(
              borderRadius: BorderRadius.circular(10),
              border: Border.all(color: TeritoryColors.border),
            ),
            child: Row(
              mainAxisSize: MainAxisSize.min,
              children: [
                const Icon(
                  Icons.calendar_today_rounded,
                  size: 13,
                  color: _kMedCyanDark,
                ),
                const SizedBox(width: 6),
                Text(
                  'Check Doctors & Slots',
                  style: GoogleFonts.plusJakartaSans(
                    fontSize: 11,
                    fontWeight: FontWeight.w700,
                    color: TeritoryColors.textPrimary,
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

class _MiniCardButton extends StatelessWidget {
  final IconData icon;
  final String label;
  final Color color;
  final Color bg;
  final VoidCallback onTap;

  const _MiniCardButton({
    required this.icon,
    required this.label,
    required this.color,
    required this.bg,
    required this.onTap,
  });

  @override
  Widget build(BuildContext context) {
    return Material(
      color: bg,
      borderRadius: BorderRadius.circular(9),
      child: InkWell(
        onTap: onTap,
        borderRadius: BorderRadius.circular(9),
        child: Center(
          child: Row(
            mainAxisAlignment: MainAxisAlignment.center,
            children: [
              Icon(icon, size: 13.5, color: color),
              const SizedBox(width: 4),
              Flexible(
                child: Text(
                  label,
                  maxLines: 1,
                  overflow: TextOverflow.ellipsis,
                  style: GoogleFonts.plusJakartaSans(
                    fontSize: 11,
                    fontWeight: FontWeight.w800,
                    color: color,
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

class _EmptyCarouselBanner extends StatelessWidget {
  final AsyncValue<List<MedFacilityModel>> clinicsAsync;
  final bool hasActiveFilters;
  final VoidCallback onResetFilters;
  final VoidCallback onRetry;

  const _EmptyCarouselBanner({
    required this.clinicsAsync,
    required this.hasActiveFilters,
    required this.onResetFilters,
    required this.onRetry,
  });

  @override
  Widget build(BuildContext context) {
    return Padding(
      padding: const EdgeInsets.symmetric(horizontal: 14),
      child: Container(
        height: 76,
        padding: const EdgeInsets.symmetric(horizontal: 14, vertical: 10),
        decoration: BoxDecoration(
          color: Colors.white,
          borderRadius: BorderRadius.circular(18),
          border: Border.all(color: TeritoryColors.border),
          boxShadow: [
            BoxShadow(
              color: Colors.black.withValues(alpha: 0.10),
              blurRadius: 12,
              offset: const Offset(0, 3),
            ),
          ],
        ),
        child: clinicsAsync.when(
          loading: () => Row(
            children: [
              const SizedBox(
                width: 20,
                height: 20,
                child: CircularProgressIndicator(
                  strokeWidth: 2.2,
                  color: _kMedCyan,
                ),
              ),
              const SizedBox(width: 12),
              Expanded(
                child: Text(
                  'Loading nearby medical centers & live slots...',
                  maxLines: 2,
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
          error: (err, _) => Row(
            children: [
              const Icon(
                Icons.error_outline_rounded,
                color: _kMedEmergencyRed,
                size: 22,
              ),
              const SizedBox(width: 10),
              Expanded(
                child: Text(
                  err is ApiException
                      ? err.message
                      : 'Unable to load nearby clinics.',
                  maxLines: 2,
                  overflow: TextOverflow.ellipsis,
                  style: GoogleFonts.plusJakartaSans(
                    fontSize: 12,
                    fontWeight: FontWeight.w600,
                    color: TeritoryColors.textPrimary,
                  ),
                ),
              ),
              const SizedBox(width: 8),
              FilledButton(
                onPressed: onRetry,
                style: FilledButton.styleFrom(
                  backgroundColor: _kMedCyan,
                  padding: const EdgeInsets.symmetric(horizontal: 12),
                ),
                child: const Text('Retry'),
              ),
            ],
          ),
          data: (_) => Row(
            children: [
              const Icon(
                Icons.location_searching_rounded,
                color: _kMedCyan,
                size: 22,
              ),
              const SizedBox(width: 10),
              Expanded(
                child: Text(
                  hasActiveFilters
                      ? 'No clinics match these filters nearby.'
                      : 'No centers found in this radius yet.',
                  maxLines: 2,
                  overflow: TextOverflow.ellipsis,
                  style: GoogleFonts.plusJakartaSans(
                    fontSize: 12,
                    fontWeight: FontWeight.w700,
                    color: TeritoryColors.textPrimary,
                  ),
                ),
              ),
              if (hasActiveFilters) ...[
                const SizedBox(width: 8),
                OutlinedButton(
                  onPressed: onResetFilters,
                  style: OutlinedButton.styleFrom(
                    foregroundColor: _kMedCyanDark,
                    side: const BorderSide(color: _kMedCyan),
                    padding: const EdgeInsets.symmetric(horizontal: 10),
                  ),
                  child: const Text('Reset'),
                ),
              ],
            ],
          ),
        ),
      ),
    );
  }
}

// ─── Date Tile & Symptom-Aware Search Sheet ─────────────────────────────────

class _DateOptionTile extends StatelessWidget {
  final IconData icon;
  final String title;
  final String subtitle;
  final bool selected;
  final VoidCallback onTap;

  const _DateOptionTile({
    required this.icon,
    required this.title,
    required this.subtitle,
    required this.selected,
    required this.onTap,
  });

  @override
  Widget build(BuildContext context) {
    return Material(
      color: selected ? _kMedCyanLight : TeritoryColors.surfaceContainer,
      borderRadius: BorderRadius.circular(14),
      child: InkWell(
        onTap: onTap,
        borderRadius: BorderRadius.circular(14),
        child: Container(
          padding: const EdgeInsets.symmetric(horizontal: 14, vertical: 12),
          decoration: BoxDecoration(
            borderRadius: BorderRadius.circular(14),
            border: Border.all(
              color: selected ? _kMedCyan : Colors.transparent,
              width: 1.3,
            ),
          ),
          child: Row(
            children: [
              Icon(icon, size: 20, color: selected ? _kMedCyanDark : _kMedClosedSlate),
              const SizedBox(width: 12),
              Expanded(
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Text(
                      title,
                      style: GoogleFonts.plusJakartaSans(
                        fontSize: 13.5,
                        fontWeight: FontWeight.w800,
                        color: TeritoryColors.textPrimary,
                      ),
                    ),
                    Text(
                      subtitle,
                      style: GoogleFonts.plusJakartaSans(
                        fontSize: 11.5,
                        fontWeight: FontWeight.w600,
                        color: TeritoryColors.textSecondary,
                      ),
                    ),
                  ],
                ),
              ),
              if (selected)
                const Icon(
                  Icons.check_circle_rounded,
                  size: 20,
                  color: _kMedCyan,
                ),
            ],
          ),
        ),
      ),
    );
  }
}

class _MedSearchSelection {
  final String? query;
  final MedSpecialty? specialty;

  const _MedSearchSelection({this.query, this.specialty});
}

class _MedSearchSheet extends StatefulWidget {
  final String initialQuery;

  const _MedSearchSheet({required this.initialQuery});

  @override
  State<_MedSearchSheet> createState() => _MedSearchSheetState();
}

class _MedSearchSheetState extends State<_MedSearchSheet> {
  late final TextEditingController _controller;
  String _query = '';

  static const List<({String label, MedSpecialty specialty})> _quickSymptoms = [
    (label: 'Fever / പനി', specialty: MedSpecialty.generalPhysician),
    (label: 'Ear / Throat · ഇ.എൻ.ടി', specialty: MedSpecialty.ent),
    (label: 'Toothache / പല്ല്', specialty: MedSpecialty.dental),
    (label: 'Child Care / കുട്ടി', specialty: MedSpecialty.pediatrics),
    (label: 'Blood Test / ലാബ്', specialty: MedSpecialty.diagnosticLab),
    (label: '24x7 Emergency', specialty: MedSpecialty.emergencyCare),
  ];

  @override
  void initState() {
    super.initState();
    _query = widget.initialQuery;
    _controller = TextEditingController(text: widget.initialQuery);
  }

  @override
  void dispose() {
    _controller.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    final suggestions = suggestSpecialtiesForQuery(_query);

    return Padding(
      padding: EdgeInsets.only(bottom: MediaQuery.of(context).viewInsets.bottom),
      child: Container(
        padding: const EdgeInsets.fromLTRB(20, 14, 20, 22),
        decoration: const BoxDecoration(
          color: Colors.white,
          borderRadius: BorderRadius.vertical(top: Radius.circular(24)),
        ),
        child: SafeArea(
          top: false,
          child: Column(
            mainAxisSize: MainAxisSize.min,
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Center(
                child: Container(
                  width: 40,
                  height: 4,
                  decoration: BoxDecoration(
                    color: const Color(0xFFCBD5E1),
                    borderRadius: BorderRadius.circular(2),
                  ),
                ),
              ),
              const SizedBox(height: 14),
              Text(
                'Search Clinics & Symptoms',
                style: GoogleFonts.plusJakartaSans(
                  fontSize: 17,
                  fontWeight: FontWeight.w800,
                  color: TeritoryColors.textPrimary,
                ),
              ),
              const SizedBox(height: 4),
              Text(
                'Type clinic name, doctor, or symptom (e.g. fever, earache, പനി, ചെവി)',
                style: GoogleFonts.plusJakartaSans(
                  fontSize: 12,
                  color: TeritoryColors.textSecondary,
                ),
              ),
              const SizedBox(height: 12),
              TextField(
                controller: _controller,
                autofocus: true,
                textInputAction: TextInputAction.search,
                onChanged: (val) => setState(() => _query = val),
                onSubmitted: (val) => Navigator.of(context).pop(
                  _MedSearchSelection(query: val.trim()),
                ),
                decoration: InputDecoration(
                  hintText: 'Search clinics, ENT, dental, symptoms...',
                  prefixIcon: const Icon(Icons.search_rounded, color: _kMedCyan),
                  suffixIcon: _query.isNotEmpty
                      ? IconButton(
                          icon: const Icon(Icons.clear_rounded),
                          onPressed: () {
                            _controller.clear();
                            setState(() => _query = '');
                          },
                        )
                      : null,
                  filled: true,
                  fillColor: _kMedCyanLight,
                  border: OutlineInputBorder(
                    borderRadius: BorderRadius.circular(14),
                    borderSide: BorderSide.none,
                  ),
                ),
              ),
              const SizedBox(height: 12),
              if (suggestions.isNotEmpty) ...[
                Text(
                  'Suggested Specialties for "${_query.trim()}"',
                  style: GoogleFonts.plusJakartaSans(
                    fontSize: 11.5,
                    fontWeight: FontWeight.w800,
                    color: _kMedCyanDark,
                  ),
                ),
                const SizedBox(height: 8),
                Wrap(
                  spacing: 8,
                  runSpacing: 8,
                  children: [
                    for (final spec in suggestions)
                      ActionChip(
                        avatar: Icon(spec.icon, size: 16, color: _kMedCyan),
                        label: Text(spec.bilingualLabel),
                        backgroundColor: _kMedCyanLight,
                        side: BorderSide(color: _kMedCyan.withValues(alpha: 0.35)),
                        labelStyle: GoogleFonts.plusJakartaSans(
                          fontSize: 11.5,
                          fontWeight: FontWeight.w700,
                          color: _kMedCyanDark,
                        ),
                        onPressed: () => Navigator.of(context).pop(
                          _MedSearchSelection(specialty: spec),
                        ),
                      ),
                  ],
                ),
                const SizedBox(height: 14),
              ] else ...[
                Text(
                  'Quick Symptom Picks',
                  style: GoogleFonts.plusJakartaSans(
                    fontSize: 11.5,
                    fontWeight: FontWeight.w700,
                    color: TeritoryColors.textSecondary,
                  ),
                ),
                const SizedBox(height: 8),
                Wrap(
                  spacing: 8,
                  runSpacing: 8,
                  children: [
                    for (final item in _quickSymptoms)
                      ActionChip(
                        avatar: Icon(
                          item.specialty.icon,
                          size: 15,
                          color: _kMedCyan,
                        ),
                        label: Text(item.label),
                        backgroundColor: TeritoryColors.surfaceContainer,
                        side: const BorderSide(color: TeritoryColors.border),
                        labelStyle: GoogleFonts.plusJakartaSans(
                          fontSize: 11.5,
                          fontWeight: FontWeight.w700,
                          color: TeritoryColors.textPrimary,
                        ),
                        onPressed: () => Navigator.of(context).pop(
                          _MedSearchSelection(specialty: item.specialty),
                        ),
                      ),
                  ],
                ),
                const SizedBox(height: 14),
              ],
              Row(
                children: [
                  Expanded(
                    child: OutlinedButton(
                      onPressed: () => Navigator.of(context).pop(
                        const _MedSearchSelection(query: ''),
                      ),
                      child: const Text('Clear'),
                    ),
                  ),
                  const SizedBox(width: 12),
                  Expanded(
                    flex: 2,
                    child: FilledButton(
                      style: FilledButton.styleFrom(
                        backgroundColor: _kMedCyan,
                      ),
                      onPressed: () => Navigator.of(context).pop(
                        _MedSearchSelection(query: _controller.text.trim()),
                      ),
                      child: const Text('Search Clinics'),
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
