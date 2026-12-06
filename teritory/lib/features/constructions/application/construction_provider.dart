import 'package:flutter_riverpod/flutter_riverpod.dart';

import '../../../core/providers/location_provider.dart';
import '../../../core/services/location_service.dart';
import '../data/construction_models.dart';
import '../data/construction_repository.dart';

enum ContractorSort {
  nearest('nearest', 'Nearest'),
  highestRated('rating', 'Highest Rated'),
  mostProjects('projects', 'Most Projects');

  final String apiValue;
  final String label;
  const ContractorSort(this.apiValue, this.label);
}

// ─── FILTER & SORT STATE ───────────────────────────────────────────────

class SelectedConstructionCategoryNotifier
    extends Notifier<ConstructionCategory?> {
  @override
  ConstructionCategory? build() => null;

  void select(ConstructionCategory? category) => state = category;
}

final selectedConstructionCategoryProvider = NotifierProvider<
    SelectedConstructionCategoryNotifier, ConstructionCategory?>(
  SelectedConstructionCategoryNotifier.new,
);

class ContractorSortNotifier extends Notifier<ContractorSort> {
  @override
  ContractorSort build() => ContractorSort.nearest;

  void setSort(ContractorSort sort) => state = sort;
}

final contractorSortProvider =
    NotifierProvider<ContractorSortNotifier, ContractorSort>(
  ContractorSortNotifier.new,
);

class ConstructionSearchNotifier extends Notifier<String> {
  @override
  String build() => '';

  void setQuery(String query) => state = query;
}

final constructionSearchProvider =
    NotifierProvider<ConstructionSearchNotifier, String>(
  ConstructionSearchNotifier.new,
);

// ─── MY CONTRACTOR PROFILE ─────────────────────────────────────────────

class MyConstructionProviderNotifier
    extends AsyncNotifier<ConstructionProviderModel?> {
  @override
  Future<ConstructionProviderModel?> build() {
    return ConstructionRepository.instance.fetchMyProviderProfile();
  }

  Future<void> refresh() async {
    state = const AsyncLoading<ConstructionProviderModel?>()
        .copyWithPrevious(state);
    state = await AsyncValue.guard(
      () => ConstructionRepository.instance.fetchMyProviderProfile(),
    );
  }

  Future<ConstructionProviderModel> register({
    required String companyName,
    required ConstructionCategory type,
    List<String> services = const [],
    String description = '',
    String locality = '',
    required double lat,
    required double lng,
  }) async {
    final created = await ConstructionRepository.instance.registerProvider(
      companyName: companyName,
      type: type,
      services: services,
      description: description,
      locality: locality,
      lat: lat,
      lng: lng,
    );
    state = AsyncData(created);
    ref.invalidate(nearbyProvidersProvider);
    return created;
  }
}

final myConstructionProviderProvider = AsyncNotifierProvider<
    MyConstructionProviderNotifier, ConstructionProviderModel?>(
  MyConstructionProviderNotifier.new,
);

// ─── NEARBY PROVIDERS / CONTRACTORS ────────────────────────────────────

class NearbyProvidersNotifier
    extends AsyncNotifier<List<ConstructionProviderModel>> {
  @override
  Future<List<ConstructionProviderModel>> build() {
    final loc = ref.watch(mapLocationProvider).valueOrNull;
    final category = ref.watch(selectedConstructionCategoryProvider);
    final sort = ref.watch(contractorSortProvider);
    final query = ref.watch(constructionSearchProvider);

    final lat = loc?.coordinates.latitude ?? MapLocation.fallbackLat;
    final lng = loc?.coordinates.longitude ?? MapLocation.fallbackLng;

    return ConstructionRepository.instance.fetchProviders(
      lat: lat,
      lng: lng,
      category: category,
      sort: sort.apiValue,
      query: query,
    );
  }

  Future<void> refresh() async {
    state = const AsyncLoading<List<ConstructionProviderModel>>()
        .copyWithPrevious(state);
    state = await AsyncValue.guard(build);
  }
}

final nearbyProvidersProvider = AsyncNotifierProvider<
    NearbyProvidersNotifier, List<ConstructionProviderModel>>(
  NearbyProvidersNotifier.new,
);

final constructionProviderDetailProvider = FutureProvider.autoDispose
    .family<ConstructionProviderModel, String>((ref, providerId) {
  return ConstructionRepository.instance.fetchProviderDetail(providerId);
});

// ─── EQUIPMENT HIRE ────────────────────────────────────────────────────

class EquipmentListingsNotifier
    extends AsyncNotifier<List<EquipmentListingModel>> {
  @override
  Future<List<EquipmentListingModel>> build() {
    final loc = ref.watch(mapLocationProvider).valueOrNull;
    final lat = loc?.coordinates.latitude ?? MapLocation.fallbackLat;
    final lng = loc?.coordinates.longitude ?? MapLocation.fallbackLng;
    return ConstructionRepository.instance.fetchEquipment(lat: lat, lng: lng);
  }

  Future<void> refresh() async {
    state = const AsyncLoading<List<EquipmentListingModel>>()
        .copyWithPrevious(state);
    state = await AsyncValue.guard(build);
  }

  Future<EquipmentListingModel> addEquipment({
    required String name,
    required String category,
    required String rateType,
    required double rate,
    String description = '',
    bool isAvailable = true,
  }) async {
    final created = await ConstructionRepository.instance.addEquipment(
      name: name,
      category: category,
      rateType: rateType,
      rate: rate,
      description: description,
      isAvailable: isAvailable,
    );
    final current = state.valueOrNull ?? const <EquipmentListingModel>[];
    state = AsyncData([created, ...current]);
    return created;
  }

  Future<void> deleteEquipment(String equipmentId) async {
    await ConstructionRepository.instance.deleteEquipment(equipmentId);
    final current = state.valueOrNull ?? const <EquipmentListingModel>[];
    state = AsyncData(
      current.where((e) => e.id != equipmentId).toList(),
    );
  }
}

final equipmentListingsProvider = AsyncNotifierProvider<
    EquipmentListingsNotifier, List<EquipmentListingModel>>(
  EquipmentListingsNotifier.new,
);

// ─── MATERIALS SUPPLY ──────────────────────────────────────────────────

class MaterialListingsNotifier
    extends AsyncNotifier<List<MaterialListingModel>> {
  @override
  Future<List<MaterialListingModel>> build() {
    final loc = ref.watch(mapLocationProvider).valueOrNull;
    final lat = loc?.coordinates.latitude ?? MapLocation.fallbackLat;
    final lng = loc?.coordinates.longitude ?? MapLocation.fallbackLng;
    return ConstructionRepository.instance.fetchMaterials(lat: lat, lng: lng);
  }

  Future<void> refresh() async {
    state = const AsyncLoading<List<MaterialListingModel>>()
        .copyWithPrevious(state);
    state = await AsyncValue.guard(build);
  }

  Future<MaterialListingModel> addMaterial({
    required String name,
    required String category,
    required double unitPrice,
    required String unit,
    String minOrder = '1 load',
    bool deliveryAvailable = true,
  }) async {
    final created = await ConstructionRepository.instance.addMaterial(
      name: name,
      category: category,
      unitPrice: unitPrice,
      unit: unit,
      minOrder: minOrder,
      deliveryAvailable: deliveryAvailable,
    );
    final current = state.valueOrNull ?? const <MaterialListingModel>[];
    state = AsyncData([created, ...current]);
    return created;
  }

  Future<void> deleteMaterial(String materialId) async {
    await ConstructionRepository.instance.deleteMaterial(materialId);
    final current = state.valueOrNull ?? const <MaterialListingModel>[];
    state = AsyncData(
      current.where((m) => m.id != materialId).toList(),
    );
  }
}

final materialListingsProvider = AsyncNotifierProvider<
    MaterialListingsNotifier, List<MaterialListingModel>>(
  MaterialListingsNotifier.new,
);

// ─── REQUIREMENTS & QUOTES ─────────────────────────────────────────────

class ConstructionPostsNotifier
    extends AsyncNotifier<List<ConstructionPostModel>> {
  @override
  Future<List<ConstructionPostModel>> build() {
    final loc = ref.watch(mapLocationProvider).valueOrNull;
    final lat = loc?.coordinates.latitude ?? MapLocation.fallbackLat;
    final lng = loc?.coordinates.longitude ?? MapLocation.fallbackLng;
    return ConstructionRepository.instance.fetchPosts(lat: lat, lng: lng);
  }

  Future<void> refresh() async {
    state = const AsyncLoading<List<ConstructionPostModel>>()
        .copyWithPrevious(state);
    state = await AsyncValue.guard(build);
  }

  Future<ConstructionPostModel> createPost({
    required ConstructionCategory category,
    String subType = '',
    required String description,
    String locality = '',
    required double lat,
    required double lng,
    double? budgetMin,
    double? budgetMax,
    String timeline = 'This week',
    List<String> photos = const [],
  }) async {
    final created = await ConstructionRepository.instance.createPost(
      category: category,
      subType: subType,
      description: description,
      locality: locality,
      lat: lat,
      lng: lng,
      budgetMin: budgetMin,
      budgetMax: budgetMax,
      timeline: timeline,
      photos: photos,
    );
    final current = state.valueOrNull ?? const <ConstructionPostModel>[];
    state = AsyncData([created, ...current]);
    return created;
  }

  Future<ConstructionQuoteModel> submitQuote({
    required String postId,
    required double amount,
    String notes = '',
  }) async {
    final quote = await ConstructionRepository.instance.submitQuote(
      postId: postId,
      amount: amount,
      notes: notes,
    );
    final current = state.valueOrNull ?? const <ConstructionPostModel>[];
    state = AsyncData([
      for (final post in current)
        if (post.id == postId)
          post.copyWith(
            status: post.status == ConstructionPostStatus.open
                ? ConstructionPostStatus.quoted
                : post.status,
            quotes: [quote, ...post.quotes.where((q) => q.id != quote.id)],
            quotesCount: post.quotesCount + 1,
          )
        else
          post,
    ]);
    return quote;
  }

  Future<void> acceptQuote({
    required String postId,
    required String quoteId,
  }) async {
    final updatedPost = await ConstructionRepository.instance.acceptQuote(
      postId: postId,
      quoteId: quoteId,
    );
    final current = state.valueOrNull ?? const <ConstructionPostModel>[];
    state = AsyncData([
      for (final post in current)
        if (post.id == postId)
          updatedPost ??
              post.copyWith(
                status: ConstructionPostStatus.assigned,
                quotes: [
                  for (final q in post.quotes)
                    q.copyWith(
                      status: q.id == quoteId
                          ? QuoteStatus.accepted
                          : QuoteStatus.rejected,
                    ),
                ],
              )
        else
          post,
    ]);
  }
}

final constructionPostsProvider = AsyncNotifierProvider<
    ConstructionPostsNotifier, List<ConstructionPostModel>>(
  ConstructionPostsNotifier.new,
);

final constructionPostDetailProvider = FutureProvider.autoDispose
    .family<ConstructionPostModel, String>((ref, postId) {
  return ConstructionRepository.instance.fetchPostDetail(postId);
});

// ─── PROJECT TRACKER ───────────────────────────────────────────────────

class ProjectsNotifier extends AsyncNotifier<List<ProjectModel>> {
  @override
  Future<List<ProjectModel>> build() {
    return ConstructionRepository.instance.fetchProjects();
  }

  Future<void> refresh() async {
    state = const AsyncLoading<List<ProjectModel>>().copyWithPrevious(state);
    state = await AsyncValue.guard(build);
  }

  Future<ProjectModel> createProject({
    required String name,
    String description = '',
    String locality = '',
    required double lat,
    required double lng,
  }) async {
    var created = await ConstructionRepository.instance.createProject(
      name: name,
      description: description,
      locality: locality,
      lat: lat,
      lng: lng,
      milestones: kDefaultProjectMilestones,
    );

    // Guarantee the 5 seeded milestones appear immediately if backend omits
    // nested milestones in the create response.
    if (created.milestones.isEmpty) {
      created = created.copyWith(
        milestones: [
          for (var i = 0; i < kDefaultProjectMilestones.length; i++)
            ProjectMilestoneModel(
              id: 'seed_${created.id}_$i',
              projectId: created.id,
              title: kDefaultProjectMilestones[i],
              status: MilestoneStatus.pending,
              orderIndex: i,
            ),
        ],
      );
    }

    final current = state.valueOrNull ?? const <ProjectModel>[];
    state = AsyncData([created, ...current]);
    return created;
  }

  Future<void> updateProjectStatus({
    required String projectId,
    required ProjectStatus status,
  }) async {
    final updated = await ConstructionRepository.instance.updateProjectStatus(
      projectId: projectId,
      status: status,
    );
    final current = state.valueOrNull ?? const <ProjectModel>[];
    state = AsyncData([
      for (final p in current)
        if (p.id == projectId)
          p.copyWith(status: updated.status)
        else
          p,
    ]);
  }

  Future<void> updateMilestoneStatus({
    required String projectId,
    required String milestoneId,
    required MilestoneStatus status,
    String? notes,
  }) async {
    final current = state.valueOrNull ?? const <ProjectModel>[];
    // Optimistic update
    state = AsyncData([
      for (final p in current)
        if (p.id == projectId)
          p.copyWith(
            milestones: [
              for (final m in p.milestones)
                if (m.id == milestoneId)
                  m.copyWith(status: status, notes: notes ?? m.notes)
                else
                  m,
            ],
          )
        else
          p,
    ]);

    try {
      final updated = await ConstructionRepository.instance.updateMilestone(
        projectId: projectId,
        milestoneId: milestoneId,
        status: status,
        notes: notes,
        date: status == MilestoneStatus.completed ? DateTime.now() : null,
      );
      final latest = state.valueOrNull ?? current;
      state = AsyncData([
        for (final p in latest)
          if (p.id == projectId)
            p.copyWith(
              milestones: [
                for (final m in p.milestones)
                  if (m.id == milestoneId) updated else m,
              ],
            )
          else
            p,
      ]);
    } catch (_) {
      state = AsyncData(current);
      rethrow;
    }
  }

  Future<ProjectExpenseModel> addExpense({
    required String projectId,
    required String description,
    required double amount,
    required String category,
    DateTime? date,
  }) async {
    final expense = await ConstructionRepository.instance.addExpense(
      projectId: projectId,
      description: description,
      amount: amount,
      category: category,
      date: date,
    );
    final current = state.valueOrNull ?? const <ProjectModel>[];
    state = AsyncData([
      for (final p in current)
        if (p.id == projectId)
          p.copyWith(expenses: [expense, ...p.expenses])
        else
          p,
    ]);
    return expense;
  }

  Future<void> deleteExpense({
    required String projectId,
    required String expenseId,
  }) async {
    final current = state.valueOrNull ?? const <ProjectModel>[];
    state = AsyncData([
      for (final p in current)
        if (p.id == projectId)
          p.copyWith(
            expenses: p.expenses.where((e) => e.id != expenseId).toList(),
          )
        else
          p,
    ]);

    try {
      await ConstructionRepository.instance.deleteExpense(
        projectId: projectId,
        expenseId: expenseId,
      );
    } catch (_) {
      state = AsyncData(current);
      rethrow;
    }
  }
}

final projectsProvider =
    AsyncNotifierProvider<ProjectsNotifier, List<ProjectModel>>(
  ProjectsNotifier.new,
);

final myConstructionRequirementsProvider = FutureProvider.autoDispose<
    ({
      List<ConstructionPostModel> posted,
      List<ConstructionQuoteModel> submittedQuotes,
    })>((ref) {
  return ConstructionRepository.instance.fetchMyRequirements();
});
