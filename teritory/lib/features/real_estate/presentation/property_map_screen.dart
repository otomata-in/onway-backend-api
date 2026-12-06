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

import '../../../core/config/app_config.dart';
import '../../../core/providers/app_mode_provider.dart';
import '../../../core/providers/location_provider.dart';
import '../../../core/services/api_service.dart';
import '../../../core/services/location_service.dart';
import '../../../core/theme/mode_theme.dart';
import '../../../core/theme/teritory_theme.dart';
import '../../../core/widgets/mode_top_bar.dart';
import '../application/real_estate_provider.dart';
import '../data/real_estate_models.dart';
import '../data/real_estate_repository.dart';

class PropertyMapScreen extends ConsumerStatefulWidget {
  const PropertyMapScreen({super.key});

  @override
  ConsumerState<PropertyMapScreen> createState() => _PropertyMapScreenState();
}

class _PropertyMapScreenState extends ConsumerState<PropertyMapScreen> {
  late final MapController _mapController;
  final TextEditingController _searchController = TextEditingController();
  final _modeTheme = TeritoryModeTheme.realEstate;

  bool _isMapReady = false;
  bool _showSearchBar = false;
  String? _selectedPropertyId;

  @override
  void initState() {
    super.initState();
    _mapController = MapController();
  }

  @override
  void dispose() {
    _searchController.dispose();
    _mapController.dispose();
    super.dispose();
  }

  void _recenterToUser() {
    HapticFeedback.lightImpact();
    ref.read(propertyMapFilterProvider.notifier).setCustomCenter(null);
    final loc =
        ref.read(mapLocationProvider).valueOrNull ?? MapLocation.fallback;
    if (_isMapReady) {
      _mapController.move(loc.coordinates, 14.2);
    }
  }

  void _openPropertyDetail(PropertyListing property) {
    HapticFeedback.selectionClick();
    setState(() => _selectedPropertyId = property.id);
    if (_isMapReady) {
      _mapController.move(
        property.center,
        _mapController.camera.zoom < 14.5 ? 15.0 : _mapController.camera.zoom,
      );
    }
    PropertyDetailSheet.show(
      context,
      property: property,
      onFocusOnMap: () {
        if (_isMapReady) {
          _mapController.move(property.center, 16.0);
        }
      },
    );
  }

  Future<void> _openListPropertySheet(LatLng initialCenter) async {
    HapticFeedback.mediumImpact();
    final created = await ListPropertySheet.show(
      context,
      initialCenter: initialCenter,
    );
    if (!mounted || created == null) return;
    setState(() => _selectedPropertyId = created.id);
    if (_isMapReady) {
      _mapController.move(created.center, 15.5);
    }
    ScaffoldMessenger.of(context).showSnackBar(
      SnackBar(
        content: Text('Listed "${created.title}" on Teritory Real Estate'),
        backgroundColor: _modeTheme.primary,
      ),
    );
  }

  void _openRadiusAndBudgetSheet(PropertyMapFilterState filter) {
    showModalBottomSheet<void>(
      context: context,
      backgroundColor: Colors.transparent,
      isScrollControlled: true,
      builder: (ctx) => _MapFilterOptionsSheet(
        initialRadiusKm: filter.radiusKm,
        initialBudget: filter.budgetRange,
        onApply: (radius, budget) {
          final notifier = ref.read(propertyMapFilterProvider.notifier);
          notifier.setRadiusKm(radius);
          notifier.setBudgetRange(budget);
        },
      ),
    );
  }

  @override
  Widget build(BuildContext context) {
    final locationAsync = ref.watch(mapLocationProvider);
    final location = locationAsync.valueOrNull ?? MapLocation.fallback;
    final filter = ref.watch(propertyMapFilterProvider);
    final propertiesAsync = ref.watch(nearbyPropertiesProvider);
    final properties = propertiesAsync.valueOrNull ?? const <PropertyListing>[];
    final mapCenter = filter.customCenter ?? location.coordinates;

    final polygons = <Polygon<String>>[
      for (final p in properties)
        if (p.boundary.length >= 3)
          Polygon<String>(
            points: p.boundary,
            hitValue: p.id,
            color: _polygonFillColor(p),
            borderColor: _polygonBorderColor(p),
            borderStrokeWidth: _selectedPropertyId == p.id ? 3.2 : 2.2,
          ),
    ];

    final markers = <Marker>[
      if (location.isDeviceLocation)
        Marker(
          point: location.coordinates,
          width: 24,
          height: 24,
          child: Container(
            decoration: BoxDecoration(
              shape: BoxShape.circle,
              color: _modeTheme.primary.withValues(alpha: 0.22),
            ),
            child: Center(
              child: Container(
                width: 12,
                height: 12,
                decoration: BoxDecoration(
                  shape: BoxShape.circle,
                  color: _modeTheme.primary,
                  border: Border.all(color: Colors.white, width: 2.2),
                ),
              ),
            ),
          ),
        ),
      for (final p in properties)
        Marker(
          point: p.center,
          width: 108,
          height: 40,
          alignment: Alignment.bottomCenter,
          child: _PriceTagMarker(
            property: p,
            isSelected: _selectedPropertyId == p.id,
            onTap: () => _openPropertyDetail(p),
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
              initialCenter: mapCenter,
              initialZoom: 14.0,
              onMapReady: () => _isMapReady = true,
              onTap: (_, _) {
                if (_selectedPropertyId != null) {
                  setState(() => _selectedPropertyId = null);
                }
              },
            ),
            children: [
              TileLayer(
                urlTemplate: 'https://tile.openstreetmap.org/{z}/{x}/{y}.png',
                userAgentPackageName: 'com.teritory.app',
              ),
              if (polygons.isNotEmpty) PolygonLayer(polygons: polygons),
              MarkerLayer(markers: markers),
            ],
          ),

          // ── Top Bar + Search + Filters ──
          SafeArea(
            child: Padding(
              padding: const EdgeInsets.symmetric(horizontal: 16, vertical: 8),
              child: Column(
                mainAxisSize: MainAxisSize.min,
                children: [
                  ModeTopBar(
                    mode: TeritoryMode.realEstate,
                    searchTooltip: 'Search properties',
                    onSearchTap: () {
                      setState(() {
                        _showSearchBar = !_showSearchBar;
                        if (!_showSearchBar &&
                            _searchController.text.isNotEmpty) {
                          _searchController.clear();
                          ref
                              .read(propertyMapFilterProvider.notifier)
                              .setSearchQuery('');
                        }
                      });
                    },
                  ),
                  if (_showSearchBar) ...[
                    const SizedBox(height: 8),
                    _MapSearchField(
                      controller: _searchController,
                      accent: _modeTheme.primary,
                      onChanged: (q) => ref
                          .read(propertyMapFilterProvider.notifier)
                          .setSearchQuery(q),
                      onClear: () {
                        _searchController.clear();
                        ref
                            .read(propertyMapFilterProvider.notifier)
                            .setSearchQuery('');
                      },
                    ),
                  ],
                  const SizedBox(height: 10),
                  SizedBox(
                    height: 38,
                    child: ListView(
                      scrollDirection: Axis.horizontal,
                      children: [
                        // Radius pill
                        Padding(
                          padding: const EdgeInsets.only(right: 8),
                          child: ActionChip(
                            avatar: Icon(
                              Icons.radar_rounded,
                              size: 16,
                              color: _modeTheme.primary,
                            ),
                            label: Text('${filter.radiusKm.round()} km'),
                            onPressed: () => _openRadiusAndBudgetSheet(filter),
                            backgroundColor: Colors.white,
                            side: BorderSide(
                              color: _modeTheme.primary.withValues(alpha: 0.35),
                            ),
                            labelStyle: GoogleFonts.plusJakartaSans(
                              fontSize: 12,
                              fontWeight: FontWeight.w700,
                              color: _modeTheme.primaryDark,
                            ),
                            shape: RoundedRectangleBorder(
                              borderRadius: BorderRadius.circular(20),
                            ),
                          ),
                        ),
                        // Budget filter chip
                        Padding(
                          padding: const EdgeInsets.only(right: 8),
                          child: FilterChip(
                            avatar: Icon(
                              Icons.currency_rupee_rounded,
                              size: 15,
                              color: filter.budgetRange !=
                                      PropertyBudgetRange.all
                                  ? Colors.white
                                  : _modeTheme.primary,
                            ),
                            label: Text(
                              filter.budgetRange == PropertyBudgetRange.all
                                  ? 'Budget'
                                  : filter.budgetRange.label,
                            ),
                            selected:
                                filter.budgetRange != PropertyBudgetRange.all,
                            showCheckmark: false,
                            onSelected: (_) =>
                                _openRadiusAndBudgetSheet(filter),
                            selectedColor: _modeTheme.primary,
                            backgroundColor: Colors.white,
                            side: BorderSide(
                              color: _modeTheme.primary.withValues(alpha: 0.3),
                            ),
                            labelStyle: GoogleFonts.plusJakartaSans(
                              fontSize: 12,
                              fontWeight: FontWeight.w700,
                              color: filter.budgetRange !=
                                      PropertyBudgetRange.all
                                  ? Colors.white
                                  : TeritoryColors.textPrimary,
                            ),
                            shape: RoundedRectangleBorder(
                              borderRadius: BorderRadius.circular(20),
                            ),
                          ),
                        ),
                        // Type "All"
                        _buildTypeChip(
                          label: 'All',
                          icon: Icons.layers_rounded,
                          selected: filter.selectedType == null,
                          onTap: () => ref
                              .read(propertyMapFilterProvider.notifier)
                              .setType(null),
                        ),
                        for (final type in PropertyTypeOption.values)
                          _buildTypeChip(
                            label: type.label,
                            icon: type.icon,
                            selected: filter.selectedType == type,
                            onTap: () => ref
                                .read(propertyMapFilterProvider.notifier)
                                .setType(
                                  filter.selectedType == type ? null : type,
                                ),
                          ),
                      ],
                    ),
                  ),
                  const SizedBox(height: 8),
                  _buildMapStatusBanner(propertiesAsync, filter),
                ],
              ),
            ),
          ),

          // ── Recenter Button ──
          Positioned(
            bottom: MediaQuery.of(context).padding.bottom + 166,
            right: 16,
            child: Material(
              color: Colors.white,
              shape: const CircleBorder(),
              elevation: 4,
              shadowColor: Colors.black.withValues(alpha: 0.18),
              child: InkWell(
                onTap: _recenterToUser,
                customBorder: const CircleBorder(),
                child: SizedBox(
                  width: 46,
                  height: 46,
                  child: Icon(
                    Icons.my_location_rounded,
                    color: _modeTheme.primary,
                    size: 22,
                  ),
                ),
              ),
            ),
          ),

          // ── List Property FAB ──
          Positioned(
            bottom: MediaQuery.of(context).padding.bottom + 100,
            right: 16,
            child: FloatingActionButton.extended(
              heroTag: 'list_property',
              onPressed: () {
                final center = _isMapReady
                    ? _mapController.camera.center
                    : mapCenter;
                _openListPropertySheet(center);
              },
              backgroundColor: _modeTheme.primary,
              foregroundColor: Colors.white,
              icon: const Icon(Icons.add_home_rounded),
              label: Text(
                'List Property',
                style: GoogleFonts.plusJakartaSans(fontWeight: FontWeight.w700),
              ),
            ),
          ),
        ],
      ),
    );
  }

  Color _polygonFillColor(PropertyListing p) {
    if (p.isSold) {
      return const Color(0xFF64748B).withValues(alpha: 0.14);
    }
    return _selectedPropertyId == p.id
        ? _modeTheme.primary.withValues(alpha: 0.30)
        : _modeTheme.primary.withValues(alpha: 0.18);
  }

  Color _polygonBorderColor(PropertyListing p) {
    if (p.isSold) return const Color(0xFF64748B);
    return _selectedPropertyId == p.id
        ? _modeTheme.primaryDark
        : _modeTheme.primary;
  }

  Widget _buildTypeChip({
    required String label,
    required IconData icon,
    required bool selected,
    required VoidCallback onTap,
  }) {
    return Padding(
      padding: const EdgeInsets.only(right: 8),
      child: FilterChip(
        avatar: Icon(
          icon,
          size: 15,
          color: selected ? Colors.white : _modeTheme.primary,
        ),
        label: Text(label),
        selected: selected,
        showCheckmark: false,
        onSelected: (_) => onTap(),
        selectedColor: _modeTheme.primary,
        backgroundColor: Colors.white,
        side: BorderSide(color: _modeTheme.primary.withValues(alpha: 0.3)),
        labelStyle: GoogleFonts.plusJakartaSans(
          fontSize: 12,
          fontWeight: FontWeight.w600,
          color: selected ? Colors.white : TeritoryColors.textPrimary,
        ),
        shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(20)),
      ),
    );
  }

  Widget _buildMapStatusBanner(
    AsyncValue<List<PropertyListing>> propertiesAsync,
    PropertyMapFilterState filter,
  ) {
    if (propertiesAsync.isLoading && !propertiesAsync.hasValue) {
      return Align(
        alignment: Alignment.centerLeft,
        child: _StatusPill(
          icon: SizedBox(
            width: 12,
            height: 12,
            child: CircularProgressIndicator(
              strokeWidth: 2,
              color: _modeTheme.primary,
            ),
          ),
          text: 'Scanning properties within ${filter.radiusKm.round()} km…',
        ),
      );
    }

    if (propertiesAsync.hasError) {
      final err = propertiesAsync.error;
      final msg = err is ApiException
          ? err.message
          : 'Could not load nearby properties';
      return Align(
        alignment: Alignment.centerLeft,
        child: _StatusPill(
          icon: const Icon(
            Icons.error_outline_rounded,
            size: 15,
            color: TeritoryColors.expiredRed,
          ),
          text: msg,
          actionLabel: 'Retry',
          onAction: () => ref.read(nearbyPropertiesProvider.notifier).refresh(),
        ),
      );
    }

    final count = propertiesAsync.valueOrNull?.length ?? 0;
    return Align(
      alignment: Alignment.centerLeft,
      child: _StatusPill(
        icon: Icon(
          Icons.home_work_rounded,
          size: 14,
          color: _modeTheme.primary,
        ),
        text: count == 1
            ? '1 property within ${filter.radiusKm.round()} km'
            : '$count properties within ${filter.radiusKm.round()} km',
        actionLabel: 'Refresh',
        onAction: () => ref.read(nearbyPropertiesProvider.notifier).refresh(),
      ),
    );
  }
}

class _StatusPill extends StatelessWidget {
  final Widget icon;
  final String text;
  final String? actionLabel;
  final VoidCallback? onAction;

  const _StatusPill({
    required this.icon,
    required this.text,
    this.actionLabel,
    this.onAction,
  });

  @override
  Widget build(BuildContext context) {
    return Container(
      padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 6),
      decoration: BoxDecoration(
        color: Colors.white.withValues(alpha: 0.94),
        borderRadius: BorderRadius.circular(16),
        boxShadow: [
          BoxShadow(
            color: Colors.black.withValues(alpha: 0.08),
            blurRadius: 8,
            offset: const Offset(0, 2),
          ),
        ],
      ),
      child: Row(
        mainAxisSize: MainAxisSize.min,
        children: [
          icon,
          const SizedBox(width: 6),
          Flexible(
            child: Text(
              text,
              maxLines: 1,
              overflow: TextOverflow.ellipsis,
              style: GoogleFonts.plusJakartaSans(
                fontSize: 11.5,
                fontWeight: FontWeight.w600,
                color: TeritoryColors.textPrimary,
              ),
            ),
          ),
          if (actionLabel != null && onAction != null) ...[
            const SizedBox(width: 8),
            InkWell(
              onTap: onAction,
              child: Text(
                actionLabel!,
                style: GoogleFonts.plusJakartaSans(
                  fontSize: 11.5,
                  fontWeight: FontWeight.w800,
                  color: TeritoryModeTheme.realEstate.primary,
                ),
              ),
            ),
          ],
        ],
      ),
    );
  }
}

class _MapSearchField extends StatelessWidget {
  final TextEditingController controller;
  final Color accent;
  final ValueChanged<String> onChanged;
  final VoidCallback onClear;

  const _MapSearchField({
    required this.controller,
    required this.accent,
    required this.onChanged,
    required this.onClear,
  });

  @override
  Widget build(BuildContext context) {
    return Container(
      decoration: BoxDecoration(
        color: Colors.white,
        borderRadius: BorderRadius.circular(16),
        boxShadow: [
          BoxShadow(
            color: Colors.black.withValues(alpha: 0.1),
            blurRadius: 12,
            offset: const Offset(0, 3),
          ),
        ],
      ),
      child: TextField(
        controller: controller,
        onChanged: onChanged,
        style: GoogleFonts.plusJakartaSans(fontSize: 13.5),
        decoration: InputDecoration(
          hintText: 'Search locality, district, or property title…',
          hintStyle: GoogleFonts.plusJakartaSans(
            fontSize: 13,
            color: TeritoryColors.textMuted,
          ),
          prefixIcon: Icon(Icons.search_rounded, color: accent, size: 20),
          suffixIcon: IconButton(
            icon: const Icon(Icons.close_rounded, size: 18),
            onPressed: onClear,
          ),
          border: InputBorder.none,
          contentPadding: const EdgeInsets.symmetric(
            horizontal: 14,
            vertical: 12,
          ),
        ),
      ),
    );
  }
}

class _PriceTagMarker extends StatelessWidget {
  final PropertyListing property;
  final bool isSelected;
  final VoidCallback onTap;

  const _PriceTagMarker({
    required this.property,
    required this.isSelected,
    required this.onTap,
  });

  @override
  Widget build(BuildContext context) {
    final modeTheme = TeritoryModeTheme.realEstate;
    final bgColor = property.isSold
        ? const Color(0xFF475569)
        : (isSelected ? modeTheme.primaryDark : modeTheme.primary);

    return GestureDetector(
      onTap: onTap,
      child: Column(
        mainAxisSize: MainAxisSize.min,
        children: [
          AnimatedContainer(
            duration: const Duration(milliseconds: 180),
            padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 4),
            decoration: BoxDecoration(
              color: isSelected ? Colors.white : bgColor,
              borderRadius: BorderRadius.circular(14),
              border: Border.all(
                color: isSelected ? modeTheme.primaryDark : Colors.white,
                width: 1.8,
              ),
              boxShadow: [
                BoxShadow(
                  color: Colors.black.withValues(alpha: 0.25),
                  blurRadius: 6,
                  offset: const Offset(0, 2),
                ),
              ],
            ),
            child: Row(
              mainAxisSize: MainAxisSize.min,
              children: [
                Icon(
                  property.type.icon,
                  size: 12,
                  color: isSelected ? modeTheme.primaryDark : Colors.white,
                ),
                const SizedBox(width: 4),
                Flexible(
                  child: Text(
                    property.isSold ? 'SOLD' : property.compactPrice,
                    maxLines: 1,
                    overflow: TextOverflow.ellipsis,
                    style: GoogleFonts.plusJakartaSans(
                      fontSize: 11,
                      fontWeight: FontWeight.w800,
                      color: isSelected ? modeTheme.primaryDark : Colors.white,
                    ),
                  ),
                ),
              ],
            ),
          ),
          Container(
            width: 6,
            height: 6,
            decoration: BoxDecoration(
              color: isSelected ? modeTheme.primaryDark : bgColor,
              shape: BoxShape.circle,
              border: Border.all(color: Colors.white, width: 1),
            ),
          ),
        ],
      ),
    );
  }
}

class _MapFilterOptionsSheet extends StatefulWidget {
  final double initialRadiusKm;
  final PropertyBudgetRange initialBudget;
  final void Function(double radiusKm, PropertyBudgetRange budget) onApply;

  const _MapFilterOptionsSheet({
    required this.initialRadiusKm,
    required this.initialBudget,
    required this.onApply,
  });

  @override
  State<_MapFilterOptionsSheet> createState() => _MapFilterOptionsSheetState();
}

class _MapFilterOptionsSheetState extends State<_MapFilterOptionsSheet> {
  late double _radiusKm;
  late PropertyBudgetRange _budget;

  @override
  void initState() {
    super.initState();
    _radiusKm = widget.initialRadiusKm;
    _budget = widget.initialBudget;
  }

  @override
  Widget build(BuildContext context) {
    final modeTheme = TeritoryModeTheme.realEstate;

    return Container(
      decoration: const BoxDecoration(
        color: Colors.white,
        borderRadius: BorderRadius.vertical(top: Radius.circular(24)),
      ),
      padding: EdgeInsets.fromLTRB(
        20,
        12,
        20,
        MediaQuery.of(context).padding.bottom + 20,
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
                color: const Color(0xFFCBD5E1),
                borderRadius: BorderRadius.circular(2),
              ),
            ),
          ),
          const SizedBox(height: 16),
          Row(
            children: [
              Text(
                'Search Radius & Budget',
                style: GoogleFonts.plusJakartaSans(
                  fontSize: 17,
                  fontWeight: FontWeight.w800,
                  color: TeritoryColors.textPrimary,
                ),
              ),
              const Spacer(),
              TextButton(
                onPressed: () {
                  setState(() {
                    _radiusKm = 15;
                    _budget = PropertyBudgetRange.all;
                  });
                },
                child: Text(
                  'Reset',
                  style: GoogleFonts.plusJakartaSans(
                    fontWeight: FontWeight.w700,
                    color: modeTheme.primary,
                  ),
                ),
              ),
            ],
          ),
          const SizedBox(height: 8),
          Row(
            children: [
              Text(
                'Radius',
                style: GoogleFonts.plusJakartaSans(
                  fontSize: 13,
                  fontWeight: FontWeight.w700,
                  color: TeritoryColors.textSecondary,
                ),
              ),
              const Spacer(),
              Container(
                padding: const EdgeInsets.symmetric(
                  horizontal: 10,
                  vertical: 4,
                ),
                decoration: BoxDecoration(
                  color: modeTheme.primaryLight,
                  borderRadius: BorderRadius.circular(12),
                ),
                child: Text(
                  '${_radiusKm.round()} km',
                  style: GoogleFonts.plusJakartaSans(
                    fontSize: 12.5,
                    fontWeight: FontWeight.w800,
                    color: modeTheme.primaryDark,
                  ),
                ),
              ),
            ],
          ),
          Slider(
            value: _radiusKm,
            min: 1,
            max: 50,
            divisions: 49,
            activeColor: modeTheme.primary,
            onChanged: (val) => setState(() => _radiusKm = val),
          ),
          Wrap(
            spacing: 8,
            runSpacing: 6,
            children: [
              for (final preset in [1.0, 5.0, 10.0, 15.0, 25.0, 50.0])
                ChoiceChip(
                  label: Text('${preset.round()} km'),
                  selected: _radiusKm.round() == preset.round(),
                  selectedColor: modeTheme.primaryLight,
                  labelStyle: GoogleFonts.plusJakartaSans(
                    fontSize: 12,
                    fontWeight: FontWeight.w700,
                    color: _radiusKm.round() == preset.round()
                        ? modeTheme.primaryDark
                        : TeritoryColors.textSecondary,
                  ),
                  onSelected: (_) => setState(() => _radiusKm = preset),
                ),
            ],
          ),
          const SizedBox(height: 18),
          Text(
            'Budget Range',
            style: GoogleFonts.plusJakartaSans(
              fontSize: 13,
              fontWeight: FontWeight.w700,
              color: TeritoryColors.textSecondary,
            ),
          ),
          const SizedBox(height: 10),
          Wrap(
            spacing: 8,
            runSpacing: 8,
            children: [
              for (final b in PropertyBudgetRange.values)
                ChoiceChip(
                  label: Text(b.label),
                  selected: _budget == b,
                  selectedColor: modeTheme.primary,
                  labelStyle: GoogleFonts.plusJakartaSans(
                    fontSize: 12,
                    fontWeight: FontWeight.w700,
                    color:
                        _budget == b ? Colors.white : TeritoryColors.textPrimary,
                  ),
                  onSelected: (_) => setState(() => _budget = b),
                ),
            ],
          ),
          const SizedBox(height: 20),
          SizedBox(
            width: double.infinity,
            child: FilledButton(
              onPressed: () {
                widget.onApply(_radiusKm, _budget);
                Navigator.of(context).pop();
              },
              style: FilledButton.styleFrom(
                backgroundColor: modeTheme.primary,
                padding: const EdgeInsets.symmetric(vertical: 14),
                shape: RoundedRectangleBorder(
                  borderRadius: BorderRadius.circular(14),
                ),
              ),
              child: Text(
                'Apply Filters',
                style: GoogleFonts.plusJakartaSans(
                  fontSize: 14,
                  fontWeight: FontWeight.w700,
                ),
              ),
            ),
          ),
        ],
      ),
    );
  }
}

// ─── Property Detail Bottom Sheet ────────────────────────────────────────────

class PropertyDetailSheet extends ConsumerStatefulWidget {
  final PropertyListing property;
  final VoidCallback? onFocusOnMap;

  const PropertyDetailSheet({
    super.key,
    required this.property,
    this.onFocusOnMap,
  });

  static Future<void> show(
    BuildContext context, {
    required PropertyListing property,
    VoidCallback? onFocusOnMap,
  }) {
    return showModalBottomSheet<void>(
      context: context,
      isScrollControlled: true,
      backgroundColor: Colors.transparent,
      builder: (_) => PropertyDetailSheet(
        property: property,
        onFocusOnMap: onFocusOnMap,
      ),
    );
  }

  @override
  ConsumerState<PropertyDetailSheet> createState() =>
      _PropertyDetailSheetState();
}

class _PropertyDetailSheetState extends ConsumerState<PropertyDetailSheet> {
  final PageController _pageController = PageController();
  late PropertyListing _property;
  int _photoIndex = 0;
  bool _togglingSave = false;
  bool _loggingInquiry = false;

  @override
  void initState() {
    super.initState();
    _property = widget.property;
    _loadFreshDetail();
  }

  @override
  void dispose() {
    _pageController.dispose();
    super.dispose();
  }

  Future<void> _loadFreshDetail() async {
    if (_property.id.isEmpty) return;
    try {
      final fresh = await RealEstateRepository.instance.fetchPropertyDetail(
        _property.id,
      );
      if (mounted) {
        setState(() => _property = fresh);
      }
    } catch (_) {
      // Keep the passed snapshot if detail fetch fails offline.
    }
  }

  Future<void> _toggleSave() async {
    if (_togglingSave) return;
    setState(() => _togglingSave = true);
    try {
      final saved = await toggleSavePropertyAcrossProviders(ref, _property);
      if (!mounted) return;
      setState(() => _property = _property.copyWith(isSaved: saved));
    } on ApiException catch (e) {
      _toast(e.message, error: true);
    } catch (_) {
      _toast('Could not update saved property', error: true);
    } finally {
      if (mounted) setState(() => _togglingSave = false);
    }
  }

  Future<void> _callOwner() async {
    final phone = _property.ownerPhone.trim();
    if (phone.isEmpty) {
      _toast('Owner phone number is unavailable. Try sending a visit/chat inquiry.');
      return;
    }
    try {
      await RealEstateRepository.instance.logInquiry(
        _property.id,
        type: 'CALL',
      );
      ref.invalidate(propertyInquiriesProvider);
    } catch (_) {
      // Best-effort inquiry logging before opening dialer.
    }
    final uri = Uri(scheme: 'tel', path: phone);
    if (await canLaunchUrl(uri)) {
      await launchUrl(uri, mode: LaunchMode.externalApplication);
    } else {
      _toast('Cannot open dialer on this device', error: true);
    }
  }

  Future<void> _openInquiryDialog() async {
    final messageController = TextEditingController();
    String selectedType = 'VISIT';

    final confirmed = await showDialog<bool>(
      context: context,
      builder: (ctx) => StatefulBuilder(
        builder: (ctx, setDialogState) => AlertDialog(
          shape: RoundedRectangleBorder(
            borderRadius: BorderRadius.circular(20),
          ),
          title: Text(
            'Send Property Inquiry',
            style: GoogleFonts.plusJakartaSans(fontWeight: FontWeight.w800),
          ),
          content: Column(
            mainAxisSize: MainAxisSize.min,
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Wrap(
                spacing: 8,
                children: [
                  ChoiceChip(
                    label: const Text('Site Visit'),
                    selected: selectedType == 'VISIT',
                    selectedColor: TeritoryModeTheme.realEstate.primaryLight,
                    onSelected: (_) =>
                        setDialogState(() => selectedType = 'VISIT'),
                  ),
                  ChoiceChip(
                    label: const Text('Chat / Info'),
                    selected: selectedType == 'CHAT',
                    selectedColor: TeritoryModeTheme.realEstate.primaryLight,
                    onSelected: (_) =>
                        setDialogState(() => selectedType = 'CHAT'),
                  ),
                ],
              ),
              const SizedBox(height: 12),
              TextField(
                controller: messageController,
                maxLines: 3,
                decoration: InputDecoration(
                  hintText: selectedType == 'VISIT'
                      ? 'Preferred day & time to visit this property…'
                      : 'Ask about documents, dimensions, or pricing…',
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
              onPressed: () => Navigator.of(ctx).pop(true),
              style: FilledButton.styleFrom(
                backgroundColor: TeritoryModeTheme.realEstate.primary,
              ),
              child: const Text('Send Inquiry'),
            ),
          ],
        ),
      ),
    );

    if (confirmed != true || !mounted) {
      messageController.dispose();
      return;
    }

    setState(() => _loggingInquiry = true);
    try {
      await RealEstateRepository.instance.logInquiry(
        _property.id,
        type: selectedType,
        message: messageController.text.trim(),
      );
      ref.invalidate(propertyInquiriesProvider);
      if (mounted) {
        _toast(
          selectedType == 'VISIT'
              ? 'Site visit request logged!'
              : 'Chat inquiry sent to owner!',
        );
      }
    } on ApiException catch (e) {
      _toast(e.message, error: true);
    } catch (_) {
      _toast('Could not send inquiry. Check your connection.', error: true);
    } finally {
      messageController.dispose();
      if (mounted) setState(() => _loggingInquiry = false);
    }
  }

  void _toast(String msg, {bool error = false}) {
    if (!mounted) return;
    ScaffoldMessenger.of(context).showSnackBar(
      SnackBar(
        content: Text(msg),
        backgroundColor:
            error ? TeritoryColors.expiredRed : TeritoryModeTheme.realEstate.primary,
      ),
    );
  }

  @override
  Widget build(BuildContext context) {
    final modeTheme = TeritoryModeTheme.realEstate;
    final photos = _property.photos
        .map(AppConfig.resolveMediaUrl)
        .where((u) => u.isNotEmpty)
        .toList();

    return Container(
      constraints: BoxConstraints(
        maxHeight: MediaQuery.of(context).size.height * 0.88,
      ),
      decoration: const BoxDecoration(
        color: Colors.white,
        borderRadius: BorderRadius.vertical(top: Radius.circular(28)),
      ),
      child: Column(
        children: [
          Center(
            child: Container(
              margin: const EdgeInsets.only(top: 10, bottom: 8),
              width: 42,
              height: 4,
              decoration: BoxDecoration(
                color: const Color(0xFFCBD5E1),
                borderRadius: BorderRadius.circular(2),
              ),
            ),
          ),
          Expanded(
            child: SingleChildScrollView(
              padding: const EdgeInsets.fromLTRB(18, 4, 18, 20),
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  // ── Photo Carousel ──
                  ClipRRect(
                    borderRadius: BorderRadius.circular(20),
                    child: SizedBox(
                      height: 215,
                      width: double.infinity,
                      child: Stack(
                        children: [
                          if (photos.isNotEmpty)
                            PageView.builder(
                              controller: _pageController,
                              itemCount: photos.length,
                              onPageChanged: (idx) =>
                                  setState(() => _photoIndex = idx),
                              itemBuilder: (_, idx) => CachedNetworkImage(
                                imageUrl: photos[idx],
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
                                    _PhotoPlaceholder(type: _property.type),
                              ),
                            )
                          else
                            _PhotoPlaceholder(type: _property.type),

                          // Top badges
                          Positioned(
                            top: 12,
                            left: 12,
                            child: Row(
                              children: [
                                _BadgeChip(
                                  label: _property.type.label,
                                  icon: _property.type.icon,
                                  bg: Colors.black.withValues(alpha: 0.65),
                                  fg: Colors.white,
                                ),
                                if (_property.isSold) ...[
                                  const SizedBox(width: 6),
                                  const _BadgeChip(
                                    label: 'SOLD',
                                    bg: Color(0xFFEF4444),
                                    fg: Colors.white,
                                  ),
                                ],
                              ],
                            ),
                          ),

                          // Save button on photo
                          Positioned(
                            top: 10,
                            right: 10,
                            child: Material(
                              color: Colors.white.withValues(alpha: 0.92),
                              shape: const CircleBorder(),
                              child: InkWell(
                                onTap: _toggleSave,
                                customBorder: const CircleBorder(),
                                child: Padding(
                                  padding: const EdgeInsets.all(8),
                                  child: _togglingSave
                                      ? SizedBox(
                                          width: 20,
                                          height: 20,
                                          child: CircularProgressIndicator(
                                            strokeWidth: 2,
                                            color: modeTheme.primary,
                                          ),
                                        )
                                      : Icon(
                                          _property.isSaved
                                              ? Icons.favorite_rounded
                                              : Icons.favorite_border_rounded,
                                          color: _property.isSaved
                                              ? TeritoryColors.expiredRed
                                              : TeritoryColors.textPrimary,
                                          size: 20,
                                        ),
                                ),
                              ),
                            ),
                          ),

                          if (photos.length > 1)
                            Positioned(
                              bottom: 10,
                              left: 0,
                              right: 0,
                              child: Row(
                                mainAxisAlignment: MainAxisAlignment.center,
                                children: List.generate(
                                  photos.length,
                                  (i) => Container(
                                    width: _photoIndex == i ? 18 : 6,
                                    height: 6,
                                    margin: const EdgeInsets.symmetric(
                                      horizontal: 3,
                                    ),
                                    decoration: BoxDecoration(
                                      color: _photoIndex == i
                                          ? Colors.white
                                          : Colors.white.withValues(alpha: 0.5),
                                      borderRadius: BorderRadius.circular(3),
                                    ),
                                  ),
                                ),
                              ),
                            ),
                        ],
                      ),
                    ),
                  ),
                  const SizedBox(height: 16),

                  // ── Price + Area Header ──
                  Row(
                    crossAxisAlignment: CrossAxisAlignment.end,
                    children: [
                      Text(
                        _property.formattedPrice,
                        style: GoogleFonts.plusJakartaSans(
                          fontSize: 24,
                          fontWeight: FontWeight.w900,
                          color: modeTheme.primaryDark,
                        ),
                      ),
                      const SizedBox(width: 8),
                      if (_property.negotiable)
                        Container(
                          margin: const EdgeInsets.only(bottom: 4),
                          padding: const EdgeInsets.symmetric(
                            horizontal: 8,
                            vertical: 3,
                          ),
                          decoration: BoxDecoration(
                            color: modeTheme.primaryLight,
                            borderRadius: BorderRadius.circular(8),
                          ),
                          child: Text(
                            'Negotiable',
                            style: GoogleFonts.plusJakartaSans(
                              fontSize: 11,
                              fontWeight: FontWeight.w700,
                              color: modeTheme.primaryDark,
                            ),
                          ),
                        ),
                      const Spacer(),
                      Row(
                        children: [
                          const Icon(
                            Icons.visibility_outlined,
                            size: 15,
                            color: TeritoryColors.textMuted,
                          ),
                          const SizedBox(width: 4),
                          Text(
                            '${_property.viewsCount} views',
                            style: GoogleFonts.plusJakartaSans(
                              fontSize: 12,
                              fontWeight: FontWeight.w600,
                              color: TeritoryColors.textSecondary,
                            ),
                          ),
                        ],
                      ),
                    ],
                  ),
                  const SizedBox(height: 6),
                  Text(
                    _property.title,
                    style: GoogleFonts.plusJakartaSans(
                      fontSize: 18,
                      fontWeight: FontWeight.w800,
                      color: TeritoryColors.textPrimary,
                    ),
                  ),
                  const SizedBox(height: 6),
                  Row(
                    children: [
                      Icon(
                        Icons.location_on_rounded,
                        size: 16,
                        color: modeTheme.primary,
                      ),
                      const SizedBox(width: 4),
                      Expanded(
                        child: Text(
                          _property.locationLabel,
                          style: GoogleFonts.plusJakartaSans(
                            fontSize: 13,
                            fontWeight: FontWeight.w600,
                            color: TeritoryColors.textSecondary,
                          ),
                        ),
                      ),
                      if (_property.distanceKm != null)
                        Text(
                          '${_property.distanceKm!.toStringAsFixed(1)} km away',
                          style: GoogleFonts.plusJakartaSans(
                            fontSize: 12,
                            fontWeight: FontWeight.w700,
                            color: modeTheme.primary,
                          ),
                        ),
                    ],
                  ),
                  const SizedBox(height: 14),

                  // ── Key Specs Grid ──
                  Wrap(
                    spacing: 8,
                    runSpacing: 8,
                    children: [
                      _SpecPill(
                        icon: Icons.square_foot_rounded,
                        label: _property.formattedArea,
                      ),
                      if (_property.pricePerUnitLabel != null)
                        _SpecPill(
                          icon: Icons.calculate_rounded,
                          label: _property.pricePerUnitLabel!,
                        ),
                      if (_property.facing != null &&
                          _property.facing!.trim().isNotEmpty)
                        _SpecPill(
                          icon: Icons.explore_rounded,
                          label: '${_property.facing} Facing',
                        ),
                    ],
                  ),
                  const SizedBox(height: 14),

                  // ── Road / Water / Electricity Badges ──
                  Text(
                    'Utilities & Access',
                    style: GoogleFonts.plusJakartaSans(
                      fontSize: 13,
                      fontWeight: FontWeight.w800,
                      color: TeritoryColors.textPrimary,
                    ),
                  ),
                  const SizedBox(height: 8),
                  Wrap(
                    spacing: 8,
                    runSpacing: 8,
                    children: [
                      _AmenityBadge(
                        icon: Icons.add_road_rounded,
                        label: 'Road Access',
                        available: _property.roadAccess,
                      ),
                      _AmenityBadge(
                        icon: Icons.water_drop_rounded,
                        label: 'Water',
                        available: _property.water,
                      ),
                      _AmenityBadge(
                        icon: Icons.bolt_rounded,
                        label: 'Electricity',
                        available: _property.electricity,
                      ),
                    ],
                  ),

                  if (_property.description.trim().isNotEmpty) ...[
                    const SizedBox(height: 16),
                    Text(
                      'About this property',
                      style: GoogleFonts.plusJakartaSans(
                        fontSize: 13,
                        fontWeight: FontWeight.w800,
                        color: TeritoryColors.textPrimary,
                      ),
                    ),
                    const SizedBox(height: 6),
                    Text(
                      _property.description,
                      style: GoogleFonts.plusJakartaSans(
                        fontSize: 13.5,
                        height: 1.5,
                        color: TeritoryColors.textSecondary,
                      ),
                    ),
                  ],

                  // ── Boundary Preview ──
                  if (_property.boundary.length >= 3) ...[
                    const SizedBox(height: 16),
                    Row(
                      children: [
                        Text(
                          'Boundary Polygon (${_property.boundary.length} pts)',
                          style: GoogleFonts.plusJakartaSans(
                            fontSize: 13,
                            fontWeight: FontWeight.w800,
                            color: TeritoryColors.textPrimary,
                          ),
                        ),
                        const Spacer(),
                        if (widget.onFocusOnMap != null)
                          TextButton.icon(
                            onPressed: () {
                              Navigator.of(context).pop();
                              widget.onFocusOnMap!();
                            },
                            icon: const Icon(Icons.map_rounded, size: 16),
                            label: const Text('Focus Map'),
                          ),
                      ],
                    ),
                    ClipRRect(
                      borderRadius: BorderRadius.circular(14),
                      child: SizedBox(
                        height: 135,
                        child: FlutterMap(
                          options: MapOptions(
                            initialCenter: _property.center,
                            initialZoom: 16.0,
                            interactionOptions: const InteractionOptions(
                              flags: InteractiveFlag.none,
                            ),
                          ),
                          children: [
                            TileLayer(
                              urlTemplate:
                                  'https://tile.openstreetmap.org/{z}/{x}/{y}.png',
                              userAgentPackageName: 'com.teritory.app',
                            ),
                            PolygonLayer(
                              polygons: [
                                Polygon(
                                  points: _property.boundary,
                                  color: modeTheme.primary.withValues(
                                    alpha: 0.24,
                                  ),
                                  borderColor: modeTheme.primaryDark,
                                  borderStrokeWidth: 2.5,
                                ),
                              ],
                            ),
                          ],
                        ),
                      ),
                    ),
                  ],

                  const SizedBox(height: 16),
                  // ── Owner / Agent Card ──
                  Container(
                    padding: const EdgeInsets.all(12),
                    decoration: BoxDecoration(
                      color: TeritoryColors.background,
                      borderRadius: BorderRadius.circular(16),
                      border: Border.all(color: TeritoryColors.border),
                    ),
                    child: Row(
                      children: [
                        CircleAvatar(
                          radius: 22,
                          backgroundColor: modeTheme.primaryLight,
                          backgroundImage: _property.ownerAvatar.isNotEmpty
                              ? CachedNetworkImageProvider(
                                  _property.ownerAvatar,
                                )
                              : null,
                          child: _property.ownerAvatar.isEmpty
                              ? Icon(
                                  Icons.person_rounded,
                                  color: modeTheme.primary,
                                )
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
                                      _property.ownerName,
                                      maxLines: 1,
                                      overflow: TextOverflow.ellipsis,
                                      style: GoogleFonts.plusJakartaSans(
                                        fontSize: 14,
                                        fontWeight: FontWeight.w800,
                                        color: TeritoryColors.textPrimary,
                                      ),
                                    ),
                                  ),
                                  if (_property.ownerIsAgent) ...[
                                    const SizedBox(width: 6),
                                    Icon(
                                      Icons.verified_rounded,
                                      size: 16,
                                      color: modeTheme.primary,
                                    ),
                                  ],
                                ],
                              ),
                              Text(
                                _property.ownerHandle.isNotEmpty
                                    ? '@${_property.ownerHandle}'
                                    : (_property.ownerIsAgent
                                          ? 'Verified Real Estate Agent'
                                          : 'Property Owner'),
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
                ],
              ),
            ),
          ),

          // ── Bottom CTA Bar ──
          Container(
            padding: EdgeInsets.fromLTRB(
              18,
              12,
              18,
              MediaQuery.of(context).padding.bottom + 14,
            ),
            decoration: const BoxDecoration(
              color: Colors.white,
              border: Border(top: BorderSide(color: TeritoryColors.border)),
            ),
            child: Row(
              children: [
                OutlinedButton.icon(
                  onPressed: _callOwner,
                  icon: const Icon(Icons.call_rounded, size: 18),
                  label: const Text('Call'),
                  style: OutlinedButton.styleFrom(
                    foregroundColor: modeTheme.primaryDark,
                    side: BorderSide(color: modeTheme.primary),
                    padding: const EdgeInsets.symmetric(
                      horizontal: 16,
                      vertical: 13,
                    ),
                    shape: RoundedRectangleBorder(
                      borderRadius: BorderRadius.circular(14),
                    ),
                  ),
                ),
                const SizedBox(width: 10),
                Expanded(
                  child: FilledButton.icon(
                    onPressed: _loggingInquiry ? null : _openInquiryDialog,
                    icon: _loggingInquiry
                        ? const SizedBox(
                            width: 16,
                            height: 16,
                            child: CircularProgressIndicator(
                              strokeWidth: 2,
                              color: Colors.white,
                            ),
                          )
                        : const Icon(Icons.calendar_today_rounded, size: 18),
                    label: Text(
                      'Book Visit / Chat',
                      style: GoogleFonts.plusJakartaSans(
                        fontWeight: FontWeight.w700,
                      ),
                    ),
                    style: FilledButton.styleFrom(
                      backgroundColor: modeTheme.primary,
                      padding: const EdgeInsets.symmetric(vertical: 13),
                      shape: RoundedRectangleBorder(
                        borderRadius: BorderRadius.circular(14),
                      ),
                    ),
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

class _PhotoPlaceholder extends StatelessWidget {
  final PropertyTypeOption type;

  const _PhotoPlaceholder({required this.type});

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
        child: Column(
          mainAxisSize: MainAxisSize.min,
          children: [
            Icon(type.icon, size: 46, color: Colors.white.withValues(alpha: 0.9)),
            const SizedBox(height: 6),
            Text(
              type.label,
              style: GoogleFonts.plusJakartaSans(
                fontSize: 13,
                fontWeight: FontWeight.w700,
                color: Colors.white.withValues(alpha: 0.9),
              ),
            ),
          ],
        ),
      ),
    );
  }
}

class _BadgeChip extends StatelessWidget {
  final String label;
  final IconData? icon;
  final Color bg;
  final Color fg;

  const _BadgeChip({
    required this.label,
    this.icon,
    required this.bg,
    required this.fg,
  });

  @override
  Widget build(BuildContext context) {
    return Container(
      padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 5),
      decoration: BoxDecoration(
        color: bg,
        borderRadius: BorderRadius.circular(14),
      ),
      child: Row(
        mainAxisSize: MainAxisSize.min,
        children: [
          if (icon != null) ...[
            Icon(icon, size: 13, color: fg),
            const SizedBox(width: 4),
          ],
          Text(
            label,
            style: GoogleFonts.plusJakartaSans(
              fontSize: 11,
              fontWeight: FontWeight.w700,
              color: fg,
            ),
          ),
        ],
      ),
    );
  }
}

class _SpecPill extends StatelessWidget {
  final IconData icon;
  final String label;

  const _SpecPill({required this.icon, required this.label});

  @override
  Widget build(BuildContext context) {
    return Container(
      padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 7),
      decoration: BoxDecoration(
        color: TeritoryColors.surfaceContainer,
        borderRadius: BorderRadius.circular(12),
      ),
      child: Row(
        mainAxisSize: MainAxisSize.min,
        children: [
          Icon(
            icon,
            size: 15,
            color: TeritoryModeTheme.realEstate.primaryDark,
          ),
          const SizedBox(width: 5),
          Text(
            label,
            style: GoogleFonts.plusJakartaSans(
              fontSize: 12,
              fontWeight: FontWeight.w700,
              color: TeritoryColors.textPrimary,
            ),
          ),
        ],
      ),
    );
  }
}

class _AmenityBadge extends StatelessWidget {
  final IconData icon;
  final String label;
  final bool available;

  const _AmenityBadge({
    required this.icon,
    required this.label,
    required this.available,
  });

  @override
  Widget build(BuildContext context) {
    final modeTheme = TeritoryModeTheme.realEstate;
    return Container(
      padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 6),
      decoration: BoxDecoration(
        color: available ? modeTheme.primaryLight : TeritoryColors.surfaceContainer,
        borderRadius: BorderRadius.circular(12),
        border: Border.all(
          color: available
              ? modeTheme.primary.withValues(alpha: 0.35)
              : TeritoryColors.border,
        ),
      ),
      child: Row(
        mainAxisSize: MainAxisSize.min,
        children: [
          Icon(
            icon,
            size: 15,
            color: available ? modeTheme.primaryDark : TeritoryColors.textMuted,
          ),
          const SizedBox(width: 5),
          Text(
            label,
            style: GoogleFonts.plusJakartaSans(
              fontSize: 12,
              fontWeight: FontWeight.w700,
              color: available
                  ? modeTheme.primaryDark
                  : TeritoryColors.textMuted,
              decoration: available ? null : TextDecoration.lineThrough,
            ),
          ),
        ],
      ),
    );
  }
}

// ─── Multi-Step List Property Sheet ──────────────────────────────────────────

class _UploadedPhotoDraft {
  final String localPath;
  final String? uploadedUrl;
  final bool isUploading;
  final String? error;

  const _UploadedPhotoDraft({
    required this.localPath,
    this.uploadedUrl,
    this.isUploading = false,
    this.error,
  });

  _UploadedPhotoDraft copyWith({
    String? uploadedUrl,
    bool? isUploading,
    String? error,
  }) {
    return _UploadedPhotoDraft(
      localPath: localPath,
      uploadedUrl: uploadedUrl ?? this.uploadedUrl,
      isUploading: isUploading ?? this.isUploading,
      error: error,
    );
  }
}

class ListPropertySheet extends ConsumerStatefulWidget {
  final LatLng initialCenter;

  const ListPropertySheet({super.key, required this.initialCenter});

  static Future<PropertyListing?> show(
    BuildContext context, {
    required LatLng initialCenter,
  }) {
    return showModalBottomSheet<PropertyListing>(
      context: context,
      isScrollControlled: true,
      backgroundColor: Colors.transparent,
      builder: (_) => ListPropertySheet(initialCenter: initialCenter),
    );
  }

  @override
  ConsumerState<ListPropertySheet> createState() => _ListPropertySheetState();
}

class _ListPropertySheetState extends ConsumerState<ListPropertySheet> {
  final _miniMapController = MapController();
  final _titleCtrl = TextEditingController();
  final _descCtrl = TextEditingController();
  final _localityCtrl = TextEditingController();
  final _districtCtrl = TextEditingController();
  final _areaCtrl = TextEditingController();
  final _priceCtrl = TextEditingController();

  int _step = 0;
  PropertyTypeOption _selectedType = PropertyTypeOption.land;
  late LatLng _centerPoint;
  bool _drawBoundaryMode = true;
  final List<LatLng> _boundaryPoints = [];

  String _areaUnit = 'cents';
  String _facing = 'East';
  bool _roadAccess = true;
  bool _water = true;
  bool _electricity = true;
  bool _negotiable = true;
  String _contactPreference = 'PHONE';

  final List<_UploadedPhotoDraft> _photos = [];
  bool _submitting = false;

  @override
  void initState() {
    super.initState();
    _centerPoint = widget.initialCenter;
  }

  @override
  void dispose() {
    _miniMapController.dispose();
    _titleCtrl.dispose();
    _descCtrl.dispose();
    _localityCtrl.dispose();
    _districtCtrl.dispose();
    _areaCtrl.dispose();
    _priceCtrl.dispose();
    super.dispose();
  }

  void _onMiniMapTap(TapPosition _, LatLng point) {
    HapticFeedback.selectionClick();
    setState(() {
      if (_drawBoundaryMode) {
        _boundaryPoints.add(point);
        if (_boundaryPoints.length == 1) {
          _centerPoint = point;
        }
      } else {
        _centerPoint = point;
      }
    });
  }

  Future<void> _pickPhoto(ImageSource source) async {
    try {
      final picker = ImagePicker();
      if (source == ImageSource.gallery) {
        final pickedList = await picker.pickMultiImage(
          maxWidth: 1400,
          maxHeight: 1400,
          imageQuality: 85,
        );
        if (pickedList.isEmpty) return;
        for (final picked in pickedList.take(6 - _photos.length)) {
          _uploadSinglePhoto(picked.path);
        }
      } else {
        final picked = await picker.pickImage(
          source: ImageSource.camera,
          maxWidth: 1400,
          maxHeight: 1400,
          imageQuality: 85,
        );
        if (picked != null) {
          _uploadSinglePhoto(picked.path);
        }
      }
    } catch (e) {
      _toast('Could not pick photo: $e', error: true);
    }
  }

  Future<void> _uploadSinglePhoto(String path) async {
    setState(() {
      _photos.add(_UploadedPhotoDraft(localPath: path, isUploading: true));
    });
    try {
      final url = await RealEstateRepository.instance.uploadPhoto(path);
      if (!mounted) return;
      setState(() {
        final idx = _photos.indexWhere((p) => p.localPath == path);
        if (idx != -1) {
          _photos[idx] = _photos[idx].copyWith(
            uploadedUrl: url,
            isUploading: false,
          );
        }
      });
    } catch (e) {
      if (!mounted) return;
      setState(() {
        final idx = _photos.indexWhere((p) => p.localPath == path);
        if (idx != -1) {
          _photos[idx] = _photos[idx].copyWith(
            isUploading: false,
            error: 'Upload failed',
          );
        }
      });
    }
  }

  bool _validateCurrentStep() {
    if (_step == 1) {
      if (_titleCtrl.text.trim().isEmpty) {
        _toast('Please enter a property title', error: true);
        return false;
      }
      if (_localityCtrl.text.trim().isEmpty) {
        _toast('Please enter the locality / area name', error: true);
        return false;
      }
      final area = double.tryParse(_areaCtrl.text.trim());
      if (area == null || area <= 0) {
        _toast('Please enter a valid area', error: true);
        return false;
      }
      final price = double.tryParse(_priceCtrl.text.trim());
      if (price == null || price <= 0) {
        _toast('Please enter a valid price in ₹', error: true);
        return false;
      }
    }
    return true;
  }

  Future<void> _submit() async {
    if (_photos.any((p) => p.isUploading)) {
      _toast('Please wait for photos to finish uploading');
      return;
    }
    final price = double.tryParse(_priceCtrl.text.trim()) ?? 0;
    final area = double.tryParse(_areaCtrl.text.trim()) ?? 0;
    if (price <= 0 || area <= 0 || _titleCtrl.text.trim().isEmpty) {
      _toast('Please complete title, area, and price', error: true);
      return;
    }

    setState(() => _submitting = true);
    try {
      final photoUrls = _photos
          .map((p) => p.uploadedUrl)
          .whereType<String>()
          .toList();
      final created = await RealEstateRepository.instance.createProperty(
        type: _selectedType,
        title: _titleCtrl.text.trim(),
        description: _descCtrl.text.trim(),
        price: price,
        area: area,
        areaUnit: _areaUnit,
        facing: _facing,
        roadAccess: _roadAccess,
        water: _water,
        electricity: _electricity,
        negotiable: _negotiable,
        locality: _localityCtrl.text.trim(),
        district: _districtCtrl.text.trim(),
        lat: _centerPoint.latitude,
        lng: _centerPoint.longitude,
        boundary: _boundaryPoints,
        photos: photoUrls,
        contactPreference: _contactPreference,
      );

      ref.invalidate(nearbyPropertiesProvider);
      ref.invalidate(propertyListingsProvider);
      ref.invalidate(myPropertiesProvider);
      ref.invalidate(marketStatsProvider);

      if (!mounted) return;
      Navigator.of(context).pop(created);
    } on ApiException catch (e) {
      _toast(e.message, error: true);
    } catch (_) {
      _toast('Could not publish property. Check your connection.', error: true);
    } finally {
      if (mounted) setState(() => _submitting = false);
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
    final bottomInset = MediaQuery.of(context).viewInsets.bottom;

    return Container(
      height: MediaQuery.of(context).size.height * 0.90,
      padding: EdgeInsets.only(bottom: bottomInset),
      decoration: const BoxDecoration(
        color: Colors.white,
        borderRadius: BorderRadius.vertical(top: Radius.circular(28)),
      ),
      child: Column(
        children: [
          Center(
            child: Container(
              margin: const EdgeInsets.only(top: 10, bottom: 8),
              width: 42,
              height: 4,
              decoration: BoxDecoration(
                color: const Color(0xFFCBD5E1),
                borderRadius: BorderRadius.circular(2),
              ),
            ),
          ),
          // Header + Step indicator
          Padding(
            padding: const EdgeInsets.symmetric(horizontal: 20, vertical: 6),
            child: Row(
              children: [
                Icon(Icons.add_home_work_rounded, color: modeTheme.primary),
                const SizedBox(width: 8),
                Expanded(
                  child: Text(
                    'List Property',
                    style: GoogleFonts.plusJakartaSans(
                      fontSize: 18,
                      fontWeight: FontWeight.w800,
                      color: TeritoryColors.textPrimary,
                    ),
                  ),
                ),
                Text(
                  'Step ${_step + 1} of 3',
                  style: GoogleFonts.plusJakartaSans(
                    fontSize: 12.5,
                    fontWeight: FontWeight.w700,
                    color: modeTheme.primaryDark,
                  ),
                ),
              ],
            ),
          ),
          Padding(
            padding: const EdgeInsets.symmetric(horizontal: 20, vertical: 6),
            child: Row(
              children: List.generate(
                3,
                (i) => Expanded(
                  child: Container(
                    height: 4,
                    margin: EdgeInsets.only(right: i < 2 ? 6 : 0),
                    decoration: BoxDecoration(
                      color: i <= _step
                          ? modeTheme.primary
                          : TeritoryColors.border,
                      borderRadius: BorderRadius.circular(2),
                    ),
                  ),
                ),
              ),
            ),
          ),

          Expanded(
            child: SingleChildScrollView(
              padding: const EdgeInsets.fromLTRB(20, 12, 20, 20),
              child: switch (_step) {
                0 => _buildStepOne(modeTheme),
                1 => _buildStepTwo(modeTheme),
                _ => _buildStepThree(modeTheme),
              },
            ),
          ),

          // Navigation footer
          Container(
            padding: EdgeInsets.fromLTRB(
              20,
              12,
              20,
              MediaQuery.of(context).padding.bottom + 14,
            ),
            decoration: const BoxDecoration(
              color: Colors.white,
              border: Border(top: BorderSide(color: TeritoryColors.border)),
            ),
            child: Row(
              children: [
                if (_step > 0)
                  OutlinedButton(
                    onPressed:
                        _submitting ? null : () => setState(() => _step--),
                    style: OutlinedButton.styleFrom(
                      padding: const EdgeInsets.symmetric(
                        horizontal: 18,
                        vertical: 14,
                      ),
                      shape: RoundedRectangleBorder(
                        borderRadius: BorderRadius.circular(14),
                      ),
                    ),
                    child: const Text('Back'),
                  ),
                if (_step > 0) const SizedBox(width: 12),
                Expanded(
                  child: FilledButton(
                    onPressed: _submitting
                        ? null
                        : () {
                            if (_step < 2) {
                              if (_validateCurrentStep()) {
                                setState(() => _step++);
                              }
                            } else {
                              _submit();
                            }
                          },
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
                            _step < 2 ? 'Continue' : 'Publish Property',
                            style: GoogleFonts.plusJakartaSans(
                              fontSize: 14.5,
                              fontWeight: FontWeight.w700,
                            ),
                          ),
                  ),
                ),
              ],
            ),
          ),
        ],
      ),
    );
  }

  Widget _buildStepOne(ModeThemeData modeTheme) {
    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        Text(
          'Property Type',
          style: GoogleFonts.plusJakartaSans(
            fontSize: 14,
            fontWeight: FontWeight.w800,
            color: TeritoryColors.textPrimary,
          ),
        ),
        const SizedBox(height: 10),
        Wrap(
          spacing: 8,
          runSpacing: 8,
          children: [
            for (final type in PropertyTypeOption.values)
              ChoiceChip(
                avatar: Icon(
                  type.icon,
                  size: 16,
                  color: _selectedType == type
                      ? Colors.white
                      : modeTheme.primary,
                ),
                label: Text(type.label),
                selected: _selectedType == type,
                showCheckmark: false,
                selectedColor: modeTheme.primary,
                labelStyle: GoogleFonts.plusJakartaSans(
                  fontSize: 12.5,
                  fontWeight: FontWeight.w700,
                  color: _selectedType == type
                      ? Colors.white
                      : TeritoryColors.textPrimary,
                ),
                onSelected: (_) => setState(() => _selectedType = type),
              ),
          ],
        ),
        const SizedBox(height: 18),
        Row(
          children: [
            Expanded(
              child: Text(
                'Pin Location & Draw Boundary',
                style: GoogleFonts.plusJakartaSans(
                  fontSize: 14,
                  fontWeight: FontWeight.w800,
                  color: TeritoryColors.textPrimary,
                ),
              ),
            ),
            Text(
              '${_boundaryPoints.length} pts',
              style: GoogleFonts.plusJakartaSans(
                fontSize: 12,
                fontWeight: FontWeight.w700,
                color: modeTheme.primaryDark,
              ),
            ),
          ],
        ),
        const SizedBox(height: 6),
        Text(
          _drawBoundaryMode
              ? 'Tap corners on the map to outline the property boundary.'
              : 'Tap anywhere on the map to reposition the center pin.',
          style: GoogleFonts.plusJakartaSans(
            fontSize: 12,
            color: TeritoryColors.textSecondary,
          ),
        ),
        const SizedBox(height: 10),
        Row(
          children: [
            ChoiceChip(
              label: const Text('Draw Boundary'),
              selected: _drawBoundaryMode,
              selectedColor: modeTheme.primaryLight,
              onSelected: (_) => setState(() => _drawBoundaryMode = true),
            ),
            const SizedBox(width: 8),
            ChoiceChip(
              label: const Text('Set Center'),
              selected: !_drawBoundaryMode,
              selectedColor: modeTheme.primaryLight,
              onSelected: (_) => setState(() => _drawBoundaryMode = false),
            ),
            const Spacer(),
            if (_boundaryPoints.isNotEmpty) ...[
              IconButton(
                tooltip: 'Undo vertex',
                onPressed: () => setState(() => _boundaryPoints.removeLast()),
                icon: const Icon(Icons.undo_rounded, size: 20),
              ),
              IconButton(
                tooltip: 'Clear boundary',
                onPressed: () => setState(() => _boundaryPoints.clear()),
                icon: const Icon(
                  Icons.delete_outline_rounded,
                  size: 20,
                  color: TeritoryColors.expiredRed,
                ),
              ),
            ],
          ],
        ),
        const SizedBox(height: 8),
        ClipRRect(
          borderRadius: BorderRadius.circular(18),
          child: SizedBox(
            height: 250,
            child: FlutterMap(
              mapController: _miniMapController,
              options: MapOptions(
                initialCenter: _centerPoint,
                initialZoom: 16.0,
                onTap: _onMiniMapTap,
              ),
              children: [
                TileLayer(
                  urlTemplate: 'https://tile.openstreetmap.org/{z}/{x}/{y}.png',
                  userAgentPackageName: 'com.teritory.app',
                ),
                if (_boundaryPoints.length >= 3)
                  PolygonLayer(
                    polygons: [
                      Polygon(
                        points: _boundaryPoints,
                        color: modeTheme.primary.withValues(alpha: 0.25),
                        borderColor: modeTheme.primaryDark,
                        borderStrokeWidth: 2.5,
                      ),
                    ],
                  )
                else if (_boundaryPoints.length == 2)
                  PolylineLayer(
                    polylines: [
                      Polyline(
                        points: _boundaryPoints,
                        color: modeTheme.primaryDark,
                        strokeWidth: 2.5,
                      ),
                    ],
                  ),
                MarkerLayer(
                  markers: [
                    Marker(
                      point: _centerPoint,
                      width: 34,
                      height: 34,
                      child: Icon(
                        Icons.location_on_rounded,
                        color: modeTheme.primaryDark,
                        size: 34,
                      ),
                    ),
                    for (int i = 0; i < _boundaryPoints.length; i++)
                      Marker(
                        point: _boundaryPoints[i],
                        width: 22,
                        height: 22,
                        child: Container(
                          decoration: BoxDecoration(
                            color: Colors.white,
                            shape: BoxShape.circle,
                            border: Border.all(
                              color: modeTheme.primaryDark,
                              width: 2.5,
                            ),
                          ),
                          child: Center(
                            child: Text(
                              '${i + 1}',
                              style: GoogleFonts.plusJakartaSans(
                                fontSize: 9,
                                fontWeight: FontWeight.w800,
                                color: modeTheme.primaryDark,
                              ),
                            ),
                          ),
                        ),
                      ),
                  ],
                ),
              ],
            ),
          ),
        ),
      ],
    );
  }

  Widget _buildStepTwo(ModeThemeData modeTheme) {
    final parsedPrice = double.tryParse(_priceCtrl.text.trim()) ?? 0;
    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        TextField(
          controller: _titleCtrl,
          decoration: InputDecoration(
            labelText: 'Property Title *',
            hintText: 'e.g. 12 Cent Residential Plot near Technopark',
            border: OutlineInputBorder(borderRadius: BorderRadius.circular(14)),
          ),
        ),
        const SizedBox(height: 12),
        Row(
          children: [
            Expanded(
              child: TextField(
                controller: _localityCtrl,
                decoration: InputDecoration(
                  labelText: 'Locality / Town *',
                  hintText: 'e.g. Kazhakkoottam',
                  border: OutlineInputBorder(
                    borderRadius: BorderRadius.circular(14),
                  ),
                ),
              ),
            ),
            const SizedBox(width: 10),
            Expanded(
              child: TextField(
                controller: _districtCtrl,
                decoration: InputDecoration(
                  labelText: 'District',
                  hintText: 'e.g. Trivandrum',
                  border: OutlineInputBorder(
                    borderRadius: BorderRadius.circular(14),
                  ),
                ),
              ),
            ),
          ],
        ),
        const SizedBox(height: 12),
        Row(
          children: [
            Expanded(
              flex: 2,
              child: TextField(
                controller: _areaCtrl,
                keyboardType: const TextInputType.numberWithOptions(
                  decimal: true,
                ),
                decoration: InputDecoration(
                  labelText: 'Area *',
                  hintText: 'e.g. 12.5',
                  border: OutlineInputBorder(
                    borderRadius: BorderRadius.circular(14),
                  ),
                ),
              ),
            ),
            const SizedBox(width: 10),
            Expanded(
              flex: 2,
              child: DropdownButtonFormField<String>(
                initialValue: _areaUnit,
                decoration: InputDecoration(
                  labelText: 'Unit',
                  border: OutlineInputBorder(
                    borderRadius: BorderRadius.circular(14),
                  ),
                ),
                items: const [
                  DropdownMenuItem(value: 'cents', child: Text('Cents')),
                  DropdownMenuItem(value: 'acres', child: Text('Acres')),
                  DropdownMenuItem(value: 'sqft', child: Text('Sq.ft')),
                  DropdownMenuItem(value: 'sqyd', child: Text('Sq.yd')),
                ],
                onChanged: (v) {
                  if (v != null) setState(() => _areaUnit = v);
                },
              ),
            ),
          ],
        ),
        const SizedBox(height: 12),
        TextField(
          controller: _priceCtrl,
          keyboardType: const TextInputType.numberWithOptions(decimal: true),
          onChanged: (_) => setState(() {}),
          decoration: InputDecoration(
            labelText: 'Expected Price (₹) *',
            hintText: 'e.g. 4500000',
            suffixText: parsedPrice > 0 ? formatInrPrice(parsedPrice) : null,
            suffixStyle: GoogleFonts.plusJakartaSans(
              fontWeight: FontWeight.w800,
              color: modeTheme.primaryDark,
            ),
            border: OutlineInputBorder(borderRadius: BorderRadius.circular(14)),
          ),
        ),
        const SizedBox(height: 12),
        TextField(
          controller: _descCtrl,
          maxLines: 3,
          decoration: InputDecoration(
            labelText: 'Description',
            hintText: 'Mention landmarks, road width, title deeds, etc.',
            border: OutlineInputBorder(borderRadius: BorderRadius.circular(14)),
          ),
        ),
        const SizedBox(height: 14),
        Text(
          'Facing Direction',
          style: GoogleFonts.plusJakartaSans(
            fontSize: 13,
            fontWeight: FontWeight.w700,
            color: TeritoryColors.textSecondary,
          ),
        ),
        const SizedBox(height: 8),
        Wrap(
          spacing: 8,
          runSpacing: 6,
          children: [
            for (final dir in [
              'East',
              'North',
              'West',
              'South',
              'North-East',
              'South-East',
            ])
              ChoiceChip(
                label: Text(dir),
                selected: _facing == dir,
                selectedColor: modeTheme.primaryLight,
                onSelected: (_) => setState(() => _facing = dir),
              ),
          ],
        ),
        const SizedBox(height: 12),
        SwitchListTile.adaptive(
          contentPadding: EdgeInsets.zero,
          activeTrackColor: modeTheme.primary,
          title: const Text('Price Negotiable'),
          value: _negotiable,
          onChanged: (v) => setState(() => _negotiable = v),
        ),
        SwitchListTile.adaptive(
          contentPadding: EdgeInsets.zero,
          activeTrackColor: modeTheme.primary,
          title: const Text('Road Access'),
          value: _roadAccess,
          onChanged: (v) => setState(() => _roadAccess = v),
        ),
        SwitchListTile.adaptive(
          contentPadding: EdgeInsets.zero,
          activeTrackColor: modeTheme.primary,
          title: const Text('Water Connection'),
          value: _water,
          onChanged: (v) => setState(() => _water = v),
        ),
        SwitchListTile.adaptive(
          contentPadding: EdgeInsets.zero,
          activeTrackColor: modeTheme.primary,
          title: const Text('Electricity Available'),
          value: _electricity,
          onChanged: (v) => setState(() => _electricity = v),
        ),
        const SizedBox(height: 8),
        Text(
          'Preferred Contact',
          style: GoogleFonts.plusJakartaSans(
            fontSize: 13,
            fontWeight: FontWeight.w700,
            color: TeritoryColors.textSecondary,
          ),
        ),
        const SizedBox(height: 8),
        Wrap(
          spacing: 8,
          children: [
            for (final pref in ['PHONE', 'CHAT', 'BOTH'])
              ChoiceChip(
                label: Text(pref),
                selected: _contactPreference == pref,
                selectedColor: modeTheme.primaryLight,
                onSelected: (_) => setState(() => _contactPreference = pref),
              ),
          ],
        ),
      ],
    );
  }

  Widget _buildStepThree(ModeThemeData modeTheme) {
    final price = double.tryParse(_priceCtrl.text.trim()) ?? 0;
    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        Text(
          'Property Photos (up to 6)',
          style: GoogleFonts.plusJakartaSans(
            fontSize: 14,
            fontWeight: FontWeight.w800,
            color: TeritoryColors.textPrimary,
          ),
        ),
        const SizedBox(height: 8),
        Row(
          children: [
            Expanded(
              child: OutlinedButton.icon(
                onPressed: _photos.length >= 6
                    ? null
                    : () => _pickPhoto(ImageSource.gallery),
                icon: const Icon(Icons.photo_library_rounded),
                label: const Text('Gallery'),
                style: OutlinedButton.styleFrom(
                  foregroundColor: modeTheme.primaryDark,
                  side: BorderSide(color: modeTheme.primary),
                  padding: const EdgeInsets.symmetric(vertical: 12),
                  shape: RoundedRectangleBorder(
                    borderRadius: BorderRadius.circular(12),
                  ),
                ),
              ),
            ),
            const SizedBox(width: 10),
            Expanded(
              child: OutlinedButton.icon(
                onPressed: _photos.length >= 6
                    ? null
                    : () => _pickPhoto(ImageSource.camera),
                icon: const Icon(Icons.camera_alt_rounded),
                label: const Text('Camera'),
                style: OutlinedButton.styleFrom(
                  foregroundColor: modeTheme.primaryDark,
                  side: BorderSide(color: modeTheme.primary),
                  padding: const EdgeInsets.symmetric(vertical: 12),
                  shape: RoundedRectangleBorder(
                    borderRadius: BorderRadius.circular(12),
                  ),
                ),
              ),
            ),
          ],
        ),
        const SizedBox(height: 12),
        if (_photos.isNotEmpty)
          SizedBox(
            height: 100,
            child: ListView.separated(
              scrollDirection: Axis.horizontal,
              itemCount: _photos.length,
              separatorBuilder: (_, _) => const SizedBox(width: 10),
              itemBuilder: (_, idx) {
                final draft = _photos[idx];
                return Stack(
                  children: [
                    ClipRRect(
                      borderRadius: BorderRadius.circular(12),
                      child: Image.file(
                        File(draft.localPath),
                        width: 100,
                        height: 100,
                        fit: BoxFit.cover,
                      ),
                    ),
                    if (draft.isUploading)
                      Positioned.fill(
                        child: Container(
                          decoration: BoxDecoration(
                            color: Colors.black.withValues(alpha: 0.45),
                            borderRadius: BorderRadius.circular(12),
                          ),
                          child: const Center(
                            child: SizedBox(
                              width: 22,
                              height: 22,
                              child: CircularProgressIndicator(
                                strokeWidth: 2.2,
                                color: Colors.white,
                              ),
                            ),
                          ),
                        ),
                      ),
                    if (draft.error != null)
                      Positioned(
                        bottom: 4,
                        left: 4,
                        right: 4,
                        child: Container(
                          padding: const EdgeInsets.symmetric(
                            horizontal: 4,
                            vertical: 2,
                          ),
                          color: TeritoryColors.expiredRed,
                          child: const Text(
                            'Failed',
                            textAlign: TextAlign.center,
                            style: TextStyle(color: Colors.white, fontSize: 10),
                          ),
                        ),
                      ),
                    Positioned(
                      top: 4,
                      right: 4,
                      child: GestureDetector(
                        onTap: () => setState(() => _photos.removeAt(idx)),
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
          )
        else
          Container(
            width: double.infinity,
            padding: const EdgeInsets.all(18),
            decoration: BoxDecoration(
              color: modeTheme.primaryLight.withValues(alpha: 0.6),
              borderRadius: BorderRadius.circular(14),
              border: Border.all(
                color: modeTheme.primary.withValues(alpha: 0.25),
              ),
            ),
            child: Column(
              children: [
                Icon(
                  Icons.add_a_photo_rounded,
                  color: modeTheme.primary,
                  size: 28,
                ),
                const SizedBox(height: 6),
                Text(
                  'Add photos to attract 3x more buyers',
                  style: GoogleFonts.plusJakartaSans(
                    fontSize: 12.5,
                    fontWeight: FontWeight.w600,
                    color: modeTheme.primaryDark,
                  ),
                ),
              ],
            ),
          ),
        const SizedBox(height: 18),
        Text(
          'Listing Summary',
          style: GoogleFonts.plusJakartaSans(
            fontSize: 14,
            fontWeight: FontWeight.w800,
            color: TeritoryColors.textPrimary,
          ),
        ),
        const SizedBox(height: 10),
        Container(
          width: double.infinity,
          padding: const EdgeInsets.all(14),
          decoration: BoxDecoration(
            color: TeritoryColors.background,
            borderRadius: BorderRadius.circular(16),
            border: Border.all(color: TeritoryColors.border),
          ),
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Row(
                children: [
                  _BadgeChip(
                    label: _selectedType.label,
                    icon: _selectedType.icon,
                    bg: modeTheme.primaryLight,
                    fg: modeTheme.primaryDark,
                  ),
                  const Spacer(),
                  Text(
                    formatInrPrice(price),
                    style: GoogleFonts.plusJakartaSans(
                      fontSize: 16,
                      fontWeight: FontWeight.w900,
                      color: modeTheme.primaryDark,
                    ),
                  ),
                ],
              ),
              const SizedBox(height: 8),
              Text(
                _titleCtrl.text.trim(),
                style: GoogleFonts.plusJakartaSans(
                  fontSize: 15,
                  fontWeight: FontWeight.w800,
                ),
              ),
              const SizedBox(height: 4),
              Text(
                '${_localityCtrl.text.trim()}${_districtCtrl.text.trim().isNotEmpty ? ', ${_districtCtrl.text.trim()}' : ''} • ${_areaCtrl.text.trim()} $_areaUnit',
                style: GoogleFonts.plusJakartaSans(
                  fontSize: 12.5,
                  color: TeritoryColors.textSecondary,
                ),
              ),
              const SizedBox(height: 6),
              Text(
                'Boundary: ${_boundaryPoints.length >= 3 ? '${_boundaryPoints.length} vertices mapped' : 'Center pin only'}',
                style: GoogleFonts.plusJakartaSans(
                  fontSize: 12,
                  fontWeight: FontWeight.w600,
                  color: modeTheme.primary,
                ),
              ),
            ],
          ),
        ),
      ],
    );
  }
}
