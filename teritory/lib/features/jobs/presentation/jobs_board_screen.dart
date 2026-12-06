import 'package:cached_network_image/cached_network_image.dart';
import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:google_fonts/google_fonts.dart';
import 'package:intl/intl.dart';
import 'package:url_launcher/url_launcher.dart';

import '../../../core/providers/auth_provider.dart';
import '../../../core/providers/location_provider.dart';
import '../../../core/services/api_service.dart';
import '../../../core/theme/teritory_theme.dart';
import '../../../core/widgets/mode_top_bar.dart';
import '../application/jobs_provider.dart';
import '../data/jobs_models.dart';
import 'labor_map_screen.dart';

const Color _kJobsBlue = Color(0xFF2563EB);
const Color _kJobsBlueLight = Color(0xFFEFF6FF);
const Color _kJobsBlueDark = Color(0xFF1D4ED8);

class JobsBoardScreen extends ConsumerStatefulWidget {
  const JobsBoardScreen({super.key});

  @override
  ConsumerState<JobsBoardScreen> createState() => _JobsBoardScreenState();
}

class _JobsBoardScreenState extends ConsumerState<JobsBoardScreen>
    with SingleTickerProviderStateMixin {
  late final TabController _tabController;
  final TextEditingController _searchController = TextEditingController();

  @override
  void initState() {
    super.initState();
    _tabController = TabController(length: 2, vsync: this);
  }

  @override
  void dispose() {
    _tabController.dispose();
    _searchController.dispose();
    super.dispose();
  }

  Future<void> _openApplyDialog(JobPostModel job) async {
    final noteController = TextEditingController();
    final submitted = await showDialog<bool>(
      context: context,
      builder: (ctx) => AlertDialog(
        shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(20)),
        title: Text(
          'Apply for ${job.displayTitle}',
          style: GoogleFonts.plusJakartaSans(
            fontSize: 16,
            fontWeight: FontWeight.w800,
          ),
        ),
        content: Column(
          mainAxisSize: MainAxisSize.min,
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Text(
              '${job.trade.bilingualLabel} · ${job.budgetLabel}',
              style: GoogleFonts.plusJakartaSans(
                fontSize: 12.5,
                fontWeight: FontWeight.w600,
                color: _kJobsBlue,
              ),
            ),
            const SizedBox(height: 12),
            TextField(
              controller: noteController,
              maxLines: 3,
              decoration: InputDecoration(
                labelText: 'Optional note for hirer',
                hintText:
                    'e.g. Available tomorrow morning, bringing my own tools.',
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
            child: const Text("I'm Available"),
          ),
        ],
      ),
    );

    final note = noteController.text.trim();
    noteController.dispose();

    if (submitted != true || !mounted) return;
    try {
      await ref.read(nearbyJobsProvider.notifier).applyToJob(
            job.id,
            message: note,
          );
      if (!mounted) return;
      ScaffoldMessenger.of(context).showSnackBar(
        const SnackBar(
          content: Text('Availability sent! The hirer has been notified.'),
        ),
      );
    } catch (e) {
      if (!mounted) return;
      ScaffoldMessenger.of(context).showSnackBar(
        SnackBar(
          content: Text(
            e is ApiException ? e.message : 'Failed to apply: $e',
          ),
        ),
      );
    }
  }

  @override
  Widget build(BuildContext context) {
    final bottomPadding = MediaQuery.of(context).padding.bottom;
    final center = ref.watch(mapLocationProvider).valueOrNull?.coordinates;
    final selectedTrade = ref.watch(jobsBoardTradeProvider);

    return Scaffold(
      backgroundColor: TeritoryColors.background,
      appBar: AppBar(
        backgroundColor: Colors.white,
        surfaceTintColor: Colors.white,
        title: Text(
          'Jobs Board',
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
        bottom: TabBar(
          controller: _tabController,
          labelColor: _kJobsBlue,
          unselectedLabelColor: TeritoryColors.textSecondary,
          indicatorColor: _kJobsBlue,
          indicatorWeight: 3,
          labelStyle: GoogleFonts.plusJakartaSans(
            fontSize: 13.5,
            fontWeight: FontWeight.w800,
          ),
          tabs: const [
            Tab(text: 'Open Nearby Jobs'),
            Tab(text: 'My Posted Jobs'),
          ],
        ),
      ),
      body: Stack(
        children: [
          TabBarView(
            controller: _tabController,
            children: [
              // ── Tab 1: Open Nearby Jobs ──
              Column(
                children: [
                  Container(
                    color: Colors.white,
                    padding: const EdgeInsets.fromLTRB(16, 10, 16, 10),
                    child: Column(
                      children: [
                        TextField(
                          controller: _searchController,
                          onChanged: (v) => ref
                              .read(jobsBoardSearchProvider.notifier)
                              .setQuery(v),
                          decoration: InputDecoration(
                            hintText: 'Search nearby jobs or localities...',
                            prefixIcon: const Icon(
                              Icons.search_rounded,
                              color: _kJobsBlue,
                            ),
                            suffixIcon: _searchController.text.isNotEmpty
                                ? IconButton(
                                    icon: const Icon(Icons.close_rounded, size: 18),
                                    onPressed: () {
                                      _searchController.clear();
                                      ref
                                          .read(jobsBoardSearchProvider.notifier)
                                          .clear();
                                      setState(() {});
                                    },
                                  )
                                : null,
                            filled: true,
                            fillColor: TeritoryColors.background,
                            contentPadding: const EdgeInsets.symmetric(
                              vertical: 10,
                            ),
                            border: OutlineInputBorder(
                              borderRadius: BorderRadius.circular(14),
                              borderSide: const BorderSide(
                                color: TeritoryColors.border,
                              ),
                            ),
                            enabledBorder: OutlineInputBorder(
                              borderRadius: BorderRadius.circular(14),
                              borderSide: const BorderSide(
                                color: TeritoryColors.border,
                              ),
                            ),
                          ),
                        ),
                        const SizedBox(height: 8),
                        SizedBox(
                          height: 36,
                          child: ListView(
                            scrollDirection: Axis.horizontal,
                            children: [
                              Padding(
                                padding: const EdgeInsets.only(right: 8),
                                child: ChoiceChip(
                                  label: const Text('All Trades'),
                                  selected: selectedTrade == null,
                                  onSelected: (_) => ref
                                      .read(jobsBoardTradeProvider.notifier)
                                      .setTrade(null),
                                  selectedColor: _kJobsBlue,
                                  showCheckmark: false,
                                  labelStyle: GoogleFonts.plusJakartaSans(
                                    fontSize: 12,
                                    fontWeight: FontWeight.w700,
                                    color: selectedTrade == null
                                        ? Colors.white
                                        : TeritoryColors.textPrimary,
                                  ),
                                ),
                              ),
                              for (final trade in KeralaTrade.values)
                                Padding(
                                  padding: const EdgeInsets.only(right: 8),
                                  child: ChoiceChip(
                                    avatar: Icon(
                                      trade.icon,
                                      size: 14,
                                      color: selectedTrade == trade
                                          ? Colors.white
                                          : _kJobsBlue,
                                    ),
                                    label: Text(
                                      '${trade.englishName} · ${trade.malayalamName}',
                                    ),
                                    selected: selectedTrade == trade,
                                    onSelected: (_) => ref
                                        .read(jobsBoardTradeProvider.notifier)
                                        .setTrade(
                                          selectedTrade == trade ? null : trade,
                                        ),
                                    selectedColor: _kJobsBlue,
                                    showCheckmark: false,
                                    labelStyle: GoogleFonts.plusJakartaSans(
                                      fontSize: 12,
                                      fontWeight: FontWeight.w600,
                                      color: selectedTrade == trade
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
                  Expanded(
                    child: _OpenNearbyJobsList(
                      bottomPadding: bottomPadding,
                      onApply: _openApplyDialog,
                    ),
                  ),
                ],
              ),

              // ── Tab 2: My Posted Jobs ──
              _MyPostedJobsList(bottomPadding: bottomPadding),
            ],
          ),

          // ── Post a Job FAB ──
          Positioned(
            bottom: bottomPadding + 100,
            right: 16,
            child: FloatingActionButton.extended(
              heroTag: 'post_job_board_fab',
              onPressed: () => PostJobSheet.show(
                context,
                initialCenter: center,
                initialTrade: selectedTrade,
              ),
              backgroundColor: _kJobsBlue,
              foregroundColor: Colors.white,
              icon: const Icon(Icons.add_task_rounded),
              label: Text(
                'Post a Job',
                style: GoogleFonts.plusJakartaSans(fontWeight: FontWeight.w700),
              ),
            ),
          ),
        ],
      ),
    );
  }
}

class _OpenNearbyJobsList extends ConsumerWidget {
  final double bottomPadding;
  final ValueChanged<JobPostModel> onApply;

  const _OpenNearbyJobsList({
    required this.bottomPadding,
    required this.onApply,
  });

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final jobsAsync = ref.watch(nearbyJobsProvider);
    final currentUserId = ref.watch(currentUserProvider).id;

    return RefreshIndicator(
      color: _kJobsBlue,
      onRefresh: () => ref.read(nearbyJobsProvider.notifier).refresh(),
      child: jobsAsync.when(
        loading: () => const Center(
          child: CircularProgressIndicator(color: _kJobsBlue),
        ),
        error: (err, _) => ListView(
          padding: EdgeInsets.fromLTRB(24, 60, 24, bottomPadding + 116),
          children: [
            const Icon(
              Icons.cloud_off_rounded,
              size: 44,
              color: TeritoryColors.textMuted,
            ),
            const SizedBox(height: 10),
            Text(
              err is ApiException ? err.message : 'Unable to load nearby jobs',
              textAlign: TextAlign.center,
              style: GoogleFonts.plusJakartaSans(fontWeight: FontWeight.w600),
            ),
            const SizedBox(height: 12),
            Center(
              child: FilledButton.icon(
                style: FilledButton.styleFrom(backgroundColor: _kJobsBlue),
                onPressed: () => ref.read(nearbyJobsProvider.notifier).refresh(),
                icon: const Icon(Icons.refresh_rounded),
                label: const Text('Retry'),
              ),
            ),
          ],
        ),
        data: (jobs) {
          if (jobs.isEmpty) {
            return ListView(
              padding: EdgeInsets.fromLTRB(24, 60, 24, bottomPadding + 116),
              children: [
                const Icon(
                  Icons.work_outline_rounded,
                  size: 48,
                  color: _kJobsBlue,
                ),
                const SizedBox(height: 12),
                Text(
                  'No open jobs nearby right now',
                  textAlign: TextAlign.center,
                  style: GoogleFonts.plusJakartaSans(
                    fontSize: 16,
                    fontWeight: FontWeight.w800,
                  ),
                ),
                const SizedBox(height: 6),
                Text(
                  'Tap "Post a Job" below if you need a skilled worker, or pull to refresh.',
                  textAlign: TextAlign.center,
                  style: GoogleFonts.plusJakartaSans(
                    fontSize: 13,
                    color: TeritoryColors.textSecondary,
                  ),
                ),
              ],
            );
          }

          return ListView.separated(
            padding: EdgeInsets.fromLTRB(16, 14, 16, bottomPadding + 116),
            itemCount: jobs.length,
            separatorBuilder: (_, _) => const SizedBox(height: 12),
            itemBuilder: (_, index) {
              final job = jobs[index];
              final isMine = job.posterId == currentUserId;
              return _JobPostCard(
                job: job,
                trailingAction: isMine
                    ? OutlinedButton.icon(
                        onPressed: () => JobApplicantsSheet.show(context, job),
                        icon: const Icon(
                          Icons.people_alt_rounded,
                          size: 16,
                          color: _kJobsBlue,
                        ),
                        label: Text(
                          'Applicants (${job.applicationsCount})',
                          style: GoogleFonts.plusJakartaSans(
                            fontWeight: FontWeight.w700,
                            color: _kJobsBlue,
                          ),
                        ),
                      )
                    : job.hasApplied
                        ? Container(
                            padding: const EdgeInsets.symmetric(
                              horizontal: 14,
                              vertical: 8,
                            ),
                            decoration: BoxDecoration(
                              color: const Color(0xFFECFDF5),
                              borderRadius: BorderRadius.circular(12),
                            ),
                            child: Row(
                              mainAxisSize: MainAxisSize.min,
                              children: [
                                const Icon(
                                  Icons.check_circle_rounded,
                                  size: 16,
                                  color: Color(0xFF059669),
                                ),
                                const SizedBox(width: 5),
                                Text(
                                  'Applied',
                                  style: GoogleFonts.plusJakartaSans(
                                    fontSize: 12.5,
                                    fontWeight: FontWeight.w800,
                                    color: const Color(0xFF047857),
                                  ),
                                ),
                              ],
                            ),
                          )
                        : FilledButton.icon(
                            style: FilledButton.styleFrom(
                              backgroundColor: _kJobsBlue,
                              shape: RoundedRectangleBorder(
                                borderRadius: BorderRadius.circular(12),
                              ),
                            ),
                            onPressed: () => onApply(job),
                            icon: const Icon(Icons.pan_tool_alt_rounded, size: 16),
                            label: Text(
                              "I'm Available",
                              style: GoogleFonts.plusJakartaSans(
                                fontWeight: FontWeight.w700,
                              ),
                            ),
                          ),
              );
            },
          );
        },
      ),
    );
  }
}

class _MyPostedJobsList extends ConsumerWidget {
  final double bottomPadding;

  const _MyPostedJobsList({required this.bottomPadding});

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final myJobsAsync = ref.watch(myJobsProvider);

    return RefreshIndicator(
      color: _kJobsBlue,
      onRefresh: () => ref.read(myJobsProvider.notifier).refresh(),
      child: myJobsAsync.when(
        loading: () => const Center(
          child: CircularProgressIndicator(color: _kJobsBlue),
        ),
        error: (err, _) => ListView(
          padding: EdgeInsets.fromLTRB(24, 60, 24, bottomPadding + 116),
          children: [
            Text(
              err is ApiException
                  ? err.message
                  : 'Unable to load your posted jobs',
              textAlign: TextAlign.center,
            ),
            const SizedBox(height: 12),
            Center(
              child: FilledButton(
                style: FilledButton.styleFrom(backgroundColor: _kJobsBlue),
                onPressed: () => ref.read(myJobsProvider.notifier).refresh(),
                child: const Text('Retry'),
              ),
            ),
          ],
        ),
        data: (snapshot) {
          final posted = snapshot.postedJobs;
          if (posted.isEmpty) {
            return ListView(
              padding: EdgeInsets.fromLTRB(24, 60, 24, bottomPadding + 116),
              children: [
                const Icon(
                  Icons.post_add_rounded,
                  size: 48,
                  color: _kJobsBlue,
                ),
                const SizedBox(height: 12),
                Text(
                  "You haven't posted any jobs yet",
                  textAlign: TextAlign.center,
                  style: GoogleFonts.plusJakartaSans(
                    fontSize: 16,
                    fontWeight: FontWeight.w800,
                  ),
                ),
                const SizedBox(height: 6),
                Text(
                  'Post a job to receive applications from verified nearby workers.',
                  textAlign: TextAlign.center,
                  style: GoogleFonts.plusJakartaSans(
                    fontSize: 13,
                    color: TeritoryColors.textSecondary,
                  ),
                ),
              ],
            );
          }

          return ListView.separated(
            padding: EdgeInsets.fromLTRB(16, 14, 16, bottomPadding + 116),
            itemCount: posted.length,
            separatorBuilder: (_, _) => const SizedBox(height: 12),
            itemBuilder: (_, index) {
              final job = posted[index];
              return _JobPostCard(
                job: job,
                showStatusChip: true,
                onTap: () => JobApplicantsSheet.show(context, job),
                trailingAction: FilledButton.icon(
                  style: FilledButton.styleFrom(
                    backgroundColor: job.status == JobStatus.open
                        ? _kJobsBlue
                        : TeritoryColors.surfaceContainer,
                    foregroundColor: job.status == JobStatus.open
                        ? Colors.white
                        : TeritoryColors.textPrimary,
                    shape: RoundedRectangleBorder(
                      borderRadius: BorderRadius.circular(12),
                    ),
                  ),
                  onPressed: () => JobApplicantsSheet.show(context, job),
                  icon: const Icon(Icons.people_rounded, size: 16),
                  label: Text(
                    'View Applicants (${job.applicationsCount})',
                    style: GoogleFonts.plusJakartaSans(
                      fontWeight: FontWeight.w700,
                      fontSize: 12.5,
                    ),
                  ),
                ),
              );
            },
          );
        },
      ),
    );
  }
}

class _JobPostCard extends StatelessWidget {
  final JobPostModel job;
  final Widget trailingAction;
  final bool showStatusChip;
  final VoidCallback? onTap;

  const _JobPostCard({
    required this.job,
    required this.trailingAction,
    this.showStatusChip = false,
    this.onTap,
  });

  @override
  Widget build(BuildContext context) {
    final neededText = DateFormat('EEE, MMM d').format(job.neededDate);

    return Material(
      color: Colors.white,
      borderRadius: BorderRadius.circular(18),
      child: InkWell(
        onTap: onTap,
        borderRadius: BorderRadius.circular(18),
        child: Container(
          padding: const EdgeInsets.all(15),
          decoration: BoxDecoration(
            borderRadius: BorderRadius.circular(18),
            border: Border.all(color: TeritoryColors.border),
          ),
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Row(
                children: [
                  Container(
                    padding: const EdgeInsets.symmetric(
                      horizontal: 10,
                      vertical: 5,
                    ),
                    decoration: BoxDecoration(
                      color: _kJobsBlueLight,
                      borderRadius: BorderRadius.circular(20),
                    ),
                    child: Row(
                      mainAxisSize: MainAxisSize.min,
                      children: [
                        Icon(job.trade.icon, size: 14, color: _kJobsBlue),
                        const SizedBox(width: 5),
                        Text(
                          job.trade.bilingualLabel,
                          style: GoogleFonts.plusJakartaSans(
                            fontSize: 11.5,
                            fontWeight: FontWeight.w700,
                            color: _kJobsBlueDark,
                          ),
                        ),
                      ],
                    ),
                  ),
                  const Spacer(),
                  if (showStatusChip)
                    _JobStatusBadge(status: job.status)
                  else
                    Container(
                      padding: const EdgeInsets.symmetric(
                        horizontal: 10,
                        vertical: 4,
                      ),
                      decoration: BoxDecoration(
                        color: const Color(0xFFECFDF5),
                        borderRadius: BorderRadius.circular(20),
                      ),
                      child: Text(
                        job.budgetLabel,
                        style: GoogleFonts.plusJakartaSans(
                          fontSize: 12,
                          fontWeight: FontWeight.w800,
                          color: const Color(0xFF047857),
                        ),
                      ),
                    ),
                ],
              ),
              const SizedBox(height: 10),
              Text(
                job.displayTitle,
                style: GoogleFonts.plusJakartaSans(
                  fontSize: 16,
                  fontWeight: FontWeight.w800,
                  color: TeritoryColors.textPrimary,
                ),
              ),
              const SizedBox(height: 5),
              Text(
                job.description,
                maxLines: 3,
                overflow: TextOverflow.ellipsis,
                style: GoogleFonts.plusJakartaSans(
                  fontSize: 13,
                  height: 1.4,
                  color: TeritoryColors.textSecondary,
                ),
              ),
              if (job.photos.isNotEmpty) ...[
                const SizedBox(height: 10),
                SizedBox(
                  height: 68,
                  child: ListView.separated(
                    scrollDirection: Axis.horizontal,
                    itemCount: job.photos.length,
                    separatorBuilder: (_, _) => const SizedBox(width: 8),
                    itemBuilder: (_, i) => ClipRRect(
                      borderRadius: BorderRadius.circular(10),
                      child: CachedNetworkImage(
                        imageUrl: job.photos[i],
                        width: 68,
                        height: 68,
                        fit: BoxFit.cover,
                      ),
                    ),
                  ),
                ),
              ],
              const SizedBox(height: 10),
              Wrap(
                spacing: 12,
                runSpacing: 6,
                children: [
                  Row(
                    mainAxisSize: MainAxisSize.min,
                    children: [
                      const Icon(
                        Icons.calendar_today_rounded,
                        size: 13,
                        color: TeritoryColors.textMuted,
                      ),
                      const SizedBox(width: 4),
                      Text(
                        'Needed $neededText',
                        style: GoogleFonts.plusJakartaSans(
                          fontSize: 12,
                          fontWeight: FontWeight.w600,
                          color: TeritoryColors.textSecondary,
                        ),
                      ),
                    ],
                  ),
                  if (job.locality.isNotEmpty)
                    Row(
                      mainAxisSize: MainAxisSize.min,
                      children: [
                        const Icon(
                          Icons.location_on_outlined,
                          size: 14,
                          color: TeritoryColors.textMuted,
                        ),
                        const SizedBox(width: 3),
                        Text(
                          job.locality,
                          style: GoogleFonts.plusJakartaSans(
                            fontSize: 12,
                            color: TeritoryColors.textSecondary,
                          ),
                        ),
                      ],
                    ),
                  if (job.distanceKm != null)
                    Text(
                      '${job.distanceKm!.toStringAsFixed(1)} km away',
                      style: GoogleFonts.plusJakartaSans(
                        fontSize: 12,
                        fontWeight: FontWeight.w700,
                        color: _kJobsBlue,
                      ),
                    ),
                ],
              ),
              const SizedBox(height: 12),
              Row(
                children: [
                  if (job.poster != null) ...[
                    CircleAvatar(
                      radius: 13,
                      backgroundColor: _kJobsBlueLight,
                      backgroundImage: job.poster!.avatarUrl.isNotEmpty
                          ? CachedNetworkImageProvider(job.poster!.avatarUrl)
                          : null,
                      child: job.poster!.avatarUrl.isEmpty
                          ? Text(
                              job.poster!.displayName.isNotEmpty
                                  ? job.poster!.displayName[0].toUpperCase()
                                  : 'H',
                              style: GoogleFonts.plusJakartaSans(
                                fontSize: 11,
                                fontWeight: FontWeight.w800,
                                color: _kJobsBlue,
                              ),
                            )
                          : null,
                    ),
                    const SizedBox(width: 7),
                    Expanded(
                      child: Text(
                        job.poster!.displayName,
                        style: GoogleFonts.plusJakartaSans(
                          fontSize: 12,
                          fontWeight: FontWeight.w600,
                          color: TeritoryColors.textSecondary,
                        ),
                        overflow: TextOverflow.ellipsis,
                      ),
                    ),
                  ] else
                    Expanded(
                      child: Text(
                        '${job.applicationsCount} ${job.applicationsCount == 1 ? 'applicant' : 'applicants'}',
                        style: GoogleFonts.plusJakartaSans(
                          fontSize: 12.5,
                          fontWeight: FontWeight.w700,
                          color: TeritoryColors.textSecondary,
                        ),
                      ),
                    ),
                  trailingAction,
                ],
              ),
            ],
          ),
        ),
      ),
    );
  }
}

class _JobStatusBadge extends StatelessWidget {
  final JobStatus status;

  const _JobStatusBadge({required this.status});

  @override
  Widget build(BuildContext context) {
    final (bg, fg) = switch (status) {
      JobStatus.open => (_kJobsBlueLight, _kJobsBlueDark),
      JobStatus.assigned => (const Color(0xFFFEF3C7), const Color(0xFFB45309)),
      JobStatus.completed => (const Color(0xFFECFDF5), const Color(0xFF047857)),
      JobStatus.cancelled => (const Color(0xFFFEF2F2), const Color(0xFFB91C1C)),
    };
    return Container(
      padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 4),
      decoration: BoxDecoration(
        color: bg,
        borderRadius: BorderRadius.circular(20),
      ),
      child: Text(
        status.label.toUpperCase(),
        style: GoogleFonts.plusJakartaSans(
          fontSize: 11,
          fontWeight: FontWeight.w800,
          color: fg,
        ),
      ),
    );
  }
}

// ─── Poster Applicants & Hire/Assign Sheet ───────────────────────────────

class JobApplicantsSheet extends ConsumerStatefulWidget {
  final JobPostModel job;

  const JobApplicantsSheet({super.key, required this.job});

  static Future<void> show(BuildContext context, JobPostModel job) {
    return showModalBottomSheet(
      context: context,
      isScrollControlled: true,
      backgroundColor: Colors.transparent,
      builder: (_) => JobApplicantsSheet(job: job),
    );
  }

  @override
  ConsumerState<JobApplicantsSheet> createState() => _JobApplicantsSheetState();
}

class _JobApplicantsSheetState extends ConsumerState<JobApplicantsSheet> {
  String? _assigningWorkerId;

  Future<void> _assign(JobPostModel job, JobApplicationModel app) async {
    setState(() => _assigningWorkerId = app.workerId);
    try {
      await ref.read(myJobsProvider.notifier).assignWorker(job.id, app.workerId);
      if (!mounted) return;
      Navigator.of(context).pop();
      ScaffoldMessenger.of(context).showSnackBar(
        SnackBar(
          content: Text(
            'Hired ${app.worker?.displayName ?? 'worker'} for ${job.displayTitle}!',
          ),
        ),
      );
    } catch (e) {
      if (!mounted) return;
      setState(() => _assigningWorkerId = null);
      ScaffoldMessenger.of(context).showSnackBar(
        SnackBar(
          content: Text(e is ApiException ? e.message : 'Failed to assign: $e'),
        ),
      );
    }
  }

  Future<void> _call(String phone) async {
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
    final detailAsync = ref.watch(jobDetailProvider(widget.job.id));
    final activeJob = detailAsync.valueOrNull ?? widget.job;
    final applications = activeJob.applications;

    return Container(
      height: MediaQuery.of(context).size.height * 0.78,
      decoration: const BoxDecoration(
        color: Colors.white,
        borderRadius: BorderRadius.vertical(top: Radius.circular(28)),
      ),
      child: Column(
        children: [
          const SizedBox(height: 12),
          Container(
            width: 44,
            height: 5,
            decoration: BoxDecoration(
              color: Colors.grey.shade300,
              borderRadius: BorderRadius.circular(10),
            ),
          ),
          Padding(
            padding: const EdgeInsets.fromLTRB(20, 14, 14, 10),
            child: Row(
              children: [
                Expanded(
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      Text(
                        activeJob.displayTitle,
                        style: GoogleFonts.plusJakartaSans(
                          fontSize: 17,
                          fontWeight: FontWeight.w800,
                        ),
                      ),
                      Text(
                        '${applications.length} ${applications.length == 1 ? 'Applicant' : 'Applicants'} · ${activeJob.status.label}',
                        style: GoogleFonts.plusJakartaSans(
                          fontSize: 12.5,
                          color: TeritoryColors.textSecondary,
                        ),
                      ),
                    ],
                  ),
                ),
                IconButton(
                  onPressed: () => Navigator.of(context).pop(),
                  icon: const Icon(Icons.close_rounded),
                ),
              ],
            ),
          ),
          const Divider(height: 1),
          Expanded(
            child: detailAsync.isLoading && applications.isEmpty
                ? const Center(
                    child: CircularProgressIndicator(color: _kJobsBlue),
                  )
                : applications.isEmpty
                    ? Center(
                        child: Padding(
                          padding: const EdgeInsets.all(24),
                          child: Text(
                            'No workers have applied yet. Nearby workers will see your job on the Jobs Board.',
                            textAlign: TextAlign.center,
                            style: GoogleFonts.plusJakartaSans(
                              color: TeritoryColors.textSecondary,
                            ),
                          ),
                        ),
                      )
                    : ListView.separated(
                        padding: const EdgeInsets.fromLTRB(16, 14, 16, 24),
                        itemCount: applications.length,
                        separatorBuilder: (_, _) => const SizedBox(height: 10),
                        itemBuilder: (_, i) {
                          final app = applications[i];
                          final worker = app.worker;
                          final profile = app.workerProfile;
                          final name = worker?.displayName ?? 'Worker';
                          final isAssigning = _assigningWorkerId == app.workerId;
                          final canAssign = activeJob.status == JobStatus.open &&
                              app.status == ApplicationStatus.pending;

                          return Container(
                            padding: const EdgeInsets.all(14),
                            decoration: BoxDecoration(
                              color: Colors.white,
                              borderRadius: BorderRadius.circular(16),
                              border: Border.all(
                                color: app.status == ApplicationStatus.accepted
                                    ? const Color(0xFF10B981)
                                    : TeritoryColors.border,
                              ),
                            ),
                            child: Column(
                              crossAxisAlignment: CrossAxisAlignment.start,
                              children: [
                                Row(
                                  children: [
                                    CircleAvatar(
                                      radius: 22,
                                      backgroundColor: _kJobsBlueLight,
                                      backgroundImage:
                                          (worker?.avatarUrl ?? '').isNotEmpty
                                              ? CachedNetworkImageProvider(
                                                  worker!.avatarUrl,
                                                )
                                              : null,
                                      child: (worker?.avatarUrl ?? '').isEmpty
                                          ? Text(
                                              name[0].toUpperCase(),
                                              style: GoogleFonts.plusJakartaSans(
                                                fontWeight: FontWeight.w800,
                                                color: _kJobsBlue,
                                              ),
                                            )
                                          : null,
                                    ),
                                    const SizedBox(width: 12),
                                    Expanded(
                                      child: Column(
                                        crossAxisAlignment:
                                            CrossAxisAlignment.start,
                                        children: [
                                          Row(
                                            children: [
                                              Flexible(
                                                child: Text(
                                                  name,
                                                  style: GoogleFonts
                                                      .plusJakartaSans(
                                                    fontSize: 14.5,
                                                    fontWeight: FontWeight.w800,
                                                  ),
                                                  overflow:
                                                      TextOverflow.ellipsis,
                                                ),
                                              ),
                                              if (profile?.isVerified == true) ...[
                                                const SizedBox(width: 4),
                                                const Icon(
                                                  Icons.verified_rounded,
                                                  size: 15,
                                                  color: _kJobsBlue,
                                                ),
                                              ],
                                            ],
                                          ),
                                          if (profile != null)
                                            Text(
                                              '${profile.trade.englishName} · ₹${profile.dailyRate.toStringAsFixed(0)}/day · ★ ${profile.rating.toStringAsFixed(1)} (${profile.jobsCompleted} jobs)',
                                              style: GoogleFonts.plusJakartaSans(
                                                fontSize: 12,
                                                color:
                                                    TeritoryColors.textSecondary,
                                              ),
                                            ),
                                        ],
                                      ),
                                    ),
                                  ],
                                ),
                                if (app.message.isNotEmpty) ...[
                                  const SizedBox(height: 10),
                                  Container(
                                    width: double.infinity,
                                    padding: const EdgeInsets.all(10),
                                    decoration: BoxDecoration(
                                      color: TeritoryColors.background,
                                      borderRadius: BorderRadius.circular(10),
                                    ),
                                    child: Text(
                                      '"${app.message}"',
                                      style: GoogleFonts.plusJakartaSans(
                                        fontSize: 12.5,
                                        color: TeritoryColors.textPrimary,
                                      ),
                                    ),
                                  ),
                                ],
                                const SizedBox(height: 12),
                                Row(
                                  children: [
                                    if ((worker?.phone ?? '').isNotEmpty)
                                      OutlinedButton.icon(
                                        onPressed: () => _call(worker!.phone),
                                        icon: const Icon(
                                          Icons.call_rounded,
                                          size: 16,
                                          color: _kJobsBlue,
                                        ),
                                        label: const Text('Call'),
                                      ),
                                    const Spacer(),
                                    if (app.status == ApplicationStatus.accepted)
                                      Container(
                                        padding: const EdgeInsets.symmetric(
                                          horizontal: 12,
                                          vertical: 6,
                                        ),
                                        decoration: BoxDecoration(
                                          color: const Color(0xFFECFDF5),
                                          borderRadius:
                                              BorderRadius.circular(12),
                                        ),
                                        child: Text(
                                          'Hired ✓',
                                          style: GoogleFonts.plusJakartaSans(
                                            fontWeight: FontWeight.w800,
                                            color: const Color(0xFF047857),
                                          ),
                                        ),
                                      )
                                    else if (canAssign)
                                      FilledButton(
                                        style: FilledButton.styleFrom(
                                          backgroundColor: _kJobsBlue,
                                        ),
                                        onPressed: isAssigning
                                            ? null
                                            : () => _assign(activeJob, app),
                                        child: isAssigning
                                            ? const SizedBox(
                                                width: 16,
                                                height: 16,
                                                child:
                                                    CircularProgressIndicator(
                                                  strokeWidth: 2,
                                                  color: Colors.white,
                                                ),
                                              )
                                            : const Text('Hire / Assign'),
                                      )
                                    else
                                      Text(
                                        app.status.label,
                                        style: GoogleFonts.plusJakartaSans(
                                          fontSize: 12,
                                          fontWeight: FontWeight.w700,
                                          color: TeritoryColors.textMuted,
                                        ),
                                      ),
                                  ],
                                ),
                              ],
                            ),
                          );
                        },
                      ),
          ),
        ],
      ),
    );
  }
}
