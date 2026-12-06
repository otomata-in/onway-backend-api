import '../../../core/services/api_service.dart';
import '../../../core/services/teritory_repository.dart';
import 'jobs_models.dart';

/// Repository for Jobs & Labors Connect endpoints under `/v1/workers` and `/v1/jobs`.
class JobsRepository {
  JobsRepository._();
  static final JobsRepository instance = JobsRepository._();

  final TeritoryApiService _api = TeritoryApiService.instance;

  // ─── WORKERS ──────────────────────────────────────────────────────────

  Future<List<WorkerProfileModel>> fetchNearbyWorkers({
    double? lat,
    double? lng,
    double radiusKm = 25,
    KeralaTrade? trade,
    bool availableOnly = false,
    String? search,
    WorkerSort sort = WorkerSort.nearest,
  }) async {
    final res = await _api.get(
      '/workers/nearby',
      queryParams: {
        'lat': ?lat,
        'lng': ?lng,
        'radiusKm': radiusKm,
        if (trade != null) 'trade': trade.apiValue,
        if (availableOnly) 'availableOnly': 'true',
        if (search != null && search.trim().isNotEmpty) 'search': search.trim(),
        'sort': sort.apiQuery,
      },
    );
    if (res is! List) {
      throw ApiException('Unexpected response while loading nearby workers');
    }
    return res
        .whereType<Map<String, dynamic>>()
        .map(WorkerProfileModel.fromJson)
        .toList();
  }

  Future<WorkerProfileModel?> fetchMyWorkerProfile() async {
    final res = await _api.get('/workers/me');
    if (res == null) return null;
    if (res is! Map<String, dynamic>) {
      throw ApiException('Unexpected response while loading worker profile');
    }
    return WorkerProfileModel.fromJson(res);
  }

  Future<WorkerProfileModel> registerWorker({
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
    final res = await _api.post(
      '/workers/register',
      body: {
        'trade': trade.apiValue,
        'dailyRate': dailyRate,
        'lat': lat,
        'lng': lng,
        'experience': experience,
        'serviceRadiusKm': serviceRadiusKm,
        'isAvailable': isAvailable,
        'bio': bio.trim(),
        'locality': locality.trim(),
      },
    );
    if (res is! Map<String, dynamic>) {
      throw ApiException('Unexpected response while saving worker profile');
    }
    return WorkerProfileModel.fromJson(res);
  }

  Future<WorkerProfileModel> updateMyWorkerProfile({
    KeralaTrade? trade,
    double? dailyRate,
    int? experience,
    double? serviceRadiusKm,
    bool? isAvailable,
    String? bio,
    String? locality,
    double? lat,
    double? lng,
  }) async {
    final res = await _api.patch(
      '/workers/me',
      body: {
        if (trade != null) 'trade': trade.apiValue,
        'dailyRate': ?dailyRate,
        'experience': ?experience,
        'serviceRadiusKm': ?serviceRadiusKm,
        'isAvailable': ?isAvailable,
        if (bio != null) 'bio': bio.trim(),
        if (locality != null) 'locality': locality.trim(),
        'lat': ?lat,
        'lng': ?lng,
      },
    );
    if (res is! Map<String, dynamic>) {
      throw ApiException('Unexpected response while updating worker profile');
    }
    return WorkerProfileModel.fromJson(res);
  }

  Future<WorkerProfileModel> fetchWorkerById(String id) async {
    final res = await _api.get('/workers/$id');
    if (res is! Map<String, dynamic>) {
      throw ApiException('Unexpected response while loading worker details');
    }
    return WorkerProfileModel.fromJson(res);
  }

  // ─── JOBS ─────────────────────────────────────────────────────────────

  Future<List<JobPostModel>> fetchNearbyJobs({
    double? lat,
    double? lng,
    double radiusKm = 25,
    KeralaTrade? trade,
    String? search,
  }) async {
    final res = await _api.get(
      '/jobs/nearby',
      queryParams: {
        'lat': ?lat,
        'lng': ?lng,
        'radiusKm': radiusKm,
        if (trade != null) 'trade': trade.apiValue,
        if (search != null && search.trim().isNotEmpty) 'search': search.trim(),
      },
    );
    if (res is! List) {
      throw ApiException('Unexpected response while loading nearby jobs');
    }
    return res
        .whereType<Map<String, dynamic>>()
        .map(JobPostModel.fromJson)
        .toList();
  }

  Future<MyJobsSnapshot> fetchMyJobs() async {
    final res = await _api.get('/jobs/my');
    if (res is! Map<String, dynamic>) {
      throw ApiException('Unexpected response while loading your jobs');
    }
    return MyJobsSnapshot.fromJson(res);
  }

  Future<JobPostModel> fetchJobById(String id) async {
    final res = await _api.get('/jobs/$id');
    if (res is! Map<String, dynamic>) {
      throw ApiException('Unexpected response while loading job details');
    }
    return JobPostModel.fromJson(res);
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
    final res = await _api.post(
      '/jobs',
      body: {
        'trade': trade.apiValue,
        'title': title.trim(),
        'description': description.trim(),
        'locality': locality.trim(),
        'lat': lat,
        'lng': lng,
        if (budgetType != BudgetType.discuss && budget != null) 'budget': budget,
        'budgetType': budgetType.apiValue,
        'neededDate': neededDate.toUtc().toIso8601String(),
        'photos': photos,
      },
    );
    if (res is! Map<String, dynamic>) {
      throw ApiException('Unexpected response while posting this job');
    }
    return JobPostModel.fromJson(res);
  }

  Future<JobApplicationModel> applyToJob(
    String jobId, {
    String message = '',
  }) async {
    final res = await _api.post(
      '/jobs/$jobId/apply',
      body: {'message': message.trim()},
    );
    if (res is! Map<String, dynamic>) {
      throw ApiException('Unexpected response while submitting application');
    }
    return JobApplicationModel.fromJson(res);
  }

  Future<JobPostModel> assignWorker(String jobId, String workerId) async {
    final res = await _api.patch(
      '/jobs/$jobId/assign',
      body: {'workerId': workerId},
    );
    if (res is! Map<String, dynamic>) {
      throw ApiException('Unexpected response while assigning worker');
    }
    return JobPostModel.fromJson(res);
  }

  Future<JobPostModel> completeJob(String jobId) async {
    final res = await _api.patch('/jobs/$jobId/complete');
    if (res is! Map<String, dynamic>) {
      throw ApiException('Unexpected response while completing job');
    }
    return JobPostModel.fromJson(res);
  }

  Future<JobReviewModel> submitReview(
    String jobId, {
    required int rating,
    String comment = '',
  }) async {
    final res = await _api.post(
      '/jobs/$jobId/review',
      body: {
        'rating': rating,
        'comment': comment.trim(),
      },
    );
    if (res is! Map<String, dynamic>) {
      throw ApiException('Unexpected response while submitting review');
    }
    return JobReviewModel.fromJson(res);
  }

  Future<String> uploadJobPhoto(String filePath) {
    return TeritoryRepository.instance.uploadImage(filePath);
  }
}
