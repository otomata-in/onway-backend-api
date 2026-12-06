import 'package:cached_network_image/cached_network_image.dart';
import 'package:flutter/material.dart';
import 'package:flutter/services.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:google_fonts/google_fonts.dart';
import 'package:intl/intl.dart';

import '../../../../core/providers/auth_provider.dart';
import '../../../../core/services/api_service.dart';
import '../../../../core/theme/mode_theme.dart';
import '../../../../core/theme/teritory_theme.dart';
import '../../application/med_provider.dart';
import '../../data/med_models.dart';

/// Quick booking bottom sheet for confirming a discrete consultation slot or
/// joining a live OP token queue for a doctor at a medical facility.
class QuickBookSheet extends ConsumerStatefulWidget {
  const QuickBookSheet({
    super.key,
    required this.facility,
    required this.doctor,
    this.preselectedSlot,
    required this.dateStr,
    this.transport = MedTransportMode.twoWheeler,
  });

  final MedFacilityModel facility;
  final MedDoctorModel doctor;
  final MedSlotPreview? preselectedSlot;
  final String dateStr;
  final MedTransportMode transport;

  static Future<MedAppointmentModel?> show(
    BuildContext context, {
    required MedFacilityModel facility,
    required MedDoctorModel doctor,
    MedSlotPreview? preselectedSlot,
    required String dateStr,
    MedTransportMode transport = MedTransportMode.twoWheeler,
  }) {
    return showModalBottomSheet<MedAppointmentModel?>(
      context: context,
      isScrollControlled: true,
      useSafeArea: true,
      backgroundColor: Colors.transparent,
      builder: (_) => QuickBookSheet(
        facility: facility,
        doctor: doctor,
        preselectedSlot: preselectedSlot,
        dateStr: dateStr,
        transport: transport,
      ),
    );
  }

  @override
  ConsumerState<QuickBookSheet> createState() => _QuickBookSheetState();
}

class _QuickBookSheetState extends ConsumerState<QuickBookSheet> {
  static const _selfVirtualId = '__self_virtual__';
  static const _relationOptions = [
    'Parent',
    'Spouse',
    'Child',
    'Sibling',
    'Self',
    'Other',
  ];
  static const _genderOptions = ['Male', 'Female', 'Other'];

  final TextEditingController _symptomsCtrl = TextEditingController();
  final TextEditingController _newMemberNameCtrl = TextEditingController();
  final TextEditingController _newMemberAgeCtrl = TextEditingController();

  String? _selectedMemberKey;
  bool _hasManualSelection = false;

  bool _showNewMemberForm = false;
  String _newMemberRelation = 'Parent';
  String _newMemberGender = 'Female';
  bool _isSavingMember = false;
  String? _memberFormError;

  bool _isSubmitting = false;
  String? _submitError;
  MedAppointmentModel? _createdAppointment;

  Color get _primary => TeritoryModeTheme.med.primary;
  Color get _primaryLight => TeritoryModeTheme.med.primaryLight;
  Color get _primaryDark => TeritoryModeTheme.med.primaryDark;

  @override
  void dispose() {
    _symptomsCtrl.dispose();
    _newMemberNameCtrl.dispose();
    _newMemberAgeCtrl.dispose();
    super.dispose();
  }

  int? get _estimatedReachMin => widget.facility.etaFor(widget.transport);

  bool get _isTokenMode => widget.preselectedSlot == null;

  DateTime? _parseDateStr(String raw) {
    final trimmed = raw.trim();
    if (trimmed.isEmpty) return null;
    return DateTime.tryParse(trimmed);
  }

  String _todayDateStr() {
    final now = DateTime.now();
    return '${now.year.toString().padLeft(4, '0')}-'
        '${now.month.toString().padLeft(2, '0')}-'
        '${now.day.toString().padLeft(2, '0')}';
  }

  bool get _isBookingToday => widget.dateStr.trim() == _todayDateStr();

  int? _parseHHmmToMinutes(String hhmm) {
    final match = RegExp(r'^(\d{1,2}):(\d{2})$').firstMatch(hhmm.trim());
    if (match == null) return null;
    final h = int.tryParse(match.group(1)!);
    final m = int.tryParse(match.group(2)!);
    if (h == null || m == null || h < 0 || h > 23 || m < 0 || m > 59) {
      return null;
    }
    return h * 60 + m;
  }

  String _formatHHmmTo12h(String hhmm) {
    final mins = _parseHHmmToMinutes(hhmm);
    if (mins == null) return hhmm;
    final h24 = mins ~/ 60;
    final m = mins % 60;
    final period = h24 >= 12 ? 'PM' : 'AM';
    final h12 = h24 % 12 == 0 ? 12 : h24 % 12;
    return '$h12:${m.toString().padLeft(2, '0')} $period';
  }

  String _formatReadableDate(String dateStr) {
    final dt = _parseDateStr(dateStr);
    if (dt == null) return dateStr;
    final now = DateTime.now();
    final today = DateTime(now.year, now.month, now.day);
    final target = DateTime(dt.year, dt.month, dt.day);
    final diff = target.difference(today).inDays;
    final formatted = DateFormat('EEE, d MMM').format(dt);
    if (diff == 0) return 'Today · $formatted';
    if (diff == 1) return 'Tomorrow · $formatted';
    return formatted;
  }

  bool _isSlotTight(MedSlotPreview slot, int? etaMin) {
    if (!slot.isReachable) return true;
    if (!_isBookingToday || etaMin == null) return false;
    final slotMin = _parseHHmmToMinutes(slot.startTime);
    if (slotMin == null) return false;
    final now = DateTime.now();
    final nowMin = now.hour * 60 + now.minute;
    return slotMin < nowMin + etaMin + 5;
  }

  String _estimatedArrivalClockLabel(int? etaMin) {
    if (etaMin == null) return 'soon';
    final arrival = DateTime.now().add(Duration(minutes: etaMin));
    return DateFormat('h:mm a').format(arrival);
  }

  MedSessionPeriod _inferSessionForToken() {
    final tokenSession = widget.doctor.tokenSummary?.session;
    if (tokenSession != null) return tokenSession;
    final hour = DateTime.now().hour;
    if (hour < 12) return MedSessionPeriod.morning;
    if (hour < 16) return MedSessionPeriod.afternoon;
    if (hour < 21) return MedSessionPeriod.evening;
    return MedSessionPeriod.night;
  }

  List<_PatientChoice> _buildPatientChoices(
    List<PatientMemberModel> members,
    String selfDisplayName,
    String selfPhone,
  ) {
    final resolvedSelfName =
        (selfDisplayName.trim().isNotEmpty &&
                selfDisplayName.trim() != 'Traveler')
            ? selfDisplayName.trim()
            : 'Self';

    final hasSelfMember = members.any(
      (m) => m.relation.trim().toLowerCase() == 'self',
    );

    final choices = <_PatientChoice>[];
    if (!hasSelfMember) {
      choices.add(
        _PatientChoice(
          key: _selfVirtualId,
          memberId: null,
          name: resolvedSelfName,
          relation: 'Self',
          phone: selfPhone,
          isDefault: false,
        ),
      );
    }

    for (final m in members) {
      choices.add(
        _PatientChoice(
          key: m.id,
          memberId: m.id,
          name: m.name,
          relation: m.relation.isNotEmpty ? m.relation : 'Family',
          age: m.age,
          gender: m.gender,
          phone: (m.phone != null && m.phone!.trim().isNotEmpty)
              ? m.phone!.trim()
              : selfPhone,
          isDefault: m.isDefault,
        ),
      );
    }
    return choices;
  }

  _PatientChoice _resolveSelectedChoice(List<_PatientChoice> choices) {
    if (_hasManualSelection && _selectedMemberKey != null) {
      for (final c in choices) {
        if (c.key == _selectedMemberKey) return c;
      }
    }
    for (final c in choices) {
      if (c.isDefault) return c;
    }
    for (final c in choices) {
      if (c.relation.trim().toLowerCase() == 'self') return c;
    }
    return choices.first;
  }

  Future<PatientMemberModel?> _saveNewFamilyMember() async {
    final name = _newMemberNameCtrl.text.trim();
    if (name.isEmpty) {
      setState(() => _memberFormError = 'Enter the member\'s name');
      return null;
    }
    final rawAge = _newMemberAgeCtrl.text.trim();
    int? parsedAge;
    if (rawAge.isNotEmpty) {
      parsedAge = int.tryParse(rawAge);
      if (parsedAge == null || parsedAge < 0 || parsedAge > 130) {
        setState(() => _memberFormError = 'Enter a valid age (0–130)');
        return null;
      }
    }

    setState(() {
      _isSavingMember = true;
      _memberFormError = null;
    });

    try {
      final saved = await ref.read(myFamilyMembersProvider.notifier).upsertMember(
            name: name,
            relation: _newMemberRelation,
            age: parsedAge,
            gender: _newMemberGender,
          );
      if (!mounted) return null;
      _newMemberNameCtrl.clear();
      _newMemberAgeCtrl.clear();
      setState(() {
        _isSavingMember = false;
        _showNewMemberForm = false;
        _selectedMemberKey = saved.id;
        _hasManualSelection = true;
      });
      return saved;
    } on ApiException catch (e) {
      if (!mounted) return null;
      setState(() {
        _isSavingMember = false;
        _memberFormError = e.message;
      });
      return null;
    } catch (_) {
      if (!mounted) return null;
      setState(() {
        _isSavingMember = false;
        _memberFormError = 'Could not save family member. Please try again.';
      });
      return null;
    }
  }

  Future<void> _confirmBooking(_PatientChoice currentChoice) async {
    if (_isSubmitting || _isSavingMember) return;

    var activeChoice = currentChoice;
    if (_showNewMemberForm && _newMemberNameCtrl.text.trim().isNotEmpty) {
      final saved = await _saveNewFamilyMember();
      if (saved == null) return;
      activeChoice = _PatientChoice(
        key: saved.id,
        memberId: saved.id,
        name: saved.name,
        relation: saved.relation,
        age: saved.age,
        gender: saved.gender,
        phone: saved.phone ?? activeChoice.phone,
        isDefault: saved.isDefault,
      );
    }

    setState(() {
      _isSubmitting = true;
      _submitError = null;
    });

    final slot = widget.preselectedSlot;
    final etaMin = _estimatedReachMin;

    try {
      final created =
          await ref.read(myMedAppointmentsProvider.notifier).bookAppointment(
                facilityId: widget.facility.id,
                doctorId: widget.doctor.id,
                patientMemberId: activeChoice.memberId,
                patientName: activeChoice.name.trim().isNotEmpty
                    ? activeChoice.name.trim()
                    : 'Patient',
                patientPhone: activeChoice.phone,
                patientAge: activeChoice.age,
                patientGender: activeChoice.gender,
                appointmentDate: widget.dateStr,
                session: slot?.session ?? _inferSessionForToken(),
                slotStartTime: slot?.startTime ?? '',
                slotEndTime: slot?.endTime ?? '',
                bookingMode: slot != null
                    ? MedBookingMode.timeSlot
                    : MedBookingMode.tokenQueue,
                symptomsNote: _symptomsCtrl.text.trim(),
                estimatedReachMin: etaMin,
              );

      if (!mounted) return;
      setState(() {
        _isSubmitting = false;
        _createdAppointment = created;
      });
    } on ApiException catch (e) {
      if (!mounted) return;
      if (e.statusCode == 409) {
        ref.invalidate(doctorSlotsProvider);
      }
      setState(() {
        _isSubmitting = false;
        _submitError = e.message;
      });
    } catch (_) {
      if (!mounted) return;
      setState(() {
        _isSubmitting = false;
        _submitError =
            'Unable to confirm booking right now. Please check your connection and try again.';
      });
    }
  }

  @override
  Widget build(BuildContext context) {
    final bottomInset = MediaQuery.of(context).viewInsets.bottom;
    final maxHeight = MediaQuery.of(context).size.height * 0.90;

    return PopScope(
      canPop: _createdAppointment == null,
      onPopInvokedWithResult: (didPop, _) {
        if (didPop) return;
        if (_createdAppointment != null) {
          Navigator.of(context).pop(_createdAppointment);
        }
      },
      child: Padding(
        padding: EdgeInsets.only(bottom: bottomInset),
        child: ConstrainedBox(
          constraints: BoxConstraints(maxHeight: maxHeight),
          child: Container(
            width: double.infinity,
            decoration: const BoxDecoration(
              color: Colors.white,
              borderRadius: BorderRadius.vertical(top: Radius.circular(28)),
            ),
            child: Column(
              mainAxisSize: MainAxisSize.min,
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
                const SizedBox(height: 6),
                Flexible(
                  child: SingleChildScrollView(
                    padding: const EdgeInsets.fromLTRB(20, 8, 20, 22),
                    child: AnimatedSwitcher(
                      duration: const Duration(milliseconds: 240),
                      child: _createdAppointment != null
                          ? _buildConfirmedPass(
                              context,
                              _createdAppointment!,
                            )
                          : _buildBookingForm(context),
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

  Widget _buildBookingForm(BuildContext context) {
    final membersAsync = ref.watch(myFamilyMembersProvider);
    final currentUser = ref.watch(currentUserProvider);
    final members = membersAsync.valueOrNull ?? const <PatientMemberModel>[];
    final choices = _buildPatientChoices(
      members,
      currentUser.displayName,
      currentUser.phone,
    );
    final selectedChoice = _resolveSelectedChoice(choices);

    final etaMin = _estimatedReachMin;
    final slot = widget.preselectedSlot;

    return Column(
      key: const ValueKey('quick_book_form'),
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        _buildTopTitleRow(context),
        const SizedBox(height: 14),
        _buildDoctorHeaderCard(etaMin),
        const SizedBox(height: 14),
        if (slot != null)
          _buildSelectedSlotCard(slot, etaMin)
        else
          _buildLiveTokenCard(etaMin),
        const SizedBox(height: 18),
        _buildWhoIsVisitingSection(
          membersAsync: membersAsync,
          choices: choices,
          selectedChoice: selectedChoice,
        ),
        const SizedBox(height: 16),
        Text(
          'Symptoms / Visit Note',
          style: GoogleFonts.plusJakartaSans(
            fontSize: 13.5,
            fontWeight: FontWeight.w700,
            color: TeritoryColors.textPrimary,
          ),
        ),
        const SizedBox(height: 8),
        TextField(
          controller: _symptomsCtrl,
          maxLines: 2,
          textCapitalization: TextCapitalization.sentences,
          style: GoogleFonts.plusJakartaSans(
            fontSize: 13.5,
            color: TeritoryColors.textPrimary,
          ),
          decoration: InputDecoration(
            hintText: 'E.g. Fever since 2 days, sore throat, follow-up...',
            hintStyle: GoogleFonts.plusJakartaSans(
              fontSize: 13,
              color: TeritoryColors.textMuted,
            ),
            filled: true,
            fillColor: TeritoryColors.surfaceContainer,
            contentPadding: const EdgeInsets.symmetric(
              horizontal: 14,
              vertical: 12,
            ),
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
          ),
        ),
        if (_submitError != null) ...[
          const SizedBox(height: 14),
          _buildErrorBanner(_submitError!),
        ],
        const SizedBox(height: 18),
        SizedBox(
          width: double.infinity,
          height: 52,
          child: FilledButton(
            onPressed: _isSubmitting || _isSavingMember
                ? null
                : () => _confirmBooking(selectedChoice),
            style: FilledButton.styleFrom(
              backgroundColor: _primary,
              disabledBackgroundColor: _primary.withValues(alpha: 0.45),
              foregroundColor: Colors.white,
              shape: RoundedRectangleBorder(
                borderRadius: BorderRadius.circular(16),
              ),
              elevation: 0,
            ),
            child: _isSubmitting
                ? const SizedBox(
                    width: 22,
                    height: 22,
                    child: CircularProgressIndicator(
                      strokeWidth: 2.4,
                      color: Colors.white,
                    ),
                  )
                : Row(
                    mainAxisAlignment: MainAxisAlignment.center,
                    children: [
                      const Icon(Icons.check_circle_outline_rounded, size: 20),
                      const SizedBox(width: 8),
                      Flexible(
                        child: Text(
                          _isTokenMode
                              ? 'Confirm Live OP Token · ${widget.doctor.feeLabel}'
                              : 'Confirm Booking · ${widget.doctor.feeLabel}',
                          overflow: TextOverflow.ellipsis,
                          style: GoogleFonts.plusJakartaSans(
                            fontSize: 15,
                            fontWeight: FontWeight.w800,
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

  Widget _buildTopTitleRow(BuildContext context) {
    return Row(
      children: [
        Container(
          width: 38,
          height: 38,
          decoration: BoxDecoration(
            color: _primaryLight,
            borderRadius: BorderRadius.circular(12),
          ),
          child: Icon(
            _isTokenMode
                ? Icons.confirmation_number_rounded
                : Icons.event_available_rounded,
            color: _primary,
            size: 20,
          ),
        ),
        const SizedBox(width: 12),
        Expanded(
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Text(
                _isTokenMode ? 'Take Live OP Token' : 'Quick Book Consultation',
                style: GoogleFonts.plusJakartaSans(
                  fontSize: 17,
                  fontWeight: FontWeight.w800,
                  color: TeritoryColors.textPrimary,
                ),
              ),
              Text(
                widget.facility.name,
                maxLines: 1,
                overflow: TextOverflow.ellipsis,
                style: GoogleFonts.plusJakartaSans(
                  fontSize: 12.5,
                  fontWeight: FontWeight.w500,
                  color: TeritoryColors.textSecondary,
                ),
              ),
            ],
          ),
        ),
        IconButton(
          onPressed: () => Navigator.of(context).pop(),
          icon: const Icon(Icons.close_rounded, size: 22),
          color: TeritoryColors.textSecondary,
          tooltip: 'Close',
        ),
      ],
    );
  }

  Widget _buildDoctorHeaderCard(int? etaMin) {
    final doc = widget.doctor;
    final effectiveFee = widget.preselectedSlot?.consultationFee != null
        ? formatMedFee(widget.preselectedSlot!.consultationFee)
        : doc.feeLabel;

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
          Row(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              _DoctorAvatar(
                avatarUrl: doc.avatarUrl,
                fallbackIcon: doc.specialty.icon,
                accent: _primary,
                accentLight: _primaryLight,
              ),
              const SizedBox(width: 12),
              Expanded(
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Text(
                      doc.name,
                      style: GoogleFonts.plusJakartaSans(
                        fontSize: 15.5,
                        fontWeight: FontWeight.w800,
                        color: TeritoryColors.textPrimary,
                      ),
                    ),
                    if (doc.qualification.trim().isNotEmpty) ...[
                      const SizedBox(height: 2),
                      Text(
                        doc.qualification,
                        style: GoogleFonts.plusJakartaSans(
                          fontSize: 12,
                          fontWeight: FontWeight.w600,
                          color: TeritoryColors.textSecondary,
                        ),
                      ),
                    ],
                    const SizedBox(height: 4),
                    Text(
                      doc.specialty.bilingualLabel,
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
          const SizedBox(height: 12),
          Wrap(
            spacing: 8,
            runSpacing: 8,
            crossAxisAlignment: WrapCrossAlignment.center,
            children: [
              _InfoChip(
                icon: Icons.payments_outlined,
                label: '$effectiveFee · Pay at clinic / UPI',
                bgColor: Colors.white,
                borderColor: TeritoryColors.border,
                fgColor: TeritoryColors.textPrimary,
              ),
              if (etaMin != null)
                _InfoChip(
                  icon: widget.transport.icon,
                  label: '~$etaMin min by ${widget.transport.shortLabel}',
                  bgColor: _primaryLight,
                  borderColor: _primary.withValues(alpha: 0.25),
                  fgColor: _primaryDark,
                ),
            ],
          ),
        ],
      ),
    );
  }

  Widget _buildSelectedSlotCard(MedSlotPreview slot, int? etaMin) {
    final isTight = _isSlotTight(slot, etaMin);
    final arrivalClock = _estimatedArrivalClockLabel(etaMin);

    return Container(
      width: double.infinity,
      padding: const EdgeInsets.all(14),
      decoration: BoxDecoration(
        color: isTight
            ? Colors.amber.shade50
            : _primaryLight.withValues(alpha: 0.65),
        borderRadius: BorderRadius.circular(16),
        border: Border.all(
          color: isTight
              ? Colors.amber.shade300
              : _primary.withValues(alpha: 0.30),
        ),
      ),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Row(
            children: [
              Icon(
                Icons.access_time_filled_rounded,
                size: 18,
                color: isTight ? Colors.amber.shade800 : _primaryDark,
              ),
              const SizedBox(width: 8),
              Expanded(
                child: Text(
                  '${slot.label} · ${_formatReadableDate(widget.dateStr)}',
                  style: GoogleFonts.plusJakartaSans(
                    fontSize: 14,
                    fontWeight: FontWeight.w800,
                    color: TeritoryColors.textPrimary,
                  ),
                ),
              ),
              Container(
                padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 3),
                decoration: BoxDecoration(
                  color: Colors.white,
                  borderRadius: BorderRadius.circular(20),
                  border: Border.all(
                    color: isTight
                        ? Colors.amber.shade300
                        : _primary.withValues(alpha: 0.25),
                  ),
                ),
                child: Text(
                  slot.session.label,
                  style: GoogleFonts.plusJakartaSans(
                    fontSize: 11,
                    fontWeight: FontWeight.w700,
                    color: isTight ? Colors.amber.shade900 : _primaryDark,
                  ),
                ),
              ),
            ],
          ),
          if (isTight) ...[
            const SizedBox(height: 10),
            Container(
              padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 7),
              decoration: BoxDecoration(
                color: Colors.amber.shade100.withValues(alpha: 0.7),
                borderRadius: BorderRadius.circular(10),
              ),
              child: Row(
                children: [
                  Icon(
                    Icons.warning_amber_rounded,
                    size: 17,
                    color: Colors.amber.shade900,
                  ),
                  const SizedBox(width: 7),
                  Expanded(
                    child: Text(
                      etaMin != null
                          ? 'Travel time may make this tight — reach at ~$arrivalClock'
                          : 'Travel time may make this tight — plan to leave right away',
                      style: GoogleFonts.plusJakartaSans(
                        fontSize: 12,
                        fontWeight: FontWeight.w700,
                        color: Colors.amber.shade900,
                      ),
                    ),
                  ),
                ],
              ),
            ),
          ],
        ],
      ),
    );
  }

  Widget _buildLiveTokenCard(int? etaMin) {
    final tokenSummary = widget.doctor.tokenSummary;
    final serving =
        tokenSummary?.currentServingToken ?? widget.doctor.currentServingToken;
    final nextToken = tokenSummary?.nextTokenNumber ?? (serving + 1);
    final estWait = tokenSummary?.estimatedWaitMin ??
        (widget.doctor.slotDurationMin > 0
            ? widget.doctor.slotDurationMin
            : 15);

    return Container(
      width: double.infinity,
      padding: const EdgeInsets.all(14),
      decoration: BoxDecoration(
        color: _primaryLight.withValues(alpha: 0.7),
        borderRadius: BorderRadius.circular(16),
        border: Border.all(color: _primary.withValues(alpha: 0.30)),
      ),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Row(
            children: [
              Container(
                padding: const EdgeInsets.symmetric(horizontal: 9, vertical: 4),
                decoration: BoxDecoration(
                  color: _primary,
                  borderRadius: BorderRadius.circular(8),
                ),
                child: Text(
                  'LIVE OP TOKEN',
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
                  _formatReadableDate(widget.dateStr),
                  textAlign: TextAlign.right,
                  style: GoogleFonts.plusJakartaSans(
                    fontSize: 12,
                    fontWeight: FontWeight.w600,
                    color: _primaryDark,
                  ),
                ),
              ),
            ],
          ),
          const SizedBox(height: 10),
          Text(
            'Token #$nextToken · Est. Wait ~${estWait}m',
            style: GoogleFonts.plusJakartaSans(
              fontSize: 15.5,
              fontWeight: FontWeight.w800,
              color: TeritoryColors.textPrimary,
            ),
          ),
          const SizedBox(height: 4),
          Wrap(
            spacing: 10,
            runSpacing: 4,
            children: [
              Text(
                'Now serving #$serving',
                style: GoogleFonts.plusJakartaSans(
                  fontSize: 12.5,
                  fontWeight: FontWeight.w600,
                  color: TeritoryColors.textSecondary,
                ),
              ),
              if (etaMin != null)
                Text(
                  '• Reach in ~$etaMin min',
                  style: GoogleFonts.plusJakartaSans(
                    fontSize: 12.5,
                    fontWeight: FontWeight.w600,
                    color: _primaryDark,
                  ),
                ),
            ],
          ),
        ],
      ),
    );
  }

  Widget _buildWhoIsVisitingSection({
    required AsyncValue<List<PatientMemberModel>> membersAsync,
    required List<_PatientChoice> choices,
    required _PatientChoice selectedChoice,
  }) {
    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        Row(
          children: [
            Text(
              'Who is visiting?',
              style: GoogleFonts.plusJakartaSans(
                fontSize: 13.5,
                fontWeight: FontWeight.w700,
                color: TeritoryColors.textPrimary,
              ),
            ),
            const SizedBox(width: 8),
            if (membersAsync.isLoading)
              SizedBox(
                width: 14,
                height: 14,
                child: CircularProgressIndicator(
                  strokeWidth: 2,
                  color: _primary,
                ),
              ),
            const Spacer(),
            GestureDetector(
              onTap: () {
                setState(() {
                  _showNewMemberForm = !_showNewMemberForm;
                  _memberFormError = null;
                });
              },
              child: Padding(
                padding: const EdgeInsets.symmetric(vertical: 2),
                child: Text(
                  _showNewMemberForm ? 'Close' : '+ New Member',
                  style: GoogleFonts.plusJakartaSans(
                    fontSize: 12.5,
                    fontWeight: FontWeight.w700,
                    color: _primary,
                  ),
                ),
              ),
            ),
          ],
        ),
        const SizedBox(height: 10),
        SingleChildScrollView(
          scrollDirection: Axis.horizontal,
          child: Row(
            children: [
              for (final choice in choices) ...[
                _MemberChip(
                  name: choice.name,
                  subtitle: choice.age != null
                      ? '${choice.relation} · ${choice.age}y'
                      : choice.relation,
                  selected:
                      !_showNewMemberForm && choice.key == selectedChoice.key,
                  primary: _primary,
                  primaryLight: _primaryLight,
                  primaryDark: _primaryDark,
                  onTap: () {
                    setState(() {
                      _selectedMemberKey = choice.key;
                      _hasManualSelection = true;
                      _showNewMemberForm = false;
                      _memberFormError = null;
                    });
                  },
                ),
                const SizedBox(width: 8),
              ],
              _AddMemberChip(
                isExpanded: _showNewMemberForm,
                primary: _primary,
                primaryLight: _primaryLight,
                onTap: () {
                  setState(() {
                    _showNewMemberForm = !_showNewMemberForm;
                    _memberFormError = null;
                  });
                },
              ),
            ],
          ),
        ),
        if (_showNewMemberForm) ...[
          const SizedBox(height: 12),
          _buildNewMemberInlineCard(),
        ],
      ],
    );
  }

  Widget _buildNewMemberInlineCard() {
    return Container(
      padding: const EdgeInsets.all(14),
      decoration: BoxDecoration(
        color: TeritoryColors.background,
        borderRadius: BorderRadius.circular(16),
        border: Border.all(color: _primary.withValues(alpha: 0.25)),
      ),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Text(
            'Add Family Member',
            style: GoogleFonts.plusJakartaSans(
              fontSize: 13,
              fontWeight: FontWeight.w800,
              color: TeritoryColors.textPrimary,
            ),
          ),
          const SizedBox(height: 10),
          Row(
            children: [
              Expanded(
                flex: 3,
                child: TextField(
                  controller: _newMemberNameCtrl,
                  textCapitalization: TextCapitalization.words,
                  style: GoogleFonts.plusJakartaSans(fontSize: 13.5),
                  decoration: InputDecoration(
                    labelText: 'Full Name',
                    labelStyle: GoogleFonts.plusJakartaSans(fontSize: 12),
                    isDense: true,
                    filled: true,
                    fillColor: Colors.white,
                    border: OutlineInputBorder(
                      borderRadius: BorderRadius.circular(12),
                      borderSide:
                          const BorderSide(color: TeritoryColors.border),
                    ),
                    enabledBorder: OutlineInputBorder(
                      borderRadius: BorderRadius.circular(12),
                      borderSide:
                          const BorderSide(color: TeritoryColors.border),
                    ),
                    focusedBorder: OutlineInputBorder(
                      borderRadius: BorderRadius.circular(12),
                      borderSide: BorderSide(color: _primary, width: 1.4),
                    ),
                  ),
                ),
              ),
              const SizedBox(width: 10),
              Expanded(
                flex: 1,
                child: TextField(
                  controller: _newMemberAgeCtrl,
                  keyboardType: TextInputType.number,
                  style: GoogleFonts.plusJakartaSans(fontSize: 13.5),
                  decoration: InputDecoration(
                    labelText: 'Age',
                    labelStyle: GoogleFonts.plusJakartaSans(fontSize: 12),
                    isDense: true,
                    filled: true,
                    fillColor: Colors.white,
                    border: OutlineInputBorder(
                      borderRadius: BorderRadius.circular(12),
                      borderSide:
                          const BorderSide(color: TeritoryColors.border),
                    ),
                    enabledBorder: OutlineInputBorder(
                      borderRadius: BorderRadius.circular(12),
                      borderSide:
                          const BorderSide(color: TeritoryColors.border),
                    ),
                    focusedBorder: OutlineInputBorder(
                      borderRadius: BorderRadius.circular(12),
                      borderSide: BorderSide(color: _primary, width: 1.4),
                    ),
                  ),
                ),
              ),
            ],
          ),
          const SizedBox(height: 10),
          Text(
            'Relation',
            style: GoogleFonts.plusJakartaSans(
              fontSize: 11.5,
              fontWeight: FontWeight.w700,
              color: TeritoryColors.textSecondary,
            ),
          ),
          const SizedBox(height: 6),
          Wrap(
            spacing: 6,
            runSpacing: 6,
            children: _relationOptions.map((rel) {
              final active = _newMemberRelation == rel;
              return ChoiceChip(
                label: Text(rel),
                selected: active,
                onSelected: (_) => setState(() => _newMemberRelation = rel),
                labelStyle: GoogleFonts.plusJakartaSans(
                  fontSize: 11.5,
                  fontWeight: FontWeight.w700,
                  color: active ? Colors.white : TeritoryColors.textPrimary,
                ),
                selectedColor: _primary,
                backgroundColor: Colors.white,
                side: BorderSide(
                  color: active ? _primary : TeritoryColors.border,
                ),
                visualDensity: VisualDensity.compact,
                materialTapTargetSize: MaterialTapTargetSize.shrinkWrap,
              );
            }).toList(),
          ),
          const SizedBox(height: 10),
          Text(
            'Gender',
            style: GoogleFonts.plusJakartaSans(
              fontSize: 11.5,
              fontWeight: FontWeight.w700,
              color: TeritoryColors.textSecondary,
            ),
          ),
          const SizedBox(height: 6),
          Wrap(
            spacing: 6,
            runSpacing: 6,
            children: _genderOptions.map((g) {
              final active = _newMemberGender == g;
              return ChoiceChip(
                label: Text(g),
                selected: active,
                onSelected: (_) => setState(() => _newMemberGender = g),
                labelStyle: GoogleFonts.plusJakartaSans(
                  fontSize: 11.5,
                  fontWeight: FontWeight.w700,
                  color: active ? Colors.white : TeritoryColors.textPrimary,
                ),
                selectedColor: _primary,
                backgroundColor: Colors.white,
                side: BorderSide(
                  color: active ? _primary : TeritoryColors.border,
                ),
                visualDensity: VisualDensity.compact,
                materialTapTargetSize: MaterialTapTargetSize.shrinkWrap,
              );
            }).toList(),
          ),
          if (_memberFormError != null) ...[
            const SizedBox(height: 8),
            Text(
              _memberFormError!,
              style: GoogleFonts.plusJakartaSans(
                fontSize: 12,
                fontWeight: FontWeight.w600,
                color: TeritoryColors.expiredRed,
              ),
            ),
          ],
          const SizedBox(height: 12),
          Row(
            mainAxisAlignment: MainAxisAlignment.end,
            children: [
              TextButton(
                onPressed: _isSavingMember
                    ? null
                    : () => setState(() {
                          _showNewMemberForm = false;
                          _memberFormError = null;
                        }),
                child: Text(
                  'Cancel',
                  style: GoogleFonts.plusJakartaSans(
                    fontWeight: FontWeight.w600,
                    color: TeritoryColors.textSecondary,
                  ),
                ),
              ),
              const SizedBox(width: 8),
              FilledButton(
                onPressed: _isSavingMember ? null : _saveNewFamilyMember,
                style: FilledButton.styleFrom(
                  backgroundColor: _primary,
                  foregroundColor: Colors.white,
                  padding: const EdgeInsets.symmetric(
                    horizontal: 14,
                    vertical: 8,
                  ),
                  shape: RoundedRectangleBorder(
                    borderRadius: BorderRadius.circular(10),
                  ),
                ),
                child: _isSavingMember
                    ? const SizedBox(
                        width: 16,
                        height: 16,
                        child: CircularProgressIndicator(
                          strokeWidth: 2,
                          color: Colors.white,
                        ),
                      )
                    : Text(
                        'Save & Select',
                        style: GoogleFonts.plusJakartaSans(
                          fontSize: 12.5,
                          fontWeight: FontWeight.w700,
                        ),
                      ),
              ),
            ],
          ),
        ],
      ),
    );
  }

  Widget _buildErrorBanner(String message) {
    return Container(
      width: double.infinity,
      padding: const EdgeInsets.all(12),
      decoration: BoxDecoration(
        color: TeritoryColors.expiredRed.withValues(alpha: 0.08),
        borderRadius: BorderRadius.circular(14),
        border: Border.all(
          color: TeritoryColors.expiredRed.withValues(alpha: 0.32),
        ),
      ),
      child: Row(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          const Icon(
            Icons.error_outline_rounded,
            size: 19,
            color: TeritoryColors.expiredRed,
          ),
          const SizedBox(width: 10),
          Expanded(
            child: Text(
              message,
              style: GoogleFonts.plusJakartaSans(
                fontSize: 12.5,
                fontWeight: FontWeight.w600,
                color: TeritoryColors.expiredRed,
              ),
            ),
          ),
        ],
      ),
    );
  }

  Widget _buildConfirmedPass(
    BuildContext context,
    MedAppointmentModel appt,
  ) {
    final bookingCode =
        appt.bookingCode.trim().isNotEmpty ? appt.bookingCode : 'MED-BOOKED';
    final etaMin = appt.estimatedReachMin ?? _estimatedReachMin;
    final slotLabel = widget.preselectedSlot?.label ??
        (appt.slotStartTime.isNotEmpty
            ? _formatHHmmTo12h(appt.slotStartTime)
            : appt.session.label);

    final leaveByTip = _buildLeaveByTip(appt, etaMin, slotLabel);

    return Column(
      key: const ValueKey('quick_book_pass'),
      crossAxisAlignment: CrossAxisAlignment.stretch,
      children: [
        Center(
          child: Container(
            width: 58,
            height: 58,
            decoration: BoxDecoration(
              color: TeritoryColors.emeraldGreen.withValues(alpha: 0.14),
              shape: BoxShape.circle,
            ),
            child: const Icon(
              Icons.check_circle_rounded,
              color: TeritoryColors.emeraldGreen,
              size: 34,
            ),
          ),
        ),
        const SizedBox(height: 10),
        Text(
          'Appointment Confirmed!',
          textAlign: TextAlign.center,
          style: GoogleFonts.plusJakartaSans(
            fontSize: 19,
            fontWeight: FontWeight.w800,
            color: TeritoryColors.textPrimary,
          ),
        ),
        const SizedBox(height: 4),
        Text(
          'Show this pass at ${widget.facility.name} reception',
          textAlign: TextAlign.center,
          style: GoogleFonts.plusJakartaSans(
            fontSize: 12.5,
            fontWeight: FontWeight.w500,
            color: TeritoryColors.textSecondary,
          ),
        ),
        const SizedBox(height: 16),
        Container(
          decoration: BoxDecoration(
            color: Colors.white,
            borderRadius: BorderRadius.circular(20),
            border: Border.all(color: _primary.withValues(alpha: 0.30)),
            boxShadow: [
              BoxShadow(
                color: _primary.withValues(alpha: 0.08),
                blurRadius: 16,
                offset: const Offset(0, 6),
              ),
            ],
          ),
          child: Column(
            children: [
              Container(
                padding: const EdgeInsets.all(14),
                decoration: BoxDecoration(
                  color: _primaryLight,
                  borderRadius: const BorderRadius.vertical(
                    top: Radius.circular(19),
                  ),
                ),
                child: Row(
                  children: [
                    Container(
                      width: 64,
                      height: 64,
                      decoration: BoxDecoration(
                        color: Colors.white,
                        borderRadius: BorderRadius.circular(14),
                        border: Border.all(
                          color: _primary.withValues(alpha: 0.25),
                        ),
                      ),
                      child: Icon(
                        Icons.qr_code_2_rounded,
                        size: 46,
                        color: TeritoryColors.textPrimary,
                      ),
                    ),
                    const SizedBox(width: 14),
                    Expanded(
                      child: Column(
                        crossAxisAlignment: CrossAxisAlignment.start,
                        children: [
                          Text(
                            'BOOKING CODE',
                            style: GoogleFonts.plusJakartaSans(
                              fontSize: 10.5,
                              fontWeight: FontWeight.w800,
                              letterSpacing: 0.8,
                              color: _primaryDark,
                            ),
                          ),
                          const SizedBox(height: 2),
                          GestureDetector(
                            onTap: () {
                              Clipboard.setData(
                                ClipboardData(text: bookingCode),
                              );
                              ScaffoldMessenger.of(context).showSnackBar(
                                SnackBar(
                                  content: Text('Copied $bookingCode'),
                                  duration: const Duration(seconds: 2),
                                ),
                              );
                            },
                            child: Row(
                              mainAxisSize: MainAxisSize.min,
                              children: [
                                Flexible(
                                  child: Text(
                                    bookingCode,
                                    style: GoogleFonts.plusJakartaSans(
                                      fontSize: 21,
                                      fontWeight: FontWeight.w900,
                                      letterSpacing: 1.2,
                                      color: TeritoryColors.textPrimary,
                                    ),
                                  ),
                                ),
                                const SizedBox(width: 6),
                                Icon(
                                  Icons.copy_rounded,
                                  size: 16,
                                  color: _primaryDark,
                                ),
                              ],
                            ),
                          ),
                          const SizedBox(height: 4),
                          Text(
                            'Patient: ${appt.patientName}',
                            maxLines: 1,
                            overflow: TextOverflow.ellipsis,
                            style: GoogleFonts.plusJakartaSans(
                              fontSize: 12.5,
                              fontWeight: FontWeight.w600,
                              color: TeritoryColors.textSecondary,
                            ),
                          ),
                        ],
                      ),
                    ),
                  ],
                ),
              ),
              Padding(
                padding: const EdgeInsets.all(14),
                child: Column(
                  children: [
                    _PassRow(
                      label: 'Doctor',
                      value: widget.doctor.name,
                    ),
                    const SizedBox(height: 8),
                    _PassRow(
                      label: 'Date',
                      value: _formatReadableDate(appt.appointmentDate),
                    ),
                    const SizedBox(height: 8),
                    _PassRow(
                      label: appt.tokenNumber != null
                          ? 'OP Token'
                          : 'Time Slot',
                      value: appt.tokenNumber != null
                          ? 'Token #${appt.tokenNumber}${appt.estimatedWaitMin != null ? ' (~${appt.estimatedWaitMin}m wait)' : ''}'
                          : '$slotLabel (${appt.session.label})',
                      highlight: true,
                      highlightColor: _primaryDark,
                    ),
                    const SizedBox(height: 8),
                    _PassRow(
                      label: 'Consultation Fee',
                      value: '${formatMedFee(appt.consultationFee)} · Pay at clinic',
                    ),
                  ],
                ),
              ),
            ],
          ),
        ),
        const SizedBox(height: 14),
        Container(
          padding: const EdgeInsets.all(12),
          decoration: BoxDecoration(
            color: TeritoryColors.background,
            borderRadius: BorderRadius.circular(14),
            border: Border.all(color: TeritoryColors.border),
          ),
          child: Row(
            children: [
              Icon(widget.transport.icon, size: 20, color: _primary),
              const SizedBox(width: 10),
              Expanded(
                child: Text(
                  leaveByTip,
                  style: GoogleFonts.plusJakartaSans(
                    fontSize: 12.5,
                    fontWeight: FontWeight.w600,
                    color: TeritoryColors.textPrimary,
                  ),
                ),
              ),
            ],
          ),
        ),
        const SizedBox(height: 18),
        SizedBox(
          width: double.infinity,
          height: 50,
          child: FilledButton(
            onPressed: () => Navigator.of(context).pop(appt),
            style: FilledButton.styleFrom(
              backgroundColor: _primary,
              foregroundColor: Colors.white,
              shape: RoundedRectangleBorder(
                borderRadius: BorderRadius.circular(16),
              ),
              elevation: 0,
            ),
            child: Text(
              'Done',
              style: GoogleFonts.plusJakartaSans(
                fontSize: 15,
                fontWeight: FontWeight.w800,
              ),
            ),
          ),
        ),
      ],
    );
  }

  String _buildLeaveByTip(
    MedAppointmentModel appt,
    int? etaMin,
    String slotLabel,
  ) {
    if (etaMin == null) {
      return 'Arrive 10 min before $slotLabel for smooth check-in.';
    }
    if (appt.tokenNumber != null) {
      return 'Estimated reach time: ~$etaMin min by ${widget.transport.label}. Watch live token progress before you leave.';
    }
    if (appt.appointmentDate == _todayDateStr()) {
      final slotMin = _parseHHmmToMinutes(appt.slotStartTime);
      if (slotMin != null) {
        final now = DateTime.now();
        final leaveMin = slotMin - (etaMin + 5);
        final leaveDateTime = DateTime(
          now.year,
          now.month,
          now.day,
        ).add(Duration(minutes: leaveMin));
        if (leaveDateTime.isAfter(now)) {
          final leaveStr = DateFormat('h:mm a').format(leaveDateTime);
          return 'Leave by $leaveStr (~$etaMin min by ${widget.transport.shortLabel} + 5 min buffer).';
        }
        return 'Head out now — ~$etaMin min travel by ${widget.transport.shortLabel} to catch $slotLabel.';
      }
    }
    return 'Plan ~$etaMin min travel by ${widget.transport.label} + 5 min check-in buffer.';
  }
}

class _PatientChoice {
  const _PatientChoice({
    required this.key,
    required this.memberId,
    required this.name,
    required this.relation,
    this.age,
    this.gender,
    this.phone = '',
    this.isDefault = false,
  });

  final String key;
  final String? memberId;
  final String name;
  final String relation;
  final int? age;
  final String? gender;
  final String phone;
  final bool isDefault;
}

class _DoctorAvatar extends StatelessWidget {
  const _DoctorAvatar({
    required this.avatarUrl,
    required this.fallbackIcon,
    required this.accent,
    required this.accentLight,
  });

  final String avatarUrl;
  final IconData fallbackIcon;
  final Color accent;
  final Color accentLight;

  @override
  Widget build(BuildContext context) {
    if (avatarUrl.trim().isNotEmpty) {
      return ClipRRect(
        borderRadius: BorderRadius.circular(14),
        child: CachedNetworkImage(
          imageUrl: avatarUrl,
          width: 52,
          height: 52,
          fit: BoxFit.cover,
          errorWidget: (_, _, _) => _fallback(),
          placeholder: (_, _) => _fallback(),
        ),
      );
    }
    return _fallback();
  }

  Widget _fallback() {
    return Container(
      width: 52,
      height: 52,
      decoration: BoxDecoration(
        color: accentLight,
        borderRadius: BorderRadius.circular(14),
      ),
      child: Icon(fallbackIcon, color: accent, size: 26),
    );
  }
}

class _InfoChip extends StatelessWidget {
  const _InfoChip({
    required this.icon,
    required this.label,
    required this.bgColor,
    required this.borderColor,
    required this.fgColor,
  });

  final IconData icon;
  final String label;
  final Color bgColor;
  final Color borderColor;
  final Color fgColor;

  @override
  Widget build(BuildContext context) {
    return Container(
      padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 6),
      decoration: BoxDecoration(
        color: bgColor,
        borderRadius: BorderRadius.circular(10),
        border: Border.all(color: borderColor),
      ),
      child: Row(
        mainAxisSize: MainAxisSize.min,
        children: [
          Icon(icon, size: 15, color: fgColor),
          const SizedBox(width: 6),
          Flexible(
            child: Text(
              label,
              style: GoogleFonts.plusJakartaSans(
                fontSize: 12,
                fontWeight: FontWeight.w700,
                color: fgColor,
              ),
            ),
          ),
        ],
      ),
    );
  }
}

class _MemberChip extends StatelessWidget {
  const _MemberChip({
    required this.name,
    required this.subtitle,
    required this.selected,
    required this.primary,
    required this.primaryLight,
    required this.primaryDark,
    required this.onTap,
  });

  final String name;
  final String subtitle;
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
        padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 9),
        decoration: BoxDecoration(
          color: selected ? primaryLight : Colors.white,
          borderRadius: BorderRadius.circular(14),
          border: Border.all(
            color: selected ? primary : TeritoryColors.border,
            width: selected ? 1.5 : 1,
          ),
        ),
        child: Row(
          mainAxisSize: MainAxisSize.min,
          children: [
            Icon(
              selected ? Icons.check_circle_rounded : Icons.person_outline_rounded,
              size: 16,
              color: selected ? primaryDark : TeritoryColors.textSecondary,
            ),
            const SizedBox(width: 7),
            Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              mainAxisSize: MainAxisSize.min,
              children: [
                Text(
                  name,
                  style: GoogleFonts.plusJakartaSans(
                    fontSize: 12.5,
                    fontWeight: FontWeight.w700,
                    color: selected ? primaryDark : TeritoryColors.textPrimary,
                  ),
                ),
                Text(
                  subtitle,
                  style: GoogleFonts.plusJakartaSans(
                    fontSize: 10.5,
                    fontWeight: FontWeight.w600,
                    color: TeritoryColors.textSecondary,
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

class _AddMemberChip extends StatelessWidget {
  const _AddMemberChip({
    required this.isExpanded,
    required this.primary,
    required this.primaryLight,
    required this.onTap,
  });

  final bool isExpanded;
  final Color primary;
  final Color primaryLight;
  final VoidCallback onTap;

  @override
  Widget build(BuildContext context) {
    return InkWell(
      onTap: onTap,
      borderRadius: BorderRadius.circular(14),
      child: Container(
        padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 12),
        decoration: BoxDecoration(
          color: isExpanded ? primaryLight : TeritoryColors.surfaceContainer,
          borderRadius: BorderRadius.circular(14),
          border: Border.all(
            color: isExpanded ? primary : TeritoryColors.border,
          ),
        ),
        child: Row(
          mainAxisSize: MainAxisSize.min,
          children: [
            Icon(
              isExpanded ? Icons.close_rounded : Icons.person_add_alt_1_rounded,
              size: 16,
              color: primary,
            ),
            const SizedBox(width: 6),
            Text(
              '+ New Member',
              style: GoogleFonts.plusJakartaSans(
                fontSize: 12.5,
                fontWeight: FontWeight.w700,
                color: primary,
              ),
            ),
          ],
        ),
      ),
    );
  }
}

class _PassRow extends StatelessWidget {
  const _PassRow({
    required this.label,
    required this.value,
    this.highlight = false,
    this.highlightColor,
  });

  final String label;
  final String value;
  final bool highlight;
  final Color? highlightColor;

  @override
  Widget build(BuildContext context) {
    return Row(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        Text(
          label,
          style: GoogleFonts.plusJakartaSans(
            fontSize: 12.5,
            fontWeight: FontWeight.w600,
            color: TeritoryColors.textSecondary,
          ),
        ),
        const SizedBox(width: 12),
        Expanded(
          child: Text(
            value,
            textAlign: TextAlign.right,
            style: GoogleFonts.plusJakartaSans(
              fontSize: 13,
              fontWeight: highlight ? FontWeight.w800 : FontWeight.w700,
              color: highlight
                  ? (highlightColor ?? TeritoryColors.textPrimary)
                  : TeritoryColors.textPrimary,
            ),
          ),
        ),
      ],
    );
  }
}
