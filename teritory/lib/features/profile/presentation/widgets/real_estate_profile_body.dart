import 'package:cached_network_image/cached_network_image.dart';
import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';
import 'package:google_fonts/google_fonts.dart';
import 'package:intl/intl.dart';
import 'package:latlong2/latlong.dart';

import '../../../../core/models/api_user.dart';
import '../../../../core/providers/app_mode_provider.dart';
import '../../../../core/providers/location_provider.dart';
import '../../../../core/services/api_service.dart';
import '../../../../core/services/location_service.dart';
import '../../../../core/theme/mode_theme.dart';
import '../../../../core/theme/teritory_theme.dart';
import '../../../real_estate/application/real_estate_provider.dart';
import '../../../real_estate/data/real_estate_models.dart';
import '../../../real_estate/presentation/market_stats_screen.dart';
import '../../../real_estate/presentation/property_map_screen.dart';
import 'profile_shared_header.dart';

/// Real Estate mode profile body showing agent/seller identity, property KPIs,
/// quick actions, listed properties, saved watchlist, and recent inquiries.
class RealEstateProfileBody extends ConsumerWidget {
  const RealEstateProfileBody({
    super.key,
    required this.profile,
    required this.onRefreshProfile,
  });

  final ApiUser profile;
  final Future<void> Function() onRefreshProfile;

  Future<void> _refreshAll(WidgetRef ref) async {
    await Future.wait([
      onRefreshProfile(),
      ref.read(myAgentProfileProvider.notifier).refresh(),
      ref.read(myPropertiesProvider.notifier).refresh(),
      ref.read(savedPropertiesProvider.notifier).refresh(),
      ref.read(propertyInquiriesProvider.notifier).refresh(),
    ]);
  }

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final modeTheme = TeritoryModeTheme.realEstate;
    final agentAsync = ref.watch(myAgentProfileProvider);
    final myPropsAsync = ref.watch(myPropertiesProvider);
    final savedAsync = ref.watch(savedPropertiesProvider);
    final inquiriesAsync = ref.watch(propertyInquiriesProvider);
    final mapLocation =
        ref.watch(mapLocationProvider).valueOrNull ?? MapLocation.fallback;
    final center = mapLocation.coordinates;

    final agent = agentAsync.valueOrNull;
    final myProperties = myPropsAsync.valueOrNull ?? const <PropertyListing>[];
    final savedList = savedAsync.valueOrNull ?? const <PropertyListing>[];
    final inquiries =
        inquiriesAsync.valueOrNull ?? const <PropertyInquiryModel>[];

    final activeListings = myProperties.where((p) => p.isActive).toList();
    final soldListings = myProperties.where((p) => p.isSold).toList();

    final bottomClearance = MediaQuery.of(context).padding.bottom + 110;

    return RefreshIndicator(
      color: modeTheme.primary,
      onRefresh: () => _refreshAll(ref),
      child: ListView(
        physics: const AlwaysScrollableScrollPhysics(),
        padding: EdgeInsets.only(bottom: bottomClearance),
        children: [
          ProfileSharedHeader(
            profile: profile,
            mode: TeritoryMode.realEstate,
            rolePill: _RealEstateRolePill(agent: agent),
            primaryActionLabel: 'My Properties',
            primaryActionIcon: Icons.home_work_rounded,
            onPrimaryAction: () => context.go('/trips'),
            secondaryActionLabel: 'Browse Listings',
            secondaryActionIcon: Icons.apartment_rounded,
            onSecondaryAction: () => context.go('/clans'),
          ),
          const SizedBox(height: 16),
          Padding(
            padding: const EdgeInsets.symmetric(horizontal: 16),
            child: _AgentIdentityCard(
              agent: agent,
              isLoading: agentAsync.isLoading && !agentAsync.hasValue,
              fallbackListingsCount: myProperties.length,
              onRegisterOrUpdate: () => RegisterAgentSheet.show(context),
            ),
          ),
          const SizedBox(height: 16),
          Padding(
            padding: const EdgeInsets.symmetric(horizontal: 16),
            child: _RealEstateKpiGrid(
              activeValue: myPropsAsync.hasValue
                  ? '${activeListings.length}'
                  : (myPropsAsync.isLoading ? '—' : '0'),
              soldValue: myPropsAsync.hasValue
                  ? '${soldListings.length}'
                  : (myPropsAsync.isLoading ? '—' : '0'),
              savedValue: savedAsync.hasValue
                  ? '${savedList.length}'
                  : (savedAsync.isLoading ? '—' : '0'),
              inquiriesValue: inquiriesAsync.hasValue
                  ? '${inquiries.length}'
                  : (inquiriesAsync.isLoading ? '—' : '0'),
            ),
          ),
          const SizedBox(height: 14),
          Padding(
            padding: const EdgeInsets.symmetric(horizontal: 16),
            child: _QuickActionsRow(
              center: center,
              onListProperty: () =>
                  ListPropertySheet.show(context, initialCenter: center),
              onMarketStats: () => context.go('/rankings'),
            ),
          ),
          const SizedBox(height: 22),
          _SectionHeader(
            title: 'My Listed Properties',
            actionLabel: myProperties.isNotEmpty ? 'View All' : null,
            onAction: myProperties.isNotEmpty
                ? () => context.go('/trips')
                : null,
          ),
          const SizedBox(height: 10),
          _MyListedPropertiesSection(
            asyncProperties: myPropsAsync,
            onListProperty: () =>
                ListPropertySheet.show(context, initialCenter: center),
            onRetry: () => ref.read(myPropertiesProvider.notifier).refresh(),
          ),
          const SizedBox(height: 22),
          _SectionHeader(
            title: 'Saved Watchlist',
            actionLabel: savedList.isNotEmpty ? 'View All' : null,
            onAction: savedList.isNotEmpty ? () => context.go('/trips') : null,
          ),
          const SizedBox(height: 10),
          _SavedWatchlistSection(
            asyncSaved: savedAsync,
            onRetry: () => ref.read(savedPropertiesProvider.notifier).refresh(),
          ),
          const SizedBox(height: 22),
          _SectionHeader(
            title: 'Recent Inquiries',
            actionLabel: inquiries.isNotEmpty ? 'View All' : null,
            onAction: inquiries.isNotEmpty ? () => context.go('/trips') : null,
          ),
          const SizedBox(height: 10),
          _RecentInquiriesSection(
            asyncInquiries: inquiriesAsync,
            onRetry: () =>
                ref.read(propertyInquiriesProvider.notifier).refresh(),
          ),
        ],
      ),
    );
  }
}

class _RealEstateRolePill extends StatelessWidget {
  const _RealEstateRolePill({required this.agent});

  final RealEstateAgentModel? agent;

  @override
  Widget build(BuildContext context) {
    final modeTheme = TeritoryModeTheme.realEstate;
    final String label;
    final IconData icon;

    if (agent != null) {
      final agency = agent!.agency.trim();
      final prefix = agent!.isVerified ? 'Verified Agent' : 'Registered Agent';
      label = agency.isNotEmpty ? '$prefix · $agency' : prefix;
      icon = agent!.isVerified
          ? Icons.verified_user_rounded
          : Icons.badge_rounded;
    } else {
      label = 'Property Seller & Buyer';
      icon = Icons.real_estate_agent_rounded;
    }

    return Container(
      padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 4),
      decoration: BoxDecoration(
        color: modeTheme.primaryLight,
        borderRadius: BorderRadius.circular(20),
        border: Border.all(color: modeTheme.primary.withValues(alpha: 0.28)),
      ),
      child: Row(
        mainAxisSize: MainAxisSize.min,
        children: [
          Icon(icon, size: 13, color: modeTheme.primaryDark),
          const SizedBox(width: 5),
          Flexible(
            child: Text(
              label,
              maxLines: 1,
              overflow: TextOverflow.ellipsis,
              style: GoogleFonts.plusJakartaSans(
                fontSize: 11.5,
                fontWeight: FontWeight.w700,
                color: modeTheme.primaryDark,
              ),
            ),
          ),
        ],
      ),
    );
  }
}

class _AgentIdentityCard extends StatelessWidget {
  const _AgentIdentityCard({
    required this.agent,
    required this.isLoading,
    required this.fallbackListingsCount,
    required this.onRegisterOrUpdate,
  });

  final RealEstateAgentModel? agent;
  final bool isLoading;
  final int fallbackListingsCount;
  final VoidCallback onRegisterOrUpdate;

  @override
  Widget build(BuildContext context) {
    final modeTheme = TeritoryModeTheme.realEstate;

    if (isLoading) {
      return Container(
        height: 112,
        decoration: BoxDecoration(
          color: modeTheme.primaryLight,
          borderRadius: BorderRadius.circular(20),
          border: Border.all(color: modeTheme.primary.withValues(alpha: 0.2)),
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

    if (agent == null) {
      return Container(
        padding: const EdgeInsets.all(16),
        decoration: BoxDecoration(
          color: modeTheme.primaryLight,
          borderRadius: BorderRadius.circular(20),
          border: Border.all(color: modeTheme.primary.withValues(alpha: 0.25)),
        ),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Row(
              children: [
                Container(
                  padding: const EdgeInsets.all(9),
                  decoration: BoxDecoration(
                    color: Colors.white,
                    borderRadius: BorderRadius.circular(12),
                  ),
                  child: Icon(
                    Icons.verified_user_outlined,
                    size: 20,
                    color: modeTheme.primary,
                  ),
                ),
                const SizedBox(width: 12),
                Expanded(
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      Text(
                        'Become a Verified Real Estate Agent',
                        style: GoogleFonts.plusJakartaSans(
                          fontSize: 14.5,
                          fontWeight: FontWeight.w800,
                          color: TeritoryColors.textPrimary,
                        ),
                      ),
                      const SizedBox(height: 2),
                      Text(
                        'Showcase your agency, RERA license, and build instant buyer trust.',
                        style: GoogleFonts.plusJakartaSans(
                          fontSize: 12,
                          color: TeritoryColors.textSecondary,
                          height: 1.35,
                        ),
                      ),
                    ],
                  ),
                ),
              ],
            ),
            const SizedBox(height: 14),
            SizedBox(
              width: double.infinity,
              child: FilledButton.icon(
                onPressed: onRegisterOrUpdate,
                icon: const Icon(Icons.shield_outlined, size: 18),
                label: Text(
                  'Register as Agent',
                  style: GoogleFonts.plusJakartaSans(
                    fontSize: 13,
                    fontWeight: FontWeight.w700,
                  ),
                ),
                style: FilledButton.styleFrom(
                  backgroundColor: modeTheme.primary,
                  foregroundColor: Colors.white,
                  padding: const EdgeInsets.symmetric(vertical: 11),
                  shape: RoundedRectangleBorder(
                    borderRadius: BorderRadius.circular(12),
                  ),
                ),
              ),
            ),
          ],
        ),
      );
    }

    final currentAgent = agent!;
    final listingsTotal = currentAgent.listingsCount > 0
        ? currentAgent.listingsCount
        : fallbackListingsCount;
    final agencyTitle = currentAgent.agency.trim().isNotEmpty
        ? currentAgent.agency.trim()
        : currentAgent.displayName;
    final license = (currentAgent.licenseNo ?? '').trim();
    final locality = currentAgent.locality.trim();

    return Container(
      padding: const EdgeInsets.all(16),
      decoration: BoxDecoration(
        gradient: const LinearGradient(
          colors: [Color(0xFF064E3B), Color(0xFF047857)],
          begin: Alignment.topLeft,
          end: Alignment.bottomRight,
        ),
        borderRadius: BorderRadius.circular(20),
        boxShadow: [
          BoxShadow(
            color: const Color(0xFF064E3B).withValues(alpha: 0.22),
            blurRadius: 14,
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
                padding: const EdgeInsets.all(10),
                decoration: BoxDecoration(
                  color: Colors.white.withValues(alpha: 0.14),
                  borderRadius: BorderRadius.circular(14),
                ),
                child: Icon(
                  currentAgent.isVerified
                      ? Icons.verified_user_rounded
                      : Icons.business_center_rounded,
                  color: Colors.white,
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
                        Expanded(
                          child: Text(
                            agencyTitle,
                            maxLines: 1,
                            overflow: TextOverflow.ellipsis,
                            style: GoogleFonts.plusJakartaSans(
                              fontSize: 16,
                              fontWeight: FontWeight.w800,
                              color: Colors.white,
                            ),
                          ),
                        ),
                        if (currentAgent.isVerified) ...[
                          const SizedBox(width: 6),
                          Container(
                            padding: const EdgeInsets.symmetric(
                              horizontal: 8,
                              vertical: 3,
                            ),
                            decoration: BoxDecoration(
                              color: const Color(
                                0xFF34D399,
                              ).withValues(alpha: 0.22),
                              borderRadius: BorderRadius.circular(20),
                              border: Border.all(
                                color: const Color(
                                  0xFF6EE7B7,
                                ).withValues(alpha: 0.55),
                              ),
                            ),
                            child: Row(
                              mainAxisSize: MainAxisSize.min,
                              children: [
                                const Icon(
                                  Icons.shield_rounded,
                                  size: 12,
                                  color: Color(0xFFA7F3D0),
                                ),
                                const SizedBox(width: 4),
                                Text(
                                  'Verified',
                                  style: GoogleFonts.plusJakartaSans(
                                    fontSize: 10.5,
                                    fontWeight: FontWeight.w800,
                                    color: const Color(0xFFECFDF5),
                                  ),
                                ),
                              ],
                            ),
                          ),
                        ],
                      ],
                    ),
                    const SizedBox(height: 6),
                    Wrap(
                      spacing: 8,
                      runSpacing: 6,
                      children: [
                        if (license.isNotEmpty)
                          _AgentMetaChip(
                            icon: Icons.badge_outlined,
                            label: 'Lic: $license',
                          ),
                        if (locality.isNotEmpty)
                          _AgentMetaChip(
                            icon: Icons.place_outlined,
                            label: locality,
                          ),
                        _AgentMetaChip(
                          icon: Icons.home_work_outlined,
                          label: '$listingsTotal listings',
                        ),
                      ],
                    ),
                  ],
                ),
              ),
            ],
          ),
          const SizedBox(height: 14),
          SizedBox(
            width: double.infinity,
            child: OutlinedButton.icon(
              onPressed: onRegisterOrUpdate,
              icon: const Icon(Icons.edit_outlined, size: 16),
              label: Text(
                'Update Agent Profile',
                style: GoogleFonts.plusJakartaSans(
                  fontSize: 13,
                  fontWeight: FontWeight.w700,
                ),
              ),
              style: OutlinedButton.styleFrom(
                foregroundColor: Colors.white,
                backgroundColor: Colors.white.withValues(alpha: 0.12),
                side: BorderSide(color: Colors.white.withValues(alpha: 0.35)),
                padding: const EdgeInsets.symmetric(vertical: 10),
                shape: RoundedRectangleBorder(
                  borderRadius: BorderRadius.circular(12),
                ),
              ),
            ),
          ),
        ],
      ),
    );
  }
}

class _AgentMetaChip extends StatelessWidget {
  const _AgentMetaChip({required this.icon, required this.label});

  final IconData icon;
  final String label;

  @override
  Widget build(BuildContext context) {
    return Container(
      padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 3),
      decoration: BoxDecoration(
        color: Colors.white.withValues(alpha: 0.12),
        borderRadius: BorderRadius.circular(8),
      ),
      child: Row(
        mainAxisSize: MainAxisSize.min,
        children: [
          Icon(icon, size: 12, color: const Color(0xFFA7F3D0)),
          const SizedBox(width: 4),
          Text(
            label,
            style: GoogleFonts.plusJakartaSans(
              fontSize: 11.5,
              fontWeight: FontWeight.w600,
              color: const Color(0xFFECFDF5),
            ),
          ),
        ],
      ),
    );
  }
}

class _RealEstateKpiGrid extends StatelessWidget {
  const _RealEstateKpiGrid({
    required this.activeValue,
    required this.soldValue,
    required this.savedValue,
    required this.inquiriesValue,
  });

  final String activeValue;
  final String soldValue;
  final String savedValue;
  final String inquiriesValue;

  @override
  Widget build(BuildContext context) {
    final emerald = TeritoryModeTheme.realEstate.primary;

    return Column(
      children: [
        Row(
          children: [
            Expanded(
              child: ProfileKpiCard(
                value: activeValue,
                label: 'Active Listings',
                icon: Icons.home_work_rounded,
                color: emerald,
              ),
            ),
            const SizedBox(width: 10),
            Expanded(
              child: ProfileKpiCard(
                value: soldValue,
                label: 'Sold',
                icon: Icons.sell_rounded,
                color: TeritoryModeTheme.realEstate.primaryDark,
              ),
            ),
          ],
        ),
        const SizedBox(height: 10),
        Row(
          children: [
            Expanded(
              child: ProfileKpiCard(
                value: savedValue,
                label: 'Saved Watchlist',
                icon: Icons.bookmark_rounded,
                color: TeritoryColors.expiredRed,
              ),
            ),
            const SizedBox(width: 10),
            Expanded(
              child: ProfileKpiCard(
                value: inquiriesValue,
                label: 'Inquiries',
                icon: Icons.question_answer_rounded,
                color: TeritoryColors.sapphireBlue,
              ),
            ),
          ],
        ),
      ],
    );
  }
}

class _QuickActionsRow extends StatelessWidget {
  const _QuickActionsRow({
    required this.center,
    required this.onListProperty,
    required this.onMarketStats,
  });

  final LatLng center;
  final VoidCallback onListProperty;
  final VoidCallback onMarketStats;

  @override
  Widget build(BuildContext context) {
    final modeTheme = TeritoryModeTheme.realEstate;

    return Row(
      children: [
        Expanded(
          child: FilledButton.icon(
            onPressed: onListProperty,
            icon: const Icon(Icons.add_home_work_rounded, size: 18),
            label: Text(
              'List Property',
              style: GoogleFonts.plusJakartaSans(
                fontSize: 13.5,
                fontWeight: FontWeight.w700,
              ),
            ),
            style: FilledButton.styleFrom(
              backgroundColor: modeTheme.primary,
              foregroundColor: Colors.white,
              padding: const EdgeInsets.symmetric(vertical: 12),
              shape: RoundedRectangleBorder(
                borderRadius: BorderRadius.circular(14),
              ),
            ),
          ),
        ),
        const SizedBox(width: 10),
        Expanded(
          child: OutlinedButton.icon(
            onPressed: onMarketStats,
            icon: Icon(
              Icons.insights_rounded,
              size: 18,
              color: modeTheme.primaryDark,
            ),
            label: Text(
              'Market Stats',
              style: GoogleFonts.plusJakartaSans(
                fontSize: 13.5,
                fontWeight: FontWeight.w700,
                color: modeTheme.primaryDark,
              ),
            ),
            style: OutlinedButton.styleFrom(
              backgroundColor: modeTheme.primaryLight,
              side: BorderSide(
                color: modeTheme.primary.withValues(alpha: 0.35),
              ),
              padding: const EdgeInsets.symmetric(vertical: 12),
              shape: RoundedRectangleBorder(
                borderRadius: BorderRadius.circular(14),
              ),
            ),
          ),
        ),
      ],
    );
  }
}

class _SectionHeader extends StatelessWidget {
  const _SectionHeader({required this.title, this.actionLabel, this.onAction});

  final String title;
  final String? actionLabel;
  final VoidCallback? onAction;

  @override
  Widget build(BuildContext context) {
    final modeTheme = TeritoryModeTheme.realEstate;

    return Padding(
      padding: const EdgeInsets.symmetric(horizontal: 16),
      child: Row(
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
          if (actionLabel != null && onAction != null)
            TextButton(
              onPressed: onAction,
              style: TextButton.styleFrom(
                foregroundColor: modeTheme.primaryDark,
                padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 4),
                minimumSize: Size.zero,
                tapTargetSize: MaterialTapTargetSize.shrinkWrap,
              ),
              child: Text(
                actionLabel!,
                style: GoogleFonts.plusJakartaSans(
                  fontSize: 12.5,
                  fontWeight: FontWeight.w700,
                ),
              ),
            ),
        ],
      ),
    );
  }
}

class _MyListedPropertiesSection extends StatelessWidget {
  const _MyListedPropertiesSection({
    required this.asyncProperties,
    required this.onListProperty,
    required this.onRetry,
  });

  final AsyncValue<List<PropertyListing>> asyncProperties;
  final VoidCallback onListProperty;
  final VoidCallback onRetry;

  @override
  Widget build(BuildContext context) {
    final modeTheme = TeritoryModeTheme.realEstate;

    return asyncProperties.when(
      loading: () => Padding(
        padding: const EdgeInsets.symmetric(vertical: 24),
        child: Center(
          child: CircularProgressIndicator(color: modeTheme.primary),
        ),
      ),
      error: (err, _) => _SectionErrorCard(
        message: err is ApiException
            ? err.message
            : 'Could not load your listings',
        onRetry: onRetry,
      ),
      data: (items) {
        if (items.isEmpty) {
          return Padding(
            padding: const EdgeInsets.symmetric(horizontal: 16),
            child: Container(
              padding: const EdgeInsets.all(18),
              decoration: BoxDecoration(
                color: Colors.white,
                borderRadius: BorderRadius.circular(18),
                border: Border.all(color: TeritoryColors.border),
              ),
              child: Column(
                children: [
                  Icon(
                    Icons.add_home_work_outlined,
                    size: 36,
                    color: modeTheme.primary.withValues(alpha: 0.7),
                  ),
                  const SizedBox(height: 8),
                  Text(
                    'No properties listed yet',
                    style: GoogleFonts.plusJakartaSans(
                      fontSize: 14,
                      fontWeight: FontWeight.w800,
                      color: TeritoryColors.textPrimary,
                    ),
                  ),
                  const SizedBox(height: 4),
                  Text(
                    'Pin your land, house, or commercial property on the map to reach buyers nearby.',
                    textAlign: TextAlign.center,
                    style: GoogleFonts.plusJakartaSans(
                      fontSize: 12,
                      color: TeritoryColors.textSecondary,
                      height: 1.35,
                    ),
                  ),
                  const SizedBox(height: 12),
                  FilledButton.icon(
                    onPressed: onListProperty,
                    icon: const Icon(Icons.add_rounded, size: 18),
                    label: Text(
                      'List a Property',
                      style: GoogleFonts.plusJakartaSans(
                        fontSize: 12.5,
                        fontWeight: FontWeight.w700,
                      ),
                    ),
                    style: FilledButton.styleFrom(
                      backgroundColor: modeTheme.primary,
                      foregroundColor: Colors.white,
                      shape: RoundedRectangleBorder(
                        borderRadius: BorderRadius.circular(12),
                      ),
                    ),
                  ),
                ],
              ),
            ),
          );
        }

        final recent = items.take(4).toList();
        return Padding(
          padding: const EdgeInsets.symmetric(horizontal: 16),
          child: Column(
            children: [
              for (int i = 0; i < recent.length; i++) ...[
                _ListedPropertyTile(property: recent[i]),
                if (i < recent.length - 1) const SizedBox(height: 10),
              ],
            ],
          ),
        );
      },
    );
  }
}

class _ListedPropertyTile extends StatelessWidget {
  const _ListedPropertyTile({required this.property});

  final PropertyListing property;

  @override
  Widget build(BuildContext context) {
    final modeTheme = TeritoryModeTheme.realEstate;
    final isSold = property.isSold;

    return Material(
      color: Colors.white,
      borderRadius: BorderRadius.circular(18),
      child: InkWell(
        onTap: () => PropertyDetailSheet.show(context, property: property),
        borderRadius: BorderRadius.circular(18),
        child: Container(
          padding: const EdgeInsets.all(12),
          decoration: BoxDecoration(
            borderRadius: BorderRadius.circular(18),
            border: Border.all(color: TeritoryColors.border),
          ),
          child: Row(
            children: [
              _PropertyThumb(
                photoUrl: property.photos.isNotEmpty
                    ? property.photos.first
                    : '',
                type: property.type,
                width: 74,
                height: 74,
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
                            property.formattedPrice,
                            maxLines: 1,
                            overflow: TextOverflow.ellipsis,
                            style: GoogleFonts.plusJakartaSans(
                              fontSize: 15,
                              fontWeight: FontWeight.w900,
                              color: modeTheme.primaryDark,
                            ),
                          ),
                        ),
                        const SizedBox(width: 6),
                        Container(
                          padding: const EdgeInsets.symmetric(
                            horizontal: 8,
                            vertical: 3,
                          ),
                          decoration: BoxDecoration(
                            color: isSold
                                ? TeritoryColors.surfaceContainer
                                : modeTheme.primaryLight,
                            borderRadius: BorderRadius.circular(8),
                          ),
                          child: Text(
                            isSold ? 'SOLD' : 'ACTIVE',
                            style: GoogleFonts.plusJakartaSans(
                              fontSize: 10,
                              fontWeight: FontWeight.w800,
                              color: isSold
                                  ? TeritoryColors.textSecondary
                                  : modeTheme.primaryDark,
                            ),
                          ),
                        ),
                      ],
                    ),
                    const SizedBox(height: 3),
                    Text(
                      property.title,
                      maxLines: 1,
                      overflow: TextOverflow.ellipsis,
                      style: GoogleFonts.plusJakartaSans(
                        fontSize: 13.5,
                        fontWeight: FontWeight.w800,
                        color: TeritoryColors.textPrimary,
                      ),
                    ),
                    const SizedBox(height: 3),
                    Row(
                      children: [
                        Expanded(
                          child: Text(
                            '${property.formattedArea} · ${property.locationLabel}',
                            maxLines: 1,
                            overflow: TextOverflow.ellipsis,
                            style: GoogleFonts.plusJakartaSans(
                              fontSize: 11.5,
                              color: TeritoryColors.textSecondary,
                            ),
                          ),
                        ),
                        const SizedBox(width: 8),
                        const Icon(
                          Icons.visibility_outlined,
                          size: 13,
                          color: TeritoryColors.textMuted,
                        ),
                        const SizedBox(width: 3),
                        Text(
                          '${property.viewsCount}',
                          style: GoogleFonts.plusJakartaSans(
                            fontSize: 11.5,
                            fontWeight: FontWeight.w700,
                            color: TeritoryColors.textSecondary,
                          ),
                        ),
                      ],
                    ),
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

class _SavedWatchlistSection extends StatelessWidget {
  const _SavedWatchlistSection({
    required this.asyncSaved,
    required this.onRetry,
  });

  final AsyncValue<List<PropertyListing>> asyncSaved;
  final VoidCallback onRetry;

  @override
  Widget build(BuildContext context) {
    final modeTheme = TeritoryModeTheme.realEstate;

    return asyncSaved.when(
      loading: () => Padding(
        padding: const EdgeInsets.symmetric(vertical: 20),
        child: Center(
          child: CircularProgressIndicator(color: modeTheme.primary),
        ),
      ),
      error: (err, _) => _SectionErrorCard(
        message: err is ApiException
            ? err.message
            : 'Could not load saved watchlist',
        onRetry: onRetry,
      ),
      data: (items) {
        if (items.isEmpty) {
          return Padding(
            padding: const EdgeInsets.symmetric(horizontal: 16),
            child: Container(
              padding: const EdgeInsets.symmetric(horizontal: 16, vertical: 14),
              decoration: BoxDecoration(
                color: Colors.white,
                borderRadius: BorderRadius.circular(16),
                border: Border.all(color: TeritoryColors.border),
              ),
              child: Row(
                children: [
                  Icon(
                    Icons.bookmark_border_rounded,
                    size: 22,
                    color: modeTheme.primary,
                  ),
                  const SizedBox(width: 10),
                  Expanded(
                    child: Text(
                      'No saved properties yet. Tap the heart icon on any listing to shortlist it here.',
                      style: GoogleFonts.plusJakartaSans(
                        fontSize: 12.5,
                        color: TeritoryColors.textSecondary,
                        height: 1.35,
                      ),
                    ),
                  ),
                ],
              ),
            ),
          );
        }

        return SizedBox(
          height: 192,
          child: ListView.separated(
            scrollDirection: Axis.horizontal,
            padding: const EdgeInsets.symmetric(horizontal: 16),
            itemCount: items.length,
            separatorBuilder: (_, _) => const SizedBox(width: 12),
            itemBuilder: (_, idx) => _SavedPropertyCard(property: items[idx]),
          ),
        );
      },
    );
  }
}

class _SavedPropertyCard extends StatelessWidget {
  const _SavedPropertyCard({required this.property});

  final PropertyListing property;

  @override
  Widget build(BuildContext context) {
    final modeTheme = TeritoryModeTheme.realEstate;

    return SizedBox(
      width: 206,
      child: Material(
        color: Colors.white,
        borderRadius: BorderRadius.circular(18),
        child: InkWell(
          onTap: () => PropertyDetailSheet.show(context, property: property),
          borderRadius: BorderRadius.circular(18),
          child: Container(
            decoration: BoxDecoration(
              borderRadius: BorderRadius.circular(18),
              border: Border.all(color: TeritoryColors.border),
            ),
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                ClipRRect(
                  borderRadius: const BorderRadius.vertical(
                    top: Radius.circular(17),
                  ),
                  child: SizedBox(
                    height: 98,
                    width: double.infinity,
                    child: Stack(
                      fit: StackFit.expand,
                      children: [
                        if (property.photos.isNotEmpty)
                          CachedNetworkImage(
                            imageUrl: property.photos.first,
                            fit: BoxFit.cover,
                            errorWidget: (_, _, _) => _TypePlaceholder(
                              icon: property.type.icon,
                              size: 30,
                            ),
                          )
                        else
                          _TypePlaceholder(icon: property.type.icon, size: 30),
                        Positioned(
                          top: 8,
                          left: 8,
                          child: Container(
                            padding: const EdgeInsets.symmetric(
                              horizontal: 7,
                              vertical: 3,
                            ),
                            decoration: BoxDecoration(
                              color: Colors.black.withValues(alpha: 0.62),
                              borderRadius: BorderRadius.circular(8),
                            ),
                            child: Text(
                              property.type.label,
                              style: GoogleFonts.plusJakartaSans(
                                fontSize: 10,
                                fontWeight: FontWeight.w700,
                                color: Colors.white,
                              ),
                            ),
                          ),
                        ),
                      ],
                    ),
                  ),
                ),
                Padding(
                  padding: const EdgeInsets.fromLTRB(10, 9, 10, 10),
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      Text(
                        property.formattedPrice,
                        maxLines: 1,
                        overflow: TextOverflow.ellipsis,
                        style: GoogleFonts.plusJakartaSans(
                          fontSize: 14,
                          fontWeight: FontWeight.w900,
                          color: modeTheme.primaryDark,
                        ),
                      ),
                      const SizedBox(height: 2),
                      Text(
                        property.title,
                        maxLines: 1,
                        overflow: TextOverflow.ellipsis,
                        style: GoogleFonts.plusJakartaSans(
                          fontSize: 12.5,
                          fontWeight: FontWeight.w800,
                          color: TeritoryColors.textPrimary,
                        ),
                      ),
                      const SizedBox(height: 2),
                      Text(
                        '${property.formattedArea} · ${property.locationLabel}',
                        maxLines: 1,
                        overflow: TextOverflow.ellipsis,
                        style: GoogleFonts.plusJakartaSans(
                          fontSize: 11,
                          color: TeritoryColors.textSecondary,
                        ),
                      ),
                    ],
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

class _RecentInquiriesSection extends StatelessWidget {
  const _RecentInquiriesSection({
    required this.asyncInquiries,
    required this.onRetry,
  });

  final AsyncValue<List<PropertyInquiryModel>> asyncInquiries;
  final VoidCallback onRetry;

  @override
  Widget build(BuildContext context) {
    final modeTheme = TeritoryModeTheme.realEstate;

    return asyncInquiries.when(
      loading: () => Padding(
        padding: const EdgeInsets.symmetric(vertical: 20),
        child: Center(
          child: CircularProgressIndicator(color: modeTheme.primary),
        ),
      ),
      error: (err, _) => _SectionErrorCard(
        message: err is ApiException
            ? err.message
            : 'Could not load recent inquiries',
        onRetry: onRetry,
      ),
      data: (items) {
        if (items.isEmpty) {
          return Padding(
            padding: const EdgeInsets.symmetric(horizontal: 16),
            child: Container(
              padding: const EdgeInsets.symmetric(horizontal: 16, vertical: 14),
              decoration: BoxDecoration(
                color: Colors.white,
                borderRadius: BorderRadius.circular(16),
                border: Border.all(color: TeritoryColors.border),
              ),
              child: Row(
                children: [
                  Icon(
                    Icons.question_answer_outlined,
                    size: 22,
                    color: modeTheme.primary,
                  ),
                  const SizedBox(width: 10),
                  Expanded(
                    child: Text(
                      'No recent inquiries yet. Calls, chats, and site visit requests will appear here.',
                      style: GoogleFonts.plusJakartaSans(
                        fontSize: 12.5,
                        color: TeritoryColors.textSecondary,
                        height: 1.35,
                      ),
                    ),
                  ),
                ],
              ),
            ),
          );
        }

        final recent = items.take(5).toList();
        return Padding(
          padding: const EdgeInsets.symmetric(horizontal: 16),
          child: Column(
            children: [
              for (int i = 0; i < recent.length; i++) ...[
                _InquiryTile(inquiry: recent[i]),
                if (i < recent.length - 1) const SizedBox(height: 10),
              ],
            ],
          ),
        );
      },
    );
  }
}

class _InquiryTile extends StatelessWidget {
  const _InquiryTile({required this.inquiry});

  final PropertyInquiryModel inquiry;

  IconData _iconForType(String type) {
    switch (type.toUpperCase()) {
      case 'CHAT':
        return Icons.chat_bubble_outline_rounded;
      case 'VISIT':
        return Icons.event_available_rounded;
      case 'CALL':
      default:
        return Icons.call_outlined;
    }
  }

  @override
  Widget build(BuildContext context) {
    final modeTheme = TeritoryModeTheme.realEstate;
    final typeLabel = inquiry.type.toUpperCase();
    final formattedTime = DateFormat(
      'dd MMM, hh:mm a',
    ).format(inquiry.createdAt.toLocal());
    final messageText = (inquiry.message ?? '').trim();
    final snippet = messageText.isNotEmpty
        ? messageText
        : '${inquiry.fromUserName} requested a ${typeLabel.toLowerCase()}';

    return Material(
      color: Colors.white,
      borderRadius: BorderRadius.circular(16),
      child: InkWell(
        onTap: inquiry.property != null
            ? () =>
                  PropertyDetailSheet.show(context, property: inquiry.property!)
            : null,
        borderRadius: BorderRadius.circular(16),
        child: Container(
          padding: const EdgeInsets.all(13),
          decoration: BoxDecoration(
            borderRadius: BorderRadius.circular(16),
            border: Border.all(color: TeritoryColors.border),
          ),
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Row(
                children: [
                  Container(
                    padding: const EdgeInsets.symmetric(
                      horizontal: 8,
                      vertical: 3,
                    ),
                    decoration: BoxDecoration(
                      color: modeTheme.primaryLight,
                      borderRadius: BorderRadius.circular(8),
                    ),
                    child: Row(
                      mainAxisSize: MainAxisSize.min,
                      children: [
                        Icon(
                          _iconForType(typeLabel),
                          size: 12,
                          color: modeTheme.primaryDark,
                        ),
                        const SizedBox(width: 4),
                        Text(
                          typeLabel,
                          style: GoogleFonts.plusJakartaSans(
                            fontSize: 10.5,
                            fontWeight: FontWeight.w800,
                            color: modeTheme.primaryDark,
                          ),
                        ),
                      ],
                    ),
                  ),
                  const Spacer(),
                  Text(
                    formattedTime,
                    style: GoogleFonts.plusJakartaSans(
                      fontSize: 11,
                      fontWeight: FontWeight.w600,
                      color: TeritoryColors.textMuted,
                    ),
                  ),
                ],
              ),
              const SizedBox(height: 8),
              Text(
                inquiry.propertyTitle,
                maxLines: 1,
                overflow: TextOverflow.ellipsis,
                style: GoogleFonts.plusJakartaSans(
                  fontSize: 13.5,
                  fontWeight: FontWeight.w800,
                  color: TeritoryColors.textPrimary,
                ),
              ),
              const SizedBox(height: 3),
              Text(
                snippet,
                maxLines: 2,
                overflow: TextOverflow.ellipsis,
                style: GoogleFonts.plusJakartaSans(
                  fontSize: 12,
                  color: TeritoryColors.textSecondary,
                  height: 1.35,
                ),
              ),
            ],
          ),
        ),
      ),
    );
  }
}

class _PropertyThumb extends StatelessWidget {
  const _PropertyThumb({
    required this.photoUrl,
    required this.type,
    required this.width,
    required this.height,
  });

  final String photoUrl;
  final PropertyTypeOption type;
  final double width;
  final double height;

  @override
  Widget build(BuildContext context) {
    return ClipRRect(
      borderRadius: BorderRadius.circular(12),
      child: SizedBox(
        width: width,
        height: height,
        child: Stack(
          fit: StackFit.expand,
          children: [
            if (photoUrl.isNotEmpty)
              CachedNetworkImage(
                imageUrl: photoUrl,
                fit: BoxFit.cover,
                errorWidget: (_, _, _) =>
                    _TypePlaceholder(icon: type.icon, size: 26),
              )
            else
              _TypePlaceholder(icon: type.icon, size: 26),
            Positioned(
              left: 4,
              bottom: 4,
              child: Container(
                padding: const EdgeInsets.symmetric(horizontal: 5, vertical: 2),
                decoration: BoxDecoration(
                  color: Colors.black.withValues(alpha: 0.62),
                  borderRadius: BorderRadius.circular(6),
                ),
                child: Text(
                  type.label,
                  style: GoogleFonts.plusJakartaSans(
                    fontSize: 9.5,
                    fontWeight: FontWeight.w700,
                    color: Colors.white,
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

class _TypePlaceholder extends StatelessWidget {
  const _TypePlaceholder({required this.icon, required this.size});

  final IconData icon;
  final double size;

  @override
  Widget build(BuildContext context) {
    final modeTheme = TeritoryModeTheme.realEstate;
    return Container(
      color: modeTheme.primaryLight,
      child: Center(
        child: Icon(icon, size: size, color: modeTheme.primary),
      ),
    );
  }
}

class _SectionErrorCard extends StatelessWidget {
  const _SectionErrorCard({required this.message, required this.onRetry});

  final String message;
  final VoidCallback onRetry;

  @override
  Widget build(BuildContext context) {
    final modeTheme = TeritoryModeTheme.realEstate;

    return Padding(
      padding: const EdgeInsets.symmetric(horizontal: 16),
      child: Container(
        padding: const EdgeInsets.symmetric(horizontal: 14, vertical: 12),
        decoration: BoxDecoration(
          color: Colors.white,
          borderRadius: BorderRadius.circular(16),
          border: Border.all(color: TeritoryColors.border),
        ),
        child: Row(
          children: [
            const Icon(
              Icons.cloud_off_rounded,
              size: 20,
              color: TeritoryColors.textMuted,
            ),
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
              style: TextButton.styleFrom(
                foregroundColor: modeTheme.primaryDark,
              ),
              child: const Text('Retry'),
            ),
          ],
        ),
      ),
    );
  }
}
