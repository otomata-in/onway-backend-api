import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:latlong2/latlong.dart';
import '../../../core/providers/location_provider.dart';
import '../../../core/services/location_service.dart';
import '../data/jobs_models.dart';
import '../data/jobs_repository.dart';

// ─── Filter Notifiers ────────────────────────────────────────────────────

class NullableTradeNotifier extends Notifier<KeralaTrade?> {
  @override
  KeralaTrade? build() => null;

  void setTrade(KeralaTrade? trade) => state = trade;
}

class BoolFlagNotifier extends Notifier<bool> {
  BoolFlagNotifier(this._initial);
  final bool _initial;

  @override
  bool build() => _initial;

  void toggle() => state = !state;
  void setValue(bool value) => state = value;
}

class SearchTextNotifier extends Notifier<String> {
  @override
  String build() => '';

  void setQuery(String value) => state = value;
  void clear() => state = '';
}

class WorkerSortNotifier extends Notifier<WorkerSort> {
  @override
  WorkerSort build() => WorkerSort.nearest;

  void setSort(WorkerSort sort) => state = sort;
}

final laborMapTradeProvider =
    NotifierProvider<NullableTradeNotifier, KeralaTrade?>(
  NullableTradeNotifier.new,
);

final laborMapAvailableOnlyProvider = NotifierProvider<BoolFlagNotifier, bool>(
  () => BoolFlagNotifier(false),
);

final laborMapSearchProvider = NotifierProvider<SearchTextNotifier, String>(
  SearchTextNotifier.new,
);

final directoryTradeProvider =
    NotifierProvider<NullableTradeNotifier, KeralaTrade?>(
  NullableTradeNotifier.new,
);

final directorySortProvider = NotifierProvider<WorkerSortNotifier, WorkerSort>(
  WorkerSortNotifier.new,
);

final directorySearchProvider = NotifierProvider<SearchTextNotifier, String>(
  SearchTextNotifier.new,
);

final jobsBoardTradeProvider =
    NotifierProvider<NullableTradeNotifier, KeralaTrade?>(
  NullableTradeNotifier.new,
);

final jobsBoardSearchProvider = NotifierProvider<SearchTextNotifier, String>(
  SearchTextNotifier.new,
);

// ─── My Worker Profile ───────────────────────────────────────────────────

class MyWorkerProfileNotifier extends AsyncNotifier<WorkerProfileModel?> {
  @override
  Future<WorkerProfileModel?> build() {
    return JobsRepository.instance.fetchMyWorkerProfile();
  }

  Future<void> refresh() async {
    state = const AsyncLoading();
    state = await AsyncValue.guard(
      () => JobsRepository.instance.fetchMyWorkerProfile(),
    );
  }

  Future<WorkerProfileModel> registerOrUpdate({
    required KeralaTrade trade,
    required double dailyRate,
    required double lat,
    required double lng,
    int experience = 1,
    double serviceRadiusKm = 15,
    bool isAvailable = true,
    String bio = '',
    String locality = '',
  }) async {
    final saved = await JobsRepository.instance.registerWorker(
      trade: trade,
      dailyRate: dailyRate,
      lat: lat,
      lng: lng,
      experience: experience,
      serviceRadiusKm: serviceRadiusKm,
      isAvailable: isAvailable,
      bio: bio,
      locality: locality,
    );
    state = AsyncData(saved);
    ref.invalidate(mapWorkersProvider);
    ref.invalidate(directoryWorkersProvider);
    ref.invalidate(myJobsProvider);
    return saved;
  }

  Future<void> toggleAvailability(bool isAvailable) async {
    final previous = state.valueOrNull;
    final updated = await JobsRepository.instance.updateMyWorkerProfile(
      isAvailable: isAvailable,
    );
    state = AsyncData(updated);
    if (previous != null) {
      ref.invalidate(mapWorkersProvider);
      ref.invalidate(directoryWorkersProvider);
      ref.invalidate(myJobsProvider);
    }
  }
}

final myWorkerProfileProvider =
    AsyncNotifierProvider<MyWorkerProfileNotifier, WorkerProfileModel?>(
  MyWorkerProfileNotifier.new,
);

// ─── Nearby Workers (Labor Map) ──────────────────────────────────────────

LatLng _watchMapCenter(Ref ref) {
  return ref.watch(
        mapLocationProvider.select((loc) => loc.valueOrNull?.coordinates),
      ) ??
      MapLocation.fallback.coordinates;
}

class MapWorkersNotifier extends AsyncNotifier<List<WorkerProfileModel>> {
  @override
  Future<List<WorkerProfileModel>> build() {
    final center = _watchMapCenter(ref);
    final trade = ref.watch(laborMapTradeProvider);
    final availableOnly = ref.watch(laborMapAvailableOnlyProvider);
    final search = ref.watch(laborMapSearchProvider);

    return JobsRepository.instance.fetchNearbyWorkers(
      lat: center.latitude,
      lng: center.longitude,
      radiusKm: 35,
      trade: trade,
      availableOnly: availableOnly,
      search: search,
      sort: WorkerSort.nearest,
    );
  }

  Future<void> refresh() async {
    ref.invalidateSelf();
    await future;
  }
}

final mapWorkersProvider =
    AsyncNotifierProvider<MapWorkersNotifier, List<WorkerProfileModel>>(
  MapWorkersNotifier.new,
);

// ─── Workers Directory ───────────────────────────────────────────────────

class DirectoryWorkersNotifier extends AsyncNotifier<List<WorkerProfileModel>> {
  @override
  Future<List<WorkerProfileModel>> build() {
    final center = _watchMapCenter(ref);
    final trade = ref.watch(directoryTradeProvider);
    final sort = ref.watch(directorySortProvider);
    final search = ref.watch(directorySearchProvider);

    return JobsRepository.instance.fetchNearbyWorkers(
      lat: center.latitude,
      lng: center.longitude,
      radiusKm: 50,
      trade: trade,
      search: search,
      sort: sort,
    );
  }

  Future<void> refresh() async {
    ref.invalidateSelf();
    await future;
  }
}

final directoryWorkersProvider =
    AsyncNotifierProvider<DirectoryWorkersNotifier, List<WorkerProfileModel>>(
  DirectoryWorkersNotifier.new,
);

// ─── Nearby Job Posts (Jobs Board) ───────────────────────────────────────

class NearbyJobsNotifier extends AsyncNotifier<List<JobPostModel>> {
  @override
  Future<List<JobPostModel>> build() {
    final center = _watchMapCenter(ref);
    final trade = ref.watch(jobsBoardTradeProvider);
    final search = ref.watch(jobsBoardSearchProvider);

    return JobsRepository.instance.fetchNearbyJobs(
      lat: center.latitude,
      lng: center.longitude,
      radiusKm: 35,
      trade: trade,
      search: search,
    );
  }

  Future<void> refresh() async {
    ref.invalidateSelf();
    await future;
  }

  Future<JobPostModel> createJob({
    required KeralaTrade trade,
    String title = '',
    required String description,
    String locality = '',
    required double lat,
    required double lng,
    double? budget,
    BudgetType budgetType = BudgetType.daily,
    required DateTime neededDate,
    List<String> photos = const [],
  }) async {
    final created = await JobsRepository.instance.createJob(
      trade: trade,
      title: title,
      description: description,
      locality: locality,
      lat: lat,
      lng: lng,
      budget: budget,
      budgetType: budgetType,
      neededDate: neededDate,
      photos: photos,
    );
    ref.invalidateSelf();
    ref.invalidate(myJobsProvider);
    return created;
  }

  Future<JobApplicationModel> applyToJob(
    String jobId, {
    String message = '',
  }) async {
    final app = await JobsRepository.instance.applyToJob(
      jobId,
      message: message,
    );
    ref.invalidateSelf();
    ref.invalidate(myJobsProvider);
    ref.invalidate(jobDetailProvider(jobId));
    return app;
  }
}

final nearbyJobsProvider =
    AsyncNotifierProvider<NearbyJobsNotifier, List<JobPostModel>>(
  NearbyJobsNotifier.new,
);

// ─── My Jobs & Bookings ──────────────────────────────────────────────────

class MyJobsNotifier extends AsyncNotifier<MyJobsSnapshot> {
  @override
  Future<MyJobsSnapshot> build() {
    return JobsRepository.instance.fetchMyJobs();
  }

  Future<void> refresh() async {
    state = await AsyncValue.guard(() => JobsRepository.instance.fetchMyJobs());
  }

  Future<JobPostModel> assignWorker(String jobId, String workerId) async {
    final updated = await JobsRepository.instance.assignWorker(jobId, workerId);
    ref.invalidate(nearbyJobsProvider);
    ref.invalidate(jobDetailProvider(jobId));
    await refresh();
    return updated;
  }

  Future<JobPostModel> completeJob(String jobId) async {
    final updated = await JobsRepository.instance.completeJob(jobId);
    ref.invalidate(nearbyJobsProvider);
    ref.invalidate(jobDetailProvider(jobId));
    ref.invalidate(myWorkerProfileProvider);
    ref.invalidate(mapWorkersProvider);
    ref.invalidate(directoryWorkersProvider);
    await refresh();
    return updated;
  }

  Future<JobReviewModel> submitReview(
    String jobId, {
    required int rating,
    String comment = '',
  }) async {
    final review = await JobsRepository.instance.submitReview(
      jobId,
      rating: rating,
      comment: comment,
    );
    ref.invalidate(jobDetailProvider(jobId));
    ref.invalidate(mapWorkersProvider);
    ref.invalidate(directoryWorkersProvider);
    await refresh();
    return review;
  }
}

final myJobsProvider = AsyncNotifierProvider<MyJobsNotifier, MyJobsSnapshot>(
  MyJobsNotifier.new,
);

// ─── Detail Providers ────────────────────────────────────────────────────

final workerDetailProvider =
    FutureProvider.autoDispose.family<WorkerProfileModel, String>(
  (ref, workerId) => JobsRepository.instance.fetchWorkerById(workerId),
);

final jobDetailProvider =
    FutureProvider.autoDispose.family<JobPostModel, String>(
  (ref, jobId) => JobsRepository.instance.fetchJobById(jobId),
);
