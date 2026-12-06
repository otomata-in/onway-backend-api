import 'package:flutter/material.dart';
import 'package:flutter/services.dart';
import 'package:flutter_map/flutter_map.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:google_fonts/google_fonts.dart';
import 'package:latlong2/latlong.dart';
import 'package:url_launcher/url_launcher.dart';

import '../../../core/providers/location_provider.dart';
import '../../../core/services/api_service.dart';
import '../../../core/services/location_service.dart';
import '../../../core/theme/mode_theme.dart';
import '../../../core/theme/teritory_theme.dart';
import '../../../core/widgets/mode_top_bar.dart';
import '../application/construction_provider.dart';
import '../data/construction_models.dart';
import 'site_map_screen.dart';

class ContractorsScreen extends ConsumerStatefulWidget {
  const ContractorsScreen({super.key});

  @override
  ConsumerState<ContractorsScreen> createState() => _ContractorsScreenState();
}

class _ContractorsScreenState extends ConsumerState<ContractorsScreen> {
  final _searchCtrl = TextEditingController();
  final _modeTheme = TeritoryModeTheme.constructions;

  @override
  void dispose() {
    _searchCtrl.dispose();
    super.dispose();
  }

  List<ConstructionProviderModel> _sortLocal(
    List<ConstructionProviderModel> items,
    ContractorSort sort,
  ) {
    final copy = List<ConstructionProviderModel>.of(items);
    switch (sort) {
      case ContractorSort.nearest:
        copy.sort((a, b) =>
            (a.distanceKm ?? 9999).compareTo(b.distanceKm ?? 9999));
      case ContractorSort.highestRated:
        copy.sort((a, b) => b.rating.compareTo(a.rating));
      case ContractorSort.mostProjects:
        copy.sort(
            (a, b) => b.projectsCompleted.compareTo(a.projectsCompleted));
    }
    return copy;
  }

  Future<void> _call(String? phone) async {
    if (phone == null || phone.trim().isEmpty) {
      ScaffoldMessenger.of(context).showSnackBar(
        const SnackBar(content: Text('Phone number is not available.')),
      );
      return;
    }
    await launchUrl(
      Uri(scheme: 'tel', path: phone.trim()),
      mode: LaunchMode.externalApplication,
    );
  }

  @override
  Widget build(BuildContext context) {
    final providersAsync = ref.watch(nearbyProvidersProvider);
    final selectedCategory = ref.watch(selectedConstructionCategoryProvider);
    final sort = ref.watch(contractorSortProvider);
    final myProvider = ref.watch(myConstructionProviderProvider).valueOrNull;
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
                'Contractors',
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
        actions: [
          TextButton.icon(
            onPressed: () => RegisterContractorSheet.show(
              context,
              existing: myProvider,
            ),
            icon: Icon(
              myProvider == null
                  ? Icons.add_business_rounded
                  : Icons.verified_user_rounded,
              size: 18,
              color: _modeTheme.primary,
            ),
            label: Text(
              myProvider == null ? 'Register' : 'My Business',
              style: GoogleFonts.plusJakartaSans(
                fontWeight: FontWeight.w700,
                color: _modeTheme.primaryDark,
              ),
            ),
          ),
        ],
      ),
      body: Column(
        children: [
          Container(
            color: Colors.white,
            padding: const EdgeInsets.fromLTRB(16, 6, 16, 12),
            child: Column(
              children: [
                TextField(
                  controller: _searchCtrl,
                  onChanged: (q) => ref
                      .read(constructionSearchProvider.notifier)
                      .setQuery(q),
                  decoration: InputDecoration(
                    hintText: 'Search contractors, services, locality...',
                    hintStyle: GoogleFonts.plusJakartaSans(
                      fontSize: 13.5,
                      color: TeritoryColors.textMuted,
                    ),
                    prefixIcon: const Icon(
                      Icons.search_rounded,
                      color: TeritoryColors.textMuted,
                    ),
                    suffixIcon: _searchCtrl.text.isNotEmpty
                        ? IconButton(
                            icon: const Icon(Icons.clear_rounded, size: 18),
                            onPressed: () {
                              _searchCtrl.clear();
                              ref
                                  .read(constructionSearchProvider.notifier)
                                  .setQuery('');
                              setState(() {});
                            },
                          )
                        : null,
                    filled: true,
                    fillColor: TeritoryColors.surfaceContainer,
                    contentPadding: const EdgeInsets.symmetric(
                      horizontal: 14,
                      vertical: 12,
                    ),
                    border: OutlineInputBorder(
                      borderRadius: BorderRadius.circular(14),
                      borderSide: BorderSide.none,
                    ),
                  ),
                ),
                const SizedBox(height: 10),
                SizedBox(
                  height: 36,
                  child: ListView.separated(
                    scrollDirection: Axis.horizontal,
                    itemCount: ConstructionCategory.values.length + 1,
                    separatorBuilder: (_, _) => const SizedBox(width: 8),
                    itemBuilder: (context, index) {
                      if (index == 0) {
                        final selected = selectedCategory == null;
                        return ChoiceChip(
                          label: const Text('All'),
                          selected: selected,
                          selectedColor: _modeTheme.primary,
                          labelStyle: GoogleFonts.plusJakartaSans(
                            fontSize: 12,
                            fontWeight: FontWeight.w700,
                            color: selected
                                ? Colors.white
                                : TeritoryColors.textPrimary,
                          ),
                          onSelected: (_) => ref
                              .read(selectedConstructionCategoryProvider
                                  .notifier)
                              .select(null),
                        );
                      }
                      final cat = ConstructionCategory.values[index - 1];
                      final selected = selectedCategory == cat;
                      return ChoiceChip(
                        avatar: Icon(
                          cat.icon,
                          size: 15,
                          color: selected ? Colors.white : _modeTheme.primary,
                        ),
                        label: Text(cat.shortTitle),
                        selected: selected,
                        selectedColor: _modeTheme.primary,
                        labelStyle: GoogleFonts.plusJakartaSans(
                          fontSize: 12,
                          fontWeight: FontWeight.w700,
                          color: selected
                              ? Colors.white
                              : TeritoryColors.textPrimary,
                        ),
                        onSelected: (_) => ref
                            .read(
                                selectedConstructionCategoryProvider.notifier)
                            .select(selected ? null : cat),
                      );
                    },
                  ),
                ),
                const SizedBox(height: 10),
                Row(
                  children: [
                    Text(
                      'Sort:',
                      style: GoogleFonts.plusJakartaSans(
                        fontSize: 12,
                        fontWeight: FontWeight.w700,
                        color: TeritoryColors.textSecondary,
                      ),
                    ),
                    const SizedBox(width: 8),
                    Expanded(
                      child: SingleChildScrollView(
                        scrollDirection: Axis.horizontal,
                        child: Row(
                          children: [
                            for (final option in ContractorSort.values)
                              Padding(
                                padding: const EdgeInsets.only(right: 8),
                                child: ChoiceChip(
                                  label: Text(option.label),
                                  selected: sort == option,
                                  selectedColor: _modeTheme.primaryLight,
                                  labelStyle: GoogleFonts.plusJakartaSans(
                                    fontSize: 11.5,
                                    fontWeight: FontWeight.w700,
                                    color: sort == option
                                        ? _modeTheme.primaryDark
                                        : TeritoryColors.textSecondary,
                                  ),
                                  side: BorderSide(
                                    color: sort == option
                                        ? _modeTheme.primary
                                        : TeritoryColors.border,
                                  ),
                                  onSelected: (_) => ref
                                      .read(contractorSortProvider.notifier)
                                      .setSort(option),
                                ),
                              ),
                          ],
                        ),
                      ),
                    ),
                  ],
                ),
              ],
            ),
          ),
          Expanded(
            child: providersAsync.when(
              loading: () => Center(
                child: CircularProgressIndicator(color: _modeTheme.primary),
              ),
              error: (err, _) => Center(
                child: Padding(
                  padding: const EdgeInsets.all(24),
                  child: Column(
                    mainAxisSize: MainAxisSize.min,
                    children: [
                      Icon(
                        Icons.error_outline_rounded,
                        size: 40,
                        color: _modeTheme.primary,
                      ),
                      const SizedBox(height: 10),
                      Text(
                        err is ApiException
                            ? err.message
                            : 'Could not load contractors.',
                        textAlign: TextAlign.center,
                        style: GoogleFonts.plusJakartaSans(
                          fontWeight: FontWeight.w600,
                          color: TeritoryColors.textSecondary,
                        ),
                      ),
                      const SizedBox(height: 12),
                      ElevatedButton(
                        onPressed: () =>
                            ref.read(nearbyProvidersProvider.notifier).refresh(),
                        style: ElevatedButton.styleFrom(
                          backgroundColor: _modeTheme.primary,
                          foregroundColor: Colors.white,
                        ),
                        child: const Text('Retry'),
                      ),
                    ],
                  ),
                ),
              ),
              data: (raw) {
                final list = _sortLocal(raw, sort);
                if (list.isEmpty) {
                  return Center(
                    child: Padding(
                      padding: EdgeInsets.fromLTRB(
                        24,
                        24,
                        24,
                        bottomPad + 110,
                      ),
                      child: Column(
                        mainAxisSize: MainAxisSize.min,
                        children: [
                          Container(
                            padding: const EdgeInsets.all(16),
                            decoration: BoxDecoration(
                              color: _modeTheme.primaryLight,
                              shape: BoxShape.circle,
                            ),
                            child: Icon(
                              Icons.engineering_rounded,
                              size: 36,
                              color: _modeTheme.primary,
                            ),
                          ),
                          const SizedBox(height: 12),
                          Text(
                            'No contractors found nearby',
                            style: GoogleFonts.plusJakartaSans(
                              fontSize: 16,
                              fontWeight: FontWeight.w800,
                            ),
                          ),
                          const SizedBox(height: 6),
                          Text(
                            'Try another category or register your construction firm.',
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

                return RefreshIndicator(
                  color: _modeTheme.primary,
                  onRefresh: () =>
                      ref.read(nearbyProvidersProvider.notifier).refresh(),
                  child: ListView.separated(
                    padding: EdgeInsets.fromLTRB(
                      16,
                      12,
                      16,
                      bottomPad + 116,
                    ),
                    itemCount: list.length,
                    separatorBuilder: (_, _) => const SizedBox(height: 12),
                    itemBuilder: (context, index) {
                      final p = list[index];
                      return _ContractorCard(
                        provider: p,
                        modeTheme: _modeTheme,
                        onTap: () => ConstructionProviderSheet.show(
                          context,
                          provider: p,
                        ),
                        onCall: () => _call(p.phone),
                      );
                    },
                  ),
                );
              },
            ),
          ),
        ],
      ),
      floatingActionButton: Padding(
        padding: EdgeInsets.only(bottom: bottomPad + 84),
        child: FloatingActionButton.extended(
          heroTag: 'register_contractor_fab',
          onPressed: () => RegisterContractorSheet.show(
            context,
            existing: myProvider,
          ),
          backgroundColor: _modeTheme.primary,
          foregroundColor: Colors.white,
          icon: Icon(
            myProvider == null
                ? Icons.add_business_rounded
                : Icons.edit_note_rounded,
          ),
          label: Text(
            myProvider == null
                ? 'Register as Contractor'
                : 'Update Profile',
            style: GoogleFonts.plusJakartaSans(fontWeight: FontWeight.w700),
          ),
        ),
      ),
    );
  }
}

class _ContractorCard extends StatelessWidget {
  final ConstructionProviderModel provider;
  final ModeThemeData modeTheme;
  final VoidCallback onTap;
  final VoidCallback onCall;

  const _ContractorCard({
    required this.provider,
    required this.modeTheme,
    required this.onTap,
    required this.onCall,
  });

  @override
  Widget build(BuildContext context) {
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
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Container(
                    width: 46,
                    height: 46,
                    decoration: BoxDecoration(
                      color: modeTheme.primaryLight,
                      borderRadius: BorderRadius.circular(14),
                    ),
                    child: Icon(
                      provider.type.icon,
                      color: modeTheme.primary,
                      size: 24,
                    ),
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
                                provider.companyName,
                                maxLines: 1,
                                overflow: TextOverflow.ellipsis,
                                style: GoogleFonts.plusJakartaSans(
                                  fontSize: 15.5,
                                  fontWeight: FontWeight.w800,
                                  color: TeritoryColors.textPrimary,
                                ),
                              ),
                            ),
                            if (provider.isVerified) ...[
                              const SizedBox(width: 5),
                              Icon(
                                Icons.verified_rounded,
                                size: 16,
                                color: modeTheme.primary,
                              ),
                            ],
                          ],
                        ),
                        const SizedBox(height: 3),
                        Text(
                          provider.type.title,
                          style: GoogleFonts.plusJakartaSans(
                            fontSize: 12,
                            fontWeight: FontWeight.w700,
                            color: modeTheme.primaryDark,
                          ),
                        ),
                        if (provider.locality.isNotEmpty)
                          Text(
                            provider.distanceKm != null
                                ? '${provider.locality} • ${provider.distanceKm!.toStringAsFixed(1)} km'
                                : provider.locality,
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
                      Container(
                        padding: const EdgeInsets.symmetric(
                          horizontal: 8,
                          vertical: 4,
                        ),
                        decoration: BoxDecoration(
                          color: modeTheme.primaryLight,
                          borderRadius: BorderRadius.circular(10),
                        ),
                        child: Row(
                          mainAxisSize: MainAxisSize.min,
                          children: [
                            Icon(
                              Icons.star_rounded,
                              size: 14,
                              color: modeTheme.primary,
                            ),
                            const SizedBox(width: 3),
                            Text(
                              provider.rating.toStringAsFixed(1),
                              style: GoogleFonts.plusJakartaSans(
                                fontSize: 12,
                                fontWeight: FontWeight.w800,
                                color: modeTheme.primaryDark,
                              ),
                            ),
                          ],
                        ),
                      ),
                      const SizedBox(height: 4),
                      Text(
                        '${provider.projectsCompleted} projects',
                        style: GoogleFonts.plusJakartaSans(
                          fontSize: 11,
                          fontWeight: FontWeight.w600,
                          color: TeritoryColors.textSecondary,
                        ),
                      ),
                    ],
                  ),
                ],
              ),
              if (provider.services.isNotEmpty) ...[
                const SizedBox(height: 10),
                Wrap(
                  spacing: 6,
                  runSpacing: 6,
                  children: [
                    for (final s in provider.services.take(4))
                      Container(
                        padding: const EdgeInsets.symmetric(
                          horizontal: 9,
                          vertical: 4,
                        ),
                        decoration: BoxDecoration(
                          color: TeritoryColors.surfaceContainer,
                          borderRadius: BorderRadius.circular(10),
                        ),
                        child: Text(
                          s,
                          style: GoogleFonts.plusJakartaSans(
                            fontSize: 11,
                            fontWeight: FontWeight.w600,
                            color: TeritoryColors.textSecondary,
                          ),
                        ),
                      ),
                  ],
                ),
              ],
              const SizedBox(height: 12),
              Row(
                children: [
                  if (provider.equipment.isNotEmpty ||
                      provider.materials.isNotEmpty)
                    Text(
                      '${provider.equipment.length} equipment • ${provider.materials.length} materials',
                      style: GoogleFonts.plusJakartaSans(
                        fontSize: 11.5,
                        fontWeight: FontWeight.w600,
                        color: TeritoryColors.textSecondary,
                      ),
                    ),
                  const Spacer(),
                  OutlinedButton.icon(
                    onPressed: onCall,
                    icon: const Icon(Icons.call_rounded, size: 15),
                    label: const Text('Call'),
                    style: OutlinedButton.styleFrom(
                      foregroundColor: modeTheme.primaryDark,
                      side: BorderSide(color: modeTheme.primary),
                      visualDensity: VisualDensity.compact,
                      shape: RoundedRectangleBorder(
                        borderRadius: BorderRadius.circular(10),
                      ),
                    ),
                  ),
                  const SizedBox(width: 8),
                  ElevatedButton(
                    onPressed: onTap,
                    style: ElevatedButton.styleFrom(
                      backgroundColor: modeTheme.primary,
                      foregroundColor: Colors.white,
                      visualDensity: VisualDensity.compact,
                      shape: RoundedRectangleBorder(
                        borderRadius: BorderRadius.circular(10),
                      ),
                    ),
                    child: const Text('View Catalog'),
                  ),
                ],
              ),
            ],
          ),
        ),
      ),
    );
  }
}

class RegisterContractorSheet extends ConsumerStatefulWidget {
  final ConstructionProviderModel? existing;

  const RegisterContractorSheet({super.key, this.existing});

  static Future<ConstructionProviderModel?> show(
    BuildContext context, {
    ConstructionProviderModel? existing,
  }) {
    HapticFeedback.mediumImpact();
    return showModalBottomSheet<ConstructionProviderModel>(
      context: context,
      isScrollControlled: true,
      backgroundColor: Colors.transparent,
      builder: (_) => RegisterContractorSheet(existing: existing),
    );
  }

  @override
  ConsumerState<RegisterContractorSheet> createState() =>
      _RegisterContractorSheetState();
}

class _RegisterContractorSheetState
    extends ConsumerState<RegisterContractorSheet> {
  final _formKey = GlobalKey<FormState>();
  late final TextEditingController _companyCtrl;
  late final TextEditingController _descCtrl;
  late final TextEditingController _localityCtrl;
  final _customServiceCtrl = TextEditingController();

  late ConstructionCategory _type;
  late Set<String> _selectedServices;
  late LatLng _pin;
  bool _saving = false;

  @override
  void initState() {
    super.initState();
    final e = widget.existing;
    _companyCtrl = TextEditingController(text: e?.companyName ?? '');
    _descCtrl = TextEditingController(text: e?.description ?? '');
    _localityCtrl = TextEditingController(text: e?.locality ?? '');
    _type = e?.type ?? ConstructionCategory.buildingContractor;
    _selectedServices = Set<String>.of(e?.services ?? [_type.subTypes.first]);

    final loc = ref.read(mapLocationProvider).valueOrNull;
    _pin = e != null
        ? LatLng(e.lat, e.lng)
        : (loc?.coordinates ??
            const LatLng(MapLocation.fallbackLat, MapLocation.fallbackLng));
  }

  @override
  void dispose() {
    _companyCtrl.dispose();
    _descCtrl.dispose();
    _localityCtrl.dispose();
    _customServiceCtrl.dispose();
    super.dispose();
  }

  Future<void> _submit() async {
    if (_saving) return;
    if (!(_formKey.currentState?.validate() ?? false)) return;

    setState(() => _saving = true);
    try {
      final result =
          await ref.read(myConstructionProviderProvider.notifier).register(
                companyName: _companyCtrl.text.trim(),
                type: _type,
                services: _selectedServices.toList(),
                description: _descCtrl.text.trim(),
                locality: _localityCtrl.text.trim(),
                lat: _pin.latitude,
                lng: _pin.longitude,
              );
      if (!mounted) return;
      Navigator.of(context).pop(result);
    } on ApiException catch (e) {
      if (!mounted) return;
      ScaffoldMessenger.of(context).showSnackBar(
        SnackBar(
          content: Text(e.message),
          backgroundColor: TeritoryColors.expiredRed,
        ),
      );
    } catch (_) {
      if (!mounted) return;
      ScaffoldMessenger.of(context).showSnackBar(
        const SnackBar(
          content: Text('Could not register contractor profile.'),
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
      height: MediaQuery.of(context).size.height * 0.88,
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
                Icon(Icons.add_business_rounded, color: modeTheme.primary),
                const SizedBox(width: 10),
                Text(
                  widget.existing == null
                      ? 'Register as Contractor'
                      : 'Update Contractor Profile',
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
                    controller: _companyCtrl,
                    validator: (v) => (v == null || v.trim().length < 2)
                        ? 'Enter company or business name'
                        : null,
                    decoration: InputDecoration(
                      labelText: 'Company / Business Name',
                      filled: true,
                      fillColor: TeritoryColors.background,
                      border: OutlineInputBorder(
                        borderRadius: BorderRadius.circular(14),
                      ),
                    ),
                  ),
                  const SizedBox(height: 14),
                  DropdownButtonFormField<ConstructionCategory>(
                    initialValue: _type,
                    decoration: InputDecoration(
                      labelText: 'Primary Category',
                      prefixIcon: Icon(_type.icon, color: modeTheme.primary),
                      filled: true,
                      fillColor: TeritoryColors.background,
                      border: OutlineInputBorder(
                        borderRadius: BorderRadius.circular(14),
                      ),
                    ),
                    items: [
                      for (final cat in ConstructionCategory.values)
                        DropdownMenuItem(
                          value: cat,
                          child: Text(cat.title),
                        ),
                    ],
                    onChanged: (val) {
                      if (val == null) return;
                      setState(() {
                        _type = val;
                        if (_selectedServices.isEmpty) {
                          _selectedServices.add(val.subTypes.first);
                        }
                      });
                    },
                  ),
                  const SizedBox(height: 14),
                  Text(
                    'Services Offered',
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
                      for (final st in {
                        ..._type.subTypes,
                        ..._selectedServices,
                      })
                        FilterChip(
                          label: Text(st),
                          selected: _selectedServices.contains(st),
                          selectedColor: modeTheme.primaryLight,
                          checkmarkColor: modeTheme.primaryDark,
                          onSelected: (sel) {
                            setState(() {
                              if (sel) {
                                _selectedServices.add(st);
                              } else {
                                _selectedServices.remove(st);
                              }
                            });
                          },
                        ),
                    ],
                  ),
                  const SizedBox(height: 10),
                  Row(
                    children: [
                      Expanded(
                        child: TextField(
                          controller: _customServiceCtrl,
                          decoration: InputDecoration(
                            labelText: 'Add custom service',
                            filled: true,
                            fillColor: TeritoryColors.background,
                            border: OutlineInputBorder(
                              borderRadius: BorderRadius.circular(14),
                            ),
                          ),
                        ),
                      ),
                      const SizedBox(width: 8),
                      ElevatedButton(
                        onPressed: () {
                          final txt = _customServiceCtrl.text.trim();
                          if (txt.isEmpty) return;
                          setState(() {
                            _selectedServices.add(txt);
                            _customServiceCtrl.clear();
                          });
                        },
                        style: ElevatedButton.styleFrom(
                          backgroundColor: modeTheme.primary,
                          foregroundColor: Colors.white,
                        ),
                        child: const Text('Add'),
                      ),
                    ],
                  ),
                  const SizedBox(height: 14),
                  TextFormField(
                    controller: _localityCtrl,
                    decoration: InputDecoration(
                      labelText: 'Base Locality / Town',
                      filled: true,
                      fillColor: TeritoryColors.background,
                      border: OutlineInputBorder(
                        borderRadius: BorderRadius.circular(14),
                      ),
                    ),
                  ),
                  const SizedBox(height: 14),
                  TextFormField(
                    controller: _descCtrl,
                    maxLines: 3,
                    decoration: InputDecoration(
                      labelText: 'About Your Work & Experience',
                      filled: true,
                      fillColor: TeritoryColors.background,
                      border: OutlineInputBorder(
                        borderRadius: BorderRadius.circular(14),
                      ),
                    ),
                  ),
                  const SizedBox(height: 14),
                  Text(
                    'Tap Business Location on Map',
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
                          initialCenter: _pin,
                          initialZoom: 14.0,
                          onTap: (_, p) => setState(() => _pin = p),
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
                                point: _pin,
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
                            strokeWidth: 2.2,
                            color: Colors.white,
                          ),
                        )
                      : Text(
                          widget.existing == null
                              ? 'Complete Registration'
                              : 'Save Changes',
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
