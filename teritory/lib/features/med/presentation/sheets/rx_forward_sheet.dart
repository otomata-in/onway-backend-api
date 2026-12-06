import 'dart:io';

import 'package:cached_network_image/cached_network_image.dart';
import 'package:flutter/material.dart';
import 'package:flutter/services.dart';
import 'package:flutter_map/flutter_map.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:google_fonts/google_fonts.dart';
import 'package:image_picker/image_picker.dart';
import 'package:intl/intl.dart';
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

/// Unified service request sheet for forwarding Pharmacy Rx (1–3 pharmacies),
/// booking Lab Tests / Morning Fasting Home Sample Collection, requesting
/// Medical Equipment Rental, or booking Home Nursing Care.
class RxForwardSheet extends ConsumerStatefulWidget {
  const RxForwardSheet({
    super.key,
    this.initialPrescriptionUrl,
    this.initialTitle,
    this.preselectedFacility,
    this.initialOrderType = MedServiceOrderType.pharmacyRx,
    this.preselectedTest,
  });

  final String? initialPrescriptionUrl;
  final String? initialTitle;
  final MedFacilityModel? preselectedFacility;
  final MedServiceOrderType initialOrderType;
  final DiagnosticTestModel? preselectedTest;

  static Future<bool?> show(
    BuildContext context, {
    String? initialPrescriptionUrl,
    String? initialTitle,
    MedFacilityModel? preselectedFacility,
    MedServiceOrderType initialOrderType = MedServiceOrderType.pharmacyRx,
    DiagnosticTestModel? preselectedTest,
  }) {
    HapticFeedback.mediumImpact();
    return showModalBottomSheet<bool?>(
      context: context,
      isScrollControlled: true,
      useSafeArea: true,
      backgroundColor: Colors.transparent,
      builder: (_) => RxForwardSheet(
        initialPrescriptionUrl: initialPrescriptionUrl,
        initialTitle: initialTitle,
        preselectedFacility: preselectedFacility,
        initialOrderType: initialOrderType,
        preselectedTest: preselectedTest,
      ),
    );
  }

  @override
  ConsumerState<RxForwardSheet> createState() => _RxForwardSheetState();
}

class _RxForwardSheetState extends ConsumerState<RxForwardSheet> {
  static const List<String> _fastingWindows = [
    '06:30 AM - 07:30 AM',
    '07:30 AM - 08:30 AM',
    '08:30 AM - 09:30 AM',
  ];

  final _formKey = GlobalKey<FormState>();
  final _titleCtrl = TextEditingController();
  final _notesCtrl = TextEditingController();
  final _itemNameCtrl = TextEditingController();
  final _itemQtyCtrl = TextEditingController();
  final _addressCtrl = TextEditingController();
  final MapController _mapController = MapController();

  late MedServiceOrderType _orderType;
  final List<_AttachmentDraft> _attachments = [];
  final List<Map<String, dynamic>> _items = [];
  final Set<String> _selectedFacilityIds = {};
  bool _showAllNearbyFacilities = false;

  // Scheduling & home collection state
  bool _scheduleTomorrow = false;
  String _selectedWindow = _fastingWindows[1];
  bool _isHomeService = false;
  late LatLng _homePin;

  bool _uploading = false;
  bool _locatingGps = false;
  bool _submitting = false;
  String? _errorBanner;

  Color get _primary => TeritoryModeTheme.med.primary;
  Color get _primaryLight => TeritoryModeTheme.med.primaryLight;
  Color get _primaryDark => TeritoryModeTheme.med.primaryDark;

  @override
  void initState() {
    super.initState();
    _orderType = widget.initialOrderType;

    if (widget.initialTitle != null && widget.initialTitle!.trim().isNotEmpty) {
      _titleCtrl.text = widget.initialTitle!.trim();
    } else if (widget.preselectedTest != null) {
      _titleCtrl.text = widget.preselectedTest!.testName;
    }

    if (widget.initialPrescriptionUrl != null &&
        widget.initialPrescriptionUrl!.trim().isNotEmpty) {
      _attachments.add(
        _AttachmentDraft(remoteUrl: widget.initialPrescriptionUrl!.trim()),
      );
    }

    final test = widget.preselectedTest;
    if (test != null) {
      _items.add({
        'testId': test.id,
        'name': test.testName,
        'price': test.price,
      });
      if (test.homeCollectionAvailable) {
        _isHomeService = true;
      }
      if (test.facilityId.isNotEmpty) {
        _selectedFacilityIds.add(test.facilityId);
      }
    }

    if (widget.preselectedFacility != null &&
        widget.preselectedFacility!.id.isNotEmpty) {
      _selectedFacilityIds.add(widget.preselectedFacility!.id);
    }

    if (_orderType == MedServiceOrderType.homeCare) {
      _isHomeService = true;
    }

    final liveCoords = ref.read(mapLocationProvider).valueOrNull?.coordinates;
    _homePin = liveCoords ??
        const LatLng(MapLocation.fallbackLat, MapLocation.fallbackLng);
  }

  @override
  void dispose() {
    _mapController.dispose();
    _titleCtrl.dispose();
    _notesCtrl.dispose();
    _itemNameCtrl.dispose();
    _itemQtyCtrl.dispose();
    _addressCtrl.dispose();
    super.dispose();
  }

  String _formatDateStr(DateTime dt) =>
      '${dt.year.toString().padLeft(4, '0')}-'
      '${dt.month.toString().padLeft(2, '0')}-'
      '${dt.day.toString().padLeft(2, '0')}';

  DateTime get _targetDate => _scheduleTomorrow
      ? DateTime.now().add(const Duration(days: 1))
      : DateTime.now();

  String get _defaultTitleForType => switch (_orderType) {
        MedServiceOrderType.pharmacyRx => 'Prescription Medicines Request',
        MedServiceOrderType.labTest => 'Diagnostic Lab Test Request',
        MedServiceOrderType.equipmentRental => 'Medical Equipment Rental',
        MedServiceOrderType.homeCare => 'Home Nursing & Care Request',
      };

  String _orderTypeLabel(MedServiceOrderType type) => switch (type) {
        MedServiceOrderType.pharmacyRx => 'Pharmacy Rx',
        MedServiceOrderType.labTest => 'Lab Test',
        MedServiceOrderType.equipmentRental => 'Equipment',
        MedServiceOrderType.homeCare => 'Home Nurse',
      };

  bool _matchesOrderType(MedFacilityModel f, MedServiceOrderType type) {
    return switch (type) {
      MedServiceOrderType.pharmacyRx => f.facilityType == MedFacilityType.pharmacy ||
          f.specialties.contains(MedSpecialty.pharmacy) ||
          f.amenities.any((a) => a.toUpperCase() == 'PHARMACY_ATTACHED'),
      MedServiceOrderType.labTest => f.facilityType.isLabOrScan ||
          f.specialties.contains(MedSpecialty.diagnosticLab) ||
          f.amenities.any((a) => a.toUpperCase() == 'LAB_ATTACHED'),
      MedServiceOrderType.equipmentRental =>
        f.facilityType == MedFacilityType.medicalEquipment ||
            f.facilityType == MedFacilityType.pharmacy ||
            f.facilityType == MedFacilityType.homeCareAgency,
      MedServiceOrderType.homeCare =>
        f.facilityType == MedFacilityType.homeCareAgency ||
            f.homeVisitSupported ||
            f.specialties.contains(MedSpecialty.homeCare),
    };
  }

  List<_FacilityChoice> _buildFacilityChoices(List<MedFacilityModel> nearby) {
    final byId = <String, _FacilityChoice>{};

    if (widget.preselectedFacility != null) {
      final f = widget.preselectedFacility!;
      byId[f.id] = _FacilityChoice(
        id: f.id,
        name: f.name,
        locality: f.locality,
        typeLabel: f.facilityType.shortLabel,
        etaLabel: f.etaFor(MedTransportMode.twoWheeler) != null
            ? '${f.etaFor(MedTransportMode.twoWheeler)} min'
            : f.distanceLabel,
        isOpenNow: f.isOpenNow,
        matchesType: true,
      );
    }

    final test = widget.preselectedTest;
    if (test != null && test.facilityId.isNotEmpty) {
      if (test.facility != null) {
        final f = test.facility!;
        byId[f.id] = _FacilityChoice(
          id: f.id,
          name: f.name,
          locality: f.locality,
          typeLabel: f.facilityType.shortLabel,
          etaLabel: f.distanceLabel,
          isOpenNow: f.isOpenNow,
          matchesType: true,
        );
      } else if (!byId.containsKey(test.facilityId)) {
        byId[test.facilityId] = _FacilityChoice(
          id: test.facilityId,
          name: test.facilityName ?? 'Selected Diagnostic Lab',
          locality: test.facilityLocality ?? '',
          typeLabel: 'Lab',
          etaLabel: test.distanceKm != null
              ? '${test.distanceKm!.toStringAsFixed(1)} km'
              : '',
          isOpenNow: true,
          matchesType: true,
        );
      }
    }

    for (final f in nearby) {
      final matches = _matchesOrderType(f, _orderType);
      byId.putIfAbsent(
        f.id,
        () => _FacilityChoice(
          id: f.id,
          name: f.name,
          locality: f.locality,
          typeLabel: f.facilityType.shortLabel,
          etaLabel: f.etaFor(MedTransportMode.twoWheeler) != null
              ? '${f.etaFor(MedTransportMode.twoWheeler)} min'
              : f.distanceLabel,
          isOpenNow: f.isOpenNow,
          matchesType: matches,
        ),
      );
    }

    final all = byId.values.toList();
    if (_showAllNearbyFacilities) return all;

    final filtered = all
        .where((c) => c.matchesType || _selectedFacilityIds.contains(c.id))
        .toList();
    return filtered.isNotEmpty ? filtered : all;
  }

  Future<void> _pickAttachment(ImageSource source) async {
    if (_attachments.length >= 4) {
      _showSnack('Maximum 4 attachments allowed.', error: true);
      return;
    }
    try {
      final picked = await ImagePicker().pickImage(
        source: source,
        maxWidth: 1600,
        maxHeight: 1600,
        imageQuality: 85,
      );
      if (picked == null) return;

      final draft = _AttachmentDraft(localPath: picked.path, isUploading: true);
      setState(() {
        _attachments.add(draft);
        _uploading = true;
        _errorBanner = null;
      });

      final url = await MedRepository.instance.uploadMedFile(picked.path);
      if (!mounted) return;
      setState(() {
        final idx = _attachments.indexOf(draft);
        if (idx != -1) {
          _attachments[idx] = _AttachmentDraft(
            localPath: picked.path,
            remoteUrl: url,
            isUploading: false,
          );
        }
        _uploading = _attachments.any((a) => a.isUploading);
      });
    } on ApiException catch (e) {
      if (!mounted) return;
      setState(() {
        _attachments.removeWhere((a) => a.isUploading && a.remoteUrl == null);
        _uploading = false;
      });
      _showSnack(e.message, error: true);
    } catch (_) {
      if (!mounted) return;
      setState(() {
        _attachments.removeWhere((a) => a.isUploading && a.remoteUrl == null);
        _uploading = false;
      });
      _showSnack('Could not upload image.', error: true);
    }
  }

  Future<void> _useMyGps() async {
    setState(() => _locatingGps = true);
    try {
      final live = ref.read(mapLocationProvider).valueOrNull;
      if (live != null && live.isDeviceLocation) {
        _moveHomePin(live.coordinates);
        return;
      }
      final last = await LocationService.instance.lastKnown();
      if (!mounted) return;
      if (last != null) {
        _moveHomePin(last.coordinates);
      } else {
        ref.invalidate(mapLocationProvider);
        _showSnack('GPS fix unavailable right now. Tap map to set pin.');
      }
    } finally {
      if (mounted) setState(() => _locatingGps = false);
    }
  }

  void _moveHomePin(LatLng point) {
    setState(() => _homePin = point);
    try {
      _mapController.move(point, 15.5);
    } catch (_) {}
  }

  void _addLineItem() {
    final name = _itemNameCtrl.text.trim();
    if (name.isEmpty) return;
    final qty = _itemQtyCtrl.text.trim();
    setState(() {
      _items.add({
        'name': name,
        if (qty.isNotEmpty) 'qty': qty,
      });
      _itemNameCtrl.clear();
      _itemQtyCtrl.clear();
    });
  }

  void _toggleFacility(String id) {
    setState(() {
      _errorBanner = null;
      if (_orderType == MedServiceOrderType.pharmacyRx) {
        if (_selectedFacilityIds.contains(id)) {
          _selectedFacilityIds.remove(id);
        } else if (_selectedFacilityIds.length >= 3) {
          _showSnack('You can forward an Rx to at most 3 pharmacies.', error: true);
        } else {
          _selectedFacilityIds.add(id);
        }
      } else {
        _selectedFacilityIds
          ..clear()
          ..add(id);
      }
    });
  }

  Future<void> _submit() async {
    if (_submitting || _uploading) return;
    setState(() => _errorBanner = null);

    if (!(_formKey.currentState?.validate() ?? false)) return;

    if (_selectedFacilityIds.isEmpty) {
      setState(() {
        _errorBanner = _orderType == MedServiceOrderType.pharmacyRx
            ? 'Select 1 to 3 nearby pharmacies to forward your Rx.'
            : 'Select a provider facility to send this request.';
      });
      return;
    }

    if (_isHomeService && _addressCtrl.text.trim().isEmpty) {
      setState(() {
        _errorBanner = 'Enter your home address for sample pickup / delivery.';
      });
      return;
    }

    setState(() => _submitting = true);

    final attachmentUrls = _attachments
        .map((a) => a.remoteUrl)
        .whereType<String>()
        .where((u) => u.trim().isNotEmpty)
        .toList();

    final title = _titleCtrl.text.trim().isNotEmpty
        ? _titleCtrl.text.trim()
        : _defaultTitleForType;

    final facilityIds = _selectedFacilityIds.toList();
    final isLab = _orderType == MedServiceOrderType.labTest;
    final includeSchedule = isLab ||
        _orderType == MedServiceOrderType.homeCare ||
        _orderType == MedServiceOrderType.equipmentRental;

    try {
      await ref.read(myMedOrdersProvider.notifier).createOrder(
            facilityId: facilityIds.first,
            facilityIds: facilityIds,
            orderType: _orderType,
            title: title,
            notes: _notesCtrl.text.trim(),
            items: List<Map<String, dynamic>>.of(_items),
            attachments: attachmentUrls,
            scheduledDate: includeSchedule ? _formatDateStr(_targetDate) : null,
            scheduledWindow: isLab ? _selectedWindow : null,
            isHomeService: _isHomeService,
            lat: _isHomeService ? _homePin.latitude : null,
            lng: _isHomeService ? _homePin.longitude : null,
            address: _isHomeService ? _addressCtrl.text.trim() : '',
          );

      if (!mounted) return;
      final confirmText = _orderType == MedServiceOrderType.pharmacyRx
          ? 'Rx forwarded to ${facilityIds.length} ${facilityIds.length == 1 ? 'pharmacy' : 'pharmacies'}!'
          : 'Request sent! You will receive a quote shortly.';
      _showSnack(confirmText);
      Navigator.of(context).pop(true);
    } on ApiException catch (e) {
      if (!mounted) return;
      setState(() {
        _submitting = false;
        _errorBanner = e.message;
      });
      _showSnack(e.message, error: true);
    } catch (_) {
      if (!mounted) return;
      const fallback = 'Could not submit request. Please try again.';
      setState(() {
        _submitting = false;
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

  @override
  Widget build(BuildContext context) {
    final nearbyAsync = ref.watch(nearbyMedClinicsProvider);
    final nearbyList = nearbyAsync.valueOrNull ?? const <MedFacilityModel>[];
    final facilityChoices = _buildFacilityChoices(nearbyList);
    final bottomInset = MediaQuery.of(context).viewInsets.bottom;

    return Padding(
      padding: EdgeInsets.only(bottom: bottomInset),
      child: Container(
        height: MediaQuery.of(context).size.height * 0.92,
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
            const Divider(height: 1, color: TeritoryColors.border),
            Expanded(
              child: Form(
                key: _formKey,
                child: ListView(
                  padding: const EdgeInsets.fromLTRB(20, 16, 20, 24),
                  children: [
                    _sectionTitle('1. Service Type'),
                    const SizedBox(height: 8),
                    _buildOrderTypeSelector(),
                    if (widget.preselectedTest != null &&
                        _orderType == MedServiceOrderType.labTest) ...[
                      const SizedBox(height: 12),
                      _buildPreselectedTestBanner(widget.preselectedTest!),
                    ],
                    const SizedBox(height: 18),
                    _sectionTitle('2. Request Title & Rx / Notes'),
                    const SizedBox(height: 8),
                    TextFormField(
                      controller: _titleCtrl,
                      textCapitalization: TextCapitalization.sentences,
                      validator: (v) {
                        if (v == null || v.trim().isEmpty) {
                          return 'Enter a short title for your request';
                        }
                        return null;
                      },
                      decoration: _inputDecoration(
                        label: 'Title *',
                        hint: _defaultTitleForType,
                        icon: _orderType.icon,
                      ),
                    ),
                    const SizedBox(height: 10),
                    TextFormField(
                      controller: _notesCtrl,
                      maxLines: 2,
                      textCapitalization: TextCapitalization.sentences,
                      decoration: _inputDecoration(
                        label: 'Notes / Instructions (Optional)',
                        hint: _orderType == MedServiceOrderType.pharmacyRx
                            ? 'Ask for generic alternatives, delivery urgency...'
                            : 'Preferred timing, patient mobility notes...',
                        icon: Icons.notes_rounded,
                      ),
                    ),
                    const SizedBox(height: 14),
                    _buildAttachmentsSection(),
                    const SizedBox(height: 16),
                    _buildItemsBuilder(),
                    const SizedBox(height: 18),
                    if (_orderType == MedServiceOrderType.labTest) ...[
                      _sectionTitle('3. Fasting Window & Sample Collection'),
                      const SizedBox(height: 8),
                      _buildLabSchedulingSection(),
                      const SizedBox(height: 18),
                    ] else ...[
                      _buildHomeServiceToggleCard(
                        title: _orderType == MedServiceOrderType.pharmacyRx
                            ? 'Request Home Medicine Delivery'
                            : _orderType == MedServiceOrderType.equipmentRental
                                ? 'Request Home Delivery & Setup'
                                : 'Home Visit Location',
                        subtitle: 'Include delivery address & GPS pin',
                      ),
                      if (_isHomeService) ...[
                        const SizedBox(height: 10),
                        _buildHomeAddressAndPinSection(),
                      ],
                      const SizedBox(height: 18),
                    ],
                    _buildFacilitySelectionSection(
                      nearbyAsync: nearbyAsync,
                      choices: facilityChoices,
                    ),
                  ],
                ),
              ),
            ),
            if (_errorBanner != null) _buildErrorStrip(_errorBanner!),
            _buildSubmitBar(),
          ],
        ),
      ),
    );
  }

  Widget _buildHeader(BuildContext context) {
    return Padding(
      padding: const EdgeInsets.fromLTRB(20, 12, 14, 12),
      child: Row(
        children: [
          Container(
            width: 42,
            height: 42,
            decoration: BoxDecoration(
              color: _primaryLight,
              borderRadius: BorderRadius.circular(13),
            ),
            child: Icon(_orderType.icon, color: _primary, size: 22),
          ),
          const SizedBox(width: 12),
          Expanded(
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Text(
                  _orderType == MedServiceOrderType.pharmacyRx
                      ? 'Forward Prescription / Order Meds'
                      : 'Request Medical Service',
                  maxLines: 1,
                  overflow: TextOverflow.ellipsis,
                  style: GoogleFonts.plusJakartaSans(
                    fontSize: 16.5,
                    fontWeight: FontWeight.w800,
                    color: TeritoryColors.textPrimary,
                  ),
                ),
                Text(
                  _orderType == MedServiceOrderType.pharmacyRx
                      ? 'Send to 1–3 nearby pharmacies for fast stock & quote'
                      : 'Book labs, equipment rentals, or home nursing care',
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
          ),
        ],
      ),
    );
  }

  Widget _buildOrderTypeSelector() {
    return Wrap(
      spacing: 8,
      runSpacing: 8,
      children: [
        for (final type in MedServiceOrderType.values)
          ChoiceChip(
            avatar: Icon(
              type.icon,
              size: 16,
              color: _orderType == type
                  ? _primaryDark
                  : TeritoryColors.textSecondary,
            ),
            label: Text(_orderTypeLabel(type)),
            selected: _orderType == type,
            selectedColor: _primaryLight,
            backgroundColor: TeritoryColors.background,
            side: BorderSide(
              color: _orderType == type ? _primary : TeritoryColors.border,
            ),
            labelStyle: GoogleFonts.plusJakartaSans(
              fontSize: 12,
              fontWeight: FontWeight.w700,
              color: _orderType == type
                  ? _primaryDark
                  : TeritoryColors.textPrimary,
            ),
            onSelected: (_) {
              setState(() {
                _orderType = type;
                _errorBanner = null;
                if (type != MedServiceOrderType.pharmacyRx &&
                    _selectedFacilityIds.length > 1) {
                  final first = _selectedFacilityIds.first;
                  _selectedFacilityIds
                    ..clear()
                    ..add(first);
                }
                if (type == MedServiceOrderType.homeCare) {
                  _isHomeService = true;
                }
              });
            },
          ),
      ],
    );
  }

  Widget _buildPreselectedTestBanner(DiagnosticTestModel test) {
    return Container(
      padding: const EdgeInsets.all(12),
      decoration: BoxDecoration(
        color: _primaryLight,
        borderRadius: BorderRadius.circular(14),
        border: Border.all(color: _primary.withValues(alpha: 0.3)),
      ),
      child: Row(
        children: [
          Icon(Icons.biotech_rounded, color: _primaryDark, size: 20),
          const SizedBox(width: 10),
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
                Text(
                  [
                    test.priceLabel,
                    if (test.fastingRequired) 'Fasting required',
                    'Report in ~${test.reportTurnaroundHours}h',
                  ].join(' · '),
                  style: GoogleFonts.plusJakartaSans(
                    fontSize: 11.5,
                    fontWeight: FontWeight.w600,
                    color: _primaryDark,
                  ),
                ),
              ],
            ),
          ),
        ],
      ),
    );
  }

  Widget _buildAttachmentsSection() {
    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        Row(
          children: [
            Expanded(
              child: Text(
                'Prescription / Reference Photo',
                style: GoogleFonts.plusJakartaSans(
                  fontSize: 12.5,
                  fontWeight: FontWeight.w700,
                  color: TeritoryColors.textPrimary,
                ),
              ),
            ),
            TextButton.icon(
              onPressed: () => _pickAttachment(ImageSource.camera),
              icon: Icon(Icons.photo_camera_outlined, size: 16, color: _primary),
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
              onPressed: () => _pickAttachment(ImageSource.gallery),
              icon:
                  Icon(Icons.photo_library_outlined, size: 16, color: _primary),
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
        if (_attachments.isEmpty)
          Container(
            width: double.infinity,
            padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 10),
            decoration: BoxDecoration(
              color: TeritoryColors.background,
              borderRadius: BorderRadius.circular(12),
              border: Border.all(color: TeritoryColors.border),
            ),
            child: Text(
              'Attach a photo of your doctor Rx, medicine strip, or test slip (optional if listing items below).',
              style: GoogleFonts.plusJakartaSans(
                fontSize: 11.5,
                color: TeritoryColors.textSecondary,
              ),
            ),
          )
        else
          SizedBox(
            height: 78,
            child: ListView.separated(
              scrollDirection: Axis.horizontal,
              itemCount: _attachments.length,
              separatorBuilder: (_, _) => const SizedBox(width: 10),
              itemBuilder: (_, idx) {
                final att = _attachments[idx];
                return Stack(
                  children: [
                    ClipRRect(
                      borderRadius: BorderRadius.circular(12),
                      child: Container(
                        width: 78,
                        height: 78,
                        color: TeritoryColors.surfaceContainer,
                        child: att.localPath != null
                            ? Image.file(
                                File(att.localPath!),
                                fit: BoxFit.cover,
                              )
                            : CachedNetworkImage(
                                imageUrl: AppConfig.resolveMediaUrl(
                                  att.remoteUrl ?? '',
                                ),
                                fit: BoxFit.cover,
                                errorWidget: (_, _, _) => const Icon(
                                  Icons.receipt_long_rounded,
                                  color: TeritoryColors.textMuted,
                                ),
                              ),
                      ),
                    ),
                    if (att.isUploading)
                      Positioned.fill(
                        child: Container(
                          decoration: BoxDecoration(
                            color: Colors.black.withValues(alpha: 0.45),
                            borderRadius: BorderRadius.circular(12),
                          ),
                          child: const Center(
                            child: SizedBox(
                              width: 20,
                              height: 20,
                              child: CircularProgressIndicator(
                                strokeWidth: 2,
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
                        onTap: () => setState(() => _attachments.removeAt(idx)),
                        child: Container(
                          padding: const EdgeInsets.all(3),
                          decoration: BoxDecoration(
                            color: Colors.black.withValues(alpha: 0.65),
                            shape: BoxShape.circle,
                          ),
                          child: const Icon(
                            Icons.close_rounded,
                            size: 13,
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
    );
  }

  Widget _buildItemsBuilder() {
    final itemLabel = switch (_orderType) {
      MedServiceOrderType.pharmacyRx => 'Medicines List (Optional)',
      MedServiceOrderType.labTest => 'Tests Requested',
      MedServiceOrderType.equipmentRental => 'Equipment Items',
      MedServiceOrderType.homeCare => 'Care Services Needed',
    };

    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        Text(
          itemLabel,
          style: GoogleFonts.plusJakartaSans(
            fontSize: 12.5,
            fontWeight: FontWeight.w700,
            color: TeritoryColors.textPrimary,
          ),
        ),
        const SizedBox(height: 6),
        if (_items.isNotEmpty) ...[
          Wrap(
            spacing: 6,
            runSpacing: 6,
            children: [
              for (int i = 0; i < _items.length; i++)
                Chip(
                  backgroundColor: _primaryLight,
                  side: BorderSide(color: _primary.withValues(alpha: 0.3)),
                  label: Text(
                    '${_items[i]['name']}${_items[i]['qty'] != null ? ' · ${_items[i]['qty']}' : ''}',
                    style: GoogleFonts.plusJakartaSans(
                      fontSize: 12,
                      fontWeight: FontWeight.w700,
                      color: _primaryDark,
                    ),
                  ),
                  deleteIcon: const Icon(Icons.close_rounded, size: 15),
                  onDeleted: () => setState(() => _items.removeAt(i)),
                ),
            ],
          ),
          const SizedBox(height: 8),
        ],
        Row(
          children: [
            Expanded(
              flex: 3,
              child: TextField(
                controller: _itemNameCtrl,
                textCapitalization: TextCapitalization.words,
                onSubmitted: (_) => _addLineItem(),
                decoration: _inputDecoration(
                  hint: _orderType == MedServiceOrderType.pharmacyRx
                      ? 'Add medicine (e.g. Dolo 650)'
                      : 'Add item / test name',
                ),
              ),
            ),
            const SizedBox(width: 8),
            Expanded(
              flex: 2,
              child: TextField(
                controller: _itemQtyCtrl,
                onSubmitted: (_) => _addLineItem(),
                decoration: _inputDecoration(
                  hint: _orderType == MedServiceOrderType.pharmacyRx
                      ? 'Qty (1 strip)'
                      : 'Detail',
                ),
              ),
            ),
            const SizedBox(width: 6),
            IconButton.filled(
              onPressed: _addLineItem,
              style: IconButton.styleFrom(
                backgroundColor: _primary,
                foregroundColor: Colors.white,
                shape: RoundedRectangleBorder(
                  borderRadius: BorderRadius.circular(12),
                ),
              ),
              icon: const Icon(Icons.add_rounded),
              tooltip: 'Add Item',
            ),
          ],
        ),
      ],
    );
  }

  Widget _buildLabSchedulingSection() {
    final todayStr = DateFormat('d MMM').format(DateTime.now());
    final tomorrowStr =
        DateFormat('d MMM').format(DateTime.now().add(const Duration(days: 1)));

    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        Row(
          children: [
            Expanded(
              child: _dateChoiceCard(
                label: 'Today',
                subtitle: todayStr,
                selected: !_scheduleTomorrow,
                onTap: () => setState(() => _scheduleTomorrow = false),
              ),
            ),
            const SizedBox(width: 10),
            Expanded(
              child: _dateChoiceCard(
                label: 'Tomorrow',
                subtitle: tomorrowStr,
                selected: _scheduleTomorrow,
                onTap: () => setState(() => _scheduleTomorrow = true),
              ),
            ),
          ],
        ),
        const SizedBox(height: 12),
        Text(
          'Morning Fasting Window',
          style: GoogleFonts.plusJakartaSans(
            fontSize: 12.5,
            fontWeight: FontWeight.w700,
            color: TeritoryColors.textPrimary,
          ),
        ),
        const SizedBox(height: 6),
        Wrap(
          spacing: 8,
          runSpacing: 8,
          children: [
            for (final win in _fastingWindows)
              ChoiceChip(
                label: Text(win),
                selected: _selectedWindow == win,
                selectedColor: _primaryLight,
                backgroundColor: TeritoryColors.background,
                side: BorderSide(
                  color: _selectedWindow == win
                      ? _primary
                      : TeritoryColors.border,
                ),
                labelStyle: GoogleFonts.plusJakartaSans(
                  fontSize: 11.5,
                  fontWeight: FontWeight.w700,
                  color: _selectedWindow == win
                      ? _primaryDark
                      : TeritoryColors.textPrimary,
                ),
                onSelected: (_) => setState(() => _selectedWindow = win),
              ),
          ],
        ),
        const SizedBox(height: 12),
        _buildHomeServiceToggleCard(
          title: 'Request Home Sample Collection',
          subtitle: 'Phlebotomist collects blood/urine sample from your doorstep',
        ),
        if (_isHomeService) ...[
          const SizedBox(height: 10),
          _buildHomeAddressAndPinSection(),
        ],
      ],
    );
  }

  Widget _dateChoiceCard({
    required String label,
    required String subtitle,
    required bool selected,
    required VoidCallback onTap,
  }) {
    return InkWell(
      onTap: onTap,
      borderRadius: BorderRadius.circular(14),
      child: Container(
        padding: const EdgeInsets.symmetric(horizontal: 14, vertical: 11),
        decoration: BoxDecoration(
          color: selected ? _primaryLight : TeritoryColors.background,
          borderRadius: BorderRadius.circular(14),
          border: Border.all(
            color: selected ? _primary : TeritoryColors.border,
            width: selected ? 1.5 : 1,
          ),
        ),
        child: Row(
          children: [
            Icon(
              Icons.calendar_today_rounded,
              size: 16,
              color: selected ? _primaryDark : TeritoryColors.textSecondary,
            ),
            const SizedBox(width: 8),
            Expanded(
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Text(
                    label,
                    style: GoogleFonts.plusJakartaSans(
                      fontSize: 13,
                      fontWeight: FontWeight.w800,
                      color:
                          selected ? _primaryDark : TeritoryColors.textPrimary,
                    ),
                  ),
                  Text(
                    subtitle,
                    style: GoogleFonts.plusJakartaSans(
                      fontSize: 11,
                      color: TeritoryColors.textSecondary,
                    ),
                  ),
                ],
              ),
            ),
          ],
        ),
      ),
    );
  }

  Widget _buildHomeServiceToggleCard({
    required String title,
    required String subtitle,
  }) {
    return Container(
      decoration: BoxDecoration(
        color: _isHomeService ? _primaryLight : TeritoryColors.background,
        borderRadius: BorderRadius.circular(14),
        border: Border.all(
          color: _isHomeService ? _primary : TeritoryColors.border,
        ),
      ),
      child: SwitchListTile.adaptive(
        value: _isHomeService,
        activeTrackColor: _primary,
        title: Text(
          title,
          style: GoogleFonts.plusJakartaSans(
            fontSize: 13,
            fontWeight: FontWeight.w800,
            color: TeritoryColors.textPrimary,
          ),
        ),
        subtitle: Text(
          subtitle,
          style: GoogleFonts.plusJakartaSans(
            fontSize: 11.5,
            color: TeritoryColors.textSecondary,
          ),
        ),
        onChanged: (v) => setState(() => _isHomeService = v),
      ),
    );
  }

  Widget _buildHomeAddressAndPinSection() {
    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        TextFormField(
          controller: _addressCtrl,
          maxLines: 2,
          textCapitalization: TextCapitalization.sentences,
          validator: (v) {
            if (_isHomeService && (v == null || v.trim().isEmpty)) {
              return 'Enter home address / house name & landmark';
            }
            return null;
          },
          decoration: _inputDecoration(
            label: 'Home Address & Landmark *',
            hint: 'House / Flat no., street, nearby junction...',
            icon: Icons.home_outlined,
          ),
        ),
        const SizedBox(height: 10),
        Row(
          children: [
            Expanded(
              child: Text(
                'Pin Home GPS Location (Tap map)',
                style: GoogleFonts.plusJakartaSans(
                  fontSize: 12,
                  fontWeight: FontWeight.w700,
                  color: TeritoryColors.textPrimary,
                ),
              ),
            ),
            TextButton.icon(
              onPressed: _locatingGps ? null : _useMyGps,
              icon: _locatingGps
                  ? SizedBox(
                      width: 14,
                      height: 14,
                      child: CircularProgressIndicator(
                        strokeWidth: 2,
                        color: _primary,
                      ),
                    )
                  : Icon(Icons.my_location_rounded, size: 15, color: _primary),
              label: Text(
                'Use GPS',
                style: GoogleFonts.plusJakartaSans(
                  fontSize: 11.5,
                  fontWeight: FontWeight.w700,
                  color: _primary,
                ),
              ),
            ),
          ],
        ),
        ClipRRect(
          borderRadius: BorderRadius.circular(14),
          child: SizedBox(
            height: 145,
            child: Stack(
              children: [
                FlutterMap(
                  mapController: _mapController,
                  options: MapOptions(
                    initialCenter: _homePin,
                    initialZoom: 15.0,
                    onTap: (_, pt) => setState(() => _homePin = pt),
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
                          point: _homePin,
                          width: 42,
                          height: 42,
                          alignment: Alignment.topCenter,
                          child: Icon(
                            Icons.location_on_rounded,
                            size: 38,
                            color: _primary,
                          ),
                        ),
                      ],
                    ),
                  ],
                ),
                Positioned(
                  bottom: 8,
                  left: 8,
                  child: Container(
                    padding: const EdgeInsets.symmetric(
                      horizontal: 8,
                      vertical: 4,
                    ),
                    decoration: BoxDecoration(
                      color: Colors.black.withValues(alpha: 0.7),
                      borderRadius: BorderRadius.circular(8),
                    ),
                    child: Text(
                      '${_homePin.latitude.toStringAsFixed(4)}, ${_homePin.longitude.toStringAsFixed(4)}',
                      style: GoogleFonts.plusJakartaSans(
                        fontSize: 10.5,
                        color: Colors.white,
                        fontWeight: FontWeight.w600,
                      ),
                    ),
                  ),
                ),
              ],
            ),
          ),
        ),
      ],
    );
  }

  Widget _buildFacilitySelectionSection({
    required AsyncValue<List<MedFacilityModel>> nearbyAsync,
    required List<_FacilityChoice> choices,
  }) {
    final isMulti = _orderType == MedServiceOrderType.pharmacyRx;
    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        Row(
          children: [
            Expanded(
              child: _sectionTitle(
                isMulti
                    ? 'Select 1–3 Nearby Pharmacies *'
                    : 'Select Nearby Provider *',
              ),
            ),
            if (isMulti)
              Container(
                padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 3),
                decoration: BoxDecoration(
                  color: _primaryLight,
                  borderRadius: BorderRadius.circular(10),
                ),
                child: Text(
                  '${_selectedFacilityIds.length}/3 selected',
                  style: GoogleFonts.plusJakartaSans(
                    fontSize: 11,
                    fontWeight: FontWeight.w800,
                    color: _primaryDark,
                  ),
                ),
              ),
          ],
        ),
        const SizedBox(height: 4),
        Row(
          children: [
            Expanded(
              child: Text(
                isMulti
                    ? 'Forwarding to multiple pharmacies lets you compare quotes & stock.'
                    : 'Choose the clinic, lab, or agency to fulfill this request.',
                style: GoogleFonts.plusJakartaSans(
                  fontSize: 11.5,
                  color: TeritoryColors.textSecondary,
                ),
              ),
            ),
            TextButton(
              onPressed: () => setState(
                () => _showAllNearbyFacilities = !_showAllNearbyFacilities,
              ),
              child: Text(
                _showAllNearbyFacilities ? 'Matching Only' : 'Show All Nearby',
                style: GoogleFonts.plusJakartaSans(
                  fontSize: 11.5,
                  fontWeight: FontWeight.w700,
                  color: _primary,
                ),
              ),
            ),
          ],
        ),
        const SizedBox(height: 6),
        if (nearbyAsync.isLoading && choices.isEmpty)
          Padding(
            padding: const EdgeInsets.symmetric(vertical: 20),
            child: Center(child: CircularProgressIndicator(color: _primary)),
          )
        else if (choices.isEmpty)
          Container(
            width: double.infinity,
            padding: const EdgeInsets.all(16),
            decoration: BoxDecoration(
              color: TeritoryColors.background,
              borderRadius: BorderRadius.circular(14),
              border: Border.all(color: TeritoryColors.border),
            ),
            child: Text(
              'No nearby facilities found yet. Try widening search radius or refreshing map.',
              textAlign: TextAlign.center,
              style: GoogleFonts.plusJakartaSans(
                fontSize: 12,
                color: TeritoryColors.textSecondary,
              ),
            ),
          )
        else
          Column(
            children: [
              for (final f in choices)
                _buildFacilityChoiceCard(f, isMulti: isMulti),
            ],
          ),
      ],
    );
  }

  Widget _buildFacilityChoiceCard(
    _FacilityChoice facility, {
    required bool isMulti,
  }) {
    final selected = _selectedFacilityIds.contains(facility.id);
    return InkWell(
      onTap: () => _toggleFacility(facility.id),
      borderRadius: BorderRadius.circular(14),
      child: Container(
        margin: const EdgeInsets.only(bottom: 8),
        padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 11),
        decoration: BoxDecoration(
          color: selected ? _primaryLight : TeritoryColors.background,
          borderRadius: BorderRadius.circular(14),
          border: Border.all(
            color: selected ? _primary : TeritoryColors.border,
            width: selected ? 1.5 : 1,
          ),
        ),
        child: Row(
          children: [
            Icon(
              isMulti
                  ? (selected
                      ? Icons.check_box_rounded
                      : Icons.check_box_outline_blank_rounded)
                  : (selected
                      ? Icons.radio_button_checked_rounded
                      : Icons.radio_button_off_rounded),
              color: selected ? _primary : TeritoryColors.textMuted,
              size: 21,
            ),
            const SizedBox(width: 10),
            Expanded(
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Text(
                    facility.name,
                    maxLines: 1,
                    overflow: TextOverflow.ellipsis,
                    style: GoogleFonts.plusJakartaSans(
                      fontSize: 13.5,
                      fontWeight: FontWeight.w800,
                      color: TeritoryColors.textPrimary,
                    ),
                  ),
                  Text(
                    [
                      facility.typeLabel,
                      if (facility.locality.isNotEmpty) facility.locality,
                      if (facility.etaLabel.isNotEmpty) facility.etaLabel,
                    ].join(' · '),
                    maxLines: 1,
                    overflow: TextOverflow.ellipsis,
                    style: GoogleFonts.plusJakartaSans(
                      fontSize: 11.5,
                      color: TeritoryColors.textSecondary,
                    ),
                  ),
                ],
              ),
            ),
            Container(
              padding: const EdgeInsets.symmetric(horizontal: 7, vertical: 3),
              decoration: BoxDecoration(
                color: facility.isOpenNow
                    ? TeritoryColors.emeraldGreen.withValues(alpha: 0.14)
                    : TeritoryColors.surfaceContainer,
                borderRadius: BorderRadius.circular(8),
              ),
              child: Text(
                facility.isOpenNow ? 'Open' : 'Closed',
                style: GoogleFonts.plusJakartaSans(
                  fontSize: 10.5,
                  fontWeight: FontWeight.w700,
                  color: facility.isOpenNow
                      ? TeritoryColors.emeraldGreen
                      : TeritoryColors.textSecondary,
                ),
              ),
            ),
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

  Widget _buildSubmitBar() {
    final count = _selectedFacilityIds.length;
    final buttonText = switch (_orderType) {
      MedServiceOrderType.pharmacyRx => count > 1
          ? 'Forward Rx to $count Pharmacies'
          : 'Forward Rx to Pharmacy',
      MedServiceOrderType.labTest => _isHomeService
          ? 'Book Home Sample Collection'
          : 'Request Lab Test',
      MedServiceOrderType.equipmentRental => 'Request Equipment Quote',
      MedServiceOrderType.homeCare => 'Request Home Nursing',
    };

    return Container(
      padding: const EdgeInsets.fromLTRB(20, 10, 20, 18),
      decoration: const BoxDecoration(
        color: Colors.white,
        border: Border(top: BorderSide(color: TeritoryColors.border)),
      ),
      child: SizedBox(
        width: double.infinity,
        height: 50,
        child: FilledButton.icon(
          onPressed: _submitting || _uploading ? null : _submit,
          style: FilledButton.styleFrom(
            backgroundColor: _primary,
            disabledBackgroundColor: _primary.withValues(alpha: 0.45),
            foregroundColor: Colors.white,
            shape: RoundedRectangleBorder(
              borderRadius: BorderRadius.circular(14),
            ),
          ),
          icon: _submitting
              ? const SizedBox(
                  width: 18,
                  height: 18,
                  child: CircularProgressIndicator(
                    strokeWidth: 2.2,
                    color: Colors.white,
                  ),
                )
              : const Icon(Icons.send_rounded, size: 19),
          label: Text(
            buttonText,
            style: GoogleFonts.plusJakartaSans(
              fontSize: 15,
              fontWeight: FontWeight.w800,
            ),
          ),
        ),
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
      isDense: true,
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

class _AttachmentDraft {
  const _AttachmentDraft({
    this.localPath,
    this.remoteUrl,
    this.isUploading = false,
  });

  final String? localPath;
  final String? remoteUrl;
  final bool isUploading;
}

class _FacilityChoice {
  const _FacilityChoice({
    required this.id,
    required this.name,
    required this.locality,
    required this.typeLabel,
    required this.etaLabel,
    required this.isOpenNow,
    required this.matchesType,
  });

  final String id;
  final String name;
  final String locality;
  final String typeLabel;
  final String etaLabel;
  final bool isOpenNow;
  final bool matchesType;
}
