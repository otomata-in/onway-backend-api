import 'package:cached_network_image/cached_network_image.dart';
import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';
import 'package:google_fonts/google_fonts.dart';
import 'package:intl/intl.dart';

import '../../../../core/models/api_user.dart';
import '../../../../core/providers/app_mode_provider.dart';
import '../../../../core/services/api_service.dart';
import '../../../../core/theme/mode_theme.dart';
import '../../../../core/theme/teritory_theme.dart';
import '../../../jobs/application/jobs_provider.dart';
import '../../../jobs/data/jobs_models.dart';
import '../../../jobs/presentation/labor_map_screen.dart' show PostJobSheet;
import '../../../jobs/presentation/workers_directory_screen.dart'
    show RegisterWorkerSheet;
import 'profile_shared_header.dart';

const Color _kJobsBlueDeep = Color(0xFF1E3A8A);
const Color _kJobsBlue = Color(0xFF2563EB);
const Color _kJobsBlueLight = Color(0xFFEFF6FF);
const Color _kJobsBlueDark = Color(0xFF1D4ED8);

/// Jobs & Labors mode Profile body displaying worker trade card, instant
/// availability toggle, work/hiring KPIs, quick actions, reviews, and job previews.
class JobsProfileBody extends ConsumerStatefulWidget {
  const JobsProfileBody({
    super.key,
    required this.profile,
    required this.onRefreshProfile,
  });

  final ApiUser profile;
  final Future<void> Function() onRefreshProfile;

  @override
  ConsumerState<JobsProfileBody> createState() => _JobsProfileBodyState();
}

class _JobsProfileBodyState extends ConsumerState<JobsProfileBody> {
  bool _togglingAvailability = false;

  Future<void> _handleRefresh() async {
    final worker = ref.read(myWorkerProfileProvider).valueOrNull;
    await Future.wait([
      widget.onRefreshProfile(),
      ref.read(myWorkerProfileProvider.notifier).refresh(),
      ref.read(myJobsProvider.notifier).refresh(),
    ]);
    if (worker != null) {
      ref.invalidate(workerDetailProvider(worker.id));
    }
  }

  Future<void> _toggleAvailability(bool val) async {
    if (_togglingAvailability) return;
    setState(() => _togglingAvailability = true);
    try {
      await ref.read(myWorkerProfileProvider.notifier).toggleAvailability(val);
      if (!mounted) return;
      ScaffoldMessenger.of(context).showSnackBar(
        SnackBar(
          content: Text(
            val
                ? 'You are now marked Available for Hire'
                : 'You are now marked Currently Busy',
          ),
        ),
      );
    } catch (e) {
      if (!mounted) return;
      ScaffoldMessenger.of(context).showSnackBar(
        SnackBar(
          content: Text(
            e is ApiException ? e.message : 'Could not update availability: $e',
          ),
        ),
      );
    } finally {
      if (mounted) {
        setState(() => _togglingAvailability = false);
      }
    }
  }

  @override
  Widget build(BuildContext context) {
    final modeTheme = TeritoryModeTheme.jobsLabors;
    final workerAsync = ref.watch(myWorkerProfileProvider);
    final jobsAsync = ref.watch(myJobsProvider);

    final worker = workerAsync.valueOrNull;
    final workerDetailAsync =
        worker != null ? ref.watch(workerDetailProvider(worker.id)) : null;

    if (workerAsync.isLoading &&
        !workerAsync.hasValue &&
        jobsAsync.isLoading &&
        !jobsAsync.hasValue) {
      return Center(
        child: CircularProgressIndicator(color: modeTheme.primary),
      );
    }

    if (workerAsync.hasError &&
        !workerAsync.hasValue &&
        jobsAsync.hasError &&
        !jobsAsync.hasValue) {
      final err = workerAsync.error;
      return ProfileErrorState(
        message: err is ApiException
            ? err.message
            : 'Could not load your Jobs & Labors profile. Pull or tap retry.',
        accentColor: modeTheme.primary,
        onRetry: _handleRefresh,
      );
    }

    final snapshot = jobsAsync.valueOrNull;
    final reviews = (workerDetailAsync?.valueOrNull?.reviews ??
            worker?.reviews ??
            const <JobReviewModel>[])
        .take(4)
        .toList();

    return RefreshIndicator(
      color: modeTheme.primary,
      onRefresh: _handleRefresh,
      child: ListView(
        physics: const AlwaysScrollableScrollPhysics(),
        padding: EdgeInsets.only(
          bottom: MediaQuery.of(context).padding.bottom + 110,
        ),
        children: [
          ProfileSharedHeader(
            profile: widget.profile,
            mode: TeritoryMode.jobsLabors,
            ringColor: modeTheme.primary,
            rolePill: _JobsRolePill(worker: worker),
            primaryActionLabel: 'My Jobs',
            primaryActionIcon: Icons.assignment_rounded,
            onPrimaryAction: () => context.go('/rankings'),
            secondaryActionLabel: 'Jobs Board',
            secondaryActionIcon: Icons.work_outline_rounded,
            onSecondaryAction: () => context.go('/trips'),
          ),
          const SizedBox(height: 16),

          // ── Worker Identity & Live Availability Card ──────────────────
          Padding(
            padding: const EdgeInsets.symmetric(horizontal: 16),
            child: _WorkerIdentitySection(
              workerAsync: workerAsync,
              togglingAvailability: _togglingAvailability,
              onToggleAvailability: _toggleAvailability,
              onRegister: () => RegisterWorkerSheet.show(context),
              onEdit: (existing) =>
                  RegisterWorkerSheet.show(context, existing: existing),
            ),
          ),
          const SizedBox(height: 20),

          // ── Work & Hiring KPI Grid ────────────────────────────────────
          Padding(
            padding: const EdgeInsets.symmetric(horizontal: 16),
            child: _WorkAndHiringKpiSection(
              worker: worker,
              snapshot: snapshot,
              primaryColor: modeTheme.primary,
            ),
          ),
          const SizedBox(height: 20),

          // ── Quick Actions Row ─────────────────────────────────────────
          Padding(
            padding: const EdgeInsets.symmetric(horizontal: 16),
            child: _QuickActionsRow(
              onPostJob: () => PostJobSheet.show(context),
              onFindWorkers: () => context.go('/clans'),
            ),
          ),

          // ── Recent Reviews Section (Registered Workers) ───────────────
          if (worker != null) ...[
            const SizedBox(height: 22),
            Padding(
              padding: const EdgeInsets.symmetric(horizontal: 16),
              child: _RecentReviewsSection(
                reviews: reviews,
                isLoading: workerDetailAsync?.isLoading ?? false,
              ),
            ),
          ],

          // ── Recent Jobs & Applications Section ────────────────────────
          const SizedBox(height: 22),
          Padding(
            padding: const EdgeInsets.symmetric(horizontal: 16),
            child: _RecentJobsAndApplicationsSection(
              jobsAsync: jobsAsync,
              onOpenMyJobs: () => context.go('/rankings'),
            ),
          ),
        ],
      ),
    );
  }
}

class _JobsRolePill extends StatelessWidget {
  const _JobsRolePill({required this.worker});

  final WorkerProfileModel? worker;

  @override
  Widget build(BuildContext context) {
    final activeWorker = worker;
    final statusColor = activeWorker != null
        ? (activeWorker.isAvailable
            ? TeritoryColors.validatedGreen
            : TeritoryColors.expiredRed)
        : _kJobsBlue;

    return Container(
      padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 4),
      decoration: BoxDecoration(
        color: _kJobsBlueLight,
        borderRadius: BorderRadius.circular(20),
        border: Border.all(color: _kJobsBlue.withValues(alpha: 0.28)),
      ),
      child: Row(
        mainAxisSize: MainAxisSize.min,
        children: [
          if (activeWorker != null) ...[
            Container(
              width: 8,
              height: 8,
              decoration: BoxDecoration(
                color: statusColor,
                shape: BoxShape.circle,
              ),
            ),
            const SizedBox(width: 6),
          ] else ...[
            const Icon(
              Icons.business_center_rounded,
              size: 13,
              color: _kJobsBlue,
            ),
            const SizedBox(width: 5),
          ],
          Flexible(
            child: Text(
              activeWorker != null
                  ? '${activeWorker.trade.englishName} · ${activeWorker.trade.malayalamName}'
                  : 'Client / Job Hirer',
              maxLines: 1,
              overflow: TextOverflow.ellipsis,
              style: GoogleFonts.plusJakartaSans(
                fontSize: 11.5,
                fontWeight: FontWeight.w700,
                color: _kJobsBlueDark,
              ),
            ),
          ),
        ],
      ),
    );
  }
}

class _WorkerIdentitySection extends StatelessWidget {
  const _WorkerIdentitySection({
    required this.workerAsync,
    required this.togglingAvailability,
    required this.onToggleAvailability,
    required this.onRegister,
    required this.onEdit,
  });

  final AsyncValue<WorkerProfileModel?> workerAsync;
  final bool togglingAvailability;
  final ValueChanged<bool> onToggleAvailability;
  final VoidCallback onRegister;
  final ValueChanged<WorkerProfileModel> onEdit;

  @override
  Widget build(BuildContext context) {
    if (workerAsync.isLoading && !workerAsync.hasValue) {
      return Container(
        padding: const EdgeInsets.all(20),
        decoration: BoxDecoration(
          color: _kJobsBlueLight,
          borderRadius: BorderRadius.circular(20),
          border: Border.all(color: _kJobsBlue.withValues(alpha: 0.2)),
        ),
        child: const Center(
          child: SizedBox(
            width: 24,
            height: 24,
            child: CircularProgressIndicator(
              strokeWidth: 2.5,
              color: _kJobsBlue,
            ),
          ),
        ),
      );
    }

    final worker = workerAsync.valueOrNull;
    if (worker == null) {
      return _RegisterTradeCtaCard(onRegister: onRegister);
    }

    final rateFormatted =
        NumberFormat('#,##0', 'en_IN').format(worker.dailyRate.round());
    final expLabel =
        '${worker.experience} ${worker.experience == 1 ? 'yr' : 'yrs'}';
    final radiusLabel = '${worker.serviceRadiusKm.toStringAsFixed(0)} km';

    return Container(
      padding: const EdgeInsets.all(16),
      decoration: BoxDecoration(
        gradient: const LinearGradient(
          begin: Alignment.topLeft,
          end: Alignment.bottomRight,
          colors: [_kJobsBlueDeep, _kJobsBlue],
        ),
        borderRadius: BorderRadius.circular(20),
        boxShadow: [
          BoxShadow(
            color: _kJobsBlue.withValues(alpha: 0.25),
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
                width: 44,
                height: 44,
                decoration: BoxDecoration(
                  color: Colors.white.withValues(alpha: 0.16),
                  borderRadius: BorderRadius.circular(13),
                ),
                child: Icon(
                  worker.trade.icon,
                  color: Colors.white,
                  size: 24,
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
                            worker.trade.bilingualLabel,
                            maxLines: 2,
                            overflow: TextOverflow.ellipsis,
                            style: GoogleFonts.plusJakartaSans(
                              fontSize: 16,
                              fontWeight: FontWeight.w800,
                              color: Colors.white,
                            ),
                          ),
                        ),
                        if (worker.isVerified) ...[
                          const SizedBox(width: 6),
                          Container(
                            padding: const EdgeInsets.symmetric(
                              horizontal: 8,
                              vertical: 3,
                            ),
                            decoration: BoxDecoration(
                              color: Colors.white.withValues(alpha: 0.18),
                              borderRadius: BorderRadius.circular(20),
                            ),
                            child: Row(
                              mainAxisSize: MainAxisSize.min,
                              children: [
                                const Icon(
                                  Icons.verified_user_rounded,
                                  size: 13,
                                  color: Color(0xFF6EE7B7),
                                ),
                                const SizedBox(width: 4),
                                Text(
                                  'Verified',
                                  style: GoogleFonts.plusJakartaSans(
                                    fontSize: 10.5,
                                    fontWeight: FontWeight.w700,
                                    color: Colors.white,
                                  ),
                                ),
                              ],
                            ),
                          ),
                        ],
                      ],
                    ),
                    if (worker.locality.isNotEmpty) ...[
                      const SizedBox(height: 3),
                      Row(
                        children: [
                          Icon(
                            Icons.location_on_outlined,
                            size: 13,
                            color: Colors.white.withValues(alpha: 0.8),
                          ),
                          const SizedBox(width: 3),
                          Flexible(
                            child: Text(
                              worker.locality,
                              maxLines: 1,
                              overflow: TextOverflow.ellipsis,
                              style: GoogleFonts.plusJakartaSans(
                                fontSize: 12,
                                color: Colors.white.withValues(alpha: 0.85),
                              ),
                            ),
                          ),
                        ],
                      ),
                    ],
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
              _CardStatChip(
                icon: Icons.currency_rupee_rounded,
                label: '₹$rateFormatted / day',
              ),
              _CardStatChip(
                icon: Icons.workspace_premium_rounded,
                label: '$expLabel exp',
              ),
              _CardStatChip(
                icon: Icons.radar_rounded,
                label: '$radiusLabel radius',
              ),
            ],
          ),
          const SizedBox(height: 14),
          Container(
            padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 8),
            decoration: BoxDecoration(
              color: Colors.white.withValues(alpha: 0.13),
              borderRadius: BorderRadius.circular(14),
              border: Border.all(
                color: Colors.white.withValues(alpha: 0.18),
              ),
            ),
            child: Row(
              children: [
                Container(
                  width: 9,
                  height: 9,
                  decoration: BoxDecoration(
                    color: worker.isAvailable
                        ? const Color(0xFF34D399)
                        : const Color(0xFFF87171),
                    shape: BoxShape.circle,
                  ),
                ),
                const SizedBox(width: 9),
                Expanded(
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      Text(
                        worker.isAvailable
                            ? 'Available for Hire'
                            : 'Currently Busy',
                        style: GoogleFonts.plusJakartaSans(
                          fontSize: 13,
                          fontWeight: FontWeight.w800,
                          color: Colors.white,
                        ),
                      ),
                      Text(
                        worker.isAvailable
                            ? 'Visible on the Labor Map for nearby jobs'
                            : 'Paused from new instant hire requests',
                        style: GoogleFonts.plusJakartaSans(
                          fontSize: 11,
                          color: Colors.white.withValues(alpha: 0.8),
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
                        color: Colors.white,
                      ),
                    ),
                  )
                else
                  Switch(
                    value: worker.isAvailable,
                    activeThumbColor: const Color(0xFF10B981),
                    activeTrackColor: const Color(0xFFA7F3D0),
                    inactiveThumbColor: Colors.white,
                    inactiveTrackColor: Colors.white.withValues(alpha: 0.25),
                    onChanged: onToggleAvailability,
                  ),
              ],
            ),
          ),
          const SizedBox(height: 12),
          SizedBox(
            width: double.infinity,
            child: OutlinedButton.icon(
              onPressed: () => onEdit(worker),
              style: OutlinedButton.styleFrom(
                foregroundColor: Colors.white,
                side: BorderSide(color: Colors.white.withValues(alpha: 0.45)),
                padding: const EdgeInsets.symmetric(vertical: 11),
                shape: RoundedRectangleBorder(
                  borderRadius: BorderRadius.circular(12),
                ),
              ),
              icon: const Icon(Icons.edit_rounded, size: 17),
              label: Text(
                'Edit Trade Profile',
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
}

class _CardStatChip extends StatelessWidget {
  const _CardStatChip({required this.icon, required this.label});

  final IconData icon;
  final String label;

  @override
  Widget build(BuildContext context) {
    return Container(
      padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 6),
      decoration: BoxDecoration(
        color: Colors.white.withValues(alpha: 0.15),
        borderRadius: BorderRadius.circular(20),
      ),
      child: Row(
        mainAxisSize: MainAxisSize.min,
        children: [
          Icon(icon, size: 13.5, color: Colors.white),
          const SizedBox(width: 5),
          Text(
            label,
            style: GoogleFonts.plusJakartaSans(
              fontSize: 12,
              fontWeight: FontWeight.w700,
              color: Colors.white,
            ),
          ),
        ],
      ),
    );
  }
}

class _RegisterTradeCtaCard extends StatelessWidget {
  const _RegisterTradeCtaCard({required this.onRegister});

  final VoidCallback onRegister;

  @override
  Widget build(BuildContext context) {
    return Container(
      padding: const EdgeInsets.all(16),
      decoration: BoxDecoration(
        gradient: const LinearGradient(
          begin: Alignment.topLeft,
          end: Alignment.bottomRight,
          colors: [_kJobsBlueLight, Color(0xFFDBEAFE)],
        ),
        borderRadius: BorderRadius.circular(20),
        border: Border.all(color: _kJobsBlue.withValues(alpha: 0.28)),
      ),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Row(
            children: [
              Container(
                width: 44,
                height: 44,
                decoration: BoxDecoration(
                  color: _kJobsBlue,
                  borderRadius: BorderRadius.circular(13),
                ),
                child: const Icon(
                  Icons.handyman_rounded,
                  color: Colors.white,
                  size: 23,
                ),
              ),
              const SizedBox(width: 12),
              Expanded(
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Text(
                      'Register Your Skilled Trade',
                      style: GoogleFonts.plusJakartaSans(
                        fontSize: 15.5,
                        fontWeight: FontWeight.w800,
                        color: _kJobsBlueDeep,
                      ),
                    ),
                    const SizedBox(height: 2),
                    Text(
                      '23 Kerala trades · Standard daily wages',
                      style: GoogleFonts.plusJakartaSans(
                        fontSize: 12,
                        fontWeight: FontWeight.w700,
                        color: _kJobsBlue,
                      ),
                    ),
                  ],
                ),
              ),
            ],
          ),
          const SizedBox(height: 10),
          Text(
            'Choose from 23 Kerala trades (Plumber, Electrician, Carpenter, Mason & more), set your daily wages and service radius, and get hired directly by nearby residents.',
            style: GoogleFonts.plusJakartaSans(
              fontSize: 12.5,
              height: 1.45,
              color: TeritoryColors.textSecondary,
            ),
          ),
          const SizedBox(height: 14),
          SizedBox(
            width: double.infinity,
            child: FilledButton.icon(
              onPressed: onRegister,
              style: FilledButton.styleFrom(
                backgroundColor: _kJobsBlue,
                padding: const EdgeInsets.symmetric(vertical: 12),
                shape: RoundedRectangleBorder(
                  borderRadius: BorderRadius.circular(12),
                ),
              ),
              icon: const Icon(Icons.add_business_rounded, size: 18),
              label: Text(
                'Register Now',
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
}

class _WorkAndHiringKpiSection extends StatelessWidget {
  const _WorkAndHiringKpiSection({
    required this.worker,
    required this.snapshot,
    required this.primaryColor,
  });

  final WorkerProfileModel? worker;
  final MyJobsSnapshot? snapshot;
  final Color primaryColor;

  @override
  Widget build(BuildContext context) {
    final spendText = NumberFormat('#,##0', 'en_IN')
        .format((snapshot?.totalSpentAsHirer ?? 0).round());
    final hirerStats = snapshot?.hirerStats ?? const HirerStats();
    final workerStats = snapshot?.workerStats ?? const WorkerStats();

    final activeWorker = worker;
    if (activeWorker != null) {
      final completed = workerStats.jobsCompleted > 0
          ? workerStats.jobsCompleted
          : activeWorker.jobsCompleted;
      final rating =
          (workerStats.rating ?? activeWorker.rating).toStringAsFixed(1);

      return Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          _SectionTitle(title: 'Worker Performance'),
          const SizedBox(height: 10),
          _KpiTwoByTwo(
            cards: [
              ProfileKpiCard(
                value: '$completed',
                label: 'Jobs Completed',
                icon: Icons.task_alt_rounded,
                color: const Color(0xFF059669),
              ),
              ProfileKpiCard(
                value: '$rating ⭐',
                label: 'Rating ⭐',
                icon: Icons.star_rounded,
                color: TeritoryColors.majorGold,
              ),
              ProfileKpiCard(
                value: '${workerStats.activeAssignedJobs}',
                label: 'Active Assigned',
                icon: Icons.engineering_rounded,
                color: primaryColor,
              ),
              ProfileKpiCard(
                value: '${workerStats.totalApplications}',
                label: 'Applications',
                icon: Icons.send_rounded,
                color: TeritoryColors.communityIndigo,
              ),
            ],
          ),
          const SizedBox(height: 18),
          _SectionTitle(title: 'Hiring Overview'),
          const SizedBox(height: 10),
          _KpiTwoByTwo(
            cards: [
              ProfileKpiCard(
                value: '${hirerStats.totalPosted}',
                label: 'Jobs Posted',
                icon: Icons.post_add_rounded,
                color: primaryColor,
              ),
              ProfileKpiCard(
                value: '${hirerStats.openJobs}',
                label: 'Open Jobs',
                icon: Icons.campaign_rounded,
                color: const Color(0xFF0284C7),
              ),
              ProfileKpiCard(
                value: '${hirerStats.totalApplicationsReceived}',
                label: 'Applicants',
                icon: Icons.groups_rounded,
                color: TeritoryColors.royalPurple,
              ),
              ProfileKpiCard(
                value: '₹$spendText',
                label: 'Est. Spend (₹)',
                icon: Icons.account_balance_wallet_rounded,
                color: const Color(0xFF059669),
              ),
            ],
          ),
        ],
      );
    }

    final assignedOrDone = hirerStats.assignedJobs + hirerStats.completedJobs;
    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        _SectionTitle(title: 'Hiring Overview'),
        const SizedBox(height: 10),
        _KpiTwoByTwo(
          cards: [
            ProfileKpiCard(
              value: '${hirerStats.totalPosted}',
              label: 'Jobs Posted',
              icon: Icons.post_add_rounded,
              color: primaryColor,
            ),
            ProfileKpiCard(
              value: '${hirerStats.openJobs}',
              label: 'Open Jobs',
              icon: Icons.campaign_rounded,
              color: const Color(0xFF0284C7),
            ),
            ProfileKpiCard(
              value: '$assignedOrDone',
              label: 'Assigned / Done',
              icon: Icons.handshake_rounded,
              color: TeritoryColors.majorGold,
            ),
            ProfileKpiCard(
              value: '₹$spendText',
              label: 'Est. Spend (₹)',
              icon: Icons.account_balance_wallet_rounded,
              color: const Color(0xFF059669),
            ),
          ],
        ),
      ],
    );
  }
}

class _KpiTwoByTwo extends StatelessWidget {
  const _KpiTwoByTwo({required this.cards});

  final List<ProfileKpiCard> cards;

  @override
  Widget build(BuildContext context) {
    return Column(
      children: [
        Row(
          children: [
            Expanded(child: cards[0]),
            const SizedBox(width: 10),
            Expanded(child: cards[1]),
          ],
        ),
        const SizedBox(height: 10),
        Row(
          children: [
            Expanded(child: cards[2]),
            const SizedBox(width: 10),
            Expanded(child: cards[3]),
          ],
        ),
      ],
    );
  }
}

class _QuickActionsRow extends StatelessWidget {
  const _QuickActionsRow({
    required this.onPostJob,
    required this.onFindWorkers,
  });

  final VoidCallback onPostJob;
  final VoidCallback onFindWorkers;

  @override
  Widget build(BuildContext context) {
    return Row(
      children: [
        Expanded(
          child: FilledButton.icon(
            onPressed: onPostJob,
            style: FilledButton.styleFrom(
              backgroundColor: _kJobsBlue,
              padding: const EdgeInsets.symmetric(vertical: 13),
              shape: RoundedRectangleBorder(
                borderRadius: BorderRadius.circular(14),
              ),
            ),
            icon: const Icon(Icons.add_circle_outline_rounded, size: 18),
            label: Text(
              'Post a Job Need',
              maxLines: 1,
              overflow: TextOverflow.ellipsis,
              style: GoogleFonts.plusJakartaSans(
                fontSize: 13,
                fontWeight: FontWeight.w700,
              ),
            ),
          ),
        ),
        const SizedBox(width: 10),
        Expanded(
          child: OutlinedButton.icon(
            onPressed: onFindWorkers,
            style: OutlinedButton.styleFrom(
              foregroundColor: _kJobsBlueDark,
              backgroundColor: _kJobsBlueLight,
              side: BorderSide(color: _kJobsBlue.withValues(alpha: 0.35)),
              padding: const EdgeInsets.symmetric(vertical: 13),
              shape: RoundedRectangleBorder(
                borderRadius: BorderRadius.circular(14),
              ),
            ),
            icon: const Icon(Icons.engineering_rounded, size: 18),
            label: Text(
              'Find Workers',
              maxLines: 1,
              overflow: TextOverflow.ellipsis,
              style: GoogleFonts.plusJakartaSans(
                fontSize: 13,
                fontWeight: FontWeight.w700,
              ),
            ),
          ),
        ),
      ],
    );
  }
}

class _RecentReviewsSection extends StatelessWidget {
  const _RecentReviewsSection({
    required this.reviews,
    required this.isLoading,
  });

  final List<JobReviewModel> reviews;
  final bool isLoading;

  @override
  Widget build(BuildContext context) {
    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        Row(
          children: [
            const _SectionTitle(title: 'Recent Reviews'),
            const Spacer(),
            if (isLoading)
              const SizedBox(
                width: 14,
                height: 14,
                child: CircularProgressIndicator(
                  strokeWidth: 2,
                  color: _kJobsBlue,
                ),
              ),
          ],
        ),
        const SizedBox(height: 10),
        if (reviews.isEmpty)
          Container(
            width: double.infinity,
            padding: const EdgeInsets.all(16),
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
                    color: _kJobsBlueLight,
                    borderRadius: BorderRadius.circular(10),
                  ),
                  child: const Icon(
                    Icons.star_outline_rounded,
                    size: 20,
                    color: _kJobsBlue,
                  ),
                ),
                const SizedBox(width: 12),
                Expanded(
                  child: Text(
                    isLoading ? 'Loading reviews...' : 'No reviews yet',
                    style: GoogleFonts.plusJakartaSans(
                      fontSize: 13,
                      fontWeight: FontWeight.w600,
                      color: TeritoryColors.textSecondary,
                    ),
                  ),
                ),
              ],
            ),
          )
        else
          ...reviews.map((review) => _ReviewPreviewCard(review: review)),
      ],
    );
  }
}

class _ReviewPreviewCard extends StatelessWidget {
  const _ReviewPreviewCard({required this.review});

  final JobReviewModel review;

  @override
  Widget build(BuildContext context) {
    final reviewerName = review.reviewer?.displayName ?? 'Client';
    final avatarUrl = review.reviewer?.avatarUrl ?? '';
    final dateText = DateFormat('MMM d, yyyy').format(review.createdAt);
    final initial =
        reviewerName.trim().isNotEmpty ? reviewerName.trim()[0].toUpperCase() : 'C';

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
              CircleAvatar(
                radius: 16,
                backgroundColor: _kJobsBlueLight,
                backgroundImage: avatarUrl.isNotEmpty
                    ? CachedNetworkImageProvider(avatarUrl)
                    : null,
                child: avatarUrl.isEmpty
                    ? Text(
                        initial,
                        style: GoogleFonts.plusJakartaSans(
                          fontSize: 12.5,
                          fontWeight: FontWeight.w800,
                          color: _kJobsBlue,
                        ),
                      )
                    : null,
              ),
              const SizedBox(width: 10),
              Expanded(
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Text(
                      reviewerName,
                      maxLines: 1,
                      overflow: TextOverflow.ellipsis,
                      style: GoogleFonts.plusJakartaSans(
                        fontSize: 13,
                        fontWeight: FontWeight.w800,
                        color: TeritoryColors.textPrimary,
                      ),
                    ),
                    Text(
                      dateText,
                      style: GoogleFonts.plusJakartaSans(
                        fontSize: 11,
                        color: TeritoryColors.textMuted,
                      ),
                    ),
                  ],
                ),
              ),
              Row(
                mainAxisSize: MainAxisSize.min,
                children: List.generate(5, (i) {
                  return Icon(
                    i < review.rating
                        ? Icons.star_rounded
                        : Icons.star_outline_rounded,
                    size: 16,
                    color: TeritoryColors.majorGold,
                  );
                }),
              ),
            ],
          ),
          if (review.comment.trim().isNotEmpty) ...[
            const SizedBox(height: 8),
            Text(
              review.comment.trim(),
              style: GoogleFonts.plusJakartaSans(
                fontSize: 12.5,
                height: 1.4,
                color: TeritoryColors.textPrimary,
              ),
            ),
          ],
        ],
      ),
    );
  }
}

class _RecentJobsAndApplicationsSection extends StatelessWidget {
  const _RecentJobsAndApplicationsSection({
    required this.jobsAsync,
    required this.onOpenMyJobs,
  });

  final AsyncValue<MyJobsSnapshot> jobsAsync;
  final VoidCallback onOpenMyJobs;

  @override
  Widget build(BuildContext context) {
    final snapshot = jobsAsync.valueOrNull;
    final posted = (snapshot?.postedJobs ?? const <JobPostModel>[])
        .take(3)
        .toList();
    final applied = (snapshot?.appliedJobs ?? const <JobApplicationModel>[])
        .take(3)
        .toList();

    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        Row(
          children: [
            const Expanded(
              child: _SectionTitle(title: 'Recent Jobs & Applications'),
            ),
            TextButton(
              onPressed: onOpenMyJobs,
              style: TextButton.styleFrom(
                foregroundColor: _kJobsBlue,
                visualDensity: VisualDensity.compact,
              ),
              child: Text(
                'View All',
                style: GoogleFonts.plusJakartaSans(
                  fontSize: 12.5,
                  fontWeight: FontWeight.w700,
                ),
              ),
            ),
          ],
        ),
        const SizedBox(height: 6),
        if (jobsAsync.isLoading && snapshot == null)
          const Padding(
            padding: EdgeInsets.symmetric(vertical: 24),
            child: Center(
              child: CircularProgressIndicator(color: _kJobsBlue),
            ),
          )
        else if (posted.isEmpty && applied.isEmpty)
          InkWell(
            onTap: onOpenMyJobs,
            borderRadius: BorderRadius.circular(16),
            child: Container(
              width: double.infinity,
              padding: const EdgeInsets.all(16),
              decoration: BoxDecoration(
                color: Colors.white,
                borderRadius: BorderRadius.circular(16),
                border: Border.all(color: TeritoryColors.border),
              ),
              child: Row(
                children: [
                  Container(
                    padding: const EdgeInsets.all(9),
                    decoration: BoxDecoration(
                      color: _kJobsBlueLight,
                      borderRadius: BorderRadius.circular(10),
                    ),
                    child: const Icon(
                      Icons.assignment_outlined,
                      size: 20,
                      color: _kJobsBlue,
                    ),
                  ),
                  const SizedBox(width: 12),
                  Expanded(
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        Text(
                          'No jobs or applications yet',
                          style: GoogleFonts.plusJakartaSans(
                            fontSize: 13.5,
                            fontWeight: FontWeight.w700,
                            color: TeritoryColors.textPrimary,
                          ),
                        ),
                        const SizedBox(height: 2),
                        Text(
                          'Post a job need or browse the Jobs Board to get started.',
                          style: GoogleFonts.plusJakartaSans(
                            fontSize: 12,
                            color: TeritoryColors.textSecondary,
                          ),
                        ),
                      ],
                    ),
                  ),
                  const Icon(
                    Icons.chevron_right_rounded,
                    color: TeritoryColors.textMuted,
                  ),
                ],
              ),
            ),
          )
        else ...[
          if (posted.isNotEmpty) ...[
            _SubLabel(text: 'Posted Jobs'),
            const SizedBox(height: 8),
            ...posted.map(
              (job) => _PostedJobPreviewTile(job: job, onTap: onOpenMyJobs),
            ),
          ],
          if (applied.isNotEmpty) ...[
            if (posted.isNotEmpty) const SizedBox(height: 8),
            _SubLabel(text: 'Recent Applications'),
            const SizedBox(height: 8),
            ...applied.map(
              (app) => _ApplicationPreviewTile(app: app, onTap: onOpenMyJobs),
            ),
          ],
        ],
      ],
    );
  }
}

class _PostedJobPreviewTile extends StatelessWidget {
  const _PostedJobPreviewTile({required this.job, required this.onTap});

  final JobPostModel job;
  final VoidCallback onTap;

  @override
  Widget build(BuildContext context) {
    final (bg, fg) = switch (job.status) {
      JobStatus.open => (_kJobsBlueLight, _kJobsBlueDark),
      JobStatus.assigned => (const Color(0xFFFEF3C7), const Color(0xFFB45309)),
      JobStatus.completed => (const Color(0xFFECFDF5), const Color(0xFF047857)),
      JobStatus.cancelled => (const Color(0xFFFEF2F2), const Color(0xFFB91C1C)),
    };

    return Padding(
      padding: const EdgeInsets.only(bottom: 8),
      child: InkWell(
        onTap: onTap,
        borderRadius: BorderRadius.circular(16),
        child: Container(
          padding: const EdgeInsets.all(13),
          decoration: BoxDecoration(
            color: Colors.white,
            borderRadius: BorderRadius.circular(16),
            border: Border.all(color: TeritoryColors.border),
          ),
          child: Row(
            children: [
              CircleAvatar(
                radius: 18,
                backgroundColor: _kJobsBlueLight,
                child: Icon(job.trade.icon, size: 18, color: _kJobsBlue),
              ),
              const SizedBox(width: 11),
              Expanded(
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Text(
                      job.displayTitle,
                      maxLines: 1,
                      overflow: TextOverflow.ellipsis,
                      style: GoogleFonts.plusJakartaSans(
                        fontSize: 13.5,
                        fontWeight: FontWeight.w800,
                        color: TeritoryColors.textPrimary,
                      ),
                    ),
                    const SizedBox(height: 2),
                    Text(
                      '${job.budgetLabel} · ${job.applicationsCount} ${job.applicationsCount == 1 ? 'applicant' : 'applicants'}',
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
              const SizedBox(width: 8),
              _StatusChip(label: job.status.label.toUpperCase(), bg: bg, fg: fg),
            ],
          ),
        ),
      ),
    );
  }
}

class _ApplicationPreviewTile extends StatelessWidget {
  const _ApplicationPreviewTile({required this.app, required this.onTap});

  final JobApplicationModel app;
  final VoidCallback onTap;

  @override
  Widget build(BuildContext context) {
    final job = app.job;
    final title = job?.displayTitle ?? 'Job Application';
    final tradeIcon = job?.trade.icon ?? Icons.work_outline_rounded;
    final subtitleParts = <String>[
      if (job != null) job.trade.englishName,
      if (job != null) job.budgetLabel,
      DateFormat('MMM d').format(app.createdAt),
    ];

    final (bg, fg, statusText) = switch ((app.status, job?.status)) {
      (ApplicationStatus.accepted, JobStatus.completed) => (
          const Color(0xFFECFDF5),
          const Color(0xFF047857),
          'COMPLETED',
        ),
      (ApplicationStatus.accepted, _) => (
          const Color(0xFFFEF3C7),
          const Color(0xFFB45309),
          'HIRED',
        ),
      (ApplicationStatus.rejected, _) => (
          const Color(0xFFFEF2F2),
          const Color(0xFFB91C1C),
          'NOT SELECTED',
        ),
      (ApplicationStatus.pending, _) => (
          _kJobsBlueLight,
          _kJobsBlueDark,
          'PENDING',
        ),
    };

    return Padding(
      padding: const EdgeInsets.only(bottom: 8),
      child: InkWell(
        onTap: onTap,
        borderRadius: BorderRadius.circular(16),
        child: Container(
          padding: const EdgeInsets.all(13),
          decoration: BoxDecoration(
            color: Colors.white,
            borderRadius: BorderRadius.circular(16),
            border: Border.all(color: TeritoryColors.border),
          ),
          child: Row(
            children: [
              CircleAvatar(
                radius: 18,
                backgroundColor: _kJobsBlueLight,
                child: Icon(tradeIcon, size: 18, color: _kJobsBlue),
              ),
              const SizedBox(width: 11),
              Expanded(
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Text(
                      title,
                      maxLines: 1,
                      overflow: TextOverflow.ellipsis,
                      style: GoogleFonts.plusJakartaSans(
                        fontSize: 13.5,
                        fontWeight: FontWeight.w800,
                        color: TeritoryColors.textPrimary,
                      ),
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
                  ],
                ),
              ),
              const SizedBox(width: 8),
              _StatusChip(label: statusText, bg: bg, fg: fg),
            ],
          ),
        ),
      ),
    );
  }
}

class _StatusChip extends StatelessWidget {
  const _StatusChip({
    required this.label,
    required this.bg,
    required this.fg,
  });

  final String label;
  final Color bg;
  final Color fg;

  @override
  Widget build(BuildContext context) {
    return Container(
      padding: const EdgeInsets.symmetric(horizontal: 9, vertical: 4),
      decoration: BoxDecoration(
        color: bg,
        borderRadius: BorderRadius.circular(20),
      ),
      child: Text(
        label,
        style: GoogleFonts.plusJakartaSans(
          fontSize: 10,
          fontWeight: FontWeight.w800,
          color: fg,
        ),
      ),
    );
  }
}

class _SectionTitle extends StatelessWidget {
  const _SectionTitle({required this.title});

  final String title;

  @override
  Widget build(BuildContext context) {
    return Text(
      title,
      style: GoogleFonts.plusJakartaSans(
        fontSize: 16,
        fontWeight: FontWeight.w800,
        color: TeritoryColors.textPrimary,
      ),
    );
  }
}

class _SubLabel extends StatelessWidget {
  const _SubLabel({required this.text});

  final String text;

  @override
  Widget build(BuildContext context) {
    return Text(
      text,
      style: GoogleFonts.plusJakartaSans(
        fontSize: 12,
        fontWeight: FontWeight.w700,
        color: TeritoryColors.textSecondary,
      ),
    );
  }
}
