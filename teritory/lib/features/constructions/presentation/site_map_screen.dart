import 'dart:io';

import 'package:cached_network_image/cached_network_image.dart';
import 'package:flutter/material.dart';
import 'package:flutter/services.dart';
import 'package:flutter_map/flutter_map.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:google_fonts/google_fonts.dart';
import 'package:image_picker/image_picker.dart';
import 'package:latlong2/latlong.dart';
import 'package:url_launcher/url_launcher.dart';

import '../../../core/providers/app_mode_provider.dart';
import '../../../core/providers/location_provider.dart';
import '../../../core/services/api_service.dart';
import '../../../core/services/location_service.dart';
import '../../../core/theme/mode_theme.dart';
import '../../../core/theme/teritory_theme.dart';
import '../../../core/widgets/mode_top_bar.dart';
import '../application/construction_provider.dart';
import '../data/construction_models.dart';
import '../data/construction_repository.dart';

class SiteMapScreen extends ConsumerStatefulWidget {
  const SiteMapScreen({super.key});

  @override
  ConsumerState<SiteMapScreen> createState() => _SiteMapScreenState();
}

class _SiteMapScreenState extends ConsumerState<SiteMapScreen> {
  late final MapController _mapController;
  final _modeTheme = TeritoryModeTheme.constructions;
  bool _hasCenteredOnDevice = false;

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

  void _recenter(LatLng target) {
    HapticFeedback.lightImpact();
    _mapController.move(target, 14.2);
  }

  Future<void> _openSearchSheet(
    List<ConstructionProviderModel> providers,
  ) async {
    final selected = await showModalBottomSheet<ConstructionProviderModel>(
      context: context,
      isScrollControlled: true,
      backgroundColor: Colors.transparent,
      builder: (_) => _ProviderSearchSheet(
        providers: providers,
        initialQuery: ref.read(constructionSearchProvider),
        onQueryChanged: (q) =>
            ref.read(constructionSearchProvider.notifier).setQuery(q),
      ),
    );
    if (selected != null && mounted) {
      _mapController.move(LatLng(selected.lat, selected.lng), 15.0);
      await ConstructionProviderSheet.show(context, provider: selected);
    }
  }

  @override
  Widget build(BuildContext context) {
    final locationAsync = ref.watch(mapLocationProvider);
    final location = locationAsync.valueOrNull;
    final center = location?.coordinates ??
        const LatLng(MapLocation.fallbackLat, MapLocation.fallbackLng);

    if (location != null && location.isDeviceLocation && !_hasCenteredOnDevice) {
      _hasCenteredOnDevice = true;
      WidgetsBinding.instance.addPostFrameCallback((_) {
        if (mounted) _mapController.move(location.coordinates, 14.0);
      });
    }

    final selectedCategory = ref.watch(selectedConstructionCategoryProvider);
    final providersAsync = ref.watch(nearbyProvidersProvider);
    final postsAsync = ref.watch(constructionPostsProvider);
    final providers =
        providersAsync.valueOrNull ?? const <ConstructionProviderModel>[];
    final posts = postsAsync.valueOrNull ?? const <ConstructionPostModel>[];
    final bottomPad = MediaQuery.of(context).padding.bottom;

    final markers = <Marker>[
      // Current user location pin
      Marker(
        point: center,
        width: 44,
        height: 44,
        alignment: Alignment.center,
        child: Container(
          decoration: BoxDecoration(
            shape: BoxShape.circle,
            color: _modeTheme.primary.withValues(alpha: 0.2),
            border: Border.all(color: Colors.white, width: 2.5),
          ),
          child: Center(
            child: Container(
              width: 14,
              height: 14,
              decoration: BoxDecoration(
                shape: BoxShape.circle,
                color: _modeTheme.primary,
              ),
            ),
          ),
        ),
      ),
      // Open requirement site pins
      for (final post in posts.where(
        (p) =>
            selectedCategory == null || p.category == selectedCategory,
      ))
        Marker(
          point: LatLng(post.lat, post.lng),
          width: 44,
          height: 44,
          alignment: Alignment.center,
          child: GestureDetector(
            onTap: () => _showPostQuickSheet(post),
            child: Container(
              width: 36,
              height: 36,
              decoration: BoxDecoration(
                color: Colors.white,
                shape: BoxShape.circle,
                border: Border.all(color: _modeTheme.primaryDark, width: 2),
                boxShadow: [
                  BoxShadow(
                    color: Colors.black.withValues(alpha: 0.18),
                    blurRadius: 8,
                    offset: const Offset(0, 3),
                  ),
                ],
              ),
              child: Icon(
                Icons.assignment_late_rounded,
                size: 18,
                color: _modeTheme.primaryDark,
              ),
            ),
          ),
        ),
      // Construction provider pins (amber + category icon)
      for (final provider in providers)
        Marker(
          point: LatLng(provider.lat, provider.lng),
          width: 120,
          height: 62,
          alignment: Alignment.topCenter,
          child: GestureDetector(
            onTap: () => ConstructionProviderSheet.show(
              context,
              provider: provider,
            ),
            child: Column(
              mainAxisSize: MainAxisSize.min,
              children: [
                Container(
                  padding: const EdgeInsets.all(7),
                  decoration: BoxDecoration(
                    color: _modeTheme.primary,
                    shape: BoxShape.circle,
                    border: Border.all(color: Colors.white, width: 2.2),
                    boxShadow: [
                      BoxShadow(
                        color: _modeTheme.primary.withValues(alpha: 0.4),
                        blurRadius: 10,
                        offset: const Offset(0, 3),
                      ),
                    ],
                  ),
                  child: Icon(
                    provider.type.icon,
                    size: 18,
                    color: Colors.white,
                  ),
                ),
                const SizedBox(height: 2),
                Container(
                  padding: const EdgeInsets.symmetric(
                    horizontal: 6,
                    vertical: 2,
                  ),
                  decoration: BoxDecoration(
                    color: Colors.white,
                    borderRadius: BorderRadius.circular(8),
                    border: Border.all(
                      color: _modeTheme.primary.withValues(alpha: 0.35),
                    ),
                    boxShadow: [
                      BoxShadow(
                        color: Colors.black.withValues(alpha: 0.12),
                        blurRadius: 4,
                      ),
                    ],
                  ),
                  child: Row(
                    mainAxisSize: MainAxisSize.min,
                    children: [
                      if (provider.isVerified) ...[
                        Icon(
                          Icons.verified_rounded,
                          size: 10,
                          color: _modeTheme.primary,
                        ),
                        const SizedBox(width: 2),
                      ],
                      Flexible(
                        child: Text(
                          provider.companyName,
                          maxLines: 1,
                          overflow: TextOverflow.ellipsis,
                          style: GoogleFonts.plusJakartaSans(
                            fontSize: 9.5,
                            fontWeight: FontWeight.w700,
                            color: TeritoryColors.textPrimary,
                          ),
                        ),
                      ),
                    ],
                  ),
                ),
              ],
            ),
          ),
        ),
    ];

    return Scaffold(
      extendBodyBehindAppBar: true,
      body: Stack(
        children: [
          FlutterMap(
            mapController: _mapController,
            options: MapOptions(
              initialCenter: center,
              initialZoom: 13.8,
            ),
            children: [
              TileLayer(
                urlTemplate: 'https://tile.openstreetmap.org/{z}/{x}/{y}.png',
                userAgentPackageName: 'com.teritory.app',
              ),
              MarkerLayer(markers: markers),
            ],
          ),

          // Top bar + 20-category horizontal chips
          SafeArea(
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Padding(
                  padding: const EdgeInsets.fromLTRB(16, 8, 16, 0),
                  child: ModeTopBar(
                    mode: TeritoryMode.constructions,
                    searchTooltip: 'Search contractors & materials',
                    onSearchTap: () => _openSearchSheet(providers),
                  ),
                ),
                const SizedBox(height: 10),
                SizedBox(
                  height: 38,
                  child: ListView.separated(
                    padding: const EdgeInsets.symmetric(horizontal: 16),
                    scrollDirection: Axis.horizontal,
                    itemCount: ConstructionCategory.values.length + 1,
                    separatorBuilder: (_, _) => const SizedBox(width: 8),
                    itemBuilder: (context, index) {
                      if (index == 0) {
                        final isSelected = selectedCategory == null;
                        return _CategoryMapChip(
                          label: 'All (${providers.length})',
                          icon: Icons.apps_rounded,
                          selected: isSelected,
                          modeTheme: _modeTheme,
                          onTap: () => ref
                              .read(selectedConstructionCategoryProvider.notifier)
                              .select(null),
                        );
                      }
                      final cat = ConstructionCategory.values[index - 1];
                      final isSelected = selectedCategory == cat;
                      return _CategoryMapChip(
                        label: cat.title,
                        icon: cat.icon,
                        selected: isSelected,
                        modeTheme: _modeTheme,
                        onTap: () => ref
                            .read(selectedConstructionCategoryProvider.notifier)
                            .select(isSelected ? null : cat),
                      );
                    },
                  ),
                ),
                if (providersAsync.isLoading)
                  Padding(
                    padding: const EdgeInsets.fromLTRB(16, 8, 16, 0),
                    child: Container(
                      padding: const EdgeInsets.symmetric(
                        horizontal: 12,
                        vertical: 6,
                      ),
                      decoration: BoxDecoration(
                        color: Colors.white.withValues(alpha: 0.94),
                        borderRadius: BorderRadius.circular(20),
                      ),
                      child: Row(
                        mainAxisSize: MainAxisSize.min,
                        children: [
                          SizedBox(
                            width: 12,
                            height: 12,
                            child: CircularProgressIndicator(
                              strokeWidth: 2,
                              color: _modeTheme.primary,
                            ),
                          ),
                          const SizedBox(width: 8),
                          Text(
                            'Loading site providers...',
                            style: GoogleFonts.plusJakartaSans(
                              fontSize: 11,
                              fontWeight: FontWeight.w600,
                              color: TeritoryColors.textSecondary,
                            ),
                          ),
                        ],
                      ),
                    ),
                  )
                else if (providersAsync.hasError)
                  Padding(
                    padding: const EdgeInsets.fromLTRB(16, 8, 16, 0),
                    child: Material(
                      color: Colors.white,
                      borderRadius: BorderRadius.circular(16),
                      child: InkWell(
                        onTap: () =>
                            ref.read(nearbyProvidersProvider.notifier).refresh(),
                        borderRadius: BorderRadius.circular(16),
                        child: Padding(
                          padding: const EdgeInsets.symmetric(
                            horizontal: 12,
                            vertical: 6,
                          ),
                          child: Row(
                            mainAxisSize: MainAxisSize.min,
                            children: [
                              const Icon(
                                Icons.refresh_rounded,
                                size: 15,
                                color: TeritoryColors.expiredRed,
                              ),
                              const SizedBox(width: 6),
                              Text(
                                'Could not load providers. Tap to retry',
                                style: GoogleFonts.plusJakartaSans(
                                  fontSize: 11.5,
                                  fontWeight: FontWeight.w600,
                                  color: TeritoryColors.expiredRed,
                                ),
                              ),
                            ],
                          ),
                        ),
                      ),
                    ),
                  ),
              ],
            ),
          ),

          // Recenter GPS button above FAB
          Positioned(
            bottom: bottomPad + 168,
            right: 16,
            child: FloatingActionButton.small(
              heroTag: 'construction_recenter_gps',
              onPressed: () => _recenter(center),
              backgroundColor: Colors.white,
              foregroundColor: _modeTheme.primary,
              child: const Icon(Icons.my_location_rounded),
            ),
          ),

          // Post Requirement FAB clearing SeaWaveNavBar
          Positioned(
            bottom: bottomPad + 100,
            right: 16,
            child: FloatingActionButton.extended(
              heroTag: 'post_construction_requirement',
              onPressed: () => PostRequirementSheet.show(
                context,
                initialCoordinates: center,
                initialCategory: selectedCategory,
              ),
              backgroundColor: _modeTheme.primary,
              foregroundColor: Colors.white,
              icon: const Icon(Icons.post_add_rounded),
              label: Text(
                'Post Requirement',
                style: GoogleFonts.plusJakartaSans(fontWeight: FontWeight.w700),
              ),
            ),
          ),
        ],
      ),
    );
  }

  void _showPostQuickSheet(ConstructionPostModel post) {
    showModalBottomSheet<void>(
      context: context,
      backgroundColor: Colors.transparent,
      builder: (ctx) => Container(
        decoration: const BoxDecoration(
          color: Colors.white,
          borderRadius: BorderRadius.vertical(top: Radius.circular(24)),
        ),
        padding: EdgeInsets.fromLTRB(
          20,
          12,
          20,
          MediaQuery.of(ctx).padding.bottom + 20,
        ),
        child: Column(
          mainAxisSize: MainAxisSize.min,
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Center(
              child: Container(
                width: 40,
                height: 4,
                decoration: BoxDecoration(
                  color: TeritoryColors.border,
                  borderRadius: BorderRadius.circular(2),
                ),
              ),
            ),
            const SizedBox(height: 14),
            Row(
              children: [
                Container(
                  padding: const EdgeInsets.all(10),
                  decoration: BoxDecoration(
                    color: _modeTheme.primaryLight,
                    borderRadius: BorderRadius.circular(12),
                  ),
                  child: Icon(
                    post.category.icon,
                    color: _modeTheme.primary,
                  ),
                ),
                const SizedBox(width: 12),
                Expanded(
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      Text(
                        post.category.title,
                        style: GoogleFonts.plusJakartaSans(
                          fontSize: 16,
                          fontWeight: FontWeight.w800,
                          color: TeritoryColors.textPrimary,
                        ),
                      ),
                      if (post.subType.isNotEmpty)
                        Text(
                          post.subType,
                          style: GoogleFonts.plusJakartaSans(
                            fontSize: 12.5,
                            fontWeight: FontWeight.w600,
                            color: _modeTheme.primaryDark,
                          ),
                        ),
                    ],
                  ),
                ),
                Chip(
                  label: Text(
                    post.status.label,
                    style: GoogleFonts.plusJakartaSans(
                      fontSize: 11,
                      fontWeight: FontWeight.w700,
                      color: _modeTheme.primaryDark,
                    ),
                  ),
                  backgroundColor: _modeTheme.primaryLight,
                  side: BorderSide.none,
                ),
              ],
            ),
            const SizedBox(height: 12),
            Text(
              post.description,
              style: GoogleFonts.plusJakartaSans(
                fontSize: 13.5,
                color: TeritoryColors.textPrimary,
              ),
            ),
            const SizedBox(height: 10),
            Wrap(
              spacing: 8,
              runSpacing: 6,
              children: [
                _InfoPill(
                  icon: Icons.currency_rupee_rounded,
                  label: post.budgetLabel,
                ),
                _InfoPill(
                  icon: Icons.schedule_rounded,
                  label: post.timeline,
                ),
                if (post.locality.isNotEmpty)
                  _InfoPill(
                    icon: Icons.location_on_outlined,
                    label: post.locality,
                  ),
              ],
            ),
          ],
        ),
      ),
    );
  }
}

class _CategoryMapChip extends StatelessWidget {
  final String label;
  final IconData icon;
  final bool selected;
  final ModeThemeData modeTheme;
  final VoidCallback onTap;

  const _CategoryMapChip({
    required this.label,
    required this.icon,
    required this.selected,
    required this.modeTheme,
    required this.onTap,
  });

  @override
  Widget build(BuildContext context) {
    return GestureDetector(
      onTap: onTap,
      child: Container(
        padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 7),
        decoration: BoxDecoration(
          color: selected ? modeTheme.primary : Colors.white,
          borderRadius: BorderRadius.circular(20),
          border: Border.all(
            color: selected
                ? modeTheme.primary
                : modeTheme.primary.withValues(alpha: 0.28),
          ),
          boxShadow: [
            BoxShadow(
              color: Colors.black.withValues(alpha: 0.08),
              blurRadius: 6,
              offset: const Offset(0, 2),
            ),
          ],
        ),
        child: Row(
          mainAxisSize: MainAxisSize.min,
          children: [
            Icon(
              icon,
              size: 15,
              color: selected ? Colors.white : modeTheme.primary,
            ),
            const SizedBox(width: 6),
            Text(
              label,
              style: GoogleFonts.plusJakartaSans(
                fontSize: 12,
                fontWeight: FontWeight.w700,
                color: selected ? Colors.white : TeritoryColors.textPrimary,
              ),
            ),
          ],
        ),
      ),
    );
  }
}

class _InfoPill extends StatelessWidget {
  final IconData icon;
  final String label;

  const _InfoPill({required this.icon, required this.label});

  @override
  Widget build(BuildContext context) {
    return Container(
      padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 5),
      decoration: BoxDecoration(
        color: TeritoryColors.surfaceContainer,
        borderRadius: BorderRadius.circular(14),
      ),
      child: Row(
        mainAxisSize: MainAxisSize.min,
        children: [
          Icon(icon, size: 13, color: TeritoryColors.textSecondary),
          const SizedBox(width: 4),
          Text(
            label,
            style: GoogleFonts.plusJakartaSans(
              fontSize: 11.5,
              fontWeight: FontWeight.w600,
              color: TeritoryColors.textSecondary,
            ),
          ),
        ],
      ),
    );
  }
}

class _ProviderSearchSheet extends StatefulWidget {
  final List<ConstructionProviderModel> providers;
  final String initialQuery;
  final ValueChanged<String> onQueryChanged;

  const _ProviderSearchSheet({
    required this.providers,
    required this.initialQuery,
    required this.onQueryChanged,
  });

  @override
  State<_ProviderSearchSheet> createState() => _ProviderSearchSheetState();
}

class _ProviderSearchSheetState extends State<_ProviderSearchSheet> {
  late final TextEditingController _controller;

  @override
  void initState() {
    super.initState();
    _controller = TextEditingController(text: widget.initialQuery);
  }

  @override
  void dispose() {
    _controller.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    final query = _controller.text.trim().toLowerCase();
    final filtered = widget.providers.where((p) {
      if (query.isEmpty) return true;
      return p.companyName.toLowerCase().contains(query) ||
          p.type.title.toLowerCase().contains(query) ||
          p.locality.toLowerCase().contains(query) ||
          p.services.any((s) => s.toLowerCase().contains(query));
    }).toList();

    return Container(
      height: MediaQuery.of(context).size.height * 0.72,
      decoration: const BoxDecoration(
        color: Colors.white,
        borderRadius: BorderRadius.vertical(top: Radius.circular(24)),
      ),
      child: Column(
        children: [
          const SizedBox(height: 10),
          Container(
            width: 40,
            height: 4,
            decoration: BoxDecoration(
              color: TeritoryColors.border,
              borderRadius: BorderRadius.circular(2),
            ),
          ),
          Padding(
            padding: const EdgeInsets.fromLTRB(16, 14, 16, 10),
            child: TextField(
              controller: _controller,
              autofocus: true,
              onChanged: (v) {
                setState(() {});
                widget.onQueryChanged(v);
              },
              decoration: InputDecoration(
                hintText: 'Search contractors, JCB, M-Sand, locality...',
                prefixIcon: const Icon(Icons.search_rounded),
                suffixIcon: query.isNotEmpty
                    ? IconButton(
                        icon: const Icon(Icons.clear_rounded),
                        onPressed: () {
                          _controller.clear();
                          setState(() {});
                          widget.onQueryChanged('');
                        },
                      )
                    : null,
                filled: true,
                fillColor: TeritoryColors.surfaceContainer,
                border: OutlineInputBorder(
                  borderRadius: BorderRadius.circular(14),
                  borderSide: BorderSide.none,
                ),
              ),
            ),
          ),
          Expanded(
            child: filtered.isEmpty
                ? Center(
                    child: Text(
                      'No matching site providers',
                      style: GoogleFonts.plusJakartaSans(
                        color: TeritoryColors.textSecondary,
                        fontWeight: FontWeight.w600,
                      ),
                    ),
                  )
                : ListView.separated(
                    padding: const EdgeInsets.fromLTRB(16, 4, 16, 24),
                    itemCount: filtered.length,
                    separatorBuilder: (_, _) => const SizedBox(height: 8),
                    itemBuilder: (ctx, i) {
                      final p = filtered[i];
                      return ListTile(
                        shape: RoundedRectangleBorder(
                          borderRadius: BorderRadius.circular(14),
                          side: const BorderSide(color: TeritoryColors.border),
                        ),
                        leading: CircleAvatar(
                          backgroundColor:
                              TeritoryModeTheme.constructions.primaryLight,
                          child: Icon(
                            p.type.icon,
                            color: TeritoryModeTheme.constructions.primary,
                          ),
                        ),
                        title: Text(
                          p.companyName,
                          style: GoogleFonts.plusJakartaSans(
                            fontWeight: FontWeight.w700,
                          ),
                        ),
                        subtitle: Text(
                          '${p.type.title}${p.locality.isNotEmpty ? ' • ${p.locality}' : ''}',
                          style: GoogleFonts.plusJakartaSans(fontSize: 12),
                        ),
                        trailing: Text(
                          '★ ${p.rating.toStringAsFixed(1)}',
                          style: GoogleFonts.plusJakartaSans(
                            fontWeight: FontWeight.w700,
                            color: TeritoryModeTheme.constructions.primaryDark,
                          ),
                        ),
                        onTap: () => Navigator.of(context).pop(p),
                      );
                    },
                  ),
          ),
        ],
      ),
    );
  }
}

/// Bottom sheet displaying a contractor/supplier profile, verified badge,
/// services chips, equipment & material catalogs, and Call / Quote CTAs.
class ConstructionProviderSheet extends ConsumerWidget {
  final ConstructionProviderModel provider;

  const ConstructionProviderSheet({super.key, required this.provider});

  static Future<void> show(
    BuildContext context, {
    required ConstructionProviderModel provider,
  }) {
    HapticFeedback.lightImpact();
    return showModalBottomSheet(
      context: context,
      isScrollControlled: true,
      backgroundColor: Colors.transparent,
      builder: (_) => ConstructionProviderSheet(provider: provider),
    );
  }

  Future<void> _callProvider(BuildContext context, String? phone) async {
    if (phone == null || phone.trim().isEmpty) {
      ScaffoldMessenger.of(context).showSnackBar(
        const SnackBar(content: Text('Phone number is not listed yet.')),
      );
      return;
    }
    final uri = Uri(scheme: 'tel', path: phone.trim());
    await launchUrl(uri, mode: LaunchMode.externalApplication);
  }

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final modeTheme = TeritoryModeTheme.constructions;
    final detailAsync =
        ref.watch(constructionProviderDetailProvider(provider.id));
    final resolved = detailAsync.valueOrNull ?? provider;

    return DraggableScrollableSheet(
      initialChildSize: 0.72,
      minChildSize: 0.45,
      maxChildSize: 0.92,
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
                  padding: const EdgeInsets.fromLTRB(20, 16, 20, 20),
                  children: [
                    Row(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        Container(
                          width: 54,
                          height: 54,
                          decoration: BoxDecoration(
                            color: modeTheme.primaryLight,
                            borderRadius: BorderRadius.circular(16),
                          ),
                          child: Icon(
                            resolved.type.icon,
                            color: modeTheme.primary,
                            size: 28,
                          ),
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
                                      resolved.companyName,
                                      style: GoogleFonts.plusJakartaSans(
                                        fontSize: 18,
                                        fontWeight: FontWeight.w800,
                                        color: TeritoryColors.textPrimary,
                                      ),
                                    ),
                                  ),
                                  if (resolved.isVerified) ...[
                                    const SizedBox(width: 6),
                                    Icon(
                                      Icons.verified_rounded,
                                      size: 18,
                                      color: modeTheme.primary,
                                    ),
                                  ],
                                ],
                              ),
                              const SizedBox(height: 4),
                              Text(
                                resolved.type.title,
                                style: GoogleFonts.plusJakartaSans(
                                  fontSize: 13,
                                  fontWeight: FontWeight.w700,
                                  color: modeTheme.primaryDark,
                                ),
                              ),
                              if (resolved.locality.isNotEmpty) ...[
                                const SizedBox(height: 2),
                                Text(
                                  resolved.distanceKm != null
                                      ? '${resolved.locality} • ${resolved.distanceKm!.toStringAsFixed(1)} km away'
                                      : resolved.locality,
                                  style: GoogleFonts.plusJakartaSans(
                                    fontSize: 12,
                                    color: TeritoryColors.textSecondary,
                                  ),
                                ),
                              ],
                            ],
                          ),
                        ),
                      ],
                    ),
                    const SizedBox(height: 16),
                    Row(
                      children: [
                        _StatTile(
                          icon: Icons.star_rounded,
                          value: resolved.rating.toStringAsFixed(1),
                          label: 'Rating',
                          color: modeTheme.primary,
                        ),
                        const SizedBox(width: 10),
                        _StatTile(
                          icon: Icons.task_alt_rounded,
                          value: '${resolved.projectsCompleted}',
                          label: 'Projects Done',
                          color: TeritoryColors.emeraldGreen,
                        ),
                        const SizedBox(width: 10),
                        _StatTile(
                          icon: Icons.inventory_2_outlined,
                          value:
                              '${resolved.equipment.length + resolved.materials.length}',
                          label: 'Catalog Items',
                          color: TeritoryColors.sapphireBlue,
                        ),
                      ],
                    ),
                    if (resolved.description.isNotEmpty) ...[
                      const SizedBox(height: 16),
                      Text(
                        resolved.description,
                        style: GoogleFonts.plusJakartaSans(
                          fontSize: 13.5,
                          height: 1.45,
                          color: TeritoryColors.textSecondary,
                        ),
                      ),
                    ],
                    if (resolved.services.isNotEmpty) ...[
                      const SizedBox(height: 18),
                      Text(
                        'Services Offered',
                        style: GoogleFonts.plusJakartaSans(
                          fontSize: 14,
                          fontWeight: FontWeight.w800,
                          color: TeritoryColors.textPrimary,
                        ),
                      ),
                      const SizedBox(height: 8),
                      Wrap(
                        spacing: 8,
                        runSpacing: 8,
                        children: [
                          for (final s in resolved.services)
                            Container(
                              padding: const EdgeInsets.symmetric(
                                horizontal: 11,
                                vertical: 6,
                              ),
                              decoration: BoxDecoration(
                                color: modeTheme.primaryLight,
                                borderRadius: BorderRadius.circular(18),
                              ),
                              child: Text(
                                s,
                                style: GoogleFonts.plusJakartaSans(
                                  fontSize: 12,
                                  fontWeight: FontWeight.w700,
                                  color: modeTheme.primaryDark,
                                ),
                              ),
                            ),
                        ],
                      ),
                    ],
                    if (detailAsync.isLoading &&
                        resolved.equipment.isEmpty &&
                        resolved.materials.isEmpty) ...[
                      const SizedBox(height: 20),
                      Center(
                        child: CircularProgressIndicator(
                          strokeWidth: 2.2,
                          color: modeTheme.primary,
                        ),
                      ),
                    ],
                    if (resolved.equipment.isNotEmpty) ...[
                      const SizedBox(height: 20),
                      Text(
                        'Equipment Catalog',
                        style: GoogleFonts.plusJakartaSans(
                          fontSize: 14,
                          fontWeight: FontWeight.w800,
                          color: TeritoryColors.textPrimary,
                        ),
                      ),
                      const SizedBox(height: 8),
                      for (final eq in resolved.equipment)
                        Container(
                          margin: const EdgeInsets.only(bottom: 8),
                          padding: const EdgeInsets.all(12),
                          decoration: BoxDecoration(
                            color: TeritoryColors.background,
                            borderRadius: BorderRadius.circular(14),
                            border: Border.all(color: TeritoryColors.border),
                          ),
                          child: Row(
                            children: [
                              Icon(
                                Icons.precision_manufacturing_rounded,
                                color: modeTheme.primary,
                              ),
                              const SizedBox(width: 10),
                              Expanded(
                                child: Column(
                                  crossAxisAlignment: CrossAxisAlignment.start,
                                  children: [
                                    Text(
                                      eq.name,
                                      style: GoogleFonts.plusJakartaSans(
                                        fontWeight: FontWeight.w700,
                                        fontSize: 13.5,
                                      ),
                                    ),
                                    Text(
                                      eq.category,
                                      style: GoogleFonts.plusJakartaSans(
                                        fontSize: 11.5,
                                        color: TeritoryColors.textSecondary,
                                      ),
                                    ),
                                  ],
                                ),
                              ),
                              Text(
                                eq.formattedRate,
                                style: GoogleFonts.plusJakartaSans(
                                  fontWeight: FontWeight.w800,
                                  fontSize: 13.5,
                                  color: modeTheme.primaryDark,
                                ),
                              ),
                            ],
                          ),
                        ),
                    ],
                    if (resolved.materials.isNotEmpty) ...[
                      const SizedBox(height: 16),
                      Text(
                        'Materials Catalog',
                        style: GoogleFonts.plusJakartaSans(
                          fontSize: 14,
                          fontWeight: FontWeight.w800,
                          color: TeritoryColors.textPrimary,
                        ),
                      ),
                      const SizedBox(height: 8),
                      for (final mat in resolved.materials)
                        Container(
                          margin: const EdgeInsets.only(bottom: 8),
                          padding: const EdgeInsets.all(12),
                          decoration: BoxDecoration(
                            color: TeritoryColors.background,
                            borderRadius: BorderRadius.circular(14),
                            border: Border.all(color: TeritoryColors.border),
                          ),
                          child: Row(
                            children: [
                              Icon(
                                Icons.inventory_2_rounded,
                                color: modeTheme.primary,
                              ),
                              const SizedBox(width: 10),
                              Expanded(
                                child: Column(
                                  crossAxisAlignment: CrossAxisAlignment.start,
                                  children: [
                                    Text(
                                      mat.name,
                                      style: GoogleFonts.plusJakartaSans(
                                        fontWeight: FontWeight.w700,
                                        fontSize: 13.5,
                                      ),
                                    ),
                                    Text(
                                      'Min: ${mat.minOrder}${mat.deliveryAvailable ? ' • Delivery' : ''}',
                                      style: GoogleFonts.plusJakartaSans(
                                        fontSize: 11.5,
                                        color: TeritoryColors.textSecondary,
                                      ),
                                    ),
                                  ],
                                ),
                              ),
                              Text(
                                mat.formattedPrice,
                                style: GoogleFonts.plusJakartaSans(
                                  fontWeight: FontWeight.w800,
                                  fontSize: 13.5,
                                  color: modeTheme.primaryDark,
                                ),
                              ),
                            ],
                          ),
                        ),
                    ],
                  ],
                ),
              ),
              SafeArea(
                top: false,
                child: Padding(
                  padding: const EdgeInsets.fromLTRB(20, 8, 20, 16),
                  child: Row(
                    children: [
                      Expanded(
                        child: OutlinedButton.icon(
                          onPressed: () =>
                              _callProvider(context, resolved.phone),
                          icon: const Icon(Icons.call_rounded, size: 18),
                          label: Text(
                            'Call',
                            style: GoogleFonts.plusJakartaSans(
                              fontWeight: FontWeight.w700,
                            ),
                          ),
                          style: OutlinedButton.styleFrom(
                            foregroundColor: modeTheme.primaryDark,
                            side: BorderSide(color: modeTheme.primary),
                            padding: const EdgeInsets.symmetric(vertical: 14),
                            shape: RoundedRectangleBorder(
                              borderRadius: BorderRadius.circular(14),
                            ),
                          ),
                        ),
                      ),
                      const SizedBox(width: 12),
                      Expanded(
                        flex: 2,
                        child: ElevatedButton.icon(
                          onPressed: () {
                            Navigator.of(context).pop();
                            PostRequirementSheet.show(
                              context,
                              initialCoordinates:
                                  LatLng(resolved.lat, resolved.lng),
                              initialCategory: resolved.type,
                            );
                          },
                          icon: const Icon(Icons.request_quote_rounded,
                              size: 18),
                          label: Text(
                            'Request Quote',
                            style: GoogleFonts.plusJakartaSans(
                              fontWeight: FontWeight.w700,
                            ),
                          ),
                          style: ElevatedButton.styleFrom(
                            backgroundColor: modeTheme.primary,
                            foregroundColor: Colors.white,
                            padding: const EdgeInsets.symmetric(vertical: 14),
                            shape: RoundedRectangleBorder(
                              borderRadius: BorderRadius.circular(14),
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
      },
    );
  }
}

class _StatTile extends StatelessWidget {
  final IconData icon;
  final String value;
  final String label;
  final Color color;

  const _StatTile({
    required this.icon,
    required this.value,
    required this.label,
    required this.color,
  });

  @override
  Widget build(BuildContext context) {
    return Expanded(
      child: Container(
        padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 10),
        decoration: BoxDecoration(
          color: TeritoryColors.background,
          borderRadius: BorderRadius.circular(14),
          border: Border.all(color: TeritoryColors.border),
        ),
        child: Column(
          children: [
            Row(
              mainAxisAlignment: MainAxisAlignment.center,
              children: [
                Icon(icon, size: 15, color: color),
                const SizedBox(width: 4),
                Text(
                  value,
                  style: GoogleFonts.plusJakartaSans(
                    fontSize: 15,
                    fontWeight: FontWeight.w800,
                    color: TeritoryColors.textPrimary,
                  ),
                ),
              ],
            ),
            const SizedBox(height: 2),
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

/// Modal sheet to post a construction requirement with category, sub-type,
/// interactive map pin, budget min/max or "Get Quotes", timeline, and site
/// photo uploads via [ImagePicker].
class PostRequirementSheet extends ConsumerStatefulWidget {
  final LatLng initialCoordinates;
  final ConstructionCategory? initialCategory;

  const PostRequirementSheet({
    super.key,
    required this.initialCoordinates,
    this.initialCategory,
  });

  static Future<ConstructionPostModel?> show(
    BuildContext context, {
    LatLng? initialCoordinates,
    ConstructionCategory? initialCategory,
  }) {
    HapticFeedback.mediumImpact();
    return showModalBottomSheet<ConstructionPostModel>(
      context: context,
      isScrollControlled: true,
      backgroundColor: Colors.transparent,
      builder: (_) => PostRequirementSheet(
        initialCoordinates: initialCoordinates ??
            const LatLng(MapLocation.fallbackLat, MapLocation.fallbackLng),
        initialCategory: initialCategory,
      ),
    );
  }

  @override
  ConsumerState<PostRequirementSheet> createState() =>
      _PostRequirementSheetState();
}

class _PostRequirementSheetState extends ConsumerState<PostRequirementSheet> {
  final _formKey = GlobalKey<FormState>();
  final _descriptionCtrl = TextEditingController();
  final _localityCtrl = TextEditingController();
  final _budgetMinCtrl = TextEditingController();
  final _budgetMaxCtrl = TextEditingController();
  final _customSubTypeCtrl = TextEditingController();

  late ConstructionCategory _category;
  late String _subType;
  late LatLng _sitePin;
  String _timeline = 'This week';
  bool _openForQuotes = true;
  bool _submitting = false;
  bool _uploadingPhoto = false;
  final List<String> _uploadedPhotoUrls = [];
  final List<File> _localPhotos = [];

  static const _timelines = [
    'Immediate',
    'This week',
    'This month',
    'Flexible',
  ];

  @override
  void initState() {
    super.initState();
    _category =
        widget.initialCategory ?? ConstructionCategory.buildingContractor;
    _subType = _category.subTypes.first;
    _sitePin = widget.initialCoordinates;
  }

  @override
  void dispose() {
    _descriptionCtrl.dispose();
    _localityCtrl.dispose();
    _budgetMinCtrl.dispose();
    _budgetMaxCtrl.dispose();
    _customSubTypeCtrl.dispose();
    super.dispose();
  }

  Future<void> _pickPhoto(ImageSource source) async {
    try {
      final picked = await ImagePicker().pickImage(
        source: source,
        maxWidth: 1400,
        maxHeight: 1400,
        imageQuality: 85,
      );
      if (picked == null) return;
      final file = File(picked.path);
      setState(() {
        _localPhotos.add(file);
        _uploadingPhoto = true;
      });
      final url = await ConstructionRepository.instance.uploadSitePhoto(
        file.path,
      );
      if (!mounted) return;
      setState(() {
        _uploadedPhotoUrls.add(url);
        _uploadingPhoto = false;
      });
    } on ApiException catch (e) {
      if (!mounted) return;
      setState(() => _uploadingPhoto = false);
      _showSnack(e.message, error: true);
    } catch (_) {
      if (!mounted) return;
      setState(() => _uploadingPhoto = false);
      _showSnack('Could not upload site photo.', error: true);
    }
  }

  Future<void> _submit() async {
    if (_submitting || _uploadingPhoto) return;
    if (!(_formKey.currentState?.validate() ?? false)) return;

    double? budgetMin;
    double? budgetMax;
    if (!_openForQuotes) {
      budgetMin = double.tryParse(_budgetMinCtrl.text.trim());
      budgetMax = double.tryParse(_budgetMaxCtrl.text.trim());
      if (budgetMin != null && budgetMax != null && budgetMin > budgetMax) {
        _showSnack('Minimum budget cannot exceed maximum budget.', error: true);
        return;
      }
    }

    final resolvedSubType = _customSubTypeCtrl.text.trim().isNotEmpty
        ? _customSubTypeCtrl.text.trim()
        : _subType;

    setState(() => _submitting = true);
    try {
      final created =
          await ref.read(constructionPostsProvider.notifier).createPost(
                category: _category,
                subType: resolvedSubType,
                description: _descriptionCtrl.text.trim(),
                locality: _localityCtrl.text.trim(),
                lat: _sitePin.latitude,
                lng: _sitePin.longitude,
                budgetMin: budgetMin,
                budgetMax: budgetMax,
                timeline: _timeline,
                photos: List<String>.of(_uploadedPhotoUrls),
              );
      if (!mounted) return;
      Navigator.of(context).pop(created);
    } on ApiException catch (e) {
      if (!mounted) return;
      _showSnack(e.message, error: true);
    } catch (_) {
      if (!mounted) return;
      _showSnack('Failed to post requirement. Please try again.', error: true);
    } finally {
      if (mounted) setState(() => _submitting = false);
    }
  }

  void _showSnack(String msg, {bool error = false}) {
    ScaffoldMessenger.of(context).showSnackBar(
      SnackBar(
        content: Text(msg),
        backgroundColor: error ? TeritoryColors.expiredRed : null,
      ),
    );
  }

  @override
  Widget build(BuildContext context) {
    final modeTheme = TeritoryModeTheme.constructions;
    final bottomInset = MediaQuery.of(context).viewInsets.bottom;

    return Container(
      height: MediaQuery.of(context).size.height * 0.9,
      padding: EdgeInsets.only(bottom: bottomInset),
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
                Container(
                  padding: const EdgeInsets.all(10),
                  decoration: BoxDecoration(
                    color: modeTheme.primaryLight,
                    borderRadius: BorderRadius.circular(12),
                  ),
                  child: Icon(
                    Icons.post_add_rounded,
                    color: modeTheme.primary,
                  ),
                ),
                const SizedBox(width: 12),
                Expanded(
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      Text(
                        'Post Site Requirement',
                        style: GoogleFonts.plusJakartaSans(
                          fontSize: 17,
                          fontWeight: FontWeight.w800,
                          color: TeritoryColors.textPrimary,
                        ),
                      ),
                      Text(
                        'Get competitive quotes from nearby contractors',
                        style: GoogleFonts.plusJakartaSans(
                          fontSize: 12,
                          color: TeritoryColors.textSecondary,
                        ),
                      ),
                    ],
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
                  Text(
                    '1. Work Category',
                    style: GoogleFonts.plusJakartaSans(
                      fontSize: 13.5,
                      fontWeight: FontWeight.w800,
                      color: TeritoryColors.textPrimary,
                    ),
                  ),
                  const SizedBox(height: 8),
                  DropdownButtonFormField<ConstructionCategory>(
                    initialValue: _category,
                    decoration: InputDecoration(
                      prefixIcon: Icon(_category.icon, color: modeTheme.primary),
                      filled: true,
                      fillColor: TeritoryColors.background,
                      border: OutlineInputBorder(
                        borderRadius: BorderRadius.circular(14),
                        borderSide:
                            const BorderSide(color: TeritoryColors.border),
                      ),
                    ),
                    items: [
                      for (final cat in ConstructionCategory.values)
                        DropdownMenuItem(
                          value: cat,
                          child: Row(
                            children: [
                              Icon(cat.icon, size: 18, color: modeTheme.primary),
                              const SizedBox(width: 8),
                              Text(cat.title),
                            ],
                          ),
                        ),
                    ],
                    onChanged: (val) {
                      if (val == null) return;
                      setState(() {
                        _category = val;
                        _subType = val.subTypes.first;
                      });
                    },
                  ),
                  const SizedBox(height: 14),
                  Text(
                    '2. Sub-Type',
                    style: GoogleFonts.plusJakartaSans(
                      fontSize: 13.5,
                      fontWeight: FontWeight.w800,
                      color: TeritoryColors.textPrimary,
                    ),
                  ),
                  const SizedBox(height: 8),
                  Wrap(
                    spacing: 8,
                    runSpacing: 8,
                    children: [
                      for (final st in _category.subTypes)
                        ChoiceChip(
                          label: Text(st),
                          selected: _subType == st,
                          selectedColor: modeTheme.primaryLight,
                          labelStyle: GoogleFonts.plusJakartaSans(
                            fontSize: 12,
                            fontWeight: FontWeight.w700,
                            color: _subType == st
                                ? modeTheme.primaryDark
                                : TeritoryColors.textSecondary,
                          ),
                          onSelected: (_) => setState(() => _subType = st),
                        ),
                    ],
                  ),
                  const SizedBox(height: 10),
                  TextFormField(
                    controller: _customSubTypeCtrl,
                    decoration: InputDecoration(
                      labelText: 'Or specify custom sub-type (optional)',
                      filled: true,
                      fillColor: TeritoryColors.background,
                      border: OutlineInputBorder(
                        borderRadius: BorderRadius.circular(14),
                      ),
                    ),
                  ),
                  const SizedBox(height: 16),
                  TextFormField(
                    controller: _descriptionCtrl,
                    maxLines: 3,
                    validator: (v) => (v == null || v.trim().length < 8)
                        ? 'Describe the work (at least 8 characters)'
                        : null,
                    decoration: InputDecoration(
                      labelText: 'Work Description & Measurements',
                      hintText:
                          'e.g. 1,400 sq.ft ground floor slab concreting + pump required',
                      filled: true,
                      fillColor: TeritoryColors.background,
                      border: OutlineInputBorder(
                        borderRadius: BorderRadius.circular(14),
                      ),
                    ),
                  ),
                  const SizedBox(height: 16),
                  Text(
                    '3. Tap Site Location on Map',
                    style: GoogleFonts.plusJakartaSans(
                      fontSize: 13.5,
                      fontWeight: FontWeight.w800,
                      color: TeritoryColors.textPrimary,
                    ),
                  ),
                  const SizedBox(height: 8),
                  ClipRRect(
                    borderRadius: BorderRadius.circular(16),
                    child: SizedBox(
                      height: 155,
                      child: Stack(
                        children: [
                          FlutterMap(
                            options: MapOptions(
                              initialCenter: _sitePin,
                              initialZoom: 14.5,
                              onTap: (_, point) =>
                                  setState(() => _sitePin = point),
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
                                    width: 44,
                                    height: 44,
                                    alignment: Alignment.topCenter,
                                    child: Icon(
                                      Icons.location_on_rounded,
                                      size: 40,
                                      color: modeTheme.primary,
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
                                horizontal: 10,
                                vertical: 4,
                              ),
                              decoration: BoxDecoration(
                                color: Colors.black.withValues(alpha: 0.65),
                                borderRadius: BorderRadius.circular(10),
                              ),
                              child: Text(
                                '${_sitePin.latitude.toStringAsFixed(4)}, ${_sitePin.longitude.toStringAsFixed(4)}',
                                style: GoogleFonts.plusJakartaSans(
                                  fontSize: 11,
                                  color: Colors.white,
                                  fontWeight: FontWeight.w600,
                                ),
                              ),
                            ),
                          ),
                        ],
                      ),
                    ),
                  ),
                  const SizedBox(height: 10),
                  TextFormField(
                    controller: _localityCtrl,
                    decoration: InputDecoration(
                      labelText: 'Site Locality / Landmark',
                      prefixIcon: const Icon(Icons.place_outlined),
                      filled: true,
                      fillColor: TeritoryColors.background,
                      border: OutlineInputBorder(
                        borderRadius: BorderRadius.circular(14),
                      ),
                    ),
                  ),
                  const SizedBox(height: 16),
                  Row(
                    mainAxisAlignment: MainAxisAlignment.spaceBetween,
                    children: [
                      Text(
                        '4. Budget',
                        style: GoogleFonts.plusJakartaSans(
                          fontSize: 13.5,
                          fontWeight: FontWeight.w800,
                          color: TeritoryColors.textPrimary,
                        ),
                      ),
                      Row(
                        children: [
                          Text(
                            'Get Quotes',
                            style: GoogleFonts.plusJakartaSans(
                              fontSize: 12.5,
                              fontWeight: FontWeight.w700,
                              color: modeTheme.primaryDark,
                            ),
                          ),
                          Switch(
                            value: _openForQuotes,
                            activeTrackColor: modeTheme.primary,
                            onChanged: (v) =>
                                setState(() => _openForQuotes = v),
                          ),
                        ],
                      ),
                    ],
                  ),
                  if (!_openForQuotes) ...[
                    const SizedBox(height: 8),
                    Row(
                      children: [
                        Expanded(
                          child: TextFormField(
                            controller: _budgetMinCtrl,
                            keyboardType: TextInputType.number,
                            decoration: InputDecoration(
                              labelText: 'Min (₹)',
                              filled: true,
                              fillColor: TeritoryColors.background,
                              border: OutlineInputBorder(
                                borderRadius: BorderRadius.circular(14),
                              ),
                            ),
                          ),
                        ),
                        const SizedBox(width: 12),
                        Expanded(
                          child: TextFormField(
                            controller: _budgetMaxCtrl,
                            keyboardType: TextInputType.number,
                            decoration: InputDecoration(
                              labelText: 'Max (₹)',
                              filled: true,
                              fillColor: TeritoryColors.background,
                              border: OutlineInputBorder(
                                borderRadius: BorderRadius.circular(14),
                              ),
                            ),
                          ),
                        ),
                      ],
                    ),
                  ],
                  const SizedBox(height: 16),
                  Text(
                    '5. Timeline',
                    style: GoogleFonts.plusJakartaSans(
                      fontSize: 13.5,
                      fontWeight: FontWeight.w800,
                      color: TeritoryColors.textPrimary,
                    ),
                  ),
                  const SizedBox(height: 8),
                  Wrap(
                    spacing: 8,
                    children: [
                      for (final t in _timelines)
                        ChoiceChip(
                          label: Text(t),
                          selected: _timeline == t,
                          selectedColor: modeTheme.primaryLight,
                          labelStyle: GoogleFonts.plusJakartaSans(
                            fontSize: 12,
                            fontWeight: FontWeight.w700,
                            color: _timeline == t
                                ? modeTheme.primaryDark
                                : TeritoryColors.textSecondary,
                          ),
                          onSelected: (_) => setState(() => _timeline = t),
                        ),
                    ],
                  ),
                  const SizedBox(height: 16),
                  Text(
                    '6. Site Photos',
                    style: GoogleFonts.plusJakartaSans(
                      fontSize: 13.5,
                      fontWeight: FontWeight.w800,
                      color: TeritoryColors.textPrimary,
                    ),
                  ),
                  const SizedBox(height: 8),
                  Row(
                    children: [
                      OutlinedButton.icon(
                        onPressed: _uploadingPhoto
                            ? null
                            : () => _pickPhoto(ImageSource.gallery),
                        icon: const Icon(Icons.photo_library_outlined, size: 18),
                        label: const Text('Gallery'),
                      ),
                      const SizedBox(width: 10),
                      OutlinedButton.icon(
                        onPressed: _uploadingPhoto
                            ? null
                            : () => _pickPhoto(ImageSource.camera),
                        icon: const Icon(Icons.camera_alt_outlined, size: 18),
                        label: const Text('Camera'),
                      ),
                      if (_uploadingPhoto) ...[
                        const SizedBox(width: 12),
                        SizedBox(
                          width: 18,
                          height: 18,
                          child: CircularProgressIndicator(
                            strokeWidth: 2,
                            color: modeTheme.primary,
                          ),
                        ),
                      ],
                    ],
                  ),
                  if (_localPhotos.isNotEmpty || _uploadedPhotoUrls.isNotEmpty)
                    Padding(
                      padding: const EdgeInsets.only(top: 10),
                      child: SizedBox(
                        height: 76,
                        child: ListView.separated(
                          scrollDirection: Axis.horizontal,
                          itemCount: _localPhotos.length,
                          separatorBuilder: (_, _) => const SizedBox(width: 8),
                          itemBuilder: (ctx, i) {
                            return Stack(
                              children: [
                                ClipRRect(
                                  borderRadius: BorderRadius.circular(12),
                                  child: i < _uploadedPhotoUrls.length
                                      ? CachedNetworkImage(
                                          imageUrl: _uploadedPhotoUrls[i],
                                          width: 76,
                                          height: 76,
                                          fit: BoxFit.cover,
                                          placeholder: (_, _) => Image.file(
                                            _localPhotos[i],
                                            width: 76,
                                            height: 76,
                                            fit: BoxFit.cover,
                                          ),
                                          errorWidget: (_, _, _) => Image.file(
                                            _localPhotos[i],
                                            width: 76,
                                            height: 76,
                                            fit: BoxFit.cover,
                                          ),
                                        )
                                      : Image.file(
                                          _localPhotos[i],
                                          width: 76,
                                          height: 76,
                                          fit: BoxFit.cover,
                                        ),
                                ),
                                Positioned(
                                  top: 4,
                                  right: 4,
                                  child: GestureDetector(
                                    onTap: () {
                                      setState(() {
                                        _localPhotos.removeAt(i);
                                        if (i < _uploadedPhotoUrls.length) {
                                          _uploadedPhotoUrls.removeAt(i);
                                        }
                                      });
                                    },
                                    child: Container(
                                      padding: const EdgeInsets.all(2),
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
                  onPressed: (_submitting || _uploadingPhoto) ? null : _submit,
                  style: ElevatedButton.styleFrom(
                    backgroundColor: modeTheme.primary,
                    foregroundColor: Colors.white,
                    padding: const EdgeInsets.symmetric(vertical: 15),
                    shape: RoundedRectangleBorder(
                      borderRadius: BorderRadius.circular(16),
                    ),
                  ),
                  child: _submitting
                      ? const SizedBox(
                          width: 20,
                          height: 20,
                          child: CircularProgressIndicator(
                            strokeWidth: 2.2,
                            color: Colors.white,
                          ),
                        )
                      : Text(
                          'Publish Site Requirement',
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
