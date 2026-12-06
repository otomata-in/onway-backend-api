import 'package:cached_network_image/cached_network_image.dart';
import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:google_fonts/google_fonts.dart';
import 'package:url_launcher/url_launcher.dart';

import '../../../core/providers/auth_provider.dart';
import '../../../core/services/api_service.dart';
import '../../../core/theme/mode_theme.dart';
import '../../../core/theme/teritory_theme.dart';
import '../../../core/widgets/mode_top_bar.dart';
import '../application/construction_provider.dart';
import '../data/construction_models.dart';
import 'contractors_screen.dart';
import 'site_map_screen.dart';

class EquipmentMaterialsScreen extends ConsumerStatefulWidget {
  const EquipmentMaterialsScreen({super.key});

  @override
  ConsumerState<EquipmentMaterialsScreen> createState() =>
      _EquipmentMaterialsScreenState();
}

class _EquipmentMaterialsScreenState
    extends ConsumerState<EquipmentMaterialsScreen>
    with SingleTickerProviderStateMixin {
  late final TabController _tabController;
  final _modeTheme = TeritoryModeTheme.constructions;
  String _equipmentFilter = 'All';
  String _materialFilter = 'All';

  @override
  void initState() {
    super.initState();
    _tabController = TabController(length: 3, vsync: this)
      ..addListener(() {
        if (mounted) setState(() {});
      });
  }

  @override
  void dispose() {
    _tabController.dispose();
    super.dispose();
  }

  Future<void> _callPhone(String? phone) async {
    if (phone == null || phone.trim().isEmpty) {
      ScaffoldMessenger.of(context).showSnackBar(
        const SnackBar(content: Text('Contact phone is not listed yet.')),
      );
      return;
    }
    await launchUrl(
      Uri(scheme: 'tel', path: phone.trim()),
      mode: LaunchMode.externalApplication,
    );
  }

  Future<bool> _ensureRegisteredProvider() async {
    final myProvider = ref.read(myConstructionProviderProvider).valueOrNull;
    if (myProvider != null) return true;

    final shouldRegister = await showDialog<bool>(
      context: context,
      builder: (ctx) => AlertDialog(
        title: Text(
          'Contractor Profile Required',
          style: GoogleFonts.plusJakartaSans(fontWeight: FontWeight.w800),
        ),
        content: Text(
          'Register your business first so clients know who supplies this equipment or material.',
          style: GoogleFonts.plusJakartaSans(fontSize: 13.5),
        ),
        actions: [
          TextButton(
            onPressed: () => Navigator.of(ctx).pop(false),
            child: const Text('Cancel'),
          ),
          ElevatedButton(
            onPressed: () => Navigator.of(ctx).pop(true),
            style: ElevatedButton.styleFrom(
              backgroundColor: _modeTheme.primary,
              foregroundColor: Colors.white,
            ),
            child: const Text('Register Now'),
          ),
        ],
      ),
    );
    if (shouldRegister != true || !mounted) return false;
    final created = await RegisterContractorSheet.show(context);
    return created != null;
  }

  Future<void> _openSubmitQuote(
    ConstructionPostModel post,
    ConstructionProviderModel? myProvider,
  ) async {
    if (myProvider == null) {
      if (!await _ensureRegisteredProvider() || !mounted) return;
    }
    if (!mounted) return;
    await SubmitQuoteSheet.show(context, post: post);
  }

  Future<void> _onFabPressed() async {
    switch (_tabController.index) {
      case 0:
        if (!await _ensureRegisteredProvider() || !mounted) return;
        await AddEquipmentSheet.show(context);
      case 1:
        if (!await _ensureRegisteredProvider() || !mounted) return;
        await AddMaterialSheet.show(context);
      case 2:
        await PostRequirementSheet.show(context);
    }
  }

  @override
  Widget build(BuildContext context) {
    final bottomPad = MediaQuery.of(context).padding.bottom;

    final (fabIcon, fabLabel) = switch (_tabController.index) {
      0 => (Icons.add_circle_outline_rounded, 'Add Equipment'),
      1 => (Icons.add_shopping_cart_rounded, 'Add Material'),
      _ => (Icons.post_add_rounded, 'Post Requirement'),
    };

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
                'Supply & Quotes',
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
        bottom: TabBar(
          controller: _tabController,
          isScrollable: true,
          tabAlignment: TabAlignment.start,
          indicatorColor: _modeTheme.primary,
          labelColor: _modeTheme.primaryDark,
          unselectedLabelColor: TeritoryColors.textSecondary,
          labelStyle: GoogleFonts.plusJakartaSans(
            fontSize: 13,
            fontWeight: FontWeight.w800,
          ),
          tabs: const [
            Tab(text: 'Equipment Hire'),
            Tab(text: 'Materials Supply'),
            Tab(text: 'Site Quotes'),
          ],
        ),
      ),
      body: TabBarView(
        controller: _tabController,
        children: [
          _buildEquipmentTab(bottomPad),
          _buildMaterialsTab(bottomPad),
          _buildRequirementsTab(bottomPad),
        ],
      ),
      floatingActionButton: Padding(
        padding: EdgeInsets.only(bottom: bottomPad + 84),
        child: FloatingActionButton.extended(
          heroTag: 'equipment_materials_fab',
          onPressed: _onFabPressed,
          backgroundColor: _modeTheme.primary,
          foregroundColor: Colors.white,
          icon: Icon(fabIcon),
          label: Text(
            fabLabel,
            style: GoogleFonts.plusJakartaSans(fontWeight: FontWeight.w700),
          ),
        ),
      ),
    );
  }

  Widget _buildEquipmentTab(double bottomPad) {
    final eqAsync = ref.watch(equipmentListingsProvider);
    final categories = [
      'All',
      'JCB & Excavator',
      'Tipper & Lorry',
      'Crane & Lifting',
      'Concrete Mixer',
      'Other',
    ];

    return Column(
      children: [
        SizedBox(
          height: 50,
          child: ListView.separated(
            padding: const EdgeInsets.fromLTRB(16, 10, 16, 4),
            scrollDirection: Axis.horizontal,
            itemCount: categories.length,
            separatorBuilder: (_, _) => const SizedBox(width: 8),
            itemBuilder: (ctx, i) {
              final cat = categories[i];
              final selected = _equipmentFilter == cat;
              return ChoiceChip(
                label: Text(cat),
                selected: selected,
                selectedColor: _modeTheme.primary,
                labelStyle: GoogleFonts.plusJakartaSans(
                  fontSize: 12,
                  fontWeight: FontWeight.w700,
                  color: selected ? Colors.white : TeritoryColors.textPrimary,
                ),
                onSelected: (_) => setState(() => _equipmentFilter = cat),
              );
            },
          ),
        ),
        Expanded(
          child: eqAsync.when(
            loading: () => Center(
              child: CircularProgressIndicator(color: _modeTheme.primary),
            ),
            error: (err, _) => _TabError(
              message: err is ApiException
                  ? err.message
                  : 'Failed to load equipment listings.',
              onRetry: () =>
                  ref.read(equipmentListingsProvider.notifier).refresh(),
            ),
            data: (items) {
              final filtered = _equipmentFilter == 'All'
                  ? items
                  : items
                      .where((e) => e.category
                          .toLowerCase()
                          .contains(_equipmentFilter.split(' ').first.toLowerCase()))
                      .toList();
              if (filtered.isEmpty) {
                return _TabEmpty(
                  icon: Icons.construction_rounded,
                  title: 'No equipment listed yet',
                  subtitle: 'Providers can tap "Add Equipment" to list JCBs, Tippers, and Cranes.',
                  bottomPad: bottomPad,
                );
              }
              return RefreshIndicator(
                color: _modeTheme.primary,
                onRefresh: () =>
                    ref.read(equipmentListingsProvider.notifier).refresh(),
                child: ListView.separated(
                  padding: EdgeInsets.fromLTRB(16, 10, 16, bottomPad + 116),
                  itemCount: filtered.length,
                  separatorBuilder: (_, _) => const SizedBox(height: 12),
                  itemBuilder: (ctx, i) {
                    final eq = filtered[i];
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
                              Container(
                                padding: const EdgeInsets.all(10),
                                decoration: BoxDecoration(
                                  color: _modeTheme.primaryLight,
                                  borderRadius: BorderRadius.circular(12),
                                ),
                                child: Icon(
                                  Icons.precision_manufacturing_rounded,
                                  color: _modeTheme.primary,
                                ),
                              ),
                              const SizedBox(width: 12),
                              Expanded(
                                child: Column(
                                  crossAxisAlignment: CrossAxisAlignment.start,
                                  children: [
                                    Text(
                                      eq.name,
                                      style: GoogleFonts.plusJakartaSans(
                                        fontSize: 15.5,
                                        fontWeight: FontWeight.w800,
                                      ),
                                    ),
                                    Text(
                                      eq.category,
                                      style: GoogleFonts.plusJakartaSans(
                                        fontSize: 12,
                                        fontWeight: FontWeight.w600,
                                        color: _modeTheme.primaryDark,
                                      ),
                                    ),
                                  ],
                                ),
                              ),
                              Container(
                                padding: const EdgeInsets.symmetric(
                                  horizontal: 10,
                                  vertical: 6,
                                ),
                                decoration: BoxDecoration(
                                  color: _modeTheme.primaryLight,
                                  borderRadius: BorderRadius.circular(12),
                                ),
                                child: Text(
                                  eq.formattedRate,
                                  style: GoogleFonts.plusJakartaSans(
                                    fontSize: 13,
                                    fontWeight: FontWeight.w800,
                                    color: _modeTheme.primaryDark,
                                  ),
                                ),
                              ),
                            ],
                          ),
                          if (eq.description.isNotEmpty) ...[
                            const SizedBox(height: 8),
                            Text(
                              eq.description,
                              style: GoogleFonts.plusJakartaSans(
                                fontSize: 12.5,
                                color: TeritoryColors.textSecondary,
                              ),
                            ),
                          ],
                          const SizedBox(height: 10),
                          Row(
                            children: [
                              if (eq.providerName != null) ...[
                                Icon(
                                  eq.providerVerified
                                      ? Icons.verified_rounded
                                      : Icons.storefront_rounded,
                                  size: 14,
                                  color: _modeTheme.primary,
                                ),
                                const SizedBox(width: 4),
                                Expanded(
                                  child: Text(
                                    '${eq.providerName}${eq.providerLocality?.isNotEmpty == true ? ' • ${eq.providerLocality}' : ''}',
                                    maxLines: 1,
                                    overflow: TextOverflow.ellipsis,
                                    style: GoogleFonts.plusJakartaSans(
                                      fontSize: 12,
                                      fontWeight: FontWeight.w600,
                                      color: TeritoryColors.textSecondary,
                                    ),
                                  ),
                                ),
                              ] else
                                const Spacer(),
                              Container(
                                padding: const EdgeInsets.symmetric(
                                  horizontal: 8,
                                  vertical: 3,
                                ),
                                decoration: BoxDecoration(
                                  color: eq.isAvailable
                                      ? TeritoryColors.emeraldGreen
                                          .withValues(alpha: 0.12)
                                      : TeritoryColors.surfaceContainer,
                                  borderRadius: BorderRadius.circular(8),
                                ),
                                child: Text(
                                  eq.isAvailable ? 'Available' : 'Busy',
                                  style: GoogleFonts.plusJakartaSans(
                                    fontSize: 11,
                                    fontWeight: FontWeight.w700,
                                    color: eq.isAvailable
                                        ? TeritoryColors.emeraldGreen
                                        : TeritoryColors.textSecondary,
                                  ),
                                ),
                              ),
                              const SizedBox(width: 8),
                              ElevatedButton.icon(
                                onPressed: () => _callPhone(eq.providerPhone),
                                icon: const Icon(Icons.call_rounded, size: 15),
                                label: const Text('Hire'),
                                style: ElevatedButton.styleFrom(
                                  backgroundColor: _modeTheme.primary,
                                  foregroundColor: Colors.white,
                                  visualDensity: VisualDensity.compact,
                                  shape: RoundedRectangleBorder(
                                    borderRadius: BorderRadius.circular(10),
                                  ),
                                ),
                              ),
                            ],
                          ),
                        ],
                      ),
                    );
                  },
                ),
              );
            },
          ),
        ),
      ],
    );
  }

  Widget _buildMaterialsTab(double bottomPad) {
    final matAsync = ref.watch(materialListingsProvider);
    final categories = [
      'All',
      'M-Sand & Gravel',
      'Bricks & Blocks',
      'Cement',
      'Steel & TMT',
      'Tiles & Granite',
    ];

    return Column(
      children: [
        SizedBox(
          height: 50,
          child: ListView.separated(
            padding: const EdgeInsets.fromLTRB(16, 10, 16, 4),
            scrollDirection: Axis.horizontal,
            itemCount: categories.length,
            separatorBuilder: (_, _) => const SizedBox(width: 8),
            itemBuilder: (ctx, i) {
              final cat = categories[i];
              final selected = _materialFilter == cat;
              return ChoiceChip(
                label: Text(cat),
                selected: selected,
                selectedColor: _modeTheme.primary,
                labelStyle: GoogleFonts.plusJakartaSans(
                  fontSize: 12,
                  fontWeight: FontWeight.w700,
                  color: selected ? Colors.white : TeritoryColors.textPrimary,
                ),
                onSelected: (_) => setState(() => _materialFilter = cat),
              );
            },
          ),
        ),
        Expanded(
          child: matAsync.when(
            loading: () => Center(
              child: CircularProgressIndicator(color: _modeTheme.primary),
            ),
            error: (err, _) => _TabError(
              message: err is ApiException
                  ? err.message
                  : 'Failed to load material listings.',
              onRetry: () =>
                  ref.read(materialListingsProvider.notifier).refresh(),
            ),
            data: (items) {
              final filtered = _materialFilter == 'All'
                  ? items
                  : items
                      .where((m) =>
                          m.category.toLowerCase().contains(
                              _materialFilter.split(' ').first.toLowerCase()) ||
                          m.name.toLowerCase().contains(
                              _materialFilter.split(' ').first.toLowerCase()))
                      .toList();
              if (filtered.isEmpty) {
                return _TabEmpty(
                  icon: Icons.inventory_2_rounded,
                  title: 'No materials listed yet',
                  subtitle:
                      'Suppliers can list M-Sand, Red Bricks, Cement bags, and TMT Steel.',
                  bottomPad: bottomPad,
                );
              }
              return RefreshIndicator(
                color: _modeTheme.primary,
                onRefresh: () =>
                    ref.read(materialListingsProvider.notifier).refresh(),
                child: ListView.separated(
                  padding: EdgeInsets.fromLTRB(16, 10, 16, bottomPad + 116),
                  itemCount: filtered.length,
                  separatorBuilder: (_, _) => const SizedBox(height: 12),
                  itemBuilder: (ctx, i) {
                    final mat = filtered[i];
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
                              Container(
                                padding: const EdgeInsets.all(10),
                                decoration: BoxDecoration(
                                  color: _modeTheme.primaryLight,
                                  borderRadius: BorderRadius.circular(12),
                                ),
                                child: Icon(
                                  Icons.inventory_2_rounded,
                                  color: _modeTheme.primary,
                                ),
                              ),
                              const SizedBox(width: 12),
                              Expanded(
                                child: Column(
                                  crossAxisAlignment: CrossAxisAlignment.start,
                                  children: [
                                    Text(
                                      mat.name,
                                      style: GoogleFonts.plusJakartaSans(
                                        fontSize: 15.5,
                                        fontWeight: FontWeight.w800,
                                      ),
                                    ),
                                    Text(
                                      '${mat.category} • Min: ${mat.minOrder}',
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
                                  vertical: 6,
                                ),
                                decoration: BoxDecoration(
                                  color: _modeTheme.primaryLight,
                                  borderRadius: BorderRadius.circular(12),
                                ),
                                child: Text(
                                  mat.formattedPrice,
                                  style: GoogleFonts.plusJakartaSans(
                                    fontSize: 13,
                                    fontWeight: FontWeight.w800,
                                    color: _modeTheme.primaryDark,
                                  ),
                                ),
                              ),
                            ],
                          ),
                          const SizedBox(height: 10),
                          Row(
                            children: [
                              if (mat.deliveryAvailable)
                                Container(
                                  padding: const EdgeInsets.symmetric(
                                    horizontal: 8,
                                    vertical: 3,
                                  ),
                                  decoration: BoxDecoration(
                                    color: TeritoryColors.emeraldGreen
                                        .withValues(alpha: 0.12),
                                    borderRadius: BorderRadius.circular(8),
                                  ),
                                  child: Row(
                                    mainAxisSize: MainAxisSize.min,
                                    children: [
                                      const Icon(
                                        Icons.local_shipping_outlined,
                                        size: 13,
                                        color: TeritoryColors.emeraldGreen,
                                      ),
                                      const SizedBox(width: 4),
                                      Text(
                                        'Site Delivery',
                                        style: GoogleFonts.plusJakartaSans(
                                          fontSize: 11,
                                          fontWeight: FontWeight.w700,
                                          color: TeritoryColors.emeraldGreen,
                                        ),
                                      ),
                                    ],
                                  ),
                                ),
                              const SizedBox(width: 8),
                              Expanded(
                                child: Text(
                                  mat.providerName ?? '',
                                  maxLines: 1,
                                  overflow: TextOverflow.ellipsis,
                                  style: GoogleFonts.plusJakartaSans(
                                    fontSize: 12,
                                    fontWeight: FontWeight.w600,
                                    color: TeritoryColors.textSecondary,
                                  ),
                                ),
                              ),
                              ElevatedButton.icon(
                                onPressed: () => _callPhone(mat.providerPhone),
                                icon: const Icon(Icons.call_rounded, size: 15),
                                label: const Text('Order'),
                                style: ElevatedButton.styleFrom(
                                  backgroundColor: _modeTheme.primary,
                                  foregroundColor: Colors.white,
                                  visualDensity: VisualDensity.compact,
                                  shape: RoundedRectangleBorder(
                                    borderRadius: BorderRadius.circular(10),
                                  ),
                                ),
                              ),
                            ],
                          ),
                        ],
                      ),
                    );
                  },
                ),
              );
            },
          ),
        ),
      ],
    );
  }

  Widget _buildRequirementsTab(double bottomPad) {
    final postsAsync = ref.watch(constructionPostsProvider);
    final currentUser = ref.watch(currentUserProvider);
    final myProvider = ref.watch(myConstructionProviderProvider).valueOrNull;

    return postsAsync.when(
      loading: () => Center(
        child: CircularProgressIndicator(color: _modeTheme.primary),
      ),
      error: (err, _) => _TabError(
        message: err is ApiException
            ? err.message
            : 'Failed to load site requirements.',
        onRetry: () => ref.read(constructionPostsProvider.notifier).refresh(),
      ),
      data: (posts) {
        if (posts.isEmpty) {
          return _TabEmpty(
            icon: Icons.request_quote_rounded,
            title: 'No site requirements posted',
            subtitle:
                'Post a requirement to collect quotes from local contractors and suppliers.',
            bottomPad: bottomPad,
          );
        }

        return RefreshIndicator(
          color: _modeTheme.primary,
          onRefresh: () =>
              ref.read(constructionPostsProvider.notifier).refresh(),
          child: ListView.separated(
            padding: EdgeInsets.fromLTRB(16, 12, 16, bottomPad + 116),
            itemCount: posts.length,
            separatorBuilder: (_, _) => const SizedBox(height: 12),
            itemBuilder: (ctx, i) {
              final post = posts[i];
              final isMine =
                  currentUser.id.isNotEmpty && post.posterId == currentUser.id;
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
                        Container(
                          padding: const EdgeInsets.all(9),
                          decoration: BoxDecoration(
                            color: _modeTheme.primaryLight,
                            borderRadius: BorderRadius.circular(12),
                          ),
                          child: Icon(
                            post.category.icon,
                            size: 20,
                            color: _modeTheme.primary,
                          ),
                        ),
                        const SizedBox(width: 10),
                        Expanded(
                          child: Column(
                            crossAxisAlignment: CrossAxisAlignment.start,
                            children: [
                              Text(
                                post.category.title,
                                style: GoogleFonts.plusJakartaSans(
                                  fontSize: 15,
                                  fontWeight: FontWeight.w800,
                                ),
                              ),
                              if (post.subType.isNotEmpty)
                                Text(
                                  post.subType,
                                  style: GoogleFonts.plusJakartaSans(
                                    fontSize: 12,
                                    fontWeight: FontWeight.w600,
                                    color: _modeTheme.primaryDark,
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
                            color: post.status == ConstructionPostStatus.assigned
                                ? TeritoryColors.emeraldGreen
                                    .withValues(alpha: 0.14)
                                : _modeTheme.primaryLight,
                            borderRadius: BorderRadius.circular(10),
                          ),
                          child: Text(
                            post.status.label,
                            style: GoogleFonts.plusJakartaSans(
                              fontSize: 11,
                              fontWeight: FontWeight.w800,
                              color:
                                  post.status == ConstructionPostStatus.assigned
                                      ? TeritoryColors.emeraldGreen
                                      : _modeTheme.primaryDark,
                            ),
                          ),
                        ),
                      ],
                    ),
                    const SizedBox(height: 10),
                    Text(
                      post.description,
                      style: GoogleFonts.plusJakartaSans(
                        fontSize: 13.5,
                        color: TeritoryColors.textPrimary,
                      ),
                    ),
                    if (post.photos.isNotEmpty) ...[
                      const SizedBox(height: 10),
                      SizedBox(
                        height: 68,
                        child: ListView.separated(
                          scrollDirection: Axis.horizontal,
                          itemCount: post.photos.length,
                          separatorBuilder: (_, _) => const SizedBox(width: 8),
                          itemBuilder: (_, idx) => ClipRRect(
                            borderRadius: BorderRadius.circular(10),
                            child: CachedNetworkImage(
                              imageUrl: post.photos[idx],
                              width: 84,
                              height: 68,
                              fit: BoxFit.cover,
                            ),
                          ),
                        ),
                      ),
                    ],
                    const SizedBox(height: 10),
                    Wrap(
                      spacing: 8,
                      runSpacing: 6,
                      children: [
                        _MiniMeta(
                          icon: Icons.currency_rupee_rounded,
                          text: post.budgetLabel,
                        ),
                        _MiniMeta(
                          icon: Icons.schedule_rounded,
                          text: post.timeline,
                        ),
                        if (post.locality.isNotEmpty)
                          _MiniMeta(
                            icon: Icons.location_on_outlined,
                            text: post.locality,
                          ),
                        _MiniMeta(
                          icon: Icons.format_quote_rounded,
                          text: '${post.quotesCount} quotes',
                        ),
                      ],
                    ),
                    const SizedBox(height: 12),
                    Row(
                      children: [
                        Expanded(
                          child: OutlinedButton.icon(
                            onPressed: () => AcceptQuoteSheet.show(
                              context,
                              post: post,
                              canAccept: isMine,
                            ),
                            icon: const Icon(Icons.list_alt_rounded, size: 16),
                            label: Text(
                              isMine
                                  ? 'View Quotes (${post.quotesCount})'
                                  : 'Quotes (${post.quotesCount})',
                              style: GoogleFonts.plusJakartaSans(
                                fontWeight: FontWeight.w700,
                              ),
                            ),
                            style: OutlinedButton.styleFrom(
                              foregroundColor: _modeTheme.primaryDark,
                              side: BorderSide(color: _modeTheme.primary),
                              shape: RoundedRectangleBorder(
                                borderRadius: BorderRadius.circular(12),
                              ),
                            ),
                          ),
                        ),
                        if (!isMine &&
                            post.status != ConstructionPostStatus.assigned &&
                            post.status != ConstructionPostStatus.completed) ...[
                          const SizedBox(width: 10),
                          Expanded(
                            child: ElevatedButton.icon(
                              onPressed: () =>
                                  _openSubmitQuote(post, myProvider),
                              icon: const Icon(Icons.send_rounded, size: 16),
                              label: Text(
                                'Submit Quote',
                                style: GoogleFonts.plusJakartaSans(
                                  fontWeight: FontWeight.w700,
                                ),
                              ),
                              style: ElevatedButton.styleFrom(
                                backgroundColor: _modeTheme.primary,
                                foregroundColor: Colors.white,
                                shape: RoundedRectangleBorder(
                                  borderRadius: BorderRadius.circular(12),
                                ),
                              ),
                            ),
                          ),
                        ],
                      ],
                    ),
                  ],
                ),
              );
            },
          ),
        );
      },
    );
  }
}

class _MiniMeta extends StatelessWidget {
  final IconData icon;
  final String text;
  const _MiniMeta({required this.icon, required this.text});

  @override
  Widget build(BuildContext context) {
    return Container(
      padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 4),
      decoration: BoxDecoration(
        color: TeritoryColors.surfaceContainer,
        borderRadius: BorderRadius.circular(10),
      ),
      child: Row(
        mainAxisSize: MainAxisSize.min,
        children: [
          Icon(icon, size: 13, color: TeritoryColors.textSecondary),
          const SizedBox(width: 4),
          Text(
            text,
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

class _TabError extends StatelessWidget {
  final String message;
  final VoidCallback onRetry;
  const _TabError({required this.message, required this.onRetry});

  @override
  Widget build(BuildContext context) {
    return Center(
      child: Padding(
        padding: const EdgeInsets.all(24),
        child: Column(
          mainAxisSize: MainAxisSize.min,
          children: [
            Icon(
              Icons.error_outline_rounded,
              size: 40,
              color: TeritoryModeTheme.constructions.primary,
            ),
            const SizedBox(height: 10),
            Text(
              message,
              textAlign: TextAlign.center,
              style: GoogleFonts.plusJakartaSans(
                color: TeritoryColors.textSecondary,
                fontWeight: FontWeight.w600,
              ),
            ),
            const SizedBox(height: 12),
            ElevatedButton(
              onPressed: onRetry,
              style: ElevatedButton.styleFrom(
                backgroundColor: TeritoryModeTheme.constructions.primary,
                foregroundColor: Colors.white,
              ),
              child: const Text('Retry'),
            ),
          ],
        ),
      ),
    );
  }
}

class _TabEmpty extends StatelessWidget {
  final IconData icon;
  final String title;
  final String subtitle;
  final double bottomPad;

  const _TabEmpty({
    required this.icon,
    required this.title,
    required this.subtitle,
    required this.bottomPad,
  });

  @override
  Widget build(BuildContext context) {
    return Center(
      child: Padding(
        padding: EdgeInsets.fromLTRB(28, 24, 28, bottomPad + 110),
        child: Column(
          mainAxisSize: MainAxisSize.min,
          children: [
            Container(
              padding: const EdgeInsets.all(16),
              decoration: BoxDecoration(
                color: TeritoryModeTheme.constructions.primaryLight,
                shape: BoxShape.circle,
              ),
              child: Icon(
                icon,
                size: 36,
                color: TeritoryModeTheme.constructions.primary,
              ),
            ),
            const SizedBox(height: 12),
            Text(
              title,
              style: GoogleFonts.plusJakartaSans(
                fontSize: 16,
                fontWeight: FontWeight.w800,
              ),
            ),
            const SizedBox(height: 6),
            Text(
              subtitle,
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
}

// ─── ADD EQUIPMENT SHEET ───────────────────────────────────────────────

class AddEquipmentSheet extends ConsumerStatefulWidget {
  const AddEquipmentSheet({super.key});

  static Future<EquipmentListingModel?> show(BuildContext context) {
    return showModalBottomSheet<EquipmentListingModel>(
      context: context,
      isScrollControlled: true,
      backgroundColor: Colors.transparent,
      builder: (_) => const AddEquipmentSheet(),
    );
  }

  @override
  ConsumerState<AddEquipmentSheet> createState() => _AddEquipmentSheetState();
}

class _AddEquipmentSheetState extends ConsumerState<AddEquipmentSheet> {
  final _formKey = GlobalKey<FormState>();
  final _nameCtrl = TextEditingController();
  final _rateCtrl = TextEditingController();
  final _descCtrl = TextEditingController();

  String _category = 'JCB & Excavator';
  String _rateType = 'HOURLY';
  bool _isAvailable = true;
  bool _saving = false;

  static const _categories = [
    'JCB & Excavator',
    'Tipper & Lorry',
    'Crane & Lifting',
    'Concrete Mixer',
    'Earthwork Machinery',
    'Other',
  ];

  static const _rateTypes = ['HOURLY', 'DAILY', 'LOAD', 'TRIP'];

  @override
  void dispose() {
    _nameCtrl.dispose();
    _rateCtrl.dispose();
    _descCtrl.dispose();
    super.dispose();
  }

  Future<void> _submit() async {
    if (_saving) return;
    if (!(_formKey.currentState?.validate() ?? false)) return;
    final rate = double.tryParse(_rateCtrl.text.trim());
    if (rate == null || rate <= 0) return;

    setState(() => _saving = true);
    try {
      final created =
          await ref.read(equipmentListingsProvider.notifier).addEquipment(
                name: _nameCtrl.text.trim(),
                category: _category,
                rateType: _rateType,
                rate: rate,
                description: _descCtrl.text.trim(),
                isAvailable: _isAvailable,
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
      child: SingleChildScrollView(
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
                'Add Equipment for Hire',
                style: GoogleFonts.plusJakartaSans(
                  fontSize: 17,
                  fontWeight: FontWeight.w800,
                ),
              ),
              const SizedBox(height: 14),
              TextFormField(
                controller: _nameCtrl,
                validator: (v) => (v == null || v.trim().isEmpty)
                    ? 'Enter equipment name'
                    : null,
                decoration: InputDecoration(
                  labelText: 'Equipment Name (e.g. JCB 3DX Backhoe)',
                  filled: true,
                  fillColor: TeritoryColors.background,
                  border: OutlineInputBorder(
                    borderRadius: BorderRadius.circular(14),
                  ),
                ),
              ),
              const SizedBox(height: 12),
              DropdownButtonFormField<String>(
                initialValue: _category,
                decoration: InputDecoration(
                  labelText: 'Category',
                  filled: true,
                  fillColor: TeritoryColors.background,
                  border: OutlineInputBorder(
                    borderRadius: BorderRadius.circular(14),
                  ),
                ),
                items: [
                  for (final c in _categories)
                    DropdownMenuItem(value: c, child: Text(c)),
                ],
                onChanged: (v) {
                  if (v != null) setState(() => _category = v);
                },
              ),
              const SizedBox(height: 12),
              Row(
                children: [
                  Expanded(
                    child: TextFormField(
                      controller: _rateCtrl,
                      keyboardType: TextInputType.number,
                      validator: (v) {
                        final parsed = double.tryParse(v?.trim() ?? '');
                        if (parsed == null || parsed <= 0) {
                          return 'Enter valid rate';
                        }
                        return null;
                      },
                      decoration: InputDecoration(
                        labelText: 'Rate (₹)',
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
                    child: DropdownButtonFormField<String>(
                      initialValue: _rateType,
                      decoration: InputDecoration(
                        labelText: 'Per',
                        filled: true,
                        fillColor: TeritoryColors.background,
                        border: OutlineInputBorder(
                          borderRadius: BorderRadius.circular(14),
                        ),
                      ),
                      items: [
                        for (final rt in _rateTypes)
                          DropdownMenuItem(value: rt, child: Text(rt)),
                      ],
                      onChanged: (v) {
                        if (v != null) setState(() => _rateType = v);
                      },
                    ),
                  ),
                ],
              ),
              const SizedBox(height: 12),
              TextFormField(
                controller: _descCtrl,
                maxLines: 2,
                decoration: InputDecoration(
                  labelText: 'Specs / Operator Included',
                  filled: true,
                  fillColor: TeritoryColors.background,
                  border: OutlineInputBorder(
                    borderRadius: BorderRadius.circular(14),
                  ),
                ),
              ),
              SwitchListTile(
                contentPadding: EdgeInsets.zero,
                title: Text(
                  'Currently Available',
                  style: GoogleFonts.plusJakartaSans(
                    fontWeight: FontWeight.w700,
                    fontSize: 14,
                  ),
                ),
                activeTrackColor: modeTheme.primary,
                value: _isAvailable,
                onChanged: (v) => setState(() => _isAvailable = v),
              ),
              const SizedBox(height: 8),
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
                          'Publish Equipment',
                          style: GoogleFonts.plusJakartaSans(
                            fontWeight: FontWeight.w800,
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
}

// ─── ADD MATERIAL SHEET ────────────────────────────────────────────────

class AddMaterialSheet extends ConsumerStatefulWidget {
  const AddMaterialSheet({super.key});

  static Future<MaterialListingModel?> show(BuildContext context) {
    return showModalBottomSheet<MaterialListingModel>(
      context: context,
      isScrollControlled: true,
      backgroundColor: Colors.transparent,
      builder: (_) => const AddMaterialSheet(),
    );
  }

  @override
  ConsumerState<AddMaterialSheet> createState() => _AddMaterialSheetState();
}

class _AddMaterialSheetState extends ConsumerState<AddMaterialSheet> {
  final _formKey = GlobalKey<FormState>();
  final _nameCtrl = TextEditingController();
  final _priceCtrl = TextEditingController();
  final _minOrderCtrl = TextEditingController(text: '1 load');

  String _category = 'M-Sand & Gravel';
  String _unit = 'load';
  bool _deliveryAvailable = true;
  bool _saving = false;

  static const _categories = [
    'M-Sand & Gravel',
    'Bricks & Blocks',
    'Cement',
    'Steel & TMT',
    'Tiles & Granite',
    'Other',
  ];

  static const _units = ['load', 'bag', 'ton', 'piece', 'sqft', 'cft'];

  @override
  void dispose() {
    _nameCtrl.dispose();
    _priceCtrl.dispose();
    _minOrderCtrl.dispose();
    super.dispose();
  }

  Future<void> _submit() async {
    if (_saving) return;
    if (!(_formKey.currentState?.validate() ?? false)) return;
    final price = double.tryParse(_priceCtrl.text.trim());
    if (price == null || price <= 0) return;

    setState(() => _saving = true);
    try {
      final created =
          await ref.read(materialListingsProvider.notifier).addMaterial(
                name: _nameCtrl.text.trim(),
                category: _category,
                unitPrice: price,
                unit: _unit,
                minOrder: _minOrderCtrl.text.trim().isEmpty
                    ? '1 $_unit'
                    : _minOrderCtrl.text.trim(),
                deliveryAvailable: _deliveryAvailable,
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
      child: SingleChildScrollView(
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
                'Add Material Listing',
                style: GoogleFonts.plusJakartaSans(
                  fontSize: 17,
                  fontWeight: FontWeight.w800,
                ),
              ),
              const SizedBox(height: 14),
              TextFormField(
                controller: _nameCtrl,
                validator: (v) => (v == null || v.trim().isEmpty)
                    ? 'Enter material name'
                    : null,
                decoration: InputDecoration(
                  labelText: 'Material Name (e.g. Double Washed M-Sand)',
                  filled: true,
                  fillColor: TeritoryColors.background,
                  border: OutlineInputBorder(
                    borderRadius: BorderRadius.circular(14),
                  ),
                ),
              ),
              const SizedBox(height: 12),
              DropdownButtonFormField<String>(
                initialValue: _category,
                decoration: InputDecoration(
                  labelText: 'Category',
                  filled: true,
                  fillColor: TeritoryColors.background,
                  border: OutlineInputBorder(
                    borderRadius: BorderRadius.circular(14),
                  ),
                ),
                items: [
                  for (final c in _categories)
                    DropdownMenuItem(value: c, child: Text(c)),
                ],
                onChanged: (v) {
                  if (v != null) setState(() => _category = v);
                },
              ),
              const SizedBox(height: 12),
              Row(
                children: [
                  Expanded(
                    child: TextFormField(
                      controller: _priceCtrl,
                      keyboardType: TextInputType.number,
                      validator: (v) {
                        final parsed = double.tryParse(v?.trim() ?? '');
                        if (parsed == null || parsed <= 0) {
                          return 'Enter valid price';
                        }
                        return null;
                      },
                      decoration: InputDecoration(
                        labelText: 'Unit Price (₹)',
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
                    child: DropdownButtonFormField<String>(
                      initialValue: _unit,
                      decoration: InputDecoration(
                        labelText: 'Unit',
                        filled: true,
                        fillColor: TeritoryColors.background,
                        border: OutlineInputBorder(
                          borderRadius: BorderRadius.circular(14),
                        ),
                      ),
                      items: [
                        for (final u in _units)
                          DropdownMenuItem(value: u, child: Text(u)),
                      ],
                      onChanged: (v) {
                        if (v != null) setState(() => _unit = v);
                      },
                    ),
                  ),
                ],
              ),
              const SizedBox(height: 12),
              TextFormField(
                controller: _minOrderCtrl,
                decoration: InputDecoration(
                  labelText: 'Minimum Order (e.g. 1 load / 50 bags)',
                  filled: true,
                  fillColor: TeritoryColors.background,
                  border: OutlineInputBorder(
                    borderRadius: BorderRadius.circular(14),
                  ),
                ),
              ),
              SwitchListTile(
                contentPadding: EdgeInsets.zero,
                title: Text(
                  'Site Delivery Available',
                  style: GoogleFonts.plusJakartaSans(
                    fontWeight: FontWeight.w700,
                    fontSize: 14,
                  ),
                ),
                activeTrackColor: modeTheme.primary,
                value: _deliveryAvailable,
                onChanged: (v) => setState(() => _deliveryAvailable = v),
              ),
              const SizedBox(height: 8),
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
                          'Publish Material',
                          style: GoogleFonts.plusJakartaSans(
                            fontWeight: FontWeight.w800,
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
}

// ─── SUBMIT QUOTE SHEET ────────────────────────────────────────────────

class SubmitQuoteSheet extends ConsumerStatefulWidget {
  final ConstructionPostModel post;
  const SubmitQuoteSheet({super.key, required this.post});

  static Future<ConstructionQuoteModel?> show(
    BuildContext context, {
    required ConstructionPostModel post,
  }) {
    return showModalBottomSheet<ConstructionQuoteModel>(
      context: context,
      isScrollControlled: true,
      backgroundColor: Colors.transparent,
      builder: (_) => SubmitQuoteSheet(post: post),
    );
  }

  @override
  ConsumerState<SubmitQuoteSheet> createState() => _SubmitQuoteSheetState();
}

class _SubmitQuoteSheetState extends ConsumerState<SubmitQuoteSheet> {
  final _formKey = GlobalKey<FormState>();
  final _amountCtrl = TextEditingController();
  final _notesCtrl = TextEditingController();
  bool _submitting = false;

  @override
  void dispose() {
    _amountCtrl.dispose();
    _notesCtrl.dispose();
    super.dispose();
  }

  Future<void> _submit() async {
    if (_submitting) return;
    if (!(_formKey.currentState?.validate() ?? false)) return;
    final amount = double.tryParse(_amountCtrl.text.trim());
    if (amount == null || amount <= 0) return;

    setState(() => _submitting = true);
    try {
      final quote =
          await ref.read(constructionPostsProvider.notifier).submitQuote(
                postId: widget.post.id,
                amount: amount,
                notes: _notesCtrl.text.trim(),
              );
      if (!mounted) return;
      Navigator.of(context).pop(quote);
      ScaffoldMessenger.of(context).showSnackBar(
        const SnackBar(content: Text('Quote submitted successfully!')),
      );
    } on ApiException catch (e) {
      if (!mounted) return;
      ScaffoldMessenger.of(context).showSnackBar(
        SnackBar(
          content: Text(e.message),
          backgroundColor: TeritoryColors.expiredRed,
        ),
      );
    } finally {
      if (mounted) setState(() => _submitting = false);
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
              'Submit Quote',
              style: GoogleFonts.plusJakartaSans(
                fontSize: 17,
                fontWeight: FontWeight.w800,
              ),
            ),
            const SizedBox(height: 4),
            Text(
              '${widget.post.category.title}${widget.post.subType.isNotEmpty ? ' • ${widget.post.subType}' : ''}',
              style: GoogleFonts.plusJakartaSans(
                fontSize: 12.5,
                color: modeTheme.primaryDark,
                fontWeight: FontWeight.w700,
              ),
            ),
            const SizedBox(height: 14),
            TextFormField(
              controller: _amountCtrl,
              keyboardType: TextInputType.number,
              validator: (v) {
                final parsed = double.tryParse(v?.trim() ?? '');
                if (parsed == null || parsed <= 0) {
                  return 'Enter quoted amount in ₹';
                }
                return null;
              },
              decoration: InputDecoration(
                labelText: 'Total Quote Amount (₹)',
                prefixIcon: const Icon(Icons.currency_rupee_rounded),
                filled: true,
                fillColor: TeritoryColors.background,
                border: OutlineInputBorder(
                  borderRadius: BorderRadius.circular(14),
                ),
              ),
            ),
            const SizedBox(height: 12),
            TextFormField(
              controller: _notesCtrl,
              maxLines: 3,
              decoration: InputDecoration(
                labelText: 'Inclusions, Timeline & Terms',
                hintText: 'e.g. Includes labor, machinery & 3-day completion',
                filled: true,
                fillColor: TeritoryColors.background,
                border: OutlineInputBorder(
                  borderRadius: BorderRadius.circular(14),
                ),
              ),
            ),
            const SizedBox(height: 16),
            SizedBox(
              width: double.infinity,
              child: ElevatedButton(
                onPressed: _submitting ? null : _submit,
                style: ElevatedButton.styleFrom(
                  backgroundColor: modeTheme.primary,
                  foregroundColor: Colors.white,
                  padding: const EdgeInsets.symmetric(vertical: 14),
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
                        'Send Quote',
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

// ─── ACCEPT QUOTE SHEET ────────────────────────────────────────────────

class AcceptQuoteSheet extends ConsumerStatefulWidget {
  final ConstructionPostModel post;
  final bool canAccept;

  const AcceptQuoteSheet({
    super.key,
    required this.post,
    required this.canAccept,
  });

  static Future<void> show(
    BuildContext context, {
    required ConstructionPostModel post,
    required bool canAccept,
  }) {
    return showModalBottomSheet<void>(
      context: context,
      isScrollControlled: true,
      backgroundColor: Colors.transparent,
      builder: (_) => AcceptQuoteSheet(post: post, canAccept: canAccept),
    );
  }

  @override
  ConsumerState<AcceptQuoteSheet> createState() => _AcceptQuoteSheetState();
}

class _AcceptQuoteSheetState extends ConsumerState<AcceptQuoteSheet> {
  String? _acceptingQuoteId;

  Future<void> _accept(ConstructionQuoteModel quote) async {
    if (_acceptingQuoteId != null) return;
    setState(() => _acceptingQuoteId = quote.id);
    try {
      await ref.read(constructionPostsProvider.notifier).acceptQuote(
            postId: widget.post.id,
            quoteId: quote.id,
          );
      ref.invalidate(constructionPostDetailProvider(widget.post.id));
      if (!mounted) return;
      Navigator.of(context).pop();
      ScaffoldMessenger.of(context).showSnackBar(
        SnackBar(
          content: Text('Accepted quote from ${quote.providerName}!'),
        ),
      );
    } on ApiException catch (e) {
      if (!mounted) return;
      ScaffoldMessenger.of(context).showSnackBar(
        SnackBar(
          content: Text(e.message),
          backgroundColor: TeritoryColors.expiredRed,
        ),
      );
    } finally {
      if (mounted) setState(() => _acceptingQuoteId = null);
    }
  }

  @override
  Widget build(BuildContext context) {
    final modeTheme = TeritoryModeTheme.constructions;
    final detailAsync =
        ref.watch(constructionPostDetailProvider(widget.post.id));
    final resolvedPost = detailAsync.valueOrNull ?? widget.post;
    final quotes = resolvedPost.quotes;

    return Container(
      height: MediaQuery.of(context).size.height * 0.72,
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
                Icon(Icons.format_quote_rounded, color: modeTheme.primary),
                const SizedBox(width: 8),
                Expanded(
                  child: Text(
                    'Submitted Quotes (${quotes.length})',
                    style: GoogleFonts.plusJakartaSans(
                      fontSize: 17,
                      fontWeight: FontWeight.w800,
                    ),
                  ),
                ),
              ],
            ),
          ),
          const Divider(height: 1),
          Expanded(
            child: detailAsync.isLoading && quotes.isEmpty
                ? Center(
                    child: CircularProgressIndicator(color: modeTheme.primary),
                  )
                : quotes.isEmpty
                    ? Center(
                        child: Text(
                          'No quotes submitted yet.',
                          style: GoogleFonts.plusJakartaSans(
                            color: TeritoryColors.textSecondary,
                            fontWeight: FontWeight.w600,
                          ),
                        ),
                      )
                    : ListView.separated(
                        padding: EdgeInsets.fromLTRB(
                          16,
                          14,
                          16,
                          MediaQuery.of(context).padding.bottom + 20,
                        ),
                        itemCount: quotes.length,
                        separatorBuilder: (_, _) => const SizedBox(height: 10),
                        itemBuilder: (ctx, i) {
                          final q = quotes[i];
                          final isAccepted = q.status == QuoteStatus.accepted;
                          final isBusy = _acceptingQuoteId == q.id;
                          return Container(
                            padding: const EdgeInsets.all(14),
                            decoration: BoxDecoration(
                              color: isAccepted
                                  ? TeritoryColors.emeraldGreen
                                      .withValues(alpha: 0.08)
                                  : TeritoryColors.background,
                              borderRadius: BorderRadius.circular(16),
                              border: Border.all(
                                color: isAccepted
                                    ? TeritoryColors.emeraldGreen
                                    : TeritoryColors.border,
                              ),
                            ),
                            child: Column(
                              crossAxisAlignment: CrossAxisAlignment.start,
                              children: [
                                Row(
                                  children: [
                                    Expanded(
                                      child: Row(
                                        children: [
                                          Flexible(
                                            child: Text(
                                              q.providerName,
                                              style: GoogleFonts.plusJakartaSans(
                                                fontSize: 15,
                                                fontWeight: FontWeight.w800,
                                              ),
                                            ),
                                          ),
                                          if (q.providerVerified) ...[
                                            const SizedBox(width: 4),
                                            Icon(
                                              Icons.verified_rounded,
                                              size: 16,
                                              color: modeTheme.primary,
                                            ),
                                          ],
                                        ],
                                      ),
                                    ),
                                    Text(
                                      formatInr(q.amount),
                                      style: GoogleFonts.plusJakartaSans(
                                        fontSize: 16,
                                        fontWeight: FontWeight.w800,
                                        color: modeTheme.primaryDark,
                                      ),
                                    ),
                                  ],
                                ),
                                if (q.notes.isNotEmpty) ...[
                                  const SizedBox(height: 6),
                                  Text(
                                    q.notes,
                                    style: GoogleFonts.plusJakartaSans(
                                      fontSize: 12.5,
                                      color: TeritoryColors.textSecondary,
                                    ),
                                  ),
                                ],
                                const SizedBox(height: 10),
                                Row(
                                  children: [
                                    Text(
                                      '★ ${q.providerRating.toStringAsFixed(1)} • ${q.status.label}',
                                      style: GoogleFonts.plusJakartaSans(
                                        fontSize: 12,
                                        fontWeight: FontWeight.w700,
                                        color: isAccepted
                                            ? TeritoryColors.emeraldGreen
                                            : TeritoryColors.textSecondary,
                                      ),
                                    ),
                                    const Spacer(),
                                    if (widget.canAccept &&
                                        q.status == QuoteStatus.pending &&
                                        resolvedPost.status !=
                                            ConstructionPostStatus.assigned)
                                      ElevatedButton(
                                        onPressed:
                                            isBusy ? null : () => _accept(q),
                                        style: ElevatedButton.styleFrom(
                                          backgroundColor: modeTheme.primary,
                                          foregroundColor: Colors.white,
                                          visualDensity: VisualDensity.compact,
                                          shape: RoundedRectangleBorder(
                                            borderRadius:
                                                BorderRadius.circular(10),
                                          ),
                                        ),
                                        child: isBusy
                                            ? const SizedBox(
                                                width: 14,
                                                height: 14,
                                                child:
                                                    CircularProgressIndicator(
                                                  strokeWidth: 2,
                                                  color: Colors.white,
                                                ),
                                              )
                                            : const Text('Accept Quote'),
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
