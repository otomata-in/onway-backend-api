import 'package:cached_network_image/cached_network_image.dart';
import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:google_fonts/google_fonts.dart';
import 'package:intl/intl.dart';
import 'package:url_launcher/url_launcher.dart';

import '../../../core/config/app_config.dart';
import '../../../core/providers/auth_provider.dart';
import '../../../core/providers/location_provider.dart';
import '../../../core/services/api_service.dart';
import '../../../core/services/location_service.dart';
import '../../../core/theme/mode_theme.dart';
import '../../../core/theme/teritory_theme.dart';
import '../../../core/widgets/mode_top_bar.dart';
import '../application/real_estate_provider.dart';
import '../data/real_estate_models.dart';
import 'property_map_screen.dart';

class MyPropertiesScreen extends ConsumerStatefulWidget {
  const MyPropertiesScreen({super.key});

  @override
  ConsumerState<MyPropertiesScreen> createState() => _MyPropertiesScreenState();
}

class _MyPropertiesScreenState extends ConsumerState<MyPropertiesScreen>
    with SingleTickerProviderStateMixin {
  late final TabController _tabController;

  @override
  void initState() {
    super.initState();
    _tabController = TabController(length: 3, vsync: this);
  }

  @override
  void dispose() {
    _tabController.dispose();
    super.dispose();
  }

  Future<void> _openCreateListing() async {
    final loc =
        ref.read(mapLocationProvider).valueOrNull ?? MapLocation.fallback;
    final created = await ListPropertySheet.show(
      context,
      initialCenter: loc.coordinates,
    );
    if (!mounted || created == null) return;
    _toast('Published "${created.title}"');
  }

  Future<void> _markSold(PropertyListing property) async {
    final confirmed = await showDialog<bool>(
      context: context,
      builder: (ctx) => AlertDialog(
        shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(18)),
        title: const Text('Mark Property as Sold?'),
        content: Text(
          '"${property.title}" will be marked as SOLD across the map and listings feed.',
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
            child: const Text('Mark Sold'),
          ),
        ],
      ),
    );
    if (confirmed != true || !mounted) return;
    try {
      await ref.read(myPropertiesProvider.notifier).markAsSold(property.id);
      _toast('Marked as SOLD');
    } on ApiException catch (e) {
      _toast(e.message, error: true);
    } catch (_) {
      _toast('Could not update listing status', error: true);
    }
  }

  Future<void> _deleteListing(PropertyListing property) async {
    final confirmed = await showDialog<bool>(
      context: context,
      builder: (ctx) => AlertDialog(
        shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(18)),
        title: const Text('Delete Listing?'),
        content: Text(
          'Permanently remove "${property.title}"? This action cannot be undone.',
        ),
        actions: [
          TextButton(
            onPressed: () => Navigator.of(ctx).pop(false),
            child: const Text('Cancel'),
          ),
          FilledButton(
            onPressed: () => Navigator.of(ctx).pop(true),
            style: FilledButton.styleFrom(
              backgroundColor: TeritoryColors.expiredRed,
            ),
            child: const Text('Delete'),
          ),
        ],
      ),
    );
    if (confirmed != true || !mounted) return;
    try {
      await ref.read(myPropertiesProvider.notifier).deleteListing(property.id);
      _toast('Listing deleted');
    } on ApiException catch (e) {
      _toast(e.message, error: true);
    } catch (_) {
      _toast('Could not delete listing', error: true);
    }
  }

  Future<void> _openEditSheet(PropertyListing property) async {
    await showModalBottomSheet<void>(
      context: context,
      isScrollControlled: true,
      backgroundColor: Colors.transparent,
      builder: (_) => _EditPropertySheet(
        property: property,
        onSave: ({
          required String title,
          required double price,
          required double area,
          required String areaUnit,
          required String locality,
          required String district,
          required String description,
          required bool negotiable,
          required bool roadAccess,
          required bool water,
          required bool electricity,
        }) async {
          await ref.read(myPropertiesProvider.notifier).updateListing(
                property.id,
                title: title,
                price: price,
                area: area,
                areaUnit: areaUnit,
                locality: locality,
                district: district,
                description: description,
                negotiable: negotiable,
                roadAccess: roadAccess,
                water: water,
                electricity: electricity,
              );
          if (mounted) _toast('Property updated');
        },
      ),
    );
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

    return Scaffold(
      backgroundColor: TeritoryColors.background,
      appBar: AppBar(
        backgroundColor: Colors.white,
        surfaceTintColor: Colors.white,
        title: Row(
          children: [
            Icon(Icons.home_work_rounded, color: modeTheme.primary),
            const SizedBox(width: 8),
            Text(
              'My Properties',
              style: GoogleFonts.plusJakartaSans(
                fontSize: 19,
                fontWeight: FontWeight.w800,
                color: TeritoryColors.textPrimary,
              ),
            ),
          ],
        ),
        actions: [
          IconButton(
            tooltip: 'List new property',
            onPressed: _openCreateListing,
            icon: Icon(Icons.add_circle_outline_rounded, color: modeTheme.primary),
          ),
          const Padding(
            padding: EdgeInsets.only(right: 14),
            child: Center(child: ModeSwitcherPill()),
          ),
        ],
        bottom: TabBar(
          controller: _tabController,
          labelColor: modeTheme.primaryDark,
          unselectedLabelColor: TeritoryColors.textSecondary,
          indicatorColor: modeTheme.primary,
          labelStyle: GoogleFonts.plusJakartaSans(
            fontSize: 13,
            fontWeight: FontWeight.w800,
          ),
          tabs: const [
            Tab(text: 'My Listed'),
            Tab(text: 'Saved'),
            Tab(text: 'Inquiries'),
          ],
        ),
      ),
      body: TabBarView(
        controller: _tabController,
        children: [
          _MyListedTab(
            onCreate: _openCreateListing,
            onMarkSold: _markSold,
            onEdit: _openEditSheet,
            onDelete: _deleteListing,
          ),
          const _SavedPropertiesTab(),
          const _InquiriesTab(),
        ],
      ),
    );
  }
}

class _MyListedTab extends ConsumerWidget {
  final VoidCallback onCreate;
  final ValueChanged<PropertyListing> onMarkSold;
  final ValueChanged<PropertyListing> onEdit;
  final ValueChanged<PropertyListing> onDelete;

  const _MyListedTab({
    required this.onCreate,
    required this.onMarkSold,
    required this.onEdit,
    required this.onDelete,
  });

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final modeTheme = TeritoryModeTheme.realEstate;
    final asyncMy = ref.watch(myPropertiesProvider);

    return RefreshIndicator(
      color: modeTheme.primary,
      onRefresh: () => ref.read(myPropertiesProvider.notifier).refresh(),
      child: asyncMy.when(
        loading: () => ListView(
          padding: const EdgeInsets.fromLTRB(16, 120, 16, 110),
          children: [
            Center(child: CircularProgressIndicator(color: modeTheme.primary)),
          ],
        ),
        error: (err, _) => _TabErrorView(
          message: err is ApiException
              ? err.message
              : 'Could not load your properties',
          onRetry: () => ref.read(myPropertiesProvider.notifier).refresh(),
        ),
        data: (items) {
          if (items.isEmpty) {
            return ListView(
              padding: const EdgeInsets.fromLTRB(24, 90, 24, 110),
              children: [
                Icon(
                  Icons.add_home_work_outlined,
                  size: 54,
                  color: modeTheme.primary.withValues(alpha: 0.65),
                ),
                const SizedBox(height: 12),
                Text(
                  'You have not listed any properties yet',
                  textAlign: TextAlign.center,
                  style: GoogleFonts.plusJakartaSans(
                    fontSize: 16,
                    fontWeight: FontWeight.w800,
                  ),
                ),
                const SizedBox(height: 6),
                Text(
                  'Draw your plot boundary on the map, add photos, and reach local buyers directly.',
                  textAlign: TextAlign.center,
                  style: GoogleFonts.plusJakartaSans(
                    fontSize: 13,
                    color: TeritoryColors.textSecondary,
                  ),
                ),
                const SizedBox(height: 16),
                Center(
                  child: FilledButton.icon(
                    onPressed: onCreate,
                    icon: const Icon(Icons.add_home_rounded),
                    label: const Text('List Property'),
                    style: FilledButton.styleFrom(
                      backgroundColor: modeTheme.primary,
                    ),
                  ),
                ),
              ],
            );
          }

          return ListView.separated(
            padding: const EdgeInsets.fromLTRB(16, 14, 16, 110),
            itemCount: items.length,
            separatorBuilder: (_, _) => const SizedBox(height: 12),
            itemBuilder: (_, idx) {
              final item = items[idx];
              final thumb = item.photos.isNotEmpty
                  ? AppConfig.resolveMediaUrl(item.photos.first)
                  : '';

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
                    InkWell(
                      onTap: () =>
                          PropertyDetailSheet.show(context, property: item),
                      child: Row(
                        children: [
                          ClipRRect(
                            borderRadius: BorderRadius.circular(12),
                            child: SizedBox(
                              width: 74,
                              height: 74,
                              child: thumb.isNotEmpty
                                  ? CachedNetworkImage(
                                      imageUrl: thumb,
                                      fit: BoxFit.cover,
                                      errorWidget: (_, _, _) =>
                                          _MiniThumbPlaceholder(
                                            icon: item.type.icon,
                                          ),
                                    )
                                  : _MiniThumbPlaceholder(icon: item.type.icon),
                            ),
                          ),
                          const SizedBox(width: 12),
                          Expanded(
                            child: Column(
                              crossAxisAlignment: CrossAxisAlignment.start,
                              children: [
                                Row(
                                  children: [
                                    Container(
                                      padding: const EdgeInsets.symmetric(
                                        horizontal: 8,
                                        vertical: 2,
                                      ),
                                      decoration: BoxDecoration(
                                        color: item.isSold
                                            ? TeritoryColors.expiredRed
                                                .withValues(alpha: 0.12)
                                            : modeTheme.primaryLight,
                                        borderRadius: BorderRadius.circular(8),
                                      ),
                                      child: Text(
                                        item.isSold ? 'SOLD' : item.type.label,
                                        style: GoogleFonts.plusJakartaSans(
                                          fontSize: 10.5,
                                          fontWeight: FontWeight.w800,
                                          color: item.isSold
                                              ? TeritoryColors.expiredRed
                                              : modeTheme.primaryDark,
                                        ),
                                      ),
                                    ),
                                    const Spacer(),
                                    Text(
                                      item.formattedPrice,
                                      style: GoogleFonts.plusJakartaSans(
                                        fontSize: 15,
                                        fontWeight: FontWeight.w900,
                                        color: modeTheme.primaryDark,
                                      ),
                                    ),
                                  ],
                                ),
                                const SizedBox(height: 5),
                                Text(
                                  item.title,
                                  maxLines: 1,
                                  overflow: TextOverflow.ellipsis,
                                  style: GoogleFonts.plusJakartaSans(
                                    fontSize: 14.5,
                                    fontWeight: FontWeight.w800,
                                  ),
                                ),
                                const SizedBox(height: 2),
                                Text(
                                  '${item.formattedArea} • ${item.locationLabel}',
                                  maxLines: 1,
                                  overflow: TextOverflow.ellipsis,
                                  style: GoogleFonts.plusJakartaSans(
                                    fontSize: 12,
                                    color: TeritoryColors.textSecondary,
                                  ),
                                ),
                                const SizedBox(height: 4),
                                Text(
                                  '${item.viewsCount} views • ${item.inquiriesCount} inquiries',
                                  style: GoogleFonts.plusJakartaSans(
                                    fontSize: 11.5,
                                    fontWeight: FontWeight.w600,
                                    color: TeritoryColors.textMuted,
                                  ),
                                ),
                              ],
                            ),
                          ),
                        ],
                      ),
                    ),
                    const SizedBox(height: 12),
                    const Divider(height: 1),
                    const SizedBox(height: 8),
                    Row(
                      children: [
                        if (!item.isSold)
                          Expanded(
                            child: OutlinedButton.icon(
                              onPressed: () => onMarkSold(item),
                              icon: const Icon(
                                Icons.check_circle_outline_rounded,
                                size: 16,
                              ),
                              label: const Text('Mark Sold'),
                              style: OutlinedButton.styleFrom(
                                foregroundColor: modeTheme.primaryDark,
                                side: BorderSide(color: modeTheme.primary),
                                visualDensity: VisualDensity.compact,
                              ),
                            ),
                          ),
                        if (!item.isSold) const SizedBox(width: 8),
                        Expanded(
                          child: OutlinedButton.icon(
                            onPressed: () => onEdit(item),
                            icon: const Icon(Icons.edit_outlined, size: 16),
                            label: const Text('Edit'),
                            style: OutlinedButton.styleFrom(
                              foregroundColor: TeritoryColors.textPrimary,
                              visualDensity: VisualDensity.compact,
                            ),
                          ),
                        ),
                        const SizedBox(width: 8),
                        IconButton(
                          tooltip: 'Delete listing',
                          onPressed: () => onDelete(item),
                          icon: const Icon(
                            Icons.delete_outline_rounded,
                            color: TeritoryColors.expiredRed,
                          ),
                        ),
                      ],
                    ),
                  ],
                ),
              );
            },
          );
        },
      ),
    );
  }
}

class _SavedPropertiesTab extends ConsumerWidget {
  const _SavedPropertiesTab();

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final modeTheme = TeritoryModeTheme.realEstate;
    final asyncSaved = ref.watch(savedPropertiesProvider);

    return RefreshIndicator(
      color: modeTheme.primary,
      onRefresh: () => ref.read(savedPropertiesProvider.notifier).refresh(),
      child: asyncSaved.when(
        loading: () => ListView(
          padding: const EdgeInsets.fromLTRB(16, 120, 16, 110),
          children: [
            Center(child: CircularProgressIndicator(color: modeTheme.primary)),
          ],
        ),
        error: (err, _) => _TabErrorView(
          message: err is ApiException
              ? err.message
              : 'Could not load saved properties',
          onRetry: () => ref.read(savedPropertiesProvider.notifier).refresh(),
        ),
        data: (items) {
          if (items.isEmpty) {
            return ListView(
              padding: const EdgeInsets.fromLTRB(24, 90, 24, 110),
              children: [
                Icon(
                  Icons.favorite_border_rounded,
                  size: 52,
                  color: modeTheme.primary.withValues(alpha: 0.6),
                ),
                const SizedBox(height: 12),
                Text(
                  'No saved properties yet',
                  textAlign: TextAlign.center,
                  style: GoogleFonts.plusJakartaSans(
                    fontSize: 16,
                    fontWeight: FontWeight.w800,
                  ),
                ),
                const SizedBox(height: 6),
                Text(
                  'Tap the heart icon on any property in the map or feed to shortlist it here.',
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
            padding: const EdgeInsets.fromLTRB(16, 14, 16, 110),
            itemCount: items.length,
            separatorBuilder: (_, _) => const SizedBox(height: 12),
            itemBuilder: (_, idx) {
              final item = items[idx];
              final thumb = item.photos.isNotEmpty
                  ? AppConfig.resolveMediaUrl(item.photos.first)
                  : '';
              return Material(
                color: Colors.white,
                borderRadius: BorderRadius.circular(18),
                child: InkWell(
                  onTap: () => PropertyDetailSheet.show(context, property: item),
                  borderRadius: BorderRadius.circular(18),
                  child: Container(
                    padding: const EdgeInsets.all(12),
                    decoration: BoxDecoration(
                      borderRadius: BorderRadius.circular(18),
                      border: Border.all(color: TeritoryColors.border),
                    ),
                    child: Row(
                      children: [
                        ClipRRect(
                          borderRadius: BorderRadius.circular(12),
                          child: SizedBox(
                            width: 72,
                            height: 72,
                            child: thumb.isNotEmpty
                                ? CachedNetworkImage(
                                    imageUrl: thumb,
                                    fit: BoxFit.cover,
                                    errorWidget: (_, _, _) =>
                                        _MiniThumbPlaceholder(
                                          icon: item.type.icon,
                                        ),
                                  )
                                : _MiniThumbPlaceholder(icon: item.type.icon),
                          ),
                        ),
                        const SizedBox(width: 12),
                        Expanded(
                          child: Column(
                            crossAxisAlignment: CrossAxisAlignment.start,
                            children: [
                              Text(
                                item.formattedPrice,
                                style: GoogleFonts.plusJakartaSans(
                                  fontSize: 15.5,
                                  fontWeight: FontWeight.w900,
                                  color: modeTheme.primaryDark,
                                ),
                              ),
                              const SizedBox(height: 3),
                              Text(
                                item.title,
                                maxLines: 1,
                                overflow: TextOverflow.ellipsis,
                                style: GoogleFonts.plusJakartaSans(
                                  fontSize: 14,
                                  fontWeight: FontWeight.w800,
                                ),
                              ),
                              const SizedBox(height: 2),
                              Text(
                                '${item.formattedArea} • ${item.locationLabel}',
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
                        IconButton(
                          tooltip: 'Remove from saved',
                          onPressed: () async {
                            try {
                              await toggleSavePropertyAcrossProviders(ref, item);
                            } catch (_) {}
                          },
                          icon: const Icon(
                            Icons.favorite_rounded,
                            color: TeritoryColors.expiredRed,
                          ),
                        ),
                      ],
                    ),
                  ),
                ),
              );
            },
          );
        },
      ),
    );
  }
}

class _InquiriesTab extends ConsumerWidget {
  const _InquiriesTab();

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final modeTheme = TeritoryModeTheme.realEstate;
    final asyncInquiries = ref.watch(propertyInquiriesProvider);
    final currentUserId = ref.watch(currentUserProvider).id;

    return RefreshIndicator(
      color: modeTheme.primary,
      onRefresh: () => ref.read(propertyInquiriesProvider.notifier).refresh(),
      child: asyncInquiries.when(
        loading: () => ListView(
          padding: const EdgeInsets.fromLTRB(16, 120, 16, 110),
          children: [
            Center(child: CircularProgressIndicator(color: modeTheme.primary)),
          ],
        ),
        error: (err, _) => _TabErrorView(
          message: err is ApiException
              ? err.message
              : 'Could not load property inquiries',
          onRetry: () => ref.read(propertyInquiriesProvider.notifier).refresh(),
        ),
        data: (items) {
          if (items.isEmpty) {
            return ListView(
              padding: const EdgeInsets.fromLTRB(24, 90, 24, 110),
              children: [
                Icon(
                  Icons.question_answer_outlined,
                  size: 52,
                  color: modeTheme.primary.withValues(alpha: 0.6),
                ),
                const SizedBox(height: 12),
                Text(
                  'No inquiries yet',
                  textAlign: TextAlign.center,
                  style: GoogleFonts.plusJakartaSans(
                    fontSize: 16,
                    fontWeight: FontWeight.w800,
                  ),
                ),
                const SizedBox(height: 6),
                Text(
                  'Calls, chat inquiries, and scheduled site visits will appear here.',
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
            padding: const EdgeInsets.fromLTRB(16, 14, 16, 110),
            itemCount: items.length,
            separatorBuilder: (_, _) => const SizedBox(height: 10),
            itemBuilder: (_, idx) {
              final inq = items[idx];
              final isIncoming = inq.isReceivedBy(currentUserId);
              final formattedTime =
                  DateFormat('dd MMM, hh:mm a').format(inq.createdAt.toLocal());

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
                          padding: const EdgeInsets.symmetric(
                            horizontal: 8,
                            vertical: 3,
                          ),
                          decoration: BoxDecoration(
                            color: modeTheme.primaryLight,
                            borderRadius: BorderRadius.circular(8),
                          ),
                          child: Text(
                            inq.type,
                            style: GoogleFonts.plusJakartaSans(
                              fontSize: 10.5,
                              fontWeight: FontWeight.w800,
                              color: modeTheme.primaryDark,
                            ),
                          ),
                        ),
                        const SizedBox(width: 6),
                        Text(
                          isIncoming ? 'Incoming Lead' : 'Sent Inquiry',
                          style: GoogleFonts.plusJakartaSans(
                            fontSize: 11.5,
                            fontWeight: FontWeight.w700,
                            color: TeritoryColors.textSecondary,
                          ),
                        ),
                        const Spacer(),
                        Text(
                          formattedTime,
                          style: GoogleFonts.plusJakartaSans(
                            fontSize: 11,
                            color: TeritoryColors.textMuted,
                          ),
                        ),
                      ],
                    ),
                    const SizedBox(height: 8),
                    Text(
                      inq.propertyTitle,
                      style: GoogleFonts.plusJakartaSans(
                        fontSize: 14.5,
                        fontWeight: FontWeight.w800,
                      ),
                    ),
                    if (inq.propertyLocality.isNotEmpty ||
                        inq.propertyPrice > 0)
                      Padding(
                        padding: const EdgeInsets.only(top: 2),
                        child: Text(
                          '${inq.propertyPrice > 0 ? '${formatInrPrice(inq.propertyPrice)} • ' : ''}${inq.propertyLocality}',
                          style: GoogleFonts.plusJakartaSans(
                            fontSize: 12,
                            color: TeritoryColors.textSecondary,
                          ),
                        ),
                      ),
                    if (inq.message != null && inq.message!.trim().isNotEmpty)
                      Container(
                        width: double.infinity,
                        margin: const EdgeInsets.only(top: 8),
                        padding: const EdgeInsets.all(10),
                        decoration: BoxDecoration(
                          color: TeritoryColors.background,
                          borderRadius: BorderRadius.circular(10),
                        ),
                        child: Text(
                          inq.message!,
                          style: GoogleFonts.plusJakartaSans(
                            fontSize: 12.5,
                            color: TeritoryColors.textPrimary,
                          ),
                        ),
                      ),
                    const SizedBox(height: 8),
                    Row(
                      children: [
                        CircleAvatar(
                          radius: 14,
                          backgroundColor: modeTheme.primaryLight,
                          backgroundImage: inq.fromUserAvatar.isNotEmpty
                              ? CachedNetworkImageProvider(inq.fromUserAvatar)
                              : null,
                          child: inq.fromUserAvatar.isEmpty
                              ? Icon(
                                  Icons.person_rounded,
                                  size: 16,
                                  color: modeTheme.primary,
                                )
                              : null,
                        ),
                        const SizedBox(width: 8),
                        Expanded(
                          child: Text(
                            inq.fromUserName,
                            style: GoogleFonts.plusJakartaSans(
                              fontSize: 12.5,
                              fontWeight: FontWeight.w700,
                            ),
                          ),
                        ),
                        if (inq.fromUserPhone.isNotEmpty)
                          TextButton.icon(
                            onPressed: () async {
                              final uri = Uri(
                                scheme: 'tel',
                                path: inq.fromUserPhone,
                              );
                              if (await canLaunchUrl(uri)) {
                                await launchUrl(
                                  uri,
                                  mode: LaunchMode.externalApplication,
                                );
                              }
                            },
                            icon: const Icon(Icons.call_rounded, size: 15),
                            label: const Text('Call'),
                          ),
                      ],
                    ),
                  ],
                ),
              );
            },
          );
        },
      ),
    );
  }
}

class _TabErrorView extends StatelessWidget {
  final String message;
  final VoidCallback onRetry;

  const _TabErrorView({required this.message, required this.onRetry});

  @override
  Widget build(BuildContext context) {
    final modeTheme = TeritoryModeTheme.realEstate;
    return ListView(
      padding: const EdgeInsets.fromLTRB(24, 90, 24, 110),
      children: [
        Icon(
          Icons.cloud_off_rounded,
          size: 44,
          color: modeTheme.primary.withValues(alpha: 0.7),
        ),
        const SizedBox(height: 12),
        Text(
          message,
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
            onPressed: onRetry,
            icon: const Icon(Icons.refresh_rounded),
            label: const Text('Retry'),
            style: FilledButton.styleFrom(backgroundColor: modeTheme.primary),
          ),
        ),
      ],
    );
  }
}

class _MiniThumbPlaceholder extends StatelessWidget {
  final IconData icon;
  const _MiniThumbPlaceholder({required this.icon});

  @override
  Widget build(BuildContext context) {
    final modeTheme = TeritoryModeTheme.realEstate;
    return Container(
      color: modeTheme.primaryLight,
      child: Center(
        child: Icon(icon, color: modeTheme.primaryDark, size: 28),
      ),
    );
  }
}

class _EditPropertySheet extends StatefulWidget {
  final PropertyListing property;
  final Future<void> Function({
    required String title,
    required double price,
    required double area,
    required String areaUnit,
    required String locality,
    required String district,
    required String description,
    required bool negotiable,
    required bool roadAccess,
    required bool water,
    required bool electricity,
  }) onSave;

  const _EditPropertySheet({required this.property, required this.onSave});

  @override
  State<_EditPropertySheet> createState() => _EditPropertySheetState();
}

class _EditPropertySheetState extends State<_EditPropertySheet> {
  late final TextEditingController _titleCtrl;
  late final TextEditingController _priceCtrl;
  late final TextEditingController _areaCtrl;
  late final TextEditingController _localityCtrl;
  late final TextEditingController _districtCtrl;
  late final TextEditingController _descCtrl;

  late String _areaUnit;
  late bool _negotiable;
  late bool _roadAccess;
  late bool _water;
  late bool _electricity;
  bool _saving = false;

  @override
  void initState() {
    super.initState();
    _titleCtrl = TextEditingController(text: widget.property.title);
    _priceCtrl = TextEditingController(
      text: widget.property.price.toStringAsFixed(0),
    );
    _areaCtrl = TextEditingController(text: widget.property.area.toString());
    _localityCtrl = TextEditingController(text: widget.property.locality);
    _districtCtrl = TextEditingController(text: widget.property.district);
    _descCtrl = TextEditingController(text: widget.property.description);
    _areaUnit = widget.property.areaUnit;
    _negotiable = widget.property.negotiable;
    _roadAccess = widget.property.roadAccess;
    _water = widget.property.water;
    _electricity = widget.property.electricity;
  }

  @override
  void dispose() {
    _titleCtrl.dispose();
    _priceCtrl.dispose();
    _areaCtrl.dispose();
    _localityCtrl.dispose();
    _districtCtrl.dispose();
    _descCtrl.dispose();
    super.dispose();
  }

  Future<void> _submit() async {
    final price = double.tryParse(_priceCtrl.text.trim());
    final area = double.tryParse(_areaCtrl.text.trim());
    if (_titleCtrl.text.trim().isEmpty ||
        price == null ||
        price <= 0 ||
        area == null ||
        area <= 0) {
      ScaffoldMessenger.of(context).showSnackBar(
        const SnackBar(
          content: Text('Please enter valid title, area, and price'),
          backgroundColor: TeritoryColors.expiredRed,
        ),
      );
      return;
    }

    setState(() => _saving = true);
    try {
      await widget.onSave(
        title: _titleCtrl.text.trim(),
        price: price,
        area: area,
        areaUnit: _areaUnit,
        locality: _localityCtrl.text.trim(),
        district: _districtCtrl.text.trim(),
        description: _descCtrl.text.trim(),
        negotiable: _negotiable,
        roadAccess: _roadAccess,
        water: _water,
        electricity: _electricity,
      );
      if (mounted) Navigator.of(context).pop();
    } on ApiException catch (e) {
      if (mounted) {
        ScaffoldMessenger.of(context).showSnackBar(
          SnackBar(
            content: Text(e.message),
            backgroundColor: TeritoryColors.expiredRed,
          ),
        );
      }
    } finally {
      if (mounted) setState(() => _saving = false);
    }
  }

  @override
  Widget build(BuildContext context) {
    final modeTheme = TeritoryModeTheme.realEstate;
    return Container(
      constraints: BoxConstraints(
        maxHeight: MediaQuery.of(context).size.height * 0.86,
      ),
      padding: EdgeInsets.only(bottom: MediaQuery.of(context).viewInsets.bottom),
      decoration: const BoxDecoration(
        color: Colors.white,
        borderRadius: BorderRadius.vertical(top: Radius.circular(26)),
      ),
      child: Column(
        mainAxisSize: MainAxisSize.min,
        children: [
          Center(
            child: Container(
              margin: const EdgeInsets.only(top: 10, bottom: 8),
              width: 40,
              height: 4,
              decoration: BoxDecoration(
                color: const Color(0xFFCBD5E1),
                borderRadius: BorderRadius.circular(2),
              ),
            ),
          ),
          Padding(
            padding: const EdgeInsets.symmetric(horizontal: 20, vertical: 6),
            child: Row(
              children: [
                Text(
                  'Edit Property Details',
                  style: GoogleFonts.plusJakartaSans(
                    fontSize: 17,
                    fontWeight: FontWeight.w800,
                  ),
                ),
              ],
            ),
          ),
          Flexible(
            child: SingleChildScrollView(
              padding: const EdgeInsets.fromLTRB(20, 8, 20, 16),
              child: Column(
                children: [
                  TextField(
                    controller: _titleCtrl,
                    decoration: InputDecoration(
                      labelText: 'Title',
                      border: OutlineInputBorder(
                        borderRadius: BorderRadius.circular(12),
                      ),
                    ),
                  ),
                  const SizedBox(height: 10),
                  Row(
                    children: [
                      Expanded(
                        child: TextField(
                          controller: _priceCtrl,
                          keyboardType: const TextInputType.numberWithOptions(
                            decimal: true,
                          ),
                          decoration: InputDecoration(
                            labelText: 'Price (₹)',
                            border: OutlineInputBorder(
                              borderRadius: BorderRadius.circular(12),
                            ),
                          ),
                        ),
                      ),
                      const SizedBox(width: 10),
                      Expanded(
                        child: TextField(
                          controller: _areaCtrl,
                          keyboardType: const TextInputType.numberWithOptions(
                            decimal: true,
                          ),
                          decoration: InputDecoration(
                            labelText: 'Area',
                            border: OutlineInputBorder(
                              borderRadius: BorderRadius.circular(12),
                            ),
                          ),
                        ),
                      ),
                    ],
                  ),
                  const SizedBox(height: 10),
                  Row(
                    children: [
                      Expanded(
                        child: TextField(
                          controller: _localityCtrl,
                          decoration: InputDecoration(
                            labelText: 'Locality',
                            border: OutlineInputBorder(
                              borderRadius: BorderRadius.circular(12),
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
                            border: OutlineInputBorder(
                              borderRadius: BorderRadius.circular(12),
                            ),
                          ),
                        ),
                      ),
                    ],
                  ),
                  const SizedBox(height: 10),
                  TextField(
                    controller: _descCtrl,
                    maxLines: 3,
                    decoration: InputDecoration(
                      labelText: 'Description',
                      border: OutlineInputBorder(
                        borderRadius: BorderRadius.circular(12),
                      ),
                    ),
                  ),
                  const SizedBox(height: 8),
                  SwitchListTile.adaptive(
                    contentPadding: EdgeInsets.zero,
                    activeTrackColor: modeTheme.primary,
                    title: const Text('Negotiable'),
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
                    title: const Text('Water'),
                    value: _water,
                    onChanged: (v) => setState(() => _water = v),
                  ),
                  SwitchListTile.adaptive(
                    contentPadding: EdgeInsets.zero,
                    activeTrackColor: modeTheme.primary,
                    title: const Text('Electricity'),
                    value: _electricity,
                    onChanged: (v) => setState(() => _electricity = v),
                  ),
                ],
              ),
            ),
          ),
          Padding(
            padding: EdgeInsets.fromLTRB(
              20,
              8,
              20,
              MediaQuery.of(context).padding.bottom + 14,
            ),
            child: SizedBox(
              width: double.infinity,
              child: FilledButton(
                onPressed: _saving ? null : _submit,
                style: FilledButton.styleFrom(
                  backgroundColor: modeTheme.primary,
                  padding: const EdgeInsets.symmetric(vertical: 14),
                  shape: RoundedRectangleBorder(
                    borderRadius: BorderRadius.circular(14),
                  ),
                ),
                child: _saving
                    ? const SizedBox(
                        width: 18,
                        height: 18,
                        child: CircularProgressIndicator(
                          strokeWidth: 2,
                          color: Colors.white,
                        ),
                      )
                    : const Text('Save Changes'),
              ),
            ),
          ),
        ],
      ),
    );
  }
}
