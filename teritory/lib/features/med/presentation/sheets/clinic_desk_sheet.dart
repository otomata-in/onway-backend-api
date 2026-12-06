import 'package:cached_network_image/cached_network_image.dart';
import 'package:flutter/material.dart';
import 'package:flutter/services.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:google_fonts/google_fonts.dart';
import 'package:image_picker/image_picker.dart';
import 'package:intl/intl.dart';

import '../../../../core/config/app_config.dart';
import '../../../../core/services/api_service.dart';
import '../../../../core/theme/mode_theme.dart';
import '../../../../core/theme/teritory_theme.dart';
import '../../application/med_provider.dart';
import '../../data/med_models.dart';
import '../../data/med_repository.dart';
import '../../data/symptom_specialty_map.dart';
import 'register_facility_sheet.dart';

/// Full Partner / Receptionist Desk console for managing open/closed status,
/// live OP token queue, doctor delays & overrides, walk-in tokens, digital
/// prescriptions, and incoming Lab / Pharmacy Rx orders.
class ClinicDeskSheet extends ConsumerStatefulWidget {
  const ClinicDeskSheet({super.key, this.initialFacility});

  final MedFacilityModel? initialFacility;

  static Future<void> show(
    BuildContext context, {
    MedFacilityModel? initialFacility,
  }) {
    HapticFeedback.mediumImpact();
    return showModalBottomSheet<void>(
      context: context,
      isScrollControlled: true,
      useSafeArea: true,
      backgroundColor: Colors.transparent,
      builder: (_) => ClinicDeskSheet(initialFacility: initialFacility),
    );
  }

  @override
  ConsumerState<ClinicDeskSheet> createState() => _ClinicDeskSheetState();
}

class _ClinicDeskSheetState extends ConsumerState<ClinicDeskSheet> {
  String? _selectedDoctorId;
  int _activeTab = 0; // 0 = Today's Queue & Bookings, 1 = Service / Rx Orders
  bool _filterBySelectedDoctor = false;

  bool _togglingOpen = false;
  bool _advancingToken = false;
  bool _updatingDelay = false;
  String? _updatingAppointmentId;

  Color get _primary => TeritoryModeTheme.med.primary;
  Color get _primaryLight => TeritoryModeTheme.med.primaryLight;
  Color get _primaryDark => TeritoryModeTheme.med.primaryDark;

  String _todayDateStr() {
    final now = DateTime.now();
    return '${now.year.toString().padLeft(4, '0')}-'
        '${now.month.toString().padLeft(2, '0')}-'
        '${now.day.toString().padLeft(2, '0')}';
  }

  MedDoctorModel? _resolveSelectedDoctor(MedFacilityModel facility) {
    if (facility.doctors.isEmpty) return null;
    if (_selectedDoctorId != null) {
      for (final d in facility.doctors) {
        if (d.id == _selectedDoctorId) return d;
      }
    }
    return facility.doctors.first;
  }

  Future<void> _refreshAll() async {
    await Future.wait([
      ref.read(myMedFacilityProvider.notifier).refresh(),
      ref.read(deskAppointmentsProvider.notifier).loadFor(dateStr: _todayDateStr()),
      ref.read(deskOrdersProvider.notifier).refresh(),
    ]);
  }

  Future<void> _toggleOpen(MedFacilityModel facility) async {
    if (_togglingOpen) return;
    setState(() => _togglingOpen = true);
    try {
      final updated = await ref.read(myMedFacilityProvider.notifier).toggleOpen();
      if (!mounted) return;
      _showSnack(
        updated.isOpenNow
            ? '${updated.name} is now OPEN for patients'
            : '${updated.name} is now marked CLOSED',
      );
    } on ApiException catch (e) {
      _showSnack(e.message, error: true);
    } catch (_) {
      _showSnack('Could not update open/closed status.', error: true);
    } finally {
      if (mounted) setState(() => _togglingOpen = false);
    }
  }

  Future<void> _advanceToken(MedDoctorModel doctor) async {
    if (_advancingToken) return;
    setState(() => _advancingToken = true);
    try {
      final updatedDoc =
          await ref.read(myMedFacilityProvider.notifier).advanceToken(doctor.id);
      await ref
          .read(deskAppointmentsProvider.notifier)
          .loadFor(dateStr: _todayDateStr());
      if (!mounted) return;
      final tokenNum = updatedDoc.currentServingToken > 0
          ? updatedDoc.currentServingToken
          : doctor.currentServingToken + 1;
      _showSnack('Now serving Token #$tokenNum for ${doctor.name}');
    } on ApiException catch (e) {
      _showSnack(e.message, error: true);
    } catch (_) {
      _showSnack('Could not advance token right now.', error: true);
    } finally {
      if (mounted) setState(() => _advancingToken = false);
    }
  }

  Future<void> _setDelay(MedDoctorModel doctor, int delayMinutes) async {
    if (_updatingDelay) return;
    setState(() => _updatingDelay = true);
    try {
      await ref.read(myMedFacilityProvider.notifier).setDoctorDelay(
            doctor.id,
            delayMinutes: delayMinutes,
          );
      if (!mounted) return;
      _showSnack(
        delayMinutes == 0
            ? '${doctor.name} marked On Time (0m delay)'
            : 'Broadcast +${delayMinutes}m delay to waiting patients',
      );
    } on ApiException catch (e) {
      _showSnack(e.message, error: true);
    } catch (_) {
      _showSnack('Could not broadcast delay.', error: true);
    } finally {
      if (mounted) setState(() => _updatingDelay = false);
    }
  }

  Future<void> _updateAppointmentStatus(
    MedAppointmentModel appt,
    MedAppointmentStatus status, {
    String? prescriptionUrl,
    String? diagnosisSummary,
    List<MedMedicineItem>? medicines,
    DateTime? followUpDate,
    String? cancelReason,
  }) async {
    if (_updatingAppointmentId != null) return;
    setState(() => _updatingAppointmentId = appt.id);
    try {
      await ref.read(deskAppointmentsProvider.notifier).updateStatus(
            appt.id,
            status: status,
            prescriptionUrl: prescriptionUrl,
            diagnosisSummary: diagnosisSummary,
            medicines: medicines,
            followUpDate: followUpDate,
            cancelReason: cancelReason,
          );
      if (!mounted) return;
      _showSnack('${appt.patientName} updated to ${status.label}');
    } on ApiException catch (e) {
      _showSnack(e.message, error: true);
    } catch (_) {
      _showSnack('Could not update appointment.', error: true);
    } finally {
      if (mounted) setState(() => _updatingAppointmentId = null);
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

  // ─── Dialogs ─────────────────────────────────────────────────────────────

  Future<void> _openAddDoctorDialog(MedFacilityModel facility) async {
    final nameCtrl = TextEditingController();
    final qualCtrl = TextEditingController(text: 'MBBS');
    final feeCtrl = TextEditingController(text: '300');
    final expCtrl = TextEditingController(text: '5');
    var specialty = facility.primarySpecialty;
    var bookingMode = MedBookingMode.timeSlot;
    var slotDuration = 15;
    var saving = false;
    String? formError;

    await showDialog<void>(
      context: context,
      builder: (ctx) => StatefulBuilder(
        builder: (ctx, setDlgState) => AlertDialog(
          shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(20)),
          title: Text(
            'Add Doctor to ${facility.name}',
            style: GoogleFonts.plusJakartaSans(
              fontSize: 16,
              fontWeight: FontWeight.w800,
            ),
          ),
          content: SizedBox(
            width: 400,
            child: SingleChildScrollView(
              child: Column(
                mainAxisSize: MainAxisSize.min,
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  TextField(
                    controller: nameCtrl,
                    textCapitalization: TextCapitalization.words,
                    decoration: _dialogInput('Doctor Name *', 'e.g. Dr. Arun Nair'),
                  ),
                  const SizedBox(height: 10),
                  TextField(
                    controller: qualCtrl,
                    decoration: _dialogInput('Qualification', 'e.g. MBBS, MD'),
                  ),
                  const SizedBox(height: 10),
                  DropdownButtonFormField<MedSpecialty>(
                    initialValue: specialty,
                    isExpanded: true,
                    decoration: _dialogInput('Specialty', ''),
                    items: [
                      for (final spec in MedSpecialty.values)
                        DropdownMenuItem(
                          value: spec,
                          child: Text(spec.englishName, overflow: TextOverflow.ellipsis),
                        ),
                    ],
                    onChanged: (v) {
                      if (v != null) setDlgState(() => specialty = v);
                    },
                  ),
                  const SizedBox(height: 10),
                  Row(
                    children: [
                      Expanded(
                        child: TextField(
                          controller: feeCtrl,
                          keyboardType: TextInputType.number,
                          decoration: _dialogInput('Fee (₹)', '300'),
                        ),
                      ),
                      const SizedBox(width: 8),
                      Expanded(
                        child: TextField(
                          controller: expCtrl,
                          keyboardType: TextInputType.number,
                          decoration: _dialogInput('Exp (yrs)', '5'),
                        ),
                      ),
                    ],
                  ),
                  const SizedBox(height: 10),
                  Text(
                    'Booking Mode',
                    style: GoogleFonts.plusJakartaSans(
                      fontSize: 12,
                      fontWeight: FontWeight.w700,
                    ),
                  ),
                  const SizedBox(height: 6),
                  Wrap(
                    spacing: 6,
                    runSpacing: 6,
                    children: [
                      for (final mode in MedBookingMode.values)
                        ChoiceChip(
                          label: Text(mode.label),
                          selected: bookingMode == mode,
                          selectedColor: _primaryLight,
                          onSelected: (_) => setDlgState(() => bookingMode = mode),
                        ),
                    ],
                  ),
                  const SizedBox(height: 10),
                  Text(
                    'Slot Duration',
                    style: GoogleFonts.plusJakartaSans(
                      fontSize: 12,
                      fontWeight: FontWeight.w700,
                    ),
                  ),
                  const SizedBox(height: 6),
                  Wrap(
                    spacing: 6,
                    children: [
                      for (final d in const [10, 15, 20, 30])
                        ChoiceChip(
                          label: Text('${d}m'),
                          selected: slotDuration == d,
                          selectedColor: _primaryLight,
                          onSelected: (_) => setDlgState(() => slotDuration = d),
                        ),
                    ],
                  ),
                  if (formError != null) ...[
                    const SizedBox(height: 10),
                    Text(
                      formError!,
                      style: GoogleFonts.plusJakartaSans(
                        fontSize: 12,
                        color: TeritoryColors.expiredRed,
                        fontWeight: FontWeight.w600,
                      ),
                    ),
                  ],
                ],
              ),
            ),
          ),
          actions: [
            TextButton(
              onPressed: saving ? null : () => Navigator.of(ctx).pop(),
              child: const Text('Cancel'),
            ),
            FilledButton(
              style: FilledButton.styleFrom(backgroundColor: _primary),
              onPressed: saving
                  ? null
                  : () async {
                      final name = nameCtrl.text.trim();
                      if (name.length < 2) {
                        setDlgState(() => formError = 'Enter doctor name');
                        return;
                      }
                      final fee = double.tryParse(feeCtrl.text.trim()) ?? 300;
                      final exp = int.tryParse(expCtrl.text.trim()) ?? 1;
                      setDlgState(() {
                        saving = true;
                        formError = null;
                      });
                      try {
                        final added = await ref
                            .read(myMedFacilityProvider.notifier)
                            .addDoctor(
                              name: name,
                              qualification: qualCtrl.text.trim().isNotEmpty
                                  ? qualCtrl.text.trim()
                                  : 'MBBS',
                              specialty: specialty,
                              experienceYears: exp.clamp(0, 70),
                              consultationFee: fee < 0 ? 0 : fee,
                              bookingMode: bookingMode,
                              slotDurationMin: slotDuration,
                            );
                        if (!ctx.mounted) return;
                        setState(() => _selectedDoctorId = added.id);
                        Navigator.of(ctx).pop();
                        _showSnack('${added.name} added to clinic desk');
                      } on ApiException catch (e) {
                        setDlgState(() {
                          saving = false;
                          formError = e.message;
                        });
                      } catch (_) {
                        setDlgState(() {
                          saving = false;
                          formError = 'Could not add doctor.';
                        });
                      }
                    },
              child: saving
                  ? const SizedBox(
                      width: 16,
                      height: 16,
                      child: CircularProgressIndicator(
                        strokeWidth: 2,
                        color: Colors.white,
                      ),
                    )
                  : const Text('Add Doctor'),
            ),
          ],
        ),
      ),
    );
  }

  Future<void> _openDoctorOverrideDialog(MedDoctorModel doctor) async {
    var selectedDate = DateTime.now();
    var isClosed = true;
    var start = const TimeOfDay(hour: 10, minute: 0);
    var end = const TimeOfDay(hour: 14, minute: 0);
    final reasonCtrl = TextEditingController();
    var saving = false;
    String? formError;

    String fmtDate(DateTime dt) =>
        '${dt.year.toString().padLeft(4, '0')}-'
        '${dt.month.toString().padLeft(2, '0')}-'
        '${dt.day.toString().padLeft(2, '0')}';

    String fmtHHmm(TimeOfDay t) =>
        '${t.hour.toString().padLeft(2, '0')}:${t.minute.toString().padLeft(2, '0')}';

    await showDialog<void>(
      context: context,
      builder: (ctx) => StatefulBuilder(
        builder: (ctx, setDlgState) => AlertDialog(
          shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(20)),
          title: Text(
            'Leave / Custom Hours · ${doctor.name}',
            style: GoogleFonts.plusJakartaSans(
              fontSize: 15.5,
              fontWeight: FontWeight.w800,
            ),
          ),
          content: SizedBox(
            width: 390,
            child: SingleChildScrollView(
              child: Column(
                mainAxisSize: MainAxisSize.min,
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Row(
                    children: [
                      Expanded(
                        child: Text(
                          'Date: ${DateFormat('EEE, d MMM yyyy').format(selectedDate)}',
                          style: GoogleFonts.plusJakartaSans(
                            fontSize: 13,
                            fontWeight: FontWeight.w700,
                          ),
                        ),
                      ),
                      TextButton.icon(
                        onPressed: () async {
                          final picked = await showDatePicker(
                            context: ctx,
                            initialDate: selectedDate,
                            firstDate: DateTime.now(),
                            lastDate: DateTime.now().add(const Duration(days: 60)),
                          );
                          if (picked != null) {
                            setDlgState(() => selectedDate = picked);
                          }
                        },
                        icon: Icon(Icons.calendar_today_rounded, size: 15, color: _primary),
                        label: Text('Change', style: TextStyle(color: _primary)),
                      ),
                    ],
                  ),
                  const SizedBox(height: 6),
                  SwitchListTile.adaptive(
                    contentPadding: EdgeInsets.zero,
                    activeTrackColor: TeritoryColors.expiredRed,
                    value: isClosed,
                    title: Text(
                      isClosed ? 'Mark Doctor On Leave (Closed)' : 'Custom Hours Only',
                      style: GoogleFonts.plusJakartaSans(
                        fontSize: 13.5,
                        fontWeight: FontWeight.w700,
                      ),
                    ),
                    onChanged: (v) => setDlgState(() => isClosed = v),
                  ),
                  if (!isClosed) ...[
                    const SizedBox(height: 8),
                    Row(
                      children: [
                        Expanded(
                          child: OutlinedButton(
                            onPressed: () async {
                              final p = await showTimePicker(
                                context: ctx,
                                initialTime: start,
                              );
                              if (p != null) setDlgState(() => start = p);
                            },
                            child: Text('From ${start.format(ctx)}'),
                          ),
                        ),
                        const SizedBox(width: 8),
                        Expanded(
                          child: OutlinedButton(
                            onPressed: () async {
                              final p = await showTimePicker(
                                context: ctx,
                                initialTime: end,
                              );
                              if (p != null) setDlgState(() => end = p);
                            },
                            child: Text('To ${end.format(ctx)}'),
                          ),
                        ),
                      ],
                    ),
                  ],
                  const SizedBox(height: 10),
                  TextField(
                    controller: reasonCtrl,
                    decoration: _dialogInput(
                      'Reason (Optional)',
                      'e.g. Conference / Half-day OP',
                    ),
                  ),
                  if (formError != null) ...[
                    const SizedBox(height: 8),
                    Text(
                      formError!,
                      style: GoogleFonts.plusJakartaSans(
                        fontSize: 12,
                        color: TeritoryColors.expiredRed,
                        fontWeight: FontWeight.w600,
                      ),
                    ),
                  ],
                ],
              ),
            ),
          ),
          actions: [
            TextButton(
              onPressed: saving ? null : () => Navigator.of(ctx).pop(),
              child: const Text('Cancel'),
            ),
            FilledButton(
              style: FilledButton.styleFrom(backgroundColor: _primary),
              onPressed: saving
                  ? null
                  : () async {
                      if (!isClosed &&
                          (end.hour * 60 + end.minute) <=
                              (start.hour * 60 + start.minute)) {
                        setDlgState(
                          () => formError = 'End time must be after start time',
                        );
                        return;
                      }
                      setDlgState(() {
                        saving = true;
                        formError = null;
                      });
                      try {
                        await ref
                            .read(myMedFacilityProvider.notifier)
                            .upsertDoctorOverride(
                              doctor.id,
                              dateStr: fmtDate(selectedDate),
                              isClosed: isClosed,
                              customStartTime: isClosed ? null : fmtHHmm(start),
                              customEndTime: isClosed ? null : fmtHHmm(end),
                              reason: reasonCtrl.text.trim(),
                            );
                        if (!ctx.mounted) return;
                        Navigator.of(ctx).pop();
                        _showSnack(
                          isClosed
                              ? '${doctor.name} marked on leave for ${fmtDate(selectedDate)}'
                              : 'Custom hours saved for ${fmtDate(selectedDate)}',
                        );
                      } on ApiException catch (e) {
                        setDlgState(() {
                          saving = false;
                          formError = e.message;
                        });
                      } catch (_) {
                        setDlgState(() {
                          saving = false;
                          formError = 'Could not save override.';
                        });
                      }
                    },
              child: saving
                  ? const SizedBox(
                      width: 16,
                      height: 16,
                      child: CircularProgressIndicator(
                        strokeWidth: 2,
                        color: Colors.white,
                      ),
                    )
                  : const Text('Save Override'),
            ),
          ],
        ),
      ),
    );
  }

  Future<void> _openIssueWalkInDialog(
    MedFacilityModel facility,
    MedDoctorModel? activeDoctor,
  ) async {
    if (facility.doctors.isEmpty) {
      _showSnack('Add a doctor first to issue walk-in tokens.', error: true);
      return;
    }

    var chosenDoctor = activeDoctor ?? facility.doctors.first;
    final nameCtrl = TextEditingController();
    final phoneCtrl = TextEditingController();
    final slotCtrl = TextEditingController();
    final symptomsCtrl = TextEditingController();
    var session = _inferCurrentSession();
    var saving = false;
    String? formError;

    await showDialog<void>(
      context: context,
      builder: (ctx) => StatefulBuilder(
        builder: (ctx, setDlgState) => AlertDialog(
          shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(20)),
          title: Text(
            'Issue Walk-In Token',
            style: GoogleFonts.plusJakartaSans(
              fontSize: 16,
              fontWeight: FontWeight.w800,
            ),
          ),
          content: SizedBox(
            width: 400,
            child: SingleChildScrollView(
              child: Column(
                mainAxisSize: MainAxisSize.min,
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  if (facility.doctors.length > 1) ...[
                    DropdownButtonFormField<String>(
                      initialValue: chosenDoctor.id,
                      isExpanded: true,
                      decoration: _dialogInput('Doctor', ''),
                      items: [
                        for (final d in facility.doctors)
                          DropdownMenuItem(
                            value: d.id,
                            child: Text(d.name, overflow: TextOverflow.ellipsis),
                          ),
                      ],
                      onChanged: (id) {
                        final found = facility.doctors
                            .where((d) => d.id == id)
                            .firstOrNull;
                        if (found != null) {
                          setDlgState(() => chosenDoctor = found);
                        }
                      },
                    ),
                    const SizedBox(height: 10),
                  ],
                  TextField(
                    controller: nameCtrl,
                    textCapitalization: TextCapitalization.words,
                    decoration: _dialogInput('Patient Name *', 'e.g. Rajesh Kumar'),
                  ),
                  const SizedBox(height: 10),
                  TextField(
                    controller: phoneCtrl,
                    keyboardType: TextInputType.phone,
                    decoration: _dialogInput('Phone Number', '+91 98...'),
                  ),
                  const SizedBox(height: 10),
                  Row(
                    children: [
                      Expanded(
                        child: TextField(
                          controller: slotCtrl,
                          decoration: _dialogInput(
                            'Slot (Optional)',
                            'HH:mm or blank',
                          ).copyWith(
                            suffixIcon: IconButton(
                              tooltip: 'Pick slot time',
                              icon: Icon(
                                Icons.schedule_rounded,
                                size: 18,
                                color: _primary,
                              ),
                              onPressed: () async {
                                final picked = await showTimePicker(
                                  context: ctx,
                                  initialTime: TimeOfDay.now(),
                                );
                                if (picked != null) {
                                  slotCtrl.text =
                                      '${picked.hour.toString().padLeft(2, '0')}:${picked.minute.toString().padLeft(2, '0')}';
                                }
                              },
                            ),
                          ),
                        ),
                      ),
                      const SizedBox(width: 8),
                      Expanded(
                        child: DropdownButtonFormField<MedSessionPeriod>(
                          initialValue: session,
                          isExpanded: true,
                          decoration: _dialogInput('Session', ''),
                          items: [
                            for (final s in MedSessionPeriod.values)
                              DropdownMenuItem(
                                value: s,
                                child: Text(s.label),
                              ),
                          ],
                          onChanged: (v) {
                            if (v != null) setDlgState(() => session = v);
                          },
                        ),
                      ),
                    ],
                  ),
                  const SizedBox(height: 10),
                  TextField(
                    controller: symptomsCtrl,
                    maxLines: 2,
                    decoration: _dialogInput(
                      'Symptoms / Notes (Optional)',
                      'e.g. Fever, throat pain...',
                    ),
                  ),
                  if (formError != null) ...[
                    const SizedBox(height: 8),
                    Text(
                      formError!,
                      style: GoogleFonts.plusJakartaSans(
                        fontSize: 12,
                        color: TeritoryColors.expiredRed,
                        fontWeight: FontWeight.w600,
                      ),
                    ),
                  ],
                ],
              ),
            ),
          ),
          actions: [
            TextButton(
              onPressed: saving ? null : () => Navigator.of(ctx).pop(),
              child: const Text('Cancel'),
            ),
            FilledButton(
              style: FilledButton.styleFrom(backgroundColor: _primary),
              onPressed: saving
                  ? null
                  : () async {
                      final patientName = nameCtrl.text.trim();
                      if (patientName.isEmpty) {
                        setDlgState(() => formError = 'Patient name is required');
                        return;
                      }
                      final rawSlot = slotCtrl.text.trim();
                      if (rawSlot.isNotEmpty &&
                          !RegExp(r'^([01]?\d|2[0-3]):[0-5]\d$').hasMatch(rawSlot)) {
                        setDlgState(
                          () => formError =
                              'Slot time must be HH:mm (e.g. 10:30) or leave blank for instant token',
                        );
                        return;
                      }
                      setDlgState(() {
                        saving = true;
                        formError = null;
                      });
                      try {
                        final created = await ref
                            .read(deskAppointmentsProvider.notifier)
                            .issueWalkIn(
                              doctorId: chosenDoctor.id,
                              patientName: patientName,
                              patientPhone: phoneCtrl.text.trim(),
                              appointmentDate: _todayDateStr(),
                              session: session,
                              slotStartTime: rawSlot.isNotEmpty ? rawSlot : null,
                              symptomsNote: symptomsCtrl.text.trim(),
                            );
                        if (!ctx.mounted) return;
                        Navigator.of(ctx).pop();
                        final tokenStr = created.tokenNumber != null
                            ? 'Token #${created.tokenNumber}'
                            : created.bookingCode;
                        _showSnack(
                          'Issued $tokenStr for ${created.patientName}',
                        );
                      } on ApiException catch (e) {
                        setDlgState(() {
                          saving = false;
                          formError = e.message;
                        });
                      } catch (_) {
                        setDlgState(() {
                          saving = false;
                          formError = 'Could not issue walk-in token.';
                        });
                      }
                    },
              child: saving
                  ? const SizedBox(
                      width: 16,
                      height: 16,
                      child: CircularProgressIndicator(
                        strokeWidth: 2,
                        color: Colors.white,
                      ),
                    )
                  : const Text('Issue Token'),
            ),
          ],
        ),
      ),
    );
  }

  Future<void> _openCompleteRxDialog(MedAppointmentModel appt) async {
    final diagCtrl = TextEditingController(text: appt.diagnosisSummary);
    final medNameCtrl = TextEditingController();
    final medDoseCtrl = TextEditingController();
    final medFreqCtrl = TextEditingController(text: '1-0-1');
    final medDaysCtrl = TextEditingController(text: '5 days');
    final medNoteCtrl = TextEditingController();

    final medicines = List<MedMedicineItem>.of(appt.medicines);
    DateTime? followUpDate = appt.followUpDate;
    String? rxUrl = appt.prescriptionUrl;
    var uploadingRx = false;
    var saving = false;
    String? formError;

    await showDialog<void>(
      context: context,
      builder: (ctx) => StatefulBuilder(
        builder: (ctx, setDlgState) => AlertDialog(
          shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(22)),
          title: Row(
            children: [
              Icon(Icons.medication_rounded, color: _primary),
              const SizedBox(width: 8),
              Expanded(
                child: Text(
                  'Complete + Rx · ${appt.patientName}',
                  maxLines: 1,
                  overflow: TextOverflow.ellipsis,
                  style: GoogleFonts.plusJakartaSans(
                    fontSize: 15.5,
                    fontWeight: FontWeight.w800,
                  ),
                ),
              ),
            ],
          ),
          content: SizedBox(
            width: 430,
            child: SingleChildScrollView(
              child: Column(
                mainAxisSize: MainAxisSize.min,
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  TextField(
                    controller: diagCtrl,
                    maxLines: 2,
                    textCapitalization: TextCapitalization.sentences,
                    decoration: _dialogInput(
                      'Diagnosis / Clinical Summary',
                      'e.g. Acute viral fever, mild pharyngitis',
                    ),
                  ),
                  const SizedBox(height: 14),
                  Text(
                    'Medicines (${medicines.length})',
                    style: GoogleFonts.plusJakartaSans(
                      fontSize: 13,
                      fontWeight: FontWeight.w800,
                    ),
                  ),
                  const SizedBox(height: 6),
                  if (medicines.isNotEmpty) ...[
                    for (int i = 0; i < medicines.length; i++)
                      Container(
                        margin: const EdgeInsets.only(bottom: 6),
                        padding: const EdgeInsets.symmetric(
                          horizontal: 10,
                          vertical: 8,
                        ),
                        decoration: BoxDecoration(
                          color: _primaryLight,
                          borderRadius: BorderRadius.circular(10),
                        ),
                        child: Row(
                          children: [
                            Expanded(
                              child: Column(
                                crossAxisAlignment: CrossAxisAlignment.start,
                                children: [
                                  Text(
                                    '${medicines[i].name}${medicines[i].dosage.isNotEmpty ? ' · ${medicines[i].dosage}' : ''}',
                                    style: GoogleFonts.plusJakartaSans(
                                      fontSize: 12.5,
                                      fontWeight: FontWeight.w700,
                                      color: _primaryDark,
                                    ),
                                  ),
                                  Text(
                                    [
                                      if (medicines[i].frequency.isNotEmpty)
                                        medicines[i].frequency,
                                      if (medicines[i].duration.isNotEmpty)
                                        medicines[i].duration,
                                      if (medicines[i].instructions.isNotEmpty)
                                        medicines[i].instructions,
                                    ].join(' · '),
                                    style: GoogleFonts.plusJakartaSans(
                                      fontSize: 11,
                                      color: TeritoryColors.textSecondary,
                                    ),
                                  ),
                                ],
                              ),
                            ),
                            IconButton(
                              onPressed: () =>
                                  setDlgState(() => medicines.removeAt(i)),
                              icon: const Icon(
                                Icons.delete_outline_rounded,
                                size: 18,
                                color: TeritoryColors.expiredRed,
                              ),
                            ),
                          ],
                        ),
                      ),
                    const SizedBox(height: 6),
                  ],
                  Container(
                    padding: const EdgeInsets.all(10),
                    decoration: BoxDecoration(
                      color: TeritoryColors.background,
                      borderRadius: BorderRadius.circular(12),
                      border: Border.all(color: TeritoryColors.border),
                    ),
                    child: Column(
                      children: [
                        Row(
                          children: [
                            Expanded(
                              flex: 3,
                              child: TextField(
                                controller: medNameCtrl,
                                decoration: _dialogInput(
                                  'Medicine',
                                  'Paracetamol',
                                ),
                              ),
                            ),
                            const SizedBox(width: 6),
                            Expanded(
                              flex: 2,
                              child: TextField(
                                controller: medDoseCtrl,
                                decoration: _dialogInput('Dose', '500mg'),
                              ),
                            ),
                          ],
                        ),
                        const SizedBox(height: 6),
                        Row(
                          children: [
                            Expanded(
                              child: TextField(
                                controller: medFreqCtrl,
                                decoration: _dialogInput('Freq', '1-0-1'),
                              ),
                            ),
                            const SizedBox(width: 6),
                            Expanded(
                              child: TextField(
                                controller: medDaysCtrl,
                                decoration: _dialogInput('Duration', '5 days'),
                              ),
                            ),
                          ],
                        ),
                        const SizedBox(height: 6),
                        Row(
                          children: [
                            Expanded(
                              child: TextField(
                                controller: medNoteCtrl,
                                decoration: _dialogInput(
                                  'Instructions',
                                  'After food',
                                ),
                              ),
                            ),
                            const SizedBox(width: 6),
                            FilledButton.tonalIcon(
                              onPressed: () {
                                final medName = medNameCtrl.text.trim();
                                if (medName.isEmpty) return;
                                setDlgState(() {
                                  medicines.add(
                                    MedMedicineItem(
                                      name: medName,
                                      dosage: medDoseCtrl.text.trim(),
                                      frequency: medFreqCtrl.text.trim(),
                                      duration: medDaysCtrl.text.trim(),
                                      instructions: medNoteCtrl.text.trim(),
                                    ),
                                  );
                                  medNameCtrl.clear();
                                  medDoseCtrl.clear();
                                  medNoteCtrl.clear();
                                });
                              },
                              icon: const Icon(Icons.add_rounded, size: 17),
                              label: const Text('Add'),
                            ),
                          ],
                        ),
                      ],
                    ),
                  ),
                  const SizedBox(height: 12),
                  Row(
                    children: [
                      Expanded(
                        child: Text(
                          followUpDate == null
                              ? 'Follow-up: None'
                              : 'Follow-up: ${DateFormat('d MMM yyyy').format(followUpDate!)}',
                          style: GoogleFonts.plusJakartaSans(
                            fontSize: 12.5,
                            fontWeight: FontWeight.w700,
                          ),
                        ),
                      ),
                      if (followUpDate != null)
                        IconButton(
                          onPressed: () =>
                              setDlgState(() => followUpDate = null),
                          icon: const Icon(Icons.clear_rounded, size: 17),
                        ),
                      TextButton.icon(
                        onPressed: () async {
                          final picked = await showDatePicker(
                            context: ctx,
                            initialDate: followUpDate ??
                                DateTime.now().add(const Duration(days: 5)),
                            firstDate: DateTime.now(),
                            lastDate:
                                DateTime.now().add(const Duration(days: 180)),
                          );
                          if (picked != null) {
                            setDlgState(() => followUpDate = picked);
                          }
                        },
                        icon: Icon(Icons.event_rounded, size: 16, color: _primary),
                        label: Text('Pick Date', style: TextStyle(color: _primary)),
                      ),
                    ],
                  ),
                  const SizedBox(height: 8),
                  Row(
                    children: [
                      Expanded(
                        child: OutlinedButton.icon(
                          onPressed: uploadingRx
                              ? null
                              : () async {
                                  final picked = await ImagePicker().pickImage(
                                    source: ImageSource.camera,
                                    maxWidth: 1600,
                                    imageQuality: 85,
                                  );
                                  if (picked == null) return;
                                  setDlgState(() {
                                    uploadingRx = true;
                                    formError = null;
                                  });
                                  try {
                                    final url = await MedRepository.instance
                                        .uploadMedFile(picked.path);
                                    setDlgState(() {
                                      rxUrl = url;
                                      uploadingRx = false;
                                    });
                                  } on ApiException catch (e) {
                                    setDlgState(() {
                                      uploadingRx = false;
                                      formError = e.message;
                                    });
                                  } catch (_) {
                                    setDlgState(() {
                                      uploadingRx = false;
                                      formError = 'Upload failed.';
                                    });
                                  }
                                },
                          icon: const Icon(Icons.camera_alt_outlined, size: 16),
                          label: const Text('Snap Rx'),
                        ),
                      ),
                      const SizedBox(width: 8),
                      Expanded(
                        child: OutlinedButton.icon(
                          onPressed: uploadingRx
                              ? null
                              : () async {
                                  final picked = await ImagePicker().pickImage(
                                    source: ImageSource.gallery,
                                    maxWidth: 1600,
                                    imageQuality: 85,
                                  );
                                  if (picked == null) return;
                                  setDlgState(() {
                                    uploadingRx = true;
                                    formError = null;
                                  });
                                  try {
                                    final url = await MedRepository.instance
                                        .uploadMedFile(picked.path);
                                    setDlgState(() {
                                      rxUrl = url;
                                      uploadingRx = false;
                                    });
                                  } on ApiException catch (e) {
                                    setDlgState(() {
                                      uploadingRx = false;
                                      formError = e.message;
                                    });
                                  } catch (_) {
                                    setDlgState(() {
                                      uploadingRx = false;
                                      formError = 'Upload failed.';
                                    });
                                  }
                                },
                          icon: const Icon(Icons.upload_file_rounded, size: 16),
                          label: const Text('Upload Rx'),
                        ),
                      ),
                    ],
                  ),
                  if (uploadingRx)
                    const Padding(
                      padding: EdgeInsets.only(top: 8),
                      child: LinearProgressIndicator(),
                    ),
                  if (rxUrl != null && rxUrl!.isNotEmpty) ...[
                    const SizedBox(height: 8),
                    Row(
                      children: [
                        Icon(Icons.check_circle_rounded,
                            size: 16, color: TeritoryColors.emeraldGreen),
                        const SizedBox(width: 6),
                        Expanded(
                          child: Text(
                            'Rx photo attached',
                            style: GoogleFonts.plusJakartaSans(
                              fontSize: 12,
                              fontWeight: FontWeight.w700,
                              color: TeritoryColors.emeraldGreen,
                            ),
                          ),
                        ),
                        TextButton(
                          onPressed: () => setDlgState(() => rxUrl = null),
                          child: const Text('Remove'),
                        ),
                      ],
                    ),
                  ],
                  if (formError != null) ...[
                    const SizedBox(height: 8),
                    Text(
                      formError!,
                      style: GoogleFonts.plusJakartaSans(
                        fontSize: 12,
                        color: TeritoryColors.expiredRed,
                        fontWeight: FontWeight.w600,
                      ),
                    ),
                  ],
                ],
              ),
            ),
          ),
          actions: [
            TextButton(
              onPressed: saving ? null : () => Navigator.of(ctx).pop(),
              child: const Text('Cancel'),
            ),
            FilledButton(
              style: FilledButton.styleFrom(backgroundColor: _primary),
              onPressed: saving || uploadingRx
                  ? null
                  : () async {
                      setDlgState(() {
                        saving = true;
                        formError = null;
                      });
                      try {
                        await ref
                            .read(deskAppointmentsProvider.notifier)
                            .updateStatus(
                              appt.id,
                              status: MedAppointmentStatus.completed,
                              diagnosisSummary: diagCtrl.text.trim(),
                              medicines: medicines,
                              followUpDate: followUpDate,
                              prescriptionUrl: rxUrl,
                            );
                        if (!ctx.mounted) return;
                        Navigator.of(ctx).pop();
                        _showSnack(
                          'Consultation completed & Rx sent to ${appt.patientName}',
                        );
                      } on ApiException catch (e) {
                        setDlgState(() {
                          saving = false;
                          formError = e.message;
                        });
                      } catch (_) {
                        setDlgState(() {
                          saving = false;
                          formError = 'Could not save prescription.';
                        });
                      }
                    },
              child: saving
                  ? const SizedBox(
                      width: 16,
                      height: 16,
                      child: CircularProgressIndicator(
                        strokeWidth: 2,
                        color: Colors.white,
                      ),
                    )
                  : const Text('Complete & Send Rx'),
            ),
          ],
        ),
      ),
    );
  }

  Future<void> _openQuoteOrderDialog(MedServiceOrderModel order) async {
    final quoteCtrl = TextEditingController(
      text: order.quotedAmount != null ? order.quotedAmount!.round().toString() : '',
    );
    final etaCtrl = TextEditingController(
      text: order.estimatedReadyMin?.toString() ?? '30',
    );
    final notesCtrl = TextEditingController(text: order.notes);
    var status = order.status == MedServiceOrderStatus.requested
        ? MedServiceOrderStatus.quoted
        : order.status;
    String? resultUrl = order.resultUrl;
    var uploadingResult = false;
    var saving = false;
    String? formError;

    const deskStatuses = [
      MedServiceOrderStatus.quoted,
      MedServiceOrderStatus.inProgress,
      MedServiceOrderStatus.readyOrCompleted,
    ];

    await showDialog<void>(
      context: context,
      builder: (ctx) => StatefulBuilder(
        builder: (ctx, setDlgState) => AlertDialog(
          shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(22)),
          title: Text(
            'Quote / Report · ${order.title}',
            maxLines: 2,
            overflow: TextOverflow.ellipsis,
            style: GoogleFonts.plusJakartaSans(
              fontSize: 15.5,
              fontWeight: FontWeight.w800,
            ),
          ),
          content: SizedBox(
            width: 400,
            child: SingleChildScrollView(
              child: Column(
                mainAxisSize: MainAxisSize.min,
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Text(
                    'Order Status',
                    style: GoogleFonts.plusJakartaSans(
                      fontSize: 12,
                      fontWeight: FontWeight.w700,
                    ),
                  ),
                  const SizedBox(height: 6),
                  Wrap(
                    spacing: 6,
                    runSpacing: 6,
                    children: [
                      for (final st in deskStatuses)
                        ChoiceChip(
                          label: Text(st.label),
                          selected: status == st,
                          selectedColor: _primaryLight,
                          onSelected: (_) => setDlgState(() => status = st),
                        ),
                    ],
                  ),
                  const SizedBox(height: 12),
                  Row(
                    children: [
                      Expanded(
                        child: TextField(
                          controller: quoteCtrl,
                          keyboardType: TextInputType.number,
                          decoration: _dialogInput('Quoted Amount (₹)', '450'),
                        ),
                      ),
                      const SizedBox(width: 8),
                      Expanded(
                        child: TextField(
                          controller: etaCtrl,
                          keyboardType: TextInputType.number,
                          decoration: _dialogInput('Ready in (mins)', '30'),
                        ),
                      ),
                    ],
                  ),
                  const SizedBox(height: 8),
                  Wrap(
                    spacing: 6,
                    children: [
                      for (final m in const [15, 30, 60, 180])
                        ActionChip(
                          label: Text('${m}m'),
                          onPressed: () =>
                              setDlgState(() => etaCtrl.text = '$m'),
                        ),
                    ],
                  ),
                  const SizedBox(height: 10),
                  TextField(
                    controller: notesCtrl,
                    maxLines: 2,
                    decoration: _dialogInput(
                      'Notes / Availability',
                      'All items in stock, home delivery available',
                    ),
                  ),
                  const SizedBox(height: 12),
                  Row(
                    children: [
                      Expanded(
                        child: OutlinedButton.icon(
                          onPressed: uploadingResult
                              ? null
                              : () async {
                                  final picked = await ImagePicker().pickImage(
                                    source: ImageSource.gallery,
                                    maxWidth: 1600,
                                    imageQuality: 85,
                                  );
                                  if (picked == null) return;
                                  setDlgState(() {
                                    uploadingResult = true;
                                    formError = null;
                                  });
                                  try {
                                    final url = await MedRepository.instance
                                        .uploadMedFile(picked.path);
                                    setDlgState(() {
                                      resultUrl = url;
                                      status = MedServiceOrderStatus
                                          .readyOrCompleted;
                                      uploadingResult = false;
                                    });
                                  } on ApiException catch (e) {
                                    setDlgState(() {
                                      uploadingResult = false;
                                      formError = e.message;
                                    });
                                  } catch (_) {
                                    setDlgState(() {
                                      uploadingResult = false;
                                      formError = 'Upload failed.';
                                    });
                                  }
                                },
                          icon: const Icon(Icons.upload_rounded, size: 17),
                          label: Text(
                            resultUrl != null
                                ? 'Replace Report / Bill'
                                : 'Upload Report / Bill',
                          ),
                        ),
                      ),
                    ],
                  ),
                  if (uploadingResult)
                    const Padding(
                      padding: EdgeInsets.only(top: 8),
                      child: LinearProgressIndicator(),
                    ),
                  if (resultUrl != null && resultUrl!.isNotEmpty) ...[
                    const SizedBox(height: 8),
                    Row(
                      children: [
                        Icon(
                          Icons.check_circle_rounded,
                          size: 16,
                          color: TeritoryColors.emeraldGreen,
                        ),
                        const SizedBox(width: 6),
                        Expanded(
                          child: Text(
                            'Report / bill uploaded',
                            style: GoogleFonts.plusJakartaSans(
                              fontSize: 12,
                              fontWeight: FontWeight.w700,
                              color: TeritoryColors.emeraldGreen,
                            ),
                          ),
                        ),
                        TextButton(
                          onPressed: () => setDlgState(() => resultUrl = null),
                          child: const Text('Remove'),
                        ),
                      ],
                    ),
                  ],
                  if (formError != null) ...[
                    const SizedBox(height: 8),
                    Text(
                      formError!,
                      style: GoogleFonts.plusJakartaSans(
                        fontSize: 12,
                        color: TeritoryColors.expiredRed,
                        fontWeight: FontWeight.w600,
                      ),
                    ),
                  ],
                ],
              ),
            ),
          ),
          actions: [
            TextButton(
              onPressed: saving ? null : () => Navigator.of(ctx).pop(),
              child: const Text('Cancel'),
            ),
            FilledButton(
              style: FilledButton.styleFrom(backgroundColor: _primary),
              onPressed: saving || uploadingResult
                  ? null
                  : () async {
                      final rawAmount = quoteCtrl.text.trim();
                      final parsedAmount = rawAmount.isNotEmpty
                          ? double.tryParse(rawAmount)
                          : null;
                      if (rawAmount.isNotEmpty &&
                          (parsedAmount == null || parsedAmount < 0)) {
                        setDlgState(
                          () => formError = 'Enter a valid quote amount',
                        );
                        return;
                      }
                      final rawEta = etaCtrl.text.trim();
                      final parsedEta =
                          rawEta.isNotEmpty ? int.tryParse(rawEta) : null;
                      if (rawEta.isNotEmpty &&
                          (parsedEta == null || parsedEta < 1)) {
                        setDlgState(
                          () => formError = 'Ready minutes must be at least 1',
                        );
                        return;
                      }
                      setDlgState(() {
                        saving = true;
                        formError = null;
                      });
                      try {
                        await ref.read(deskOrdersProvider.notifier).quoteOrUpdate(
                              order.id,
                              status: status,
                              quotedAmount: parsedAmount,
                              estimatedReadyMin: parsedEta,
                              resultUrl: resultUrl,
                              notes: notesCtrl.text.trim(),
                            );
                        if (!ctx.mounted) return;
                        Navigator.of(ctx).pop();
                        _showSnack('Order updated to ${status.label}');
                      } on ApiException catch (e) {
                        setDlgState(() {
                          saving = false;
                          formError = e.message;
                        });
                      } catch (_) {
                        setDlgState(() {
                          saving = false;
                          formError = 'Could not update order.';
                        });
                      }
                    },
              child: saving
                  ? const SizedBox(
                      width: 16,
                      height: 16,
                      child: CircularProgressIndicator(
                        strokeWidth: 2,
                        color: Colors.white,
                      ),
                    )
                  : const Text('Save & Notify'),
            ),
          ],
        ),
      ),
    );
  }

  MedSessionPeriod _inferCurrentSession() {
    final hour = DateTime.now().hour;
    if (hour < 12) return MedSessionPeriod.morning;
    if (hour < 16) return MedSessionPeriod.afternoon;
    if (hour < 21) return MedSessionPeriod.evening;
    return MedSessionPeriod.night;
  }

  InputDecoration _dialogInput(String label, String hint) {
    return InputDecoration(
      labelText: label.isEmpty ? null : label,
      hintText: hint.isEmpty ? null : hint,
      isDense: true,
      filled: true,
      fillColor: TeritoryColors.background,
      border: OutlineInputBorder(
        borderRadius: BorderRadius.circular(12),
        borderSide: const BorderSide(color: TeritoryColors.border),
      ),
    );
  }

  // ─── Build UI ────────────────────────────────────────────────────────────

  @override
  Widget build(BuildContext context) {
    final facilityAsync = ref.watch(myMedFacilityProvider);
    final apptsAsync = ref.watch(deskAppointmentsProvider);
    final ordersAsync = ref.watch(deskOrdersProvider);

    final facility = facilityAsync.valueOrNull ?? widget.initialFacility;

    return Container(
      height: MediaQuery.of(context).size.height * 0.93,
      decoration: const BoxDecoration(
        color: TeritoryColors.background,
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
          if (facilityAsync.isLoading && facility == null)
            Expanded(
              child: Center(
                child: CircularProgressIndicator(color: _primary),
              ),
            )
          else if (facility == null)
            Expanded(child: _buildNoFacilityState(context))
          else
            Expanded(
              child: _buildDeskConsole(
                context,
                facility: facility,
                apptsAsync: apptsAsync,
                ordersAsync: ordersAsync,
              ),
            ),
        ],
      ),
    );
  }

  Widget _buildNoFacilityState(BuildContext context) {
    return Padding(
      padding: const EdgeInsets.all(24),
      child: Column(
        mainAxisAlignment: MainAxisAlignment.center,
        children: [
          Container(
            width: 68,
            height: 68,
            decoration: BoxDecoration(
              color: _primaryLight,
              borderRadius: BorderRadius.circular(20),
            ),
            child: Icon(Icons.local_hospital_rounded, size: 34, color: _primary),
          ),
          const SizedBox(height: 16),
          Text(
            'No Medical Facility Registered',
            textAlign: TextAlign.center,
            style: GoogleFonts.plusJakartaSans(
              fontSize: 18,
              fontWeight: FontWeight.w800,
              color: TeritoryColors.textPrimary,
            ),
          ),
          const SizedBox(height: 8),
          Text(
            'Register your Clinic, Lab, or Pharmacy to manage live OP tokens, walk-ins, digital Rx, and incoming orders.',
            textAlign: TextAlign.center,
            style: GoogleFonts.plusJakartaSans(
              fontSize: 13,
              color: TeritoryColors.textSecondary,
            ),
          ),
          const SizedBox(height: 20),
          FilledButton.icon(
            style: FilledButton.styleFrom(
              backgroundColor: _primary,
              padding: const EdgeInsets.symmetric(horizontal: 22, vertical: 14),
              shape: RoundedRectangleBorder(
                borderRadius: BorderRadius.circular(14),
              ),
            ),
            onPressed: () async {
              await RegisterFacilitySheet.show(context);
            },
            icon: const Icon(Icons.add_business_rounded),
            label: Text(
              'Register Facility',
              style: GoogleFonts.plusJakartaSans(fontWeight: FontWeight.w800),
            ),
          ),
        ],
      ),
    );
  }

  Widget _buildDeskConsole(
    BuildContext context, {
    required MedFacilityModel facility,
    required AsyncValue<List<MedAppointmentModel>> apptsAsync,
    required AsyncValue<List<MedServiceOrderModel>> ordersAsync,
  }) {
    final selectedDoctor = _resolveSelectedDoctor(facility);
    final allAppts = apptsAsync.valueOrNull ?? const <MedAppointmentModel>[];
    final filteredAppts = (_filterBySelectedDoctor && selectedDoctor != null)
        ? allAppts.where((a) => a.doctorId == selectedDoctor.id).toList()
        : List<MedAppointmentModel>.of(allAppts);

    filteredAppts.sort((a, b) {
      final aToken = a.tokenNumber ?? 9999;
      final bToken = b.tokenNumber ?? 9999;
      if (aToken != bToken) return aToken.compareTo(bToken);
      return a.slotStartTime.compareTo(b.slotStartTime);
    });

    final orders = ordersAsync.valueOrNull ?? const <MedServiceOrderModel>[];

    return Column(
      children: [
        _buildFacilityHeader(context, facility),
        Expanded(
          child: RefreshIndicator(
            color: _primary,
            onRefresh: _refreshAll,
            child: ListView(
              padding: const EdgeInsets.fromLTRB(16, 12, 16, 28),
              children: [
                _buildDoctorSelectorAndQueue(facility, selectedDoctor),
                const SizedBox(height: 12),
                _buildActionsAndTabSwitcher(
                  facility: facility,
                  selectedDoctor: selectedDoctor,
                  apptCount: filteredAppts.length,
                  orderCount: orders.length,
                ),
                const SizedBox(height: 12),
                if (_activeTab == 0)
                  _buildAppointmentsList(
                    apptsAsync: apptsAsync,
                    items: filteredAppts,
                    selectedDoctor: selectedDoctor,
                  )
                else
                  _buildOrdersList(ordersAsync: ordersAsync, orders: orders),
              ],
            ),
          ),
        ),
      ],
    );
  }

  Widget _buildFacilityHeader(BuildContext context, MedFacilityModel facility) {
    final isOpen = facility.isOpenNow;
    return Container(
      padding: const EdgeInsets.fromLTRB(18, 12, 14, 14),
      decoration: const BoxDecoration(
        color: Colors.white,
        border: Border(bottom: BorderSide(color: TeritoryColors.border)),
      ),
      child: Column(
        children: [
          Row(
            children: [
              Container(
                width: 44,
                height: 44,
                decoration: BoxDecoration(
                  color: _primaryLight,
                  borderRadius: BorderRadius.circular(14),
                ),
                child: Icon(
                  facility.facilityType.icon,
                  color: _primary,
                  size: 22,
                ),
              ),
              const SizedBox(width: 12),
              Expanded(
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Row(
                      children: [
                        Flexible(
                          child: Text(
                            facility.name,
                            maxLines: 1,
                            overflow: TextOverflow.ellipsis,
                            style: GoogleFonts.plusJakartaSans(
                              fontSize: 16.5,
                              fontWeight: FontWeight.w800,
                              color: TeritoryColors.textPrimary,
                            ),
                          ),
                        ),
                        if (facility.isVerified) ...[
                          const SizedBox(width: 4),
                          Icon(Icons.verified_rounded, size: 16, color: _primary),
                        ],
                      ],
                    ),
                    Text(
                      '${facility.facilityType.label}${facility.locality.isNotEmpty ? ' · ${facility.locality}' : ''}',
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
                onPressed: () => RegisterFacilitySheet.show(
                  context,
                  existingFacility: facility,
                ),
                icon: const Icon(Icons.edit_outlined, size: 20),
                color: TeritoryColors.textSecondary,
                tooltip: 'Edit Facility',
              ),
              IconButton(
                onPressed: () => Navigator.of(context).pop(),
                icon: const Icon(Icons.close_rounded, size: 22),
                color: TeritoryColors.textSecondary,
                tooltip: 'Close Desk',
              ),
            ],
          ),
          const SizedBox(height: 10),
          Container(
            padding: const EdgeInsets.symmetric(horizontal: 14, vertical: 10),
            decoration: BoxDecoration(
              color: isOpen
                  ? TeritoryColors.emeraldGreen.withValues(alpha: 0.1)
                  : TeritoryColors.expiredRed.withValues(alpha: 0.08),
              borderRadius: BorderRadius.circular(14),
              border: Border.all(
                color: isOpen
                    ? TeritoryColors.emeraldGreen.withValues(alpha: 0.35)
                    : TeritoryColors.expiredRed.withValues(alpha: 0.3),
              ),
            ),
            child: Row(
              children: [
                Container(
                  width: 9,
                  height: 9,
                  decoration: BoxDecoration(
                    shape: BoxShape.circle,
                    color: isOpen
                        ? TeritoryColors.emeraldGreen
                        : TeritoryColors.expiredRed,
                  ),
                ),
                const SizedBox(width: 8),
                Expanded(
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      Text(
                        isOpen ? 'OPEN NOW · Accepting Patients' : 'CLOSED',
                        style: GoogleFonts.plusJakartaSans(
                          fontSize: 12.5,
                          fontWeight: FontWeight.w800,
                          color: isOpen
                              ? TeritoryColors.emeraldGreen
                              : TeritoryColors.expiredRed,
                        ),
                      ),
                      if (facility.todayHoursLabel.isNotEmpty)
                        Text(
                          facility.todayHoursLabel,
                          style: GoogleFonts.plusJakartaSans(
                            fontSize: 11,
                            color: TeritoryColors.textSecondary,
                          ),
                        ),
                    ],
                  ),
                ),
                _togglingOpen
                    ? SizedBox(
                        width: 22,
                        height: 22,
                        child: CircularProgressIndicator(
                          strokeWidth: 2,
                          color: _primary,
                        ),
                      )
                    : Switch.adaptive(
                        value: isOpen,
                        activeTrackColor: TeritoryColors.emeraldGreen,
                        onChanged: (_) => _toggleOpen(facility),
                      ),
              ],
            ),
          ),
        ],
      ),
    );
  }

  Widget _buildDoctorSelectorAndQueue(
    MedFacilityModel facility,
    MedDoctorModel? selectedDoctor,
  ) {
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
          Row(
            children: [
              Expanded(
                child: Text(
                  'Doctors & Live OP Queue',
                  style: GoogleFonts.plusJakartaSans(
                    fontSize: 13.5,
                    fontWeight: FontWeight.w800,
                    color: TeritoryColors.textPrimary,
                  ),
                ),
              ),
              TextButton.icon(
                onPressed: () => _openAddDoctorDialog(facility),
                icon: Icon(Icons.person_add_alt_1_rounded,
                    size: 17, color: _primary),
                label: Text(
                  '+ Add Doctor',
                  style: GoogleFonts.plusJakartaSans(
                    fontSize: 12,
                    fontWeight: FontWeight.w800,
                    color: _primary,
                  ),
                ),
              ),
            ],
          ),
          if (facility.doctors.isEmpty) ...[
            const SizedBox(height: 6),
            Text(
              'No doctors added yet. Tap + Add Doctor to run live OP tokens & time slots.',
              style: GoogleFonts.plusJakartaSans(
                fontSize: 12,
                color: TeritoryColors.textSecondary,
              ),
            ),
          ] else ...[
            SizedBox(
              height: 44,
              child: ListView.separated(
                scrollDirection: Axis.horizontal,
                itemCount: facility.doctors.length,
                separatorBuilder: (_, _) => const SizedBox(width: 8),
                itemBuilder: (_, idx) {
                  final doc = facility.doctors[idx];
                  final selected = doc.id == selectedDoctor?.id;
                  return ChoiceChip(
                    selected: selected,
                    selectedColor: _primaryLight,
                    backgroundColor: TeritoryColors.background,
                    side: BorderSide(
                      color: selected ? _primary : TeritoryColors.border,
                    ),
                    label: Row(
                      mainAxisSize: MainAxisSize.min,
                      children: [
                        Text(
                          doc.name,
                          style: GoogleFonts.plusJakartaSans(
                            fontSize: 12,
                            fontWeight: FontWeight.w700,
                            color: selected
                                ? _primaryDark
                                : TeritoryColors.textPrimary,
                          ),
                        ),
                        if (doc.delayMinutes > 0) ...[
                          const SizedBox(width: 5),
                          Container(
                            padding: const EdgeInsets.symmetric(
                              horizontal: 5,
                              vertical: 1,
                            ),
                            decoration: BoxDecoration(
                              color: TeritoryColors.gearAmber
                                  .withValues(alpha: 0.2),
                              borderRadius: BorderRadius.circular(6),
                            ),
                            child: Text(
                              '+${doc.delayMinutes}m',
                              style: GoogleFonts.plusJakartaSans(
                                fontSize: 10,
                                fontWeight: FontWeight.w800,
                                color: TeritoryColors.majorGoldDark,
                              ),
                            ),
                          ),
                        ],
                      ],
                    ),
                    onSelected: (_) => setState(() => _selectedDoctorId = doc.id),
                  );
                },
              ),
            ),
            if (selectedDoctor != null) ...[
              const SizedBox(height: 12),
              Container(
                padding: const EdgeInsets.all(14),
                decoration: BoxDecoration(
                  color: _primaryLight,
                  borderRadius: BorderRadius.circular(16),
                  border: Border.all(color: _primary.withValues(alpha: 0.3)),
                ),
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Row(
                      children: [
                        Expanded(
                          child: Column(
                            crossAxisAlignment: CrossAxisAlignment.start,
                            children: [
                              Text(
                                'CURRENTLY SERVING',
                                style: GoogleFonts.plusJakartaSans(
                                  fontSize: 10.5,
                                  fontWeight: FontWeight.w800,
                                  letterSpacing: 0.6,
                                  color: _primaryDark,
                                ),
                              ),
                              const SizedBox(height: 2),
                              Text(
                                'Token #${selectedDoctor.currentServingToken}',
                                style: GoogleFonts.plusJakartaSans(
                                  fontSize: 24,
                                  fontWeight: FontWeight.w900,
                                  color: TeritoryColors.textPrimary,
                                ),
                              ),
                              Text(
                                '${selectedDoctor.specialty.shortLabel} · ${selectedDoctor.feeLabel}',
                                style: GoogleFonts.plusJakartaSans(
                                  fontSize: 11.5,
                                  color: TeritoryColors.textSecondary,
                                  fontWeight: FontWeight.w600,
                                ),
                              ),
                            ],
                          ),
                        ),
                        FilledButton.icon(
                          onPressed: _advancingToken
                              ? null
                              : () => _advanceToken(selectedDoctor),
                          style: FilledButton.styleFrom(
                            backgroundColor: _primary,
                            foregroundColor: Colors.white,
                            padding: const EdgeInsets.symmetric(
                              horizontal: 14,
                              vertical: 12,
                            ),
                            shape: RoundedRectangleBorder(
                              borderRadius: BorderRadius.circular(13),
                            ),
                          ),
                          icon: _advancingToken
                              ? const SizedBox(
                                  width: 16,
                                  height: 16,
                                  child: CircularProgressIndicator(
                                    strokeWidth: 2,
                                    color: Colors.white,
                                  ),
                                )
                              : const Icon(Icons.play_arrow_rounded, size: 20),
                          label: Text(
                            'Call Next Token',
                            style: GoogleFonts.plusJakartaSans(
                              fontSize: 12.5,
                              fontWeight: FontWeight.w800,
                            ),
                          ),
                        ),
                      ],
                    ),
                    const SizedBox(height: 12),
                    Text(
                      'Broadcast Delay',
                      style: GoogleFonts.plusJakartaSans(
                        fontSize: 11.5,
                        fontWeight: FontWeight.w800,
                        color: _primaryDark,
                      ),
                    ),
                    const SizedBox(height: 6),
                    Wrap(
                      spacing: 6,
                      runSpacing: 6,
                      children: [
                        for (final mins in const [0, 15, 30, 45])
                          ChoiceChip(
                            label: Text(
                              mins == 0 ? 'On Time (0m)' : '+${mins}m',
                            ),
                            selected: selectedDoctor.delayMinutes == mins,
                            selectedColor: mins == 0
                                ? TeritoryColors.emeraldGreen
                                    .withValues(alpha: 0.2)
                                : TeritoryColors.gearAmber
                                    .withValues(alpha: 0.25),
                            backgroundColor: Colors.white,
                            side: BorderSide(
                              color: selectedDoctor.delayMinutes == mins
                                  ? (mins == 0
                                      ? TeritoryColors.emeraldGreen
                                      : TeritoryColors.majorGoldDark)
                                  : TeritoryColors.border,
                            ),
                            labelStyle: GoogleFonts.plusJakartaSans(
                              fontSize: 11.5,
                              fontWeight: FontWeight.w700,
                              color: TeritoryColors.textPrimary,
                            ),
                            onSelected: _updatingDelay
                                ? null
                                : (_) => _setDelay(selectedDoctor, mins),
                          ),
                      ],
                    ),
                    const SizedBox(height: 10),
                    SizedBox(
                      width: double.infinity,
                      child: OutlinedButton.icon(
                        onPressed: () =>
                            _openDoctorOverrideDialog(selectedDoctor),
                        style: OutlinedButton.styleFrom(
                          backgroundColor: Colors.white,
                          foregroundColor: _primaryDark,
                          side: BorderSide(
                            color: _primary.withValues(alpha: 0.4),
                          ),
                          shape: RoundedRectangleBorder(
                            borderRadius: BorderRadius.circular(12),
                          ),
                        ),
                        icon: const Icon(Icons.event_busy_rounded, size: 17),
                        label: Text(
                          'Mark Leave / Custom Hours',
                          style: GoogleFonts.plusJakartaSans(
                            fontSize: 12.5,
                            fontWeight: FontWeight.w700,
                          ),
                        ),
                      ),
                    ),
                  ],
                ),
              ),
            ],
          ],
        ],
      ),
    );
  }

  Widget _buildActionsAndTabSwitcher({
    required MedFacilityModel facility,
    required MedDoctorModel? selectedDoctor,
    required int apptCount,
    required int orderCount,
  }) {
    return Column(
      children: [
        Row(
          children: [
            Expanded(
              child: FilledButton.icon(
                onPressed: () => _openIssueWalkInDialog(facility, selectedDoctor),
                style: FilledButton.styleFrom(
                  backgroundColor: TeritoryColors.surfaceDark,
                  foregroundColor: Colors.white,
                  padding: const EdgeInsets.symmetric(vertical: 13),
                  shape: RoundedRectangleBorder(
                    borderRadius: BorderRadius.circular(14),
                  ),
                ),
                icon: const Icon(Icons.confirmation_number_outlined, size: 18),
                label: Text(
                  '+ Issue Walk-In',
                  style: GoogleFonts.plusJakartaSans(
                    fontSize: 13,
                    fontWeight: FontWeight.w800,
                  ),
                ),
              ),
            ),
            if (facility.doctors.length > 1 && _activeTab == 0) ...[
              const SizedBox(width: 8),
              FilterChip(
                label: Text(
                  _filterBySelectedDoctor ? 'Selected Doc' : 'All Doctors',
                  style: GoogleFonts.plusJakartaSans(
                    fontSize: 11.5,
                    fontWeight: FontWeight.w700,
                  ),
                ),
                selected: _filterBySelectedDoctor,
                selectedColor: _primaryLight,
                onSelected: (v) => setState(() => _filterBySelectedDoctor = v),
              ),
            ],
          ],
        ),
        const SizedBox(height: 10),
        Container(
          padding: const EdgeInsets.all(4),
          decoration: BoxDecoration(
            color: TeritoryColors.surfaceContainer,
            borderRadius: BorderRadius.circular(14),
            border: Border.all(color: TeritoryColors.border),
          ),
          child: Row(
            children: [
              _tabPill(
                index: 0,
                label: "Today's Queue ($apptCount)",
                icon: Icons.people_alt_rounded,
              ),
              const SizedBox(width: 4),
              _tabPill(
                index: 1,
                label: 'Service / Rx ($orderCount)',
                icon: Icons.receipt_long_rounded,
              ),
            ],
          ),
        ),
      ],
    );
  }

  Widget _tabPill({
    required int index,
    required String label,
    required IconData icon,
  }) {
    final active = _activeTab == index;
    return Expanded(
      child: InkWell(
        borderRadius: BorderRadius.circular(11),
        onTap: () => setState(() => _activeTab = index),
        child: AnimatedContainer(
          duration: const Duration(milliseconds: 180),
          padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 10),
          decoration: BoxDecoration(
            color: active ? _primary : Colors.transparent,
            borderRadius: BorderRadius.circular(11),
          ),
          child: Row(
            mainAxisAlignment: MainAxisAlignment.center,
            children: [
              Icon(
                icon,
                size: 16,
                color: active ? Colors.white : TeritoryColors.textSecondary,
              ),
              const SizedBox(width: 6),
              Flexible(
                child: Text(
                  label,
                  maxLines: 1,
                  overflow: TextOverflow.ellipsis,
                  style: GoogleFonts.plusJakartaSans(
                    fontSize: 12,
                    fontWeight: FontWeight.w800,
                    color: active ? Colors.white : TeritoryColors.textSecondary,
                  ),
                ),
              ),
            ],
          ),
        ),
      ),
    );
  }

  Widget _buildAppointmentsList({
    required AsyncValue<List<MedAppointmentModel>> apptsAsync,
    required List<MedAppointmentModel> items,
    required MedDoctorModel? selectedDoctor,
  }) {
    if (apptsAsync.isLoading && items.isEmpty) {
      return Padding(
        padding: const EdgeInsets.symmetric(vertical: 40),
        child: Center(child: CircularProgressIndicator(color: _primary)),
      );
    }

    if (apptsAsync.hasError && items.isEmpty) {
      final err = apptsAsync.error;
      return _emptyOrErrorCard(
        icon: Icons.error_outline_rounded,
        title: 'Could not load today\'s queue',
        subtitle: err is ApiException ? err.message : 'Tap below to retry.',
        actionLabel: 'Retry',
        onAction: () => ref
            .read(deskAppointmentsProvider.notifier)
            .loadFor(dateStr: _todayDateStr()),
      );
    }

    if (items.isEmpty) {
      return _emptyOrErrorCard(
        icon: Icons.event_available_rounded,
        title: 'No appointments in queue today',
        subtitle:
            'Bookings from nearby patients and walk-in tokens will appear here live.',
      );
    }

    return Column(
      children: [
        for (final appt in items) _buildAppointmentCard(appt),
      ],
    );
  }

  Widget _buildAppointmentCard(MedAppointmentModel appt) {
    final busy = _updatingAppointmentId == appt.id;
    final statusColor = _statusColor(appt.status);

    return Container(
      margin: const EdgeInsets.only(bottom: 10),
      padding: const EdgeInsets.all(14),
      decoration: BoxDecoration(
        color: Colors.white,
        borderRadius: BorderRadius.circular(16),
        border: Border.all(
          color: appt.status == MedAppointmentStatus.inConsultation
              ? _primary
              : TeritoryColors.border,
          width: appt.status == MedAppointmentStatus.inConsultation ? 1.5 : 1,
        ),
      ),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Row(
            children: [
              Container(
                padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 6),
                decoration: BoxDecoration(
                  color: _primaryLight,
                  borderRadius: BorderRadius.circular(10),
                ),
                child: Text(
                  appt.tokenNumber != null
                      ? '#${appt.tokenNumber}'
                      : appt.slotStartTime,
                  style: GoogleFonts.plusJakartaSans(
                    fontSize: 13,
                    fontWeight: FontWeight.w900,
                    color: _primaryDark,
                  ),
                ),
              ),
              const SizedBox(width: 8),
              Expanded(
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Row(
                      children: [
                        Flexible(
                          child: Text(
                            appt.patientName,
                            maxLines: 1,
                            overflow: TextOverflow.ellipsis,
                            style: GoogleFonts.plusJakartaSans(
                              fontSize: 14.5,
                              fontWeight: FontWeight.w800,
                              color: TeritoryColors.textPrimary,
                            ),
                          ),
                        ),
                        if (appt.isWalkIn) ...[
                          const SizedBox(width: 6),
                          Container(
                            padding: const EdgeInsets.symmetric(
                              horizontal: 6,
                              vertical: 2,
                            ),
                            decoration: BoxDecoration(
                              color: TeritoryColors.surfaceContainer,
                              borderRadius: BorderRadius.circular(6),
                            ),
                            child: Text(
                              'WALK-IN',
                              style: GoogleFonts.plusJakartaSans(
                                fontSize: 9.5,
                                fontWeight: FontWeight.w800,
                                color: TeritoryColors.textSecondary,
                              ),
                            ),
                          ),
                        ],
                      ],
                    ),
                    Text(
                      [
                        if (appt.slotStartTime.isNotEmpty) appt.slotStartTime,
                        if (appt.bookingCode.isNotEmpty) appt.bookingCode,
                        if (appt.doctor != null) appt.doctor!.name,
                        if (appt.patientPhone.isNotEmpty) appt.patientPhone,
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
                padding: const EdgeInsets.symmetric(horizontal: 9, vertical: 4),
                decoration: BoxDecoration(
                  color: statusColor.withValues(alpha: 0.12),
                  borderRadius: BorderRadius.circular(20),
                ),
                child: Text(
                  appt.status.label,
                  style: GoogleFonts.plusJakartaSans(
                    fontSize: 11,
                    fontWeight: FontWeight.w800,
                    color: statusColor,
                  ),
                ),
              ),
            ],
          ),
          if (appt.symptomsNote.trim().isNotEmpty) ...[
            const SizedBox(height: 8),
            Container(
              width: double.infinity,
              padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 8),
              decoration: BoxDecoration(
                color: TeritoryColors.background,
                borderRadius: BorderRadius.circular(10),
              ),
              child: Text(
                'Symptoms: ${appt.symptomsNote}',
                style: GoogleFonts.plusJakartaSans(
                  fontSize: 12,
                  color: TeritoryColors.textPrimary,
                ),
              ),
            ),
          ],
          if (appt.hasPrescription) ...[
            const SizedBox(height: 8),
            Row(
              children: [
                Icon(
                  Icons.receipt_rounded,
                  size: 15,
                  color: TeritoryColors.emeraldGreen,
                ),
                const SizedBox(width: 5),
                Expanded(
                  child: Text(
                    [
                      if (appt.diagnosisSummary.isNotEmpty)
                        appt.diagnosisSummary,
                      if (appt.medicines.isNotEmpty)
                        '${appt.medicines.length} medicines',
                      if (appt.prescriptionUrl != null) 'Rx photo attached',
                    ].join(' · '),
                    maxLines: 1,
                    overflow: TextOverflow.ellipsis,
                    style: GoogleFonts.plusJakartaSans(
                      fontSize: 11.5,
                      fontWeight: FontWeight.w700,
                      color: TeritoryColors.emeraldGreen,
                    ),
                  ),
                ),
              ],
            ),
          ],
          const SizedBox(height: 10),
          Wrap(
            spacing: 8,
            runSpacing: 8,
            children: [
              if (appt.status == MedAppointmentStatus.pending ||
                  appt.status == MedAppointmentStatus.confirmed)
                _actionChip(
                  label: 'Check In',
                  icon: Icons.how_to_reg_rounded,
                  color: TeritoryColors.sapphireBlue,
                  busy: busy,
                  onTap: () => _updateAppointmentStatus(
                    appt,
                    MedAppointmentStatus.checkedIn,
                  ),
                ),
              if (appt.status == MedAppointmentStatus.confirmed ||
                  appt.status == MedAppointmentStatus.checkedIn)
                _actionChip(
                  label: 'In Consult',
                  icon: Icons.medical_services_rounded,
                  color: _primary,
                  busy: busy,
                  onTap: () => _updateAppointmentStatus(
                    appt,
                    MedAppointmentStatus.inConsultation,
                  ),
                ),
              if (appt.status != MedAppointmentStatus.cancelled &&
                  appt.status != MedAppointmentStatus.noShow)
                _actionChip(
                  label: appt.status == MedAppointmentStatus.completed
                      ? 'Edit Rx'
                      : 'Complete + Rx',
                  icon: Icons.medication_rounded,
                  color: TeritoryColors.emeraldGreen,
                  filled: appt.status == MedAppointmentStatus.inConsultation,
                  busy: busy,
                  onTap: () => _openCompleteRxDialog(appt),
                ),
              if (appt.status.isUpcoming)
                _actionChip(
                  label: 'No Show',
                  icon: Icons.person_off_outlined,
                  color: TeritoryColors.textSecondary,
                  busy: busy,
                  onTap: () => _updateAppointmentStatus(
                    appt,
                    MedAppointmentStatus.noShow,
                  ),
                ),
            ],
          ),
        ],
      ),
    );
  }

  Widget _actionChip({
    required String label,
    required IconData icon,
    required Color color,
    bool filled = false,
    bool busy = false,
    required VoidCallback onTap,
  }) {
    return InkWell(
      onTap: busy ? null : onTap,
      borderRadius: BorderRadius.circular(10),
      child: Container(
        padding: const EdgeInsets.symmetric(horizontal: 11, vertical: 7),
        decoration: BoxDecoration(
          color: filled ? color : color.withValues(alpha: 0.1),
          borderRadius: BorderRadius.circular(10),
          border: Border.all(
            color: filled ? color : color.withValues(alpha: 0.3),
          ),
        ),
        child: Row(
          mainAxisSize: MainAxisSize.min,
          children: [
            Icon(
              icon,
              size: 15,
              color: filled ? Colors.white : color,
            ),
            const SizedBox(width: 5),
            Text(
              label,
              style: GoogleFonts.plusJakartaSans(
                fontSize: 12,
                fontWeight: FontWeight.w800,
                color: filled ? Colors.white : color,
              ),
            ),
          ],
        ),
      ),
    );
  }

  Widget _buildOrdersList({
    required AsyncValue<List<MedServiceOrderModel>> ordersAsync,
    required List<MedServiceOrderModel> orders,
  }) {
    if (ordersAsync.isLoading && orders.isEmpty) {
      return Padding(
        padding: const EdgeInsets.symmetric(vertical: 40),
        child: Center(child: CircularProgressIndicator(color: _primary)),
      );
    }

    if (ordersAsync.hasError && orders.isEmpty) {
      final err = ordersAsync.error;
      return _emptyOrErrorCard(
        icon: Icons.error_outline_rounded,
        title: 'Could not load service / Rx orders',
        subtitle: err is ApiException ? err.message : 'Tap below to retry.',
        actionLabel: 'Retry',
        onAction: () => ref.read(deskOrdersProvider.notifier).refresh(),
      );
    }

    if (orders.isEmpty) {
      return _emptyOrErrorCard(
        icon: Icons.inbox_outlined,
        title: 'No Pharmacy Rx or Lab requests yet',
        subtitle:
            'Forwarded prescriptions, lab sample bookings, and equipment requests will appear here.',
      );
    }

    return Column(
      children: [
        for (final order in orders) _buildOrderCard(order),
      ],
    );
  }

  Widget _buildOrderCard(MedServiceOrderModel order) {
    final statusColor = _orderStatusColor(order.status);
    return Container(
      margin: const EdgeInsets.only(bottom: 10),
      padding: const EdgeInsets.all(14),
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
              Container(
                padding: const EdgeInsets.all(8),
                decoration: BoxDecoration(
                  color: _primaryLight,
                  borderRadius: BorderRadius.circular(10),
                ),
                child: Icon(order.orderType.icon, size: 18, color: _primary),
              ),
              const SizedBox(width: 10),
              Expanded(
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Text(
                      order.title,
                      maxLines: 1,
                      overflow: TextOverflow.ellipsis,
                      style: GoogleFonts.plusJakartaSans(
                        fontSize: 14,
                        fontWeight: FontWeight.w800,
                        color: TeritoryColors.textPrimary,
                      ),
                    ),
                    Text(
                      [
                        order.orderType.label,
                        if (order.user != null) order.user!.displayName,
                        if (order.user?.phone.isNotEmpty == true)
                          order.user!.phone,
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
                padding: const EdgeInsets.symmetric(horizontal: 9, vertical: 4),
                decoration: BoxDecoration(
                  color: statusColor.withValues(alpha: 0.12),
                  borderRadius: BorderRadius.circular(20),
                ),
                child: Text(
                  order.status.label,
                  style: GoogleFonts.plusJakartaSans(
                    fontSize: 11,
                    fontWeight: FontWeight.w800,
                    color: statusColor,
                  ),
                ),
              ),
            ],
          ),
          if (order.notes.trim().isNotEmpty) ...[
            const SizedBox(height: 8),
            Text(
              order.notes,
              style: GoogleFonts.plusJakartaSans(
                fontSize: 12.5,
                color: TeritoryColors.textPrimary,
              ),
            ),
          ],
          if (order.items.isNotEmpty) ...[
            const SizedBox(height: 8),
            Wrap(
              spacing: 6,
              runSpacing: 6,
              children: [
                for (final item in order.items)
                  Container(
                    padding: const EdgeInsets.symmetric(
                      horizontal: 8,
                      vertical: 4,
                    ),
                    decoration: BoxDecoration(
                      color: TeritoryColors.surfaceContainer,
                      borderRadius: BorderRadius.circular(8),
                    ),
                    child: Text(
                      '${item['name'] ?? item['testName'] ?? 'Item'}${item['qty'] != null ? ' × ${item['qty']}' : ''}',
                      style: GoogleFonts.plusJakartaSans(
                        fontSize: 11.5,
                        fontWeight: FontWeight.w600,
                      ),
                    ),
                  ),
              ],
            ),
          ],
          if (order.scheduledDate != null || order.isHomeService) ...[
            const SizedBox(height: 8),
            Row(
              children: [
                Icon(
                  order.isHomeService
                      ? Icons.home_outlined
                      : Icons.schedule_rounded,
                  size: 15,
                  color: _primaryDark,
                ),
                const SizedBox(width: 5),
                Expanded(
                  child: Text(
                    [
                      if (order.isHomeService) 'Home Service',
                      if (order.scheduledDate != null) order.scheduledDate!,
                      if (order.scheduledWindow != null) order.scheduledWindow!,
                      if (order.address.isNotEmpty) order.address,
                    ].join(' · '),
                    style: GoogleFonts.plusJakartaSans(
                      fontSize: 11.5,
                      fontWeight: FontWeight.w600,
                      color: TeritoryColors.textSecondary,
                    ),
                  ),
                ),
              ],
            ),
          ],
          if (order.attachments.isNotEmpty) ...[
            const SizedBox(height: 8),
            SizedBox(
              height: 58,
              child: ListView.separated(
                scrollDirection: Axis.horizontal,
                itemCount: order.attachments.length,
                separatorBuilder: (_, _) => const SizedBox(width: 8),
                itemBuilder: (_, idx) {
                  final url = AppConfig.resolveMediaUrl(order.attachments[idx]);
                  return InkWell(
                    onTap: () => _previewImage(url),
                    child: ClipRRect(
                      borderRadius: BorderRadius.circular(10),
                      child: CachedNetworkImage(
                        imageUrl: url,
                        width: 58,
                        height: 58,
                        fit: BoxFit.cover,
                        errorWidget: (_, _, _) => Container(
                          width: 58,
                          height: 58,
                          color: TeritoryColors.surfaceContainer,
                          child: const Icon(Icons.description_outlined),
                        ),
                      ),
                    ),
                  );
                },
              ),
            ),
          ],
          if (order.quotedAmount != null || order.resultUrl != null) ...[
            const SizedBox(height: 8),
            Text(
              [
                if (order.quotedAmount != null)
                  'Quote: ₹${order.quotedAmount!.round()}',
                if (order.estimatedReadyMin != null)
                  'Ready in ~${order.estimatedReadyMin}m',
                if (order.resultUrl != null) 'Report / Bill uploaded',
              ].join(' · '),
              style: GoogleFonts.plusJakartaSans(
                fontSize: 12,
                fontWeight: FontWeight.w700,
                color: _primaryDark,
              ),
            ),
          ],
          const SizedBox(height: 10),
          SizedBox(
            width: double.infinity,
            child: FilledButton.tonalIcon(
              onPressed: () => _openQuoteOrderDialog(order),
              style: FilledButton.styleFrom(
                backgroundColor: _primaryLight,
                foregroundColor: _primaryDark,
                shape: RoundedRectangleBorder(
                  borderRadius: BorderRadius.circular(12),
                ),
              ),
              icon: const Icon(Icons.price_check_rounded, size: 18),
              label: Text(
                'Send Quote / Upload Report',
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

  void _previewImage(String url) {
    showDialog<void>(
      context: context,
      builder: (ctx) => Dialog(
        shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(18)),
        child: ClipRRect(
          borderRadius: BorderRadius.circular(18),
          child: InteractiveViewer(
            child: CachedNetworkImage(
              imageUrl: url,
              fit: BoxFit.contain,
              errorWidget: (_, _, _) => const Padding(
                padding: EdgeInsets.all(32),
                child: Icon(Icons.broken_image_outlined, size: 48),
              ),
            ),
          ),
        ),
      ),
    );
  }

  Widget _emptyOrErrorCard({
    required IconData icon,
    required String title,
    required String subtitle,
    String? actionLabel,
    VoidCallback? onAction,
  }) {
    return Container(
      width: double.infinity,
      padding: const EdgeInsets.all(24),
      decoration: BoxDecoration(
        color: Colors.white,
        borderRadius: BorderRadius.circular(18),
        border: Border.all(color: TeritoryColors.border),
      ),
      child: Column(
        children: [
          Icon(icon, size: 36, color: _primary),
          const SizedBox(height: 10),
          Text(
            title,
            textAlign: TextAlign.center,
            style: GoogleFonts.plusJakartaSans(
              fontSize: 14.5,
              fontWeight: FontWeight.w800,
              color: TeritoryColors.textPrimary,
            ),
          ),
          const SizedBox(height: 4),
          Text(
            subtitle,
            textAlign: TextAlign.center,
            style: GoogleFonts.plusJakartaSans(
              fontSize: 12,
              color: TeritoryColors.textSecondary,
            ),
          ),
          if (actionLabel != null && onAction != null) ...[
            const SizedBox(height: 12),
            FilledButton(
              style: FilledButton.styleFrom(backgroundColor: _primary),
              onPressed: onAction,
              child: Text(actionLabel),
            ),
          ],
        ],
      ),
    );
  }

  Color _statusColor(MedAppointmentStatus status) => switch (status) {
        MedAppointmentStatus.pending => TeritoryColors.gearAmber,
        MedAppointmentStatus.confirmed => TeritoryColors.sapphireBlue,
        MedAppointmentStatus.checkedIn => _primary,
        MedAppointmentStatus.inConsultation => TeritoryColors.royalPurple,
        MedAppointmentStatus.completed => TeritoryColors.emeraldGreen,
        MedAppointmentStatus.cancelled ||
        MedAppointmentStatus.noShow =>
          TeritoryColors.expiredRed,
        MedAppointmentStatus.rescheduled => TeritoryColors.majorGoldDark,
      };

  Color _orderStatusColor(MedServiceOrderStatus status) => switch (status) {
        MedServiceOrderStatus.requested => TeritoryColors.sapphireBlue,
        MedServiceOrderStatus.quoted => TeritoryColors.gearAmber,
        MedServiceOrderStatus.confirmed => _primary,
        MedServiceOrderStatus.inProgress => TeritoryColors.royalPurple,
        MedServiceOrderStatus.readyOrCompleted => TeritoryColors.emeraldGreen,
        MedServiceOrderStatus.cancelled => TeritoryColors.expiredRed,
      };
}
