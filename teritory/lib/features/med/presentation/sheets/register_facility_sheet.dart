import 'dart:io';

import 'package:cached_network_image/cached_network_image.dart';
import 'package:flutter/material.dart';
import 'package:flutter/services.dart';
import 'package:flutter_map/flutter_map.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:google_fonts/google_fonts.dart';
import 'package:image_picker/image_picker.dart';
import 'package:latlong2/latlong.dart';

import '../../../../core/config/app_config.dart';
import '../../../../core/providers/location_provider.dart';
import '../../../../core/services/api_service.dart';
import '../../../../core/services/location_service.dart';
import '../../../../core/theme/mode_theme.dart';
import '../../../../core/theme/teritory_theme.dart';
import '../../application/med_provider.dart';
import '../../data/med_models.dart';
import '../../data/med_repository.dart';
import '../../data/symptom_specialty_map.dart';

/// Guided multi-step sheet for registering a new Teritory Med facility
/// (Clinic, Lab, Scan Center, Pharmacy, AYUSH, Home Care, Equipment) or
/// updating an existing facility profile.
class RegisterFacilitySheet extends ConsumerStatefulWidget {
  const RegisterFacilitySheet({
    super.key,
    this.existingFacility,
    this.initialCenter,
  });

  final MedFacilityModel? existingFacility;
  final LatLng? initialCenter;

  static Future<MedFacilityModel?> show(
    BuildContext context, {
    MedFacilityModel? existingFacility,
    LatLng? initialCenter,
  }) {
    HapticFeedback.mediumImpact();
    return showModalBottomSheet<MedFacilityModel?>(
      context: context,
      isScrollControlled: true,
      useSafeArea: true,
      backgroundColor: Colors.transparent,
      builder: (_) => RegisterFacilitySheet(
        existingFacility: existingFacility,
        initialCenter: initialCenter,
      ),
    );
  }

  @override
  ConsumerState<RegisterFacilitySheet> createState() =>
      _RegisterFacilitySheetState();
}

class _RegisterFacilitySheetState extends ConsumerState<RegisterFacilitySheet> {
  static const List<({String code, String label, IconData icon})> _amenityOptions = [
    (code: 'UPI', label: 'UPI Accepted', icon: Icons.qr_code_2_rounded),
    (code: 'PARKING', label: 'Parking', icon: Icons.local_parking_rounded),
    (code: 'WHEELCHAIR', label: 'Wheelchair', icon: Icons.accessible_rounded),
    (code: 'AC', label: 'AC Waiting', icon: Icons.ac_unit_rounded),
    (code: 'LAB_ATTACHED', label: 'Lab Attached', icon: Icons.biotech_rounded),
    (
      code: 'PHARMACY_ATTACHED',
      label: 'Pharmacy Attached',
      icon: Icons.local_pharmacy_rounded,
    ),
  ];

  static const List<int> _slotDurations = [10, 15, 20, 30];

  final _step1FormKey = GlobalKey<FormState>();
  final _step2FormKey = GlobalKey<FormState>();
  final _step3FormKey = GlobalKey<FormState>();

  final _nameCtrl = TextEditingController();
  final _descriptionCtrl = TextEditingController();
  final _localityCtrl = TextEditingController();
  final _districtCtrl = TextEditingController();
  final _addressCtrl = TextEditingController();
  final _phoneCtrl = TextEditingController();
  final _whatsappCtrl = TextEditingController();
  final _regNoCtrl = TextEditingController();
  final _specialtySearchCtrl = TextEditingController();

  final _docNameCtrl = TextEditingController();
  final _docQualificationCtrl = TextEditingController();
  final _docFeeCtrl = TextEditingController();

  final MapController _mapController = MapController();

  int _currentStep = 0;

  // Step 1 state
  late MedFacilityType _facilityType;
  late MedSpecialty _primarySpecialty;
  late Set<MedSpecialty> _selectedSpecialties;

  // Step 2 state
  late LatLng _selectedPin;
  final List<_PhotoEntry> _photos = [];
  late Set<String> _amenities;
  bool _is24x7 = false;
  bool _emergencySupported = false;
  bool _homeVisitSupported = false;
  bool _uploadingPhoto = false;
  bool _locatingGps = false;

  // Step 3 state (Primary doctor & schedule)
  late MedSpecialty _doctorSpecialty;
  MedBookingMode _bookingMode = MedBookingMode.timeSlot;
  int _slotDurationMin = 15;
  bool _allDays = false; // false = Mon-Sat (1..6), true = All Days (0..6)
  bool _morningEnabled = true;
  TimeOfDay _morningStart = const TimeOfDay(hour: 9, minute: 30);
  TimeOfDay _morningEnd = const TimeOfDay(hour: 13, minute: 0);
  bool _eveningEnabled = true;
  TimeOfDay _eveningStart = const TimeOfDay(hour: 16, minute: 30);
  TimeOfDay _eveningEnd = const TimeOfDay(hour: 20, minute: 30);
  bool _step3Edited = false;

  bool _isSubmitting = false;
  String? _errorBanner;

  Color get _primary => TeritoryModeTheme.med.primary;
  Color get _primaryLight => TeritoryModeTheme.med.primaryLight;
  Color get _primaryDark => TeritoryModeTheme.med.primaryDark;

  bool get _isEditing => widget.existingFacility != null;

  bool get _showDoctorStep {
    if (!_isEditing) return true;
    return !_facilityType.isServiceOnly ||
        widget.existingFacility!.doctors.isNotEmpty;
  }

  int get _totalSteps => _showDoctorStep ? 3 : 2;

  @override
  void initState() {
    super.initState();
    final existing = widget.existingFacility;
    if (existing != null) {
      _nameCtrl.text = existing.name;
      _descriptionCtrl.text = existing.description;
      _localityCtrl.text = existing.locality;
      _districtCtrl.text = existing.district;
      _addressCtrl.text = existing.address;
      _phoneCtrl.text = existing.phone ?? '';
      _whatsappCtrl.text = existing.whatsappPhone ?? '';
      _regNoCtrl.text = existing.registrationNo ?? '';

      _facilityType = existing.facilityType;
      _primarySpecialty = existing.primarySpecialty;
      _selectedSpecialties = {
        existing.primarySpecialty,
        ...existing.specialties,
      };
      _selectedPin = LatLng(existing.lat, existing.lng);
      for (final url in existing.photos) {
        if (url.trim().isNotEmpty) {
          _photos.add(_PhotoEntry(remoteUrl: url));
        }
      }
      _amenities = existing.amenities.map((e) => e.toUpperCase()).toSet();
      _is24x7 = existing.is24x7;
      _emergencySupported = existing.emergencySupported;
      _homeVisitSupported = existing.homeVisitSupported;

      if (existing.doctors.isNotEmpty) {
        final doc = existing.doctors.first;
        _docNameCtrl.text = doc.name;
        _docQualificationCtrl.text = doc.qualification;
        _docFeeCtrl.text = doc.consultationFee.round().toString();
        _doctorSpecialty = doc.specialty;
        _bookingMode = doc.bookingMode;
        _slotDurationMin = _slotDurations.contains(doc.slotDurationMin)
            ? doc.slotDurationMin
            : 15;
        _hydrateScheduleFromDoctor(doc);
      } else {
        _doctorSpecialty = existing.primarySpecialty;
        _docQualificationCtrl.text = 'MBBS';
        _docFeeCtrl.text = '300';
      }
    } else {
      _facilityType = MedFacilityType.clinic;
      _primarySpecialty = MedSpecialty.generalPhysician;
      _selectedSpecialties = {MedSpecialty.generalPhysician};

      final liveLoc = ref.read(mapLocationProvider).valueOrNull?.coordinates;
      _selectedPin = widget.initialCenter ??
          liveLoc ??
          const LatLng(MapLocation.fallbackLat, MapLocation.fallbackLng);
      _amenities = {'UPI'};
      _doctorSpecialty = MedSpecialty.generalPhysician;
      _docQualificationCtrl.text = 'MBBS';
      _docFeeCtrl.text = '300';
    }
  }

  void _hydrateScheduleFromDoctor(MedDoctorModel doc) {
    final activeRules = doc.schedules.where((r) => r.isActive).toList();
    if (activeRules.isEmpty) return;

    _allDays = activeRules.any((r) => r.dayOfWeek == 0);
    final morningRule = activeRules.where(
      (r) => r.session == MedSessionPeriod.morning,
    );
    final eveningRule = activeRules.where(
      (r) => r.session == MedSessionPeriod.evening ||
          r.session == MedSessionPeriod.afternoon,
    );

    if (morningRule.isNotEmpty) {
      _morningEnabled = true;
      _morningStart = _parseTimeOfDay(morningRule.first.startTime) ?? _morningStart;
      _morningEnd = _parseTimeOfDay(morningRule.first.endTime) ?? _morningEnd;
    } else {
      _morningEnabled = false;
    }

    if (eveningRule.isNotEmpty) {
      _eveningEnabled = true;
      _eveningStart = _parseTimeOfDay(eveningRule.first.startTime) ?? _eveningStart;
      _eveningEnd = _parseTimeOfDay(eveningRule.first.endTime) ?? _eveningEnd;
    } else {
      _eveningEnabled = false;
    }
  }

  @override
  void dispose() {
    _mapController.dispose();
    _nameCtrl.dispose();
    _descriptionCtrl.dispose();
    _localityCtrl.dispose();
    _districtCtrl.dispose();
    _addressCtrl.dispose();
    _phoneCtrl.dispose();
    _whatsappCtrl.dispose();
    _regNoCtrl.dispose();
    _specialtySearchCtrl.dispose();
    _docNameCtrl.dispose();
    _docQualificationCtrl.dispose();
    _docFeeCtrl.dispose();
    super.dispose();
  }

  static TimeOfDay? _parseTimeOfDay(String raw) {
    final match = RegExp(r'^(\d{1,2}):(\d{2})$').firstMatch(raw.trim());
    if (match == null) return null;
    final h = int.tryParse(match.group(1)!);
    final m = int.tryParse(match.group(2)!);
    if (h == null || m == null || h < 0 || h > 23 || m < 0 || m > 59) {
      return null;
    }
    return TimeOfDay(hour: h, minute: m);
  }

  static String _formatHHmm(TimeOfDay t) =>
      '${t.hour.toString().padLeft(2, '0')}:${t.minute.toString().padLeft(2, '0')}';

  static String _format12h(TimeOfDay t) {
    final period = t.hour >= 12 ? 'PM' : 'AM';
    final h12 = t.hour % 12 == 0 ? 12 : t.hour % 12;
    return '$h12:${t.minute.toString().padLeft(2, '0')} $period';
  }

  static int _toMinutes(TimeOfDay t) => t.hour * 60 + t.minute;

  String _facilityTypeLabel(MedFacilityType type) => switch (type) {
        MedFacilityType.clinic => 'Clinic',
        MedFacilityType.polyclinic => 'Polyclinic',
        MedFacilityType.dentalClinic => 'Dental',
        MedFacilityType.eyeCare => 'Eye',
        MedFacilityType.ayushCenter => 'AYUSH',
        MedFacilityType.diagnosticLab => 'Diagnostic Lab',
        MedFacilityType.scanCenter => 'Scan Center',
        MedFacilityType.pharmacy => 'Pharmacy',
        MedFacilityType.emergencyCenter => 'Emergency',
        MedFacilityType.veterinaryClinic => 'Vet',
        MedFacilityType.homeCareAgency => 'Home Care',
        MedFacilityType.medicalEquipment => 'Equipment',
      };

  MedSpecialty _defaultSpecialtyForType(MedFacilityType type) => switch (type) {
        MedFacilityType.dentalClinic => MedSpecialty.dental,
        MedFacilityType.eyeCare => MedSpecialty.ophthalmology,
        MedFacilityType.ayushCenter => MedSpecialty.ayurveda,
        MedFacilityType.diagnosticLab => MedSpecialty.diagnosticLab,
        MedFacilityType.scanCenter => MedSpecialty.scanImaging,
        MedFacilityType.pharmacy => MedSpecialty.pharmacy,
        MedFacilityType.emergencyCenter => MedSpecialty.emergencyCare,
        MedFacilityType.veterinaryClinic => MedSpecialty.veterinary,
        MedFacilityType.homeCareAgency => MedSpecialty.homeCare,
        MedFacilityType.medicalEquipment => MedSpecialty.homeCare,
        MedFacilityType.clinic ||
        MedFacilityType.polyclinic =>
          MedSpecialty.generalPhysician,
      };

  void _onSelectFacilityType(MedFacilityType type) {
    setState(() {
      _facilityType = type;
      if (!_isEditing) {
        final suggested = _defaultSpecialtyForType(type);
        _primarySpecialty = suggested;
        _doctorSpecialty = suggested;
        _selectedSpecialties = {suggested};
        if (type == MedFacilityType.emergencyCenter) {
          _is24x7 = true;
          _emergencySupported = true;
        }
        if (type == MedFacilityType.diagnosticLab ||
            type == MedFacilityType.homeCareAgency) {
          _homeVisitSupported = true;
        }
      }
      if (_currentStep >= _totalSteps) {
        _currentStep = _totalSteps - 1;
      }
    });
  }

  Future<void> _useCurrentGps() async {
    setState(() => _locatingGps = true);
    try {
      final live = ref.read(mapLocationProvider).valueOrNull;
      if (live != null && live.isDeviceLocation) {
        _movePin(live.coordinates);
        return;
      }
      final last = await LocationService.instance.lastKnown();
      if (!mounted) return;
      if (last != null) {
        _movePin(last.coordinates);
      } else {
        ref.invalidate(mapLocationProvider);
        _showSnack('GPS fix unavailable right now. Tap on the map to pin.');
      }
    } finally {
      if (mounted) setState(() => _locatingGps = false);
    }
  }

  void _movePin(LatLng point) {
    setState(() => _selectedPin = point);
    try {
      _mapController.move(point, 15.5);
    } catch (_) {}
  }

  Future<void> _pickPhoto(ImageSource source) async {
    if (_photos.length >= 6) {
      _showSnack('Maximum 6 photos allowed.', error: true);
      return;
    }
    try {
      final picker = ImagePicker();
      final picked = await picker.pickImage(
        source: source,
        maxWidth: 1600,
        maxHeight: 1600,
        imageQuality: 85,
      );
      if (picked == null) return;

      final draft = _PhotoEntry(localPath: picked.path, isUploading: true);
      setState(() {
        _photos.add(draft);
        _uploadingPhoto = true;
      });

      final url = await MedRepository.instance.uploadMedFile(picked.path);
      if (!mounted) return;
      setState(() {
        final idx = _photos.indexOf(draft);
        if (idx != -1) {
          _photos[idx] = _PhotoEntry(
            localPath: picked.path,
            remoteUrl: url,
            isUploading: false,
          );
        }
        _uploadingPhoto = _photos.any((p) => p.isUploading);
      });
    } on ApiException catch (e) {
      if (!mounted) return;
      setState(() {
        _photos.removeWhere((p) => p.isUploading && p.remoteUrl == null);
        _uploadingPhoto = false;
      });
      _showSnack(e.message, error: true);
    } catch (_) {
      if (!mounted) return;
      setState(() {
        _photos.removeWhere((p) => p.isUploading && p.remoteUrl == null);
        _uploadingPhoto = false;
      });
      _showSnack('Could not upload photo. Please try again.', error: true);
    }
  }

  Future<void> _pickScheduleTime({
    required TimeOfDay initial,
    required ValueChanged<TimeOfDay> onPicked,
  }) async {
    final picked = await showTimePicker(
      context: context,
      initialTime: initial,
      builder: (ctx, child) => Theme(
        data: Theme.of(ctx).copyWith(
          colorScheme: Theme.of(ctx).colorScheme.copyWith(primary: _primary),
        ),
        child: child ?? const SizedBox.shrink(),
      ),
    );
    if (picked != null && mounted) {
      setState(() {
        onPicked(picked);
        _step3Edited = true;
      });
    }
  }

  List<MedScheduleRuleModel> _buildScheduleRules() {
    if (_is24x7 && !_morningEnabled && !_eveningEnabled) {
      return [
        for (int day = 0; day <= 6; day++)
          MedScheduleRuleModel(
            dayOfWeek: day,
            session: MedSessionPeriod.morning,
            startTime: '00:00',
            endTime: '23:59',
            slotDurationMin: _slotDurationMin,
            maxTokens: 80,
          ),
      ];
    }

    final days = _allDays ? [0, 1, 2, 3, 4, 5, 6] : [1, 2, 3, 4, 5, 6];
    final rules = <MedScheduleRuleModel>[];
    for (final day in days) {
      if (_morningEnabled) {
        rules.add(
          MedScheduleRuleModel(
            dayOfWeek: day,
            session: MedSessionPeriod.morning,
            startTime: _formatHHmm(_morningStart),
            endTime: _formatHHmm(_morningEnd),
            slotDurationMin: _slotDurationMin,
            maxTokens: 30,
          ),
        );
      }
      if (_eveningEnabled) {
        rules.add(
          MedScheduleRuleModel(
            dayOfWeek: day,
            session: MedSessionPeriod.evening,
            startTime: _formatHHmm(_eveningStart),
            endTime: _formatHHmm(_eveningEnd),
            slotDurationMin: _slotDurationMin,
            maxTokens: 30,
          ),
        );
      }
    }
    return rules;
  }

  String? _validateScheduleTimes() {
    if (!_is24x7 && !_morningEnabled && !_eveningEnabled) {
      return 'Enable at least Morning or Evening consulting hours.';
    }
    if (_morningEnabled &&
        _toMinutes(_morningEnd) <= _toMinutes(_morningStart)) {
      return 'Morning end time must be after start time.';
    }
    if (_eveningEnabled &&
        _toMinutes(_eveningEnd) <= _toMinutes(_eveningStart)) {
      return 'Evening end time must be after start time.';
    }
    return null;
  }

  bool _validateStepAt(int step) {
    if (step == 0) {
      return _step1FormKey.currentState?.validate() ?? true;
    }
    if (step == 1) {
      if (_uploadingPhoto) {
        setState(
          () => _errorBanner = 'Please wait for photo uploads to finish.',
        );
        return false;
      }
      return _step2FormKey.currentState?.validate() ?? true;
    }
    if (step == 2) {
      final formOk = _step3FormKey.currentState?.validate() ?? true;
      if (!formOk) return false;
      final schedErr = _validateScheduleTimes();
      if (schedErr != null) {
        setState(() => _errorBanner = schedErr);
        return false;
      }
      return true;
    }
    return true;
  }

  bool _validateCurrentStep() {
    setState(() => _errorBanner = null);
    return _validateStepAt(_currentStep);
  }

  bool _validateAllSteps() {
    setState(() => _errorBanner = null);
    for (int step = 0; step < _totalSteps; step++) {
      if (!_validateStepAt(step)) {
        setState(() => _currentStep = step);
        return false;
      }
    }
    return true;
  }

  void _goNext() {
    if (!_validateCurrentStep()) return;
    if (_currentStep < _totalSteps - 1) {
      setState(() => _currentStep += 1);
    } else {
      _submit();
    }
  }

  Future<void> _submit() async {
    if (_isSubmitting || _uploadingPhoto) return;
    if (!_validateAllSteps()) return;

    setState(() {
      _isSubmitting = true;
      _errorBanner = null;
    });

    final uploadedUrls = _photos
        .map((p) => p.remoteUrl)
        .whereType<String>()
        .where((u) => u.trim().isNotEmpty)
        .toList();

    final specialties = <MedSpecialty>{
      _primarySpecialty,
      ..._selectedSpecialties,
    }.toList();

    try {
      final notifier = ref.read(myMedFacilityProvider.notifier);
      MedFacilityModel result;

      if (_isEditing) {
        result = await notifier.updateFacility(
          name: _nameCtrl.text.trim(),
          facilityType: _facilityType,
          primarySpecialty: _primarySpecialty,
          specialties: specialties,
          registrationNo: _regNoCtrl.text.trim(),
          description: _descriptionCtrl.text.trim(),
          address: _addressCtrl.text.trim(),
          locality: _localityCtrl.text.trim(),
          district: _districtCtrl.text.trim(),
          lat: _selectedPin.latitude,
          lng: _selectedPin.longitude,
          phone: _phoneCtrl.text.trim(),
          whatsappPhone: _whatsappCtrl.text.trim(),
          photos: uploadedUrls,
          amenities: _amenities.toList(),
          is24x7: _is24x7,
          emergencySupported: _emergencySupported,
          homeVisitSupported: _homeVisitSupported,
        );

        if (_showDoctorStep) {
          final rules = _buildScheduleRules();
          if (widget.existingFacility!.doctors.isNotEmpty && _step3Edited) {
            await notifier.updateDoctorSchedules(
              widget.existingFacility!.doctors.first.id,
              rules,
            );
            result = ref.read(myMedFacilityProvider).valueOrNull ?? result;
          } else if (widget.existingFacility!.doctors.isEmpty &&
              _docNameCtrl.text.trim().isNotEmpty) {
            final parsedFee =
                double.tryParse(_docFeeCtrl.text.trim()) ?? 300.0;
            final doc = await notifier.addDoctor(
              name: _docNameCtrl.text.trim(),
              qualification: _docQualificationCtrl.text.trim().isNotEmpty
                  ? _docQualificationCtrl.text.trim()
                  : 'MBBS',
              specialty: _doctorSpecialty,
              consultationFee: parsedFee,
              bookingMode: _bookingMode,
              slotDurationMin: _slotDurationMin,
            );
            if (rules.isNotEmpty) {
              await notifier.updateDoctorSchedules(doc.id, rules);
            }
            result = ref.read(myMedFacilityProvider).valueOrNull ?? result;
          }
        }
      } else {
        final fee = double.tryParse(_docFeeCtrl.text.trim()) ?? 300.0;
        final rules = _buildScheduleRules();
        final docName = _docNameCtrl.text.trim();
        result = await notifier.registerFacility(
          name: _nameCtrl.text.trim(),
          facilityType: _facilityType,
          primarySpecialty: _primarySpecialty,
          specialties: specialties,
          registrationNo: _regNoCtrl.text.trim().isNotEmpty
              ? _regNoCtrl.text.trim()
              : null,
          description: _descriptionCtrl.text.trim(),
          address: _addressCtrl.text.trim(),
          locality: _localityCtrl.text.trim(),
          district: _districtCtrl.text.trim(),
          lat: _selectedPin.latitude,
          lng: _selectedPin.longitude,
          phone: _phoneCtrl.text.trim().isNotEmpty ? _phoneCtrl.text.trim() : null,
          whatsappPhone: _whatsappCtrl.text.trim().isNotEmpty
              ? _whatsappCtrl.text.trim()
              : null,
          photos: uploadedUrls,
          amenities: _amenities.toList(),
          is24x7: _is24x7,
          emergencySupported: _emergencySupported,
          homeVisitSupported: _homeVisitSupported,
          doctorName: docName.isNotEmpty ? docName : null,
          doctorQualification: _docQualificationCtrl.text.trim().isNotEmpty
              ? _docQualificationCtrl.text.trim()
              : 'MBBS',
          doctorSpecialty: _doctorSpecialty,
          consultationFee: fee,
          bookingMode: _bookingMode,
          slotDurationMin: _slotDurationMin,
          schedules: rules,
        );
      }

      if (!mounted) return;
      _showSnack(
        _isEditing
            ? 'Facility profile updated!'
            : '${result.name} registered on Teritory Med!',
      );
      Navigator.of(context).pop(result);
    } on ApiException catch (e) {
      if (!mounted) return;
      setState(() {
        _isSubmitting = false;
        _errorBanner = e.message;
      });
      _showSnack(e.message, error: true);
    } catch (_) {
      if (!mounted) return;
      const fallback = 'Could not save facility. Please verify details and retry.';
      setState(() {
        _isSubmitting = false;
        _errorBanner = fallback;
      });
      _showSnack(fallback, error: true);
    }
  }

  void _showSnack(String message, {bool error = false}) {
    if (!mounted) return;
    ScaffoldMessenger.of(context).showSnackBar(
      SnackBar(
        content: Text(message),
        backgroundColor: error ? TeritoryColors.expiredRed : _primaryDark,
        behavior: SnackBarBehavior.floating,
      ),
    );
  }

  Future<void> _openPrimarySpecialtyPicker() async {
    _specialtySearchCtrl.clear();
    final picked = await showModalBottomSheet<MedSpecialty>(
      context: context,
      isScrollControlled: true,
      useSafeArea: true,
      backgroundColor: Colors.transparent,
      builder: (ctx) {
        return StatefulBuilder(
          builder: (ctx, setModalState) {
            final q = _specialtySearchCtrl.text.trim().toLowerCase();
            final filtered = MedSpecialty.values.where((spec) {
              if (q.isEmpty) return true;
              return spec.englishName.toLowerCase().contains(q) ||
                  spec.shortLabel.toLowerCase().contains(q) ||
                  spec.malayalamName.toLowerCase().contains(q);
            }).toList();

            return Container(
              height: MediaQuery.of(ctx).size.height * 0.72,
              decoration: const BoxDecoration(
                color: Colors.white,
                borderRadius: BorderRadius.vertical(top: Radius.circular(24)),
              ),
              child: Column(
                children: [
                  const SizedBox(height: 10),
                  Container(
                    width: 40,
                    height: 4,
                    decoration: BoxDecoration(
                      color: TeritoryColors.border,
                      borderRadius: BorderRadius.circular(4),
                    ),
                  ),
                  Padding(
                    padding: const EdgeInsets.fromLTRB(20, 14, 20, 10),
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        Text(
                          'Select Primary Specialty',
                          style: GoogleFonts.plusJakartaSans(
                            fontSize: 16,
                            fontWeight: FontWeight.w800,
                            color: TeritoryColors.textPrimary,
                          ),
                        ),
                        const SizedBox(height: 10),
                        TextField(
                          controller: _specialtySearchCtrl,
                          onChanged: (_) => setModalState(() {}),
                          decoration: InputDecoration(
                            hintText: 'Search specialty (e.g. ENT, Dental, Skin)...',
                            prefixIcon: Icon(Icons.search_rounded, color: _primary),
                            filled: true,
                            fillColor: TeritoryColors.surfaceContainer,
                            isDense: true,
                            border: OutlineInputBorder(
                              borderRadius: BorderRadius.circular(14),
                              borderSide: BorderSide.none,
                            ),
                          ),
                        ),
                      ],
                    ),
                  ),
                  Expanded(
                    child: ListView.separated(
                      padding: const EdgeInsets.fromLTRB(16, 4, 16, 20),
                      itemCount: filtered.length,
                      separatorBuilder: (_, _) => const SizedBox(height: 4),
                      itemBuilder: (_, idx) {
                        final spec = filtered[idx];
                        final selected = spec == _primarySpecialty;
                        return ListTile(
                          shape: RoundedRectangleBorder(
                            borderRadius: BorderRadius.circular(12),
                          ),
                          tileColor: selected ? _primaryLight : null,
                          leading: Container(
                            width: 38,
                            height: 38,
                            decoration: BoxDecoration(
                              color: selected
                                  ? _primary.withValues(alpha: 0.16)
                                  : TeritoryColors.surfaceContainer,
                              borderRadius: BorderRadius.circular(10),
                            ),
                            child: Icon(
                              spec.icon,
                              size: 20,
                              color: selected ? _primaryDark : _primary,
                            ),
                          ),
                          title: Text(
                            spec.englishName,
                            style: GoogleFonts.plusJakartaSans(
                              fontSize: 14,
                              fontWeight: FontWeight.w700,
                              color: TeritoryColors.textPrimary,
                            ),
                          ),
                          subtitle: Text(
                            spec.malayalamName,
                            style: GoogleFonts.plusJakartaSans(
                              fontSize: 11.5,
                              color: TeritoryColors.textSecondary,
                            ),
                          ),
                          trailing: selected
                              ? Icon(Icons.check_circle_rounded, color: _primary)
                              : null,
                          onTap: () => Navigator.of(ctx).pop(spec),
                        );
                      },
                    ),
                  ),
                ],
              ),
            );
          },
        );
      },
    );

    if (picked != null && mounted) {
      setState(() {
        _primarySpecialty = picked;
        _selectedSpecialties.add(picked);
        if (!_isEditing) {
          _doctorSpecialty = picked;
        }
      });
    }
  }

  @override
  Widget build(BuildContext context) {
    final bottomInset = MediaQuery.of(context).viewInsets.bottom;
    final height = MediaQuery.of(context).size.height * 0.92;

    return Padding(
      padding: EdgeInsets.only(bottom: bottomInset),
      child: Container(
        height: height,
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
            _buildHeader(context),
            _buildStepperHeader(),
            const Divider(height: 1, color: TeritoryColors.border),
            Expanded(
              child: IndexedStack(
                index: _currentStep.clamp(0, _totalSteps - 1),
                children: [
                  _buildStep1Identity(),
                  _buildStep2LocationAndMedia(),
                  if (_showDoctorStep) _buildStep3DoctorAndHours(),
                ],
              ),
            ),
            if (_errorBanner != null) _buildErrorStrip(_errorBanner!),
            _buildFooter(),
          ],
        ),
      ),
    );
  }

  Widget _buildHeader(BuildContext context) {
    return Padding(
      padding: const EdgeInsets.fromLTRB(20, 12, 16, 10),
      child: Row(
        children: [
          Container(
            width: 42,
            height: 42,
            decoration: BoxDecoration(
              color: _primaryLight,
              borderRadius: BorderRadius.circular(13),
            ),
            child: Icon(
              _isEditing ? Icons.edit_location_alt_rounded : Icons.add_business_rounded,
              color: _primary,
              size: 22,
            ),
          ),
          const SizedBox(width: 12),
          Expanded(
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Text(
                  _isEditing
                      ? 'Update Medical Facility'
                      : 'Register Clinic / Lab / Pharmacy',
                  maxLines: 1,
                  overflow: TextOverflow.ellipsis,
                  style: GoogleFonts.plusJakartaSans(
                    fontSize: 16.5,
                    fontWeight: FontWeight.w800,
                    color: TeritoryColors.textPrimary,
                  ),
                ),
                Text(
                  _isEditing
                      ? 'Keep hours, services, and pin accurate for patients'
                      : 'Go live on Teritory Med with slots, tokens & Rx orders',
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
          IconButton(
            onPressed: () => Navigator.of(context).pop(),
            icon: const Icon(Icons.close_rounded),
            color: TeritoryColors.textSecondary,
            tooltip: 'Close',
          ),
        ],
      ),
    );
  }

  Widget _buildStepperHeader() {
    final labels = [
      '1. Facility',
      '2. Map & Info',
      if (_showDoctorStep) '3. Doctor & Hours',
    ];

    return Padding(
      padding: const EdgeInsets.fromLTRB(20, 2, 20, 12),
      child: Row(
        children: [
          for (int i = 0; i < labels.length; i++) ...[
            if (i > 0) const SizedBox(width: 8),
            Expanded(
              child: InkWell(
                borderRadius: BorderRadius.circular(12),
                onTap: () {
                  if (i < _currentStep) {
                    setState(() {
                      _errorBanner = null;
                      _currentStep = i;
                    });
                  } else if (i > _currentStep) {
                    setState(() => _errorBanner = null);
                    for (int s = _currentStep; s < i; s++) {
                      if (!_validateStepAt(s)) {
                        setState(() => _currentStep = s);
                        return;
                      }
                    }
                    setState(() => _currentStep = i);
                  }
                },
                child: AnimatedContainer(
                  duration: const Duration(milliseconds: 200),
                  padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 8),
                  decoration: BoxDecoration(
                    color: i == _currentStep
                        ? _primary
                        : i < _currentStep
                            ? _primaryLight
                            : TeritoryColors.surfaceContainer,
                    borderRadius: BorderRadius.circular(12),
                    border: Border.all(
                      color: i <= _currentStep
                          ? _primary.withValues(alpha: 0.4)
                          : TeritoryColors.border,
                    ),
                  ),
                  child: Text(
                    labels[i],
                    textAlign: TextAlign.center,
                    maxLines: 1,
                    overflow: TextOverflow.ellipsis,
                    style: GoogleFonts.plusJakartaSans(
                      fontSize: 11.5,
                      fontWeight: FontWeight.w700,
                      color: i == _currentStep
                          ? Colors.white
                          : i < _currentStep
                              ? _primaryDark
                              : TeritoryColors.textSecondary,
                    ),
                  ),
                ),
              ),
            ),
          ],
        ],
      ),
    );
  }

  Widget _buildStep1Identity() {
    return Form(
      key: _step1FormKey,
      child: ListView(
        padding: const EdgeInsets.fromLTRB(20, 16, 20, 24),
        children: [
          _sectionTitle('Facility Name *'),
          const SizedBox(height: 8),
          TextFormField(
            controller: _nameCtrl,
            textCapitalization: TextCapitalization.words,
            validator: (v) => (v == null || v.trim().length < 2)
                ? 'Enter facility name (at least 2 characters)'
                : null,
            decoration: _inputDecoration(
              hint: 'e.g. Arogya Care Polyclinic, MedPlus Pharmacy',
              icon: Icons.local_hospital_rounded,
            ),
          ),
          const SizedBox(height: 18),
          _sectionTitle('Facility Type *'),
          const SizedBox(height: 8),
          Wrap(
            spacing: 8,
            runSpacing: 8,
            children: [
              for (final type in MedFacilityType.values)
                ChoiceChip(
                  avatar: Icon(
                    type.icon,
                    size: 16,
                    color: _facilityType == type
                        ? _primaryDark
                        : TeritoryColors.textSecondary,
                  ),
                  label: Text(_facilityTypeLabel(type)),
                  selected: _facilityType == type,
                  selectedColor: _primaryLight,
                  backgroundColor: TeritoryColors.background,
                  side: BorderSide(
                    color: _facilityType == type
                        ? _primary
                        : TeritoryColors.border,
                  ),
                  labelStyle: GoogleFonts.plusJakartaSans(
                    fontSize: 12,
                    fontWeight: FontWeight.w700,
                    color: _facilityType == type
                        ? _primaryDark
                        : TeritoryColors.textPrimary,
                  ),
                  onSelected: (_) => _onSelectFacilityType(type),
                ),
            ],
          ),
          const SizedBox(height: 18),
          _sectionTitle('Primary Specialty *'),
          const SizedBox(height: 8),
          InkWell(
            onTap: _openPrimarySpecialtyPicker,
            borderRadius: BorderRadius.circular(14),
            child: Container(
              padding: const EdgeInsets.symmetric(horizontal: 14, vertical: 13),
              decoration: BoxDecoration(
                color: TeritoryColors.background,
                borderRadius: BorderRadius.circular(14),
                border: Border.all(color: TeritoryColors.border),
              ),
              child: Row(
                children: [
                  Container(
                    padding: const EdgeInsets.all(8),
                    decoration: BoxDecoration(
                      color: _primaryLight,
                      borderRadius: BorderRadius.circular(10),
                    ),
                    child: Icon(
                      _primarySpecialty.icon,
                      size: 18,
                      color: _primary,
                    ),
                  ),
                  const SizedBox(width: 12),
                  Expanded(
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        Text(
                          _primarySpecialty.englishName,
                          style: GoogleFonts.plusJakartaSans(
                            fontSize: 14,
                            fontWeight: FontWeight.w700,
                            color: TeritoryColors.textPrimary,
                          ),
                        ),
                        Text(
                          _primarySpecialty.malayalamName,
                          style: GoogleFonts.plusJakartaSans(
                            fontSize: 11.5,
                            color: TeritoryColors.textSecondary,
                          ),
                        ),
                      ],
                    ),
                  ),
                  Icon(Icons.keyboard_arrow_down_rounded, color: _primary),
                ],
              ),
            ),
          ),
          const SizedBox(height: 18),
          Row(
            children: [
              Expanded(child: _sectionTitle('Additional Specialties & Services')),
              Text(
                '${_selectedSpecialties.length} selected',
                style: GoogleFonts.plusJakartaSans(
                  fontSize: 11.5,
                  fontWeight: FontWeight.w700,
                  color: _primaryDark,
                ),
              ),
            ],
          ),
          const SizedBox(height: 8),
          Wrap(
            spacing: 8,
            runSpacing: 8,
            children: [
              for (final spec in MedSpecialty.values)
                FilterChip(
                  label: Text(spec.shortLabel),
                  selected: _selectedSpecialties.contains(spec),
                  selectedColor: _primaryLight,
                  checkmarkColor: _primaryDark,
                  backgroundColor: TeritoryColors.background,
                  side: BorderSide(
                    color: _selectedSpecialties.contains(spec)
                        ? _primary
                        : TeritoryColors.border,
                  ),
                  labelStyle: GoogleFonts.plusJakartaSans(
                    fontSize: 11.5,
                    fontWeight: FontWeight.w600,
                    color: _selectedSpecialties.contains(spec)
                        ? _primaryDark
                        : TeritoryColors.textSecondary,
                  ),
                  onSelected: (selected) {
                    setState(() {
                      if (selected) {
                        _selectedSpecialties.add(spec);
                      } else if (spec != _primarySpecialty) {
                        _selectedSpecialties.remove(spec);
                      }
                    });
                  },
                ),
            ],
          ),
          const SizedBox(height: 18),
          _sectionTitle('About Facility (Optional)'),
          const SizedBox(height: 8),
          TextFormField(
            controller: _descriptionCtrl,
            maxLines: 2,
            textCapitalization: TextCapitalization.sentences,
            decoration: _inputDecoration(
              hint: 'Special care focus, diagnostic machines, languages...',
              icon: Icons.notes_rounded,
            ),
          ),
        ],
      ),
    );
  }

  Widget _buildStep2LocationAndMedia() {
    return Form(
      key: _step2FormKey,
      child: ListView(
        padding: const EdgeInsets.fromLTRB(20, 16, 20, 24),
        children: [
          Row(
            children: [
              Expanded(child: _sectionTitle('Tap Map to Pin Exact Entrance *')),
              TextButton.icon(
                onPressed: _locatingGps ? null : _useCurrentGps,
                icon: _locatingGps
                    ? SizedBox(
                        width: 14,
                        height: 14,
                        child: CircularProgressIndicator(
                          strokeWidth: 2,
                          color: _primary,
                        ),
                      )
                    : Icon(Icons.my_location_rounded, size: 16, color: _primary),
                label: Text(
                  'Use My GPS',
                  style: GoogleFonts.plusJakartaSans(
                    fontSize: 12,
                    fontWeight: FontWeight.w700,
                    color: _primary,
                  ),
                ),
              ),
            ],
          ),
          const SizedBox(height: 6),
          ClipRRect(
            borderRadius: BorderRadius.circular(18),
            child: SizedBox(
              height: 180,
              child: Stack(
                children: [
                  FlutterMap(
                    mapController: _mapController,
                    options: MapOptions(
                      initialCenter: _selectedPin,
                      initialZoom: 15.0,
                      onTap: (_, point) => setState(() => _selectedPin = point),
                    ),
                    children: [
                      TileLayer(
                        urlTemplate:
                            'https://tile.openstreetmap.org/{z}/{x}/{y}.png',
                        userAgentPackageName: 'com.teritory.app',
                      ),
                      MarkerLayer(
                        markers: [
                          Marker(
                            point: _selectedPin,
                            width: 46,
                            height: 46,
                            alignment: Alignment.topCenter,
                            child: Icon(
                              Icons.location_on_rounded,
                              size: 42,
                              color: _primary,
                            ),
                          ),
                        ],
                      ),
                    ],
                  ),
                  Positioned(
                    bottom: 10,
                    left: 10,
                    child: Container(
                      padding: const EdgeInsets.symmetric(
                        horizontal: 10,
                        vertical: 5,
                      ),
                      decoration: BoxDecoration(
                        color: Colors.black.withValues(alpha: 0.72),
                        borderRadius: BorderRadius.circular(10),
                      ),
                      child: Text(
                        '${_selectedPin.latitude.toStringAsFixed(5)}, ${_selectedPin.longitude.toStringAsFixed(5)}',
                        style: GoogleFonts.plusJakartaSans(
                          fontSize: 11,
                          fontWeight: FontWeight.w600,
                          color: Colors.white,
                        ),
                      ),
                    ),
                  ),
                ],
              ),
            ),
          ),
          const SizedBox(height: 16),
          Row(
            children: [
              Expanded(
                child: TextFormField(
                  controller: _localityCtrl,
                  textCapitalization: TextCapitalization.words,
                  validator: (v) => (v == null || v.trim().isEmpty)
                      ? 'Enter locality'
                      : null,
                  decoration: _inputDecoration(
                    label: 'Locality / Town *',
                    hint: 'e.g. Kazhakkoottam',
                    icon: Icons.place_outlined,
                  ),
                ),
              ),
              const SizedBox(width: 10),
              Expanded(
                child: TextFormField(
                  controller: _districtCtrl,
                  textCapitalization: TextCapitalization.words,
                  decoration: _inputDecoration(
                    label: 'District',
                    hint: 'e.g. Thiruvananthapuram',
                  ),
                ),
              ),
            ],
          ),
          const SizedBox(height: 12),
          TextFormField(
            controller: _addressCtrl,
            maxLines: 2,
            textCapitalization: TextCapitalization.sentences,
            validator: (v) =>
                (v == null || v.trim().isEmpty) ? 'Enter street address' : null,
            decoration: _inputDecoration(
              label: 'Full Address / Landmark *',
              hint: 'Building name, near junction, pincode...',
              icon: Icons.home_work_outlined,
            ),
          ),
          const SizedBox(height: 12),
          Row(
            children: [
              Expanded(
                child: TextFormField(
                  controller: _phoneCtrl,
                  keyboardType: TextInputType.phone,
                  onChanged: (_) => setState(() {}),
                  decoration: _inputDecoration(
                    label: 'Phone',
                    hint: '+91 98...',
                    icon: Icons.call_outlined,
                  ),
                ),
              ),
              const SizedBox(width: 10),
              Expanded(
                child: TextFormField(
                  controller: _whatsappCtrl,
                  keyboardType: TextInputType.phone,
                  onChanged: (_) => setState(() {}),
                  decoration: _inputDecoration(
                    label: 'WhatsApp',
                    hint: 'Optional',
                    icon: Icons.chat_outlined,
                  ),
                ),
              ),
            ],
          ),
          if (_phoneCtrl.text.trim().isNotEmpty &&
              _whatsappCtrl.text.trim().isEmpty)
            Align(
              alignment: Alignment.centerRight,
              child: TextButton(
                onPressed: () =>
                    setState(() => _whatsappCtrl.text = _phoneCtrl.text.trim()),
                child: Text(
                  'Copy Phone to WhatsApp',
                  style: GoogleFonts.plusJakartaSans(
                    fontSize: 11.5,
                    fontWeight: FontWeight.w700,
                    color: _primary,
                  ),
                ),
              ),
            ),
          const SizedBox(height: 8),
          TextFormField(
            controller: _regNoCtrl,
            textCapitalization: TextCapitalization.characters,
            decoration: _inputDecoration(
              label: 'Govt / Council Reg # (Optional)',
              hint: 'e.g. KL-CEA-2049 or Drug License No.',
              icon: Icons.verified_user_outlined,
            ),
          ),
          const SizedBox(height: 18),
          Row(
            children: [
              Expanded(child: _sectionTitle('Facility Photos (Optional)')),
              TextButton.icon(
                onPressed: () => _pickPhoto(ImageSource.camera),
                icon: Icon(Icons.photo_camera_outlined, size: 17, color: _primary),
                label: Text(
                  'Camera',
                  style: GoogleFonts.plusJakartaSans(
                    fontSize: 12,
                    fontWeight: FontWeight.w700,
                    color: _primary,
                  ),
                ),
              ),
              TextButton.icon(
                onPressed: () => _pickPhoto(ImageSource.gallery),
                icon: Icon(Icons.photo_library_outlined, size: 17, color: _primary),
                label: Text(
                  'Gallery',
                  style: GoogleFonts.plusJakartaSans(
                    fontSize: 12,
                    fontWeight: FontWeight.w700,
                    color: _primary,
                  ),
                ),
              ),
            ],
          ),
          if (_photos.isNotEmpty) ...[
            const SizedBox(height: 8),
            SizedBox(
              height: 84,
              child: ListView.separated(
                scrollDirection: Axis.horizontal,
                itemCount: _photos.length,
                separatorBuilder: (_, _) => const SizedBox(width: 10),
                itemBuilder: (_, idx) {
                  final item = _photos[idx];
                  return Stack(
                    children: [
                      ClipRRect(
                        borderRadius: BorderRadius.circular(14),
                        child: Container(
                          width: 84,
                          height: 84,
                          color: TeritoryColors.surfaceContainer,
                          child: item.localPath != null
                              ? Image.file(
                                  File(item.localPath!),
                                  fit: BoxFit.cover,
                                )
                              : CachedNetworkImage(
                                  imageUrl: AppConfig.resolveMediaUrl(
                                    item.remoteUrl ?? '',
                                  ),
                                  fit: BoxFit.cover,
                                  errorWidget: (_, _, _) => const Icon(
                                    Icons.broken_image_outlined,
                                    color: TeritoryColors.textMuted,
                                  ),
                                ),
                        ),
                      ),
                      if (item.isUploading)
                        Positioned.fill(
                          child: Container(
                            decoration: BoxDecoration(
                              color: Colors.black.withValues(alpha: 0.45),
                              borderRadius: BorderRadius.circular(14),
                            ),
                            child: const Center(
                              child: SizedBox(
                                width: 22,
                                height: 22,
                                child: CircularProgressIndicator(
                                  strokeWidth: 2.2,
                                  color: Colors.white,
                                ),
                              ),
                            ),
                          ),
                        ),
                      Positioned(
                        top: 4,
                        right: 4,
                        child: InkWell(
                          onTap: () => setState(() => _photos.removeAt(idx)),
                          child: Container(
                            padding: const EdgeInsets.all(3),
                            decoration: BoxDecoration(
                              color: Colors.black.withValues(alpha: 0.65),
                              shape: BoxShape.circle,
                            ),
                            child: const Icon(
                              Icons.close_rounded,
                              size: 14,
                              color: Colors.white,
                            ),
                          ),
                        ),
                      ),
                    ],
                  );
                },
              ),
            ),
          ],
          const SizedBox(height: 18),
          _sectionTitle('Amenities'),
          const SizedBox(height: 8),
          Wrap(
            spacing: 8,
            runSpacing: 8,
            children: [
              for (final a in _amenityOptions)
                FilterChip(
                  avatar: Icon(
                    a.icon,
                    size: 16,
                    color: _amenities.contains(a.code)
                        ? _primaryDark
                        : TeritoryColors.textSecondary,
                  ),
                  label: Text(a.label),
                  selected: _amenities.contains(a.code),
                  selectedColor: _primaryLight,
                  checkmarkColor: _primaryDark,
                  backgroundColor: TeritoryColors.background,
                  side: BorderSide(
                    color: _amenities.contains(a.code)
                        ? _primary
                        : TeritoryColors.border,
                  ),
                  labelStyle: GoogleFonts.plusJakartaSans(
                    fontSize: 12,
                    fontWeight: FontWeight.w600,
                    color: _amenities.contains(a.code)
                        ? _primaryDark
                        : TeritoryColors.textPrimary,
                  ),
                  onSelected: (selected) {
                    setState(() {
                      if (selected) {
                        _amenities.add(a.code);
                      } else {
                        _amenities.remove(a.code);
                      }
                    });
                  },
                ),
            ],
          ),
          const SizedBox(height: 18),
          _sectionTitle('Care Capabilities'),
          const SizedBox(height: 8),
          Container(
            decoration: BoxDecoration(
              color: TeritoryColors.background,
              borderRadius: BorderRadius.circular(16),
              border: Border.all(color: TeritoryColors.border),
            ),
            child: Column(
              children: [
                SwitchListTile.adaptive(
                  value: _is24x7,
                  activeTrackColor: _primary,
                  title: Text(
                    'Open 24 × 7',
                    style: GoogleFonts.plusJakartaSans(
                      fontSize: 13.5,
                      fontWeight: FontWeight.w700,
                    ),
                  ),
                  subtitle: Text(
                    'Round-the-clock consultations or pharmacy counter',
                    style: GoogleFonts.plusJakartaSans(fontSize: 11.5),
                  ),
                  onChanged: (v) => setState(() {
                    _is24x7 = v;
                    _step3Edited = true;
                  }),
                ),
                const Divider(height: 1),
                SwitchListTile.adaptive(
                  value: _emergencySupported,
                  activeTrackColor: _primary,
                  title: Text(
                    'Emergency Care Supported',
                    style: GoogleFonts.plusJakartaSans(
                      fontSize: 13.5,
                      fontWeight: FontWeight.w700,
                    ),
                  ),
                  subtitle: Text(
                    'Highlight facility in Urgent / Casualty filter',
                    style: GoogleFonts.plusJakartaSans(fontSize: 11.5),
                  ),
                  onChanged: (v) => setState(() => _emergencySupported = v),
                ),
                const Divider(height: 1),
                SwitchListTile.adaptive(
                  value: _homeVisitSupported,
                  activeTrackColor: _primary,
                  title: Text(
                    'Home Visit / Sample Collection',
                    style: GoogleFonts.plusJakartaSans(
                      fontSize: 13.5,
                      fontWeight: FontWeight.w700,
                    ),
                  ),
                  subtitle: Text(
                    'Supports home sample pickup, Rx delivery, or nurse visits',
                    style: GoogleFonts.plusJakartaSans(fontSize: 11.5),
                  ),
                  onChanged: (v) => setState(() => _homeVisitSupported = v),
                ),
              ],
            ),
          ),
        ],
      ),
    );
  }

  Widget _buildStep3DoctorAndHours() {
    final editingExistingDoc =
        _isEditing && widget.existingFacility!.doctors.isNotEmpty;

    return Form(
      key: _step3FormKey,
      child: ListView(
        padding: const EdgeInsets.fromLTRB(20, 16, 20, 24),
        children: [
          if (editingExistingDoc)
            Container(
              margin: const EdgeInsets.only(bottom: 14),
              padding: const EdgeInsets.all(12),
              decoration: BoxDecoration(
                color: _primaryLight,
                borderRadius: BorderRadius.circular(14),
                border: Border.all(color: _primary.withValues(alpha: 0.3)),
              ),
              child: Row(
                children: [
                  Icon(Icons.info_outline_rounded, size: 18, color: _primaryDark),
                  const SizedBox(width: 10),
                  Expanded(
                    child: Text(
                      'Primary Doctor consulting hours are synced here. Add more doctors from Clinic Desk.',
                      style: GoogleFonts.plusJakartaSans(
                        fontSize: 12,
                        fontWeight: FontWeight.w600,
                        color: _primaryDark,
                      ),
                    ),
                  ),
                ],
              ),
            ),
          _sectionTitle(
            _facilityType.isServiceOnly
                ? 'Lead Specialist / In-Charge (Optional)'
                : 'Primary Doctor Details',
          ),
          const SizedBox(height: 8),
          TextFormField(
            controller: _docNameCtrl,
            readOnly: editingExistingDoc,
            textCapitalization: TextCapitalization.words,
            validator: (v) {
              if (_facilityType.isServiceOnly || editingExistingDoc) return null;
              if (v == null || v.trim().length < 2) {
                return 'Enter primary doctor name';
              }
              return null;
            },
            decoration: _inputDecoration(
              label: _facilityType.isServiceOnly
                  ? 'In-Charge / Duty Pharmacist'
                  : 'Doctor Name *',
              hint: 'e.g. Dr. Meera Krishnan',
              icon: Icons.person_outline_rounded,
            ),
          ),
          const SizedBox(height: 12),
          Row(
            children: [
              Expanded(
                flex: 3,
                child: TextFormField(
                  controller: _docQualificationCtrl,
                  readOnly: editingExistingDoc,
                  decoration: _inputDecoration(
                    label: 'Qualification',
                    hint: 'MBBS, MS ENT',
                    icon: Icons.school_outlined,
                  ),
                ),
              ),
              const SizedBox(width: 10),
              Expanded(
                flex: 2,
                child: TextFormField(
                  controller: _docFeeCtrl,
                  readOnly: editingExistingDoc,
                  keyboardType: TextInputType.number,
                  validator: (v) {
                    if (editingExistingDoc) return null;
                    final parsed = double.tryParse((v ?? '').trim());
                    if (parsed == null || parsed < 0) {
                      return 'Valid ₹';
                    }
                    return null;
                  },
                  decoration: _inputDecoration(
                    label: 'Fee (₹)',
                    hint: '300',
                    icon: Icons.currency_rupee_rounded,
                  ),
                ),
              ),
            ],
          ),
          const SizedBox(height: 12),
          DropdownButtonFormField<MedSpecialty>(
            initialValue: _doctorSpecialty,
            isExpanded: true,
            decoration: _inputDecoration(
              label: 'Doctor Specialty',
              icon: Icons.medical_information_outlined,
            ),
            items: [
              for (final spec in MedSpecialty.values)
                DropdownMenuItem(
                  value: spec,
                  child: Text(
                    spec.englishName,
                    overflow: TextOverflow.ellipsis,
                    style: GoogleFonts.plusJakartaSans(fontSize: 13.5),
                  ),
                ),
            ],
            onChanged: editingExistingDoc
                ? null
                : (val) {
                    if (val != null) {
                      setState(() => _doctorSpecialty = val);
                    }
                  },
          ),
          const SizedBox(height: 18),
          _sectionTitle('Booking Mode'),
          const SizedBox(height: 8),
          Wrap(
            spacing: 8,
            runSpacing: 8,
            children: [
              for (final mode in MedBookingMode.values)
                ChoiceChip(
                  label: Text('${mode.label} (${mode.apiValue})'),
                  selected: _bookingMode == mode,
                  selectedColor: _primaryLight,
                  backgroundColor: TeritoryColors.background,
                  side: BorderSide(
                    color:
                        _bookingMode == mode ? _primary : TeritoryColors.border,
                  ),
                  labelStyle: GoogleFonts.plusJakartaSans(
                    fontSize: 11.5,
                    fontWeight: FontWeight.w700,
                    color: _bookingMode == mode
                        ? _primaryDark
                        : TeritoryColors.textPrimary,
                  ),
                  onSelected: editingExistingDoc
                      ? null
                      : (_) => setState(() => _bookingMode = mode),
                ),
            ],
          ),
          const SizedBox(height: 16),
          _sectionTitle('Slot Duration'),
          const SizedBox(height: 8),
          Wrap(
            spacing: 8,
            runSpacing: 8,
            children: [
              for (final min in _slotDurations)
                ChoiceChip(
                  label: Text('$min min'),
                  selected: _slotDurationMin == min,
                  selectedColor: _primaryLight,
                  backgroundColor: TeritoryColors.background,
                  side: BorderSide(
                    color: _slotDurationMin == min
                        ? _primary
                        : TeritoryColors.border,
                  ),
                  labelStyle: GoogleFonts.plusJakartaSans(
                    fontSize: 12,
                    fontWeight: FontWeight.w700,
                    color: _slotDurationMin == min
                        ? _primaryDark
                        : TeritoryColors.textPrimary,
                  ),
                  onSelected: (_) => setState(() {
                    _slotDurationMin = min;
                    _step3Edited = true;
                  }),
                ),
            ],
          ),
          const SizedBox(height: 18),
          _sectionTitle('Consulting Days'),
          const SizedBox(height: 8),
          Row(
            children: [
              Expanded(
                child: _dayToggleButton(
                  label: 'Mon – Sat',
                  subtitle: 'Sundays off',
                  selected: !_allDays,
                  onTap: () => setState(() {
                    _allDays = false;
                    _step3Edited = true;
                  }),
                ),
              ),
              const SizedBox(width: 10),
              Expanded(
                child: _dayToggleButton(
                  label: 'All Days',
                  subtitle: 'Sun – Sat open',
                  selected: _allDays,
                  onTap: () => setState(() {
                    _allDays = true;
                    _step3Edited = true;
                  }),
                ),
              ),
            ],
          ),
          const SizedBox(height: 16),
          _sectionTitle('Morning & Evening Hours'),
          const SizedBox(height: 8),
          _buildSessionCard(
            title: 'Morning Session',
            icon: Icons.wb_sunny_outlined,
            enabled: _morningEnabled,
            start: _morningStart,
            end: _morningEnd,
            onToggle: (v) => setState(() {
              _morningEnabled = v;
              _step3Edited = true;
            }),
            onPickStart: () => _pickScheduleTime(
              initial: _morningStart,
              onPicked: (t) => _morningStart = t,
            ),
            onPickEnd: () => _pickScheduleTime(
              initial: _morningEnd,
              onPicked: (t) => _morningEnd = t,
            ),
          ),
          const SizedBox(height: 10),
          _buildSessionCard(
            title: 'Evening Session',
            icon: Icons.nights_stay_outlined,
            enabled: _eveningEnabled,
            start: _eveningStart,
            end: _eveningEnd,
            onToggle: (v) => setState(() {
              _eveningEnabled = v;
              _step3Edited = true;
            }),
            onPickStart: () => _pickScheduleTime(
              initial: _eveningStart,
              onPicked: (t) => _eveningStart = t,
            ),
            onPickEnd: () => _pickScheduleTime(
              initial: _eveningEnd,
              onPicked: (t) => _eveningEnd = t,
            ),
          ),
        ],
      ),
    );
  }

  Widget _dayToggleButton({
    required String label,
    required String subtitle,
    required bool selected,
    required VoidCallback onTap,
  }) {
    return InkWell(
      onTap: onTap,
      borderRadius: BorderRadius.circular(14),
      child: Container(
        padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 11),
        decoration: BoxDecoration(
          color: selected ? _primaryLight : TeritoryColors.background,
          borderRadius: BorderRadius.circular(14),
          border: Border.all(
            color: selected ? _primary : TeritoryColors.border,
            width: selected ? 1.5 : 1,
          ),
        ),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Text(
              label,
              style: GoogleFonts.plusJakartaSans(
                fontSize: 13,
                fontWeight: FontWeight.w800,
                color: selected ? _primaryDark : TeritoryColors.textPrimary,
              ),
            ),
            Text(
              subtitle,
              style: GoogleFonts.plusJakartaSans(
                fontSize: 11,
                color: selected ? _primaryDark : TeritoryColors.textSecondary,
              ),
            ),
          ],
        ),
      ),
    );
  }

  Widget _buildSessionCard({
    required String title,
    required IconData icon,
    required bool enabled,
    required TimeOfDay start,
    required TimeOfDay end,
    required ValueChanged<bool> onToggle,
    required VoidCallback onPickStart,
    required VoidCallback onPickEnd,
  }) {
    return Container(
      padding: const EdgeInsets.fromLTRB(14, 8, 14, 12),
      decoration: BoxDecoration(
        color: TeritoryColors.background,
        borderRadius: BorderRadius.circular(16),
        border: Border.all(
          color: enabled ? _primary.withValues(alpha: 0.45) : TeritoryColors.border,
        ),
      ),
      child: Column(
        children: [
          Row(
            children: [
              Icon(icon, size: 18, color: enabled ? _primary : TeritoryColors.textMuted),
              const SizedBox(width: 8),
              Expanded(
                child: Text(
                  title,
                  style: GoogleFonts.plusJakartaSans(
                    fontSize: 13.5,
                    fontWeight: FontWeight.w700,
                    color: TeritoryColors.textPrimary,
                  ),
                ),
              ),
              Switch.adaptive(
                value: enabled,
                activeTrackColor: _primary,
                onChanged: onToggle,
              ),
            ],
          ),
          if (enabled) ...[
            const SizedBox(height: 6),
            Row(
              children: [
                Expanded(
                  child: _timePill(
                    label: 'Start',
                    value: _format12h(start),
                    onTap: onPickStart,
                  ),
                ),
                const Padding(
                  padding: EdgeInsets.symmetric(horizontal: 8),
                  child: Icon(
                    Icons.arrow_forward_rounded,
                    size: 16,
                    color: TeritoryColors.textMuted,
                  ),
                ),
                Expanded(
                  child: _timePill(
                    label: 'End',
                    value: _format12h(end),
                    onTap: onPickEnd,
                  ),
                ),
              ],
            ),
          ],
        ],
      ),
    );
  }

  Widget _timePill({
    required String label,
    required String value,
    required VoidCallback onTap,
  }) {
    return InkWell(
      onTap: onTap,
      borderRadius: BorderRadius.circular(12),
      child: Container(
        padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 9),
        decoration: BoxDecoration(
          color: Colors.white,
          borderRadius: BorderRadius.circular(12),
          border: Border.all(color: TeritoryColors.border),
        ),
        child: Row(
          children: [
            Expanded(
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Text(
                    label,
                    style: GoogleFonts.plusJakartaSans(
                      fontSize: 10.5,
                      fontWeight: FontWeight.w600,
                      color: TeritoryColors.textSecondary,
                    ),
                  ),
                  Text(
                    value,
                    style: GoogleFonts.plusJakartaSans(
                      fontSize: 13,
                      fontWeight: FontWeight.w700,
                      color: TeritoryColors.textPrimary,
                    ),
                  ),
                ],
              ),
            ),
            Icon(Icons.schedule_rounded, size: 16, color: _primary),
          ],
        ),
      ),
    );
  }

  Widget _buildErrorStrip(String msg) {
    return Container(
      width: double.infinity,
      margin: const EdgeInsets.fromLTRB(20, 4, 20, 6),
      padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 10),
      decoration: BoxDecoration(
        color: TeritoryColors.expiredRed.withValues(alpha: 0.1),
        borderRadius: BorderRadius.circular(12),
        border: Border.all(
          color: TeritoryColors.expiredRed.withValues(alpha: 0.35),
        ),
      ),
      child: Row(
        children: [
          const Icon(
            Icons.error_outline_rounded,
            size: 18,
            color: TeritoryColors.expiredRed,
          ),
          const SizedBox(width: 8),
          Expanded(
            child: Text(
              msg,
              style: GoogleFonts.plusJakartaSans(
                fontSize: 12,
                fontWeight: FontWeight.w600,
                color: TeritoryColors.expiredRed,
              ),
            ),
          ),
        ],
      ),
    );
  }

  Widget _buildFooter() {
    final isLast = _currentStep >= _totalSteps - 1;
    return Container(
      padding: const EdgeInsets.fromLTRB(20, 10, 20, 18),
      decoration: const BoxDecoration(
        color: Colors.white,
        border: Border(top: BorderSide(color: TeritoryColors.border)),
      ),
      child: Row(
        children: [
          if (_currentStep > 0) ...[
            OutlinedButton(
              onPressed: _isSubmitting
                  ? null
                  : () => setState(() {
                        _errorBanner = null;
                        _currentStep -= 1;
                      }),
              style: OutlinedButton.styleFrom(
                foregroundColor: TeritoryColors.textPrimary,
                side: const BorderSide(color: TeritoryColors.border),
                padding: const EdgeInsets.symmetric(
                  horizontal: 18,
                  vertical: 14,
                ),
                shape: RoundedRectangleBorder(
                  borderRadius: BorderRadius.circular(14),
                ),
              ),
              child: Text(
                'Back',
                style: GoogleFonts.plusJakartaSans(fontWeight: FontWeight.w700),
              ),
            ),
            const SizedBox(width: 10),
          ],
          Expanded(
            child: SizedBox(
              height: 50,
              child: FilledButton(
                onPressed: _isSubmitting || _uploadingPhoto ? null : _goNext,
                style: FilledButton.styleFrom(
                  backgroundColor: _primary,
                  disabledBackgroundColor: _primary.withValues(alpha: 0.45),
                  foregroundColor: Colors.white,
                  shape: RoundedRectangleBorder(
                    borderRadius: BorderRadius.circular(14),
                  ),
                ),
                child: _isSubmitting
                    ? const SizedBox(
                        width: 22,
                        height: 22,
                        child: CircularProgressIndicator(
                          strokeWidth: 2.3,
                          color: Colors.white,
                        ),
                      )
                    : Text(
                        isLast
                            ? (_isEditing
                                ? 'Save Changes'
                                : 'Register & Go Live')
                            : 'Continue',
                        style: GoogleFonts.plusJakartaSans(
                          fontSize: 15,
                          fontWeight: FontWeight.w800,
                        ),
                      ),
              ),
            ),
          ),
        ],
      ),
    );
  }

  Widget _sectionTitle(String text) {
    return Text(
      text,
      style: GoogleFonts.plusJakartaSans(
        fontSize: 13.5,
        fontWeight: FontWeight.w800,
        color: TeritoryColors.textPrimary,
      ),
    );
  }

  InputDecoration _inputDecoration({
    String? label,
    String? hint,
    IconData? icon,
  }) {
    return InputDecoration(
      labelText: label,
      hintText: hint,
      prefixIcon: icon != null ? Icon(icon, size: 19, color: _primary) : null,
      filled: true,
      fillColor: TeritoryColors.background,
      contentPadding: const EdgeInsets.symmetric(horizontal: 14, vertical: 13),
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
        borderSide: BorderSide(color: _primary, width: 1.5),
      ),
    );
  }
}

class _PhotoEntry {
  const _PhotoEntry({
    this.localPath,
    this.remoteUrl,
    this.isUploading = false,
  });

  final String? localPath;
  final String? remoteUrl;
  final bool isUploading;
}
