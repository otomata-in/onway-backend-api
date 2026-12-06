import 'package:cached_network_image/cached_network_image.dart';
import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:google_fonts/google_fonts.dart';
import 'package:intl/intl.dart';
import 'package:url_launcher/url_launcher.dart';

import '../../../core/services/api_service.dart';
import '../../../core/theme/teritory_theme.dart';
import '../../../core/widgets/mode_top_bar.dart';
import '../application/jobs_provider.dart';
import '../data/jobs_models.dart';
import 'jobs_board_screen.dart';

const Color _kJobsBlue = Color(0xFF2563EB);
const Color _kJobsBlueLight = Color(0xFFEFF6FF);
const Color _kJobsBlueDark = Color(0xFF1D4ED8);

enum _JobsRoleView { hirer, worker }

enum _StatusFilter { all, open, assigned, completed }

class MyJobsScreen extends ConsumerStatefulWidget {
  const MyJobsScreen({super.key});

  @override
  ConsumerState<MyJobsScreen> createState() => _MyJobsScreenState();
}

class _MyJobsScreenState extends ConsumerState<MyJobsScreen> {
  _JobsRoleView _roleView = _JobsRoleView.hirer;
  _StatusFilter _statusFilter = _StatusFilter.all;
  String? _completingJobId;

  Future<void> _markCompleted(JobPostModel job) async {
    setState(() => _completingJobId = job.id);
    try {
      await ref.read(myJobsProvider.notifier).completeJob(job.id);
      if (!mounted) return;
      setState(() => _completingJobId = null);
      ScaffoldMessenger.of(context).showSnackBar(
        SnackBar(
          content: Text('"${job.displayTitle}" marked as completed!'),
        ),
      );
    } catch (e) {
      if (!mounted) return;
      setState(() => _completingJobId = null);
      ScaffoldMessenger.of(context).showSnackBar(
        SnackBar(
          content: Text(
            e is ApiException ? e.message : 'Failed to complete job: $e',
          ),
        ),
      );
    }
  }

  Future<void> _openReviewDialog(JobPostModel job, {required String targetLabel}) async {
    int selectedRating = 5;
    final commentController = TextEditingController();

    final submit = await showDialog<bool>(
      context: context,
      builder: (ctx) => StatefulBuilder(
        builder: (ctx, setDialogState) => AlertDialog(
          shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(22)),
          title: Text(
            'Leave Rating & Review',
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
                'Rate $targetLabel for "${job.displayTitle}"',
                style: GoogleFonts.plusJakartaSans(
                  fontSize: 13,
                  color: TeritoryColors.textSecondary,
                ),
              ),
              const SizedBox(height: 14),
              Row(
                mainAxisAlignment: MainAxisAlignment.center,
                children: List.generate(5, (index) {
                  final star = index + 1;
                  return IconButton(
                    onPressed: () => setDialogState(() => selectedRating = star),
                    icon: Icon(
                      star <= selectedRating
                          ? Icons.star_rounded
                          : Icons.star_outline_rounded,
                      size: 34,
                      color: const Color(0xFFF59E0B),
                    ),
                  );
                }),
              ),
              const SizedBox(height: 10),
              TextField(
                controller: commentController,
                maxLines: 3,
                decoration: InputDecoration(
                  labelText: 'Review Comment (Optional)',
                  hintText: 'Punctuality, work quality, communication...',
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
              child: const Text('Cancel'),
            ),
            FilledButton(
              style: FilledButton.styleFrom(backgroundColor: _kJobsBlue),
              onPressed: () => Navigator.of(ctx).pop(true),
              child: const Text('Submit Review'),
            ),
          ],
        ),
      ),
    );

    final comment = commentController.text.trim();
    commentController.dispose();

    if (submit != true || !mounted) return;
    try {
      await ref.read(myJobsProvider.notifier).submitReview(
            job.id,
            rating: selectedRating,
            comment: comment,
          );
      if (!mounted) return;
      ScaffoldMessenger.of(context).showSnackBar(
        const SnackBar(content: Text('Thank you! Your review has been posted.')),
      );
    } catch (e) {
      if (!mounted) return;
      ScaffoldMessenger.of(context).showSnackBar(
        SnackBar(
          content: Text(
            e is ApiException ? e.message : 'Could not submit review: $e',
          ),
        ),
      );
    }
  }

  Future<void> _callPhone(String phone) async {
    if (phone.trim().isEmpty) {
      ScaffoldMessenger.of(context).showSnackBar(
        const SnackBar(content: Text('Phone number not available')),
      );
      return;
    }
    await launchUrl(
      Uri(scheme: 'tel', path: phone.trim()),
      mode: LaunchMode.externalApplication,
    );
  }

  @override
  Widget build(BuildContext context) {
    final myJobsAsync = ref.watch(myJobsProvider);
    final bottomPadding = MediaQuery.of(context).padding.bottom;

    return Scaffold(
      backgroundColor: TeritoryColors.background,
      appBar: AppBar(
        backgroundColor: Colors.white,
        surfaceTintColor: Colors.white,
        title: Text(
          'My Jobs & Bookings',
          style: GoogleFonts.plusJakartaSans(
            fontSize: 19,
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
      ),
      body: Column(
        children: [
          // ── As Hirer / As Worker Toggle + Status Filter ──
          Container(
            color: Colors.white,
            padding: const EdgeInsets.fromLTRB(16, 8, 16, 12),
            child: Column(
              children: [
                Container(
                  padding: const EdgeInsets.all(4),
                  decoration: BoxDecoration(
                    color: _kJobsBlueLight,
                    borderRadius: BorderRadius.circular(14),
                  ),
                  child: Row(
                    children: [
                      _RoleTabButton(
                        label: 'As Hirer',
                        icon: Icons.person_search_rounded,
                        selected: _roleView == _JobsRoleView.hirer,
                        onTap: () =>
                            setState(() => _roleView = _JobsRoleView.hirer),
                      ),
                      _RoleTabButton(
                        label: 'As Worker',
                        icon: Icons.engineering_rounded,
                        selected: _roleView == _JobsRoleView.worker,
                        onTap: () =>
                            setState(() => _roleView = _JobsRoleView.worker),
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
                      for (final filter in _StatusFilter.values)
                        Padding(
                          padding: const EdgeInsets.only(right: 8),
                          child: ChoiceChip(
                            label: Text(switch (filter) {
                              _StatusFilter.all => 'All',
                              _StatusFilter.open => 'Open',
                              _StatusFilter.assigned => 'Assigned',
                              _StatusFilter.completed => 'Completed',
                            }),
                            selected: _statusFilter == filter,
                            onSelected: (_) =>
                                setState(() => _statusFilter = filter),
                            selectedColor: _kJobsBlue,
                            showCheckmark: false,
                            labelStyle: GoogleFonts.plusJakartaSans(
                              fontSize: 12,
                              fontWeight: FontWeight.w700,
                              color: _statusFilter == filter
                                  ? Colors.white
                                  : TeritoryColors.textPrimary,
                            ),
                          ),
                        ),
                    ],
                  ),
                ),
              ],
            ),
          ),

          // ── Content ──
          Expanded(
            child: RefreshIndicator(
              color: _kJobsBlue,
              onRefresh: () => ref.read(myJobsProvider.notifier).refresh(),
              child: myJobsAsync.when(
                loading: () => const Center(
                  child: CircularProgressIndicator(color: _kJobsBlue),
                ),
                error: (err, _) => ListView(
                  padding: EdgeInsets.fromLTRB(24, 60, 24, bottomPadding + 100),
                  children: [
                    const Icon(
                      Icons.cloud_off_rounded,
                      size: 44,
                      color: TeritoryColors.textMuted,
                    ),
                    const SizedBox(height: 10),
                    Text(
                      err is ApiException
                          ? err.message
                          : 'Unable to load your jobs',
                      textAlign: TextAlign.center,
                    ),
                    const SizedBox(height: 12),
                    Center(
                      child: FilledButton(
                        style: FilledButton.styleFrom(backgroundColor: _kJobsBlue),
                        onPressed: () =>
                            ref.read(myJobsProvider.notifier).refresh(),
                        child: const Text('Retry'),
                      ),
                    ),
                  ],
                ),
                data: (snapshot) => _roleView == _JobsRoleView.hirer
                    ? _buildHirerView(snapshot, bottomPadding)
                    : _buildWorkerView(snapshot, bottomPadding),
              ),
            ),
          ),
        ],
      ),
    );
  }

  Widget _buildHirerView(MyJobsSnapshot snapshot, double bottomPadding) {
    final stats = snapshot.hirerStats;
    final filtered = snapshot.postedJobs.where((job) {
      return switch (_statusFilter) {
        _StatusFilter.all => true,
        _StatusFilter.open => job.status == JobStatus.open,
        _StatusFilter.assigned => job.status == JobStatus.assigned,
        _StatusFilter.completed => job.status == JobStatus.completed,
      };
    }).toList();

    return ListView(
      padding: EdgeInsets.fromLTRB(16, 14, 16, bottomPadding + 100),
      children: [
        // Spending & Hiring Summary Card
        _SummaryGradientCard(
          title: 'Hirer Spending & Activity',
          primaryLabel: 'Completed Job Spend',
          primaryValue: '₹${snapshot.totalSpentAsHirer.toStringAsFixed(0)}',
          stats: [
            ('Open', '${stats.openJobs}'),
            ('Assigned', '${stats.assignedJobs}'),
            ('Completed', '${stats.completedJobs}'),
            ('Applicants', '${stats.totalApplicationsReceived}'),
          ],
        ),
        const SizedBox(height: 16),
        if (filtered.isEmpty)
          _EmptyJobsState(
            title: 'No jobs in this filter',
            subtitle: 'Jobs you post from the Labor Map or Jobs Board appear here.',
          )
        else
          for (final job in filtered)
            Padding(
              padding: const EdgeInsets.only(bottom: 12),
              child: _HirerJobCard(
                job: job,
                completing: _completingJobId == job.id,
                onViewApplicants: () => JobApplicantsSheet.show(context, job),
                onCallWorker: job.assignedWorker != null
                    ? () => _callPhone(job.assignedWorker!.phone)
                    : null,
                onMarkCompleted: () => _markCompleted(job),
                onLeaveReview: () => _openReviewDialog(
                  job,
                  targetLabel: job.assignedWorker?.displayName ?? 'Worker',
                ),
              ),
            ),
      ],
    );
  }

  Widget _buildWorkerView(MyJobsSnapshot snapshot, double bottomPadding) {
    final stats = snapshot.workerStats;
    final filtered = snapshot.appliedJobs.where((app) {
      final jobStatus = app.job?.status;
      return switch (_statusFilter) {
        _StatusFilter.all => true,
        _StatusFilter.open =>
            app.status == ApplicationStatus.pending &&
            jobStatus == JobStatus.open,
        _StatusFilter.assigned =>
            app.status == ApplicationStatus.accepted &&
            jobStatus == JobStatus.assigned,
        _StatusFilter.completed =>
            app.status == ApplicationStatus.accepted &&
            jobStatus == JobStatus.completed,
      };
    }).toList();

    return ListView(
      padding: EdgeInsets.fromLTRB(16, 14, 16, bottomPadding + 100),
      children: [
        // Worker Earnings & Jobs Summary Card
        _SummaryGradientCard(
          title: 'Worker Earnings & Summary',
          primaryLabel: 'Est. Completed Earnings',
          primaryValue:
              '₹${snapshot.estimatedEarningsAsWorker.toStringAsFixed(0)}',
          stats: [
            ('Rating', stats.rating != null ? '★ ${stats.rating!.toStringAsFixed(1)}' : '—'),
            ('Active', '${stats.activeAssignedJobs}'),
            ('Done', '${stats.jobsCompleted}'),
            ('Pending', '${stats.pendingApplications}'),
          ],
        ),
        const SizedBox(height: 16),
        if (filtered.isEmpty)
          const _EmptyJobsState(
            title: 'No applications or assigned jobs here',
            subtitle:
                'Tap "I\'m Available" on jobs in the Jobs Board to get hired.',
          )
        else
          for (final app in filtered)
            if (app.job != null)
              Padding(
                padding: const EdgeInsets.only(bottom: 12),
                child: _WorkerApplicationCard(
                  application: app,
                  job: app.job!,
                  onCallHirer: (app.job!.poster?.phone ?? '').isNotEmpty
                      ? () => _callPhone(app.job!.poster!.phone)
                      : null,
                  onLeaveReview: () => _openReviewDialog(
                    app.job!,
                    targetLabel: app.job!.poster?.displayName ?? 'Hirer',
                  ),
                ),
              ),
      ],
    );
  }
}

class _RoleTabButton extends StatelessWidget {
  final String label;
  final IconData icon;
  final bool selected;
  final VoidCallback onTap;

  const _RoleTabButton({
    required this.label,
    required this.icon,
    required this.selected,
    required this.onTap,
  });

  @override
  Widget build(BuildContext context) {
    return Expanded(
      child: GestureDetector(
        onTap: onTap,
        child: AnimatedContainer(
          duration: const Duration(milliseconds: 180),
          padding: const EdgeInsets.symmetric(vertical: 10),
          decoration: BoxDecoration(
            color: selected ? _kJobsBlue : Colors.transparent,
            borderRadius: BorderRadius.circular(11),
          ),
          child: Row(
            mainAxisAlignment: MainAxisAlignment.center,
            children: [
              Icon(
                icon,
                size: 16,
                color: selected ? Colors.white : _kJobsBlueDark,
              ),
              const SizedBox(width: 6),
              Text(
                label,
                style: GoogleFonts.plusJakartaSans(
                  fontSize: 13,
                  fontWeight: FontWeight.w800,
                  color: selected ? Colors.white : _kJobsBlueDark,
                ),
              ),
            ],
          ),
        ),
      ),
    );
  }
}

class _SummaryGradientCard extends StatelessWidget {
  final String title;
  final String primaryLabel;
  final String primaryValue;
  final List<(String, String)> stats;

  const _SummaryGradientCard({
    required this.title,
    required this.primaryLabel,
    required this.primaryValue,
    required this.stats,
  });

  @override
  Widget build(BuildContext context) {
    return Container(
      padding: const EdgeInsets.all(16),
      decoration: BoxDecoration(
        gradient: const LinearGradient(
          begin: Alignment.topLeft,
          end: Alignment.bottomRight,
          colors: [_kJobsBlueDark, _kJobsBlue, Color(0xFF3B82F6)],
        ),
        borderRadius: BorderRadius.circular(20),
        boxShadow: [
          BoxShadow(
            color: _kJobsBlue.withValues(alpha: 0.28),
            blurRadius: 16,
            offset: const Offset(0, 6),
          ),
        ],
      ),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Text(
            title,
            style: GoogleFonts.plusJakartaSans(
              fontSize: 12,
              fontWeight: FontWeight.w700,
              color: Colors.white.withValues(alpha: 0.85),
            ),
          ),
          const SizedBox(height: 6),
          Row(
            crossAxisAlignment: CrossAxisAlignment.end,
            children: [
              Text(
                primaryValue,
                style: GoogleFonts.plusJakartaSans(
                  fontSize: 28,
                  fontWeight: FontWeight.w900,
                  color: Colors.white,
                ),
              ),
              const SizedBox(width: 10),
              Padding(
                padding: const EdgeInsets.only(bottom: 5),
                child: Text(
                  primaryLabel,
                  style: GoogleFonts.plusJakartaSans(
                    fontSize: 12,
                    color: Colors.white.withValues(alpha: 0.85),
                  ),
                ),
              ),
            ],
          ),
          const SizedBox(height: 14),
          Row(
            children: [
              for (final (label, value) in stats)
                Expanded(
                  child: Container(
                    margin: const EdgeInsets.only(right: 6),
                    padding: const EdgeInsets.symmetric(
                      vertical: 8,
                      horizontal: 6,
                    ),
                    decoration: BoxDecoration(
                      color: Colors.white.withValues(alpha: 0.16),
                      borderRadius: BorderRadius.circular(12),
                    ),
                    child: Column(
                      children: [
                        Text(
                          value,
                          style: GoogleFonts.plusJakartaSans(
                            fontSize: 14,
                            fontWeight: FontWeight.w800,
                            color: Colors.white,
                          ),
                        ),
                        const SizedBox(height: 2),
                        Text(
                          label,
                          style: GoogleFonts.plusJakartaSans(
                            fontSize: 10.5,
                            color: Colors.white.withValues(alpha: 0.88),
                          ),
                        ),
                      ],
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

class _HirerJobCard extends StatelessWidget {
  final JobPostModel job;
  final bool completing;
  final VoidCallback onViewApplicants;
  final VoidCallback? onCallWorker;
  final VoidCallback onMarkCompleted;
  final VoidCallback onLeaveReview;

  const _HirerJobCard({
    required this.job,
    required this.completing,
    required this.onViewApplicants,
    this.onCallWorker,
    required this.onMarkCompleted,
    required this.onLeaveReview,
  });

  @override
  Widget build(BuildContext context) {
    final neededText = DateFormat('MMM d, yyyy').format(job.neededDate);
    final (statusBg, statusFg) = switch (job.status) {
      JobStatus.open => (_kJobsBlueLight, _kJobsBlueDark),
      JobStatus.assigned => (const Color(0xFFFEF3C7), const Color(0xFFB45309)),
      JobStatus.completed => (const Color(0xFFECFDF5), const Color(0xFF047857)),
      JobStatus.cancelled => (const Color(0xFFFEF2F2), const Color(0xFFB91C1C)),
    };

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
              CircleAvatar(
                radius: 17,
                backgroundColor: _kJobsBlueLight,
                child: Icon(job.trade.icon, size: 17, color: _kJobsBlue),
              ),
              const SizedBox(width: 10),
              Expanded(
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Text(
                      job.displayTitle,
                      style: GoogleFonts.plusJakartaSans(
                        fontSize: 15,
                        fontWeight: FontWeight.w800,
                      ),
                    ),
                    Text(
                      '${job.trade.bilingualLabel} · ${job.budgetLabel}',
                      style: GoogleFonts.plusJakartaSans(
                        fontSize: 11.5,
                        color: TeritoryColors.textSecondary,
                      ),
                    ),
                  ],
                ),
              ),
              Container(
                padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 4),
                decoration: BoxDecoration(
                  color: statusBg,
                  borderRadius: BorderRadius.circular(20),
                ),
                child: Text(
                  job.status.label.toUpperCase(),
                  style: GoogleFonts.plusJakartaSans(
                    fontSize: 10.5,
                    fontWeight: FontWeight.w800,
                    color: statusFg,
                  ),
                ),
              ),
            ],
          ),
          const SizedBox(height: 10),
          Text(
            'Needed $neededText${job.locality.isNotEmpty ? ' · ${job.locality}' : ''}',
            style: GoogleFonts.plusJakartaSans(
              fontSize: 12,
              color: TeritoryColors.textSecondary,
            ),
          ),
          if (job.assignedWorker != null) ...[
            const SizedBox(height: 10),
            Container(
              padding: const EdgeInsets.all(10),
              decoration: BoxDecoration(
                color: TeritoryColors.background,
                borderRadius: BorderRadius.circular(12),
              ),
              child: Row(
                children: [
                  CircleAvatar(
                    radius: 16,
                    backgroundColor: _kJobsBlueLight,
                    backgroundImage: job.assignedWorker!.avatarUrl.isNotEmpty
                        ? CachedNetworkImageProvider(
                            job.assignedWorker!.avatarUrl,
                          )
                        : null,
                    child: job.assignedWorker!.avatarUrl.isEmpty
                        ? Text(
                            job.assignedWorker!.displayName[0].toUpperCase(),
                            style: GoogleFonts.plusJakartaSans(
                              fontWeight: FontWeight.w800,
                              color: _kJobsBlue,
                            ),
                          )
                        : null,
                  ),
                  const SizedBox(width: 10),
                  Expanded(
                    child: Text(
                      'Assigned to ${job.assignedWorker!.displayName}',
                      style: GoogleFonts.plusJakartaSans(
                        fontSize: 12.5,
                        fontWeight: FontWeight.w700,
                      ),
                    ),
                  ),
                  if (onCallWorker != null &&
                      job.assignedWorker!.phone.isNotEmpty)
                    IconButton(
                      onPressed: onCallWorker,
                      icon: const Icon(Icons.call_rounded, color: _kJobsBlue),
                      tooltip: 'Call worker',
                    ),
                ],
              ),
            ),
          ],
          const SizedBox(height: 12),
          Wrap(
            spacing: 8,
            runSpacing: 8,
            children: [
              if (job.status == JobStatus.open)
                OutlinedButton.icon(
                  onPressed: onViewApplicants,
                  icon: const Icon(Icons.people_rounded, size: 16),
                  label: Text('Applicants (${job.applicationsCount})'),
                ),
              if (job.status == JobStatus.assigned ||
                  job.status == JobStatus.open)
                FilledButton.icon(
                  style: FilledButton.styleFrom(
                    backgroundColor: const Color(0xFF059669),
                  ),
                  onPressed: completing ? null : onMarkCompleted,
                  icon: completing
                      ? const SizedBox(
                          width: 14,
                          height: 14,
                          child: CircularProgressIndicator(
                            strokeWidth: 2,
                            color: Colors.white,
                          ),
                        )
                      : const Icon(Icons.check_circle_outline_rounded, size: 16),
                  label: const Text('Mark Completed'),
                ),
              if (job.status == JobStatus.completed &&
                  job.assignedWorkerId != null)
                FilledButton.icon(
                  style: FilledButton.styleFrom(
                    backgroundColor: _kJobsBlue,
                  ),
                  onPressed: onLeaveReview,
                  icon: const Icon(Icons.star_rate_rounded, size: 17),
                  label: const Text('Leave Rating & Review'),
                ),
            ],
          ),
        ],
      ),
    );
  }
}

class _WorkerApplicationCard extends StatelessWidget {
  final JobApplicationModel application;
  final JobPostModel job;
  final VoidCallback? onCallHirer;
  final VoidCallback onLeaveReview;

  const _WorkerApplicationCard({
    required this.application,
    required this.job,
    this.onCallHirer,
    required this.onLeaveReview,
  });

  @override
  Widget build(BuildContext context) {
    final neededText = DateFormat('MMM d, yyyy').format(job.neededDate);
    final (badgeBg, badgeFg, badgeText) = switch ((application.status, job.status)) {
      (ApplicationStatus.accepted, JobStatus.completed) => (
          const Color(0xFFECFDF5),
          const Color(0xFF047857),
          'COMPLETED',
        ),
      (ApplicationStatus.accepted, _) => (
          const Color(0xFFFEF3C7),
          const Color(0xFFB45309),
          'ASSIGNED TO YOU',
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
              CircleAvatar(
                radius: 17,
                backgroundColor: _kJobsBlueLight,
                child: Icon(job.trade.icon, size: 17, color: _kJobsBlue),
              ),
              const SizedBox(width: 10),
              Expanded(
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Text(
                      job.displayTitle,
                      style: GoogleFonts.plusJakartaSans(
                        fontSize: 15,
                        fontWeight: FontWeight.w800,
                      ),
                    ),
                    Text(
                      '${job.trade.englishName} · ${job.budgetLabel}',
                      style: GoogleFonts.plusJakartaSans(
                        fontSize: 12,
                        color: TeritoryColors.textSecondary,
                      ),
                    ),
                  ],
                ),
              ),
              Container(
                padding: const EdgeInsets.symmetric(horizontal: 9, vertical: 4),
                decoration: BoxDecoration(
                  color: badgeBg,
                  borderRadius: BorderRadius.circular(20),
                ),
                child: Text(
                  badgeText,
                  style: GoogleFonts.plusJakartaSans(
                    fontSize: 10.5,
                    fontWeight: FontWeight.w800,
                    color: badgeFg,
                  ),
                ),
              ),
            ],
          ),
          const SizedBox(height: 8),
          Text(
            'Needed $neededText${job.locality.isNotEmpty ? ' · ${job.locality}' : ''}',
            style: GoogleFonts.plusJakartaSans(
              fontSize: 12,
              color: TeritoryColors.textSecondary,
            ),
          ),
          if (job.poster != null) ...[
            const SizedBox(height: 6),
            Text(
              'Hirer: ${job.poster!.displayName}',
              style: GoogleFonts.plusJakartaSans(
                fontSize: 12,
                fontWeight: FontWeight.w600,
                color: TeritoryColors.textPrimary,
              ),
            ),
          ],
          const SizedBox(height: 10),
          Wrap(
            spacing: 8,
            runSpacing: 8,
            children: [
              if (onCallHirer != null &&
                  application.status == ApplicationStatus.accepted)
                OutlinedButton.icon(
                  onPressed: onCallHirer,
                  icon: const Icon(Icons.call_rounded, size: 16),
                  label: const Text('Call Hirer'),
                ),
              if (application.status == ApplicationStatus.accepted &&
                  job.status == JobStatus.completed)
                FilledButton.icon(
                  style: FilledButton.styleFrom(backgroundColor: _kJobsBlue),
                  onPressed: onLeaveReview,
                  icon: const Icon(Icons.star_rate_rounded, size: 17),
                  label: const Text('Leave Rating & Review'),
                ),
            ],
          ),
        ],
      ),
    );
  }
}

class _EmptyJobsState extends StatelessWidget {
  final String title;
  final String subtitle;

  const _EmptyJobsState({required this.title, required this.subtitle});

  @override
  Widget build(BuildContext context) {
    return Container(
      padding: const EdgeInsets.all(28),
      decoration: BoxDecoration(
        color: Colors.white,
        borderRadius: BorderRadius.circular(18),
        border: Border.all(color: TeritoryColors.border),
      ),
      child: Column(
        children: [
          const Icon(Icons.assignment_outlined, size: 42, color: _kJobsBlue),
          const SizedBox(height: 10),
          Text(
            title,
            textAlign: TextAlign.center,
            style: GoogleFonts.plusJakartaSans(
              fontSize: 15,
              fontWeight: FontWeight.w800,
            ),
          ),
          const SizedBox(height: 4),
          Text(
            subtitle,
            textAlign: TextAlign.center,
            style: GoogleFonts.plusJakartaSans(
              fontSize: 12.5,
              color: TeritoryColors.textSecondary,
            ),
          ),
        ],
      ),
    );
  }
}
