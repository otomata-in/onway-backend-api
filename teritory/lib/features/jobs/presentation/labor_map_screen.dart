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
import 'package:url_launcher/url_launcher.dart';

import '../../../core/providers/app_mode_provider.dart';
import '../../../core/providers/auth_provider.dart';
import '../../../core/providers/location_provider.dart';
import '../../../core/services/api_service.dart';
import '../../../core/services/location_service.dart';
import '../../../core/theme/mode_theme.dart';
import '../../../core/theme/teritory_theme.dart';
import '../../../core/widgets/mode_top_bar.dart';
import '../application/jobs_provider.dart';
import '../data/jobs_models.dart';
import '../data/jobs_repository.dart';

const Color _kJobsBlue = Color(0xFF2563EB);
const Color _kJobsBlueLight = Color(0xFFEFF6FF);
const Color _kJobsBlueDark = Color(0xFF1D4ED8);

class LaborMapScreen extends ConsumerStatefulWidget {
  const LaborMapScreen({super.key});

  @override
  ConsumerState<LaborMapScreen> createState() => _LaborMapScreenState();
}

class _LaborMapScreenState extends ConsumerState<LaborMapScreen> {
  late final MapController _mapController;
  final _modeTheme = TeritoryModeTheme.jobsLabors;

  @override
  void initState() {
    super.initState();
    _mapController = MapController();
  }

  @override
  void dispose() {
    _mapController.dispose();
    super.dispose();
  }

  Future<void> _openSearchSheet() async {
    final current = ref.read(laborMapSearchProvider);
    final controller = TextEditingController(text: current);

    final result = await showModalBottomSheet<String>(
      context: context,
      isScrollControlled: true,
      backgroundColor: Colors.transparent,
      builder: (ctx) => Padding(
        padding: EdgeInsets.only(bottom: MediaQuery.of(ctx).viewInsets.bottom),
        child: Container(
          padding: const EdgeInsets.fromLTRB(20, 14, 20, 24),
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
                const SizedBox(height: 16),
                Text(
                  'Search Workers & Trades',
                  style: GoogleFonts.plusJakartaSans(
                    fontSize: 17,
                    fontWeight: FontWeight.w800,
                    color: TeritoryColors.textPrimary,
                  ),
                ),
                const SizedBox(height: 12),
                TextField(
                  controller: controller,
                  autofocus: true,
                  textInputAction: TextInputAction.search,
                  onSubmitted: (val) => Navigator.of(ctx).pop(val.trim()),
                  decoration: InputDecoration(
                    hintText: 'Name, locality (e.g. Kakkanad), or trade...',
                    prefixIcon: const Icon(Icons.search_rounded, color: _kJobsBlue),
                    suffixIcon: controller.text.isNotEmpty
                        ? IconButton(
                            icon: const Icon(Icons.clear_rounded),
                            onPressed: () => controller.clear(),
                          )
                        : null,
                    filled: true,
                    fillColor: _kJobsBlueLight,
                    border: OutlineInputBorder(
                      borderRadius: BorderRadius.circular(14),
                      borderSide: BorderSide.none,
                    ),
                  ),
                ),
                const SizedBox(height: 14),
                Row(
                  children: [
                    Expanded(
                      child: OutlinedButton(
                        onPressed: () => Navigator.of(ctx).pop(''),
                        child: const Text('Clear'),
                      ),
                    ),
                    const SizedBox(width: 12),
                    Expanded(
                      flex: 2,
                      child: FilledButton(
                        style: FilledButton.styleFrom(
                          backgroundColor: _kJobsBlue,
                        ),
                        onPressed: () =>
                            Navigator.of(ctx).pop(controller.text.trim()),
                        child: const Text('Search'),
                      ),
                    ),
                  ],
                ),
              ],
            ),
          ),
        ),
      ),
    );
    controller.dispose();

    if (result != null && mounted) {
      ref.read(laborMapSearchProvider.notifier).setQuery(result);
    }
  }

  @override
  Widget build(BuildContext context) {
    final location = ref.watch(mapLocationProvider).valueOrNull;
    final center = location?.coordinates ?? MapLocation.fallback.coordinates;
    final selectedTrade = ref.watch(laborMapTradeProvider);
    final availableOnly = ref.watch(laborMapAvailableOnlyProvider);
    final searchQuery = ref.watch(laborMapSearchProvider);
    final workersAsync = ref.watch(mapWorkersProvider);
    final workers = workersAsync.valueOrNull ?? const <WorkerProfileModel>[];
    final bottomPadding = MediaQuery.of(context).padding.bottom;

    return Scaffold(
      extendBodyBehindAppBar: true,
      body: Stack(
        children: [
          // ── Interactive OSM Map ──
          FlutterMap(
            mapController: _mapController,
            options: MapOptions(
              initialCenter: center,
              initialZoom: 13.5,
              minZoom: 4.0,
              maxZoom: 18.0,
            ),
            children: [
              TileLayer(
                urlTemplate: 'https://tile.openstreetmap.org/{z}/{x}/{y}.png',
                userAgentPackageName: 'com.teritory.app',
              ),
              MarkerLayer(
                markers: [
                  // Current location marker
                  Marker(
                    point: center,
                    width: 44,
                    height: 44,
                    child: Container(
                      decoration: BoxDecoration(
                        shape: BoxShape.circle,
                        color: _kJobsBlue.withValues(alpha: 0.18),
                      ),
                      child: Center(
                        child: Container(
                          width: 16,
                          height: 16,
                          decoration: BoxDecoration(
                            shape: BoxShape.circle,
                            color: _kJobsBlue,
                            border: Border.all(color: Colors.white, width: 3),
                            boxShadow: [
                              BoxShadow(
                                color: _kJobsBlue.withValues(alpha: 0.4),
                                blurRadius: 8,
                              ),
                            ],
                          ),
                        ),
                      ),
                    ),
                  ),
                  // Worker markers
                  for (final worker in workers)
                    Marker(
                      point: LatLng(worker.lat, worker.lng),
                      width: 78,
                      height: 70,
                      child: _WorkerMapPin(
                        worker: worker,
                        onTap: () {
                          HapticFeedback.lightImpact();
                          WorkerProfileSheet.show(context, worker);
                        },
                      ),
                    ),
                ],
              ),
            ],
          ),

          // ── Top Floating Bar & 23-Trade Filter Strip ──
          SafeArea(
            child: Padding(
              padding: const EdgeInsets.fromLTRB(14, 8, 14, 0),
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                mainAxisSize: MainAxisSize.min,
                children: [
                  ModeTopBar(
                    mode: TeritoryMode.jobsLabors,
                    onSearchTap: _openSearchSheet,
                    searchTooltip: 'Search workers & trades',
                  ),
                  const SizedBox(height: 10),
                  // Available Only toggle + 23 Trade Filter Chips
                  SizedBox(
                    height: 40,
                    child: ListView(
                      scrollDirection: Axis.horizontal,
                      children: [
                        Padding(
                          padding: const EdgeInsets.only(right: 8),
                          child: FilterChip(
                            avatar: Icon(
                              Icons.circle,
                              size: 11,
                              color: availableOnly
                                  ? const Color(0xFF10B981)
                                  : Colors.grey.shade400,
                            ),
                            label: const Text('Available Only'),
                            selected: availableOnly,
                            onSelected: (_) => ref
                                .read(laborMapAvailableOnlyProvider.notifier)
                                .toggle(),
                            selectedColor: const Color(0xFFECFDF5),
                            checkmarkColor: const Color(0xFF059669),
                            showCheckmark: false,
                            labelStyle: GoogleFonts.plusJakartaSans(
                              fontSize: 12,
                              fontWeight: FontWeight.w700,
                              color: availableOnly
                                  ? const Color(0xFF047857)
                                  : TeritoryColors.textPrimary,
                            ),
                            backgroundColor: Colors.white,
                            side: BorderSide(
                              color: availableOnly
                                  ? const Color(0xFF10B981)
                                  : _modeTheme.primary.withValues(alpha: 0.25),
                            ),
                            shape: RoundedRectangleBorder(
                              borderRadius: BorderRadius.circular(20),
                            ),
                          ),
                        ),
                        Padding(
                          padding: const EdgeInsets.only(right: 8),
                          child: FilterChip(
                            label: const Text('All Trades · എല്ലാം'),
                            selected: selectedTrade == null,
                            onSelected: (_) => ref
                                .read(laborMapTradeProvider.notifier)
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
                            backgroundColor: Colors.white,
                            side: BorderSide(
                              color: _kJobsBlue.withValues(alpha: 0.3),
                            ),
                            shape: RoundedRectangleBorder(
                              borderRadius: BorderRadius.circular(20),
                            ),
                          ),
                        ),
                        for (final trade in KeralaTrade.values)
                          Padding(
                            padding: const EdgeInsets.only(right: 8),
                            child: FilterChip(
                              avatar: Icon(
                                trade.icon,
                                size: 15,
                                color: selectedTrade == trade
                                    ? Colors.white
                                    : _kJobsBlue,
                              ),
                              label: Text(
                                '${trade.englishName} · ${trade.malayalamName}',
                              ),
                              selected: selectedTrade == trade,
                              onSelected: (_) => ref
                                  .read(laborMapTradeProvider.notifier)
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
                              backgroundColor: Colors.white,
                              side: BorderSide(
                                color: _kJobsBlue.withValues(alpha: 0.25),
                              ),
                              shape: RoundedRectangleBorder(
                                borderRadius: BorderRadius.circular(20),
                              ),
                            ),
                          ),
                      ],
                    ),
                  ),
                  const SizedBox(height: 8),
                  // Status banner (worker count, search badge, or error retry)
                  Row(
                    children: [
                      Container(
                        padding: const EdgeInsets.symmetric(
                          horizontal: 12,
                          vertical: 6,
                        ),
                        decoration: BoxDecoration(
                          color: Colors.white.withValues(alpha: 0.95),
                          borderRadius: BorderRadius.circular(20),
                          boxShadow: [
                            BoxShadow(
                              color: Colors.black.withValues(alpha: 0.08),
                              blurRadius: 10,
                            ),
                          ],
                        ),
                        child: workersAsync.when(
                          loading: () => Row(
                            mainAxisSize: MainAxisSize.min,
                            children: [
                              const SizedBox(
                                width: 12,
                                height: 12,
                                child: CircularProgressIndicator(
                                  strokeWidth: 2,
                                  color: _kJobsBlue,
                                ),
                              ),
                              const SizedBox(width: 8),
                              Text(
                                'Finding nearby workers...',
                                style: GoogleFonts.plusJakartaSans(
                                  fontSize: 11.5,
                                  fontWeight: FontWeight.w600,
                                  color: TeritoryColors.textSecondary,
                                ),
                              ),
                            ],
                          ),
                          error: (err, _) => InkWell(
                            onTap: () =>
                                ref.read(mapWorkersProvider.notifier).refresh(),
                            child: Row(
                              mainAxisSize: MainAxisSize.min,
                              children: [
                                const Icon(
                                  Icons.refresh_rounded,
                                  size: 14,
                                  color: TeritoryColors.expiredRed,
                                ),
                                const SizedBox(width: 6),
                                Text(
                                  err is ApiException
                                      ? 'Retry (${err.message})'
                                      : 'Could not load workers · Tap to retry',
                                  style: GoogleFonts.plusJakartaSans(
                                    fontSize: 11.5,
                                    fontWeight: FontWeight.w600,
                                    color: TeritoryColors.expiredRed,
                                  ),
                                ),
                              ],
                            ),
                          ),
                          data: (list) => Row(
                            mainAxisSize: MainAxisSize.min,
                            children: [
                              const Icon(
                                Icons.engineering_rounded,
                                size: 14,
                                color: _kJobsBlue,
                              ),
                              const SizedBox(width: 6),
                              Text(
                                '${list.length} ${list.length == 1 ? 'worker' : 'workers'} nearby',
                                style: GoogleFonts.plusJakartaSans(
                                  fontSize: 11.5,
                                  fontWeight: FontWeight.w700,
                                  color: TeritoryColors.textPrimary,
                                ),
                              ),
                            ],
                          ),
                        ),
                      ),
                      if (searchQuery.isNotEmpty) ...[
                        const SizedBox(width: 8),
                        InputChip(
                          label: Text('"$searchQuery"'),
                          onDeleted: () => ref
                              .read(laborMapSearchProvider.notifier)
                              .clear(),
                          backgroundColor: _kJobsBlueLight,
                          deleteIconColor: _kJobsBlue,
                          labelStyle: GoogleFonts.plusJakartaSans(
                            fontSize: 11.5,
                            fontWeight: FontWeight.w700,
                            color: _kJobsBlueDark,
                          ),
                          visualDensity: VisualDensity.compact,
                        ),
                      ],
                    ],
                  ),
                ],
              ),
            ),
          ),

          // ── Recenter & Refresh Controls ──
          Positioned(
            bottom: bottomPadding + 100,
            left: 16,
            child: Column(
              mainAxisSize: MainAxisSize.min,
              children: [
                FloatingActionButton.small(
                  heroTag: 'jobs_map_refresh',
                  backgroundColor: Colors.white,
                  foregroundColor: _kJobsBlue,
                  onPressed: () =>
                      ref.read(mapWorkersProvider.notifier).refresh(),
                  tooltip: 'Refresh workers',
                  child: const Icon(Icons.refresh_rounded),
                ),
                const SizedBox(height: 8),
                FloatingActionButton.small(
                  heroTag: 'jobs_map_recenter',
                  backgroundColor: Colors.white,
                  foregroundColor: _kJobsBlue,
                  onPressed: () => _mapController.move(center, 14.0),
                  tooltip: 'Center on my location',
                  child: const Icon(Icons.my_location_rounded),
                ),
              ],
            ),
          ),

          // ── Post a Job FAB ──
          Positioned(
            bottom: bottomPadding + 100,
            right: 16,
            child: FloatingActionButton.extended(
              heroTag: 'post_job_map_fab',
              onPressed: () => PostJobSheet.show(
                context,
                initialCenter: center,
                initialTrade: selectedTrade,
              ),
              backgroundColor: _modeTheme.primary,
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

class _WorkerMapPin extends StatelessWidget {
  final WorkerProfileModel worker;
  final VoidCallback onTap;

  const _WorkerMapPin({required this.worker, required this.onTap});

  @override
  Widget build(BuildContext context) {
    final pinColor = worker.isAvailable ? _kJobsBlue : const Color(0xFF64748B);
    final statusColor = worker.isAvailable
        ? const Color(0xFF10B981)
        : const Color(0xFFEF4444);

    return GestureDetector(
      onTap: onTap,
      child: Column(
        mainAxisSize: MainAxisSize.min,
        children: [
          Stack(
            clipBehavior: Clip.none,
            children: [
              Container(
                width: 40,
                height: 40,
                decoration: BoxDecoration(
                  shape: BoxShape.circle,
                  color: pinColor,
                  border: Border.all(color: Colors.white, width: 2.5),
                  boxShadow: [
                    BoxShadow(
                      color: pinColor.withValues(alpha: 0.35),
                      blurRadius: 8,
                      offset: const Offset(0, 3),
                    ),
                  ],
                ),
                child: Icon(
                  worker.trade.icon,
                  size: 19,
                  color: Colors.white,
                ),
              ),
              Positioned(
                top: -1,
                right: -1,
                child: Container(
                  width: 13,
                  height: 13,
                  decoration: BoxDecoration(
                    shape: BoxShape.circle,
                    color: statusColor,
                    border: Border.all(color: Colors.white, width: 2),
                  ),
                ),
              ),
            ],
          ),
          const SizedBox(height: 3),
          Container(
            padding: const EdgeInsets.symmetric(horizontal: 6, vertical: 2),
            decoration: BoxDecoration(
              color: Colors.white,
              borderRadius: BorderRadius.circular(10),
              border: Border.all(color: pinColor.withValues(alpha: 0.3)),
              boxShadow: [
                BoxShadow(
                  color: Colors.black.withValues(alpha: 0.12),
                  blurRadius: 4,
                ),
              ],
            ),
            child: Text(
              '₹${worker.dailyRate.toStringAsFixed(0)}',
              style: GoogleFonts.plusJakartaSans(
                fontSize: 10,
                fontWeight: FontWeight.w800,
                color: pinColor,
              ),
            ),
          ),
        ],
      ),
    );
  }
}

// ─── Worker Profile Bottom Sheet ──────────────────────────────────────────

class WorkerProfileSheet extends ConsumerWidget {
  final WorkerProfileModel worker;

  const WorkerProfileSheet({super.key, required this.worker});

  static Future<void> show(BuildContext context, WorkerProfileModel worker) {
    return showModalBottomSheet(
      context: context,
      isScrollControlled: true,
      backgroundColor: Colors.transparent,
      builder: (_) => WorkerProfileSheet(worker: worker),
    );
  }

  Future<void> _callWorker(BuildContext context, String phone) async {
    final cleaned = phone.trim();
    if (cleaned.isEmpty) {
      ScaffoldMessenger.of(context).showSnackBar(
        const SnackBar(content: Text('Phone number not provided by worker')),
      );
      return;
    }
    final uri = Uri(scheme: 'tel', path: cleaned);
    final launched = await launchUrl(uri, mode: LaunchMode.externalApplication);
    if (!launched && context.mounted) {
      ScaffoldMessenger.of(context).showSnackBar(
        SnackBar(content: Text('Could not open dialer for $cleaned')),
      );
    }
  }

  Future<void> _hireWorker(
    BuildContext context,
    WidgetRef ref,
    WorkerProfileModel currentWorker,
  ) async {
    final currentUserId = ref.read(currentUserProvider).id;
    if (currentUserId == currentWorker.userId) {
      ScaffoldMessenger.of(context).showSnackBar(
        const SnackBar(content: Text('This is your own worker profile')),
      );
      return;
    }

    final myJobs = ref.read(myJobsProvider).valueOrNull;
    final openJobs = (myJobs?.postedJobs ?? const <JobPostModel>[])
        .where((j) => j.status == JobStatus.open)
        .toList();

    if (openJobs.isEmpty) {
      Navigator.of(context).pop();
      await PostJobSheet.show(
        context,
        initialTrade: currentWorker.trade,
        initialCenter: LatLng(currentWorker.lat, currentWorker.lng),
        suggestedTitle: 'Need ${currentWorker.trade.englishName}',
      );
      return;
    }

    await showModalBottomSheet<void>(
      context: context,
      backgroundColor: Colors.white,
      shape: const RoundedRectangleBorder(
        borderRadius: BorderRadius.vertical(top: Radius.circular(24)),
      ),
      builder: (ctx) => SafeArea(
        child: Padding(
          padding: const EdgeInsets.fromLTRB(20, 14, 20, 20),
          child: Column(
            mainAxisSize: MainAxisSize.min,
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Text(
                'Hire ${currentWorker.displayName}',
                style: GoogleFonts.plusJakartaSans(
                  fontSize: 17,
                  fontWeight: FontWeight.w800,
                ),
              ),
              const SizedBox(height: 4),
              Text(
                'Assign one of your open jobs or post a new job',
                style: GoogleFonts.plusJakartaSans(
                  fontSize: 12.5,
                  color: TeritoryColors.textSecondary,
                ),
              ),
              const SizedBox(height: 12),
              ConstrainedBox(
                constraints: const BoxConstraints(maxHeight: 240),
                child: ListView.separated(
                  shrinkWrap: true,
                  itemCount: openJobs.length,
                  separatorBuilder: (_, _) => const SizedBox(height: 8),
                  itemBuilder: (_, i) {
                    final job = openJobs[i];
                    return ListTile(
                      shape: RoundedRectangleBorder(
                        borderRadius: BorderRadius.circular(14),
                        side: const BorderSide(color: TeritoryColors.border),
                      ),
                      leading: CircleAvatar(
                        backgroundColor: _kJobsBlueLight,
                        child: Icon(job.trade.icon, color: _kJobsBlue, size: 18),
                      ),
                      title: Text(
                        job.displayTitle,
                        style: GoogleFonts.plusJakartaSans(
                          fontWeight: FontWeight.w700,
                          fontSize: 14,
                        ),
                      ),
                      subtitle: Text(
                        '${job.trade.englishName} · ${job.budgetLabel}',
                        style: GoogleFonts.plusJakartaSans(fontSize: 12),
                      ),
                      trailing: FilledButton(
                        style: FilledButton.styleFrom(
                          backgroundColor: _kJobsBlue,
                        ),
                        onPressed: () async {
                          Navigator.of(ctx).pop();
                          try {
                            await ref
                                .read(myJobsProvider.notifier)
                                .assignWorker(job.id, currentWorker.userId);
                            if (context.mounted) {
                              Navigator.of(context).pop();
                              ScaffoldMessenger.of(context).showSnackBar(
                                SnackBar(
                                  content: Text(
                                    'Hired ${currentWorker.displayName} for ${job.displayTitle}',
                                  ),
                                ),
                              );
                            }
                          } catch (e) {
                            if (context.mounted) {
                              ScaffoldMessenger.of(context).showSnackBar(
                                SnackBar(content: Text('Failed to hire: $e')),
                              );
                            }
                          }
                        },
                        child: const Text('Assign'),
                      ),
                    );
                  },
                ),
              ),
              const SizedBox(height: 12),
              SizedBox(
                width: double.infinity,
                child: OutlinedButton.icon(
                  onPressed: () {
                    Navigator.of(ctx).pop();
                    Navigator.of(context).pop();
                    PostJobSheet.show(
                      context,
                      initialTrade: currentWorker.trade,
                      initialCenter: LatLng(currentWorker.lat, currentWorker.lng),
                      suggestedTitle: 'Need ${currentWorker.trade.englishName}',
                    );
                  },
                  icon: const Icon(Icons.add_task_rounded, color: _kJobsBlue),
                  label: Text(
                    'Post a New ${currentWorker.trade.englishName} Job',
                    style: GoogleFonts.plusJakartaSans(
                      fontWeight: FontWeight.w700,
                      color: _kJobsBlue,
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

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final detailAsync = ref.watch(workerDetailProvider(worker.id));
    final activeWorker = detailAsync.valueOrNull ?? worker;

    return Container(
      height: MediaQuery.of(context).size.height * 0.84,
      decoration: const BoxDecoration(
        color: Colors.white,
        borderRadius: BorderRadius.vertical(top: Radius.circular(28)),
      ),
      child: Column(
        children: [
          Center(
            child: Container(
              margin: const EdgeInsets.only(top: 12, bottom: 8),
              width: 44,
              height: 5,
              decoration: BoxDecoration(
                color: Colors.grey.shade300,
                borderRadius: BorderRadius.circular(10),
              ),
            ),
          ),
          Expanded(
            child: ListView(
              padding: const EdgeInsets.fromLTRB(20, 8, 20, 20),
              children: [
                // ── Header ──
                Row(
                  children: [
                    _WorkerAvatar(
                      name: activeWorker.displayName,
                      avatarUrl: activeWorker.avatarUrl,
                      radius: 32,
                    ),
                    const SizedBox(width: 14),
                    Expanded(
                      child: Column(
                        crossAxisAlignment: CrossAxisAlignment.start,
                        children: [
                          Row(
                            children: [
                              Flexible(
                                child: Text(
                                  activeWorker.displayName,
                                  style: GoogleFonts.plusJakartaSans(
                                    fontSize: 19,
                                    fontWeight: FontWeight.w800,
                                    color: TeritoryColors.textPrimary,
                                  ),
                                  overflow: TextOverflow.ellipsis,
                                ),
                              ),
                              if (activeWorker.isVerified) ...[
                                const SizedBox(width: 6),
                                const Icon(
                                  Icons.verified_rounded,
                                  size: 19,
                                  color: _kJobsBlue,
                                ),
                              ],
                            ],
                          ),
                          const SizedBox(height: 6),
                          Wrap(
                            spacing: 6,
                            runSpacing: 6,
                            children: [
                              Container(
                                padding: const EdgeInsets.symmetric(
                                  horizontal: 10,
                                  vertical: 4,
                                ),
                                decoration: BoxDecoration(
                                  color: _kJobsBlueLight,
                                  borderRadius: BorderRadius.circular(20),
                                ),
                                child: Row(
                                  mainAxisSize: MainAxisSize.min,
                                  children: [
                                    Icon(
                                      activeWorker.trade.icon,
                                      size: 14,
                                      color: _kJobsBlue,
                                    ),
                                    const SizedBox(width: 5),
                                    Text(
                                      activeWorker.trade.bilingualLabel,
                                      style: GoogleFonts.plusJakartaSans(
                                        fontSize: 12,
                                        fontWeight: FontWeight.w700,
                                        color: _kJobsBlueDark,
                                      ),
                                    ),
                                  ],
                                ),
                              ),
                              Container(
                                padding: const EdgeInsets.symmetric(
                                  horizontal: 9,
                                  vertical: 4,
                                ),
                                decoration: BoxDecoration(
                                  color: activeWorker.isAvailable
                                      ? const Color(0xFFECFDF5)
                                      : const Color(0xFFFEF2F2),
                                  borderRadius: BorderRadius.circular(20),
                                ),
                                child: Text(
                                  activeWorker.isAvailable
                                      ? '● Available'
                                      : '● Busy',
                                  style: GoogleFonts.plusJakartaSans(
                                    fontSize: 11.5,
                                    fontWeight: FontWeight.w700,
                                    color: activeWorker.isAvailable
                                        ? const Color(0xFF047857)
                                        : const Color(0xFFB91C1C),
                                  ),
                                ),
                              ),
                            ],
                          ),
                        ],
                      ),
                    ),
                  ],
                ),
                const SizedBox(height: 18),

                // ── Key Metrics Row ──
                Row(
                  children: [
                    _MetricBox(
                      label: 'Daily Rate',
                      value: '₹${activeWorker.dailyRate.toStringAsFixed(0)}',
                      icon: Icons.currency_rupee_rounded,
                      color: _kJobsBlue,
                    ),
                    const SizedBox(width: 10),
                    _MetricBox(
                      label: 'Rating',
                      value: activeWorker.rating.toStringAsFixed(1),
                      icon: Icons.star_rounded,
                      color: const Color(0xFFF59E0B),
                    ),
                    const SizedBox(width: 10),
                    _MetricBox(
                      label: 'Jobs Done',
                      value: '${activeWorker.jobsCompleted}',
                      icon: Icons.check_circle_rounded,
                      color: const Color(0xFF10B981),
                    ),
                  ],
                ),
                const SizedBox(height: 14),

                // ── Details Chips ──
                Wrap(
                  spacing: 8,
                  runSpacing: 8,
                  children: [
                    _InfoBadge(
                      icon: Icons.work_history_rounded,
                      text: '${activeWorker.experience} yrs experience',
                    ),
                    _InfoBadge(
                      icon: Icons.radar_rounded,
                      text:
                          'Covers ${activeWorker.serviceRadiusKm.toStringAsFixed(0)} km',
                    ),
                    if (activeWorker.locality.isNotEmpty)
                      _InfoBadge(
                        icon: Icons.location_on_rounded,
                        text: activeWorker.locality,
                      ),
                    if (worker.distanceKm != null)
                      _InfoBadge(
                        icon: Icons.near_me_rounded,
                        text: '${worker.distanceKm!.toStringAsFixed(1)} km away',
                      ),
                  ],
                ),
                const SizedBox(height: 18),

                // ── Bio ──
                Text(
                  'About & Skills',
                  style: GoogleFonts.plusJakartaSans(
                    fontSize: 15,
                    fontWeight: FontWeight.w800,
                    color: TeritoryColors.textPrimary,
                  ),
                ),
                const SizedBox(height: 6),
                Container(
                  padding: const EdgeInsets.all(14),
                  decoration: BoxDecoration(
                    color: TeritoryColors.background,
                    borderRadius: BorderRadius.circular(14),
                    border: Border.all(color: TeritoryColors.border),
                  ),
                  child: Text(
                    activeWorker.bio.isNotEmpty
                        ? activeWorker.bio
                        : 'Experienced ${activeWorker.trade.englishName} (${activeWorker.trade.malayalamName}) available for daily-wage and fixed tasks.',
                    style: GoogleFonts.plusJakartaSans(
                      fontSize: 13.5,
                      height: 1.45,
                      color: TeritoryColors.textSecondary,
                    ),
                  ),
                ),
                const SizedBox(height: 20),

                // ── Reviews ──
                Row(
                  children: [
                    Text(
                      'Reviews & Feedback',
                      style: GoogleFonts.plusJakartaSans(
                        fontSize: 15,
                        fontWeight: FontWeight.w800,
                        color: TeritoryColors.textPrimary,
                      ),
                    ),
                    const Spacer(),
                    if (detailAsync.isLoading)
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
                if (activeWorker.reviews.isEmpty)
                  Container(
                    padding: const EdgeInsets.all(16),
                    decoration: BoxDecoration(
                      color: TeritoryColors.background,
                      borderRadius: BorderRadius.circular(14),
                    ),
                    child: Text(
                      detailAsync.isLoading
                          ? 'Loading reviews...'
                          : 'No written reviews yet.',
                      style: GoogleFonts.plusJakartaSans(
                        fontSize: 13,
                        color: TeritoryColors.textSecondary,
                      ),
                    ),
                  )
                else
                  ...activeWorker.reviews.map((review) => _ReviewCard(review: review)),
              ],
            ),
          ),

          // ── Call / Hire CTA Bar ──
          Container(
            padding: const EdgeInsets.fromLTRB(20, 12, 20, 16),
            decoration: const BoxDecoration(
              color: Colors.white,
              border: Border(top: BorderSide(color: TeritoryColors.border)),
            ),
            child: SafeArea(
              top: false,
              child: Row(
                children: [
                  Expanded(
                    child: OutlinedButton.icon(
                      onPressed: () => _callWorker(context, activeWorker.phone),
                      style: OutlinedButton.styleFrom(
                        padding: const EdgeInsets.symmetric(vertical: 14),
                        side: const BorderSide(color: _kJobsBlue),
                        shape: RoundedRectangleBorder(
                          borderRadius: BorderRadius.circular(14),
                        ),
                      ),
                      icon: const Icon(Icons.call_rounded, color: _kJobsBlue),
                      label: Text(
                        'Call',
                        style: GoogleFonts.plusJakartaSans(
                          fontWeight: FontWeight.w700,
                          color: _kJobsBlue,
                        ),
                      ),
                    ),
                  ),
                  const SizedBox(width: 12),
                  Expanded(
                    flex: 2,
                    child: FilledButton.icon(
                      onPressed: () => _hireWorker(context, ref, activeWorker),
                      style: FilledButton.styleFrom(
                        backgroundColor: _kJobsBlue,
                        padding: const EdgeInsets.symmetric(vertical: 14),
                        shape: RoundedRectangleBorder(
                          borderRadius: BorderRadius.circular(14),
                        ),
                      ),
                      icon: const Icon(Icons.handshake_rounded),
                      label: Text(
                        'Hire Worker',
                        style: GoogleFonts.plusJakartaSans(
                          fontWeight: FontWeight.w700,
                        ),
                      ),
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

class _WorkerAvatar extends StatelessWidget {
  final String name;
  final String avatarUrl;
  final double radius;

  const _WorkerAvatar({
    required this.name,
    required this.avatarUrl,
    this.radius = 24,
  });

  @override
  Widget build(BuildContext context) {
    final initial = name.trim().isNotEmpty ? name.trim()[0].toUpperCase() : 'W';
    if (avatarUrl.isNotEmpty) {
      return CircleAvatar(
        radius: radius,
        backgroundColor: _kJobsBlueLight,
        backgroundImage: CachedNetworkImageProvider(avatarUrl),
      );
    }
    return CircleAvatar(
      radius: radius,
      backgroundColor: _kJobsBlueLight,
      child: Text(
        initial,
        style: GoogleFonts.plusJakartaSans(
          fontSize: radius * 0.72,
          fontWeight: FontWeight.w800,
          color: _kJobsBlue,
        ),
      ),
    );
  }
}

class _MetricBox extends StatelessWidget {
  final String label;
  final String value;
  final IconData icon;
  final Color color;

  const _MetricBox({
    required this.label,
    required this.value,
    required this.icon,
    required this.color,
  });

  @override
  Widget build(BuildContext context) {
    return Expanded(
      child: Container(
        padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 12),
        decoration: BoxDecoration(
          color: color.withValues(alpha: 0.08),
          borderRadius: BorderRadius.circular(14),
        ),
        child: Column(
          children: [
            Icon(icon, size: 18, color: color),
            const SizedBox(height: 4),
            Text(
              value,
              style: GoogleFonts.plusJakartaSans(
                fontSize: 15,
                fontWeight: FontWeight.w800,
                color: TeritoryColors.textPrimary,
              ),
            ),
            Text(
              label,
              style: GoogleFonts.plusJakartaSans(
                fontSize: 11,
                color: TeritoryColors.textSecondary,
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
  final String text;

  const _InfoBadge({required this.icon, required this.text});

  @override
  Widget build(BuildContext context) {
    return Container(
      padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 6),
      decoration: BoxDecoration(
        color: TeritoryColors.surfaceContainer,
        borderRadius: BorderRadius.circular(20),
      ),
      child: Row(
        mainAxisSize: MainAxisSize.min,
        children: [
          Icon(icon, size: 14, color: TeritoryColors.textSecondary),
          const SizedBox(width: 5),
          Text(
            text,
            style: GoogleFonts.plusJakartaSans(
              fontSize: 12,
              fontWeight: FontWeight.w600,
              color: TeritoryColors.textPrimary,
            ),
          ),
        ],
      ),
    );
  }
}

class _ReviewCard extends StatelessWidget {
  final JobReviewModel review;

  const _ReviewCard({required this.review});

  @override
  Widget build(BuildContext context) {
    final reviewerName = review.reviewer?.displayName ?? 'Hirer';
    final dateText = DateFormat('MMM d, yyyy').format(review.createdAt);

    return Container(
      margin: const EdgeInsets.only(bottom: 10),
      padding: const EdgeInsets.all(14),
      decoration: BoxDecoration(
        color: Colors.white,
        borderRadius: BorderRadius.circular(14),
        border: Border.all(color: TeritoryColors.border),
      ),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Row(
            children: [
              _WorkerAvatar(
                name: reviewerName,
                avatarUrl: review.reviewer?.avatarUrl ?? '',
                radius: 16,
              ),
              const SizedBox(width: 10),
              Expanded(
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Text(
                      reviewerName,
                      style: GoogleFonts.plusJakartaSans(
                        fontSize: 13,
                        fontWeight: FontWeight.w700,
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
                children: List.generate(
                  5,
                  (i) => Icon(
                    i < review.rating
                        ? Icons.star_rounded
                        : Icons.star_outline_rounded,
                    size: 16,
                    color: const Color(0xFFF59E0B),
                  ),
                ),
              ),
            ],
          ),
          if (review.comment.isNotEmpty) ...[
            const SizedBox(height: 8),
            Text(
              review.comment,
              style: GoogleFonts.plusJakartaSans(
                fontSize: 13,
                color: TeritoryColors.textSecondary,
                height: 1.4,
              ),
            ),
          ],
        ],
      ),
    );
  }
}

// ─── Post a Job Bottom Sheet ──────────────────────────────────────────────

class PostJobSheet extends ConsumerStatefulWidget {
  final LatLng? initialCenter;
  final KeralaTrade? initialTrade;
  final String? suggestedTitle;

  const PostJobSheet({
    super.key,
    this.initialCenter,
    this.initialTrade,
    this.suggestedTitle,
  });

  static Future<bool?> show(
    BuildContext context, {
    LatLng? initialCenter,
    KeralaTrade? initialTrade,
    String? suggestedTitle,
  }) {
    return showModalBottomSheet<bool>(
      context: context,
      isScrollControlled: true,
      backgroundColor: Colors.transparent,
      builder: (_) => PostJobSheet(
        initialCenter: initialCenter,
        initialTrade: initialTrade,
        suggestedTitle: suggestedTitle,
      ),
    );
  }

  @override
  ConsumerState<PostJobSheet> createState() => _PostJobSheetState();
}

class _PostJobSheetState extends ConsumerState<PostJobSheet> {
  final _formKey = GlobalKey<FormState>();
  final _titleController = TextEditingController();
  final _descController = TextEditingController();
  final _localityController = TextEditingController();
  final _budgetController = TextEditingController();
  final _pinMapController = MapController();

  late KeralaTrade _selectedTrade;
  late LatLng _selectedPin;
  BudgetType _budgetType = BudgetType.daily;
  DateTime _neededDate = DateTime.now().add(const Duration(days: 1));
  final List<_UploadedPhotoItem> _photos = [];
  bool _uploadingPhoto = false;
  bool _submitting = false;

  @override
  void initState() {
    super.initState();
    _selectedTrade = widget.initialTrade ?? KeralaTrade.plumber;
    _selectedPin = widget.initialCenter ??
        ref.read(mapLocationProvider).valueOrNull?.coordinates ??
        MapLocation.fallback.coordinates;
    if (widget.suggestedTitle != null) {
      _titleController.text = widget.suggestedTitle!;
    }
    _budgetController.text = _selectedTrade.minWageInr.toString();
  }

  @override
  void dispose() {
    _titleController.dispose();
    _descController.dispose();
    _localityController.dispose();
    _budgetController.dispose();
    _pinMapController.dispose();
    super.dispose();
  }

  Future<void> _pickTradeModal() async {
    final picked = await showModalBottomSheet<KeralaTrade>(
      context: context,
      isScrollControlled: true,
      backgroundColor: Colors.white,
      shape: const RoundedRectangleBorder(
        borderRadius: BorderRadius.vertical(top: Radius.circular(24)),
      ),
      builder: (ctx) => _TradePickerSheet(selected: _selectedTrade),
    );
    if (picked != null && mounted) {
      setState(() {
        _selectedTrade = picked;
        if (_budgetController.text.trim().isEmpty) {
          _budgetController.text = picked.minWageInr.toString();
        }
      });
    }
  }

  Future<void> _pickNeededDate() async {
    final now = DateTime.now();
    final chosen = await showDatePicker(
      context: context,
      initialDate: _neededDate.isBefore(now) ? now : _neededDate,
      firstDate: DateTime(now.year, now.month, now.day),
      lastDate: now.add(const Duration(days: 180)),
      builder: (ctx, child) => Theme(
        data: Theme.of(ctx).copyWith(
          colorScheme: const ColorScheme.light(primary: _kJobsBlue),
        ),
        child: child!,
      ),
    );
    if (chosen != null && mounted) {
      setState(() => _neededDate = chosen);
    }
  }

  Future<void> _pickAndUploadPhoto(ImageSource source) async {
    try {
      final picker = ImagePicker();
      final picked = await picker.pickImage(
        source: source,
        maxWidth: 1280,
        maxHeight: 1280,
        imageQuality: 85,
      );
      if (picked == null) return;

      setState(() => _uploadingPhoto = true);
      final remoteUrl = await JobsRepository.instance.uploadJobPhoto(picked.path);
      if (!mounted) return;
      setState(() {
        _photos.add(_UploadedPhotoItem(localPath: picked.path, url: remoteUrl));
        _uploadingPhoto = false;
      });
    } catch (e) {
      if (!mounted) return;
      setState(() => _uploadingPhoto = false);
      ScaffoldMessenger.of(context).showSnackBar(
        SnackBar(content: Text('Photo upload failed: $e')),
      );
    }
  }

  void _showPhotoOptions() {
    showModalBottomSheet<void>(
      context: context,
      backgroundColor: Colors.white,
      shape: const RoundedRectangleBorder(
        borderRadius: BorderRadius.vertical(top: Radius.circular(20)),
      ),
      builder: (ctx) => SafeArea(
        child: Wrap(
          children: [
            ListTile(
              leading: const Icon(Icons.camera_alt_rounded, color: _kJobsBlue),
              title: const Text('Take Photo'),
              onTap: () {
                Navigator.of(ctx).pop();
                _pickAndUploadPhoto(ImageSource.camera);
              },
            ),
            ListTile(
              leading: const Icon(Icons.photo_library_rounded, color: _kJobsBlue),
              title: const Text('Choose from Gallery'),
              onTap: () {
                Navigator.of(ctx).pop();
                _pickAndUploadPhoto(ImageSource.gallery);
              },
            ),
          ],
        ),
      ),
    );
  }

  Future<void> _submit() async {
    if (!_formKey.currentState!.validate()) return;
    if (_uploadingPhoto) {
      ScaffoldMessenger.of(context).showSnackBar(
        const SnackBar(content: Text('Please wait for photo upload to finish')),
      );
      return;
    }

    double? budget;
    if (_budgetType != BudgetType.discuss) {
      budget = double.tryParse(_budgetController.text.trim());
    }

    setState(() => _submitting = true);
    try {
      await ref.read(nearbyJobsProvider.notifier).createJob(
            trade: _selectedTrade,
            title: _titleController.text.trim(),
            description: _descController.text.trim(),
            locality: _localityController.text.trim(),
            lat: _selectedPin.latitude,
            lng: _selectedPin.longitude,
            budget: budget,
            budgetType: _budgetType,
            neededDate: _neededDate,
            photos: _photos.map((p) => p.url).toList(),
          );
      if (!mounted) return;
      Navigator.of(context).pop(true);
      ScaffoldMessenger.of(context).showSnackBar(
        SnackBar(
          content: Text(
            'Job posted for ${_selectedTrade.englishName} (${_selectedTrade.malayalamName})',
          ),
        ),
      );
    } catch (e) {
      if (!mounted) return;
      setState(() => _submitting = false);
      ScaffoldMessenger.of(context).showSnackBar(
        SnackBar(content: Text('Could not post job: $e')),
      );
    }
  }

  @override
  Widget build(BuildContext context) {
    final dateLabel = DateFormat('EEE, MMM d, yyyy').format(_neededDate);

    return Padding(
      padding: EdgeInsets.only(bottom: MediaQuery.of(context).viewInsets.bottom),
      child: Container(
        height: MediaQuery.of(context).size.height * 0.90,
        decoration: const BoxDecoration(
          color: Colors.white,
          borderRadius: BorderRadius.vertical(top: Radius.circular(28)),
        ),
        child: Column(
          children: [
            Center(
              child: Container(
                margin: const EdgeInsets.only(top: 12, bottom: 6),
                width: 44,
                height: 5,
                decoration: BoxDecoration(
                  color: Colors.grey.shade300,
                  borderRadius: BorderRadius.circular(10),
                ),
              ),
            ),
            Padding(
              padding: const EdgeInsets.symmetric(horizontal: 20, vertical: 6),
              child: Row(
                children: [
                  Container(
                    padding: const EdgeInsets.all(8),
                    decoration: BoxDecoration(
                      color: _kJobsBlueLight,
                      borderRadius: BorderRadius.circular(12),
                    ),
                    child: const Icon(Icons.work_outline_rounded, color: _kJobsBlue),
                  ),
                  const SizedBox(width: 12),
                  Expanded(
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        Text(
                          'Post a Job',
                          style: GoogleFonts.plusJakartaSans(
                            fontSize: 18,
                            fontWeight: FontWeight.w800,
                            color: TeritoryColors.textPrimary,
                          ),
                        ),
                        Text(
                          'Hire local skilled workers near your site',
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
                  ),
                ],
              ),
            ),
            const Divider(height: 1),
            Expanded(
              child: Form(
                key: _formKey,
                child: ListView(
                  padding: const EdgeInsets.fromLTRB(20, 16, 20, 24),
                  children: [
                    Text(
                      'Select Trade (23 Trades)',
                      style: GoogleFonts.plusJakartaSans(
                        fontSize: 13,
                        fontWeight: FontWeight.w700,
                        color: TeritoryColors.textPrimary,
                      ),
                    ),
                    const SizedBox(height: 8),
                    InkWell(
                      onTap: _pickTradeModal,
                      borderRadius: BorderRadius.circular(14),
                      child: Container(
                        padding: const EdgeInsets.all(14),
                        decoration: BoxDecoration(
                          color: _kJobsBlueLight,
                          borderRadius: BorderRadius.circular(14),
                          border: Border.all(
                            color: _kJobsBlue.withValues(alpha: 0.35),
                          ),
                        ),
                        child: Row(
                          children: [
                            CircleAvatar(
                              backgroundColor: _kJobsBlue,
                              child: Icon(
                                _selectedTrade.icon,
                                color: Colors.white,
                                size: 20,
                              ),
                            ),
                            const SizedBox(width: 12),
                            Expanded(
                              child: Column(
                                crossAxisAlignment: CrossAxisAlignment.start,
                                children: [
                                  Text(
                                    _selectedTrade.bilingualLabel,
                                    style: GoogleFonts.plusJakartaSans(
                                      fontSize: 14,
                                      fontWeight: FontWeight.w800,
                                      color: _kJobsBlueDark,
                                    ),
                                  ),
                                  Text(
                                    'Typical Kerala rate: ${_selectedTrade.wageRangeLabel}',
                                    style: GoogleFonts.plusJakartaSans(
                                      fontSize: 11.5,
                                      color: TeritoryColors.textSecondary,
                                    ),
                                  ),
                                ],
                              ),
                            ),
                            const Icon(
                              Icons.keyboard_arrow_down_rounded,
                              color: _kJobsBlue,
                            ),
                          ],
                        ),
                      ),
                    ),
                    const SizedBox(height: 10),
                    SizedBox(
                      height: 36,
                      child: ListView(
                        scrollDirection: Axis.horizontal,
                        children: [
                          for (final trade in KeralaTrade.values)
                            Padding(
                              padding: const EdgeInsets.only(right: 6),
                              child: ChoiceChip(
                                label: Text(trade.englishName),
                                selected: _selectedTrade == trade,
                                onSelected: (_) =>
                                    setState(() => _selectedTrade = trade),
                                selectedColor: _kJobsBlue,
                                labelStyle: GoogleFonts.plusJakartaSans(
                                  fontSize: 11.5,
                                  fontWeight: FontWeight.w600,
                                  color: _selectedTrade == trade
                                      ? Colors.white
                                      : TeritoryColors.textPrimary,
                                ),
                              ),
                            ),
                        ],
                      ),
                    ),
                    const SizedBox(height: 16),

                    // Title & Description
                    TextFormField(
                      controller: _titleController,
                      decoration: InputDecoration(
                        labelText: 'Job Title (Optional)',
                        hintText: 'e.g. Overhead tank pipe leak repair',
                        border: OutlineInputBorder(
                          borderRadius: BorderRadius.circular(14),
                        ),
                      ),
                    ),
                    const SizedBox(height: 12),
                    TextFormField(
                      controller: _descController,
                      maxLines: 3,
                      validator: (v) => (v == null || v.trim().isEmpty)
                          ? 'Please describe the work needed'
                          : null,
                      decoration: InputDecoration(
                        labelText: 'Work Description *',
                        hintText: 'Describe scope, tools needed, floor/access...',
                        border: OutlineInputBorder(
                          borderRadius: BorderRadius.circular(14),
                        ),
                      ),
                    ),
                    const SizedBox(height: 14),

                    // Map Pin Picker
                    Row(
                      children: [
                        Text(
                          'Tap Map Pin for Work Location',
                          style: GoogleFonts.plusJakartaSans(
                            fontSize: 13,
                            fontWeight: FontWeight.w700,
                          ),
                        ),
                        const Spacer(),
                        TextButton.icon(
                          onPressed: () {
                            final gps = ref
                                    .read(mapLocationProvider)
                                    .valueOrNull
                                    ?.coordinates ??
                                MapLocation.fallback.coordinates;
                            setState(() => _selectedPin = gps);
                            _pinMapController.move(gps, 15);
                          },
                          icon: const Icon(Icons.my_location_rounded, size: 16),
                          label: const Text('Use GPS'),
                        ),
                      ],
                    ),
                    ClipRRect(
                      borderRadius: BorderRadius.circular(16),
                      child: SizedBox(
                        height: 170,
                        child: Stack(
                          children: [
                            FlutterMap(
                              mapController: _pinMapController,
                              options: MapOptions(
                                initialCenter: _selectedPin,
                                initialZoom: 14.5,
                                onTap: (_, latLng) {
                                  setState(() => _selectedPin = latLng);
                                },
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
                                      width: 40,
                                      height: 40,
                                      child: const Icon(
                                        Icons.location_pin,
                                        color: _kJobsBlue,
                                        size: 38,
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
                                  color: Colors.white.withValues(alpha: 0.92),
                                  borderRadius: BorderRadius.circular(8),
                                ),
                                child: Text(
                                  '${_selectedPin.latitude.toStringAsFixed(4)}, ${_selectedPin.longitude.toStringAsFixed(4)}',
                                  style: GoogleFonts.plusJakartaSans(
                                    fontSize: 11,
                                    fontWeight: FontWeight.w600,
                                  ),
                                ),
                              ),
                            ),
                          ],
                        ),
                      ),
                    ),
                    const SizedBox(height: 12),
                    TextFormField(
                      controller: _localityController,
                      decoration: InputDecoration(
                        labelText: 'Locality / Landmark',
                        hintText: 'e.g. Kazhakkoottam, Near Technopark',
                        prefixIcon: const Icon(Icons.place_outlined),
                        border: OutlineInputBorder(
                          borderRadius: BorderRadius.circular(14),
                        ),
                      ),
                    ),
                    const SizedBox(height: 16),

                    // Budget Type & Amount
                    Text(
                      'Budget Preference',
                      style: GoogleFonts.plusJakartaSans(
                        fontSize: 13,
                        fontWeight: FontWeight.w700,
                      ),
                    ),
                    const SizedBox(height: 8),
                    Row(
                      children: [
                        for (final type in BudgetType.values)
                          Expanded(
                            child: Padding(
                              padding: EdgeInsets.only(
                                right: type == BudgetType.discuss ? 0 : 8,
                              ),
                              child: ChoiceChip(
                                label: Center(child: Text(type.label)),
                                selected: _budgetType == type,
                                onSelected: (_) =>
                                    setState(() => _budgetType = type),
                                selectedColor: _kJobsBlue,
                                showCheckmark: false,
                                labelStyle: GoogleFonts.plusJakartaSans(
                                  fontWeight: FontWeight.w700,
                                  color: _budgetType == type
                                      ? Colors.white
                                      : TeritoryColors.textPrimary,
                                ),
                              ),
                            ),
                          ),
                      ],
                    ),
                    if (_budgetType != BudgetType.discuss) ...[
                      const SizedBox(height: 10),
                      TextFormField(
                        controller: _budgetController,
                        keyboardType: TextInputType.number,
                        validator: (v) {
                          if (_budgetType == BudgetType.discuss) return null;
                          final val = double.tryParse((v ?? '').trim());
                          if (val == null || val < 0) {
                            return 'Enter a valid ₹ amount';
                          }
                          return null;
                        },
                        decoration: InputDecoration(
                          labelText: _budgetType == BudgetType.daily
                              ? 'Daily Wage Offer (₹) *'
                              : 'Fixed Budget (₹) *',
                          prefixText: '₹ ',
                          helperText:
                              'Suggested range: ${_selectedTrade.wageRangeLabel}',
                          border: OutlineInputBorder(
                            borderRadius: BorderRadius.circular(14),
                          ),
                        ),
                      ),
                    ],
                    const SizedBox(height: 14),

                    // Needed Date Picker
                    InkWell(
                      onTap: _pickNeededDate,
                      borderRadius: BorderRadius.circular(14),
                      child: InputDecorator(
                        decoration: InputDecoration(
                          labelText: 'Needed Date',
                          prefixIcon: const Icon(Icons.calendar_today_rounded),
                          border: OutlineInputBorder(
                            borderRadius: BorderRadius.circular(14),
                          ),
                        ),
                        child: Row(
                          mainAxisAlignment: MainAxisAlignment.spaceBetween,
                          children: [
                            Text(
                              dateLabel,
                              style: GoogleFonts.plusJakartaSans(
                                fontWeight: FontWeight.w600,
                              ),
                            ),
                            const Text(
                              'Change',
                              style: TextStyle(
                                color: _kJobsBlue,
                                fontWeight: FontWeight.w700,
                              ),
                            ),
                          ],
                        ),
                      ),
                    ),
                    const SizedBox(height: 16),

                    // Photos
                    Row(
                      children: [
                        Text(
                          'Site Photos (Optional)',
                          style: GoogleFonts.plusJakartaSans(
                            fontSize: 13,
                            fontWeight: FontWeight.w700,
                          ),
                        ),
                        const Spacer(),
                        if (_uploadingPhoto)
                          const SizedBox(
                            width: 16,
                            height: 16,
                            child: CircularProgressIndicator(
                              strokeWidth: 2,
                              color: _kJobsBlue,
                            ),
                          )
                        else
                          TextButton.icon(
                            onPressed: _showPhotoOptions,
                            icon: const Icon(Icons.add_a_photo_rounded, size: 18),
                            label: const Text('Add Photo'),
                          ),
                      ],
                    ),
                    if (_photos.isNotEmpty)
                      SizedBox(
                        height: 86,
                        child: ListView.separated(
                          scrollDirection: Axis.horizontal,
                          itemCount: _photos.length,
                          separatorBuilder: (_, _) => const SizedBox(width: 10),
                          itemBuilder: (_, i) {
                            final item = _photos[i];
                            return Stack(
                              children: [
                                ClipRRect(
                                  borderRadius: BorderRadius.circular(12),
                                  child: Image.file(
                                    File(item.localPath),
                                    width: 86,
                                    height: 86,
                                    fit: BoxFit.cover,
                                  ),
                                ),
                                Positioned(
                                  top: 4,
                                  right: 4,
                                  child: GestureDetector(
                                    onTap: () =>
                                        setState(() => _photos.removeAt(i)),
                                    child: Container(
                                      padding: const EdgeInsets.all(3),
                                      decoration: const BoxDecoration(
                                        color: Colors.black54,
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
                ),
              ),
            ),
            Container(
              padding: const EdgeInsets.fromLTRB(20, 10, 20, 16),
              decoration: const BoxDecoration(
                color: Colors.white,
                border: Border(top: BorderSide(color: TeritoryColors.border)),
              ),
              child: SafeArea(
                top: false,
                child: SizedBox(
                  width: double.infinity,
                  child: FilledButton(
                    onPressed: _submitting ? null : _submit,
                    style: FilledButton.styleFrom(
                      backgroundColor: _kJobsBlue,
                      padding: const EdgeInsets.symmetric(vertical: 15),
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
                            'Post Job',
                            style: GoogleFonts.plusJakartaSans(
                              fontSize: 15,
                              fontWeight: FontWeight.w800,
                            ),
                          ),
                  ),
                ),
              ),
            ),
          ],
        ),
      ),
    );
  }
}

class _UploadedPhotoItem {
  final String localPath;
  final String url;

  const _UploadedPhotoItem({required this.localPath, required this.url});
}

class _TradePickerSheet extends StatefulWidget {
  final KeralaTrade selected;

  const _TradePickerSheet({required this.selected});

  @override
  State<_TradePickerSheet> createState() => _TradePickerSheetState();
}

class _TradePickerSheetState extends State<_TradePickerSheet> {
  String _query = '';

  @override
  Widget build(BuildContext context) {
    final filtered = KeralaTrade.values.where((t) {
      if (_query.isEmpty) return true;
      final q = _query.toLowerCase();
      return t.englishName.toLowerCase().contains(q) ||
          t.malayalamName.contains(_query) ||
          t.apiValue.toLowerCase().contains(q);
    }).toList();

    return SizedBox(
      height: MediaQuery.of(context).size.height * 0.78,
      child: Column(
        children: [
          const SizedBox(height: 12),
          Container(
            width: 40,
            height: 4,
            decoration: BoxDecoration(
              color: const Color(0xFFCBD5E1),
              borderRadius: BorderRadius.circular(2),
            ),
          ),
          Padding(
            padding: const EdgeInsets.fromLTRB(20, 14, 20, 10),
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Text(
                  'Choose Trade (23 Kerala Categories)',
                  style: GoogleFonts.plusJakartaSans(
                    fontSize: 16,
                    fontWeight: FontWeight.w800,
                  ),
                ),
                const SizedBox(height: 10),
                TextField(
                  onChanged: (v) => setState(() => _query = v.trim()),
                  decoration: InputDecoration(
                    hintText: 'Filter by English or Malayalam name...',
                    prefixIcon: const Icon(Icons.search_rounded, color: _kJobsBlue),
                    filled: true,
                    fillColor: _kJobsBlueLight,
                    border: OutlineInputBorder(
                      borderRadius: BorderRadius.circular(14),
                      borderSide: BorderSide.none,
                    ),
                    contentPadding: const EdgeInsets.symmetric(vertical: 10),
                  ),
                ),
              ],
            ),
          ),
          Expanded(
            child: ListView.separated(
              padding: const EdgeInsets.fromLTRB(20, 4, 20, 24),
              itemCount: filtered.length,
              separatorBuilder: (_, _) => const SizedBox(height: 8),
              itemBuilder: (ctx, i) {
                final trade = filtered[i];
                final isSelected = trade == widget.selected;
                return ListTile(
                  onTap: () => Navigator.of(ctx).pop(trade),
                  shape: RoundedRectangleBorder(
                    borderRadius: BorderRadius.circular(14),
                    side: BorderSide(
                      color: isSelected ? _kJobsBlue : TeritoryColors.border,
                      width: isSelected ? 1.5 : 1,
                    ),
                  ),
                  tileColor: isSelected ? _kJobsBlueLight : Colors.white,
                  leading: CircleAvatar(
                    backgroundColor: isSelected ? _kJobsBlue : _kJobsBlueLight,
                    child: Icon(
                      trade.icon,
                      color: isSelected ? Colors.white : _kJobsBlue,
                      size: 20,
                    ),
                  ),
                  title: Text(
                    trade.bilingualLabel,
                    style: GoogleFonts.plusJakartaSans(
                      fontWeight: FontWeight.w700,
                      fontSize: 14,
                    ),
                  ),
                  subtitle: Text(
                    trade.wageRangeLabel,
                    style: GoogleFonts.plusJakartaSans(
                      fontSize: 12,
                      color: TeritoryColors.textSecondary,
                    ),
                  ),
                  trailing: isSelected
                      ? const Icon(Icons.check_circle_rounded, color: _kJobsBlue)
                      : null,
                );
              },
            ),
          ),
        ],
      ),
    );
  }
}
