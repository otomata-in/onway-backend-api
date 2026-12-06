import 'package:cached_network_image/cached_network_image.dart';
import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:google_fonts/google_fonts.dart';
import 'package:url_launcher/url_launcher.dart';

import '../../../core/services/api_service.dart';
import '../../../core/theme/mode_theme.dart';
import '../../../core/theme/teritory_theme.dart';
import '../../../core/widgets/mode_top_bar.dart';
import '../application/real_estate_provider.dart';
import '../data/real_estate_models.dart';

class MarketStatsScreen extends ConsumerStatefulWidget {
  const MarketStatsScreen({super.key});

  @override
  ConsumerState<MarketStatsScreen> createState() => _MarketStatsScreenState();
}

class _MarketStatsScreenState extends ConsumerState<MarketStatsScreen> {
  Future<void> _reloadAll() async {
    ref.invalidate(marketStatsProvider);
    await Future.wait([
      ref.read(marketStatsProvider.future).catchError((_) => const MarketStatsSnapshot()),
      ref.read(realEstateAgentsProvider.notifier).refresh(),
    ]);
  }

  Future<void> _openRegisterAgentSheet() async {
    final created = await RegisterAgentSheet.show(context);
    if (!mounted || created == null) return;
    ScaffoldMessenger.of(context).showSnackBar(
      SnackBar(
        content: Text('Registered ${created.agency} as a Teritory Agent'),
        backgroundColor: TeritoryModeTheme.realEstate.primary,
      ),
    );
  }

  @override
  Widget build(BuildContext context) {
    final modeTheme = TeritoryModeTheme.realEstate;
    final statsAsync = ref.watch(marketStatsProvider);
    final agentsAsync = ref.watch(realEstateAgentsProvider);

    return Scaffold(
      backgroundColor: TeritoryColors.background,
      appBar: AppBar(
        backgroundColor: Colors.white,
        surfaceTintColor: Colors.white,
        title: Row(
          children: [
            Icon(Icons.insights_rounded, color: modeTheme.primary),
            const SizedBox(width: 8),
            Text(
              'Market & Agents',
              style: GoogleFonts.plusJakartaSans(
                fontSize: 19,
                fontWeight: FontWeight.w800,
                color: TeritoryColors.textPrimary,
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
      body: RefreshIndicator(
        color: modeTheme.primary,
        onRefresh: _reloadAll,
        child: ListView(
          padding: const EdgeInsets.fromLTRB(16, 14, 16, 110),
          children: [
            // ── Market Stats Section ──
            statsAsync.when(
              loading: () => Padding(
                padding: const EdgeInsets.symmetric(vertical: 48),
                child: Center(
                  child: CircularProgressIndicator(color: modeTheme.primary),
                ),
              ),
              error: (err, _) => _ErrorCard(
                message: err is ApiException
                    ? err.message
                    : 'Could not load market statistics',
                onRetry: () => ref.invalidate(marketStatsProvider),
              ),
              data: (stats) => Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  _SummaryKpiGrid(stats: stats),
                  const SizedBox(height: 20),

                  // Area avg price / cent cards
                  _SectionHeader(
                    title: 'Area Avg Price / Cent',
                    subtitle: 'Locality valuation trends',
                    icon: Icons.location_city_rounded,
                  ),
                  const SizedBox(height: 10),
                  if (stats.areaBreakdown.isEmpty)
                    const _EmptySectionCard(
                      text: 'No locality pricing data available yet.',
                    )
                  else
                    SizedBox(
                      height: 132,
                      child: ListView.separated(
                        scrollDirection: Axis.horizontal,
                        itemCount: stats.areaBreakdown.length,
                        separatorBuilder: (_, _) => const SizedBox(width: 10),
                        itemBuilder: (_, idx) => _AreaPriceCard(
                          stat: stats.areaBreakdown[idx],
                        ),
                      ),
                    ),
                  const SizedBox(height: 22),

                  // Property type breakdown
                  _SectionHeader(
                    title: 'Property Type Breakdown',
                    subtitle: 'Active inventory distribution',
                    icon: Icons.pie_chart_rounded,
                  ),
                  const SizedBox(height: 10),
                  if (stats.typeBreakdown.isEmpty)
                    const _EmptySectionCard(
                      text: 'No property type breakdown available yet.',
                    )
                  else
                    _TypeBreakdownCard(items: stats.typeBreakdown),
                  const SizedBox(height: 22),

                  // Top sellers leaderboard
                  _SectionHeader(
                    title: 'Top Sellers Leaderboard',
                    subtitle: 'Most active sellers & agents',
                    icon: Icons.emoji_events_rounded,
                  ),
                  const SizedBox(height: 10),
                  if (stats.topSellers.isEmpty)
                    const _EmptySectionCard(
                      text: 'No seller activity recorded yet.',
                    )
                  else
                    _TopSellersCard(sellers: stats.topSellers),
                ],
              ),
            ),

            const SizedBox(height: 24),

            // ── Verified Agents List + Register CTA ──
            Row(
              children: [
                Expanded(
                  child: _SectionHeader(
                    title: 'Verified Real Estate Agents',
                    subtitle: 'Licensed local property experts',
                    icon: Icons.verified_user_rounded,
                  ),
                ),
                FilledButton.tonalIcon(
                  onPressed: _openRegisterAgentSheet,
                  icon: const Icon(Icons.person_add_alt_1_rounded, size: 16),
                  label: const Text('Register'),
                  style: FilledButton.styleFrom(
                    backgroundColor: modeTheme.primaryLight,
                    foregroundColor: modeTheme.primaryDark,
                    visualDensity: VisualDensity.compact,
                    textStyle: GoogleFonts.plusJakartaSans(
                      fontSize: 12,
                      fontWeight: FontWeight.w800,
                    ),
                  ),
                ),
              ],
            ),
            const SizedBox(height: 10),
            agentsAsync.when(
              loading: () => Padding(
                padding: const EdgeInsets.symmetric(vertical: 28),
                child: Center(
                  child: CircularProgressIndicator(color: modeTheme.primary),
                ),
              ),
              error: (err, _) => _ErrorCard(
                message: err is ApiException
                    ? err.message
                    : 'Could not load verified agents',
                onRetry: () =>
                    ref.read(realEstateAgentsProvider.notifier).refresh(),
              ),
              data: (agents) {
                if (agents.isEmpty) {
                  return Container(
                    padding: const EdgeInsets.all(18),
                    decoration: BoxDecoration(
                      color: Colors.white,
                      borderRadius: BorderRadius.circular(18),
                      border: Border.all(color: TeritoryColors.border),
                    ),
                    child: Column(
                      children: [
                        Text(
                          'No agents registered in this area yet',
                          style: GoogleFonts.plusJakartaSans(
                            fontSize: 14,
                            fontWeight: FontWeight.w700,
                          ),
                        ),
                        const SizedBox(height: 8),
                        FilledButton.icon(
                          onPressed: _openRegisterAgentSheet,
                          icon: const Icon(Icons.badge_rounded, size: 18),
                          label: const Text('Register as Agent'),
                          style: FilledButton.styleFrom(
                            backgroundColor: modeTheme.primary,
                          ),
                        ),
                      ],
                    ),
                  );
                }

                return Column(
                  children: [
                    for (int i = 0; i < agents.length; i++) ...[
                      _AgentCard(agent: agents[i]),
                      if (i < agents.length - 1) const SizedBox(height: 10),
                    ],
                  ],
                );
              },
            ),
          ],
        ),
      ),
    );
  }
}

class _SectionHeader extends StatelessWidget {
  final String title;
  final String subtitle;
  final IconData icon;

  const _SectionHeader({
    required this.title,
    required this.subtitle,
    required this.icon,
  });

  @override
  Widget build(BuildContext context) {
    final modeTheme = TeritoryModeTheme.realEstate;
    return Row(
      children: [
        Container(
          width: 34,
          height: 34,
          decoration: BoxDecoration(
            color: modeTheme.primaryLight,
            borderRadius: BorderRadius.circular(10),
          ),
          child: Icon(icon, size: 18, color: modeTheme.primaryDark),
        ),
        const SizedBox(width: 10),
        Expanded(
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Text(
                title,
                style: GoogleFonts.plusJakartaSans(
                  fontSize: 15.5,
                  fontWeight: FontWeight.w800,
                  color: TeritoryColors.textPrimary,
                ),
              ),
              Text(
                subtitle,
                style: GoogleFonts.plusJakartaSans(
                  fontSize: 11.5,
                  color: TeritoryColors.textSecondary,
                ),
              ),
            ],
          ),
        ),
      ],
    );
  }
}

class _SummaryKpiGrid extends StatelessWidget {
  final MarketStatsSnapshot stats;

  const _SummaryKpiGrid({required this.stats});

  @override
  Widget build(BuildContext context) {
    final modeTheme = TeritoryModeTheme.realEstate;
    return GridView.count(
      crossAxisCount: 2,
      shrinkWrap: true,
      physics: const NeverScrollableScrollPhysics(),
      mainAxisSpacing: 10,
      crossAxisSpacing: 10,
      childAspectRatio: 1.9,
      children: [
        _KpiTile(
          label: 'Active Listings',
          value: '${stats.totalActiveListings}',
          icon: Icons.home_work_rounded,
          accent: modeTheme.primary,
        ),
        _KpiTile(
          label: 'Avg Price / Cent',
          value: stats.avgPricePerCent > 0
              ? formatInrPrice(stats.avgPricePerCent)
              : '—',
          icon: Icons.currency_rupee_rounded,
          accent: modeTheme.primaryDark,
        ),
        _KpiTile(
          label: 'Sold Properties',
          value: '${stats.totalSoldListings}',
          icon: Icons.sell_rounded,
          accent: const Color(0xFF0284C7),
        ),
        _KpiTile(
          label: 'Verified Agents',
          value: '${stats.verifiedAgentsCount}',
          icon: Icons.verified_rounded,
          accent: const Color(0xFFD97706),
        ),
      ],
    );
  }
}

class _KpiTile extends StatelessWidget {
  final String label;
  final String value;
  final IconData icon;
  final Color accent;

  const _KpiTile({
    required this.label,
    required this.value,
    required this.icon,
    required this.accent,
  });

  @override
  Widget build(BuildContext context) {
    return Container(
      padding: const EdgeInsets.all(12),
      decoration: BoxDecoration(
        color: Colors.white,
        borderRadius: BorderRadius.circular(16),
        border: Border.all(color: TeritoryColors.border),
      ),
      child: Row(
        children: [
          Container(
            width: 36,
            height: 36,
            decoration: BoxDecoration(
              color: accent.withValues(alpha: 0.12),
              borderRadius: BorderRadius.circular(10),
            ),
            child: Icon(icon, color: accent, size: 20),
          ),
          const SizedBox(width: 10),
          Expanded(
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              mainAxisAlignment: MainAxisAlignment.center,
              children: [
                Text(
                  value,
                  maxLines: 1,
                  overflow: TextOverflow.ellipsis,
                  style: GoogleFonts.plusJakartaSans(
                    fontSize: 16,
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

class _AreaPriceCard extends StatelessWidget {
  final AreaPriceStat stat;

  const _AreaPriceCard({required this.stat});

  @override
  Widget build(BuildContext context) {
    final modeTheme = TeritoryModeTheme.realEstate;
    return Container(
      width: 185,
      padding: const EdgeInsets.all(14),
      decoration: BoxDecoration(
        color: Colors.white,
        borderRadius: BorderRadius.circular(18),
        border: Border.all(color: modeTheme.primary.withValues(alpha: 0.25)),
      ),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Row(
            children: [
              Icon(Icons.place_rounded, size: 15, color: modeTheme.primary),
              const SizedBox(width: 4),
              Expanded(
                child: Text(
                  stat.areaName,
                  maxLines: 1,
                  overflow: TextOverflow.ellipsis,
                  style: GoogleFonts.plusJakartaSans(
                    fontSize: 13.5,
                    fontWeight: FontWeight.w800,
                    color: TeritoryColors.textPrimary,
                  ),
                ),
              ),
            ],
          ),
          const Spacer(),
          Text(
            '${formatInrPrice(stat.avgPricePerCent)} / cent',
            style: GoogleFonts.plusJakartaSans(
              fontSize: 16,
              fontWeight: FontWeight.w900,
              color: modeTheme.primaryDark,
            ),
          ),
          const SizedBox(height: 4),
          Text(
            '${stat.listingsCount} listings',
            style: GoogleFonts.plusJakartaSans(
              fontSize: 11.5,
              fontWeight: FontWeight.w600,
              color: TeritoryColors.textSecondary,
            ),
          ),
          if (stat.minPrice > 0 && stat.maxPrice > 0)
            Text(
              '${formatInrPrice(stat.minPrice)} – ${formatInrPrice(stat.maxPrice)}',
              maxLines: 1,
              overflow: TextOverflow.ellipsis,
              style: GoogleFonts.plusJakartaSans(
                fontSize: 10.5,
                color: TeritoryColors.textMuted,
              ),
            ),
        ],
      ),
    );
  }
}

class _TypeBreakdownCard extends StatelessWidget {
  final List<PropertyTypeStat> items;

  const _TypeBreakdownCard({required this.items});

  @override
  Widget build(BuildContext context) {
    final modeTheme = TeritoryModeTheme.realEstate;
    return Container(
      padding: const EdgeInsets.all(14),
      decoration: BoxDecoration(
        color: Colors.white,
        borderRadius: BorderRadius.circular(18),
        border: Border.all(color: TeritoryColors.border),
      ),
      child: Column(
        children: [
          for (int i = 0; i < items.length; i++) ...[
            _TypeBreakdownRow(stat: items[i], accent: modeTheme.primary),
            if (i < items.length - 1) const SizedBox(height: 12),
          ],
        ],
      ),
    );
  }
}

class _TypeBreakdownRow extends StatelessWidget {
  final PropertyTypeStat stat;
  final Color accent;

  const _TypeBreakdownRow({required this.stat, required this.accent});

  @override
  Widget build(BuildContext context) {
    final pct = (stat.sharePercent / 100).clamp(0.0, 1.0);
    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        Row(
          children: [
            Icon(stat.type.icon, size: 16, color: accent),
            const SizedBox(width: 6),
            Text(
              stat.type.label,
              style: GoogleFonts.plusJakartaSans(
                fontSize: 13,
                fontWeight: FontWeight.w700,
              ),
            ),
            const Spacer(),
            if (stat.avgPrice > 0)
              Text(
                'Avg ${formatInrPrice(stat.avgPrice)} • ',
                style: GoogleFonts.plusJakartaSans(
                  fontSize: 11.5,
                  color: TeritoryColors.textSecondary,
                ),
              ),
            Text(
              '${stat.count} (${stat.sharePercent.toStringAsFixed(0)}%)',
              style: GoogleFonts.plusJakartaSans(
                fontSize: 12,
                fontWeight: FontWeight.w800,
                color: TeritoryColors.textPrimary,
              ),
            ),
          ],
        ),
        const SizedBox(height: 6),
        ClipRRect(
          borderRadius: BorderRadius.circular(6),
          child: LinearProgressIndicator(
            value: pct,
            minHeight: 7,
            backgroundColor: TeritoryColors.surfaceContainer,
            valueColor: AlwaysStoppedAnimation<Color>(accent),
          ),
        ),
      ],
    );
  }
}

class _TopSellersCard extends StatelessWidget {
  final List<TopSellerEntry> sellers;

  const _TopSellersCard({required this.sellers});

  @override
  Widget build(BuildContext context) {
    final modeTheme = TeritoryModeTheme.realEstate;
    return Container(
      decoration: BoxDecoration(
        color: Colors.white,
        borderRadius: BorderRadius.circular(18),
        border: Border.all(color: TeritoryColors.border),
      ),
      child: Column(
        children: [
          for (int i = 0; i < sellers.length; i++) ...[
            Padding(
              padding: const EdgeInsets.symmetric(horizontal: 14, vertical: 12),
              child: Row(
                children: [
                  Container(
                    width: 28,
                    height: 28,
                    decoration: BoxDecoration(
                      shape: BoxShape.circle,
                      color: i == 0
                          ? const Color(0xFFFEF3C7)
                          : (i == 1
                                ? const Color(0xFFF1F5F9)
                                : (i == 2
                                      ? const Color(0xFFFFEDD5)
                                      : TeritoryColors.surfaceContainer)),
                    ),
                    child: Center(
                      child: Text(
                        '#${i + 1}',
                        style: GoogleFonts.plusJakartaSans(
                          fontSize: 11.5,
                          fontWeight: FontWeight.w900,
                          color: i == 0
                              ? const Color(0xFFB45309)
                              : TeritoryColors.textPrimary,
                        ),
                      ),
                    ),
                  ),
                  const SizedBox(width: 10),
                  CircleAvatar(
                    radius: 18,
                    backgroundColor: modeTheme.primaryLight,
                    backgroundImage: sellers[i].avatarUrl.isNotEmpty
                        ? CachedNetworkImageProvider(sellers[i].avatarUrl)
                        : null,
                    child: sellers[i].avatarUrl.isEmpty
                        ? Icon(
                            Icons.person_rounded,
                            size: 18,
                            color: modeTheme.primary,
                          )
                        : null,
                  ),
                  const SizedBox(width: 10),
                  Expanded(
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        Row(
                          children: [
                            Flexible(
                              child: Text(
                                sellers[i].displayName,
                                maxLines: 1,
                                overflow: TextOverflow.ellipsis,
                                style: GoogleFonts.plusJakartaSans(
                                  fontSize: 13.5,
                                  fontWeight: FontWeight.w800,
                                ),
                              ),
                            ),
                            if (sellers[i].isVerifiedAgent) ...[
                              const SizedBox(width: 4),
                              Icon(
                                Icons.verified_rounded,
                                size: 15,
                                color: modeTheme.primary,
                              ),
                            ],
                          ],
                        ),
                        Text(
                          sellers[i].agency.isNotEmpty
                              ? sellers[i].agency
                              : '${sellers[i].listingsCount} listed • ${sellers[i].soldCount} sold',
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
                  Column(
                    crossAxisAlignment: CrossAxisAlignment.end,
                    children: [
                      Text(
                        '${sellers[i].listingsCount} props',
                        style: GoogleFonts.plusJakartaSans(
                          fontSize: 12,
                          fontWeight: FontWeight.w800,
                          color: modeTheme.primaryDark,
                        ),
                      ),
                      Text(
                        '${sellers[i].totalViews} views',
                        style: GoogleFonts.plusJakartaSans(
                          fontSize: 11,
                          color: TeritoryColors.textMuted,
                        ),
                      ),
                    ],
                  ),
                ],
              ),
            ),
            if (i < sellers.length - 1) const Divider(height: 1),
          ],
        ],
      ),
    );
  }
}

class _AgentCard extends StatelessWidget {
  final RealEstateAgentModel agent;

  const _AgentCard({required this.agent});

  @override
  Widget build(BuildContext context) {
    final modeTheme = TeritoryModeTheme.realEstate;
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
              CircleAvatar(
                radius: 24,
                backgroundColor: modeTheme.primaryLight,
                backgroundImage: agent.avatarUrl.isNotEmpty
                    ? CachedNetworkImageProvider(agent.avatarUrl)
                    : null,
                child: agent.avatarUrl.isEmpty
                    ? Icon(Icons.person_rounded, color: modeTheme.primary)
                    : null,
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
                            agent.displayName,
                            maxLines: 1,
                            overflow: TextOverflow.ellipsis,
                            style: GoogleFonts.plusJakartaSans(
                              fontSize: 15,
                              fontWeight: FontWeight.w800,
                            ),
                          ),
                        ),
                        if (agent.isVerified) ...[
                          const SizedBox(width: 5),
                          Icon(
                            Icons.verified_rounded,
                            size: 16,
                            color: modeTheme.primary,
                          ),
                        ],
                      ],
                    ),
                    Text(
                      agent.agency.isNotEmpty
                          ? agent.agency
                          : 'Independent Property Consultant',
                      style: GoogleFonts.plusJakartaSans(
                        fontSize: 12.5,
                        fontWeight: FontWeight.w600,
                        color: modeTheme.primaryDark,
                      ),
                    ),
                    if (agent.locality.isNotEmpty)
                      Text(
                        agent.locality,
                        style: GoogleFonts.plusJakartaSans(
                          fontSize: 11.5,
                          color: TeritoryColors.textSecondary,
                        ),
                      ),
                  ],
                ),
              ),
              Column(
                crossAxisAlignment: CrossAxisAlignment.end,
                children: [
                  Row(
                    mainAxisSize: MainAxisSize.min,
                    children: [
                      const Icon(
                        Icons.star_rounded,
                        size: 16,
                        color: TeritoryColors.majorGold,
                      ),
                      const SizedBox(width: 2),
                      Text(
                        agent.rating.toStringAsFixed(1),
                        style: GoogleFonts.plusJakartaSans(
                          fontSize: 13,
                          fontWeight: FontWeight.w800,
                        ),
                      ),
                    ],
                  ),
                  Text(
                    '${agent.listingsCount} listings',
                    style: GoogleFonts.plusJakartaSans(
                      fontSize: 11,
                      color: TeritoryColors.textMuted,
                    ),
                  ),
                ],
              ),
            ],
          ),
          if (agent.bio.trim().isNotEmpty) ...[
            const SizedBox(height: 8),
            Text(
              agent.bio,
              maxLines: 2,
              overflow: TextOverflow.ellipsis,
              style: GoogleFonts.plusJakartaSans(
                fontSize: 12.5,
                color: TeritoryColors.textSecondary,
              ),
            ),
          ],
          const SizedBox(height: 10),
          Row(
            children: [
              if (agent.licenseNo != null &&
                  agent.licenseNo!.trim().isNotEmpty)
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
                    'RERA / Lic: ${agent.licenseNo}',
                    style: GoogleFonts.plusJakartaSans(
                      fontSize: 11,
                      fontWeight: FontWeight.w700,
                      color: TeritoryColors.textSecondary,
                    ),
                  ),
                ),
              const Spacer(),
              if (agent.phone.isNotEmpty)
                FilledButton.tonalIcon(
                  onPressed: () async {
                    final uri = Uri(scheme: 'tel', path: agent.phone);
                    if (await canLaunchUrl(uri)) {
                      await launchUrl(
                        uri,
                        mode: LaunchMode.externalApplication,
                      );
                    }
                  },
                  icon: const Icon(Icons.call_rounded, size: 15),
                  label: const Text('Call Agent'),
                  style: FilledButton.styleFrom(
                    backgroundColor: modeTheme.primaryLight,
                    foregroundColor: modeTheme.primaryDark,
                    visualDensity: VisualDensity.compact,
                  ),
                ),
            ],
          ),
        ],
      ),
    );
  }
}

class _EmptySectionCard extends StatelessWidget {
  final String text;
  const _EmptySectionCard({required this.text});

  @override
  Widget build(BuildContext context) {
    return Container(
      width: double.infinity,
      padding: const EdgeInsets.all(16),
      decoration: BoxDecoration(
        color: Colors.white,
        borderRadius: BorderRadius.circular(16),
        border: Border.all(color: TeritoryColors.border),
      ),
      child: Text(
        text,
        style: GoogleFonts.plusJakartaSans(
          fontSize: 13,
          color: TeritoryColors.textSecondary,
        ),
      ),
    );
  }
}

class _ErrorCard extends StatelessWidget {
  final String message;
  final VoidCallback onRetry;

  const _ErrorCard({required this.message, required this.onRetry});

  @override
  Widget build(BuildContext context) {
    final modeTheme = TeritoryModeTheme.realEstate;
    return Container(
      width: double.infinity,
      padding: const EdgeInsets.all(16),
      decoration: BoxDecoration(
        color: Colors.white,
        borderRadius: BorderRadius.circular(16),
        border: Border.all(color: TeritoryColors.border),
      ),
      child: Column(
        children: [
          Text(
            message,
            textAlign: TextAlign.center,
            style: GoogleFonts.plusJakartaSans(
              fontSize: 13,
              color: TeritoryColors.textSecondary,
            ),
          ),
          const SizedBox(height: 10),
          FilledButton.tonal(
            onPressed: onRetry,
            style: FilledButton.styleFrom(
              backgroundColor: modeTheme.primaryLight,
              foregroundColor: modeTheme.primaryDark,
            ),
            child: const Text('Retry'),
          ),
        ],
      ),
    );
  }
}

class RegisterAgentSheet extends ConsumerStatefulWidget {
  const RegisterAgentSheet({super.key});

  static Future<RealEstateAgentModel?> show(BuildContext context) {
    return showModalBottomSheet<RealEstateAgentModel>(
      context: context,
      isScrollControlled: true,
      backgroundColor: Colors.transparent,
      builder: (_) => const RegisterAgentSheet(),
    );
  }

  @override
  ConsumerState<RegisterAgentSheet> createState() => _RegisterAgentSheetState();
}

class _RegisterAgentSheetState extends ConsumerState<RegisterAgentSheet> {
  final _agencyCtrl = TextEditingController();
  final _licenseCtrl = TextEditingController();
  final _localityCtrl = TextEditingController();
  final _bioCtrl = TextEditingController();
  bool _submitting = false;

  @override
  void dispose() {
    _agencyCtrl.dispose();
    _licenseCtrl.dispose();
    _localityCtrl.dispose();
    _bioCtrl.dispose();
    super.dispose();
  }

  Future<void> _submit() async {
    if (_agencyCtrl.text.trim().isEmpty || _localityCtrl.text.trim().isEmpty) {
      ScaffoldMessenger.of(context).showSnackBar(
        const SnackBar(
          content: Text('Please enter your agency name and locality'),
          backgroundColor: TeritoryColors.expiredRed,
        ),
      );
      return;
    }

    setState(() => _submitting = true);
    try {
      final created = await ref
          .read(realEstateAgentsProvider.notifier)
          .registerAgent(
            agency: _agencyCtrl.text.trim(),
            licenseNo: _licenseCtrl.text.trim(),
            locality: _localityCtrl.text.trim(),
            bio: _bioCtrl.text.trim(),
          );
      if (mounted) Navigator.of(context).pop(created);
    } on ApiException catch (e) {
      if (mounted) {
        ScaffoldMessenger.of(context).showSnackBar(
          SnackBar(
            content: Text(e.message),
            backgroundColor: TeritoryColors.expiredRed,
          ),
        );
      }
    } catch (_) {
      if (mounted) {
        ScaffoldMessenger.of(context).showSnackBar(
          const SnackBar(
            content: Text('Could not register agent profile'),
            backgroundColor: TeritoryColors.expiredRed,
          ),
        );
      }
    } finally {
      if (mounted) setState(() => _submitting = false);
    }
  }

  @override
  Widget build(BuildContext context) {
    final modeTheme = TeritoryModeTheme.realEstate;
    return Container(
      padding: EdgeInsets.fromLTRB(
        20,
        12,
        20,
        MediaQuery.of(context).viewInsets.bottom +
            MediaQuery.of(context).padding.bottom +
            16,
      ),
      decoration: const BoxDecoration(
        color: Colors.white,
        borderRadius: BorderRadius.vertical(top: Radius.circular(26)),
      ),
      child: SingleChildScrollView(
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
            const SizedBox(height: 14),
            Row(
              children: [
                Icon(Icons.badge_rounded, color: modeTheme.primary),
                const SizedBox(width: 8),
                Text(
                  'Register as Real Estate Agent',
                  style: GoogleFonts.plusJakartaSans(
                    fontSize: 17,
                    fontWeight: FontWeight.w800,
                  ),
                ),
              ],
            ),
            const SizedBox(height: 6),
            Text(
              'Get listed in the local verified agents directory on Teritory.',
              style: GoogleFonts.plusJakartaSans(
                fontSize: 12.5,
                color: TeritoryColors.textSecondary,
              ),
            ),
            const SizedBox(height: 16),
            TextField(
              controller: _agencyCtrl,
              decoration: InputDecoration(
                labelText: 'Agency / Firm Name *',
                hintText: 'e.g. Emerald Land & Homes',
                border: OutlineInputBorder(
                  borderRadius: BorderRadius.circular(12),
                ),
              ),
            ),
            const SizedBox(height: 12),
            TextField(
              controller: _localityCtrl,
              decoration: InputDecoration(
                labelText: 'Primary Locality / District *',
                hintText: 'e.g. Kazhakkoottam, Trivandrum',
                border: OutlineInputBorder(
                  borderRadius: BorderRadius.circular(12),
                ),
              ),
            ),
            const SizedBox(height: 12),
            TextField(
              controller: _licenseCtrl,
              decoration: InputDecoration(
                labelText: 'RERA / License Number (optional)',
                hintText: 'e.g. K-RERA/AG/0123/2026',
                border: OutlineInputBorder(
                  borderRadius: BorderRadius.circular(12),
                ),
              ),
            ),
            const SizedBox(height: 12),
            TextField(
              controller: _bioCtrl,
              maxLines: 3,
              decoration: InputDecoration(
                labelText: 'Bio & Specialization',
                hintText: 'Residential plots, commercial spaces, villas…',
                border: OutlineInputBorder(
                  borderRadius: BorderRadius.circular(12),
                ),
              ),
            ),
            const SizedBox(height: 16),
            SizedBox(
              width: double.infinity,
              child: FilledButton(
                onPressed: _submitting ? null : _submit,
                style: FilledButton.styleFrom(
                  backgroundColor: modeTheme.primary,
                  padding: const EdgeInsets.symmetric(vertical: 14),
                  shape: RoundedRectangleBorder(
                    borderRadius: BorderRadius.circular(14),
                  ),
                ),
                child: _submitting
                    ? const SizedBox(
                        width: 18,
                        height: 18,
                        child: CircularProgressIndicator(
                          strokeWidth: 2,
                          color: Colors.white,
                        ),
                      )
                    : Text(
                        'Submit Agent Registration',
                        style: GoogleFonts.plusJakartaSans(
                          fontWeight: FontWeight.w700,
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
