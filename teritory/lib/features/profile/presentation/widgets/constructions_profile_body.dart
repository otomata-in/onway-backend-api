import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';
import 'package:google_fonts/google_fonts.dart';
import 'package:latlong2/latlong.dart';

import '../../../../core/models/api_user.dart';
import '../../../../core/providers/app_mode_provider.dart';
import '../../../../core/providers/location_provider.dart';
import '../../../../core/services/api_service.dart';
import '../../../../core/services/location_service.dart';
import '../../../../core/theme/mode_theme.dart';
import '../../../../core/theme/teritory_theme.dart';
import '../../../constructions/application/construction_provider.dart';
import '../../../constructions/data/construction_models.dart';
import '../../../constructions/presentation/contractors_screen.dart';
import '../../../constructions/presentation/equipment_materials_screen.dart';
import '../../../constructions/presentation/project_tracker_screen.dart';
import '../../../constructions/presentation/site_map_screen.dart';
import 'profile_shared_header.dart';

/// Profile body rendered when the user switches to [TeritoryMode.constructions].
///
/// Displays the user's contractor/supplier identity, KPIs, quick actions,
/// equipment & materials inventory, active construction projects, and posted
/// requirements & submitted quotes.
class ConstructionsProfileBody extends ConsumerWidget {
  const ConstructionsProfileBody({
    super.key,
    required this.profile,
    required this.onRefreshProfile,
  });

  final ApiUser profile;
  final Future<void> Function() onRefreshProfile;

  Future<void> _refreshAll(WidgetRef ref) async {
    ref.invalidate(myConstructionRequirementsProvider);
    await Future.wait([
      onRefreshProfile(),
      ref.read(myConstructionProviderProvider.notifier).refresh(),
      ref.read(projectsProvider.notifier).refresh(),
    ]);
  }

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    const modeTheme = TeritoryModeTheme.constructions;
    final providerAsync = ref.watch(myConstructionProviderProvider);
    final projectsAsync = ref.watch(projectsProvider);
    final reqsAsync = ref.watch(myConstructionRequirementsProvider);
    final center = ref.watch(mapLocationProvider).valueOrNull?.coordinates ??
        const LatLng(MapLocation.fallbackLat, MapLocation.fallbackLng);

    final provider = providerAsync.valueOrNull;
    final projects = projectsAsync.valueOrNull ?? const <ProjectModel>[];
    final reqData = reqsAsync.valueOrNull;
    final postedReqs = reqData?.posted ?? const <ConstructionPostModel>[];
    final submittedQuotes =
        reqData?.submittedQuotes ?? const <ConstructionQuoteModel>[];

    final totalProjectSpend = projects.fold<double>(
      0.0,
      (sum, project) => sum + project.totalSpent,
    );
    final inventoryCount =
        (provider?.equipment.length ?? 0) + (provider?.materials.length ?? 0);
    final requestsAndQuotesCount = postedReqs.length + submittedQuotes.length;

    return RefreshIndicator(
      color: modeTheme.primary,
      onRefresh: () => _refreshAll(ref),
      child: ListView(
        physics: const AlwaysScrollableScrollPhysics(),
        padding: EdgeInsets.only(
          bottom: MediaQuery.of(context).padding.bottom + 110,
        ),
        children: [
          ProfileSharedHeader(
            profile: profile,
            mode: TeritoryMode.constructions,
            rolePill: _ConstructionRolePill(
              provider: provider,
              modeTheme: modeTheme,
            ),
            primaryActionLabel: 'My Projects',
            primaryActionIcon: Icons.architecture_rounded,
            onPrimaryAction: () => context.go('/rankings'),
            secondaryActionLabel: 'Supply & Quotes',
            secondaryActionIcon: Icons.local_shipping_rounded,
            onSecondaryAction: () => context.go('/trips'),
          ),
          const SizedBox(height: 16),
          Padding(
            padding: const EdgeInsets.symmetric(horizontal: 16),
            child: _BusinessIdentitySection(
              providerAsync: providerAsync,
              modeTheme: modeTheme,
              onRetry: () =>
                  ref.read(myConstructionProviderProvider.notifier).refresh(),
            ),
          ),
          const SizedBox(height: 16),
          Padding(
            padding: const EdgeInsets.symmetric(horizontal: 16),
            child: _ConstructionsKpiGrid(
              projectsCount: projects.length,
              totalSpend: totalProjectSpend,
              inventoryCount: inventoryCount,
              requestsAndQuotesCount: requestsAndQuotesCount,
              modeTheme: modeTheme,
            ),
          ),
          const SizedBox(height: 16),
          Padding(
            padding: const EdgeInsets.symmetric(horizontal: 16),
            child: _QuickActionsSection(
              isRegisteredProvider: provider != null,
              modeTheme: modeTheme,
              onNewProject: () => NewProjectSheet.show(context),
              onPostRequirement: () async {
                final created = await PostRequirementSheet.show(
                  context,
                  initialCoordinates: center,
                );
                if (created != null) {
                  ref.invalidate(myConstructionRequirementsProvider);
                }
              },
              onAddEquipment: () async {
                final created = await AddEquipmentSheet.show(context);
                if (created != null) {
                  ref.read(myConstructionProviderProvider.notifier).refresh();
                }
              },
              onAddMaterial: () async {
                final created = await AddMaterialSheet.show(context);
                if (created != null) {
                  ref.read(myConstructionProviderProvider.notifier).refresh();
                }
              },
            ),
          ),
          if (provider != null) ...[
            const SizedBox(height: 20),
            Padding(
              padding: const EdgeInsets.symmetric(horizontal: 16),
              child: _InventorySection(
                provider: provider,
                modeTheme: modeTheme,
                onOpenMarketplace: () => context.go('/trips'),
                onAddEquipment: () async {
                  final created = await AddEquipmentSheet.show(context);
                  if (created != null) {
                    ref.read(myConstructionProviderProvider.notifier).refresh();
                  }
                },
                onAddMaterial: () async {
                  final created = await AddMaterialSheet.show(context);
                  if (created != null) {
                    ref.read(myConstructionProviderProvider.notifier).refresh();
                  }
                },
              ),
            ),
          ],
          const SizedBox(height: 20),
          Padding(
            padding: const EdgeInsets.symmetric(horizontal: 16),
            child: _ActiveProjectsSection(
              projectsAsync: projectsAsync,
              modeTheme: modeTheme,
              onRetry: () => ref.read(projectsProvider.notifier).refresh(),
              onViewAll: () => context.go('/rankings'),
              onCreateProject: () => NewProjectSheet.show(context),
              onOpenProject: (projectId) => ProjectDetailSheet.show(
                context,
                projectId: projectId,
              ),
            ),
          ),
          const SizedBox(height: 20),
          Padding(
            padding: const EdgeInsets.symmetric(horizontal: 16),
            child: _RequirementsAndQuotesSection(
              reqsAsync: reqsAsync,
              modeTheme: modeTheme,
              onRetry: () =>
                  ref.invalidate(myConstructionRequirementsProvider),
              onOpenPost: (post) async {
                await AcceptQuoteSheet.show(
                  context,
                  post: post,
                  canAccept: true,
                );
                ref.invalidate(myConstructionRequirementsProvider);
              },
            ),
          ),
        ],
      ),
    );
  }
}

class _ConstructionRolePill extends StatelessWidget {
  const _ConstructionRolePill({
    required this.provider,
    required this.modeTheme,
  });

  final ConstructionProviderModel? provider;
  final ModeThemeData modeTheme;

  @override
  Widget build(BuildContext context) {
    final label = provider != null
        ? '${provider!.companyName} · ${provider!.type.shortTitle}'
        : 'Site Owner & Builder';
    final icon = provider?.type.icon ?? Icons.construction_rounded;

    return Container(
      padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 5),
      decoration: BoxDecoration(
        color: modeTheme.primaryLight,
        borderRadius: BorderRadius.circular(20),
        border: Border.all(color: modeTheme.primary.withValues(alpha: 0.35)),
      ),
      child: Row(
        mainAxisSize: MainAxisSize.min,
        children: [
          Icon(icon, size: 14, color: modeTheme.primaryDark),
          const SizedBox(width: 5),
          Flexible(
            child: Text(
              label,
              maxLines: 1,
              overflow: TextOverflow.ellipsis,
              style: GoogleFonts.plusJakartaSans(
                fontSize: 11.5,
                fontWeight: FontWeight.w800,
                color: modeTheme.primaryDark,
              ),
            ),
          ),
        ],
      ),
    );
  }
}

class _BusinessIdentitySection extends StatelessWidget {
  const _BusinessIdentitySection({
    required this.providerAsync,
    required this.modeTheme,
    required this.onRetry,
  });

  final AsyncValue<ConstructionProviderModel?> providerAsync;
  final ModeThemeData modeTheme;
  final VoidCallback onRetry;

  @override
  Widget build(BuildContext context) {
    final provider = providerAsync.valueOrNull;
    if (provider != null) {
      return _RegisteredBusinessCard(provider: provider, modeTheme: modeTheme);
    }

    if (providerAsync.isLoading) {
      return Container(
        padding: const EdgeInsets.all(20),
        decoration: BoxDecoration(
          color: Colors.white,
          borderRadius: BorderRadius.circular(20),
          border: Border.all(color: TeritoryColors.border),
        ),
        child: Row(
          children: [
            SizedBox(
              width: 20,
              height: 20,
              child: CircularProgressIndicator(
                strokeWidth: 2.2,
                color: modeTheme.primary,
              ),
            ),
            const SizedBox(width: 12),
            Text(
              'Loading business profile...',
              style: GoogleFonts.plusJakartaSans(
                fontSize: 13,
                fontWeight: FontWeight.w600,
                color: TeritoryColors.textSecondary,
              ),
            ),
          ],
        ),
      );
    }

    if (providerAsync.hasError) {
      return _SectionErrorCard(
        message: providerAsync.error is ApiException
            ? (providerAsync.error as ApiException).message
            : 'Could not load contractor profile.',
        onRetry: onRetry,
        modeTheme: modeTheme,
      );
    }

    return _UnregisteredPromptCard(modeTheme: modeTheme);
  }
}

class _RegisteredBusinessCard extends StatelessWidget {
  const _RegisteredBusinessCard({
    required this.provider,
    required this.modeTheme,
  });

  final ConstructionProviderModel provider;
  final ModeThemeData modeTheme;

  @override
  Widget build(BuildContext context) {
    return Container(
      padding: const EdgeInsets.all(18),
      decoration: BoxDecoration(
        gradient: const LinearGradient(
          colors: [Color(0xFF78350F), Color(0xFFB45309)],
          begin: Alignment.topLeft,
          end: Alignment.bottomRight,
        ),
        borderRadius: BorderRadius.circular(22),
        boxShadow: [
          BoxShadow(
            color: const Color(0xFF78350F).withValues(alpha: 0.24),
            blurRadius: 16,
            offset: const Offset(0, 8),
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
                padding: const EdgeInsets.all(10),
                decoration: BoxDecoration(
                  color: Colors.white.withValues(alpha: 0.16),
                  borderRadius: BorderRadius.circular(14),
                ),
                child: Icon(
                  provider.type.icon,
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
                      provider.companyName,
                      style: GoogleFonts.plusJakartaSans(
                        fontSize: 18,
                        fontWeight: FontWeight.w800,
                        color: Colors.white,
                      ),
                    ),
                    const SizedBox(height: 6),
                    Wrap(
                      spacing: 6,
                      runSpacing: 6,
                      children: [
                        _DarkCardBadge(
                          icon: provider.type.icon,
                          label: provider.type.title,
                        ),
                        if (provider.isVerified)
                          const _DarkCardBadge(
                            icon: Icons.verified_rounded,
                            label: 'Verified',
                            accentColor: Color(0xFF34D399),
                          )
                        else
                          const _DarkCardBadge(
                            icon: Icons.shield_outlined,
                            label: 'Listed Business',
                          ),
                      ],
                    ),
                  ],
                ),
              ),
            ],
          ),
          const SizedBox(height: 14),
          Row(
            children: [
              _DarkMetricChip(
                label: '⭐ ${provider.rating.toStringAsFixed(1)} Rating',
              ),
              const SizedBox(width: 8),
              _DarkMetricChip(
                label: '${provider.projectsCompleted} Projects Completed',
              ),
            ],
          ),
          if (provider.services.isNotEmpty) ...[
            const SizedBox(height: 12),
            Wrap(
              spacing: 6,
              runSpacing: 6,
              children: provider.services
                  .take(6)
                  .map(
                    (service) => Container(
                      padding: const EdgeInsets.symmetric(
                        horizontal: 9,
                        vertical: 4,
                      ),
                      decoration: BoxDecoration(
                        color: Colors.white.withValues(alpha: 0.14),
                        borderRadius: BorderRadius.circular(10),
                        border: Border.all(
                          color: Colors.white.withValues(alpha: 0.18),
                        ),
                      ),
                      child: Text(
                        service,
                        style: GoogleFonts.plusJakartaSans(
                          fontSize: 11,
                          fontWeight: FontWeight.w600,
                          color: Colors.white,
                        ),
                      ),
                    ),
                  )
                  .toList(),
            ),
          ],
          const SizedBox(height: 14),
          SizedBox(
            width: double.infinity,
            child: ElevatedButton.icon(
              onPressed: () => RegisterContractorSheet.show(
                context,
                existing: provider,
              ),
              icon: const Icon(Icons.edit_note_rounded, size: 18),
              label: Text(
                'Edit Business Profile',
                style: GoogleFonts.plusJakartaSans(
                  fontSize: 13.5,
                  fontWeight: FontWeight.w800,
                ),
              ),
              style: ElevatedButton.styleFrom(
                backgroundColor: Colors.white,
                foregroundColor: const Color(0xFF78350F),
                elevation: 0,
                padding: const EdgeInsets.symmetric(vertical: 12),
                shape: RoundedRectangleBorder(
                  borderRadius: BorderRadius.circular(14),
                ),
              ),
            ),
          ),
        ],
      ),
    );
  }
}

class _DarkCardBadge extends StatelessWidget {
  const _DarkCardBadge({
    required this.icon,
    required this.label,
    this.accentColor = const Color(0xFFFDE68A),
  });

  final IconData icon;
  final String label;
  final Color accentColor;

  @override
  Widget build(BuildContext context) {
    return Container(
      padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 3),
      decoration: BoxDecoration(
        color: Colors.black.withValues(alpha: 0.22),
        borderRadius: BorderRadius.circular(10),
      ),
      child: Row(
        mainAxisSize: MainAxisSize.min,
        children: [
          Icon(icon, size: 13, color: accentColor),
          const SizedBox(width: 4),
          Text(
            label,
            style: GoogleFonts.plusJakartaSans(
              fontSize: 11,
              fontWeight: FontWeight.w700,
              color: Colors.white,
            ),
          ),
        ],
      ),
    );
  }
}

class _DarkMetricChip extends StatelessWidget {
  const _DarkMetricChip({required this.label});

  final String label;

  @override
  Widget build(BuildContext context) {
    return Container(
      padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 5),
      decoration: BoxDecoration(
        color: Colors.white.withValues(alpha: 0.16),
        borderRadius: BorderRadius.circular(12),
      ),
      child: Text(
        label,
        style: GoogleFonts.plusJakartaSans(
          fontSize: 12,
          fontWeight: FontWeight.w700,
          color: Colors.white,
        ),
      ),
    );
  }
}

class _UnregisteredPromptCard extends StatelessWidget {
  const _UnregisteredPromptCard({required this.modeTheme});

  final ModeThemeData modeTheme;

  @override
  Widget build(BuildContext context) {
    return Container(
      padding: const EdgeInsets.all(18),
      decoration: BoxDecoration(
        gradient: LinearGradient(
          colors: [
            modeTheme.primaryLight,
            const Color(0xFFFFFBEB),
          ],
          begin: Alignment.topLeft,
          end: Alignment.bottomRight,
        ),
        borderRadius: BorderRadius.circular(20),
        border: Border.all(color: modeTheme.primary.withValues(alpha: 0.3)),
      ),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Row(
            children: [
              Container(
                padding: const EdgeInsets.all(10),
                decoration: BoxDecoration(
                  color: modeTheme.primary,
                  borderRadius: BorderRadius.circular(12),
                ),
                child: const Icon(
                  Icons.add_business_rounded,
                  color: Colors.white,
                  size: 22,
                ),
              ),
              const SizedBox(width: 12),
              Expanded(
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Text(
                      'Register as Contractor or Supplier',
                      style: GoogleFonts.plusJakartaSans(
                        fontSize: 15.5,
                        fontWeight: FontWeight.w800,
                        color: TeritoryColors.textPrimary,
                      ),
                    ),
                    const SizedBox(height: 2),
                    Text(
                      'Building contractors, JCB/Tippers, Sand/Bricks, Engineers & more',
                      style: GoogleFonts.plusJakartaSans(
                        fontSize: 12,
                        fontWeight: FontWeight.w600,
                        color: modeTheme.primaryDark,
                      ),
                    ),
                  ],
                ),
              ),
            ],
          ),
          const SizedBox(height: 12),
          Text(
            'Create your construction business card to list heavy equipment, supply materials, and submit quotes on nearby site requirements.',
            style: GoogleFonts.plusJakartaSans(
              fontSize: 12.5,
              color: TeritoryColors.textSecondary,
              height: 1.4,
            ),
          ),
          const SizedBox(height: 14),
          SizedBox(
            width: double.infinity,
            child: ElevatedButton.icon(
              onPressed: () => RegisterContractorSheet.show(context),
              icon: const Icon(Icons.verified_user_rounded, size: 18),
              label: Text(
                'Register Business',
                style: GoogleFonts.plusJakartaSans(
                  fontSize: 13.5,
                  fontWeight: FontWeight.w800,
                ),
              ),
              style: ElevatedButton.styleFrom(
                backgroundColor: modeTheme.primary,
                foregroundColor: Colors.white,
                elevation: 0,
                padding: const EdgeInsets.symmetric(vertical: 12),
                shape: RoundedRectangleBorder(
                  borderRadius: BorderRadius.circular(14),
                ),
              ),
            ),
          ),
        ],
      ),
    );
  }
}

class _ConstructionsKpiGrid extends StatelessWidget {
  const _ConstructionsKpiGrid({
    required this.projectsCount,
    required this.totalSpend,
    required this.inventoryCount,
    required this.requestsAndQuotesCount,
    required this.modeTheme,
  });

  final int projectsCount;
  final double totalSpend;
  final int inventoryCount;
  final int requestsAndQuotesCount;
  final ModeThemeData modeTheme;

  @override
  Widget build(BuildContext context) {
    return Column(
      children: [
        Row(
          children: [
            Expanded(
              child: ProfileKpiCard(
                value: '$projectsCount',
                label: 'My Projects',
                icon: Icons.architecture_rounded,
                color: modeTheme.primary,
              ),
            ),
            const SizedBox(width: 10),
            Expanded(
              child: ProfileKpiCard(
                value: formatCompactInr(totalSpend),
                label: 'Total Spend',
                icon: Icons.currency_rupee_rounded,
                color: TeritoryColors.emeraldGreen,
              ),
            ),
          ],
        ),
        const SizedBox(height: 10),
        Row(
          children: [
            Expanded(
              child: ProfileKpiCard(
                value: '$inventoryCount',
                label: 'Inventory Items',
                icon: Icons.inventory_2_rounded,
                color: modeTheme.primaryDark,
              ),
            ),
            const SizedBox(width: 10),
            Expanded(
              child: ProfileKpiCard(
                value: '$requestsAndQuotesCount',
                label: 'Requests & Quotes',
                icon: Icons.request_quote_rounded,
                color: TeritoryColors.sapphireBlue,
              ),
            ),
          ],
        ),
      ],
    );
  }
}

class _QuickActionsSection extends StatelessWidget {
  const _QuickActionsSection({
    required this.isRegisteredProvider,
    required this.modeTheme,
    required this.onNewProject,
    required this.onPostRequirement,
    required this.onAddEquipment,
    required this.onAddMaterial,
  });

  final bool isRegisteredProvider;
  final ModeThemeData modeTheme;
  final VoidCallback onNewProject;
  final VoidCallback onPostRequirement;
  final VoidCallback onAddEquipment;
  final VoidCallback onAddMaterial;

  @override
  Widget build(BuildContext context) {
    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        const _SectionTitle(title: 'Quick Actions'),
        const SizedBox(height: 10),
        Wrap(
          spacing: 8,
          runSpacing: 8,
          children: [
            _QuickActionChip(
              icon: Icons.add_home_work_rounded,
              label: 'New Project',
              onTap: onNewProject,
              modeTheme: modeTheme,
              isPrimary: true,
            ),
            _QuickActionChip(
              icon: Icons.post_add_rounded,
              label: 'Post Requirement',
              onTap: onPostRequirement,
              modeTheme: modeTheme,
            ),
            if (isRegisteredProvider) ...[
              _QuickActionChip(
                icon: Icons.precision_manufacturing_rounded,
                label: 'Add Equipment',
                onTap: onAddEquipment,
                modeTheme: modeTheme,
              ),
              _QuickActionChip(
                icon: Icons.layers_rounded,
                label: 'Add Material',
                onTap: onAddMaterial,
                modeTheme: modeTheme,
              ),
            ],
          ],
        ),
      ],
    );
  }
}

class _QuickActionChip extends StatelessWidget {
  const _QuickActionChip({
    required this.icon,
    required this.label,
    required this.onTap,
    required this.modeTheme,
    this.isPrimary = false,
  });

  final IconData icon;
  final String label;
  final VoidCallback onTap;
  final ModeThemeData modeTheme;
  final bool isPrimary;

  @override
  Widget build(BuildContext context) {
    return Material(
      color: isPrimary ? modeTheme.primary : Colors.white,
      borderRadius: BorderRadius.circular(14),
      child: InkWell(
        onTap: onTap,
        borderRadius: BorderRadius.circular(14),
        child: Container(
          padding: const EdgeInsets.symmetric(horizontal: 13, vertical: 10),
          decoration: BoxDecoration(
            borderRadius: BorderRadius.circular(14),
            border: Border.all(
              color: isPrimary ? modeTheme.primary : TeritoryColors.border,
            ),
          ),
          child: Row(
            mainAxisSize: MainAxisSize.min,
            children: [
              Icon(
                icon,
                size: 16,
                color: isPrimary ? Colors.white : modeTheme.primaryDark,
              ),
              const SizedBox(width: 6),
              Text(
                label,
                style: GoogleFonts.plusJakartaSans(
                  fontSize: 12.5,
                  fontWeight: FontWeight.w700,
                  color: isPrimary ? Colors.white : TeritoryColors.textPrimary,
                ),
              ),
            ],
          ),
        ),
      ),
    );
  }
}

class _InventorySection extends StatelessWidget {
  const _InventorySection({
    required this.provider,
    required this.modeTheme,
    required this.onOpenMarketplace,
    required this.onAddEquipment,
    required this.onAddMaterial,
  });

  final ConstructionProviderModel provider;
  final ModeThemeData modeTheme;
  final VoidCallback onOpenMarketplace;
  final VoidCallback onAddEquipment;
  final VoidCallback onAddMaterial;

  @override
  Widget build(BuildContext context) {
    final equipment = provider.equipment;
    final materials = provider.materials;
    final total = equipment.length + materials.length;

    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        _SectionTitle(
          title: 'My Equipment & Materials Inventory',
          trailing: TextButton(
            onPressed: onOpenMarketplace,
            style: TextButton.styleFrom(
              visualDensity: VisualDensity.compact,
              foregroundColor: modeTheme.primaryDark,
            ),
            child: Text(
              total > 0 ? 'Marketplace ($total)' : 'Marketplace',
              style: GoogleFonts.plusJakartaSans(
                fontSize: 12.5,
                fontWeight: FontWeight.w700,
              ),
            ),
          ),
        ),
        const SizedBox(height: 10),
        if (total == 0)
          _EmptySectionCard(
            icon: Icons.inventory_2_outlined,
            title: 'No inventory items listed yet',
            subtitle:
                'Add your JCBs, tippers, cranes, or building materials with transparent rates.',
            modeTheme: modeTheme,
            actionLabel: 'Add Equipment',
            onAction: onAddEquipment,
            secondaryLabel: 'Add Material',
            onSecondary: onAddMaterial,
          )
        else ...[
          for (final eq in equipment) ...[
            _EquipmentInventoryTile(equipment: eq, modeTheme: modeTheme),
            const SizedBox(height: 8),
          ],
          for (final mat in materials) ...[
            _MaterialInventoryTile(material: mat, modeTheme: modeTheme),
            const SizedBox(height: 8),
          ],
        ],
      ],
    );
  }
}

class _EquipmentInventoryTile extends StatelessWidget {
  const _EquipmentInventoryTile({
    required this.equipment,
    required this.modeTheme,
  });

  final EquipmentListingModel equipment;
  final ModeThemeData modeTheme;

  @override
  Widget build(BuildContext context) {
    return Container(
      padding: const EdgeInsets.all(13),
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
              color: modeTheme.primaryLight,
              borderRadius: BorderRadius.circular(12),
            ),
            child: Icon(
              Icons.precision_manufacturing_rounded,
              size: 19,
              color: modeTheme.primaryDark,
            ),
          ),
          const SizedBox(width: 11),
          Expanded(
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Text(
                  equipment.name,
                  maxLines: 1,
                  overflow: TextOverflow.ellipsis,
                  style: GoogleFonts.plusJakartaSans(
                    fontSize: 14,
                    fontWeight: FontWeight.w800,
                    color: TeritoryColors.textPrimary,
                  ),
                ),
                const SizedBox(height: 2),
                Text(
                  '${equipment.category} · ${equipment.isAvailable ? 'Available' : 'Busy'}',
                  maxLines: 1,
                  overflow: TextOverflow.ellipsis,
                  style: GoogleFonts.plusJakartaSans(
                    fontSize: 11.5,
                    fontWeight: FontWeight.w600,
                    color: TeritoryColors.textSecondary,
                  ),
                ),
              ],
            ),
          ),
          const SizedBox(width: 8),
          Container(
            padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 5),
            decoration: BoxDecoration(
              color: modeTheme.primaryLight,
              borderRadius: BorderRadius.circular(10),
            ),
            child: Text(
              equipment.formattedRate,
              style: GoogleFonts.plusJakartaSans(
                fontSize: 12,
                fontWeight: FontWeight.w800,
                color: modeTheme.primaryDark,
              ),
            ),
          ),
        ],
      ),
    );
  }
}

class _MaterialInventoryTile extends StatelessWidget {
  const _MaterialInventoryTile({
    required this.material,
    required this.modeTheme,
  });

  final MaterialListingModel material;
  final ModeThemeData modeTheme;

  @override
  Widget build(BuildContext context) {
    return Container(
      padding: const EdgeInsets.all(13),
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
              color: modeTheme.primaryLight,
              borderRadius: BorderRadius.circular(12),
            ),
            child: Icon(
              Icons.layers_rounded,
              size: 19,
              color: modeTheme.primaryDark,
            ),
          ),
          const SizedBox(width: 11),
          Expanded(
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Text(
                  material.name,
                  maxLines: 1,
                  overflow: TextOverflow.ellipsis,
                  style: GoogleFonts.plusJakartaSans(
                    fontSize: 14,
                    fontWeight: FontWeight.w800,
                    color: TeritoryColors.textPrimary,
                  ),
                ),
                const SizedBox(height: 2),
                Text(
                  '${material.category} · Min ${material.minOrder}'
                  '${material.deliveryAvailable ? ' · Delivery' : ''}',
                  maxLines: 1,
                  overflow: TextOverflow.ellipsis,
                  style: GoogleFonts.plusJakartaSans(
                    fontSize: 11.5,
                    fontWeight: FontWeight.w600,
                    color: TeritoryColors.textSecondary,
                  ),
                ),
              ],
            ),
          ),
          const SizedBox(width: 8),
          Container(
            padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 5),
            decoration: BoxDecoration(
              color: TeritoryColors.emeraldGreen.withValues(alpha: 0.12),
              borderRadius: BorderRadius.circular(10),
            ),
            child: Text(
              material.formattedPrice,
              style: GoogleFonts.plusJakartaSans(
                fontSize: 12,
                fontWeight: FontWeight.w800,
                color: TeritoryColors.emeraldGreen,
              ),
            ),
          ),
        ],
      ),
    );
  }
}

class _ActiveProjectsSection extends StatelessWidget {
  const _ActiveProjectsSection({
    required this.projectsAsync,
    required this.modeTheme,
    required this.onRetry,
    required this.onViewAll,
    required this.onCreateProject,
    required this.onOpenProject,
  });

  final AsyncValue<List<ProjectModel>> projectsAsync;
  final ModeThemeData modeTheme;
  final VoidCallback onRetry;
  final VoidCallback onViewAll;
  final VoidCallback onCreateProject;
  final ValueChanged<String> onOpenProject;

  @override
  Widget build(BuildContext context) {
    final projects = projectsAsync.valueOrNull;

    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        _SectionTitle(
          title: 'Active Construction Projects',
          trailing: projects != null && projects.isNotEmpty
              ? TextButton(
                  onPressed: onViewAll,
                  style: TextButton.styleFrom(
                    visualDensity: VisualDensity.compact,
                    foregroundColor: modeTheme.primaryDark,
                  ),
                  child: Text(
                    'All (${projects.length})',
                    style: GoogleFonts.plusJakartaSans(
                      fontSize: 12.5,
                      fontWeight: FontWeight.w700,
                    ),
                  ),
                )
              : null,
        ),
        const SizedBox(height: 10),
        if (projects == null && projectsAsync.isLoading)
          _SectionLoadingCard(modeTheme: modeTheme)
        else if (projects == null && projectsAsync.hasError)
          _SectionErrorCard(
            message: projectsAsync.error is ApiException
                ? (projectsAsync.error as ApiException).message
                : 'Could not load your construction projects.',
            onRetry: onRetry,
            modeTheme: modeTheme,
          )
        else if (projects == null || projects.isEmpty)
          _EmptySectionCard(
            icon: Icons.architecture_rounded,
            title: 'No active projects yet',
            subtitle:
                'Track Foundation, Walls, Roof, Finishing & Handover milestones and site expenses.',
            modeTheme: modeTheme,
            actionLabel: 'New Project',
            onAction: onCreateProject,
          )
        else
          ...projects.take(4).map(
                (project) => Padding(
                  padding: const EdgeInsets.only(bottom: 10),
                  child: _CompactProjectCard(
                    project: project,
                    modeTheme: modeTheme,
                    onTap: () => onOpenProject(project.id),
                  ),
                ),
              ),
      ],
    );
  }
}

class _CompactProjectCard extends StatelessWidget {
  const _CompactProjectCard({
    required this.project,
    required this.modeTheme,
    required this.onTap,
  });

  final ProjectModel project;
  final ModeThemeData modeTheme;
  final VoidCallback onTap;

  @override
  Widget build(BuildContext context) {
    final isCompleted = project.status == ProjectStatus.completed;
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
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Row(
                children: [
                  Container(
                    padding: const EdgeInsets.all(9),
                    decoration: BoxDecoration(
                      color: modeTheme.primaryLight,
                      borderRadius: BorderRadius.circular(12),
                    ),
                    child: Icon(
                      Icons.home_repair_service_rounded,
                      size: 19,
                      color: modeTheme.primary,
                    ),
                  ),
                  const SizedBox(width: 10),
                  Expanded(
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        Text(
                          project.name,
                          maxLines: 1,
                          overflow: TextOverflow.ellipsis,
                          style: GoogleFonts.plusJakartaSans(
                            fontSize: 15,
                            fontWeight: FontWeight.w800,
                            color: TeritoryColors.textPrimary,
                          ),
                        ),
                        if (project.locality.isNotEmpty)
                          Text(
                            project.locality,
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
                  const SizedBox(width: 8),
                  _StatusPill(
                    label: project.status.label,
                    color: isCompleted
                        ? TeritoryColors.emeraldGreen
                        : modeTheme.primaryDark,
                    backgroundColor: isCompleted
                        ? TeritoryColors.emeraldGreen.withValues(alpha: 0.14)
                        : modeTheme.primaryLight,
                  ),
                ],
              ),
              const SizedBox(height: 12),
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
                    formatInr(project.totalSpent),
                    style: GoogleFonts.plusJakartaSans(
                      fontSize: 13.5,
                      fontWeight: FontWeight.w800,
                      color: TeritoryColors.textPrimary,
                    ),
                  ),
                ],
              ),
              const SizedBox(height: 6),
              ClipRRect(
                borderRadius: BorderRadius.circular(8),
                child: LinearProgressIndicator(
                  value: project.milestoneProgress,
                  minHeight: 7,
                  backgroundColor: TeritoryColors.surfaceContainer,
                  valueColor: AlwaysStoppedAnimation<Color>(modeTheme.primary),
                ),
              ),
            ],
          ),
        ),
      ),
    );
  }
}

class _RequirementsAndQuotesSection extends StatelessWidget {
  const _RequirementsAndQuotesSection({
    required this.reqsAsync,
    required this.modeTheme,
    required this.onRetry,
    required this.onOpenPost,
  });

  final AsyncValue<
      ({
        List<ConstructionPostModel> posted,
        List<ConstructionQuoteModel> submittedQuotes,
      })> reqsAsync;
  final ModeThemeData modeTheme;
  final VoidCallback onRetry;
  final ValueChanged<ConstructionPostModel> onOpenPost;

  @override
  Widget build(BuildContext context) {
    final data = reqsAsync.valueOrNull;

    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        const _SectionTitle(title: 'My Site Requirements & Quotes'),
        const SizedBox(height: 10),
        if (data == null && reqsAsync.isLoading)
          _SectionLoadingCard(modeTheme: modeTheme)
        else if (data == null && reqsAsync.hasError)
          _SectionErrorCard(
            message: reqsAsync.error is ApiException
                ? (reqsAsync.error as ApiException).message
                : 'Could not load requirements & quotes.',
            onRetry: onRetry,
            modeTheme: modeTheme,
          )
        else if (data == null ||
            (data.posted.isEmpty && data.submittedQuotes.isEmpty))
          _EmptySectionCard(
            icon: Icons.request_quote_outlined,
            title: 'No site requirements or quotes yet',
            subtitle:
                'Post a requirement to collect quotes or submit quotes on nearby site jobs.',
            modeTheme: modeTheme,
          )
        else ...[
          Row(
            children: [
              Expanded(
                child: _SummaryPillCard(
                  icon: Icons.campaign_rounded,
                  count: data.posted.length,
                  label: 'Posted Requirements',
                  color: modeTheme.primary,
                  backgroundColor: modeTheme.primaryLight,
                ),
              ),
              const SizedBox(width: 10),
              Expanded(
                child: _SummaryPillCard(
                  icon: Icons.format_quote_rounded,
                  count: data.submittedQuotes.length,
                  label: 'Submitted Quotes',
                  color: TeritoryColors.sapphireBlue,
                  backgroundColor:
                      TeritoryColors.sapphireBlue.withValues(alpha: 0.12),
                ),
              ),
            ],
          ),
          if (data.posted.isNotEmpty) ...[
            const SizedBox(height: 12),
            Text(
              'Posted Requirements',
              style: GoogleFonts.plusJakartaSans(
                fontSize: 12.5,
                fontWeight: FontWeight.w700,
                color: TeritoryColors.textSecondary,
              ),
            ),
            const SizedBox(height: 8),
            for (final post in data.posted.take(4)) ...[
              _PostedRequirementTile(
                post: post,
                modeTheme: modeTheme,
                onTap: () => onOpenPost(post),
              ),
              const SizedBox(height: 8),
            ],
          ],
          if (data.submittedQuotes.isNotEmpty) ...[
            const SizedBox(height: 12),
            Text(
              'Quotes Submitted by Your Business',
              style: GoogleFonts.plusJakartaSans(
                fontSize: 12.5,
                fontWeight: FontWeight.w700,
                color: TeritoryColors.textSecondary,
              ),
            ),
            const SizedBox(height: 8),
            for (final quote in data.submittedQuotes.take(4)) ...[
              _SubmittedQuoteTile(quote: quote, modeTheme: modeTheme),
              const SizedBox(height: 8),
            ],
          ],
        ],
      ],
    );
  }
}

class _SummaryPillCard extends StatelessWidget {
  const _SummaryPillCard({
    required this.icon,
    required this.count,
    required this.label,
    required this.color,
    required this.backgroundColor,
  });

  final IconData icon;
  final int count;
  final String label;
  final Color color;
  final Color backgroundColor;

  @override
  Widget build(BuildContext context) {
    return Container(
      padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 10),
      decoration: BoxDecoration(
        color: Colors.white,
        borderRadius: BorderRadius.circular(14),
        border: Border.all(color: TeritoryColors.border),
      ),
      child: Row(
        children: [
          Container(
            padding: const EdgeInsets.all(6),
            decoration: BoxDecoration(
              color: backgroundColor,
              borderRadius: BorderRadius.circular(8),
            ),
            child: Icon(icon, size: 15, color: color),
          ),
          const SizedBox(width: 8),
          Expanded(
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Text(
                  '$count',
                  style: GoogleFonts.plusJakartaSans(
                    fontSize: 15,
                    fontWeight: FontWeight.w900,
                    color: TeritoryColors.textPrimary,
                  ),
                ),
                Text(
                  label,
                  maxLines: 1,
                  overflow: TextOverflow.ellipsis,
                  style: GoogleFonts.plusJakartaSans(
                    fontSize: 11,
                    fontWeight: FontWeight.w600,
                    color: TeritoryColors.textSecondary,
                  ),
                ),
              ],
            ),
          ),
        ],
      ),
    );
  }
}

class _PostedRequirementTile extends StatelessWidget {
  const _PostedRequirementTile({
    required this.post,
    required this.modeTheme,
    required this.onTap,
  });

  final ConstructionPostModel post;
  final ModeThemeData modeTheme;
  final VoidCallback onTap;

  @override
  Widget build(BuildContext context) {
    final isAssigned = post.status == ConstructionPostStatus.assigned ||
        post.status == ConstructionPostStatus.completed;
    return Material(
      color: Colors.white,
      borderRadius: BorderRadius.circular(16),
      child: InkWell(
        onTap: onTap,
        borderRadius: BorderRadius.circular(16),
        child: Container(
          padding: const EdgeInsets.all(13),
          decoration: BoxDecoration(
            borderRadius: BorderRadius.circular(16),
            border: Border.all(color: TeritoryColors.border),
          ),
          child: Row(
            children: [
              Container(
                padding: const EdgeInsets.all(9),
                decoration: BoxDecoration(
                  color: modeTheme.primaryLight,
                  borderRadius: BorderRadius.circular(11),
                ),
                child: Icon(
                  post.category.icon,
                  size: 19,
                  color: modeTheme.primary,
                ),
              ),
              const SizedBox(width: 11),
              Expanded(
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Text(
                      post.subType.isNotEmpty
                          ? '${post.category.shortTitle} · ${post.subType}'
                          : post.category.title,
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
                      '${post.budgetLabel} · ${post.quotesCount} quotes',
                      maxLines: 1,
                      overflow: TextOverflow.ellipsis,
                      style: GoogleFonts.plusJakartaSans(
                        fontSize: 11.5,
                        fontWeight: FontWeight.w600,
                        color: TeritoryColors.textSecondary,
                      ),
                    ),
                  ],
                ),
              ),
              const SizedBox(width: 8),
              _StatusPill(
                label: post.status.label,
                color: isAssigned
                    ? TeritoryColors.emeraldGreen
                    : modeTheme.primaryDark,
                backgroundColor: isAssigned
                    ? TeritoryColors.emeraldGreen.withValues(alpha: 0.14)
                    : modeTheme.primaryLight,
              ),
            ],
          ),
        ),
      ),
    );
  }
}

class _SubmittedQuoteTile extends StatelessWidget {
  const _SubmittedQuoteTile({
    required this.quote,
    required this.modeTheme,
  });

  final ConstructionQuoteModel quote;
  final ModeThemeData modeTheme;

  @override
  Widget build(BuildContext context) {
    final (statusColor, statusBg) = switch (quote.status) {
      QuoteStatus.accepted => (
          TeritoryColors.emeraldGreen,
          TeritoryColors.emeraldGreen.withValues(alpha: 0.14),
        ),
      QuoteStatus.rejected => (
          TeritoryColors.expiredRed,
          TeritoryColors.expiredRed.withValues(alpha: 0.12),
        ),
      QuoteStatus.pending => (modeTheme.primaryDark, modeTheme.primaryLight),
    };

    return Container(
      padding: const EdgeInsets.all(13),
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
              color: TeritoryColors.surfaceContainer,
              borderRadius: BorderRadius.circular(11),
            ),
            child: Icon(
              Icons.request_quote_rounded,
              size: 19,
              color: modeTheme.primaryDark,
            ),
          ),
          const SizedBox(width: 11),
          Expanded(
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Text(
                  'Quoted ${formatInr(quote.amount)}',
                  style: GoogleFonts.plusJakartaSans(
                    fontSize: 14,
                    fontWeight: FontWeight.w800,
                    color: TeritoryColors.textPrimary,
                  ),
                ),
                const SizedBox(height: 2),
                Text(
                  quote.notes.isNotEmpty
                      ? quote.notes
                      : 'Requirement #${quote.postId}',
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
          _StatusPill(
            label: quote.status.label,
            color: statusColor,
            backgroundColor: statusBg,
          ),
        ],
      ),
    );
  }
}

class _SectionTitle extends StatelessWidget {
  const _SectionTitle({required this.title, this.trailing});

  final String title;
  final Widget? trailing;

  @override
  Widget build(BuildContext context) {
    return Row(
      children: [
        Expanded(
          child: Text(
            title,
            style: GoogleFonts.plusJakartaSans(
              fontSize: 15.5,
              fontWeight: FontWeight.w800,
              color: TeritoryColors.textPrimary,
            ),
          ),
        ),
        ?trailing,
      ],
    );
  }
}

class _StatusPill extends StatelessWidget {
  const _StatusPill({
    required this.label,
    required this.color,
    required this.backgroundColor,
  });

  final String label;
  final Color color;
  final Color backgroundColor;

  @override
  Widget build(BuildContext context) {
    return Container(
      padding: const EdgeInsets.symmetric(horizontal: 9, vertical: 4),
      decoration: BoxDecoration(
        color: backgroundColor,
        borderRadius: BorderRadius.circular(10),
      ),
      child: Text(
        label,
        style: GoogleFonts.plusJakartaSans(
          fontSize: 11,
          fontWeight: FontWeight.w800,
          color: color,
        ),
      ),
    );
  }
}

class _SectionLoadingCard extends StatelessWidget {
  const _SectionLoadingCard({required this.modeTheme});

  final ModeThemeData modeTheme;

  @override
  Widget build(BuildContext context) {
    return Container(
      padding: const EdgeInsets.symmetric(vertical: 22),
      decoration: BoxDecoration(
        color: Colors.white,
        borderRadius: BorderRadius.circular(16),
        border: Border.all(color: TeritoryColors.border),
      ),
      child: Center(
        child: SizedBox(
          width: 22,
          height: 22,
          child: CircularProgressIndicator(
            strokeWidth: 2.2,
            color: modeTheme.primary,
          ),
        ),
      ),
    );
  }
}

class _SectionErrorCard extends StatelessWidget {
  const _SectionErrorCard({
    required this.message,
    required this.onRetry,
    required this.modeTheme,
  });

  final String message;
  final VoidCallback onRetry;
  final ModeThemeData modeTheme;

  @override
  Widget build(BuildContext context) {
    return Container(
      padding: const EdgeInsets.all(14),
      decoration: BoxDecoration(
        color: Colors.white,
        borderRadius: BorderRadius.circular(16),
        border: Border.all(color: TeritoryColors.border),
      ),
      child: Row(
        children: [
          Icon(Icons.error_outline_rounded, color: modeTheme.primary),
          const SizedBox(width: 10),
          Expanded(
            child: Text(
              message,
              style: GoogleFonts.plusJakartaSans(
                fontSize: 12.5,
                color: TeritoryColors.textSecondary,
              ),
            ),
          ),
          TextButton(
            onPressed: onRetry,
            style: TextButton.styleFrom(foregroundColor: modeTheme.primaryDark),
            child: const Text('Retry'),
          ),
        ],
      ),
    );
  }
}

class _EmptySectionCard extends StatelessWidget {
  const _EmptySectionCard({
    required this.icon,
    required this.title,
    required this.subtitle,
    required this.modeTheme,
    this.actionLabel,
    this.onAction,
    this.secondaryLabel,
    this.onSecondary,
  });

  final IconData icon;
  final String title;
  final String subtitle;
  final ModeThemeData modeTheme;
  final String? actionLabel;
  final VoidCallback? onAction;
  final String? secondaryLabel;
  final VoidCallback? onSecondary;

  @override
  Widget build(BuildContext context) {
    return Container(
      width: double.infinity,
      padding: const EdgeInsets.all(18),
      decoration: BoxDecoration(
        color: Colors.white,
        borderRadius: BorderRadius.circular(18),
        border: Border.all(color: TeritoryColors.border),
      ),
      child: Column(
        children: [
          Container(
            padding: const EdgeInsets.all(11),
            decoration: BoxDecoration(
              color: modeTheme.primaryLight,
              shape: BoxShape.circle,
            ),
            child: Icon(icon, size: 24, color: modeTheme.primaryDark),
          ),
          const SizedBox(height: 10),
          Text(
            title,
            textAlign: TextAlign.center,
            style: GoogleFonts.plusJakartaSans(
              fontSize: 14,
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
              height: 1.35,
            ),
          ),
          if (actionLabel != null && onAction != null) ...[
            const SizedBox(height: 12),
            Wrap(
              spacing: 8,
              runSpacing: 8,
              alignment: WrapAlignment.center,
              children: [
                ElevatedButton(
                  onPressed: onAction,
                  style: ElevatedButton.styleFrom(
                    backgroundColor: modeTheme.primary,
                    foregroundColor: Colors.white,
                    elevation: 0,
                    visualDensity: VisualDensity.compact,
                    shape: RoundedRectangleBorder(
                      borderRadius: BorderRadius.circular(10),
                    ),
                  ),
                  child: Text(
                    actionLabel!,
                    style: GoogleFonts.plusJakartaSans(
                      fontSize: 12.5,
                      fontWeight: FontWeight.w700,
                    ),
                  ),
                ),
                if (secondaryLabel != null && onSecondary != null)
                  OutlinedButton(
                    onPressed: onSecondary,
                    style: OutlinedButton.styleFrom(
                      foregroundColor: modeTheme.primaryDark,
                      side: BorderSide(color: modeTheme.primary),
                      visualDensity: VisualDensity.compact,
                      shape: RoundedRectangleBorder(
                        borderRadius: BorderRadius.circular(10),
                      ),
                    ),
                    child: Text(
                      secondaryLabel!,
                      style: GoogleFonts.plusJakartaSans(
                        fontSize: 12.5,
                        fontWeight: FontWeight.w700,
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
