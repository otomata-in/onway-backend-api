import 'dart:math' as math;

import 'package:cached_network_image/cached_network_image.dart';
import 'package:flutter/material.dart';
import 'package:flutter/services.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:google_fonts/google_fonts.dart';
import 'package:intl/intl.dart';
import 'package:url_launcher/url_launcher.dart';

import '../../../core/services/api_service.dart';
import '../../../core/theme/mode_theme.dart';
import '../../../core/theme/teritory_theme.dart';
import '../../../core/widgets/mode_top_bar.dart';
import '../application/med_provider.dart';
import '../data/med_models.dart';
import '../data/med_repository.dart';
import 'sheets/clinic_desk_sheet.dart';
import 'sheets/clinic_detail_sheet.dart';
import 'sheets/rx_forward_sheet.dart';

class AppointmentsHubScreen extends ConsumerStatefulWidget {
  const AppointmentsHubScreen({super.key});

  @override
  ConsumerState<AppointmentsHubScreen> createState() =>
      _AppointmentsHubScreenState();
}

class _AppointmentsHubScreenState extends ConsumerState<AppointmentsHubScreen>
    with SingleTickerProviderStateMixin {
  late final TabController _tabController;
  final _modeTheme = TeritoryModeTheme.med;
  String? _confirmingOrderId;

  @override
  void initState() {
    super.initState();
    _tabController = TabController(length: 3, vsync: this);
  }

  @override
  void dispose() {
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

  Future<void> _launchNavigate(MedFacilityModel? facility) async {
    if (facility == null) {
      _showSnack('Clinic location is unavailable.');
      return;
    }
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

  Future<void> _launchExternalUrl(String rawUrl, {String? fallbackMsg}) async {
    final trimmed = rawUrl.trim();
    if (trimmed.isEmpty) {
      _showSnack(fallbackMsg ?? 'Document link is unavailable.');
      return;
    }
    final uri = Uri.tryParse(trimmed);
    if (uri == null) {
      _showSnack('Invalid link: $trimmed', isError: true);
      return;
    }
    final launched = await launchUrl(uri, mode: LaunchMode.externalApplication);
    if (!launched) {
      _showSnack(fallbackMsg ?? 'Unable to open document.', isError: true);
    }
  }

  Future<void> _showCheckInPassDialog(MedAppointmentModel appt) async {
    final code = appt.bookingCode.trim().isNotEmpty
        ? appt.bookingCode.trim()
        : (appt.id.length >= 6
            ? appt.id.substring(0, 6).toUpperCase()
            : 'MED-PASS');

    await showDialog<void>(
      context: context,
      builder: (ctx) => AlertDialog(
        shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(24)),
        contentPadding: const EdgeInsets.fromLTRB(22, 22, 22, 16),
        content: Column(
          mainAxisSize: MainAxisSize.min,
          children: [
            Container(
              padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 4),
              decoration: BoxDecoration(
                color: _modeTheme.primaryLight,
                borderRadius: BorderRadius.circular(20),
              ),
              child: Text(
                'CLINIC CHECK-IN PASS',
                style: GoogleFonts.plusJakartaSans(
                  fontSize: 10.5,
                  fontWeight: FontWeight.w800,
                  letterSpacing: 0.9,
                  color: _modeTheme.primaryDark,
                ),
              ),
            ),
            const SizedBox(height: 14),
            Container(
              width: 152,
              height: 152,
              decoration: BoxDecoration(
                color: TeritoryColors.surfaceContainer,
                borderRadius: BorderRadius.circular(20),
                border: Border.all(
                  color: _modeTheme.primary.withValues(alpha: 0.25),
                  width: 1.5,
                ),
              ),
              child: Icon(
                Icons.qr_code_2_rounded,
                size: 120,
                color: TeritoryColors.textPrimary,
              ),
            ),
            const SizedBox(height: 14),
            InkWell(
              onTap: () {
                Clipboard.setData(ClipboardData(text: code));
                _showSnack('Booking code $code copied');
              },
              borderRadius: BorderRadius.circular(12),
              child: Container(
                padding:
                    const EdgeInsets.symmetric(horizontal: 16, vertical: 10),
                decoration: BoxDecoration(
                  color: _modeTheme.primaryLight,
                  borderRadius: BorderRadius.circular(12),
                  border: Border.all(
                    color: _modeTheme.primary.withValues(alpha: 0.3),
                  ),
                ),
                child: Row(
                  mainAxisSize: MainAxisSize.min,
                  children: [
                    Text(
                      code,
                      style: GoogleFonts.plusJakartaSans(
                        fontSize: 22,
                        fontWeight: FontWeight.w900,
                        letterSpacing: 1.4,
                        color: _modeTheme.primaryDark,
                      ),
                    ),
                    const SizedBox(width: 8),
                    Icon(
                      Icons.copy_rounded,
                      size: 17,
                      color: _modeTheme.primaryDark,
                    ),
                  ],
                ),
              ),
            ),
            const SizedBox(height: 14),
            Text(
              appt.facility?.name ?? 'Medical Center',
              textAlign: TextAlign.center,
              style: GoogleFonts.plusJakartaSans(
                fontSize: 15,
                fontWeight: FontWeight.w800,
                color: TeritoryColors.textPrimary,
              ),
            ),
            const SizedBox(height: 4),
            Text(
              '${appt.doctor?.name ?? 'Doctor'} · ${appt.patientMember?.name ?? appt.patientName}',
              textAlign: TextAlign.center,
              style: GoogleFonts.plusJakartaSans(
                fontSize: 12.5,
                fontWeight: FontWeight.w600,
                color: TeritoryColors.textSecondary,
              ),
            ),
            const SizedBox(height: 6),
            Text(
              appt.tokenNumber != null
                  ? '${_formatDateDisplay(appt.appointmentDate)} · Token #${appt.tokenNumber}'
                  : '${_formatDateDisplay(appt.appointmentDate)} · ${appt.slotStartTime}',
              style: GoogleFonts.plusJakartaSans(
                fontSize: 12.5,
                fontWeight: FontWeight.w700,
                color: _modeTheme.primary,
              ),
            ),
          ],
        ),
        actions: [
          SizedBox(
            width: double.infinity,
            child: FilledButton(
              onPressed: () => Navigator.of(ctx).pop(),
              style: FilledButton.styleFrom(
                backgroundColor: _modeTheme.primary,
                shape: RoundedRectangleBorder(
                  borderRadius: BorderRadius.circular(14),
                ),
              ),
              child: const Text('Done'),
            ),
          ),
        ],
      ),
    );
  }

  Future<void> _openRescheduleModal(MedAppointmentModel appt) async {
    final transport = ref.read(medMapFilterProvider).transport;
    final didReschedule = await showModalBottomSheet<bool>(
      context: context,
      isScrollControlled: true,
      backgroundColor: Colors.transparent,
      builder: (_) => _RescheduleAppointmentSheet(
        appointment: appt,
        transport: transport,
      ),
    );
    if (didReschedule == true) {
      _showSnack('Appointment rescheduled successfully.');
    }
  }

  Future<void> _confirmAndCancel(MedAppointmentModel appt) async {
    final reasonCtrl = TextEditingController();
    final confirmed = await showDialog<bool>(
      context: context,
      builder: (ctx) => AlertDialog(
        shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(20)),
        title: Text(
          'Cancel Appointment?',
          style: GoogleFonts.plusJakartaSans(
            fontSize: 17,
            fontWeight: FontWeight.w800,
          ),
        ),
        content: Column(
          mainAxisSize: MainAxisSize.min,
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Text(
              'Cancel your visit with ${appt.doctor?.name ?? 'the doctor'} at ${appt.facility?.name ?? 'this clinic'} on ${_formatDateDisplay(appt.appointmentDate)}?',
              style: GoogleFonts.plusJakartaSans(
                fontSize: 13,
                color: TeritoryColors.textSecondary,
              ),
            ),
            const SizedBox(height: 12),
            TextField(
              controller: reasonCtrl,
              maxLines: 2,
              decoration: InputDecoration(
                labelText: 'Reason (optional)',
                hintText: 'e.g. Need another time slot',
                border: OutlineInputBorder(
                  borderRadius: BorderRadius.circular(12),
                ),
              ),
            ),
          ],
        ),
        actions: [
          TextButton(
            onPressed: () => Navigator.of(ctx).pop(false),
            child: const Text('Keep Visit'),
          ),
          FilledButton(
            onPressed: () => Navigator.of(ctx).pop(true),
            style: FilledButton.styleFrom(
              backgroundColor: TeritoryColors.expiredRed,
            ),
            child: const Text('Cancel Visit'),
          ),
        ],
      ),
    );
    final reason = reasonCtrl.text.trim();
    reasonCtrl.dispose();

    if (confirmed != true || !mounted) return;
    try {
      await ref
          .read(myMedAppointmentsProvider.notifier)
          .cancelAppointment(appt.id, reason: reason.isEmpty ? null : reason);
      _showSnack('Appointment cancelled.');
    } catch (e) {
      _showSnack(
        e is ApiException ? e.message : 'Could not cancel appointment: $e',
        isError: true,
      );
    }
  }

  Future<void> _openRateVisitDialog(MedAppointmentModel appt) async {
    int overall = 5;
    int waitAccuracy = 5;
    int cleanliness = 5;
    final commentCtrl = TextEditingController();

    final submit = await showDialog<bool>(
      context: context,
      builder: (ctx) => StatefulBuilder(
        builder: (ctx, setDialogState) => AlertDialog(
          shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(22)),
          title: Text(
            'Rate Your Visit',
            style: GoogleFonts.plusJakartaSans(
              fontSize: 17,
              fontWeight: FontWeight.w800,
            ),
          ),
          content: SingleChildScrollView(
            child: Column(
              mainAxisSize: MainAxisSize.min,
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Text(
                  '${appt.facility?.name ?? 'Clinic'} · ${appt.doctor?.name ?? 'Doctor'}',
                  style: GoogleFonts.plusJakartaSans(
                    fontSize: 12.5,
                    fontWeight: FontWeight.w600,
                    color: _modeTheme.primaryDark,
                  ),
                ),
                const SizedBox(height: 14),
                _StarRatingRow(
                  label: 'Overall Experience',
                  value: overall,
                  onChanged: (v) => setDialogState(() => overall = v),
                ),
                const SizedBox(height: 10),
                _StarRatingRow(
                  label: 'Wait-Time Accuracy',
                  value: waitAccuracy,
                  onChanged: (v) => setDialogState(() => waitAccuracy = v),
                ),
                const SizedBox(height: 10),
                _StarRatingRow(
                  label: 'Clinic Cleanliness',
                  value: cleanliness,
                  onChanged: (v) => setDialogState(() => cleanliness = v),
                ),
                const SizedBox(height: 12),
                TextField(
                  controller: commentCtrl,
                  maxLines: 3,
                  decoration: InputDecoration(
                    labelText: 'Comments (optional)',
                    hintText: 'Doctor attention, token flow, hygiene...',
                    border: OutlineInputBorder(
                      borderRadius: BorderRadius.circular(12),
                    ),
                  ),
                ),
              ],
            ),
          ),
          actions: [
            TextButton(
              onPressed: () => Navigator.of(ctx).pop(false),
              child: const Text('Cancel'),
            ),
            FilledButton(
              onPressed: () => Navigator.of(ctx).pop(true),
              style: FilledButton.styleFrom(backgroundColor: _modeTheme.primary),
              child: const Text('Submit Review'),
            ),
          ],
        ),
      ),
    );
    final comment = commentCtrl.text.trim();
    commentCtrl.dispose();

    if (submit != true || !mounted) return;
    try {
      await ref.read(myMedAppointmentsProvider.notifier).submitReview(
            appt.id,
            facilityId: appt.facilityId,
            overallRating: overall,
            waitTimeAccuracy: waitAccuracy,
            cleanliness: cleanliness,
            comment: comment,
          );
      _showSnack('Thank you! Your clinic review was submitted.');
    } catch (e) {
      _showSnack(
        e is ApiException ? e.message : 'Failed to submit review: $e',
        isError: true,
      );
    }
  }

  Future<void> _acceptOrderQuote(MedServiceOrderModel order) async {
    setState(() => _confirmingOrderId = order.id);
    try {
      await MedRepository.instance.quoteOrUpdateOrder(
        order.id,
        status: MedServiceOrderStatus.confirmed,
      );
      ref.invalidate(deskOrdersProvider);
      ref.invalidate(myHealthLockerProvider);
      await ref.read(myMedOrdersProvider.notifier).refresh();
      _showSnack('Quote confirmed! Facility has been notified.');
    } catch (e) {
      _showSnack(
        e is ApiException ? e.message : 'Could not confirm quote: $e',
        isError: true,
      );
    } finally {
      if (mounted) setState(() => _confirmingOrderId = null);
    }
  }

  void _openImagePreview(String url, {String title = 'Attachment'}) {
    showDialog<void>(
      context: context,
      builder: (ctx) => Dialog(
        backgroundColor: Colors.black,
        insetPadding: const EdgeInsets.all(16),
        shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(20)),
        child: Column(
          mainAxisSize: MainAxisSize.min,
          children: [
            Padding(
              padding: const EdgeInsets.fromLTRB(16, 10, 8, 6),
              child: Row(
                children: [
                  Expanded(
                    child: Text(
                      title,
                      maxLines: 1,
                      overflow: TextOverflow.ellipsis,
                      style: GoogleFonts.plusJakartaSans(
                        color: Colors.white,
                        fontWeight: FontWeight.w700,
                      ),
                    ),
                  ),
                  IconButton(
                    icon: const Icon(Icons.open_in_new_rounded,
                        color: Colors.white70, size: 20),
                    onPressed: () => _launchExternalUrl(url),
                  ),
                  IconButton(
                    icon: const Icon(Icons.close_rounded, color: Colors.white),
                    onPressed: () => Navigator.of(ctx).pop(),
                  ),
                ],
              ),
            ),
            ConstrainedBox(
              constraints: BoxConstraints(
                maxHeight: MediaQuery.of(ctx).size.height * 0.68,
              ),
              child: InteractiveViewer(
                child: CachedNetworkImage(
                  imageUrl: url,
                  fit: BoxFit.contain,
                  placeholder: (_, _) => const SizedBox(
                    height: 180,
                    child: Center(
                      child: CircularProgressIndicator(color: Colors.white),
                    ),
                  ),
                  errorWidget: (_, _, _) => Padding(
                    padding: const EdgeInsets.all(24),
                    child: Column(
                      mainAxisSize: MainAxisSize.min,
                      children: [
                        const Icon(Icons.description_rounded,
                            color: Colors.white70, size: 44),
                        const SizedBox(height: 10),
                        Text(
                          'Preview unavailable — open externally',
                          style: GoogleFonts.plusJakartaSans(
                            color: Colors.white70,
                            fontSize: 13,
                          ),
                        ),
                        const SizedBox(height: 12),
                        FilledButton.icon(
                          onPressed: () => _launchExternalUrl(url),
                          style: FilledButton.styleFrom(
                            backgroundColor: _modeTheme.primary,
                          ),
                          icon: const Icon(Icons.open_in_new_rounded, size: 16),
                          label: const Text('Open File'),
                        ),
                      ],
                    ),
                  ),
                ),
              ),
            ),
            const SizedBox(height: 12),
          ],
        ),
      ),
    );
  }

  String _buildRxTitle(MedAppointmentModel appt) {
    if (appt.medicines.isNotEmpty) {
      final names = appt.medicines.take(2).map((m) => m.name).join(', ');
      return 'Rx: $names';
    }
    final doc = appt.doctor?.name ?? appt.facility?.name ?? 'Clinic';
    return 'Rx from $doc (${_formatDateDisplay(appt.appointmentDate)})';
  }

  @override
  Widget build(BuildContext context) {
    final myFacility = ref.watch(myMedFacilityProvider).valueOrNull;
    final appointmentsAsync = ref.watch(myMedAppointmentsProvider);
    final ordersAsync = ref.watch(myMedOrdersProvider);
    final transport = ref.watch(
      medMapFilterProvider.select((f) => f.transport),
    );
    final bottomPad = MediaQuery.of(context).padding.bottom;

    return Scaffold(
      backgroundColor: TeritoryColors.background,
      appBar: AppBar(
        backgroundColor: Colors.white,
        surfaceTintColor: Colors.white,
        elevation: 0,
        titleSpacing: 16,
        title: Text(
          'Appointments & Care',
          maxLines: 1,
          overflow: TextOverflow.ellipsis,
          style: GoogleFonts.plusJakartaSans(
            fontSize: 17.5,
            fontWeight: FontWeight.w800,
            color: TeritoryColors.textPrimary,
          ),
        ),
        actions: [
          if (myFacility != null)
            Padding(
              padding: const EdgeInsets.only(right: 8),
              child: Center(
                child: InkWell(
                  onTap: () => ClinicDeskSheet.show(
                    context,
                    initialFacility: myFacility,
                  ),
                  borderRadius: BorderRadius.circular(20),
                  child: Container(
                    padding: const EdgeInsets.symmetric(
                      horizontal: 10,
                      vertical: 5,
                    ),
                    decoration: BoxDecoration(
                      color: _modeTheme.primary,
                      borderRadius: BorderRadius.circular(20),
                      boxShadow: [
                        BoxShadow(
                          color: _modeTheme.primary.withValues(alpha: 0.25),
                          blurRadius: 8,
                          offset: const Offset(0, 2),
                        ),
                      ],
                    ),
                    child: Row(
                      mainAxisSize: MainAxisSize.min,
                      children: [
                        const Icon(
                          Icons.medical_information_rounded,
                          size: 13.5,
                          color: Colors.white,
                        ),
                        const SizedBox(width: 4),
                        Text(
                          'Clinic Desk',
                          style: GoogleFonts.plusJakartaSans(
                            fontSize: 10.5,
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
          const Padding(
            padding: EdgeInsets.only(right: 14),
            child: Center(child: ModeSwitcherPill()),
          ),
        ],
        bottom: TabBar(
          controller: _tabController,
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
            Tab(text: 'Upcoming'),
            Tab(text: 'Past & Rx'),
            Tab(text: 'Orders & Reports'),
          ],
        ),
      ),
      body: TabBarView(
        controller: _tabController,
        children: [
          _buildUpcomingTab(appointmentsAsync, transport, bottomPad),
          _buildPastTab(appointmentsAsync, transport, bottomPad),
          _buildOrdersTab(ordersAsync, bottomPad),
        ],
      ),
    );
  }

  // ─── TAB 1: UPCOMING ──────────────────────────────────────────────────

  Widget _buildUpcomingTab(
    AsyncValue<MedAppointmentsSnapshot> asyncSnap,
    MedTransportMode transport,
    double bottomPad,
  ) {
    return asyncSnap.when(
      loading: () => Center(
        child: CircularProgressIndicator(color: _modeTheme.primary),
      ),
      error: (err, _) => _HubErrorState(
        message: err is ApiException
            ? err.message
            : 'Could not load your upcoming appointments.',
        onRetry: () => ref.read(myMedAppointmentsProvider.notifier).refresh(),
        accent: _modeTheme.primary,
      ),
      data: (snap) {
        final upcoming = snap.upcoming;
        if (upcoming.isEmpty) {
          return RefreshIndicator(
            color: _modeTheme.primary,
            onRefresh: () =>
                ref.read(myMedAppointmentsProvider.notifier).refresh(),
            child: ListView(
              physics: const AlwaysScrollableScrollPhysics(),
              padding: EdgeInsets.fromLTRB(24, 48, 24, bottomPad + 110),
              children: [
                _HubEmptyState(
                  icon: Icons.calendar_today_rounded,
                  title: 'No upcoming visits',
                  subtitle:
                      'Pick a clinic or specialist on the Care Map to book a slot or live OP token.',
                  accent: _modeTheme.primary,
                  accentLight: _modeTheme.primaryLight,
                ),
              ],
            ),
          );
        }

        final hero = upcoming.first;
        final rest = upcoming.skip(1).toList();

        return RefreshIndicator(
          color: _modeTheme.primary,
          onRefresh: () =>
              ref.read(myMedAppointmentsProvider.notifier).refresh(),
          child: ListView(
            physics: const AlwaysScrollableScrollPhysics(),
            padding: EdgeInsets.fromLTRB(16, 16, 16, bottomPad + 110),
            children: [
              _NextVisitHeroCard(
                appt: hero,
                modeTheme: _modeTheme,
                transport: transport,
                onOpenClinic: () => ClinicDetailSheet.show(
                  context,
                  facilityId: hero.facilityId,
                  initialFacility: hero.facility,
                  dateStr: hero.appointmentDate,
                  transport: transport,
                ),
                onCheckInPass: () => _showCheckInPassDialog(hero),
                onReschedule: () => _openRescheduleModal(hero),
                onCancel:
                    hero.status.canCancel ? () => _confirmAndCancel(hero) : null,
                onCall: () => _launchPhone(
                  hero.facility?.phone ?? hero.facility?.whatsappPhone,
                ),
                onNavigate: () => _launchNavigate(hero.facility),
              ),
              if (rest.isNotEmpty) ...[
                Padding(
                  padding: const EdgeInsets.fromLTRB(4, 18, 4, 10),
                  child: Text(
                    'LATER VISITS (${rest.length})',
                    style: GoogleFonts.plusJakartaSans(
                      fontSize: 11.5,
                      fontWeight: FontWeight.w800,
                      letterSpacing: 0.8,
                      color: TeritoryColors.textSecondary,
                    ),
                  ),
                ),
                for (final appt in rest)
                  _UpcomingAppointmentCard(
                    appt: appt,
                    modeTheme: _modeTheme,
                    transport: transport,
                    onOpenClinic: () => ClinicDetailSheet.show(
                      context,
                      facilityId: appt.facilityId,
                      initialFacility: appt.facility,
                      dateStr: appt.appointmentDate,
                      transport: transport,
                    ),
                    onCheckInPass: () => _showCheckInPassDialog(appt),
                    onReschedule: () => _openRescheduleModal(appt),
                    onCancel: appt.status.canCancel
                        ? () => _confirmAndCancel(appt)
                        : null,
                    onCall: () => _launchPhone(
                      appt.facility?.phone ?? appt.facility?.whatsappPhone,
                    ),
                    onNavigate: () => _launchNavigate(appt.facility),
                  ),
              ],
            ],
          ),
        );
      },
    );
  }

  // ─── TAB 2: PAST & RX ─────────────────────────────────────────────────

  Widget _buildPastTab(
    AsyncValue<MedAppointmentsSnapshot> asyncSnap,
    MedTransportMode transport,
    double bottomPad,
  ) {
    return asyncSnap.when(
      loading: () => Center(
        child: CircularProgressIndicator(color: _modeTheme.primary),
      ),
      error: (err, _) => _HubErrorState(
        message: err is ApiException
            ? err.message
            : 'Could not load your past visits and prescriptions.',
        onRetry: () => ref.read(myMedAppointmentsProvider.notifier).refresh(),
        accent: _modeTheme.primary,
      ),
      data: (snap) {
        final past = snap.past;
        if (past.isEmpty) {
          return RefreshIndicator(
            color: _modeTheme.primary,
            onRefresh: () =>
                ref.read(myMedAppointmentsProvider.notifier).refresh(),
            child: ListView(
              physics: const AlwaysScrollableScrollPhysics(),
              padding: EdgeInsets.fromLTRB(24, 48, 24, bottomPad + 110),
              children: [
                _HubEmptyState(
                  icon: Icons.medication_rounded,
                  title: 'No past visits yet',
                  subtitle:
                      'Completed visits, doctor prescriptions, and medicine dosages appear here automatically.',
                  accent: _modeTheme.primary,
                  accentLight: _modeTheme.primaryLight,
                ),
              ],
            ),
          );
        }

        return RefreshIndicator(
          color: _modeTheme.primary,
          onRefresh: () =>
              ref.read(myMedAppointmentsProvider.notifier).refresh(),
          child: ListView.builder(
            physics: const AlwaysScrollableScrollPhysics(),
            padding: EdgeInsets.fromLTRB(16, 16, 16, bottomPad + 110),
            itemCount: past.length,
            itemBuilder: (ctx, i) {
              final appt = past[i];
              return _PastAppointmentCard(
                appt: appt,
                modeTheme: _modeTheme,
                onOpenClinic: () => ClinicDetailSheet.show(
                  context,
                  facilityId: appt.facilityId,
                  initialFacility: appt.facility,
                  transport: transport,
                ),
                onViewPrescription: (appt.prescriptionUrl != null &&
                        appt.prescriptionUrl!.isNotEmpty)
                    ? () => _openImagePreview(
                          appt.prescriptionUrl!,
                          title: 'Prescription · ${appt.doctor?.name ?? ''}',
                        )
                    : null,
                onForwardRx: () => RxForwardSheet.show(
                  context,
                  initialPrescriptionUrl: appt.prescriptionUrl,
                  initialTitle: _buildRxTitle(appt),
                  initialOrderType: MedServiceOrderType.pharmacyRx,
                ),
                onRateVisit: (appt.status == MedAppointmentStatus.completed &&
                        appt.review == null)
                    ? () => _openRateVisitDialog(appt)
                    : null,
                onBookAgain: () => ClinicDetailSheet.show(
                  context,
                  facilityId: appt.facilityId,
                  initialFacility: appt.facility,
                  transport: transport,
                ),
              );
            },
          ),
        );
      },
    );
  }

  // ─── TAB 3: ORDERS & REPORTS ──────────────────────────────────────────

  Widget _buildOrdersTab(
    AsyncValue<List<MedServiceOrderModel>> ordersAsync,
    double bottomPad,
  ) {
    return ordersAsync.when(
      loading: () => Center(
        child: CircularProgressIndicator(color: _modeTheme.primary),
      ),
      error: (err, _) => _HubErrorState(
        message: err is ApiException
            ? err.message
            : 'Could not load your lab, pharmacy, and care orders.',
        onRetry: () => ref.read(myMedOrdersProvider.notifier).refresh(),
        accent: _modeTheme.primary,
      ),
      data: (orders) {
        if (orders.isEmpty) {
          return RefreshIndicator(
            color: _modeTheme.primary,
            onRefresh: () => ref.read(myMedOrdersProvider.notifier).refresh(),
            child: ListView(
              physics: const AlwaysScrollableScrollPhysics(),
              padding: EdgeInsets.fromLTRB(24, 48, 24, bottomPad + 110),
              children: [
                _HubEmptyState(
                  icon: Icons.biotech_rounded,
                  title: 'No active orders or reports',
                  subtitle:
                      'Book lab tests, forward a prescription to pharmacies, or request equipment/home care.',
                  accent: _modeTheme.primary,
                  accentLight: _modeTheme.primaryLight,
                  actionLabel: 'Forward Rx / New Order',
                  onAction: () => RxForwardSheet.show(context),
                ),
              ],
            ),
          );
        }

        return RefreshIndicator(
          color: _modeTheme.primary,
          onRefresh: () => ref.read(myMedOrdersProvider.notifier).refresh(),
          child: ListView.builder(
            physics: const AlwaysScrollableScrollPhysics(),
            padding: EdgeInsets.fromLTRB(16, 16, 16, bottomPad + 110),
            itemCount: orders.length,
            itemBuilder: (ctx, i) {
              final order = orders[i];
              return _ServiceOrderCard(
                order: order,
                modeTheme: _modeTheme,
                isConfirming: _confirmingOrderId == order.id,
                onAcceptQuote: order.status == MedServiceOrderStatus.quoted
                    ? () => _acceptOrderQuote(order)
                    : null,
                onViewReport: (order.resultUrl != null &&
                        order.resultUrl!.trim().isNotEmpty)
                    ? () => _launchExternalUrl(
                          order.resultUrl!,
                          fallbackMsg: 'Could not open report link.',
                        )
                    : null,
                onPreviewAttachment: (url) =>
                    _openImagePreview(url, title: order.title),
              );
            },
          ),
        );
      },
    );
  }
}

// ─── Next Visit / Live Queue Hero Card ───────────────────────────────────

class _NextVisitHeroCard extends StatelessWidget {
  final MedAppointmentModel appt;
  final ModeThemeData modeTheme;
  final MedTransportMode transport;
  final VoidCallback onOpenClinic;
  final VoidCallback onCheckInPass;
  final VoidCallback onReschedule;
  final VoidCallback? onCancel;
  final VoidCallback onCall;
  final VoidCallback onNavigate;

  const _NextVisitHeroCard({
    required this.appt,
    required this.modeTheme,
    required this.transport,
    required this.onOpenClinic,
    required this.onCheckInPass,
    required this.onReschedule,
    required this.onCancel,
    required this.onCall,
    required this.onNavigate,
  });

  @override
  Widget build(BuildContext context) {
    final doc = appt.doctor;
    final facility = appt.facility;
    final delayMin = doc?.delayMinutes ?? doc?.tokenSummary?.delayMinutes ?? 0;
    final servingToken =
        doc?.currentServingToken ?? doc?.tokenSummary?.currentServingToken ?? 0;
    final hasToken =
        appt.tokenNumber != null || appt.bookingMode != MedBookingMode.timeSlot;
    final estWait = _computeEstWait(appt, servingToken);
    final reachMin = appt.estimatedReachMin ?? facility?.etaFor(transport);
    final code = appt.bookingCode.trim().isNotEmpty
        ? appt.bookingCode.trim()
        : (appt.id.length >= 6 ? appt.id.substring(0, 6).toUpperCase() : 'PASS');

    return Container(
      decoration: BoxDecoration(
        color: Colors.white,
        borderRadius: BorderRadius.circular(24),
        border: Border.all(
          color: modeTheme.primary.withValues(alpha: 0.25),
          width: 1.4,
        ),
        boxShadow: [
          BoxShadow(
            color: modeTheme.primary.withValues(alpha: 0.12),
            blurRadius: 20,
            offset: const Offset(0, 8),
          ),
        ],
      ),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          // Gradient Top Header
          Container(
            padding: const EdgeInsets.fromLTRB(18, 16, 18, 16),
            decoration: BoxDecoration(
              gradient: LinearGradient(
                begin: Alignment.topLeft,
                end: Alignment.bottomRight,
                colors: [modeTheme.primaryDark, modeTheme.primary],
              ),
              borderRadius:
                  const BorderRadius.vertical(top: Radius.circular(22)),
            ),
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Row(
                  children: [
                    Container(
                      padding: const EdgeInsets.symmetric(
                        horizontal: 9,
                        vertical: 4,
                      ),
                      decoration: BoxDecoration(
                        color: Colors.white.withValues(alpha: 0.2),
                        borderRadius: BorderRadius.circular(20),
                      ),
                      child: Row(
                        mainAxisSize: MainAxisSize.min,
                        children: [
                          const Icon(
                            Icons.sensors_rounded,
                            size: 13,
                            color: Colors.white,
                          ),
                          const SizedBox(width: 4),
                          Text(
                            hasToken ? 'LIVE QUEUE · NEXT VISIT' : 'NEXT VISIT',
                            style: GoogleFonts.plusJakartaSans(
                              fontSize: 10,
                              fontWeight: FontWeight.w800,
                              letterSpacing: 0.8,
                              color: Colors.white,
                            ),
                          ),
                        ],
                      ),
                    ),
                    const Spacer(),
                    InkWell(
                      onTap: onCheckInPass,
                      borderRadius: BorderRadius.circular(12),
                      child: Container(
                        padding: const EdgeInsets.symmetric(
                          horizontal: 10,
                          vertical: 5,
                        ),
                        decoration: BoxDecoration(
                          color: Colors.white,
                          borderRadius: BorderRadius.circular(12),
                        ),
                        child: Row(
                          mainAxisSize: MainAxisSize.min,
                          children: [
                            Icon(
                              Icons.qr_code_2_rounded,
                              size: 15,
                              color: modeTheme.primaryDark,
                            ),
                            const SizedBox(width: 5),
                            Text(
                              code,
                              style: GoogleFonts.plusJakartaSans(
                                fontSize: 11.5,
                                fontWeight: FontWeight.w900,
                                letterSpacing: 0.6,
                                color: modeTheme.primaryDark,
                              ),
                            ),
                          ],
                        ),
                      ),
                    ),
                  ],
                ),
                const SizedBox(height: 12),
                GestureDetector(
                  onTap: onOpenClinic,
                  child: Text(
                    facility?.name ?? 'Medical Clinic',
                    style: GoogleFonts.plusJakartaSans(
                      fontSize: 18.5,
                      fontWeight: FontWeight.w800,
                      color: Colors.white,
                    ),
                  ),
                ),
                const SizedBox(height: 4),
                Row(
                  children: [
                    Expanded(
                      child: Text(
                        '${doc?.name ?? 'Doctor'}${doc != null ? ' · ${doc.specialty.shortLabel}' : ''}',
                        style: GoogleFonts.plusJakartaSans(
                          fontSize: 13,
                          fontWeight: FontWeight.w600,
                          color: Colors.white.withValues(alpha: 0.92),
                        ),
                      ),
                    ),
                    Container(
                      padding: const EdgeInsets.symmetric(
                        horizontal: 8,
                        vertical: 3,
                      ),
                      decoration: BoxDecoration(
                        color: Colors.white.withValues(alpha: 0.18),
                        borderRadius: BorderRadius.circular(10),
                      ),
                      child: Text(
                        appt.status.label,
                        style: GoogleFonts.plusJakartaSans(
                          fontSize: 10.5,
                          fontWeight: FontWeight.w700,
                          color: Colors.white,
                        ),
                      ),
                    ),
                  ],
                ),
              ],
            ),
          ),

          Padding(
            padding: const EdgeInsets.fromLTRB(18, 14, 18, 16),
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                if (delayMin > 0) ...[
                  Container(
                    width: double.infinity,
                    margin: const EdgeInsets.only(bottom: 12),
                    padding: const EdgeInsets.symmetric(
                      horizontal: 12,
                      vertical: 10,
                    ),
                    decoration: BoxDecoration(
                      color: const Color(0xFFFEF3C7),
                      borderRadius: BorderRadius.circular(14),
                      border: Border.all(
                        color: const Color(0xFFF59E0B).withValues(alpha: 0.55),
                      ),
                    ),
                    child: Row(
                      children: [
                        const Icon(
                          Icons.warning_amber_rounded,
                          size: 18,
                          color: Color(0xFFB45309),
                        ),
                        const SizedBox(width: 8),
                        Expanded(
                          child: Text(
                            'Doctor Delay: running ~$delayMin min late — adjust departure',
                            style: GoogleFonts.plusJakartaSans(
                              fontSize: 12,
                              fontWeight: FontWeight.w700,
                              color: const Color(0xFF92400E),
                            ),
                          ),
                        ),
                      ],
                    ),
                  ),
                ],

                // Patient + Date/Slot or Live OP Token grid
                Row(
                  children: [
                    Icon(
                      Icons.person_outline_rounded,
                      size: 16,
                      color: modeTheme.primary,
                    ),
                    const SizedBox(width: 6),
                    Expanded(
                      child: Text(
                        'Patient: ${appt.patientMember?.name ?? appt.patientName}'
                        '${appt.patientMember != null ? ' (${appt.patientMember!.relation})' : ''}',
                        style: GoogleFonts.plusJakartaSans(
                          fontSize: 13,
                          fontWeight: FontWeight.w700,
                          color: TeritoryColors.textPrimary,
                        ),
                      ),
                    ),
                  ],
                ),
                const SizedBox(height: 12),

                if (hasToken)
                  Container(
                    padding: const EdgeInsets.all(12),
                    decoration: BoxDecoration(
                      color: modeTheme.primaryLight,
                      borderRadius: BorderRadius.circular(16),
                      border: Border.all(
                        color: modeTheme.primary.withValues(alpha: 0.2),
                      ),
                    ),
                    child: Row(
                      children: [
                        Expanded(
                          child: _QueueStatBlock(
                            label: 'YOUR OP TOKEN',
                            value: appt.tokenNumber != null
                                ? '#${appt.tokenNumber}'
                                : appt.slotStartTime,
                            highlightColor: modeTheme.primaryDark,
                          ),
                        ),
                        Container(
                          width: 1,
                          height: 34,
                          color: modeTheme.primary.withValues(alpha: 0.2),
                        ),
                        Expanded(
                          child: _QueueStatBlock(
                            label: 'NOW SERVING',
                            value: servingToken > 0 ? '#$servingToken' : '--',
                            highlightColor: TeritoryColors.textPrimary,
                          ),
                        ),
                        Container(
                          width: 1,
                          height: 34,
                          color: modeTheme.primary.withValues(alpha: 0.2),
                        ),
                        Expanded(
                          child: _QueueStatBlock(
                            label: 'EST. WAIT',
                            value: estWait != null ? '~$estWait min' : '--',
                            highlightColor: TeritoryColors.emeraldGreen,
                          ),
                        ),
                      ],
                    ),
                  )
                else
                  Container(
                    padding: const EdgeInsets.all(12),
                    decoration: BoxDecoration(
                      color: TeritoryColors.surfaceContainer,
                      borderRadius: BorderRadius.circular(14),
                    ),
                    child: Row(
                      children: [
                        Icon(
                          Icons.event_available_rounded,
                          size: 18,
                          color: modeTheme.primary,
                        ),
                        const SizedBox(width: 10),
                        Expanded(
                          child: Text(
                            '${_formatDateDisplay(appt.appointmentDate)} · ${appt.slotStartTime}'
                            '${appt.slotEndTime.isNotEmpty ? ' - ${appt.slotEndTime}' : ''}'
                            ' (${appt.session.label})',
                            style: GoogleFonts.plusJakartaSans(
                              fontSize: 13,
                              fontWeight: FontWeight.w700,
                              color: TeritoryColors.textPrimary,
                            ),
                          ),
                        ),
                      ],
                    ),
                  ),

                if (hasToken && appt.slotStartTime.isNotEmpty) ...[
                  const SizedBox(height: 8),
                  Text(
                    'Scheduled: ${_formatDateDisplay(appt.appointmentDate)} · ${appt.slotStartTime} (${appt.session.label})',
                    style: GoogleFonts.plusJakartaSans(
                      fontSize: 12,
                      fontWeight: FontWeight.w600,
                      color: TeritoryColors.textSecondary,
                    ),
                  ),
                ],

                if (reachMin != null && reachMin > 0) ...[
                  const SizedBox(height: 10),
                  Container(
                    padding: const EdgeInsets.symmetric(
                      horizontal: 11,
                      vertical: 8,
                    ),
                    decoration: BoxDecoration(
                      color: const Color(0xFFECFDF5),
                      borderRadius: BorderRadius.circular(12),
                      border: Border.all(
                        color: TeritoryColors.emeraldGreen
                            .withValues(alpha: 0.3),
                      ),
                    ),
                    child: Row(
                      children: [
                        Icon(
                          transport.icon,
                          size: 16,
                          color: const Color(0xFF047857),
                        ),
                        const SizedBox(width: 8),
                        Expanded(
                          child: Text(
                            'Leave $reachMin min before turn (${transport.label} travel time)',
                            style: GoogleFonts.plusJakartaSans(
                              fontSize: 12,
                              fontWeight: FontWeight.w700,
                              color: const Color(0xFF065F46),
                            ),
                          ),
                        ),
                      ],
                    ),
                  ),
                ],

                const SizedBox(height: 14),

                // Primary Action Row
                Row(
                  children: [
                    Expanded(
                      child: FilledButton.icon(
                        onPressed: onCheckInPass,
                        style: FilledButton.styleFrom(
                          backgroundColor: modeTheme.primary,
                          padding: const EdgeInsets.symmetric(vertical: 11),
                          shape: RoundedRectangleBorder(
                            borderRadius: BorderRadius.circular(12),
                          ),
                        ),
                        icon: const Icon(Icons.qr_code_2_rounded, size: 17),
                        label: Text(
                          'Check-In Pass',
                          style: GoogleFonts.plusJakartaSans(
                            fontSize: 12.5,
                            fontWeight: FontWeight.w700,
                          ),
                        ),
                      ),
                    ),
                    const SizedBox(width: 8),
                    Expanded(
                      child: OutlinedButton.icon(
                        onPressed: onReschedule,
                        style: OutlinedButton.styleFrom(
                          foregroundColor: modeTheme.primaryDark,
                          side: BorderSide(
                            color: modeTheme.primary.withValues(alpha: 0.45),
                          ),
                          padding: const EdgeInsets.symmetric(vertical: 11),
                          shape: RoundedRectangleBorder(
                            borderRadius: BorderRadius.circular(12),
                          ),
                        ),
                        icon: const Icon(Icons.edit_calendar_rounded, size: 16),
                        label: Text(
                          'Reschedule',
                          style: GoogleFonts.plusJakartaSans(
                            fontSize: 12.5,
                            fontWeight: FontWeight.w700,
                          ),
                        ),
                      ),
                    ),
                  ],
                ),
                const SizedBox(height: 8),
                // Secondary utility row: Call, Navigate, Cancel
                Row(
                  children: [
                    _QuickActionChip(
                      icon: Icons.call_rounded,
                      label: 'Call',
                      color: modeTheme.primaryDark,
                      bgColor: modeTheme.primaryLight,
                      onTap: onCall,
                    ),
                    const SizedBox(width: 8),
                    _QuickActionChip(
                      icon: Icons.directions_rounded,
                      label: 'Navigate',
                      color: TeritoryColors.sapphireBlue,
                      bgColor: const Color(0xFFEFF6FF),
                      onTap: onNavigate,
                    ),
                    const Spacer(),
                    if (onCancel != null)
                      _QuickActionChip(
                        icon: Icons.close_rounded,
                        label: 'Cancel',
                        color: TeritoryColors.expiredRed,
                        bgColor: const Color(0xFFFEF2F2),
                        onTap: onCancel!,
                      ),
                  ],
                ),
              ],
            ),
          ),
        ],
      ),
    );
  }
}

class _QueueStatBlock extends StatelessWidget {
  final String label;
  final String value;
  final Color highlightColor;

  const _QueueStatBlock({
    required this.label,
    required this.value,
    required this.highlightColor,
  });

  @override
  Widget build(BuildContext context) {
    return Column(
      children: [
        Text(
          label,
          style: GoogleFonts.plusJakartaSans(
            fontSize: 9.5,
            fontWeight: FontWeight.w800,
            letterSpacing: 0.6,
            color: TeritoryColors.textSecondary,
          ),
        ),
        const SizedBox(height: 3),
        Text(
          value,
          style: GoogleFonts.plusJakartaSans(
            fontSize: 16,
            fontWeight: FontWeight.w900,
            color: highlightColor,
          ),
        ),
      ],
    );
  }
}

// ─── Subsequent Upcoming Appointment Card ────────────────────────────────

class _UpcomingAppointmentCard extends StatelessWidget {
  final MedAppointmentModel appt;
  final ModeThemeData modeTheme;
  final MedTransportMode transport;
  final VoidCallback onOpenClinic;
  final VoidCallback onCheckInPass;
  final VoidCallback onReschedule;
  final VoidCallback? onCancel;
  final VoidCallback onCall;
  final VoidCallback onNavigate;

  const _UpcomingAppointmentCard({
    required this.appt,
    required this.modeTheme,
    required this.transport,
    required this.onOpenClinic,
    required this.onCheckInPass,
    required this.onReschedule,
    required this.onCancel,
    required this.onCall,
    required this.onNavigate,
  });

  @override
  Widget build(BuildContext context) {
    final doc = appt.doctor;
    final delayMin = doc?.delayMinutes ?? 0;
    final reachMin = appt.estimatedReachMin ?? appt.facility?.etaFor(transport);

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
            children: [
              Expanded(
                child: GestureDetector(
                  onTap: onOpenClinic,
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      Text(
                        appt.facility?.name ?? 'Medical Clinic',
                        style: GoogleFonts.plusJakartaSans(
                          fontSize: 15,
                          fontWeight: FontWeight.w800,
                          color: TeritoryColors.textPrimary,
                        ),
                      ),
                      const SizedBox(height: 2),
                      Text(
                        '${doc?.name ?? 'Doctor'} · ${appt.patientMember?.name ?? appt.patientName}',
                        style: GoogleFonts.plusJakartaSans(
                          fontSize: 12.5,
                          fontWeight: FontWeight.w600,
                          color: TeritoryColors.textSecondary,
                        ),
                      ),
                    ],
                  ),
                ),
              ),
              InkWell(
                onTap: onCheckInPass,
                borderRadius: BorderRadius.circular(10),
                child: Container(
                  padding:
                      const EdgeInsets.symmetric(horizontal: 9, vertical: 5),
                  decoration: BoxDecoration(
                    color: modeTheme.primaryLight,
                    borderRadius: BorderRadius.circular(10),
                  ),
                  child: Row(
                    mainAxisSize: MainAxisSize.min,
                    children: [
                      Icon(Icons.qr_code_2_rounded,
                          size: 14, color: modeTheme.primaryDark),
                      const SizedBox(width: 4),
                      Text(
                        appt.bookingCode.isNotEmpty
                            ? appt.bookingCode
                            : 'PASS',
                        style: GoogleFonts.plusJakartaSans(
                          fontSize: 11,
                          fontWeight: FontWeight.w800,
                          color: modeTheme.primaryDark,
                        ),
                      ),
                    ],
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
              _InfoBadge(
                icon: Icons.event_rounded,
                label:
                    '${_formatDateDisplay(appt.appointmentDate)} · ${appt.slotStartTime}',
              ),
              if (appt.tokenNumber != null)
                _InfoBadge(
                  icon: Icons.confirmation_number_rounded,
                  label:
                      'Token #${appt.tokenNumber}${doc != null && doc.currentServingToken > 0 ? ' (Serving #${doc.currentServingToken})' : ''}',
                  bgColor: modeTheme.primaryLight,
                  fgColor: modeTheme.primaryDark,
                ),
              if (reachMin != null && reachMin > 0)
                _InfoBadge(
                  icon: transport.icon,
                  label: 'Leave $reachMin min early',
                  bgColor: const Color(0xFFECFDF5),
                  fgColor: const Color(0xFF065F46),
                ),
              if (delayMin > 0)
                _InfoBadge(
                  icon: Icons.schedule_rounded,
                  label: '+$delayMin min doctor delay',
                  bgColor: const Color(0xFFFEF3C7),
                  fgColor: const Color(0xFF92400E),
                ),
            ],
          ),
          const SizedBox(height: 12),
          Wrap(
            spacing: 8,
            runSpacing: 8,
            children: [
              _QuickActionChip(
                icon: Icons.qr_code_2_rounded,
                label: 'Pass',
                color: modeTheme.primaryDark,
                bgColor: modeTheme.primaryLight,
                onTap: onCheckInPass,
              ),
              _QuickActionChip(
                icon: Icons.edit_calendar_rounded,
                label: 'Reschedule',
                color: TeritoryColors.textPrimary,
                bgColor: TeritoryColors.surfaceContainer,
                onTap: onReschedule,
              ),
              _QuickActionChip(
                icon: Icons.call_rounded,
                label: 'Call',
                color: modeTheme.primaryDark,
                bgColor: modeTheme.primaryLight,
                onTap: onCall,
              ),
              _QuickActionChip(
                icon: Icons.directions_rounded,
                label: 'Navigate',
                color: TeritoryColors.sapphireBlue,
                bgColor: const Color(0xFFEFF6FF),
                onTap: onNavigate,
              ),
              if (onCancel != null)
                _QuickActionChip(
                  icon: Icons.close_rounded,
                  label: 'Cancel',
                  color: TeritoryColors.expiredRed,
                  bgColor: const Color(0xFFFEF2F2),
                  onTap: onCancel!,
                ),
            ],
          ),
        ],
      ),
    );
  }
}

// ─── Past & Rx Card ──────────────────────────────────────────────────────

class _PastAppointmentCard extends StatelessWidget {
  final MedAppointmentModel appt;
  final ModeThemeData modeTheme;
  final VoidCallback onOpenClinic;
  final VoidCallback? onViewPrescription;
  final VoidCallback onForwardRx;
  final VoidCallback? onRateVisit;
  final VoidCallback onBookAgain;

  const _PastAppointmentCard({
    required this.appt,
    required this.modeTheme,
    required this.onOpenClinic,
    required this.onViewPrescription,
    required this.onForwardRx,
    required this.onRateVisit,
    required this.onBookAgain,
  });

  (Color bg, Color fg) _statusColors(MedAppointmentStatus status) =>
      switch (status) {
        MedAppointmentStatus.completed => (
            const Color(0xFFECFDF5),
            const Color(0xFF047857)
          ),
        MedAppointmentStatus.cancelled => (
            const Color(0xFFFEF2F2),
            const Color(0xFFB91C1C)
          ),
        MedAppointmentStatus.noShow => (
            const Color(0xFFFEF3C7),
            const Color(0xFFB45309)
          ),
        _ => (TeritoryColors.surfaceContainer, TeritoryColors.textSecondary),
      };

  @override
  Widget build(BuildContext context) {
    final (statusBg, statusFg) = _statusColors(appt.status);
    final hasRxAttachment =
        appt.prescriptionUrl != null && appt.prescriptionUrl!.isNotEmpty;

    return Container(
      margin: const EdgeInsets.only(bottom: 14),
      padding: const EdgeInsets.all(16),
      decoration: BoxDecoration(
        color: Colors.white,
        borderRadius: BorderRadius.circular(20),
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
                child: GestureDetector(
                  onTap: onOpenClinic,
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      Text(
                        appt.facility?.name ?? 'Medical Center',
                        style: GoogleFonts.plusJakartaSans(
                          fontSize: 15.5,
                          fontWeight: FontWeight.w800,
                          color: TeritoryColors.textPrimary,
                        ),
                      ),
                      const SizedBox(height: 2),
                      Text(
                        '${appt.doctor?.name ?? 'Doctor'}'
                        '${appt.doctor != null ? ' · ${appt.doctor!.specialty.shortLabel}' : ''}',
                        style: GoogleFonts.plusJakartaSans(
                          fontSize: 12.5,
                          fontWeight: FontWeight.w600,
                          color: TeritoryColors.textSecondary,
                        ),
                      ),
                    ],
                  ),
                ),
              ),
              Container(
                padding:
                    const EdgeInsets.symmetric(horizontal: 9, vertical: 4),
                decoration: BoxDecoration(
                  color: statusBg,
                  borderRadius: BorderRadius.circular(10),
                ),
                child: Text(
                  appt.status.apiValue,
                  style: GoogleFonts.plusJakartaSans(
                    fontSize: 10.5,
                    fontWeight: FontWeight.w800,
                    color: statusFg,
                  ),
                ),
              ),
            ],
          ),
          const SizedBox(height: 8),
          Wrap(
            spacing: 8,
            runSpacing: 6,
            children: [
              _InfoBadge(
                icon: Icons.calendar_month_rounded,
                label:
                    '${_formatDateDisplay(appt.appointmentDate)} · ${appt.slotStartTime}',
              ),
              _InfoBadge(
                icon: Icons.person_outline_rounded,
                label: appt.patientMember?.name ?? appt.patientName,
              ),
              if (hasRxAttachment)
                InkWell(
                  onTap: onViewPrescription,
                  borderRadius: BorderRadius.circular(10),
                  child: _InfoBadge(
                    icon: Icons.receipt_long_rounded,
                    label: 'Rx Attached · View',
                    bgColor: modeTheme.primaryLight,
                    fgColor: modeTheme.primaryDark,
                  ),
                ),
              if (appt.followUpDate != null)
                _InfoBadge(
                  icon: Icons.event_repeat_rounded,
                  label:
                      'Follow-up: ${DateFormat('dd MMM yyyy').format(appt.followUpDate!)}',
                  bgColor: const Color(0xFFEFF6FF),
                  fgColor: TeritoryColors.sapphireBlue,
                ),
            ],
          ),

          if (appt.diagnosisSummary.trim().isNotEmpty) ...[
            const SizedBox(height: 12),
            Container(
              width: double.infinity,
              padding: const EdgeInsets.all(11),
              decoration: BoxDecoration(
                color: TeritoryColors.surfaceContainer,
                borderRadius: BorderRadius.circular(12),
              ),
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Text(
                    'DIAGNOSIS & NOTES',
                    style: GoogleFonts.plusJakartaSans(
                      fontSize: 10,
                      fontWeight: FontWeight.w800,
                      letterSpacing: 0.6,
                      color: TeritoryColors.textSecondary,
                    ),
                  ),
                  const SizedBox(height: 3),
                  Text(
                    appt.diagnosisSummary.trim(),
                    style: GoogleFonts.plusJakartaSans(
                      fontSize: 13,
                      fontWeight: FontWeight.w600,
                      color: TeritoryColors.textPrimary,
                    ),
                  ),
                ],
              ),
            ),
          ],

          if (appt.medicines.isNotEmpty) ...[
            const SizedBox(height: 12),
            Text(
              'PRESCRIBED MEDICINES (${appt.medicines.length})',
              style: GoogleFonts.plusJakartaSans(
                fontSize: 10.5,
                fontWeight: FontWeight.w800,
                letterSpacing: 0.6,
                color: TeritoryColors.textSecondary,
              ),
            ),
            const SizedBox(height: 6),
            for (final med in appt.medicines)
              Container(
                margin: const EdgeInsets.only(bottom: 6),
                padding:
                    const EdgeInsets.symmetric(horizontal: 11, vertical: 8),
                decoration: BoxDecoration(
                  color: modeTheme.primaryLight.withValues(alpha: 0.6),
                  borderRadius: BorderRadius.circular(11),
                  border: Border.all(
                    color: modeTheme.primary.withValues(alpha: 0.16),
                  ),
                ),
                child: Row(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Icon(
                      Icons.medication_rounded,
                      size: 16,
                      color: modeTheme.primaryDark,
                    ),
                    const SizedBox(width: 8),
                    Expanded(
                      child: Column(
                        crossAxisAlignment: CrossAxisAlignment.start,
                        children: [
                          Text(
                            '${med.name}${med.dosage.isNotEmpty ? ' · ${med.dosage}' : ''}',
                            style: GoogleFonts.plusJakartaSans(
                              fontSize: 13,
                              fontWeight: FontWeight.w800,
                              color: TeritoryColors.textPrimary,
                            ),
                          ),
                          if (med.frequency.isNotEmpty ||
                              med.duration.isNotEmpty ||
                              med.instructions.isNotEmpty)
                            Text(
                              [
                                if (med.frequency.isNotEmpty) med.frequency,
                                if (med.duration.isNotEmpty) med.duration,
                                if (med.instructions.isNotEmpty)
                                  med.instructions,
                              ].join(' · '),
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
              ),
          ],

          if (appt.cancelReason != null &&
              appt.cancelReason!.trim().isNotEmpty) ...[
            const SizedBox(height: 8),
            Text(
              'Reason: ${appt.cancelReason!.trim()}',
              style: GoogleFonts.plusJakartaSans(
                fontSize: 12,
                color: TeritoryColors.expiredRed,
                fontWeight: FontWeight.w600,
              ),
            ),
          ],

          if (appt.review != null) ...[
            const SizedBox(height: 10),
            Container(
              padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 6),
              decoration: BoxDecoration(
                color: TeritoryColors.majorGoldLight,
                borderRadius: BorderRadius.circular(10),
              ),
              child: Row(
                mainAxisSize: MainAxisSize.min,
                children: [
                  const Icon(Icons.star_rounded,
                      size: 15, color: TeritoryColors.majorGold),
                  const SizedBox(width: 4),
                  Text(
                    'Rated ${appt.review!.overallRating}/5'
                    '${appt.review!.comment.isNotEmpty ? ' · "${appt.review!.comment}"' : ''}',
                    style: GoogleFonts.plusJakartaSans(
                      fontSize: 11.5,
                      fontWeight: FontWeight.w700,
                      color: TeritoryColors.majorGoldDark,
                    ),
                  ),
                ],
              ),
            ),
          ],

          const SizedBox(height: 14),
          Wrap(
            spacing: 8,
            runSpacing: 8,
            children: [
              if (appt.hasPrescription ||
                  appt.status == MedAppointmentStatus.completed)
                FilledButton.icon(
                  onPressed: onForwardRx,
                  style: FilledButton.styleFrom(
                    backgroundColor: modeTheme.primary,
                    padding: const EdgeInsets.symmetric(
                      horizontal: 12,
                      vertical: 9,
                    ),
                    shape: RoundedRectangleBorder(
                      borderRadius: BorderRadius.circular(12),
                    ),
                  ),
                  icon: const Icon(Icons.local_pharmacy_rounded, size: 16),
                  label: Text(
                    'Forward Rx to Pharmacy',
                    style: GoogleFonts.plusJakartaSans(
                      fontSize: 12,
                      fontWeight: FontWeight.w700,
                    ),
                  ),
                ),
              if (onRateVisit != null)
                OutlinedButton.icon(
                  onPressed: onRateVisit,
                  style: OutlinedButton.styleFrom(
                    foregroundColor: TeritoryColors.majorGoldDark,
                    side: const BorderSide(color: TeritoryColors.majorGold),
                    padding: const EdgeInsets.symmetric(
                      horizontal: 12,
                      vertical: 9,
                    ),
                    shape: RoundedRectangleBorder(
                      borderRadius: BorderRadius.circular(12),
                    ),
                  ),
                  icon: const Icon(Icons.star_rounded, size: 16),
                  label: Text(
                    'Rate Visit',
                    style: GoogleFonts.plusJakartaSans(
                      fontSize: 12,
                      fontWeight: FontWeight.w700,
                    ),
                  ),
                ),
              OutlinedButton.icon(
                onPressed: onBookAgain,
                style: OutlinedButton.styleFrom(
                  foregroundColor: modeTheme.primaryDark,
                  side: BorderSide(
                    color: modeTheme.primary.withValues(alpha: 0.45),
                  ),
                  padding: const EdgeInsets.symmetric(
                    horizontal: 12,
                    vertical: 9,
                  ),
                  shape: RoundedRectangleBorder(
                    borderRadius: BorderRadius.circular(12),
                  ),
                ),
                icon: const Icon(Icons.replay_rounded, size: 16),
                label: Text(
                  'Book Again',
                  style: GoogleFonts.plusJakartaSans(
                    fontSize: 12,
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
}

// ─── Service Order & Reports Card ────────────────────────────────────────

class _ServiceOrderCard extends StatelessWidget {
  final MedServiceOrderModel order;
  final ModeThemeData modeTheme;
  final bool isConfirming;
  final VoidCallback? onAcceptQuote;
  final VoidCallback? onViewReport;
  final ValueChanged<String> onPreviewAttachment;

  const _ServiceOrderCard({
    required this.order,
    required this.modeTheme,
    required this.isConfirming,
    required this.onAcceptQuote,
    required this.onViewReport,
    required this.onPreviewAttachment,
  });

  (Color bg, Color fg) _orderStatusColors(MedServiceOrderStatus s) =>
      switch (s) {
        MedServiceOrderStatus.requested => (
            const Color(0xFFEFF6FF),
            const Color(0xFF1D4ED8)
          ),
        MedServiceOrderStatus.quoted => (
            const Color(0xFFFEF3C7),
            const Color(0xFFB45309)
          ),
        MedServiceOrderStatus.confirmed || MedServiceOrderStatus.inProgress => (
            modeTheme.primaryLight,
            modeTheme.primaryDark
          ),
        MedServiceOrderStatus.readyOrCompleted => (
            const Color(0xFFECFDF5),
            const Color(0xFF047857)
          ),
        MedServiceOrderStatus.cancelled => (
            const Color(0xFFFEF2F2),
            const Color(0xFFB91C1C)
          ),
      };

  @override
  Widget build(BuildContext context) {
    final (bg, fg) = _orderStatusColors(order.status);

    return Container(
      margin: const EdgeInsets.only(bottom: 14),
      padding: const EdgeInsets.all(16),
      decoration: BoxDecoration(
        color: Colors.white,
        borderRadius: BorderRadius.circular(20),
        border: Border.all(
          color: order.status == MedServiceOrderStatus.quoted
              ? TeritoryColors.majorGold.withValues(alpha: 0.65)
              : TeritoryColors.border,
          width: order.status == MedServiceOrderStatus.quoted ? 1.4 : 1,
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
                  order.orderType.icon,
                  size: 21,
                  color: modeTheme.primaryDark,
                ),
              ),
              const SizedBox(width: 12),
              Expanded(
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Text(
                      order.title,
                      style: GoogleFonts.plusJakartaSans(
                        fontSize: 15,
                        fontWeight: FontWeight.w800,
                        color: TeritoryColors.textPrimary,
                      ),
                    ),
                    const SizedBox(height: 2),
                    Text(
                      '${order.orderType.label} · ${order.facility?.name ?? 'Partner Facility'}',
                      style: GoogleFonts.plusJakartaSans(
                        fontSize: 12.5,
                        fontWeight: FontWeight.w600,
                        color: TeritoryColors.textSecondary,
                      ),
                    ),
                  ],
                ),
              ),
              Container(
                padding:
                    const EdgeInsets.symmetric(horizontal: 9, vertical: 4),
                decoration: BoxDecoration(
                  color: bg,
                  borderRadius: BorderRadius.circular(10),
                ),
                child: Text(
                  order.status.label,
                  style: GoogleFonts.plusJakartaSans(
                    fontSize: 10.5,
                    fontWeight: FontWeight.w800,
                    color: fg,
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
              if (order.quotedAmount != null)
                _InfoBadge(
                  icon: Icons.currency_rupee_rounded,
                  label: 'Quoted: ${formatMedFee(order.quotedAmount)}',
                  bgColor: const Color(0xFFECFDF5),
                  fgColor: const Color(0xFF047857),
                ),
              if (order.estimatedReadyMin != null)
                _InfoBadge(
                  icon: Icons.timer_rounded,
                  label: 'Ready in ~${order.estimatedReadyMin} min',
                  bgColor: modeTheme.primaryLight,
                  fgColor: modeTheme.primaryDark,
                ),
              if (order.isHomeService)
                const _InfoBadge(
                  icon: Icons.home_rounded,
                  label: 'Home Pickup / Visit',
                  bgColor: Color(0xFFEFF6FF),
                  fgColor: TeritoryColors.sapphireBlue,
                ),
              if (order.scheduledDate != null &&
                  order.scheduledDate!.isNotEmpty)
                _InfoBadge(
                  icon: Icons.schedule_rounded,
                  label:
                      '${_formatDateDisplay(order.scheduledDate!)}'
                      '${order.scheduledWindow != null && order.scheduledWindow!.isNotEmpty ? ' · ${order.scheduledWindow}' : ''}',
                ),
            ],
          ),

          if (order.notes.trim().isNotEmpty) ...[
            const SizedBox(height: 8),
            Text(
              order.notes.trim(),
              style: GoogleFonts.plusJakartaSans(
                fontSize: 12.5,
                color: TeritoryColors.textSecondary,
              ),
            ),
          ],

          if (order.attachments.isNotEmpty) ...[
            const SizedBox(height: 10),
            Text(
              'ATTACHMENTS (${order.attachments.length})',
              style: GoogleFonts.plusJakartaSans(
                fontSize: 10,
                fontWeight: FontWeight.w800,
                letterSpacing: 0.6,
                color: TeritoryColors.textSecondary,
              ),
            ),
            const SizedBox(height: 6),
            SizedBox(
              height: 68,
              child: ListView.separated(
                scrollDirection: Axis.horizontal,
                itemCount: order.attachments.length,
                separatorBuilder: (_, _) => const SizedBox(width: 8),
                itemBuilder: (ctx, i) {
                  final url = order.attachments[i];
                  return GestureDetector(
                    onTap: () => onPreviewAttachment(url),
                    child: ClipRRect(
                      borderRadius: BorderRadius.circular(12),
                      child: Container(
                        width: 68,
                        height: 68,
                        decoration: BoxDecoration(
                          color: TeritoryColors.surfaceContainer,
                          border: Border.all(color: TeritoryColors.border),
                          borderRadius: BorderRadius.circular(12),
                        ),
                        child: CachedNetworkImage(
                          imageUrl: url,
                          fit: BoxFit.cover,
                          placeholder: (_, _) => Center(
                            child: SizedBox(
                              width: 18,
                              height: 18,
                              child: CircularProgressIndicator(
                                strokeWidth: 2,
                                color: modeTheme.primary,
                              ),
                            ),
                          ),
                          errorWidget: (_, _, _) => Icon(
                            Icons.description_rounded,
                            color: modeTheme.primary,
                          ),
                        ),
                      ),
                    ),
                  );
                },
              ),
            ),
          ],

          if (onAcceptQuote != null || onViewReport != null) ...[
            const SizedBox(height: 14),
            Row(
              children: [
                if (onAcceptQuote != null)
                  Expanded(
                    child: FilledButton.icon(
                      onPressed: isConfirming ? null : onAcceptQuote,
                      style: FilledButton.styleFrom(
                        backgroundColor: TeritoryColors.emeraldGreen,
                        padding: const EdgeInsets.symmetric(vertical: 11),
                        shape: RoundedRectangleBorder(
                          borderRadius: BorderRadius.circular(12),
                        ),
                      ),
                      icon: isConfirming
                          ? const SizedBox(
                              width: 16,
                              height: 16,
                              child: CircularProgressIndicator(
                                strokeWidth: 2,
                                color: Colors.white,
                              ),
                            )
                          : const Icon(Icons.check_circle_rounded, size: 17),
                      label: Text(
                        isConfirming ? 'Confirming...' : 'Accept Quote',
                        style: GoogleFonts.plusJakartaSans(
                          fontSize: 12.5,
                          fontWeight: FontWeight.w800,
                        ),
                      ),
                    ),
                  ),
                if (onAcceptQuote != null && onViewReport != null)
                  const SizedBox(width: 8),
                if (onViewReport != null)
                  Expanded(
                    child: FilledButton.icon(
                      onPressed: onViewReport,
                      style: FilledButton.styleFrom(
                        backgroundColor: modeTheme.primary,
                        padding: const EdgeInsets.symmetric(vertical: 11),
                        shape: RoundedRectangleBorder(
                          borderRadius: BorderRadius.circular(12),
                        ),
                      ),
                      icon: const Icon(Icons.picture_as_pdf_rounded, size: 17),
                      label: Text(
                        'View Report',
                        style: GoogleFonts.plusJakartaSans(
                          fontSize: 12.5,
                          fontWeight: FontWeight.w800,
                        ),
                      ),
                    ),
                  ),
              ],
            ),
          ],
        ],
      ),
    );
  }
}

// ─── Reschedule Modal Sheet (Today / Tomorrow Slots) ─────────────────────

class _RescheduleAppointmentSheet extends ConsumerStatefulWidget {
  final MedAppointmentModel appointment;
  final MedTransportMode transport;

  const _RescheduleAppointmentSheet({
    required this.appointment,
    required this.transport,
  });

  @override
  ConsumerState<_RescheduleAppointmentSheet> createState() =>
      _RescheduleAppointmentSheetState();
}

class _RescheduleAppointmentSheetState
    extends ConsumerState<_RescheduleAppointmentSheet> {
  final _modeTheme = TeritoryModeTheme.med;
  late final String _todayStr;
  late final String _tomorrowStr;
  late String _selectedDateStr;
  MedSlotEntry? _selectedSlot;
  bool _submitting = false;

  @override
  void initState() {
    super.initState();
    final now = DateTime.now();
    _todayStr = DateFormat('yyyy-MM-dd').format(now);
    _tomorrowStr =
        DateFormat('yyyy-MM-dd').format(now.add(const Duration(days: 1)));
    _selectedDateStr = widget.appointment.appointmentDate == _tomorrowStr
        ? _tomorrowStr
        : _todayStr;
  }

  Future<void> _submit(DoctorSlotsMatrix matrix) async {
    final slot = _selectedSlot;
    if (slot == null || _submitting) return;
    setState(() => _submitting = true);
    try {
      await ref.read(myMedAppointmentsProvider.notifier).rescheduleAppointment(
            widget.appointment.id,
            appointmentDate: _selectedDateStr,
            session: slot.session,
            slotStartTime: slot.startTime,
            slotEndTime: slot.endTime,
            estimatedReachMin:
                matrix.travelEtaMin ?? widget.appointment.estimatedReachMin,
          );
      if (!mounted) return;
      Navigator.of(context).pop(true);
    } catch (e) {
      if (!mounted) return;
      setState(() => _submitting = false);
      ScaffoldMessenger.of(context).showSnackBar(
        SnackBar(
          content: Text(
            e is ApiException ? e.message : 'Failed to reschedule: $e',
          ),
          backgroundColor: TeritoryColors.expiredRed,
        ),
      );
    }
  }

  @override
  Widget build(BuildContext context) {
    final query = (
      doctorId: widget.appointment.doctorId,
      dateStr: _selectedDateStr,
      transport: widget.transport,
    );
    final slotsAsync = ref.watch(doctorSlotsProvider(query));
    final bottomInset = MediaQuery.of(context).padding.bottom;

    return Container(
      constraints: BoxConstraints(
        maxHeight: MediaQuery.of(context).size.height * 0.82,
      ),
      decoration: const BoxDecoration(
        color: Colors.white,
        borderRadius: BorderRadius.vertical(top: Radius.circular(26)),
      ),
      child: Column(
        mainAxisSize: MainAxisSize.min,
        children: [
          const SizedBox(height: 10),
          Container(
            width: 42,
            height: 4,
            decoration: BoxDecoration(
              color: TeritoryColors.border,
              borderRadius: BorderRadius.circular(2),
            ),
          ),
          Padding(
            padding: const EdgeInsets.fromLTRB(20, 14, 20, 10),
            child: Row(
              children: [
                Expanded(
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      Text(
                        'Reschedule Visit',
                        style: GoogleFonts.plusJakartaSans(
                          fontSize: 18,
                          fontWeight: FontWeight.w800,
                          color: TeritoryColors.textPrimary,
                        ),
                      ),
                      const SizedBox(height: 2),
                      Text(
                        '${widget.appointment.doctor?.name ?? 'Doctor'} · ${widget.appointment.facility?.name ?? 'Clinic'}',
                        style: GoogleFonts.plusJakartaSans(
                          fontSize: 12.5,
                          fontWeight: FontWeight.w600,
                          color: TeritoryColors.textSecondary,
                        ),
                      ),
                    ],
                  ),
                ),
                IconButton(
                  onPressed: () => Navigator.of(context).pop(false),
                  icon: const Icon(Icons.close_rounded),
                ),
              ],
            ),
          ),
          // Today / Tomorrow Day Switcher
          Padding(
            padding: const EdgeInsets.symmetric(horizontal: 20),
            child: Row(
              children: [
                Expanded(
                  child: _DayToggleButton(
                    label:
                        'Today (${DateFormat('dd MMM').format(DateTime.now())})',
                    selected: _selectedDateStr == _todayStr,
                    modeTheme: _modeTheme,
                    onTap: () => setState(() {
                      _selectedDateStr = _todayStr;
                      _selectedSlot = null;
                    }),
                  ),
                ),
                const SizedBox(width: 10),
                Expanded(
                  child: _DayToggleButton(
                    label:
                        'Tomorrow (${DateFormat('dd MMM').format(DateTime.now().add(const Duration(days: 1)))})',
                    selected: _selectedDateStr == _tomorrowStr,
                    modeTheme: _modeTheme,
                    onTap: () => setState(() {
                      _selectedDateStr = _tomorrowStr;
                      _selectedSlot = null;
                    }),
                  ),
                ),
              ],
            ),
          ),
          const Divider(height: 20),
          Flexible(
            child: slotsAsync.when(
              loading: () => Padding(
                padding: const EdgeInsets.all(36),
                child: CircularProgressIndicator(color: _modeTheme.primary),
              ),
              error: (err, _) => Padding(
                padding: const EdgeInsets.all(24),
                child: Column(
                  mainAxisSize: MainAxisSize.min,
                  children: [
                    Text(
                      err is ApiException
                          ? err.message
                          : 'Could not load slots.',
                      textAlign: TextAlign.center,
                      style: GoogleFonts.plusJakartaSans(
                        color: TeritoryColors.textSecondary,
                        fontWeight: FontWeight.w600,
                      ),
                    ),
                    const SizedBox(height: 12),
                    ElevatedButton(
                      onPressed: () => ref.invalidate(doctorSlotsProvider(query)),
                      style: ElevatedButton.styleFrom(
                        backgroundColor: _modeTheme.primary,
                        foregroundColor: Colors.white,
                      ),
                      child: const Text('Retry'),
                    ),
                  ],
                ),
              ),
              data: (matrix) {
                if (matrix.isClosed || matrix.slots.isEmpty) {
                  return Padding(
                    padding: const EdgeInsets.fromLTRB(24, 24, 24, 36),
                    child: Column(
                      mainAxisSize: MainAxisSize.min,
                      children: [
                        Icon(
                          Icons.event_busy_rounded,
                          size: 38,
                          color: _modeTheme.primary,
                        ),
                        const SizedBox(height: 10),
                        Text(
                          matrix.closedReason?.isNotEmpty == true
                              ? matrix.closedReason!
                              : 'No slots open for this day. Try the other day.',
                          textAlign: TextAlign.center,
                          style: GoogleFonts.plusJakartaSans(
                            fontSize: 13.5,
                            fontWeight: FontWeight.w600,
                            color: TeritoryColors.textSecondary,
                          ),
                        ),
                      ],
                    ),
                  );
                }

                final grouped = matrix.sessions;
                return Column(
                  mainAxisSize: MainAxisSize.min,
                  children: [
                    Flexible(
                      child: ListView(
                        shrinkWrap: true,
                        padding: const EdgeInsets.fromLTRB(20, 4, 20, 14),
                        children: [
                          if (matrix.travelEtaMin != null)
                            Padding(
                              padding: const EdgeInsets.only(bottom: 10),
                              child: Text(
                                'Estimated commute: ~${matrix.travelEtaMin} min (${widget.transport.label})',
                                style: GoogleFonts.plusJakartaSans(
                                  fontSize: 12,
                                  fontWeight: FontWeight.w700,
                                  color: _modeTheme.primaryDark,
                                ),
                              ),
                            ),
                          for (final entry in grouped.entries) ...[
                            Padding(
                              padding: const EdgeInsets.only(top: 6, bottom: 8),
                              child: Text(
                                entry.key.label.toUpperCase(),
                                style: GoogleFonts.plusJakartaSans(
                                  fontSize: 11,
                                  fontWeight: FontWeight.w800,
                                  letterSpacing: 0.7,
                                  color: TeritoryColors.textSecondary,
                                ),
                              ),
                            ),
                            Wrap(
                              spacing: 8,
                              runSpacing: 8,
                              children: [
                                for (final slot in entry.value)
                                  _SlotChoiceChip(
                                    slot: slot,
                                    selected: _selectedSlot?.slotKey ==
                                            slot.slotKey &&
                                        _selectedSlot?.startTime ==
                                            slot.startTime,
                                    modeTheme: _modeTheme,
                                    onTap: slot.isAvailable && !slot.isPast
                                        ? () =>
                                            setState(() => _selectedSlot = slot)
                                        : null,
                                  ),
                              ],
                            ),
                            const SizedBox(height: 10),
                          ],
                        ],
                      ),
                    ),
                    Container(
                      padding: EdgeInsets.fromLTRB(
                        20,
                        10,
                        20,
                        math.max(16, bottomInset + 12),
                      ),
                      decoration: const BoxDecoration(
                        color: Colors.white,
                        border: Border(
                          top: BorderSide(color: TeritoryColors.border),
                        ),
                      ),
                      child: SizedBox(
                        width: double.infinity,
                        child: FilledButton(
                          onPressed: _selectedSlot == null || _submitting
                              ? null
                              : () => _submit(matrix),
                          style: FilledButton.styleFrom(
                            backgroundColor: _modeTheme.primary,
                            padding: const EdgeInsets.symmetric(vertical: 14),
                            shape: RoundedRectangleBorder(
                              borderRadius: BorderRadius.circular(14),
                            ),
                          ),
                          child: _submitting
                              ? const SizedBox(
                                  width: 20,
                                  height: 20,
                                  child: CircularProgressIndicator(
                                    strokeWidth: 2,
                                    color: Colors.white,
                                  ),
                                )
                              : Text(
                                  _selectedSlot == null
                                      ? 'Select a Slot'
                                      : 'Confirm ${_selectedSlot!.label}',
                                  style: GoogleFonts.plusJakartaSans(
                                    fontSize: 14,
                                    fontWeight: FontWeight.w800,
                                  ),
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
      ),
    );
  }
}

class _DayToggleButton extends StatelessWidget {
  final String label;
  final bool selected;
  final ModeThemeData modeTheme;
  final VoidCallback onTap;

  const _DayToggleButton({
    required this.label,
    required this.selected,
    required this.modeTheme,
    required this.onTap,
  });

  @override
  Widget build(BuildContext context) {
    return InkWell(
      onTap: onTap,
      borderRadius: BorderRadius.circular(12),
      child: Container(
        padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 10),
        decoration: BoxDecoration(
          color: selected ? modeTheme.primary : TeritoryColors.surfaceContainer,
          borderRadius: BorderRadius.circular(12),
          border: Border.all(
            color: selected ? modeTheme.primary : TeritoryColors.border,
          ),
        ),
        alignment: Alignment.center,
        child: Text(
          label,
          maxLines: 1,
          overflow: TextOverflow.ellipsis,
          style: GoogleFonts.plusJakartaSans(
            fontSize: 12.5,
            fontWeight: FontWeight.w700,
            color: selected ? Colors.white : TeritoryColors.textPrimary,
          ),
        ),
      ),
    );
  }
}

class _SlotChoiceChip extends StatelessWidget {
  final MedSlotEntry slot;
  final bool selected;
  final ModeThemeData modeTheme;
  final VoidCallback? onTap;

  const _SlotChoiceChip({
    required this.slot,
    required this.selected,
    required this.modeTheme,
    required this.onTap,
  });

  @override
  Widget build(BuildContext context) {
    final enabled = onTap != null;
    final bg = selected
        ? modeTheme.primary
        : (!enabled
            ? TeritoryColors.surfaceContainer
            : (!slot.isReachable
                ? const Color(0xFFFEF3C7)
                : modeTheme.primaryLight));
    final fg = selected
        ? Colors.white
        : (!enabled
            ? TeritoryColors.textMuted
            : (!slot.isReachable
                ? const Color(0xFFB45309)
                : modeTheme.primaryDark));

    return InkWell(
      onTap: onTap,
      borderRadius: BorderRadius.circular(12),
      child: Container(
        padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 8),
        decoration: BoxDecoration(
          color: bg,
          borderRadius: BorderRadius.circular(12),
          border: Border.all(
            color: selected
                ? modeTheme.primary
                : (enabled
                    ? modeTheme.primary.withValues(alpha: 0.25)
                    : TeritoryColors.border),
          ),
        ),
        child: Text(
          slot.tokenNumber != null
              ? '${slot.label} · #${slot.tokenNumber}'
              : slot.label,
          style: GoogleFonts.plusJakartaSans(
            fontSize: 12,
            fontWeight: FontWeight.w700,
            color: fg,
            decoration: !enabled ? TextDecoration.lineThrough : null,
          ),
        ),
      ),
    );
  }
}

// ─── Shared Helpers & Widgets ────────────────────────────────────────────

class _StarRatingRow extends StatelessWidget {
  final String label;
  final int value;
  final ValueChanged<int> onChanged;

  const _StarRatingRow({
    required this.label,
    required this.value,
    required this.onChanged,
  });

  @override
  Widget build(BuildContext context) {
    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        Text(
          label,
          style: GoogleFonts.plusJakartaSans(
            fontSize: 12.5,
            fontWeight: FontWeight.w700,
            color: TeritoryColors.textPrimary,
          ),
        ),
        const SizedBox(height: 2),
        Row(
          children: List.generate(5, (i) {
            final star = i + 1;
            return InkWell(
              onTap: () => onChanged(star),
              borderRadius: BorderRadius.circular(16),
              child: Padding(
                padding: const EdgeInsets.only(right: 4, top: 2, bottom: 2),
                child: Icon(
                  star <= value
                      ? Icons.star_rounded
                      : Icons.star_outline_rounded,
                  size: 28,
                  color: TeritoryColors.majorGold,
                ),
              ),
            );
          }),
        ),
      ],
    );
  }
}

class _QuickActionChip extends StatelessWidget {
  final IconData icon;
  final String label;
  final Color color;
  final Color bgColor;
  final VoidCallback onTap;

  const _QuickActionChip({
    required this.icon,
    required this.label,
    required this.color,
    required this.bgColor,
    required this.onTap,
  });

  @override
  Widget build(BuildContext context) {
    return InkWell(
      onTap: onTap,
      borderRadius: BorderRadius.circular(11),
      child: Container(
        padding: const EdgeInsets.symmetric(horizontal: 11, vertical: 7),
        decoration: BoxDecoration(
          color: bgColor,
          borderRadius: BorderRadius.circular(11),
        ),
        child: Row(
          mainAxisSize: MainAxisSize.min,
          children: [
            Icon(icon, size: 15, color: color),
            const SizedBox(width: 5),
            Text(
              label,
              style: GoogleFonts.plusJakartaSans(
                fontSize: 12,
                fontWeight: FontWeight.w700,
                color: color,
              ),
            ),
          ],
        ),
      ),
    );
  }
}

class _InfoBadge extends StatelessWidget {
  final IconData icon;
  final String label;
  final Color bgColor;
  final Color fgColor;

  const _InfoBadge({
    required this.icon,
    required this.label,
    this.bgColor = TeritoryColors.surfaceContainer,
    this.fgColor = TeritoryColors.textSecondary,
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

class _HubErrorState extends StatelessWidget {
  final String message;
  final VoidCallback onRetry;
  final Color accent;

  const _HubErrorState({
    required this.message,
    required this.onRetry,
    required this.accent,
  });

  @override
  Widget build(BuildContext context) {
    return Center(
      child: Padding(
        padding: const EdgeInsets.all(24),
        child: Column(
          mainAxisSize: MainAxisSize.min,
          children: [
            Icon(Icons.error_outline_rounded, size: 42, color: accent),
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
            const SizedBox(height: 14),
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

class _HubEmptyState extends StatelessWidget {
  final IconData icon;
  final String title;
  final String subtitle;
  final Color accent;
  final Color accentLight;
  final String? actionLabel;
  final VoidCallback? onAction;

  const _HubEmptyState({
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

int? _computeEstWait(MedAppointmentModel appt, int servingToken) {
  if (appt.estimatedWaitMin != null) return appt.estimatedWaitMin;
  final tokenSummaryWait = appt.doctor?.tokenSummary?.estimatedWaitMin;
  if (tokenSummaryWait != null && appt.tokenNumber == null) {
    return tokenSummaryWait;
  }
  if (appt.tokenNumber != null) {
    final ahead = math.max(0, appt.tokenNumber! - servingToken);
    final slotDur = appt.doctor?.slotDurationMin ?? 15;
    final delay = appt.doctor?.delayMinutes ?? 0;
    return (ahead * slotDur) + delay;
  }
  return null;
}

String _formatDateDisplay(String raw) {
  final parsed = DateTime.tryParse(raw.trim());
  if (parsed == null) return raw;
  final now = DateTime.now();
  final today = DateTime(now.year, now.month, now.day);
  final target = DateTime(parsed.year, parsed.month, parsed.day);
  if (target == today) return 'Today';
  if (target == today.add(const Duration(days: 1))) return 'Tomorrow';
  return DateFormat('EEE, dd MMM').format(parsed);
}
