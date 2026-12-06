import 'package:flutter/material.dart';
import 'package:flutter/services.dart';
import 'package:flutter_map/flutter_map.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:google_fonts/google_fonts.dart';
import 'package:intl/intl.dart';
import 'package:latlong2/latlong.dart';

import '../../../core/providers/location_provider.dart';
import '../../../core/services/api_service.dart';
import '../../../core/services/location_service.dart';
import '../../../core/theme/mode_theme.dart';
import '../../../core/theme/teritory_theme.dart';
import '../../../core/widgets/mode_top_bar.dart';
import '../application/construction_provider.dart';
import '../data/construction_models.dart';

class ProjectTrackerScreen extends ConsumerWidget {
  const ProjectTrackerScreen({super.key});

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final modeTheme = TeritoryModeTheme.constructions;
    final projectsAsync = ref.watch(projectsProvider);
    final bottomPad = MediaQuery.of(context).padding.bottom;

    return Scaffold(
      backgroundColor: TeritoryColors.background,
      appBar: AppBar(
        backgroundColor: Colors.white,
        elevation: 0,
        titleSpacing: 16,
        title: Row(
          children: [
            const ModeSwitcherPill(),
            const SizedBox(width: 10),
            Expanded(
              child: Text(
                'Project Tracker',
                overflow: TextOverflow.ellipsis,
                style: GoogleFonts.plusJakartaSans(
                  fontSize: 18,
                  fontWeight: FontWeight.w800,
                  color: TeritoryColors.textPrimary,
                ),
              ),
            ),
          ],
        ),
      ),
      body: projectsAsync.when(
        loading: () => Center(
          child: CircularProgressIndicator(color: modeTheme.primary),
        ),
        error: (err, _) => Center(
          child: Padding(
            padding: const EdgeInsets.all(24),
            child: Column(
              mainAxisSize: MainAxisSize.min,
              children: [
                Icon(Icons.error_outline_rounded,
                    size: 40, color: modeTheme.primary),
                const SizedBox(height: 10),
                Text(
                  err is ApiException
                      ? err.message
                      : 'Could not load your construction projects.',
                  textAlign: TextAlign.center,
                  style: GoogleFonts.plusJakartaSans(
                    color: TeritoryColors.textSecondary,
                    fontWeight: FontWeight.w600,
                  ),
                ),
                const SizedBox(height: 12),
                ElevatedButton(
                  onPressed: () =>
                      ref.read(projectsProvider.notifier).refresh(),
                  style: ElevatedButton.styleFrom(
                    backgroundColor: modeTheme.primary,
                    foregroundColor: Colors.white,
                  ),
                  child: const Text('Retry'),
                ),
              ],
            ),
          ),
        ),
        data: (projects) {
          if (projects.isEmpty) {
            return Center(
              child: Padding(
                padding: EdgeInsets.fromLTRB(28, 24, 28, bottomPad + 110),
                child: Column(
                  mainAxisSize: MainAxisSize.min,
                  children: [
                    Container(
                      padding: const EdgeInsets.all(18),
                      decoration: BoxDecoration(
                        color: modeTheme.primaryLight,
                        shape: BoxShape.circle,
                      ),
                      child: Icon(
                        Icons.account_tree_rounded,
                        size: 40,
                        color: modeTheme.primary,
                      ),
                    ),
                    const SizedBox(height: 14),
                    Text(
                      'Start tracking your build',
                      style: GoogleFonts.plusJakartaSans(
                        fontSize: 17,
                        fontWeight: FontWeight.w800,
                      ),
                    ),
                    const SizedBox(height: 6),
                    Text(
                      'Create a project to track Foundation, Walls, Roof, Finishing & Handover milestones plus site expenses.',
                      textAlign: TextAlign.center,
                      style: GoogleFonts.plusJakartaSans(
                        fontSize: 13,
                        color: TeritoryColors.textSecondary,
                      ),
                    ),
                  ],
                ),
              ),
            );
          }

          final totalAllSpent =
              projects.fold<double>(0.0, (s, p) => s + p.totalSpent);
          final activeCount =
              projects.where((p) => p.status != ProjectStatus.completed).length;

          return RefreshIndicator(
            color: modeTheme.primary,
            onRefresh: () => ref.read(projectsProvider.notifier).refresh(),
            child: ListView.builder(
              padding: EdgeInsets.fromLTRB(16, 14, 16, bottomPad + 116),
              itemCount: projects.length + 1,
              itemBuilder: (context, index) {
                if (index == 0) {
                  return Container(
                    margin: const EdgeInsets.only(bottom: 14),
                    padding: const EdgeInsets.all(16),
                    decoration: BoxDecoration(
                      gradient: LinearGradient(
                        colors: [modeTheme.primary, modeTheme.primaryDark],
                      ),
                      borderRadius: BorderRadius.circular(20),
                    ),
                    child: Row(
                      children: [
                        Expanded(
                          child: Column(
                            crossAxisAlignment: CrossAxisAlignment.start,
                            children: [
                              Text(
                                'TOTAL SPENT ACROSS SITES',
                                style: GoogleFonts.plusJakartaSans(
                                  fontSize: 10.5,
                                  fontWeight: FontWeight.w800,
                                  letterSpacing: 0.8,
                                  color: Colors.white.withValues(alpha: 0.85),
                                ),
                              ),
                              const SizedBox(height: 4),
                              Text(
                                formatInr(totalAllSpent),
                                style: GoogleFonts.plusJakartaSans(
                                  fontSize: 22,
                                  fontWeight: FontWeight.w900,
                                  color: Colors.white,
                                ),
                              ),
                            ],
                          ),
                        ),
                        Container(
                          padding: const EdgeInsets.symmetric(
                            horizontal: 12,
                            vertical: 8,
                          ),
                          decoration: BoxDecoration(
                            color: Colors.white.withValues(alpha: 0.18),
                            borderRadius: BorderRadius.circular(14),
                          ),
                          child: Text(
                            '$activeCount Active',
                            style: GoogleFonts.plusJakartaSans(
                              fontSize: 12.5,
                              fontWeight: FontWeight.w800,
                              color: Colors.white,
                            ),
                          ),
                        ),
                      ],
                    ),
                  );
                }

                final project = projects[index - 1];
                return _ProjectCard(
                  project: project,
                  modeTheme: modeTheme,
                  onTap: () => ProjectDetailSheet.show(
                    context,
                    projectId: project.id,
                  ),
                );
              },
            ),
          );
        },
      ),
      floatingActionButton: Padding(
        padding: EdgeInsets.only(bottom: bottomPad + 84),
        child: FloatingActionButton.extended(
          heroTag: 'new_project_fab',
          onPressed: () => NewProjectSheet.show(context),
          backgroundColor: modeTheme.primary,
          foregroundColor: Colors.white,
          icon: const Icon(Icons.add_rounded),
          label: Text(
            'New Project',
            style: GoogleFonts.plusJakartaSans(fontWeight: FontWeight.w700),
          ),
        ),
      ),
    );
  }
}

class _ProjectCard extends StatelessWidget {
  final ProjectModel project;
  final ModeThemeData modeTheme;
  final VoidCallback onTap;

  const _ProjectCard({
    required this.project,
    required this.modeTheme,
    required this.onTap,
  });

  @override
  Widget build(BuildContext context) {
    final progressPct = (project.milestoneProgress * 100).round();
    return Container(
      margin: const EdgeInsets.only(bottom: 12),
      child: Material(
        color: Colors.white,
        borderRadius: BorderRadius.circular(18),
        child: InkWell(
          onTap: onTap,
          borderRadius: BorderRadius.circular(18),
          child: Container(
            padding: const EdgeInsets.all(16),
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
                      padding: const EdgeInsets.all(10),
                      decoration: BoxDecoration(
                        color: modeTheme.primaryLight,
                        borderRadius: BorderRadius.circular(12),
                      ),
                      child: Icon(
                        Icons.home_repair_service_rounded,
                        color: modeTheme.primary,
                      ),
                    ),
                    const SizedBox(width: 12),
                    Expanded(
                      child: Column(
                        crossAxisAlignment: CrossAxisAlignment.start,
                        children: [
                          Text(
                            project.name,
                            style: GoogleFonts.plusJakartaSans(
                              fontSize: 16,
                              fontWeight: FontWeight.w800,
                              color: TeritoryColors.textPrimary,
                            ),
                          ),
                          if (project.locality.isNotEmpty)
                            Text(
                              project.locality,
                              style: GoogleFonts.plusJakartaSans(
                                fontSize: 12,
                                color: TeritoryColors.textSecondary,
                              ),
                            ),
                        ],
                      ),
                    ),
                    Container(
                      padding: const EdgeInsets.symmetric(
                        horizontal: 10,
                        vertical: 4,
                      ),
                      decoration: BoxDecoration(
                        color: project.status == ProjectStatus.completed
                            ? TeritoryColors.emeraldGreen
                                .withValues(alpha: 0.14)
                            : modeTheme.primaryLight,
                        borderRadius: BorderRadius.circular(10),
                      ),
                      child: Text(
                        project.status.label,
                        style: GoogleFonts.plusJakartaSans(
                          fontSize: 11,
                          fontWeight: FontWeight.w800,
                          color: project.status == ProjectStatus.completed
                              ? TeritoryColors.emeraldGreen
                              : modeTheme.primaryDark,
                        ),
                      ),
                    ),
                  ],
                ),
                const SizedBox(height: 14),
                Row(
                  mainAxisAlignment: MainAxisAlignment.spaceBetween,
                  children: [
                    Text(
                      'Milestones (${project.completedMilestonesCount}/${project.milestones.length})',
                      style: GoogleFonts.plusJakartaSans(
                        fontSize: 12,
                        fontWeight: FontWeight.w700,
                        color: TeritoryColors.textSecondary,
                      ),
                    ),
                    Text(
                      '$progressPct%',
                      style: GoogleFonts.plusJakartaSans(
                        fontSize: 12,
                        fontWeight: FontWeight.w800,
                        color: modeTheme.primaryDark,
                      ),
                    ),
                  ],
                ),
                const SizedBox(height: 6),
                ClipRRect(
                  borderRadius: BorderRadius.circular(8),
                  child: LinearProgressIndicator(
                    value: project.milestoneProgress,
                    minHeight: 8,
                    backgroundColor: TeritoryColors.surfaceContainer,
                    valueColor: AlwaysStoppedAnimation<Color>(modeTheme.primary),
                  ),
                ),
                const SizedBox(height: 14),
                Row(
                  mainAxisAlignment: MainAxisAlignment.spaceBetween,
                  children: [
                    Column(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        Text(
                          'Total Spent',
                          style: GoogleFonts.plusJakartaSans(
                            fontSize: 11,
                            color: TeritoryColors.textSecondary,
                          ),
                        ),
                        Text(
                          formatInr(project.totalSpent),
                          style: GoogleFonts.plusJakartaSans(
                            fontSize: 15.5,
                            fontWeight: FontWeight.w800,
                            color: TeritoryColors.textPrimary,
                          ),
                        ),
                      ],
                    ),
                    Row(
                      children: [
                        Text(
                          '${project.expenses.length} expenses',
                          style: GoogleFonts.plusJakartaSans(
                            fontSize: 12,
                            fontWeight: FontWeight.w600,
                            color: TeritoryColors.textSecondary,
                          ),
                        ),
                        const SizedBox(width: 4),
                        Icon(
                          Icons.chevron_right_rounded,
                          color: modeTheme.primary,
                        ),
                      ],
                    ),
                  ],
                ),
              ],
            ),
          ),
        ),
      ),
    );
  }
}

// ─── NEW PROJECT MODAL ─────────────────────────────────────────────────

class NewProjectSheet extends ConsumerStatefulWidget {
  const NewProjectSheet({super.key});

  static Future<ProjectModel?> show(BuildContext context) {
    HapticFeedback.mediumImpact();
    return showModalBottomSheet<ProjectModel>(
      context: context,
      isScrollControlled: true,
      backgroundColor: Colors.transparent,
      builder: (_) => const NewProjectSheet(),
    );
  }

  @override
  ConsumerState<NewProjectSheet> createState() => _NewProjectSheetState();
}

class _NewProjectSheetState extends ConsumerState<NewProjectSheet> {
  final _formKey = GlobalKey<FormState>();
  final _nameCtrl = TextEditingController();
  final _descCtrl = TextEditingController();
  final _localityCtrl = TextEditingController();

  late LatLng _sitePin;
  bool _saving = false;

  @override
  void initState() {
    super.initState();
    final loc = ref.read(mapLocationProvider).valueOrNull;
    _sitePin = loc?.coordinates ??
        const LatLng(MapLocation.fallbackLat, MapLocation.fallbackLng);
  }

  @override
  void dispose() {
    _nameCtrl.dispose();
    _descCtrl.dispose();
    _localityCtrl.dispose();
    super.dispose();
  }

  Future<void> _submit() async {
    if (_saving) return;
    if (!(_formKey.currentState?.validate() ?? false)) return;

    setState(() => _saving = true);
    try {
      final created =
          await ref.read(projectsProvider.notifier).createProject(
                name: _nameCtrl.text.trim(),
                description: _descCtrl.text.trim(),
                locality: _localityCtrl.text.trim(),
                lat: _sitePin.latitude,
                lng: _sitePin.longitude,
              );
      if (!mounted) return;
      Navigator.of(context).pop(created);
    } on ApiException catch (e) {
      if (!mounted) return;
      ScaffoldMessenger.of(context).showSnackBar(
        SnackBar(
          content: Text(e.message),
          backgroundColor: TeritoryColors.expiredRed,
        ),
      );
    } finally {
      if (mounted) setState(() => _saving = false);
    }
  }

  @override
  Widget build(BuildContext context) {
    final modeTheme = TeritoryModeTheme.constructions;
    return Container(
      height: MediaQuery.of(context).size.height * 0.84,
      padding: EdgeInsets.only(bottom: MediaQuery.of(context).viewInsets.bottom),
      decoration: const BoxDecoration(
        color: Colors.white,
        borderRadius: BorderRadius.vertical(top: Radius.circular(28)),
      ),
      child: Column(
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
                Icon(Icons.add_home_work_rounded, color: modeTheme.primary),
                const SizedBox(width: 10),
                Text(
                  'New Construction Project',
                  style: GoogleFonts.plusJakartaSans(
                    fontSize: 17,
                    fontWeight: FontWeight.w800,
                  ),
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
                  TextFormField(
                    controller: _nameCtrl,
                    validator: (v) => (v == null || v.trim().length < 2)
                        ? 'Enter project name'
                        : null,
                    decoration: InputDecoration(
                      labelText: 'Project Name (e.g. Dream Villa 2BHK)',
                      filled: true,
                      fillColor: TeritoryColors.background,
                      border: OutlineInputBorder(
                        borderRadius: BorderRadius.circular(14),
                      ),
                    ),
                  ),
                  const SizedBox(height: 12),
                  TextFormField(
                    controller: _localityCtrl,
                    decoration: InputDecoration(
                      labelText: 'Site Locality',
                      filled: true,
                      fillColor: TeritoryColors.background,
                      border: OutlineInputBorder(
                        borderRadius: BorderRadius.circular(14),
                      ),
                    ),
                  ),
                  const SizedBox(height: 12),
                  TextFormField(
                    controller: _descCtrl,
                    maxLines: 2,
                    decoration: InputDecoration(
                      labelText: 'Scope / Notes (optional)',
                      filled: true,
                      fillColor: TeritoryColors.background,
                      border: OutlineInputBorder(
                        borderRadius: BorderRadius.circular(14),
                      ),
                    ),
                  ),
                  const SizedBox(height: 14),
                  Text(
                    'Auto-Seeded Milestones',
                    style: GoogleFonts.plusJakartaSans(
                      fontSize: 13,
                      fontWeight: FontWeight.w800,
                    ),
                  ),
                  const SizedBox(height: 8),
                  Wrap(
                    spacing: 8,
                    runSpacing: 8,
                    children: [
                      for (var i = 0; i < kDefaultProjectMilestones.length; i++)
                        Chip(
                          avatar: CircleAvatar(
                            backgroundColor: modeTheme.primary,
                            child: Text(
                              '${i + 1}',
                              style: const TextStyle(
                                fontSize: 11,
                                color: Colors.white,
                                fontWeight: FontWeight.bold,
                              ),
                            ),
                          ),
                          label: Text(kDefaultProjectMilestones[i]),
                          backgroundColor: modeTheme.primaryLight,
                          side: BorderSide.none,
                        ),
                    ],
                  ),
                  const SizedBox(height: 14),
                  Text(
                    'Tap Site Pin on Map',
                    style: GoogleFonts.plusJakartaSans(
                      fontSize: 13,
                      fontWeight: FontWeight.w800,
                    ),
                  ),
                  const SizedBox(height: 8),
                  ClipRRect(
                    borderRadius: BorderRadius.circular(16),
                    child: SizedBox(
                      height: 145,
                      child: FlutterMap(
                        options: MapOptions(
                          initialCenter: _sitePin,
                          initialZoom: 14.0,
                          onTap: (_, p) => setState(() => _sitePin = p),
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
                                point: _sitePin,
                                width: 40,
                                height: 40,
                                alignment: Alignment.topCenter,
                                child: Icon(
                                  Icons.location_on_rounded,
                                  size: 38,
                                  color: modeTheme.primary,
                                ),
                              ),
                            ],
                          ),
                        ],
                      ),
                    ),
                  ),
                ],
              ),
            ),
          ),
          SafeArea(
            top: false,
            child: Padding(
              padding: const EdgeInsets.fromLTRB(20, 10, 20, 16),
              child: SizedBox(
                width: double.infinity,
                child: ElevatedButton(
                  onPressed: _saving ? null : _submit,
                  style: ElevatedButton.styleFrom(
                    backgroundColor: modeTheme.primary,
                    foregroundColor: Colors.white,
                    padding: const EdgeInsets.symmetric(vertical: 15),
                    shape: RoundedRectangleBorder(
                      borderRadius: BorderRadius.circular(16),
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
                          'Create Project',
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
    );
  }
}

// ─── PROJECT DETAIL SHEET (MILESTONES + EXPENSE LOG) ───────────────────

class ProjectDetailSheet extends ConsumerStatefulWidget {
  final String projectId;
  const ProjectDetailSheet({super.key, required this.projectId});

  static Future<void> show(
    BuildContext context, {
    required String projectId,
  }) {
    HapticFeedback.lightImpact();
    return showModalBottomSheet<void>(
      context: context,
      isScrollControlled: true,
      backgroundColor: Colors.transparent,
      builder: (_) => ProjectDetailSheet(projectId: projectId),
    );
  }

  @override
  ConsumerState<ProjectDetailSheet> createState() => _ProjectDetailSheetState();
}

class _ProjectDetailSheetState extends ConsumerState<ProjectDetailSheet> {
  final _dateFormat = DateFormat('dd MMM yyyy');

  Future<void> _cycleMilestone(
    ProjectModel project,
    ProjectMilestoneModel milestone,
  ) async {
    HapticFeedback.selectionClick();
    try {
      await ref.read(projectsProvider.notifier).updateMilestoneStatus(
            projectId: project.id,
            milestoneId: milestone.id,
            status: milestone.status.next,
          );
    } on ApiException catch (e) {
      if (!mounted) return;
      ScaffoldMessenger.of(context).showSnackBar(
        SnackBar(
          content: Text(e.message),
          backgroundColor: TeritoryColors.expiredRed,
        ),
      );
    }
  }

  Future<void> _deleteExpense(
    ProjectModel project,
    ProjectExpenseModel expense,
  ) async {
    try {
      await ref.read(projectsProvider.notifier).deleteExpense(
            projectId: project.id,
            expenseId: expense.id,
          );
    } on ApiException catch (e) {
      if (!mounted) return;
      ScaffoldMessenger.of(context).showSnackBar(
        SnackBar(
          content: Text(e.message),
          backgroundColor: TeritoryColors.expiredRed,
        ),
      );
    }
  }

  @override
  Widget build(BuildContext context) {
    final modeTheme = TeritoryModeTheme.constructions;
    final projects =
        ref.watch(projectsProvider).valueOrNull ?? const <ProjectModel>[];
    final project = projects.where((p) => p.id == widget.projectId).firstOrNull;

    if (project == null) {
      return const SizedBox.shrink();
    }

    return DraggableScrollableSheet(
      initialChildSize: 0.85,
      minChildSize: 0.5,
      maxChildSize: 0.95,
      expand: false,
      builder: (context, scrollController) {
        return Container(
          decoration: const BoxDecoration(
            color: Colors.white,
            borderRadius: BorderRadius.vertical(top: Radius.circular(28)),
          ),
          child: Column(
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
              Expanded(
                child: ListView(
                  controller: scrollController,
                  padding: EdgeInsets.fromLTRB(
                    20,
                    16,
                    20,
                    MediaQuery.of(context).padding.bottom + 24,
                  ),
                  children: [
                    Row(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        Expanded(
                          child: Column(
                            crossAxisAlignment: CrossAxisAlignment.start,
                            children: [
                              Text(
                                project.name,
                                style: GoogleFonts.plusJakartaSans(
                                  fontSize: 19,
                                  fontWeight: FontWeight.w800,
                                  color: TeritoryColors.textPrimary,
                                ),
                              ),
                              if (project.locality.isNotEmpty)
                                Text(
                                  project.locality,
                                  style: GoogleFonts.plusJakartaSans(
                                    fontSize: 12.5,
                                    color: TeritoryColors.textSecondary,
                                  ),
                                ),
                            ],
                          ),
                        ),
                        Column(
                          crossAxisAlignment: CrossAxisAlignment.end,
                          children: [
                            Text(
                              formatInr(project.totalSpent),
                              style: GoogleFonts.plusJakartaSans(
                                fontSize: 17,
                                fontWeight: FontWeight.w900,
                                color: modeTheme.primaryDark,
                              ),
                            ),
                            Text(
                              'Total Spent',
                              style: GoogleFonts.plusJakartaSans(
                                fontSize: 11,
                                color: TeritoryColors.textSecondary,
                              ),
                            ),
                          ],
                        ),
                      ],
                    ),
                    const SizedBox(height: 12),
                    SingleChildScrollView(
                      scrollDirection: Axis.horizontal,
                      child: Row(
                        children: [
                          for (final st in ProjectStatus.values)
                            Padding(
                              padding: const EdgeInsets.only(right: 8),
                              child: ChoiceChip(
                                label: Text(st.label),
                                selected: project.status == st,
                                selectedColor: modeTheme.primaryLight,
                                labelStyle: GoogleFonts.plusJakartaSans(
                                  fontSize: 12,
                                  fontWeight: FontWeight.w700,
                                  color: project.status == st
                                      ? modeTheme.primaryDark
                                      : TeritoryColors.textSecondary,
                                ),
                                onSelected: (_) => ref
                                    .read(projectsProvider.notifier)
                                    .updateProjectStatus(
                                      projectId: project.id,
                                      status: st,
                                    ),
                              ),
                            ),
                        ],
                      ),
                    ),
                    const SizedBox(height: 14),
                    ClipRRect(
                      borderRadius: BorderRadius.circular(8),
                      child: LinearProgressIndicator(
                        value: project.milestoneProgress,
                        minHeight: 8,
                        backgroundColor: TeritoryColors.surfaceContainer,
                        valueColor:
                            AlwaysStoppedAnimation<Color>(modeTheme.primary),
                      ),
                    ),
                    const SizedBox(height: 18),
                    Text(
                      'Milestones Checklist',
                      style: GoogleFonts.plusJakartaSans(
                        fontSize: 15,
                        fontWeight: FontWeight.w800,
                      ),
                    ),
                    const SizedBox(height: 4),
                    Text(
                      'Tap any stage to advance: Pending → In Progress → Completed',
                      style: GoogleFonts.plusJakartaSans(
                        fontSize: 11.5,
                        color: TeritoryColors.textSecondary,
                      ),
                    ),
                    const SizedBox(height: 10),
                    for (final m in project.milestones)
                      _MilestoneTile(
                        milestone: m,
                        modeTheme: modeTheme,
                        onTap: () => _cycleMilestone(project, m),
                      ),
                    const SizedBox(height: 18),
                    Row(
                      mainAxisAlignment: MainAxisAlignment.spaceBetween,
                      children: [
                        Text(
                          'Expense Log (${project.expenses.length})',
                          style: GoogleFonts.plusJakartaSans(
                            fontSize: 15,
                            fontWeight: FontWeight.w800,
                          ),
                        ),
                        ElevatedButton.icon(
                          onPressed: () => AddExpenseSheet.show(
                            context,
                            projectId: project.id,
                          ),
                          icon: const Icon(Icons.add_rounded, size: 16),
                          label: const Text('Add Expense'),
                          style: ElevatedButton.styleFrom(
                            backgroundColor: modeTheme.primary,
                            foregroundColor: Colors.white,
                            visualDensity: VisualDensity.compact,
                            shape: RoundedRectangleBorder(
                              borderRadius: BorderRadius.circular(10),
                            ),
                          ),
                        ),
                      ],
                    ),
                    const SizedBox(height: 10),
                    if (project.expenses.isEmpty)
                      Container(
                        padding: const EdgeInsets.all(16),
                        decoration: BoxDecoration(
                          color: TeritoryColors.background,
                          borderRadius: BorderRadius.circular(14),
                          border: Border.all(color: TeritoryColors.border),
                        ),
                        child: Text(
                          'No expenses logged yet. Tap "Add Expense" to track material, labor, or equipment bills.',
                          style: GoogleFonts.plusJakartaSans(
                            fontSize: 12.5,
                            color: TeritoryColors.textSecondary,
                          ),
                        ),
                      )
                    else
                      for (final exp in project.expenses)
                        Container(
                          margin: const EdgeInsets.only(bottom: 8),
                          padding: const EdgeInsets.symmetric(
                            horizontal: 12,
                            vertical: 10,
                          ),
                          decoration: BoxDecoration(
                            color: TeritoryColors.background,
                            borderRadius: BorderRadius.circular(14),
                            border: Border.all(color: TeritoryColors.border),
                          ),
                          child: Row(
                            children: [
                              Container(
                                padding: const EdgeInsets.symmetric(
                                  horizontal: 8,
                                  vertical: 4,
                                ),
                                decoration: BoxDecoration(
                                  color: modeTheme.primaryLight,
                                  borderRadius: BorderRadius.circular(8),
                                ),
                                child: Text(
                                  exp.category,
                                  style: GoogleFonts.plusJakartaSans(
                                    fontSize: 10.5,
                                    fontWeight: FontWeight.w700,
                                    color: modeTheme.primaryDark,
                                  ),
                                ),
                              ),
                              const SizedBox(width: 10),
                              Expanded(
                                child: Column(
                                  crossAxisAlignment: CrossAxisAlignment.start,
                                  children: [
                                    Text(
                                      exp.description,
                                      style: GoogleFonts.plusJakartaSans(
                                        fontSize: 13.5,
                                        fontWeight: FontWeight.w700,
                                      ),
                                    ),
                                    Text(
                                      _dateFormat.format(exp.date),
                                      style: GoogleFonts.plusJakartaSans(
                                        fontSize: 11,
                                        color: TeritoryColors.textSecondary,
                                      ),
                                    ),
                                  ],
                                ),
                              ),
                              Text(
                                formatInr(exp.amount),
                                style: GoogleFonts.plusJakartaSans(
                                  fontSize: 14,
                                  fontWeight: FontWeight.w800,
                                  color: TeritoryColors.textPrimary,
                                ),
                              ),
                              IconButton(
                                icon: const Icon(
                                  Icons.delete_outline_rounded,
                                  size: 18,
                                  color: TeritoryColors.expiredRed,
                                ),
                                onPressed: () => _deleteExpense(project, exp),
                                tooltip: 'Delete expense',
                              ),
                            ],
                          ),
                        ),
                  ],
                ),
              ),
            ],
          ),
        );
      },
    );
  }
}

class _MilestoneTile extends StatelessWidget {
  final ProjectMilestoneModel milestone;
  final ModeThemeData modeTheme;
  final VoidCallback onTap;

  const _MilestoneTile({
    required this.milestone,
    required this.modeTheme,
    required this.onTap,
  });

  @override
  Widget build(BuildContext context) {
    final (icon, bg, fg) = switch (milestone.status) {
      MilestoneStatus.pending => (
          Icons.radio_button_unchecked_rounded,
          TeritoryColors.surfaceContainer,
          TeritoryColors.textSecondary,
        ),
      MilestoneStatus.inProgress => (
          Icons.timelapse_rounded,
          modeTheme.primaryLight,
          modeTheme.primaryDark,
        ),
      MilestoneStatus.completed => (
          Icons.check_circle_rounded,
          TeritoryColors.emeraldGreen.withValues(alpha: 0.14),
          TeritoryColors.emeraldGreen,
        ),
    };

    return Container(
      margin: const EdgeInsets.only(bottom: 8),
      child: Material(
        color: TeritoryColors.background,
        borderRadius: BorderRadius.circular(14),
        child: InkWell(
          onTap: onTap,
          borderRadius: BorderRadius.circular(14),
          child: Container(
            padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 11),
            decoration: BoxDecoration(
              borderRadius: BorderRadius.circular(14),
              border: Border.all(
                color: milestone.status == MilestoneStatus.inProgress
                    ? modeTheme.primary.withValues(alpha: 0.5)
                    : TeritoryColors.border,
              ),
            ),
            child: Row(
              children: [
                Icon(icon, color: fg, size: 22),
                const SizedBox(width: 10),
                Expanded(
                  child: Text(
                    '${milestone.orderIndex + 1}. ${milestone.title}',
                    style: GoogleFonts.plusJakartaSans(
                      fontSize: 14,
                      fontWeight: FontWeight.w700,
                      decoration: milestone.status == MilestoneStatus.completed
                          ? TextDecoration.lineThrough
                          : null,
                      color: milestone.status == MilestoneStatus.completed
                          ? TeritoryColors.textSecondary
                          : TeritoryColors.textPrimary,
                    ),
                  ),
                ),
                Container(
                  padding: const EdgeInsets.symmetric(
                    horizontal: 9,
                    vertical: 4,
                  ),
                  decoration: BoxDecoration(
                    color: bg,
                    borderRadius: BorderRadius.circular(10),
                  ),
                  child: Text(
                    milestone.status.label,
                    style: GoogleFonts.plusJakartaSans(
                      fontSize: 11,
                      fontWeight: FontWeight.w800,
                      color: fg,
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
}

// ─── ADD EXPENSE SHEET ─────────────────────────────────────────────────

class AddExpenseSheet extends ConsumerStatefulWidget {
  final String projectId;
  const AddExpenseSheet({super.key, required this.projectId});

  static Future<ProjectExpenseModel?> show(
    BuildContext context, {
    required String projectId,
  }) {
    return showModalBottomSheet<ProjectExpenseModel>(
      context: context,
      isScrollControlled: true,
      backgroundColor: Colors.transparent,
      builder: (_) => AddExpenseSheet(projectId: projectId),
    );
  }

  @override
  ConsumerState<AddExpenseSheet> createState() => _AddExpenseSheetState();
}

class _AddExpenseSheetState extends ConsumerState<AddExpenseSheet> {
  final _formKey = GlobalKey<FormState>();
  final _descCtrl = TextEditingController();
  final _amountCtrl = TextEditingController();
  String _category = 'Materials';
  bool _saving = false;

  static const _categories = [
    'Materials',
    'Labor',
    'Equipment',
    'Contractor',
    'Permits',
    'Other',
  ];

  @override
  void dispose() {
    _descCtrl.dispose();
    _amountCtrl.dispose();
    super.dispose();
  }

  Future<void> _submit() async {
    if (_saving) return;
    if (!(_formKey.currentState?.validate() ?? false)) return;
    final amount = double.tryParse(_amountCtrl.text.trim());
    if (amount == null || amount <= 0) return;

    setState(() => _saving = true);
    try {
      final created = await ref.read(projectsProvider.notifier).addExpense(
            projectId: widget.projectId,
            description: _descCtrl.text.trim(),
            amount: amount,
            category: _category,
            date: DateTime.now(),
          );
      if (!mounted) return;
      Navigator.of(context).pop(created);
    } on ApiException catch (e) {
      if (!mounted) return;
      ScaffoldMessenger.of(context).showSnackBar(
        SnackBar(
          content: Text(e.message),
          backgroundColor: TeritoryColors.expiredRed,
        ),
      );
    } finally {
      if (mounted) setState(() => _saving = false);
    }
  }

  @override
  Widget build(BuildContext context) {
    final modeTheme = TeritoryModeTheme.constructions;
    return Container(
      padding: EdgeInsets.fromLTRB(
        20,
        14,
        20,
        MediaQuery.of(context).viewInsets.bottom +
            MediaQuery.of(context).padding.bottom +
            20,
      ),
      decoration: const BoxDecoration(
        color: Colors.white,
        borderRadius: BorderRadius.vertical(top: Radius.circular(28)),
      ),
      child: Form(
        key: _formKey,
        child: Column(
          mainAxisSize: MainAxisSize.min,
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Center(
              child: Container(
                width: 42,
                height: 4,
                decoration: BoxDecoration(
                  color: TeritoryColors.border,
                  borderRadius: BorderRadius.circular(2),
                ),
              ),
            ),
            const SizedBox(height: 14),
            Text(
              'Log Site Expense',
              style: GoogleFonts.plusJakartaSans(
                fontSize: 17,
                fontWeight: FontWeight.w800,
              ),
            ),
            const SizedBox(height: 14),
            TextFormField(
              controller: _descCtrl,
              validator: (v) => (v == null || v.trim().isEmpty)
                  ? 'Enter expense description'
                  : null,
              decoration: InputDecoration(
                labelText: 'Description (e.g. 50 bags OPC 53 Cement)',
                filled: true,
                fillColor: TeritoryColors.background,
                border: OutlineInputBorder(
                  borderRadius: BorderRadius.circular(14),
                ),
              ),
            ),
            const SizedBox(height: 12),
            TextFormField(
              controller: _amountCtrl,
              keyboardType: TextInputType.number,
              validator: (v) {
                final parsed = double.tryParse(v?.trim() ?? '');
                if (parsed == null || parsed <= 0) {
                  return 'Enter valid ₹ amount';
                }
                return null;
              },
              decoration: InputDecoration(
                labelText: 'Amount (₹)',
                prefixIcon: const Icon(Icons.currency_rupee_rounded),
                filled: true,
                fillColor: TeritoryColors.background,
                border: OutlineInputBorder(
                  borderRadius: BorderRadius.circular(14),
                ),
              ),
            ),
            const SizedBox(height: 12),
            Wrap(
              spacing: 8,
              runSpacing: 8,
              children: [
                for (final cat in _categories)
                  ChoiceChip(
                    label: Text(cat),
                    selected: _category == cat,
                    selectedColor: modeTheme.primaryLight,
                    labelStyle: GoogleFonts.plusJakartaSans(
                      fontSize: 12,
                      fontWeight: FontWeight.w700,
                      color: _category == cat
                          ? modeTheme.primaryDark
                          : TeritoryColors.textSecondary,
                    ),
                    onSelected: (_) => setState(() => _category = cat),
                  ),
              ],
            ),
            const SizedBox(height: 16),
            SizedBox(
              width: double.infinity,
              child: ElevatedButton(
                onPressed: _saving ? null : _submit,
                style: ElevatedButton.styleFrom(
                  backgroundColor: modeTheme.primary,
                  foregroundColor: Colors.white,
                  padding: const EdgeInsets.symmetric(vertical: 14),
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
                        'Save Expense',
                        style: GoogleFonts.plusJakartaSans(
                          fontWeight: FontWeight.w800,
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
