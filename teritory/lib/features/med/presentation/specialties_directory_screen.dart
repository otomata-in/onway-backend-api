import 'package:cached_network_image/cached_network_image.dart';
import 'package:flutter/material.dart';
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
import '../application/med_provider.dart';
import '../data/med_models.dart';
import '../data/symptom_specialty_map.dart';
import 'sheets/clinic_detail_sheet.dart';
import 'sheets/quick_book_sheet.dart';
import 'sheets/register_facility_sheet.dart';

const Color _kMedCyan = Color(0xFF0891B2);
const Color _kMedCyanLight = Color(0xFFECFEFF);
const Color _kMedCyanDark = Color(0xFF0E7490);
const Color _kEmergencyRed = Color(0xFFDC2626);
const Color _kEmergencyRedLight = Color(0xFFFEF2F2);

enum _QuickFacilityCategory {
  clinics(
    label: 'Clinics',
    icon: Icons.local_hospital_rounded,
    facilityType: MedFacilityType.clinic,
    isEmergency: false,
  ),
  dental(
    label: 'Dental',
    icon: Icons.sentiment_satisfied_alt_rounded,
    facilityType: MedFacilityType.dentalClinic,
    isEmergency: false,
  ),
  labs(
    label: 'Labs',
    icon: Icons.biotech_rounded,
    facilityType: MedFacilityType.diagnosticLab,
    isEmergency: false,
  ),
  pharmacies(
    label: 'Pharmacies',
    icon: Icons.local_pharmacy_rounded,
    facilityType: MedFacilityType.pharmacy,
    isEmergency: false,
  ),
  ayush(
    label: 'AYUSH',
    icon: Icons.spa_rounded,
    facilityType: MedFacilityType.ayushCenter,
    isEmergency: false,
  ),
  emergency24x7(
    label: '24x7 ER',
    icon: Icons.emergency_rounded,
    facilityType: null,
    isEmergency: true,
  );

  final String label;
  final IconData icon;
  final MedFacilityType? facilityType;
  final bool isEmergency;

  const _QuickFacilityCategory({
    required this.label,
    required this.icon,
    required this.facilityType,
    required this.isEmergency,
  });
}

/// Tab 1 for Teritory Med: bilingual 26-specialty directory, local symptom
/// matching, commute-mode ETA sorting, live inline slots/tokens & onboarding.
class SpecialtiesDirectoryScreen extends ConsumerStatefulWidget {
  const SpecialtiesDirectoryScreen({super.key});

  @override
  ConsumerState<SpecialtiesDirectoryScreen> createState() =>
      _SpecialtiesDirectoryScreenState();
}

class _SpecialtiesDirectoryScreenState
    extends ConsumerState<SpecialtiesDirectoryScreen> {
  late final TextEditingController _searchController;
  final Set<String> _savingClinicIds = <String>{};

  @override
  void initState() {
    super.initState();
    final initialQuery = ref.read(medMapFilterProvider).searchQuery;
    _searchController = TextEditingController(text: initialQuery);
  }

  @override
  void dispose() {
    _searchController.dispose();
    super.dispose();
  }

  LatLng _resolveCurrentCenter() {
    final filter = ref.read(medMapFilterProvider);
    final deviceCenter = ref.read(mapLocationProvider).valueOrNull?.coordinates;
    return filter.customCenter ??
        deviceCenter ??
        MapLocation.fallback.coordinates;
  }

  Future<void> _openRegisterFacility(MedFacilityModel? existingFacility) async {
    await RegisterFacilitySheet.show(
      context,
      existingFacility: existingFacility,
      initialCenter: _resolveCurrentCenter(),
    );
  }

  Future<void> _openClinicDetail(
    MedFacilityModel facility,
    MedMapFilterState filter,
  ) async {
    await ClinicDetailSheet.show(
      context,
      facilityId: facility.id,
      initialFacility: facility,
      dateStr: filter.effectiveDateStr,
      transport: filter.transport,
    );
  }

  Future<void> _openQuickBook(
    MedFacilityModel facility,
    MedDoctorModel doctor,
    MedMapFilterState filter, {
    MedSlotPreview? slot,
  }) async {
    await QuickBookSheet.show(
      context,
      facility: facility,
      doctor: doctor,
      preselectedSlot: slot,
      dateStr: filter.effectiveDateStr,
      transport: filter.transport,
    );
  }

  Future<void> _toggleSave(MedFacilityModel facility) async {
    if (_savingClinicIds.contains(facility.id)) return;
    setState(() => _savingClinicIds.add(facility.id));
    try {
      final saved = await toggleSaveMedClinicAcrossProviders(ref, facility);
      if (!mounted) return;
      ScaffoldMessenger.of(context)
        ..hideCurrentSnackBar()
        ..showSnackBar(
          SnackBar(
            duration: const Duration(seconds: 2),
            content: Text(
              saved
                  ? '${facility.name} saved to your Med Locker'
                  : 'Removed ${facility.name} from saved',
            ),
          ),
        );
    } catch (e) {
      if (!mounted) return;
      ScaffoldMessenger.of(context)
        ..hideCurrentSnackBar()
        ..showSnackBar(
          SnackBar(
            content: Text(
              e is ApiException
                  ? e.message
                  : 'Sign in to save clinics and pharmacies.',
            ),
          ),
        );
    } finally {
      if (mounted) {
        setState(() => _savingClinicIds.remove(facility.id));
      }
    }
  }

  Future<void> _callFacility(MedFacilityModel facility) async {
    final raw = (facility.phone?.trim().isNotEmpty == true
            ? facility.phone
            : facility.whatsappPhone)
        ?.trim();
    if (raw == null || raw.isEmpty) {
      ScaffoldMessenger.of(context)
        ..hideCurrentSnackBar()
        ..showSnackBar(
          SnackBar(
            content: Text('Phone number is not listed for ${facility.name}.'),
          ),
        );
      return;
    }

    final sanitized = raw.replaceAll(RegExp(r'[^0-9+]'), '');
    final uri = Uri(
      scheme: 'tel',
      path: sanitized.isNotEmpty ? sanitized : raw,
    );
    try {
      final launched = await launchUrl(
        uri,
        mode: LaunchMode.externalApplication,
      );
      if (!launched && mounted) {
        ScaffoldMessenger.of(context)
          ..hideCurrentSnackBar()
          ..showSnackBar(
            SnackBar(content: Text('Could not open dialer for $raw')),
          );
      }
    } catch (_) {
      if (mounted) {
        ScaffoldMessenger.of(context)
          ..hideCurrentSnackBar()
          ..showSnackBar(
            SnackBar(content: Text('Dialer unavailable on this device ($raw)')),
          );
      }
    }
  }

  @override
  Widget build(BuildContext context) {
    final medTheme = TeritoryModeTheme.med;
    final filter = ref.watch(medMapFilterProvider);
    final clinicsAsync = ref.watch(nearbyMedClinicsProvider);
    final myFacility = ref.watch(myMedFacilityProvider).valueOrNull;
    final safeBottom = MediaQuery.of(context).padding.bottom;
    final listBottomPad = (safeBottom > 0 ? safeBottom : 0.0) + 110.0;

    ref.listen<String>(
      medMapFilterProvider.select((s) => s.searchQuery),
      (_, next) {
        if (_searchController.text != next) {
          _searchController.value = TextEditingValue(
            text: next,
            selection: TextSelection.collapsed(offset: next.length),
          );
        }
      },
    );

    final suggestedSpecialties = suggestSpecialtiesForQuery(filter.searchQuery);

    return Scaffold(
      backgroundColor: TeritoryColors.background,
      appBar: AppBar(
        backgroundColor: Colors.white,
        surfaceTintColor: Colors.white,
        elevation: 0,
        titleSpacing: 16,
        title: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          mainAxisSize: MainAxisSize.min,
          children: [
            Text(
              'Medical Specialties',
              overflow: TextOverflow.ellipsis,
              style: GoogleFonts.plusJakartaSans(
                fontSize: 18,
                fontWeight: FontWeight.w800,
                color: TeritoryColors.textPrimary,
              ),
            ),
            Text(
              '26 specialties · Kerala Care Directory',
              overflow: TextOverflow.ellipsis,
              style: GoogleFonts.plusJakartaSans(
                fontSize: 11,
                fontWeight: FontWeight.w500,
                color: TeritoryColors.textSecondary,
              ),
            ),
          ],
        ),
        actions: [
          IconButton(
            tooltip: '+ Add Clinic',
            onPressed: () => _openRegisterFacility(myFacility),
            icon: Icon(
              myFacility == null
                  ? Icons.add_business_rounded
                  : Icons.edit_location_alt_rounded,
              color: medTheme.primary,
            ),
          ),
          const Padding(
            padding: EdgeInsets.only(right: 14),
            child: Center(child: ModeSwitcherPill()),
          ),
        ],
      ),
      body: Column(
        children: [
          _SearchAndSuggestionHeader(
            controller: _searchController,
            searchQuery: filter.searchQuery,
            selectedSpecialty: filter.specialty,
            suggestions: suggestedSpecialties,
            onQueryChanged: (value) =>
                ref.read(medMapFilterProvider.notifier).setSearchQuery(value),
            onClearQuery: () {
              _searchController.clear();
              ref.read(medMapFilterProvider.notifier).setSearchQuery('');
            },
            onSelectSuggestedSpecialty: (spec) {
              final next = filter.specialty == spec ? null : spec;
              ref.read(medMapFilterProvider.notifier).setSpecialty(next);
            },
          ),
          Expanded(
            child: RefreshIndicator(
              color: medTheme.primary,
              onRefresh: () =>
                  ref.read(nearbyMedClinicsProvider.notifier).refresh(),
              child: CustomScrollView(
                physics: const AlwaysScrollableScrollPhysics(),
                slivers: [
                  SliverToBoxAdapter(
                    child: Container(
                      color: Colors.white,
                      padding: const EdgeInsets.only(bottom: 12),
                      child: Column(
                        crossAxisAlignment: CrossAxisAlignment.start,
                        children: [
                          _SpecialtySelectorStrip(
                            selectedSpecialty: filter.specialty,
                            onSelect: (spec) => ref
                                .read(medMapFilterProvider.notifier)
                                .setSpecialty(spec),
                          ),
                          const SizedBox(height: 8),
                          _FacilityTypeQuickStrip(
                            filter: filter,
                            onSelectCategory: (_QuickFacilityCategory cat) {
                              final notifier =
                                  ref.read(medMapFilterProvider.notifier);
                              if (cat.isEmergency) {
                                notifier.toggleEmergencyOnly();
                              } else {
                                final isSelected =
                                    filter.facilityType == cat.facilityType;
                                notifier.setFacilityType(
                                  isSelected ? null : cat.facilityType,
                                );
                              }
                            },
                          ),
                          const SizedBox(height: 10),
                          _SortAndCommuteRow(
                            selectedSort: filter.sortBy,
                            selectedTransport: filter.transport,
                            onSelectSort: (sort) => ref
                                .read(medMapFilterProvider.notifier)
                                .setSortBy(sort),
                            onSelectTransport: (mode) => ref
                                .read(medMapFilterProvider.notifier)
                                .setTransport(mode),
                          ),
                        ],
                      ),
                    ),
                  ),
                  SliverToBoxAdapter(
                    child: _DirectorySummaryBar(
                      clinicsAsync: clinicsAsync,
                      filter: filter,
                      onResetFilters: () {
                        _searchController.clear();
                        ref.read(medMapFilterProvider.notifier).resetFilters();
                      },
                    ),
                  ),
                  clinicsAsync.when(
                    loading: () => const SliverFillRemaining(
                      hasScrollBody: false,
                      child: Center(
                        child: Padding(
                          padding: EdgeInsets.symmetric(vertical: 48),
                          child: Column(
                            mainAxisSize: MainAxisSize.min,
                            children: [
                              CircularProgressIndicator(color: _kMedCyan),
                              SizedBox(height: 12),
                              Text(
                                'Finding nearby clinics & care centers...',
                                style: TextStyle(
                                  fontSize: 13,
                                  color: TeritoryColors.textSecondary,
                                  fontWeight: FontWeight.w600,
                                ),
                              ),
                            ],
                          ),
                        ),
                      ),
                    ),
                    error: (err, _) => SliverToBoxAdapter(
                      child: Padding(
                        padding: EdgeInsets.fromLTRB(16, 20, 16, listBottomPad),
                        child: Column(
                          children: [
                            _ErrorDirectoryCard(
                              message: err is ApiException
                                  ? err.message
                                  : 'Unable to load nearby medical facilities.',
                              onRetry: () => ref
                                  .read(nearbyMedClinicsProvider.notifier)
                                  .refresh(),
                            ),
                            const SizedBox(height: 16),
                            _PartnerRegistrationPromoCard(
                              myFacility: myFacility,
                              onTap: () => _openRegisterFacility(myFacility),
                            ),
                          ],
                        ),
                      ),
                    ),
                    data: (clinics) {
                      if (clinics.isEmpty) {
                        return SliverToBoxAdapter(
                          child: Padding(
                            padding: EdgeInsets.fromLTRB(
                              16,
                              18,
                              16,
                              listBottomPad,
                            ),
                            child: Column(
                              children: [
                                _EmptyDirectoryCard(
                                  hasActiveFilters: filter.hasActiveFilters,
                                  radiusKm: filter.radiusKm,
                                  onResetFilters: () {
                                    _searchController.clear();
                                    ref
                                        .read(medMapFilterProvider.notifier)
                                        .resetFilters();
                                  },
                                  onExpandRadius: () => ref
                                      .read(medMapFilterProvider.notifier)
                                      .setRadiusKm(30),
                                ),
                                const SizedBox(height: 16),
                                _PartnerRegistrationPromoCard(
                                  myFacility: myFacility,
                                  onTap: () =>
                                      _openRegisterFacility(myFacility),
                                ),
                              ],
                            ),
                          ),
                        );
                      }

                      return SliverPadding(
                        padding: EdgeInsets.fromLTRB(16, 4, 16, listBottomPad),
                        sliver: SliverList.separated(
                          itemCount: clinics.length + 1,
                          separatorBuilder: (_, _) =>
                              const SizedBox(height: 12),
                          itemBuilder: (_, index) {
                            if (index == clinics.length) {
                              return Padding(
                                padding: const EdgeInsets.only(top: 4),
                                child: _PartnerRegistrationPromoCard(
                                  myFacility: myFacility,
                                  onTap: () =>
                                      _openRegisterFacility(myFacility),
                                ),
                              );
                            }

                            final clinic = clinics[index];
                            return ClinicDirectoryCard(
                              facility: clinic,
                              filter: filter,
                              isSaving: _savingClinicIds.contains(clinic.id),
                              onOpenDetails: () =>
                                  _openClinicDetail(clinic, filter),
                              onToggleSave: () => _toggleSave(clinic),
                              onCall: () => _callFacility(clinic),
                              onBookSlot: (doctor, slot) => _openQuickBook(
                                clinic,
                                doctor,
                                filter,
                                slot: slot,
                              ),
                              onBookToken: (doctor) =>
                                  _openQuickBook(clinic, doctor, filter),
                            );
                          },
                        ),
                      );
                    },
                  ),
                ],
              ),
            ),
          ),
        ],
      ),
    );
  }
}

// ─── Search, Symptom Suggestion Pills & Disclaimer ───────────────────────

class _SearchAndSuggestionHeader extends StatelessWidget {
  final TextEditingController controller;
  final String searchQuery;
  final MedSpecialty? selectedSpecialty;
  final List<MedSpecialty> suggestions;
  final ValueChanged<String> onQueryChanged;
  final VoidCallback onClearQuery;
  final ValueChanged<MedSpecialty> onSelectSuggestedSpecialty;

  const _SearchAndSuggestionHeader({
    required this.controller,
    required this.searchQuery,
    required this.selectedSpecialty,
    required this.suggestions,
    required this.onQueryChanged,
    required this.onClearQuery,
    required this.onSelectSuggestedSpecialty,
  });

  @override
  Widget build(BuildContext context) {
    final hasText =
        controller.text.isNotEmpty || searchQuery.trim().isNotEmpty;

    return Container(
      color: Colors.white,
      padding: const EdgeInsets.fromLTRB(16, 6, 16, 10),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          TextField(
            controller: controller,
            onChanged: onQueryChanged,
            textInputAction: TextInputAction.search,
            style: GoogleFonts.plusJakartaSans(
              fontSize: 13.5,
              fontWeight: FontWeight.w600,
              color: TeritoryColors.textPrimary,
            ),
            decoration: InputDecoration(
              isDense: true,
              hintText:
                  'Search symptom, clinic or test ("ear pain", "fever", "toothache")',
              hintStyle: GoogleFonts.plusJakartaSans(
                fontSize: 12.5,
                color: TeritoryColors.textMuted,
              ),
              prefixIcon: const Icon(
                Icons.search_rounded,
                color: _kMedCyan,
                size: 21,
              ),
              suffixIcon: hasText
                  ? IconButton(
                      tooltip: 'Clear search',
                      icon: const Icon(
                        Icons.close_rounded,
                        size: 18,
                        color: TeritoryColors.textSecondary,
                      ),
                      onPressed: onClearQuery,
                    )
                  : null,
              filled: true,
              fillColor: TeritoryColors.background,
              contentPadding: const EdgeInsets.symmetric(
                horizontal: 12,
                vertical: 11,
              ),
              border: OutlineInputBorder(
                borderRadius: BorderRadius.circular(14),
                borderSide: const BorderSide(color: TeritoryColors.border),
              ),
              enabledBorder: OutlineInputBorder(
                borderRadius: BorderRadius.circular(14),
                borderSide: const BorderSide(color: TeritoryColors.border),
              ),
              focusedBorder: OutlineInputBorder(
                borderRadius: BorderRadius.circular(14),
                borderSide: const BorderSide(color: _kMedCyan, width: 1.4),
              ),
            ),
          ),
          if (suggestions.isNotEmpty) ...[
            const SizedBox(height: 8),
            SizedBox(
              height: 34,
              child: ListView.separated(
                scrollDirection: Axis.horizontal,
                itemCount: suggestions.length,
                separatorBuilder: (_, _) => const SizedBox(width: 8),
                itemBuilder: (_, index) {
                  final spec = suggestions[index];
                  final isSelected = selectedSpecialty == spec;
                  return InkWell(
                    onTap: () => onSelectSuggestedSpecialty(spec),
                    borderRadius: BorderRadius.circular(20),
                    child: AnimatedContainer(
                      duration: const Duration(milliseconds: 160),
                      padding: const EdgeInsets.symmetric(
                        horizontal: 11,
                        vertical: 6,
                      ),
                      decoration: BoxDecoration(
                        color: isSelected ? _kMedCyan : _kMedCyanLight,
                        borderRadius: BorderRadius.circular(20),
                        border: Border.all(
                          color: isSelected
                              ? _kMedCyan
                              : _kMedCyan.withValues(alpha: 0.45),
                        ),
                      ),
                      child: Row(
                        mainAxisSize: MainAxisSize.min,
                        children: [
                          Icon(
                            spec.icon,
                            size: 14,
                            color: isSelected ? Colors.white : _kMedCyanDark,
                          ),
                          const SizedBox(width: 5),
                          Text(
                            'Suggested: ${spec.shortLabel} • ${spec.malayalamName}',
                            style: GoogleFonts.plusJakartaSans(
                              fontSize: 11.5,
                              fontWeight: FontWeight.w700,
                              color: isSelected ? Colors.white : _kMedCyanDark,
                            ),
                          ),
                        ],
                      ),
                    ),
                  );
                },
              ),
            ),
          ],
          const SizedBox(height: 7),
          Container(
            width: double.infinity,
            padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 6),
            decoration: BoxDecoration(
              color: const Color(0xFFF8FAFC),
              borderRadius: BorderRadius.circular(10),
              border: Border.all(color: TeritoryColors.border),
            ),
            child: Row(
              children: [
                const Icon(
                  Icons.info_outline_rounded,
                  size: 14,
                  color: _kMedCyanDark,
                ),
                const SizedBox(width: 6),
                Expanded(
                  child: Text(
                    suggestions.isNotEmpty
                        ? 'Symptom suggestions are for directory discovery only — not medical advice. Emergencies: dial 108.'
                        : 'Directory timings & slot previews are informational only — not medical advice. Emergencies: 108.',
                    style: GoogleFonts.plusJakartaSans(
                      fontSize: 10.5,
                      fontWeight: FontWeight.w500,
                      color: TeritoryColors.textSecondary,
                      height: 1.25,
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

// ─── 26 Bilingual Specialty Selector Strip ───────────────────────────────

class _SpecialtySelectorStrip extends StatelessWidget {
  final MedSpecialty? selectedSpecialty;
  final ValueChanged<MedSpecialty?> onSelect;

  const _SpecialtySelectorStrip({
    required this.selectedSpecialty,
    required this.onSelect,
  });

  @override
  Widget build(BuildContext context) {
    return SizedBox(
      height: 38,
      child: ListView(
        scrollDirection: Axis.horizontal,
        padding: const EdgeInsets.symmetric(horizontal: 16),
        children: [
          Padding(
            padding: const EdgeInsets.only(right: 8),
            child: ChoiceChip(
              avatar: Icon(
                Icons.apps_rounded,
                size: 15,
                color: selectedSpecialty == null ? Colors.white : _kMedCyan,
              ),
              label: const Text('All · എല്ലാം'),
              selected: selectedSpecialty == null,
              onSelected: (_) => onSelect(null),
              selectedColor: _kMedCyan,
              backgroundColor: TeritoryColors.background,
              showCheckmark: false,
              side: BorderSide(
                color: selectedSpecialty == null
                    ? _kMedCyan
                    : TeritoryColors.border,
              ),
              labelStyle: GoogleFonts.plusJakartaSans(
                fontSize: 12,
                fontWeight: FontWeight.w700,
                color: selectedSpecialty == null
                    ? Colors.white
                    : TeritoryColors.textPrimary,
              ),
            ),
          ),
          for (final spec in MedSpecialty.values)
            Padding(
              padding: const EdgeInsets.only(right: 8),
              child: ChoiceChip(
                avatar: Icon(
                  spec.icon,
                  size: 15,
                  color: selectedSpecialty == spec ? Colors.white : _kMedCyan,
                ),
                label: Text('${spec.englishName} · ${spec.malayalamName}'),
                selected: selectedSpecialty == spec,
                onSelected: (_) =>
                    onSelect(selectedSpecialty == spec ? null : spec),
                selectedColor: _kMedCyan,
                backgroundColor: TeritoryColors.background,
                showCheckmark: false,
                side: BorderSide(
                  color: selectedSpecialty == spec
                      ? _kMedCyan
                      : TeritoryColors.border,
                ),
                labelStyle: GoogleFonts.plusJakartaSans(
                  fontSize: 12,
                  fontWeight: FontWeight.w600,
                  color: selectedSpecialty == spec
                      ? Colors.white
                      : TeritoryColors.textPrimary,
                ),
              ),
            ),
        ],
      ),
    );
  }
}

// ─── Quick Facility Type Pills ───────────────────────────────────────────

class _FacilityTypeQuickStrip extends StatelessWidget {
  final MedMapFilterState filter;
  final ValueChanged<_QuickFacilityCategory> onSelectCategory;

  const _FacilityTypeQuickStrip({
    required this.filter,
    required this.onSelectCategory,
  });

  @override
  Widget build(BuildContext context) {
    return SizedBox(
      height: 34,
      child: ListView.separated(
        scrollDirection: Axis.horizontal,
        padding: const EdgeInsets.symmetric(horizontal: 16),
        itemCount: _QuickFacilityCategory.values.length,
        separatorBuilder: (_, _) => const SizedBox(width: 8),
        itemBuilder: (_, index) {
          final cat = _QuickFacilityCategory.values[index];
          final isSelected = cat.isEmergency
              ? filter.emergencyOnly
              : filter.facilityType == cat.facilityType;
          final activeBg =
              cat.isEmergency ? _kEmergencyRedLight : _kMedCyanLight;
          final activeFg = cat.isEmergency ? _kEmergencyRed : _kMedCyanDark;
          final activeBorder = cat.isEmergency ? _kEmergencyRed : _kMedCyan;

          return InkWell(
            onTap: () => onSelectCategory(cat),
            borderRadius: BorderRadius.circular(18),
            child: AnimatedContainer(
              duration: const Duration(milliseconds: 160),
              padding: const EdgeInsets.symmetric(horizontal: 11, vertical: 6),
              decoration: BoxDecoration(
                color: isSelected ? activeBg : Colors.white,
                borderRadius: BorderRadius.circular(18),
                border: Border.all(
                  color: isSelected ? activeBorder : TeritoryColors.border,
                ),
              ),
              child: Row(
                mainAxisSize: MainAxisSize.min,
                children: [
                  Icon(
                    cat.icon,
                    size: 14,
                    color: isSelected ? activeFg : TeritoryColors.textSecondary,
                  ),
                  const SizedBox(width: 5),
                  Text(
                    cat.label,
                    style: GoogleFonts.plusJakartaSans(
                      fontSize: 11.5,
                      fontWeight: FontWeight.w700,
                      color:
                          isSelected ? activeFg : TeritoryColors.textPrimary,
                    ),
                  ),
                ],
              ),
            ),
          );
        },
      ),
    );
  }
}

// ─── Smart Sort & Commute Row ────────────────────────────────────────────

class _SortAndCommuteRow extends StatelessWidget {
  final MedClinicSort selectedSort;
  final MedTransportMode selectedTransport;
  final ValueChanged<MedClinicSort> onSelectSort;
  final ValueChanged<MedTransportMode> onSelectTransport;

  const _SortAndCommuteRow({
    required this.selectedSort,
    required this.selectedTransport,
    required this.onSelectSort,
    required this.onSelectTransport,
  });

  String _transportEmoji(MedTransportMode mode) => switch (mode) {
        MedTransportMode.twoWheeler => '🛵',
        MedTransportMode.car => '🚗',
        MedTransportMode.walk => '🚶',
      };

  @override
  Widget build(BuildContext context) {
    return Padding(
      padding: const EdgeInsets.symmetric(horizontal: 16),
      child: Row(
        children: [
          PopupMenuButton<MedTransportMode>(
            tooltip: 'Commute mode for ETA',
            initialValue: selectedTransport,
            onSelected: onSelectTransport,
            color: Colors.white,
            shape: RoundedRectangleBorder(
              borderRadius: BorderRadius.circular(14),
            ),
            itemBuilder: (_) => [
              for (final mode in MedTransportMode.values)
                PopupMenuItem<MedTransportMode>(
                  value: mode,
                  child: Row(
                    mainAxisSize: MainAxisSize.min,
                    children: [
                      Text(
                        '${_transportEmoji(mode)} ${mode.shortLabel}',
                        style: GoogleFonts.plusJakartaSans(
                          fontSize: 13,
                          fontWeight: FontWeight.w700,
                          color: selectedTransport == mode
                              ? _kMedCyanDark
                              : TeritoryColors.textPrimary,
                        ),
                      ),
                      const SizedBox(width: 8),
                      Text(
                        mode.label,
                        style: GoogleFonts.plusJakartaSans(
                          fontSize: 11.5,
                          color: TeritoryColors.textSecondary,
                        ),
                      ),
                    ],
                  ),
                ),
            ],
            child: Container(
              height: 34,
              padding: const EdgeInsets.symmetric(horizontal: 10),
              decoration: BoxDecoration(
                color: _kMedCyanLight,
                borderRadius: BorderRadius.circular(17),
                border: Border.all(
                  color: _kMedCyan.withValues(alpha: 0.45),
                ),
              ),
              child: Row(
                mainAxisSize: MainAxisSize.min,
                children: [
                  Text(
                    '${_transportEmoji(selectedTransport)} ${selectedTransport.shortLabel}',
                    style: GoogleFonts.plusJakartaSans(
                      fontSize: 12,
                      fontWeight: FontWeight.w800,
                      color: _kMedCyanDark,
                    ),
                  ),
                  const SizedBox(width: 2),
                  const Icon(
                    Icons.keyboard_arrow_down_rounded,
                    size: 16,
                    color: _kMedCyanDark,
                  ),
                ],
              ),
            ),
          ),
          const SizedBox(width: 8),
          Container(
            width: 1,
            height: 22,
            color: TeritoryColors.border,
          ),
          const SizedBox(width: 8),
          Expanded(
            child: SizedBox(
              height: 34,
              child: ListView.separated(
                scrollDirection: Axis.horizontal,
                itemCount: MedClinicSort.values.length,
                separatorBuilder: (_, _) => const SizedBox(width: 6),
                itemBuilder: (_, index) {
                  final sort = MedClinicSort.values[index];
                  final isSelected = selectedSort == sort;
                  return FilterChip(
                    label: Text(sort.label),
                    selected: isSelected,
                    onSelected: (_) => onSelectSort(sort),
                    selectedColor: _kMedCyanLight,
                    backgroundColor: Colors.white,
                    showCheckmark: false,
                    materialTapTargetSize: MaterialTapTargetSize.shrinkWrap,
                    visualDensity: VisualDensity.compact,
                    labelPadding: const EdgeInsets.symmetric(horizontal: 4),
                    side: BorderSide(
                      color: isSelected ? _kMedCyan : TeritoryColors.border,
                    ),
                    labelStyle: GoogleFonts.plusJakartaSans(
                      fontSize: 11.5,
                      fontWeight: FontWeight.w700,
                      color: isSelected
                          ? _kMedCyanDark
                          : TeritoryColors.textSecondary,
                    ),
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

// ─── Directory Count & Active Filter Summary ─────────────────────────────

class _DirectorySummaryBar extends StatelessWidget {
  final AsyncValue<List<MedFacilityModel>> clinicsAsync;
  final MedMapFilterState filter;
  final VoidCallback onResetFilters;

  const _DirectorySummaryBar({
    required this.clinicsAsync,
    required this.filter,
    required this.onResetFilters,
  });

  @override
  Widget build(BuildContext context) {
    final count = clinicsAsync.valueOrNull?.length;
    final radiusLabel = '${filter.radiusKm.round()} km';

    return Padding(
      padding: const EdgeInsets.fromLTRB(16, 12, 16, 6),
      child: Row(
        children: [
          Expanded(
            child: Text(
              count == null
                  ? 'Searching within $radiusLabel'
                  : '$count ${count == 1 ? 'care center' : 'care centers'} within $radiusLabel',
              style: GoogleFonts.plusJakartaSans(
                fontSize: 12.5,
                fontWeight: FontWeight.w700,
                color: TeritoryColors.textSecondary,
              ),
              overflow: TextOverflow.ellipsis,
            ),
          ),
          if (filter.hasActiveFilters)
            TextButton.icon(
              onPressed: onResetFilters,
              style: TextButton.styleFrom(
                visualDensity: VisualDensity.compact,
                padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 2),
                foregroundColor: _kMedCyanDark,
              ),
              icon: const Icon(Icons.filter_alt_off_rounded, size: 15),
              label: Text(
                'Clear filters',
                style: GoogleFonts.plusJakartaSans(
                  fontSize: 11.5,
                  fontWeight: FontWeight.w700,
                ),
              ),
            ),
        ],
      ),
    );
  }
}

// ─── Rich Clinic Directory Card ──────────────────────────────────────────

class ClinicDirectoryCard extends StatelessWidget {
  final MedFacilityModel facility;
  final MedMapFilterState filter;
  final bool isSaving;
  final VoidCallback onOpenDetails;
  final VoidCallback onToggleSave;
  final VoidCallback onCall;
  final void Function(MedDoctorModel doctor, MedSlotPreview slot) onBookSlot;
  final void Function(MedDoctorModel doctor) onBookToken;

  const ClinicDirectoryCard({
    super.key,
    required this.facility,
    required this.filter,
    this.isSaving = false,
    required this.onOpenDetails,
    required this.onToggleSave,
    required this.onCall,
    required this.onBookSlot,
    required this.onBookToken,
  });

  MedDoctorModel? _pickLeadDoctor() {
    if (facility.doctors.isEmpty) return null;

    if (filter.specialty != null) {
      final bySelected = facility.doctors
          .where((d) => d.specialty == filter.specialty)
          .toList();
      if (bySelected.isNotEmpty) {
        return bySelected.firstWhere(
          (d) => d.isConsultingNow || d.isAvailableToday,
          orElse: () => bySelected.first,
        );
      }
    }

    final querySpecs = suggestSpecialtiesForQuery(filter.searchQuery);
    if (querySpecs.isNotEmpty) {
      final byQuery = facility.doctors
          .where((d) => querySpecs.contains(d.specialty))
          .toList();
      if (byQuery.isNotEmpty) {
        return byQuery.firstWhere(
          (d) => d.isConsultingNow || d.isAvailableToday,
          orElse: () => byQuery.first,
        );
      }
    }

    return facility.doctors.firstWhere(
      (d) => d.isConsultingNow || d.isAvailableToday,
      orElse: () => facility.doctors.first,
    );
  }

  MedDoctorModel? _doctorForSlot(MedSlotPreview slot, MedDoctorModel? lead) {
    final docId = slot.doctorId?.trim() ?? '';
    if (docId.isNotEmpty) {
      for (final doc in facility.doctors) {
        if (doc.id == docId) return doc;
      }
    }
    return lead ?? (facility.doctors.isNotEmpty ? facility.doctors.first : null);
  }

  List<MedSlotPreview> _resolveLiveSlots(MedDoctorModel? leadDoctor) {
    final available = facility.previewSlots
        .where((s) => s.isAvailable)
        .take(3)
        .toList();
    if (available.isNotEmpty) return available;

    final fallbackSlot =
        facility.nextAvailableSlot ?? leadDoctor?.nextAvailableSlot;
    if (fallbackSlot != null && fallbackSlot.isAvailable) {
      return [fallbackSlot];
    }
    return const [];
  }

  _StatusVisual _statusVisual() {
    final code = facility.consultingStatus.trim().toUpperCase();
    switch (code) {
      case 'OPEN_NOW':
        return const _StatusVisual(
          label: 'Consulting Now',
          fg: Color(0xFF047857),
          bg: Color(0xFFECFDF5),
        );
      case 'OPEN_24X7':
        return const _StatusVisual(
          label: 'Open 24x7',
          fg: Color(0xFF047857),
          bg: Color(0xFFECFDF5),
        );
      case 'CLOSING_SOON':
        return const _StatusVisual(
          label: 'Closing Soon',
          fg: Color(0xFFB45309),
          bg: Color(0xFFFEF3C7),
        );
      case 'ON_BREAK':
        return const _StatusVisual(
          label: 'On Break',
          fg: Color(0xFFB45309),
          bg: Color(0xFFFEF3C7),
        );
      case 'OPENS_LATER':
        final opens = facility.nextOpensAt?.trim() ?? '';
        return _StatusVisual(
          label: opens.isNotEmpty ? 'Opens $opens' : 'Opens Later',
          fg: _kMedCyanDark,
          bg: _kMedCyanLight,
        );
      case 'CLOSED_TODAY':
      case 'CLOSED':
        return const _StatusVisual(
          label: 'Closed Today',
          fg: TeritoryColors.textSecondary,
          bg: TeritoryColors.surfaceContainer,
        );
      default:
        return facility.isOpenNow
            ? const _StatusVisual(
                label: 'Open Now',
                fg: Color(0xFF047857),
                bg: Color(0xFFECFDF5),
              )
            : const _StatusVisual(
                label: 'Closed',
                fg: TeritoryColors.textSecondary,
                bg: TeritoryColors.surfaceContainer,
              );
    }
  }

  String? _reachText() {
    final etaMin = facility.etaFor(filter.transport);
    final km = facility.distanceKm;
    if (etaMin != null && km != null) {
      return '~$etaMin min · ${km.toStringAsFixed(1)} km';
    }
    if (etaMin != null) return '~$etaMin min';
    if (km != null) return '${km.toStringAsFixed(1)} km';
    return null;
  }

  @override
  Widget build(BuildContext context) {
    final leadDoctor = _pickLeadDoctor();
    final liveSlots = _resolveLiveSlots(leadDoctor);
    final tokenSummary = facility.tokenSummary ?? leadDoctor?.tokenSummary;
    final statusVisual = _statusVisual();
    final reachLabel = _reachText();
    final hoursLabel = facility.todayHoursLabel.trim().isNotEmpty
        ? facility.todayHoursLabel.trim()
        : (facility.is24x7 ? 'Open 24 hours' : 'Check clinic hours');
    final hasFee = facility.startingFee != null ||
        (leadDoctor != null && leadDoctor.consultationFee > 0);
    final feeText = hasFee
        ? 'From ${facility.startingFeeLabel}'
        : facility.startingFeeLabel;

    final isTokenPreferred =
        leadDoctor?.bookingMode == MedBookingMode.tokenQueue;
    final showTokenChip = tokenSummary != null &&
        (isTokenPreferred ||
            liveSlots.isEmpty ||
            leadDoctor?.bookingMode == MedBookingMode.both);

    final locationLine = [
      if (facility.locality.trim().isNotEmpty) facility.locality.trim(),
      if (facility.district.trim().isNotEmpty &&
          facility.district.trim() != facility.locality.trim())
        facility.district.trim(),
    ].join(', ');

    return Material(
      color: Colors.white,
      borderRadius: BorderRadius.circular(18),
      child: InkWell(
        onTap: onOpenDetails,
        borderRadius: BorderRadius.circular(18),
        child: Container(
          padding: const EdgeInsets.all(14),
          decoration: BoxDecoration(
            borderRadius: BorderRadius.circular(18),
            border: Border.all(color: TeritoryColors.border),
            boxShadow: [
              BoxShadow(
                color: Colors.black.withValues(alpha: 0.03),
                blurRadius: 10,
                offset: const Offset(0, 3),
              ),
            ],
          ),
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              // ── Top Row: Thumbnail/Icon + Name/Verified + Rating ──
              Row(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  _FacilityThumbnail(facility: facility),
                  const SizedBox(width: 12),
                  Expanded(
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        Row(
                          crossAxisAlignment: CrossAxisAlignment.start,
                          children: [
                            Expanded(
                              child: Row(
                                children: [
                                  Flexible(
                                    child: Text(
                                      facility.name,
                                      maxLines: 2,
                                      overflow: TextOverflow.ellipsis,
                                      style: GoogleFonts.plusJakartaSans(
                                        fontSize: 15.5,
                                        fontWeight: FontWeight.w800,
                                        color: TeritoryColors.textPrimary,
                                        height: 1.2,
                                      ),
                                    ),
                                  ),
                                  if (facility.isVerified) ...[
                                    const SizedBox(width: 4),
                                    const Icon(
                                      Icons.verified_rounded,
                                      size: 16,
                                      color: _kMedCyan,
                                    ),
                                  ],
                                ],
                              ),
                            ),
                            const SizedBox(width: 8),
                            Container(
                              padding: const EdgeInsets.symmetric(
                                horizontal: 7,
                                vertical: 3,
                              ),
                              decoration: BoxDecoration(
                                color: const Color(0xFFFFFBEB),
                                borderRadius: BorderRadius.circular(10),
                                border: Border.all(
                                  color: const Color(0xFFFDE68A),
                                ),
                              ),
                              child: Row(
                                mainAxisSize: MainAxisSize.min,
                                children: [
                                  const Icon(
                                    Icons.star_rounded,
                                    size: 13,
                                    color: Color(0xFFF59E0B),
                                  ),
                                  const SizedBox(width: 2),
                                  Text(
                                    facility.rating.toStringAsFixed(1),
                                    style: GoogleFonts.plusJakartaSans(
                                      fontSize: 11,
                                      fontWeight: FontWeight.w800,
                                      color: const Color(0xFF92400E),
                                    ),
                                  ),
                                ],
                              ),
                            ),
                          ],
                        ),
                        if (locationLine.isNotEmpty) ...[
                          const SizedBox(height: 3),
                          Row(
                            children: [
                              const Icon(
                                Icons.location_on_outlined,
                                size: 13,
                                color: TeritoryColors.textMuted,
                              ),
                              const SizedBox(width: 3),
                              Expanded(
                                child: Text(
                                  locationLine,
                                  maxLines: 1,
                                  overflow: TextOverflow.ellipsis,
                                  style: GoogleFonts.plusJakartaSans(
                                    fontSize: 11.5,
                                    color: TeritoryColors.textSecondary,
                                  ),
                                ),
                              ),
                            ],
                          ),
                        ],
                        const SizedBox(height: 6),
                        Wrap(
                          spacing: 6,
                          runSpacing: 4,
                          children: [
                            _TagPill(
                              icon: facility.facilityType.icon,
                              label: facility.facilityType.shortLabel,
                              bg: TeritoryColors.surfaceContainer,
                              fg: TeritoryColors.textPrimary,
                            ),
                            _TagPill(
                              icon: facility.primarySpecialty.icon,
                              label: facility.primarySpecialty.englishName,
                              bg: _kMedCyanLight,
                              fg: _kMedCyanDark,
                            ),
                            if (facility.is24x7)
                              const _TagPill(
                                icon: Icons.schedule_rounded,
                                label: '24x7',
                                bg: Color(0xFFECFDF5),
                                fg: Color(0xFF047857),
                              ),
                            if (facility.emergencySupported)
                              const _TagPill(
                                icon: Icons.emergency_rounded,
                                label: 'ER',
                                bg: _kEmergencyRedLight,
                                fg: _kEmergencyRed,
                              ),
                          ],
                        ),
                      ],
                    ),
                  ),
                ],
              ),

              const SizedBox(height: 11),
              const Divider(height: 1, color: TeritoryColors.border),
              const SizedBox(height: 10),

              // ── Lead Doctor + Qualification + Languages (or Lab Summary) ──
              if (leadDoctor != null) ...[
                Row(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Container(
                      width: 28,
                      height: 28,
                      decoration: BoxDecoration(
                        color: _kMedCyanLight,
                        borderRadius: BorderRadius.circular(8),
                      ),
                      child: const Icon(
                        Icons.person_rounded,
                        size: 16,
                        color: _kMedCyanDark,
                      ),
                    ),
                    const SizedBox(width: 8),
                    Expanded(
                      child: Column(
                        crossAxisAlignment: CrossAxisAlignment.start,
                        children: [
                          Text(
                            [
                              leadDoctor.name,
                              if (leadDoctor.qualification.trim().isNotEmpty)
                                leadDoctor.qualification.trim(),
                              if (facility.doctors.length > 1)
                                '+${facility.doctors.length - 1} more',
                            ].join(' · '),
                            maxLines: 1,
                            overflow: TextOverflow.ellipsis,
                            style: GoogleFonts.plusJakartaSans(
                              fontSize: 12.5,
                              fontWeight: FontWeight.w700,
                              color: TeritoryColors.textPrimary,
                            ),
                          ),
                          const SizedBox(height: 2),
                          Row(
                            children: [
                              const Icon(
                                Icons.translate_rounded,
                                size: 12,
                                color: TeritoryColors.textMuted,
                              ),
                              const SizedBox(width: 4),
                              Expanded(
                                child: Text(
                                  leadDoctor.languagesLabel,
                                  maxLines: 1,
                                  overflow: TextOverflow.ellipsis,
                                  style: GoogleFonts.plusJakartaSans(
                                    fontSize: 11,
                                    fontWeight: FontWeight.w500,
                                    color: TeritoryColors.textSecondary,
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
                const SizedBox(height: 9),
              ] else if (facility.labCatalog.isNotEmpty ||
                  facility.homeVisitSupported) ...[
                Row(
                  children: [
                    const Icon(
                      Icons.biotech_rounded,
                      size: 15,
                      color: _kMedCyanDark,
                    ),
                    const SizedBox(width: 6),
                    Expanded(
                      child: Text(
                        [
                          if (facility.labCatalog.isNotEmpty)
                            '${facility.labCatalog.length} diagnostic tests available',
                          if (facility.homeVisitSupported)
                            'Home sample / care available',
                        ].join(' · '),
                        maxLines: 1,
                        overflow: TextOverflow.ellipsis,
                        style: GoogleFonts.plusJakartaSans(
                          fontSize: 12,
                          fontWeight: FontWeight.w600,
                          color: TeritoryColors.textPrimary,
                        ),
                      ),
                    ),
                  ],
                ),
                const SizedBox(height: 9),
              ],

              // ── Expected Reach Time + Starting Fee ──
              Row(
                children: [
                  if (reachLabel != null) ...[
                    Icon(
                      filter.transport.icon,
                      size: 15,
                      color: _kMedCyan,
                    ),
                    const SizedBox(width: 5),
                    Text(
                      reachLabel,
                      style: GoogleFonts.plusJakartaSans(
                        fontSize: 12.5,
                        fontWeight: FontWeight.w800,
                        color: _kMedCyanDark,
                      ),
                    ),
                    const SizedBox(width: 10),
                  ],
                  const Spacer(),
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
                      feeText,
                      style: GoogleFonts.plusJakartaSans(
                        fontSize: 12,
                        fontWeight: FontWeight.w800,
                        color: TeritoryColors.textPrimary,
                      ),
                    ),
                  ),
                ],
              ),
              const SizedBox(height: 8),

              // ── Consulting Hours Today + Status Pill ──
              Row(
                children: [
                  Container(
                    padding: const EdgeInsets.symmetric(
                      horizontal: 8,
                      vertical: 3.5,
                    ),
                    decoration: BoxDecoration(
                      color: statusVisual.bg,
                      borderRadius: BorderRadius.circular(10),
                    ),
                    child: Row(
                      mainAxisSize: MainAxisSize.min,
                      children: [
                        Container(
                          width: 6,
                          height: 6,
                          decoration: BoxDecoration(
                            shape: BoxShape.circle,
                            color: statusVisual.fg,
                          ),
                        ),
                        const SizedBox(width: 5),
                        Text(
                          statusVisual.label,
                          style: GoogleFonts.plusJakartaSans(
                            fontSize: 11,
                            fontWeight: FontWeight.w800,
                            color: statusVisual.fg,
                          ),
                        ),
                      ],
                    ),
                  ),
                  const SizedBox(width: 8),
                  Expanded(
                    child: Text(
                      hoursLabel,
                      maxLines: 1,
                      overflow: TextOverflow.ellipsis,
                      style: GoogleFonts.plusJakartaSans(
                        fontSize: 11.5,
                        fontWeight: FontWeight.w600,
                        color: TeritoryColors.textSecondary,
                      ),
                    ),
                  ),
                  if ((leadDoctor?.delayMinutes ?? 0) > 0) ...[
                    const SizedBox(width: 6),
                    Text(
                      '+${leadDoctor!.delayMinutes}m delay',
                      style: GoogleFonts.plusJakartaSans(
                        fontSize: 11,
                        fontWeight: FontWeight.w700,
                        color: const Color(0xFFB45309),
                      ),
                    ),
                  ],
                ],
              ),

              // ── Inline Live Slots OR Live Token Queue Chip ──
              if ((!isTokenPreferred && liveSlots.isNotEmpty) ||
                  showTokenChip) ...[
                const SizedBox(height: 10),
                if (!isTokenPreferred && liveSlots.isNotEmpty) ...[
                  Text(
                    'Next live slots · tap to quick-book',
                    style: GoogleFonts.plusJakartaSans(
                      fontSize: 10.5,
                      fontWeight: FontWeight.w700,
                      color: TeritoryColors.textSecondary,
                    ),
                  ),
                  const SizedBox(height: 6),
                  Wrap(
                    spacing: 7,
                    runSpacing: 6,
                    children: [
                      for (final slot in liveSlots)
                        _LiveSlotChip(
                          slot: slot,
                          onTap: () {
                            final doc = _doctorForSlot(slot, leadDoctor);
                            if (doc != null) {
                              onBookSlot(doc, slot);
                            } else {
                              onOpenDetails();
                            }
                          },
                        ),
                    ],
                  ),
                ],
                if (showTokenChip) ...[
                  if (!isTokenPreferred && liveSlots.isNotEmpty)
                    const SizedBox(height: 7),
                  _TokenQueueChip(
                    summary: tokenSummary,
                    onTap: () {
                      if (leadDoctor != null) {
                        onBookToken(leadDoctor);
                      } else {
                        onOpenDetails();
                      }
                    },
                  ),
                ],
              ],

              const SizedBox(height: 11),

              // ── Action Row: Save | Details | Call ──
              Row(
                children: [
                  Expanded(
                    child: OutlinedButton.icon(
                      onPressed: isSaving ? null : onToggleSave,
                      style: OutlinedButton.styleFrom(
                        padding: const EdgeInsets.symmetric(
                          horizontal: 8,
                          vertical: 8,
                        ),
                        foregroundColor: facility.isSaved
                            ? _kMedCyanDark
                            : TeritoryColors.textPrimary,
                        backgroundColor: facility.isSaved
                            ? _kMedCyanLight
                            : Colors.white,
                        side: BorderSide(
                          color: facility.isSaved
                              ? _kMedCyan
                              : TeritoryColors.border,
                        ),
                        shape: RoundedRectangleBorder(
                          borderRadius: BorderRadius.circular(12),
                        ),
                      ),
                      icon: isSaving
                          ? const SizedBox(
                              width: 14,
                              height: 14,
                              child: CircularProgressIndicator(
                                strokeWidth: 2,
                                color: _kMedCyan,
                              ),
                            )
                          : Icon(
                              facility.isSaved
                                  ? Icons.bookmark_rounded
                                  : Icons.bookmark_border_rounded,
                              size: 16,
                              color: facility.isSaved
                                  ? _kMedCyanDark
                                  : TeritoryColors.textSecondary,
                            ),
                      label: Text(
                        facility.isSaved ? 'Saved' : 'Save',
                        maxLines: 1,
                        overflow: TextOverflow.ellipsis,
                        style: GoogleFonts.plusJakartaSans(
                          fontSize: 12,
                          fontWeight: FontWeight.w700,
                        ),
                      ),
                    ),
                  ),
                  const SizedBox(width: 8),
                  Expanded(
                    flex: 2,
                    child: FilledButton.icon(
                      onPressed: onOpenDetails,
                      style: FilledButton.styleFrom(
                        backgroundColor: _kMedCyan,
                        foregroundColor: Colors.white,
                        padding: const EdgeInsets.symmetric(
                          horizontal: 10,
                          vertical: 8,
                        ),
                        shape: RoundedRectangleBorder(
                          borderRadius: BorderRadius.circular(12),
                        ),
                      ),
                      icon: const Icon(Icons.info_outline_rounded, size: 16),
                      label: Text(
                        'Details',
                        maxLines: 1,
                        overflow: TextOverflow.ellipsis,
                        style: GoogleFonts.plusJakartaSans(
                          fontSize: 12,
                          fontWeight: FontWeight.w800,
                        ),
                      ),
                    ),
                  ),
                  const SizedBox(width: 8),
                  Expanded(
                    child: OutlinedButton.icon(
                      onPressed: onCall,
                      style: OutlinedButton.styleFrom(
                        padding: const EdgeInsets.symmetric(
                          horizontal: 8,
                          vertical: 8,
                        ),
                        foregroundColor: _kMedCyanDark,
                        side: BorderSide(
                          color: _kMedCyan.withValues(alpha: 0.45),
                        ),
                        shape: RoundedRectangleBorder(
                          borderRadius: BorderRadius.circular(12),
                        ),
                      ),
                      icon: const Icon(Icons.call_rounded, size: 16),
                      label: Text(
                        'Call',
                        maxLines: 1,
                        overflow: TextOverflow.ellipsis,
                        style: GoogleFonts.plusJakartaSans(
                          fontSize: 12,
                          fontWeight: FontWeight.w700,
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
    );
  }
}

class _StatusVisual {
  final String label;
  final Color fg;
  final Color bg;

  const _StatusVisual({
    required this.label,
    required this.fg,
    required this.bg,
  });
}

class _FacilityThumbnail extends StatelessWidget {
  final MedFacilityModel facility;

  const _FacilityThumbnail({required this.facility});

  @override
  Widget build(BuildContext context) {
    final hasPhoto = facility.photos.isNotEmpty;
    return ClipRRect(
      borderRadius: BorderRadius.circular(14),
      child: Container(
        width: 58,
        height: 58,
        color: _kMedCyanLight,
        child: hasPhoto
            ? CachedNetworkImage(
                imageUrl: facility.photos.first,
                fit: BoxFit.cover,
                placeholder: (_, _) => Icon(
                  facility.facilityType.icon,
                  color: _kMedCyan,
                  size: 26,
                ),
                errorWidget: (_, _, _) => Icon(
                  facility.facilityType.icon,
                  color: _kMedCyan,
                  size: 26,
                ),
              )
            : Icon(
                facility.facilityType.icon,
                color: _kMedCyan,
                size: 28,
              ),
      ),
    );
  }
}

class _TagPill extends StatelessWidget {
  final IconData icon;
  final String label;
  final Color bg;
  final Color fg;

  const _TagPill({
    required this.icon,
    required this.label,
    required this.bg,
    required this.fg,
  });

  @override
  Widget build(BuildContext context) {
    return Container(
      padding: const EdgeInsets.symmetric(horizontal: 7, vertical: 3),
      decoration: BoxDecoration(
        color: bg,
        borderRadius: BorderRadius.circular(10),
      ),
      child: Row(
        mainAxisSize: MainAxisSize.min,
        children: [
          Icon(icon, size: 12, color: fg),
          const SizedBox(width: 4),
          Text(
            label,
            style: GoogleFonts.plusJakartaSans(
              fontSize: 10.5,
              fontWeight: FontWeight.w700,
              color: fg,
            ),
          ),
        ],
      ),
    );
  }
}

class _LiveSlotChip extends StatelessWidget {
  final MedSlotPreview slot;
  final VoidCallback onTap;

  const _LiveSlotChip({
    required this.slot,
    required this.onTap,
  });

  @override
  Widget build(BuildContext context) {
    final reachable = slot.isReachable;
    final bg = reachable ? _kMedCyanLight : const Color(0xFFFFFBEB);
    final border = reachable
        ? _kMedCyan.withValues(alpha: 0.45)
        : const Color(0xFFF59E0B).withValues(alpha: 0.45);
    final fg = reachable ? _kMedCyanDark : const Color(0xFFB45309);

    return Material(
      color: bg,
      borderRadius: BorderRadius.circular(10),
      child: InkWell(
        onTap: onTap,
        borderRadius: BorderRadius.circular(10),
        child: Container(
          padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 6),
          decoration: BoxDecoration(
            borderRadius: BorderRadius.circular(10),
            border: Border.all(color: border),
          ),
          child: Row(
            mainAxisSize: MainAxisSize.min,
            children: [
              Icon(
                reachable
                    ? Icons.event_available_rounded
                    : Icons.schedule_rounded,
                size: 13,
                color: fg,
              ),
              const SizedBox(width: 4),
              Text(
                slot.label,
                style: GoogleFonts.plusJakartaSans(
                  fontSize: 11.5,
                  fontWeight: FontWeight.w800,
                  color: fg,
                ),
              ),
            ],
          ),
        ),
      ),
    );
  }
}

class _TokenQueueChip extends StatelessWidget {
  final MedTokenSummary summary;
  final VoidCallback onTap;

  const _TokenQueueChip({
    required this.summary,
    required this.onTap,
  });

  @override
  Widget build(BuildContext context) {
    final nowToken = summary.currentServingToken;
    final waitMin = summary.estimatedWaitMin;

    return Material(
      color: _kMedCyanLight,
      borderRadius: BorderRadius.circular(11),
      child: InkWell(
        onTap: onTap,
        borderRadius: BorderRadius.circular(11),
        child: Container(
          padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 7),
          decoration: BoxDecoration(
            borderRadius: BorderRadius.circular(11),
            border: Border.all(color: _kMedCyan.withValues(alpha: 0.45)),
          ),
          child: Row(
            mainAxisSize: MainAxisSize.min,
            children: [
              const Icon(
                Icons.confirmation_number_rounded,
                size: 14,
                color: _kMedCyanDark,
              ),
              const SizedBox(width: 6),
              Flexible(
                child: Text(
                  'Now #$nowToken · Est. Wait ~${waitMin}m',
                  style: GoogleFonts.plusJakartaSans(
                    fontSize: 11.5,
                    fontWeight: FontWeight.w800,
                    color: _kMedCyanDark,
                  ),
                ),
              ),
              if (summary.nextTokenNumber != null) ...[
                const SizedBox(width: 6),
                Text(
                  '· Get #${summary.nextTokenNumber}',
                  style: GoogleFonts.plusJakartaSans(
                    fontSize: 11,
                    fontWeight: FontWeight.w700,
                    color: _kMedCyan,
                  ),
                ),
              ],
            ],
          ),
        ),
      ),
    );
  }
}

// ─── Empty, Error & Partner Promo Cards ──────────────────────────────────

class _EmptyDirectoryCard extends StatelessWidget {
  final bool hasActiveFilters;
  final double radiusKm;
  final VoidCallback onResetFilters;
  final VoidCallback onExpandRadius;

  const _EmptyDirectoryCard({
    required this.hasActiveFilters,
    required this.radiusKm,
    required this.onResetFilters,
    required this.onExpandRadius,
  });

  @override
  Widget build(BuildContext context) {
    return Container(
      width: double.infinity,
      padding: const EdgeInsets.all(22),
      decoration: BoxDecoration(
        color: Colors.white,
        borderRadius: BorderRadius.circular(18),
        border: Border.all(color: TeritoryColors.border),
      ),
      child: Column(
        children: [
          Container(
            width: 52,
            height: 52,
            decoration: const BoxDecoration(
              color: _kMedCyanLight,
              shape: BoxShape.circle,
            ),
            child: const Icon(
              Icons.local_hospital_outlined,
              size: 28,
              color: _kMedCyan,
            ),
          ),
          const SizedBox(height: 12),
          Text(
            'No clinics or centers match nearby',
            textAlign: TextAlign.center,
            style: GoogleFonts.plusJakartaSans(
              fontSize: 15,
              fontWeight: FontWeight.w800,
              color: TeritoryColors.textPrimary,
            ),
          ),
          const SizedBox(height: 5),
          Text(
            hasActiveFilters
                ? 'Try clearing your specialty/symptom filter or expanding your search radius.'
                : 'No facilities listed within ${radiusKm.round()} km yet.',
            textAlign: TextAlign.center,
            style: GoogleFonts.plusJakartaSans(
              fontSize: 12.5,
              color: TeritoryColors.textSecondary,
              height: 1.35,
            ),
          ),
          const SizedBox(height: 14),
          Wrap(
            spacing: 8,
            runSpacing: 8,
            alignment: WrapAlignment.center,
            children: [
              if (hasActiveFilters)
                FilledButton.icon(
                  onPressed: onResetFilters,
                  style: FilledButton.styleFrom(
                    backgroundColor: _kMedCyan,
                    foregroundColor: Colors.white,
                  ),
                  icon: const Icon(Icons.filter_alt_off_rounded, size: 16),
                  label: const Text('Reset Filters'),
                ),
              if (radiusKm < 30)
                OutlinedButton.icon(
                  onPressed: onExpandRadius,
                  style: OutlinedButton.styleFrom(
                    foregroundColor: _kMedCyanDark,
                    side: const BorderSide(color: _kMedCyan),
                  ),
                  icon: const Icon(Icons.radar_rounded, size: 16),
                  label: const Text('Search 30 km'),
                ),
            ],
          ),
        ],
      ),
    );
  }
}

class _ErrorDirectoryCard extends StatelessWidget {
  final String message;
  final VoidCallback onRetry;

  const _ErrorDirectoryCard({
    required this.message,
    required this.onRetry,
  });

  @override
  Widget build(BuildContext context) {
    return Container(
      width: double.infinity,
      padding: const EdgeInsets.all(22),
      decoration: BoxDecoration(
        color: Colors.white,
        borderRadius: BorderRadius.circular(18),
        border: Border.all(color: TeritoryColors.border),
      ),
      child: Column(
        children: [
          const Icon(
            Icons.cloud_off_rounded,
            size: 40,
            color: TeritoryColors.textMuted,
          ),
          const SizedBox(height: 10),
          Text(
            message,
            textAlign: TextAlign.center,
            style: GoogleFonts.plusJakartaSans(
              fontSize: 13.5,
              fontWeight: FontWeight.w600,
              color: TeritoryColors.textPrimary,
            ),
          ),
          const SizedBox(height: 12),
          FilledButton.icon(
            onPressed: onRetry,
            style: FilledButton.styleFrom(
              backgroundColor: _kMedCyan,
              foregroundColor: Colors.white,
            ),
            icon: const Icon(Icons.refresh_rounded, size: 18),
            label: const Text('Retry'),
          ),
        ],
      ),
    );
  }
}

class _PartnerRegistrationPromoCard extends StatelessWidget {
  final MedFacilityModel? myFacility;
  final VoidCallback onTap;

  const _PartnerRegistrationPromoCard({
    required this.myFacility,
    required this.onTap,
  });

  @override
  Widget build(BuildContext context) {
    final hasFacility = myFacility != null;

    return Container(
      padding: const EdgeInsets.all(16),
      decoration: BoxDecoration(
        gradient: const LinearGradient(
          begin: Alignment.topLeft,
          end: Alignment.bottomRight,
          colors: [_kMedCyanDark, _kMedCyan],
        ),
        borderRadius: BorderRadius.circular(18),
        boxShadow: [
          BoxShadow(
            color: _kMedCyan.withValues(alpha: 0.25),
            blurRadius: 12,
            offset: const Offset(0, 4),
          ),
        ],
      ),
      child: Row(
        children: [
          Container(
            width: 44,
            height: 44,
            decoration: BoxDecoration(
              color: Colors.white.withValues(alpha: 0.18),
              borderRadius: BorderRadius.circular(12),
            ),
            child: Icon(
              hasFacility
                  ? Icons.medical_information_rounded
                  : Icons.add_business_rounded,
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
                  hasFacility
                      ? 'Managing ${myFacility!.name}'
                      : 'Own a Clinic, Lab or Pharmacy? Register free',
                  style: GoogleFonts.plusJakartaSans(
                    fontSize: 14,
                    fontWeight: FontWeight.w800,
                    color: Colors.white,
                    height: 1.2,
                  ),
                ),
                const SizedBox(height: 3),
                Text(
                  hasFacility
                      ? 'Update clinic hours, doctors, OP tokens & diagnostics catalog.'
                      : 'Reach nearby patients with live slot booking, OP tokens & road ETA.',
                  style: GoogleFonts.plusJakartaSans(
                    fontSize: 11.5,
                    color: Colors.white.withValues(alpha: 0.9),
                    height: 1.3,
                  ),
                ),
              ],
            ),
          ),
          const SizedBox(width: 10),
          ElevatedButton(
            onPressed: onTap,
            style: ElevatedButton.styleFrom(
              backgroundColor: Colors.white,
              foregroundColor: _kMedCyanDark,
              elevation: 0,
              padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 10),
              shape: RoundedRectangleBorder(
                borderRadius: BorderRadius.circular(12),
              ),
            ),
            child: Text(
              hasFacility ? 'Manage' : 'Register',
              style: GoogleFonts.plusJakartaSans(
                fontSize: 12,
                fontWeight: FontWeight.w800,
              ),
            ),
          ),
        ],
      ),
    );
  }
}
