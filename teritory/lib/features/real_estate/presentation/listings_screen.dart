import 'package:cached_network_image/cached_network_image.dart';
import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:google_fonts/google_fonts.dart';
import 'package:url_launcher/url_launcher.dart';

import '../../../core/config/app_config.dart';
import '../../../core/services/api_service.dart';
import '../../../core/theme/mode_theme.dart';
import '../../../core/theme/teritory_theme.dart';
import '../../../core/widgets/mode_top_bar.dart';
import '../application/real_estate_provider.dart';
import '../data/real_estate_models.dart';
import '../data/real_estate_repository.dart';
import 'property_map_screen.dart';

class ListingsScreen extends ConsumerStatefulWidget {
  const ListingsScreen({super.key});

  @override
  ConsumerState<ListingsScreen> createState() => _ListingsScreenState();
}

class _ListingsScreenState extends ConsumerState<ListingsScreen> {
  final TextEditingController _searchCtrl = TextEditingController();
  final Set<String> _savingIds = {};

  @override
  void dispose() {
    _searchCtrl.dispose();
    super.dispose();
  }

  Future<void> _reload() async {
    await ref.read(propertyListingsProvider.notifier).refresh();
  }

  Future<void> _toggleSave(PropertyListing property) async {
    if (_savingIds.contains(property.id)) return;
    setState(() => _savingIds.add(property.id));
    try {
      await toggleSavePropertyAcrossProviders(ref, property);
    } on ApiException catch (e) {
      _toast(e.message, error: true);
    } catch (_) {
      _toast('Could not update saved status', error: true);
    } finally {
      if (mounted) setState(() => _savingIds.remove(property.id));
    }
  }

  Future<void> _contactOwner(PropertyListing property) async {
    final phone = property.ownerPhone.trim();
    if (phone.isEmpty) {
      PropertyDetailSheet.show(context, property: property);
      return;
    }
    try {
      await RealEstateRepository.instance.logInquiry(
        property.id,
        type: 'CALL',
      );
      ref.invalidate(propertyInquiriesProvider);
    } catch (_) {
      // Best-effort log
    }
    final uri = Uri(scheme: 'tel', path: phone);
    if (await canLaunchUrl(uri)) {
      await launchUrl(uri, mode: LaunchMode.externalApplication);
    } else if (mounted) {
      PropertyDetailSheet.show(context, property: property);
    }
  }

  void _toast(String msg, {bool error = false}) {
    if (!mounted) return;
    ScaffoldMessenger.of(context).showSnackBar(
      SnackBar(
        content: Text(msg),
        backgroundColor: error
            ? TeritoryColors.expiredRed
            : TeritoryModeTheme.realEstate.primary,
      ),
    );
  }

  @override
  Widget build(BuildContext context) {
    final modeTheme = TeritoryModeTheme.realEstate;
    final filter = ref.watch(listingsFilterProvider);
    final listingsAsync = ref.watch(propertyListingsProvider);

    return Scaffold(
      backgroundColor: TeritoryColors.background,
      appBar: AppBar(
        backgroundColor: Colors.white,
        surfaceTintColor: Colors.white,
        title: Row(
          children: [
            Icon(Icons.real_estate_agent_rounded, color: modeTheme.primary),
            const SizedBox(width: 8),
            Text(
              'Listings',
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
      body: Column(
        children: [
          // ── Search & Sort Bar ──
          Container(
            color: Colors.white,
            padding: const EdgeInsets.fromLTRB(16, 8, 16, 12),
            child: Column(
              children: [
                Row(
                  children: [
                    Expanded(
                      child: Container(
                        decoration: BoxDecoration(
                          color: TeritoryColors.surfaceContainer,
                          borderRadius: BorderRadius.circular(14),
                        ),
                        child: TextField(
                          controller: _searchCtrl,
                          onChanged: (q) => ref
                              .read(listingsFilterProvider.notifier)
                              .setSearchQuery(q),
                          style: GoogleFonts.plusJakartaSans(fontSize: 13.5),
                          decoration: InputDecoration(
                            hintText: 'Search locality, title, district…',
                            hintStyle: GoogleFonts.plusJakartaSans(
                              fontSize: 13,
                              color: TeritoryColors.textMuted,
                            ),
                            prefixIcon: Icon(
                              Icons.search_rounded,
                              color: modeTheme.primary,
                              size: 20,
                            ),
                            suffixIcon: filter.searchQuery.isNotEmpty
                                ? IconButton(
                                    icon: const Icon(
                                      Icons.close_rounded,
                                      size: 18,
                                    ),
                                    onPressed: () {
                                      _searchCtrl.clear();
                                      ref
                                          .read(listingsFilterProvider.notifier)
                                          .setSearchQuery('');
                                    },
                                  )
                                : null,
                            border: InputBorder.none,
                            contentPadding: const EdgeInsets.symmetric(
                              horizontal: 12,
                              vertical: 12,
                            ),
                          ),
                        ),
                      ),
                    ),
                    const SizedBox(width: 10),
                    Container(
                      padding: const EdgeInsets.symmetric(horizontal: 10),
                      decoration: BoxDecoration(
                        color: modeTheme.primaryLight,
                        borderRadius: BorderRadius.circular(14),
                        border: Border.all(
                          color: modeTheme.primary.withValues(alpha: 0.3),
                        ),
                      ),
                      child: DropdownButtonHideUnderline(
                        child: DropdownButton<PropertySortOption>(
                          value: filter.sortBy,
                          icon: Icon(
                            Icons.sort_rounded,
                            size: 18,
                            color: modeTheme.primaryDark,
                          ),
                          style: GoogleFonts.plusJakartaSans(
                            fontSize: 12,
                            fontWeight: FontWeight.w700,
                            color: modeTheme.primaryDark,
                          ),
                          onChanged: (val) {
                            if (val != null) {
                              ref
                                  .read(listingsFilterProvider.notifier)
                                  .setSort(val);
                            }
                          },
                          items: [
                            for (final opt in PropertySortOption.values)
                              DropdownMenuItem(
                                value: opt,
                                child: Text(opt.label),
                              ),
                          ],
                        ),
                      ),
                    ),
                  ],
                ),
                const SizedBox(height: 10),
                SizedBox(
                  height: 36,
                  child: ListView(
                    scrollDirection: Axis.horizontal,
                    children: [
                      _CategoryChip(
                        label: 'All',
                        icon: Icons.apps_rounded,
                        selected: filter.selectedType == null,
                        onTap: () => ref
                            .read(listingsFilterProvider.notifier)
                            .setType(null),
                      ),
                      for (final type in PropertyTypeOption.values)
                        _CategoryChip(
                          label: type.label,
                          icon: type.icon,
                          selected: filter.selectedType == type,
                          onTap: () => ref
                              .read(listingsFilterProvider.notifier)
                              .setType(
                                filter.selectedType == type ? null : type,
                              ),
                        ),
                    ],
                  ),
                ),
              ],
            ),
          ),

          // ── Listings Feed ──
          Expanded(
            child: RefreshIndicator(
              color: modeTheme.primary,
              onRefresh: _reload,
              child: listingsAsync.when(
                loading: () => ListView(
                  padding: const EdgeInsets.fromLTRB(16, 120, 16, 110),
                  children: [
                    Center(
                      child: CircularProgressIndicator(
                        color: modeTheme.primary,
                      ),
                    ),
                  ],
                ),
                error: (err, _) => ListView(
                  padding: const EdgeInsets.fromLTRB(24, 90, 24, 110),
                  children: [
                    Icon(
                      Icons.cloud_off_rounded,
                      size: 46,
                      color: modeTheme.primary.withValues(alpha: 0.7),
                    ),
                    const SizedBox(height: 12),
                    Text(
                      err is ApiException
                          ? err.message
                          : 'Could not load property listings',
                      textAlign: TextAlign.center,
                      style: GoogleFonts.plusJakartaSans(
                        fontSize: 14,
                        fontWeight: FontWeight.w600,
                        color: TeritoryColors.textSecondary,
                      ),
                    ),
                    const SizedBox(height: 14),
                    Center(
                      child: FilledButton.icon(
                        onPressed: _reload,
                        icon: const Icon(Icons.refresh_rounded),
                        label: const Text('Retry'),
                        style: FilledButton.styleFrom(
                          backgroundColor: modeTheme.primary,
                        ),
                      ),
                    ),
                  ],
                ),
                data: (items) {
                  if (items.isEmpty) {
                    return ListView(
                      padding: const EdgeInsets.fromLTRB(24, 90, 24, 110),
                      children: [
                        Icon(
                          Icons.home_work_outlined,
                          size: 52,
                          color: modeTheme.primary.withValues(alpha: 0.6),
                        ),
                        const SizedBox(height: 12),
                        Text(
                          'No matching properties found',
                          textAlign: TextAlign.center,
                          style: GoogleFonts.plusJakartaSans(
                            fontSize: 16,
                            fontWeight: FontWeight.w800,
                            color: TeritoryColors.textPrimary,
                          ),
                        ),
                        const SizedBox(height: 6),
                        Text(
                          'Try clearing your search or switching property category.',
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
                    padding: const EdgeInsets.fromLTRB(16, 12, 16, 110),
                    itemCount: items.length,
                    separatorBuilder: (_, _) => const SizedBox(height: 12),
                    itemBuilder: (_, index) {
                      final property = items[index];
                      return _PropertyFeedCard(
                        property: property,
                        isSaving: _savingIds.contains(property.id),
                        onTap: () => PropertyDetailSheet.show(
                          context,
                          property: property,
                        ),
                        onToggleSave: () => _toggleSave(property),
                        onContact: () => _contactOwner(property),
                      );
                    },
                  );
                },
              ),
            ),
          ),
        ],
      ),
    );
  }
}

class _CategoryChip extends StatelessWidget {
  final String label;
  final IconData icon;
  final bool selected;
  final VoidCallback onTap;

  const _CategoryChip({
    required this.label,
    required this.icon,
    required this.selected,
    required this.onTap,
  });

  @override
  Widget build(BuildContext context) {
    final modeTheme = TeritoryModeTheme.realEstate;
    return Padding(
      padding: const EdgeInsets.only(right: 8),
      child: FilterChip(
        avatar: Icon(
          icon,
          size: 15,
          color: selected ? Colors.white : modeTheme.primary,
        ),
        label: Text(label),
        selected: selected,
        showCheckmark: false,
        onSelected: (_) => onTap(),
        selectedColor: modeTheme.primary,
        backgroundColor: TeritoryColors.surfaceContainer,
        side: BorderSide(
          color: selected
              ? modeTheme.primary
              : TeritoryColors.border,
        ),
        labelStyle: GoogleFonts.plusJakartaSans(
          fontSize: 12,
          fontWeight: FontWeight.w700,
          color: selected ? Colors.white : TeritoryColors.textPrimary,
        ),
        shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(18)),
      ),
    );
  }
}

class _PropertyFeedCard extends StatelessWidget {
  final PropertyListing property;
  final bool isSaving;
  final VoidCallback onTap;
  final VoidCallback onToggleSave;
  final VoidCallback onContact;

  const _PropertyFeedCard({
    required this.property,
    required this.isSaving,
    required this.onTap,
    required this.onToggleSave,
    required this.onContact,
  });

  @override
  Widget build(BuildContext context) {
    final modeTheme = TeritoryModeTheme.realEstate;
    final photoUrl = property.photos.isNotEmpty
        ? AppConfig.resolveMediaUrl(property.photos.first)
        : '';

    return Material(
      color: Colors.white,
      borderRadius: BorderRadius.circular(20),
      child: InkWell(
        onTap: onTap,
        borderRadius: BorderRadius.circular(20),
        child: Container(
          decoration: BoxDecoration(
            borderRadius: BorderRadius.circular(20),
            border: Border.all(color: TeritoryColors.border),
            boxShadow: [
              BoxShadow(
                color: Colors.black.withValues(alpha: 0.04),
                blurRadius: 10,
                offset: const Offset(0, 3),
              ),
            ],
          ),
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              // Thumbnail
              ClipRRect(
                borderRadius: const BorderRadius.vertical(
                  top: Radius.circular(19),
                ),
                child: SizedBox(
                  height: 165,
                  width: double.infinity,
                  child: Stack(
                    children: [
                      if (photoUrl.isNotEmpty)
                        Positioned.fill(
                          child: CachedNetworkImage(
                            imageUrl: photoUrl,
                            fit: BoxFit.cover,
                            placeholder: (_, _) => Container(
                              color: modeTheme.primaryLight,
                              child: Center(
                                child: CircularProgressIndicator(
                                  color: modeTheme.primary,
                                ),
                              ),
                            ),
                            errorWidget: (_, _, _) =>
                                _CardPlaceholder(type: property.type),
                          ),
                        )
                      else
                        Positioned.fill(
                          child: _CardPlaceholder(type: property.type),
                        ),

                      Positioned(
                        top: 10,
                        left: 10,
                        child: Row(
                          children: [
                            Container(
                              padding: const EdgeInsets.symmetric(
                                horizontal: 9,
                                vertical: 4,
                              ),
                              decoration: BoxDecoration(
                                color: Colors.black.withValues(alpha: 0.65),
                                borderRadius: BorderRadius.circular(12),
                              ),
                              child: Row(
                                mainAxisSize: MainAxisSize.min,
                                children: [
                                  Icon(
                                    property.type.icon,
                                    size: 13,
                                    color: Colors.white,
                                  ),
                                  const SizedBox(width: 4),
                                  Text(
                                    property.type.label,
                                    style: GoogleFonts.plusJakartaSans(
                                      fontSize: 11,
                                      fontWeight: FontWeight.w700,
                                      color: Colors.white,
                                    ),
                                  ),
                                ],
                              ),
                            ),
                            if (property.isSold) ...[
                              const SizedBox(width: 6),
                              Container(
                                padding: const EdgeInsets.symmetric(
                                  horizontal: 8,
                                  vertical: 4,
                                ),
                                decoration: BoxDecoration(
                                  color: TeritoryColors.expiredRed,
                                  borderRadius: BorderRadius.circular(12),
                                ),
                                child: Text(
                                  'SOLD',
                                  style: GoogleFonts.plusJakartaSans(
                                    fontSize: 11,
                                    fontWeight: FontWeight.w800,
                                    color: Colors.white,
                                  ),
                                ),
                              ),
                            ],
                          ],
                        ),
                      ),

                      // Heart Bookmark
                      Positioned(
                        top: 8,
                        right: 8,
                        child: Material(
                          color: Colors.white.withValues(alpha: 0.92),
                          shape: const CircleBorder(),
                          child: InkWell(
                            onTap: onToggleSave,
                            customBorder: const CircleBorder(),
                            child: Padding(
                              padding: const EdgeInsets.all(8),
                              child: isSaving
                                  ? SizedBox(
                                      width: 18,
                                      height: 18,
                                      child: CircularProgressIndicator(
                                        strokeWidth: 2,
                                        color: modeTheme.primary,
                                      ),
                                    )
                                  : Icon(
                                      property.isSaved
                                          ? Icons.favorite_rounded
                                          : Icons.favorite_border_rounded,
                                      size: 19,
                                      color: property.isSaved
                                          ? TeritoryColors.expiredRed
                                          : TeritoryColors.textPrimary,
                                    ),
                            ),
                          ),
                        ),
                      ),

                      if (property.boundary.length >= 3)
                        Positioned(
                          bottom: 8,
                          left: 10,
                          child: Container(
                            padding: const EdgeInsets.symmetric(
                              horizontal: 8,
                              vertical: 4,
                            ),
                            decoration: BoxDecoration(
                              color: modeTheme.primary.withValues(alpha: 0.9),
                              borderRadius: BorderRadius.circular(10),
                            ),
                            child: Row(
                              mainAxisSize: MainAxisSize.min,
                              children: [
                                const Icon(
                                  Icons.pentagon_outlined,
                                  size: 12,
                                  color: Colors.white,
                                ),
                                const SizedBox(width: 4),
                                Text(
                                  'Boundary Mapped',
                                  style: GoogleFonts.plusJakartaSans(
                                    fontSize: 10.5,
                                    fontWeight: FontWeight.w700,
                                    color: Colors.white,
                                  ),
                                ),
                              ],
                            ),
                          ),
                        ),
                    ],
                  ),
                ),
              ),

              Padding(
                padding: const EdgeInsets.all(14),
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Row(
                      children: [
                        Text(
                          property.formattedPrice,
                          style: GoogleFonts.plusJakartaSans(
                            fontSize: 19,
                            fontWeight: FontWeight.w900,
                            color: modeTheme.primaryDark,
                          ),
                        ),
                        const SizedBox(width: 8),
                        Container(
                          padding: const EdgeInsets.symmetric(
                            horizontal: 8,
                            vertical: 3,
                          ),
                          decoration: BoxDecoration(
                            color: modeTheme.primaryLight,
                            borderRadius: BorderRadius.circular(8),
                          ),
                          child: Text(
                            property.formattedArea,
                            style: GoogleFonts.plusJakartaSans(
                              fontSize: 11.5,
                              fontWeight: FontWeight.w700,
                              color: modeTheme.primaryDark,
                            ),
                          ),
                        ),
                        const Spacer(),
                        if (property.distanceKm != null)
                          Text(
                            '${property.distanceKm!.toStringAsFixed(1)} km',
                            style: GoogleFonts.plusJakartaSans(
                              fontSize: 12,
                              fontWeight: FontWeight.w700,
                              color: TeritoryColors.textSecondary,
                            ),
                          ),
                      ],
                    ),
                    const SizedBox(height: 6),
                    Text(
                      property.title,
                      maxLines: 1,
                      overflow: TextOverflow.ellipsis,
                      style: GoogleFonts.plusJakartaSans(
                        fontSize: 15.5,
                        fontWeight: FontWeight.w800,
                        color: TeritoryColors.textPrimary,
                      ),
                    ),
                    const SizedBox(height: 4),
                    Row(
                      children: [
                        Icon(
                          Icons.location_on_rounded,
                          size: 14,
                          color: modeTheme.primary,
                        ),
                        const SizedBox(width: 4),
                        Expanded(
                          child: Text(
                            property.locationLabel,
                            maxLines: 1,
                            overflow: TextOverflow.ellipsis,
                            style: GoogleFonts.plusJakartaSans(
                              fontSize: 12.5,
                              color: TeritoryColors.textSecondary,
                            ),
                          ),
                        ),
                      ],
                    ),
                    const SizedBox(height: 10),
                    Row(
                      children: [
                        _MiniUtilityIcon(
                          icon: Icons.add_road_rounded,
                          active: property.roadAccess,
                          tooltip: 'Road Access',
                        ),
                        const SizedBox(width: 6),
                        _MiniUtilityIcon(
                          icon: Icons.water_drop_rounded,
                          active: property.water,
                          tooltip: 'Water',
                        ),
                        const SizedBox(width: 6),
                        _MiniUtilityIcon(
                          icon: Icons.bolt_rounded,
                          active: property.electricity,
                          tooltip: 'Electricity',
                        ),
                        const Spacer(),
                        FilledButton.tonalIcon(
                          onPressed: onContact,
                          icon: const Icon(Icons.call_rounded, size: 16),
                          label: const Text('Contact'),
                          style: FilledButton.styleFrom(
                            backgroundColor: modeTheme.primaryLight,
                            foregroundColor: modeTheme.primaryDark,
                            padding: const EdgeInsets.symmetric(
                              horizontal: 14,
                              vertical: 8,
                            ),
                            visualDensity: VisualDensity.compact,
                            textStyle: GoogleFonts.plusJakartaSans(
                              fontSize: 12.5,
                              fontWeight: FontWeight.w700,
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
        ),
      ),
    );
  }
}

class _CardPlaceholder extends StatelessWidget {
  final PropertyTypeOption type;
  const _CardPlaceholder({required this.type});

  @override
  Widget build(BuildContext context) {
    final modeTheme = TeritoryModeTheme.realEstate;
    return Container(
      decoration: BoxDecoration(
        gradient: LinearGradient(
          begin: Alignment.topLeft,
          end: Alignment.bottomRight,
          colors: [modeTheme.primaryDark, modeTheme.primary],
        ),
      ),
      child: Center(
        child: Icon(
          type.icon,
          size: 40,
          color: Colors.white.withValues(alpha: 0.9),
        ),
      ),
    );
  }
}

class _MiniUtilityIcon extends StatelessWidget {
  final IconData icon;
  final bool active;
  final String tooltip;

  const _MiniUtilityIcon({
    required this.icon,
    required this.active,
    required this.tooltip,
  });

  @override
  Widget build(BuildContext context) {
    final modeTheme = TeritoryModeTheme.realEstate;
    return Tooltip(
      message: tooltip,
      child: Container(
        padding: const EdgeInsets.all(6),
        decoration: BoxDecoration(
          color: active
              ? modeTheme.primaryLight
              : TeritoryColors.surfaceContainer,
          borderRadius: BorderRadius.circular(8),
        ),
        child: Icon(
          icon,
          size: 15,
          color: active ? modeTheme.primaryDark : TeritoryColors.textMuted,
        ),
      ),
    );
  }
}
