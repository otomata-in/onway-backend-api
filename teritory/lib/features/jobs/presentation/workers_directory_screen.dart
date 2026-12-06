import 'package:cached_network_image/cached_network_image.dart';
import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:google_fonts/google_fonts.dart';

import '../../../core/providers/location_provider.dart';
import '../../../core/services/api_service.dart';
import '../../../core/services/location_service.dart';
import '../../../core/theme/teritory_theme.dart';
import '../../../core/widgets/mode_top_bar.dart';
import '../application/jobs_provider.dart';
import '../data/jobs_models.dart';
import 'labor_map_screen.dart';

const Color _kJobsBlue = Color(0xFF2563EB);
const Color _kJobsBlueLight = Color(0xFFEFF6FF);
const Color _kJobsBlueDark = Color(0xFF1D4ED8);

class WorkersDirectoryScreen extends ConsumerStatefulWidget {
  const WorkersDirectoryScreen({super.key});

  @override
  ConsumerState<WorkersDirectoryScreen> createState() =>
      _WorkersDirectoryScreenState();
}

class _WorkersDirectoryScreenState
    extends ConsumerState<WorkersDirectoryScreen> {
  final TextEditingController _searchController = TextEditingController();

  @override
  void dispose() {
    _searchController.dispose();
    super.dispose();
  }

  Future<void> _openRegisterSheet(WorkerProfileModel? existing) async {
    await RegisterWorkerSheet.show(context, existing: existing);
  }

  @override
  Widget build(BuildContext context) {
    final selectedTrade = ref.watch(directoryTradeProvider);
    final selectedSort = ref.watch(directorySortProvider);
    final myProfileAsync = ref.watch(myWorkerProfileProvider);
    final workersAsync = ref.watch(directoryWorkersProvider);
    final bottomPadding = MediaQuery.of(context).padding.bottom;

    return Scaffold(
      backgroundColor: TeritoryColors.background,
      appBar: AppBar(
        backgroundColor: Colors.white,
        surfaceTintColor: Colors.white,
        title: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Text(
              'Workers Directory',
              style: GoogleFonts.plusJakartaSans(
                fontSize: 19,
                fontWeight: FontWeight.w800,
                color: TeritoryColors.textPrimary,
              ),
            ),
            Text(
              '23 Kerala skilled & daily-wage trades',
              style: GoogleFonts.plusJakartaSans(
                fontSize: 11.5,
                fontWeight: FontWeight.w500,
                color: TeritoryColors.textSecondary,
              ),
            ),
          ],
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
          // ── Search & Sort Bar ──
          Container(
            color: Colors.white,
            padding: const EdgeInsets.fromLTRB(16, 6, 16, 12),
            child: Column(
              children: [
                TextField(
                  controller: _searchController,
                  onChanged: (value) =>
                      ref.read(directorySearchProvider.notifier).setQuery(value),
                  decoration: InputDecoration(
                    hintText: 'Search workers by name, trade or locality...',
                    hintStyle: GoogleFonts.plusJakartaSans(
                      fontSize: 13,
                      color: TeritoryColors.textMuted,
                    ),
                    prefixIcon: const Icon(Icons.search_rounded, color: _kJobsBlue),
                    suffixIcon: _searchController.text.isNotEmpty
                        ? IconButton(
                            icon: const Icon(Icons.close_rounded, size: 18),
                            onPressed: () {
                              _searchController.clear();
                              ref.read(directorySearchProvider.notifier).clear();
                              setState(() {});
                            },
                          )
                        : null,
                    filled: true,
                    fillColor: TeritoryColors.background,
                    contentPadding: const EdgeInsets.symmetric(vertical: 10),
                    border: OutlineInputBorder(
                      borderRadius: BorderRadius.circular(14),
                      borderSide: const BorderSide(color: TeritoryColors.border),
                    ),
                    enabledBorder: OutlineInputBorder(
                      borderRadius: BorderRadius.circular(14),
                      borderSide: const BorderSide(color: TeritoryColors.border),
                    ),
                  ),
                ),
                const SizedBox(height: 10),
                // 23-Trade English + Malayalam Filter Chips
                SizedBox(
                  height: 38,
                  child: ListView(
                    scrollDirection: Axis.horizontal,
                    children: [
                      Padding(
                        padding: const EdgeInsets.only(right: 8),
                        child: ChoiceChip(
                          label: const Text('All · എല്ലാം'),
                          selected: selectedTrade == null,
                          onSelected: (_) => ref
                              .read(directoryTradeProvider.notifier)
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
                                .read(directoryTradeProvider.notifier)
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
                const SizedBox(height: 10),
                // Sort Options
                SizedBox(
                  height: 34,
                  child: ListView(
                    scrollDirection: Axis.horizontal,
                    children: [
                      Center(
                        child: Padding(
                          padding: const EdgeInsets.only(right: 8),
                          child: Text(
                            'Sort:',
                            style: GoogleFonts.plusJakartaSans(
                              fontSize: 12,
                              fontWeight: FontWeight.w700,
                              color: TeritoryColors.textSecondary,
                            ),
                          ),
                        ),
                      ),
                      for (final sort in WorkerSort.values)
                        Padding(
                          padding: const EdgeInsets.only(right: 6),
                          child: FilterChip(
                            label: Text(sort.label),
                            selected: selectedSort == sort,
                            onSelected: (_) => ref
                                .read(directorySortProvider.notifier)
                                .setSort(sort),
                            selectedColor: _kJobsBlueLight,
                            checkmarkColor: _kJobsBlue,
                            labelStyle: GoogleFonts.plusJakartaSans(
                              fontSize: 11.5,
                              fontWeight: FontWeight.w700,
                              color: selectedSort == sort
                                  ? _kJobsBlueDark
                                  : TeritoryColors.textSecondary,
                            ),
                            side: BorderSide(
                              color: selectedSort == sort
                                  ? _kJobsBlue
                                  : TeritoryColors.border,
                            ),
                          ),
                        ),
                    ],
                  ),
                ),
              ],
            ),
          ),

          // ── Worker List & My Worker Profile Banner ──
          Expanded(
            child: RefreshIndicator(
              color: _kJobsBlue,
              onRefresh: () async {
                await Future.wait([
                  ref.read(myWorkerProfileProvider.notifier).refresh(),
                  ref.read(directoryWorkersProvider.notifier).refresh(),
                ]);
              },
              child: CustomScrollView(
                slivers: [
                  SliverToBoxAdapter(
                    child: Padding(
                      padding: const EdgeInsets.fromLTRB(16, 14, 16, 8),
                      child: _MyWorkerBanner(
                        profileAsync: myProfileAsync,
                        onEditOrRegister: _openRegisterSheet,
                        onToggleAvailability: (val) async {
                          try {
                            await ref
                                .read(myWorkerProfileProvider.notifier)
                                .toggleAvailability(val);
                          } catch (e) {
                            if (context.mounted) {
                              ScaffoldMessenger.of(context).showSnackBar(
                                SnackBar(
                                  content: Text('Could not update status: $e'),
                                ),
                              );
                            }
                          }
                        },
                      ),
                    ),
                  ),
                  workersAsync.when(
                    loading: () => const SliverFillRemaining(
                      hasScrollBody: false,
                      child: Center(
                        child: CircularProgressIndicator(color: _kJobsBlue),
                      ),
                    ),
                    error: (err, _) => SliverFillRemaining(
                      hasScrollBody: false,
                      child: Center(
                        child: Padding(
                          padding: const EdgeInsets.all(24),
                          child: Column(
                            mainAxisSize: MainAxisSize.min,
                            children: [
                              const Icon(
                                Icons.cloud_off_rounded,
                                size: 42,
                                color: TeritoryColors.textMuted,
                              ),
                              const SizedBox(height: 10),
                              Text(
                                err is ApiException
                                    ? err.message
                                    : 'Unable to load workers directory',
                                textAlign: TextAlign.center,
                                style: GoogleFonts.plusJakartaSans(
                                  fontWeight: FontWeight.w600,
                                ),
                              ),
                              const SizedBox(height: 12),
                              FilledButton.icon(
                                style: FilledButton.styleFrom(
                                  backgroundColor: _kJobsBlue,
                                ),
                                onPressed: () => ref
                                    .read(directoryWorkersProvider.notifier)
                                    .refresh(),
                                icon: const Icon(Icons.refresh_rounded),
                                label: const Text('Retry'),
                              ),
                            ],
                          ),
                        ),
                      ),
                    ),
                    data: (workers) {
                      if (workers.isEmpty) {
                        return SliverFillRemaining(
                          hasScrollBody: false,
                          child: Center(
                            child: Padding(
                              padding: EdgeInsets.fromLTRB(
                                24,
                                24,
                                24,
                                bottomPadding + 100,
                              ),
                              child: Column(
                                mainAxisSize: MainAxisSize.min,
                                children: [
                                  const Icon(
                                    Icons.engineering_outlined,
                                    size: 48,
                                    color: _kJobsBlue,
                                  ),
                                  const SizedBox(height: 10),
                                  Text(
                                    'No workers match your filter nearby',
                                    style: GoogleFonts.plusJakartaSans(
                                      fontSize: 15,
                                      fontWeight: FontWeight.w700,
                                    ),
                                  ),
                                  const SizedBox(height: 4),
                                  Text(
                                    'Try clearing the trade filter or registering your own profile above.',
                                    textAlign: TextAlign.center,
                                    style: GoogleFonts.plusJakartaSans(
                                      fontSize: 13,
                                      color: TeritoryColors.textSecondary,
                                    ),
                                  ),
                                ],
                              ),
                            ),
                          ),
                        );
                      }

                      return SliverPadding(
                        padding: EdgeInsets.fromLTRB(
                          16,
                          6,
                          16,
                          bottomPadding + 104,
                        ),
                        sliver: SliverList.separated(
                          itemCount: workers.length,
                          separatorBuilder: (_, _) => const SizedBox(height: 12),
                          itemBuilder: (_, index) => _WorkerDirectoryCard(
                            worker: workers[index],
                            onTap: () => WorkerProfileSheet.show(
                              context,
                              workers[index],
                            ),
                          ),
                        ),
                      );
                    },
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

class _MyWorkerBanner extends StatelessWidget {
  final AsyncValue<WorkerProfileModel?> profileAsync;
  final ValueChanged<WorkerProfileModel?> onEditOrRegister;
  final ValueChanged<bool> onToggleAvailability;

  const _MyWorkerBanner({
    required this.profileAsync,
    required this.onEditOrRegister,
    required this.onToggleAvailability,
  });

  @override
  Widget build(BuildContext context) {
    final profile = profileAsync.valueOrNull;

    if (profile == null) {
      return Container(
        padding: const EdgeInsets.all(16),
        decoration: BoxDecoration(
          gradient: const LinearGradient(
            colors: [_kJobsBlue, Color(0xFF3B82F6)],
          ),
          borderRadius: BorderRadius.circular(18),
          boxShadow: [
            BoxShadow(
              color: _kJobsBlue.withValues(alpha: 0.25),
              blurRadius: 12,
              offset: const Offset(0, 4),
            ),
          ],
        ),
        child: Row(
          children: [
            Container(
              width: 44,
              height: 44,
              decoration: BoxDecoration(
                color: Colors.white.withValues(alpha: 0.2),
                borderRadius: BorderRadius.circular(12),
              ),
              child: const Icon(
                Icons.handyman_rounded,
                color: Colors.white,
                size: 24,
              ),
            ),
            const SizedBox(width: 12),
            Expanded(
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Text(
                    'Offer Your Skilled Trade',
                    style: GoogleFonts.plusJakartaSans(
                      fontSize: 15,
                      fontWeight: FontWeight.w800,
                      color: Colors.white,
                    ),
                  ),
                  Text(
                    'Get discovered on the Labor Map & hired nearby',
                    style: GoogleFonts.plusJakartaSans(
                      fontSize: 12,
                      color: Colors.white.withValues(alpha: 0.9),
                    ),
                  ),
                ],
              ),
            ),
            const SizedBox(width: 8),
            ElevatedButton(
              onPressed: () => onEditOrRegister(null),
              style: ElevatedButton.styleFrom(
                backgroundColor: Colors.white,
                foregroundColor: _kJobsBlue,
                shape: RoundedRectangleBorder(
                  borderRadius: BorderRadius.circular(12),
                ),
              ),
              child: Text(
                'Register',
                style: GoogleFonts.plusJakartaSans(fontWeight: FontWeight.w800),
              ),
            ),
          ],
        ),
      );
    }

    return Container(
      padding: const EdgeInsets.all(14),
      decoration: BoxDecoration(
        color: _kJobsBlueLight,
        borderRadius: BorderRadius.circular(18),
        border: Border.all(color: _kJobsBlue.withValues(alpha: 0.3)),
      ),
      child: Row(
        children: [
          CircleAvatar(
            backgroundColor: _kJobsBlue,
            child: Icon(profile.trade.icon, color: Colors.white, size: 20),
          ),
          const SizedBox(width: 12),
          Expanded(
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Text(
                  'My Worker Profile · ${profile.trade.englishName}',
                  style: GoogleFonts.plusJakartaSans(
                    fontSize: 13.5,
                    fontWeight: FontWeight.w800,
                    color: _kJobsBlueDark,
                  ),
                ),
                Text(
                  '₹${profile.dailyRate.toStringAsFixed(0)}/day · ${profile.serviceRadiusKm.toStringAsFixed(0)} km radius',
                  style: GoogleFonts.plusJakartaSans(
                    fontSize: 12,
                    color: TeritoryColors.textSecondary,
                  ),
                ),
              ],
            ),
          ),
          Switch(
            value: profile.isAvailable,
            activeThumbColor: const Color(0xFF10B981),
            onChanged: onToggleAvailability,
          ),
          IconButton(
            tooltip: 'Edit worker profile',
            onPressed: () => onEditOrRegister(profile),
            icon: const Icon(Icons.edit_rounded, color: _kJobsBlue),
          ),
        ],
      ),
    );
  }
}

class _WorkerDirectoryCard extends StatelessWidget {
  final WorkerProfileModel worker;
  final VoidCallback onTap;

  const _WorkerDirectoryCard({required this.worker, required this.onTap});

  @override
  Widget build(BuildContext context) {
    final initial = worker.displayName.trim().isNotEmpty
        ? worker.displayName.trim()[0].toUpperCase()
        : 'W';

    return Material(
      color: Colors.white,
      borderRadius: BorderRadius.circular(18),
      child: InkWell(
        onTap: onTap,
        borderRadius: BorderRadius.circular(18),
        child: Container(
          padding: const EdgeInsets.all(14),
          decoration: BoxDecoration(
            borderRadius: BorderRadius.circular(18),
            border: Border.all(color: TeritoryColors.border),
          ),
          child: Row(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Stack(
                clipBehavior: Clip.none,
                children: [
                  worker.avatarUrl.isNotEmpty
                      ? CircleAvatar(
                          radius: 26,
                          backgroundImage: CachedNetworkImageProvider(
                            worker.avatarUrl,
                          ),
                        )
                      : CircleAvatar(
                          radius: 26,
                          backgroundColor: _kJobsBlueLight,
                          child: Text(
                            initial,
                            style: GoogleFonts.plusJakartaSans(
                              fontSize: 19,
                              fontWeight: FontWeight.w800,
                              color: _kJobsBlue,
                            ),
                          ),
                        ),
                  Positioned(
                    right: -2,
                    bottom: -2,
                    child: Container(
                      width: 14,
                      height: 14,
                      decoration: BoxDecoration(
                        shape: BoxShape.circle,
                        color: worker.isAvailable
                            ? const Color(0xFF10B981)
                            : const Color(0xFFEF4444),
                        border: Border.all(color: Colors.white, width: 2),
                      ),
                    ),
                  ),
                ],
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
                            worker.displayName,
                            style: GoogleFonts.plusJakartaSans(
                              fontSize: 15,
                              fontWeight: FontWeight.w800,
                              color: TeritoryColors.textPrimary,
                            ),
                            overflow: TextOverflow.ellipsis,
                          ),
                        ),
                        if (worker.isVerified) ...[
                          const SizedBox(width: 5),
                          const Icon(
                            Icons.verified_rounded,
                            size: 16,
                            color: _kJobsBlue,
                          ),
                        ],
                        const Spacer(),
                        Text(
                          '₹${worker.dailyRate.toStringAsFixed(0)}/day',
                          style: GoogleFonts.plusJakartaSans(
                            fontSize: 14,
                            fontWeight: FontWeight.w800,
                            color: _kJobsBlue,
                          ),
                        ),
                      ],
                    ),
                    const SizedBox(height: 5),
                    Container(
                      padding: const EdgeInsets.symmetric(
                        horizontal: 8,
                        vertical: 3,
                      ),
                      decoration: BoxDecoration(
                        color: _kJobsBlueLight,
                        borderRadius: BorderRadius.circular(12),
                      ),
                      child: Row(
                        mainAxisSize: MainAxisSize.min,
                        children: [
                          Icon(
                            worker.trade.icon,
                            size: 13,
                            color: _kJobsBlue,
                          ),
                          const SizedBox(width: 4),
                          Flexible(
                            child: Text(
                              worker.trade.bilingualLabel,
                              style: GoogleFonts.plusJakartaSans(
                                fontSize: 11.5,
                                fontWeight: FontWeight.w700,
                                color: _kJobsBlueDark,
                              ),
                              overflow: TextOverflow.ellipsis,
                            ),
                          ),
                        ],
                      ),
                    ),
                    const SizedBox(height: 8),
                    Row(
                      children: [
                        const Icon(
                          Icons.star_rounded,
                          size: 15,
                          color: Color(0xFFF59E0B),
                        ),
                        const SizedBox(width: 3),
                        Text(
                          worker.rating.toStringAsFixed(1),
                          style: GoogleFonts.plusJakartaSans(
                            fontSize: 12,
                            fontWeight: FontWeight.w700,
                          ),
                        ),
                        Text(
                          ' · ${worker.jobsCompleted} jobs · ${worker.experience}y exp',
                          style: GoogleFonts.plusJakartaSans(
                            fontSize: 12,
                            color: TeritoryColors.textSecondary,
                          ),
                        ),
                        const Spacer(),
                        if (worker.distanceKm != null)
                          Text(
                            '${worker.distanceKm!.toStringAsFixed(1)} km',
                            style: GoogleFonts.plusJakartaSans(
                              fontSize: 11.5,
                              fontWeight: FontWeight.w700,
                              color: TeritoryColors.textSecondary,
                            ),
                          ),
                      ],
                    ),
                    if (worker.locality.isNotEmpty) ...[
                      const SizedBox(height: 4),
                      Row(
                        children: [
                          const Icon(
                            Icons.location_on_outlined,
                            size: 13,
                            color: TeritoryColors.textMuted,
                          ),
                          const SizedBox(width: 3),
                          Expanded(
                            child: Text(
                              worker.locality,
                              style: GoogleFonts.plusJakartaSans(
                                fontSize: 11.5,
                                color: TeritoryColors.textSecondary,
                              ),
                              overflow: TextOverflow.ellipsis,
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
        ),
      ),
    );
  }
}

// ─── Register / Edit Worker Profile Sheet ────────────────────────────────

class RegisterWorkerSheet extends ConsumerStatefulWidget {
  final WorkerProfileModel? existing;

  const RegisterWorkerSheet({super.key, this.existing});

  static Future<bool?> show(
    BuildContext context, {
    WorkerProfileModel? existing,
  }) {
    return showModalBottomSheet<bool>(
      context: context,
      isScrollControlled: true,
      backgroundColor: Colors.transparent,
      builder: (_) => RegisterWorkerSheet(existing: existing),
    );
  }

  @override
  ConsumerState<RegisterWorkerSheet> createState() =>
      _RegisterWorkerSheetState();
}

class _RegisterWorkerSheetState extends ConsumerState<RegisterWorkerSheet> {
  final _formKey = GlobalKey<FormState>();
  late KeralaTrade _trade;
  late TextEditingController _rateController;
  late TextEditingController _expController;
  late TextEditingController _localityController;
  late TextEditingController _bioController;
  late double _radiusKm;
  late bool _isAvailable;
  bool _saving = false;

  @override
  void initState() {
    super.initState();
    final e = widget.existing;
    _trade = e?.trade ?? KeralaTrade.plumber;
    _rateController = TextEditingController(
      text: (e?.dailyRate ?? _trade.minWageInr.toDouble()).toStringAsFixed(0),
    );
    _expController = TextEditingController(text: '${e?.experience ?? 2}');
    _localityController = TextEditingController(text: e?.locality ?? '');
    _bioController = TextEditingController(text: e?.bio ?? '');
    _radiusKm = (e?.serviceRadiusKm ?? 15).clamp(5, 50);
    _isAvailable = e?.isAvailable ?? true;
  }

  @override
  void dispose() {
    _rateController.dispose();
    _expController.dispose();
    _localityController.dispose();
    _bioController.dispose();
    super.dispose();
  }

  Future<void> _save() async {
    if (!_formKey.currentState!.validate()) return;

    final loc = ref.read(mapLocationProvider).valueOrNull?.coordinates ??
        (widget.existing != null
            ? null
            : MapLocation.fallback.coordinates);
    final lat = loc?.latitude ?? widget.existing?.lat ?? MapLocation.fallbackLat;
    final lng = loc?.longitude ?? widget.existing?.lng ?? MapLocation.fallbackLng;

    setState(() => _saving = true);
    try {
      await ref.read(myWorkerProfileProvider.notifier).registerOrUpdate(
            trade: _trade,
            dailyRate: double.parse(_rateController.text.trim()),
            lat: lat,
            lng: lng,
            experience: int.tryParse(_expController.text.trim()) ?? 1,
            serviceRadiusKm: _radiusKm,
            isAvailable: _isAvailable,
            bio: _bioController.text.trim(),
            locality: _localityController.text.trim(),
          );
      if (!mounted) return;
      Navigator.of(context).pop(true);
      ScaffoldMessenger.of(context).showSnackBar(
        const SnackBar(content: Text('Worker profile saved successfully')),
      );
    } catch (e) {
      if (!mounted) return;
      setState(() => _saving = false);
      ScaffoldMessenger.of(context).showSnackBar(
        SnackBar(content: Text('Could not save profile: $e')),
      );
    }
  }

  @override
  Widget build(BuildContext context) {
    final isEdit = widget.existing != null;
    return Padding(
      padding: EdgeInsets.only(bottom: MediaQuery.of(context).viewInsets.bottom),
      child: Container(
        height: MediaQuery.of(context).size.height * 0.88,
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
              padding: const EdgeInsets.fromLTRB(20, 12, 12, 10),
              child: Row(
                children: [
                  Expanded(
                    child: Text(
                      isEdit
                          ? 'Edit Worker Profile'
                          : 'Register as Skilled Worker',
                      style: GoogleFonts.plusJakartaSans(
                        fontSize: 18,
                        fontWeight: FontWeight.w800,
                      ),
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
                    DropdownButtonFormField<KeralaTrade>(
                      initialValue: _trade,
                      decoration: InputDecoration(
                        labelText: 'Primary Trade (23 Trades)',
                        border: OutlineInputBorder(
                          borderRadius: BorderRadius.circular(14),
                        ),
                      ),
                      items: [
                        for (final t in KeralaTrade.values)
                          DropdownMenuItem(
                            value: t,
                            child: Row(
                              children: [
                                Icon(t.icon, size: 18, color: _kJobsBlue),
                                const SizedBox(width: 8),
                                Text(
                                  t.bilingualLabel,
                                  overflow: TextOverflow.ellipsis,
                                ),
                              ],
                            ),
                          ),
                      ],
                      onChanged: (t) {
                        if (t != null) setState(() => _trade = t);
                      },
                    ),
                    const SizedBox(height: 14),
                    Row(
                      children: [
                        Expanded(
                          child: TextFormField(
                            controller: _rateController,
                            keyboardType: TextInputType.number,
                            validator: (v) {
                              final num = double.tryParse((v ?? '').trim());
                              if (num == null || num < 0) {
                                return 'Valid ₹ rate';
                              }
                              return null;
                            },
                            decoration: InputDecoration(
                              labelText: 'Daily Rate (₹) *',
                              prefixText: '₹ ',
                              helperText: _trade.wageRangeLabel,
                              border: OutlineInputBorder(
                                borderRadius: BorderRadius.circular(14),
                              ),
                            ),
                          ),
                        ),
                        const SizedBox(width: 12),
                        Expanded(
                          child: TextFormField(
                            controller: _expController,
                            keyboardType: TextInputType.number,
                            validator: (v) {
                              final num = int.tryParse((v ?? '').trim());
                              if (num == null || num < 0) {
                                return 'Valid years';
                              }
                              return null;
                            },
                            decoration: InputDecoration(
                              labelText: 'Experience (Yrs)',
                              suffixText: 'yrs',
                              border: OutlineInputBorder(
                                borderRadius: BorderRadius.circular(14),
                              ),
                            ),
                          ),
                        ),
                      ],
                    ),
                    const SizedBox(height: 16),
                    Row(
                      mainAxisAlignment: MainAxisAlignment.spaceBetween,
                      children: [
                        Text(
                          'Service Radius',
                          style: GoogleFonts.plusJakartaSans(
                            fontSize: 13,
                            fontWeight: FontWeight.w700,
                          ),
                        ),
                        Text(
                          '${_radiusKm.toStringAsFixed(0)} km',
                          style: GoogleFonts.plusJakartaSans(
                            fontSize: 13,
                            fontWeight: FontWeight.w800,
                            color: _kJobsBlue,
                          ),
                        ),
                      ],
                    ),
                    Slider(
                      value: _radiusKm,
                      min: 5,
                      max: 50,
                      divisions: 9,
                      activeColor: _kJobsBlue,
                      onChanged: (v) => setState(() => _radiusKm = v),
                    ),
                    const SizedBox(height: 8),
                    TextFormField(
                      controller: _localityController,
                      decoration: InputDecoration(
                        labelText: 'Base Locality / Town',
                        hintText: 'e.g. Kazhakkoottam, Edappally',
                        prefixIcon: const Icon(Icons.location_on_outlined),
                        border: OutlineInputBorder(
                          borderRadius: BorderRadius.circular(14),
                        ),
                      ),
                    ),
                    const SizedBox(height: 12),
                    TextFormField(
                      controller: _bioController,
                      maxLines: 3,
                      decoration: InputDecoration(
                        labelText: 'Bio & Skills',
                        hintText:
                            'Tools you carry, specializations, languages spoken...',
                        border: OutlineInputBorder(
                          borderRadius: BorderRadius.circular(14),
                        ),
                      ),
                    ),
                    const SizedBox(height: 12),
                    SwitchListTile(
                      contentPadding: EdgeInsets.zero,
                      title: Text(
                        'Available for Work Now',
                        style: GoogleFonts.plusJakartaSans(
                          fontWeight: FontWeight.w700,
                        ),
                      ),
                      subtitle: Text(
                        _isAvailable
                            ? 'Shown with a green dot on the Labor Map'
                            : 'Shown as currently busy',
                      ),
                      activeThumbColor: const Color(0xFF10B981),
                      value: _isAvailable,
                      onChanged: (v) => setState(() => _isAvailable = v),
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
                    onPressed: _saving ? null : _save,
                    style: FilledButton.styleFrom(
                      backgroundColor: _kJobsBlue,
                      padding: const EdgeInsets.symmetric(vertical: 15),
                      shape: RoundedRectangleBorder(
                        borderRadius: BorderRadius.circular(14),
                      ),
                    ),
                    child: _saving
                        ? const SizedBox(
                            width: 20,
                            height: 20,
                            child: CircularProgressIndicator(
                              strokeWidth: 2,
                              color: Colors.white,
                            ),
                          )
                        : Text(
                            isEdit ? 'Save Changes' : 'Register Profile',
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
