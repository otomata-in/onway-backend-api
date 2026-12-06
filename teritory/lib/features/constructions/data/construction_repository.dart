import '../../../core/services/api_service.dart';
import '../../../core/services/teritory_repository.dart';
import 'construction_models.dart';

/// Repository for Constructions Mode (`/v1/construction/*`).
///
/// Note: [TeritoryApiService] prefixes `AppConfig.baseUrl` (which ends in `/v1`),
/// so endpoint paths here start at `/construction/...`.
class ConstructionRepository {
  ConstructionRepository._();
  static final ConstructionRepository instance = ConstructionRepository._();

  final TeritoryApiService _api = TeritoryApiService.instance;

  List<Map<String, dynamic>> _extractList(dynamic res, {String? fallbackKey}) {
    if (res is List) {
      return res.whereType<Map<String, dynamic>>().toList();
    }
    if (res is Map<String, dynamic>) {
      final candidate = res[fallbackKey ?? 'items'] ??
          res['items'] ??
          res['data'] ??
          res['results'];
      if (candidate is List) {
        return candidate.whereType<Map<String, dynamic>>().toList();
      }
    }
    return const [];
  }

  Map<String, dynamic> _extractMap(dynamic res, {String? nestedKey}) {
    if (res is Map<String, dynamic>) {
      if (nestedKey != null && res[nestedKey] is Map<String, dynamic>) {
        return res[nestedKey] as Map<String, dynamic>;
      }
      return res;
    }
    throw ApiException('Unexpected response format from construction API');
  }

  // ─── PHOTO UPLOAD ────────────────────────────────────────────────────

  Future<String> uploadSitePhoto(String filePath) {
    return TeritoryRepository.instance.uploadImage(filePath);
  }

  // ─── PROVIDERS / CONTRACTORS ─────────────────────────────────────────

  Future<List<ConstructionProviderModel>> fetchProviders({
    double? lat,
    double? lng,
    double radiusKm = 50,
    ConstructionCategory? category,
    String? sort,
    String? query,
  }) async {
    final params = <String, dynamic>{
      'lat': ?lat,
      'lng': ?lng,
      if (lat != null && lng != null) 'radiusKm': radiusKm,
      if (category != null) 'type': category.apiValue,
      if (sort != null && sort.isNotEmpty) 'sort': sort,
      if (query != null && query.trim().isNotEmpty) 'q': query.trim(),
    };

    final res = await _api.get('/construction/providers', queryParams: params);
    return _extractList(res, fallbackKey: 'providers')
        .map(ConstructionProviderModel.fromJson)
        .toList();
  }

  Future<ConstructionProviderModel> fetchProviderDetail(String providerId) async {
    final res = await _api.get('/construction/providers/$providerId');
    return ConstructionProviderModel.fromJson(
      _extractMap(res, nestedKey: 'provider'),
    );
  }

  Future<ConstructionProviderModel?> fetchMyProviderProfile() async {
    try {
      final res = await _api.get('/construction/providers/me');
      if (res == null) return null;
      final map = _extractMap(res, nestedKey: 'provider');
      if (map['id'] == null) return null;
      return ConstructionProviderModel.fromJson(map);
    } on ApiException catch (e) {
      if (e.statusCode == 404) return null;
      rethrow;
    }
  }

  Future<ConstructionProviderModel> registerProvider({
    required String companyName,
    required ConstructionCategory type,
    List<String> services = const [],
    String description = '',
    String locality = '',
    required double lat,
    required double lng,
    List<String> gallery = const [],
  }) async {
    final res = await _api.post(
      '/construction/providers',
      body: {
        'companyName': companyName,
        'type': type.apiValue,
        'services': services,
        'description': description,
        'locality': locality,
        'lat': lat,
        'lng': lng,
        'gallery': gallery,
      },
    );
    return ConstructionProviderModel.fromJson(
      _extractMap(res, nestedKey: 'provider'),
    );
  }

  // ─── EQUIPMENT HIRE ──────────────────────────────────────────────────

  Future<List<EquipmentListingModel>> fetchEquipment({
    double? lat,
    double? lng,
    String? category,
    String? query,
  }) async {
    final params = <String, dynamic>{
      'lat': ?lat,
      'lng': ?lng,
      if (category != null && category.isNotEmpty) 'category': category,
      if (query != null && query.trim().isNotEmpty) 'q': query.trim(),
    };
    final res = await _api.get('/construction/equipment', queryParams: params);
    return _extractList(res, fallbackKey: 'equipment')
        .map(EquipmentListingModel.fromJson)
        .toList();
  }

  Future<EquipmentListingModel> addEquipment({
    required String name,
    required String category,
    required String rateType,
    required double rate,
    String description = '',
    bool isAvailable = true,
  }) async {
    final res = await _api.post(
      '/construction/equipment',
      body: {
        'name': name,
        'category': category,
        'rateType': rateType,
        'rate': rate,
        'description': description,
        'isAvailable': isAvailable,
      },
    );
    return EquipmentListingModel.fromJson(
      _extractMap(res, nestedKey: 'equipment'),
    );
  }

  Future<void> deleteEquipment(String equipmentId) {
    return _api.delete('/construction/equipment/$equipmentId');
  }

  // ─── MATERIALS SUPPLY ────────────────────────────────────────────────

  Future<List<MaterialListingModel>> fetchMaterials({
    double? lat,
    double? lng,
    String? category,
    String? query,
  }) async {
    final params = <String, dynamic>{
      'lat': ?lat,
      'lng': ?lng,
      if (category != null && category.isNotEmpty) 'category': category,
      if (query != null && query.trim().isNotEmpty) 'q': query.trim(),
    };
    final res = await _api.get('/construction/materials', queryParams: params);
    return _extractList(res, fallbackKey: 'materials')
        .map(MaterialListingModel.fromJson)
        .toList();
  }

  Future<MaterialListingModel> addMaterial({
    required String name,
    required String category,
    required double unitPrice,
    required String unit,
    String minOrder = '1 load',
    bool deliveryAvailable = true,
  }) async {
    final res = await _api.post(
      '/construction/materials',
      body: {
        'name': name,
        'category': category,
        'unitPrice': unitPrice,
        'unit': unit,
        'minOrder': minOrder,
        'deliveryAvailable': deliveryAvailable,
      },
    );
    return MaterialListingModel.fromJson(
      _extractMap(res, nestedKey: 'material'),
    );
  }

  Future<void> deleteMaterial(String materialId) {
    return _api.delete('/construction/materials/$materialId');
  }

  // ─── REQUIREMENTS & QUOTES ───────────────────────────────────────────

  Future<List<ConstructionPostModel>> fetchPosts({
    double? lat,
    double? lng,
    ConstructionCategory? category,
    ConstructionPostStatus? status,
  }) async {
    final params = <String, dynamic>{
      'lat': ?lat,
      'lng': ?lng,
      if (category != null) 'category': category.apiValue,
      if (status != null) 'status': status.apiValue,
    };
    final res = await _api.get('/construction/posts', queryParams: params);
    return _extractList(res, fallbackKey: 'posts')
        .map(ConstructionPostModel.fromJson)
        .toList();
  }

  Future<({List<ConstructionPostModel> posted, List<ConstructionQuoteModel> submittedQuotes})>
      fetchMyRequirements() async {
    final res = await _api.get('/construction/requirements/my');
    if (res is! Map<String, dynamic>) {
      return (
        posted: const <ConstructionPostModel>[],
        submittedQuotes: const <ConstructionQuoteModel>[],
      );
    }
    final postedRaw = _extractList(res, fallbackKey: 'posted');
    final quotesRaw = _extractList(res, fallbackKey: 'submittedQuotes');
    return (
      posted: postedRaw.map(ConstructionPostModel.fromJson).toList(),
      submittedQuotes: quotesRaw.map(ConstructionQuoteModel.fromJson).toList(),
    );
  }

  Future<ConstructionPostModel> fetchPostDetail(String postId) async {
    final res = await _api.get('/construction/posts/$postId');
    return ConstructionPostModel.fromJson(
      _extractMap(res, nestedKey: 'post'),
    );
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
    final res = await _api.post(
      '/construction/posts',
      body: {
        'category': category.apiValue,
        'subType': subType,
        'description': description,
        'locality': locality,
        'lat': lat,
        'lng': lng,
        'budgetMin': ?budgetMin,
        'budgetMax': ?budgetMax,
        'timeline': timeline,
        'photos': photos,
      },
    );
    return ConstructionPostModel.fromJson(
      _extractMap(res, nestedKey: 'post'),
    );
  }

  Future<ConstructionQuoteModel> submitQuote({
    required String postId,
    required double amount,
    String notes = '',
  }) async {
    final res = await _api.post(
      '/construction/posts/$postId/quotes',
      body: {
        'amount': amount,
        'notes': notes,
      },
    );
    return ConstructionQuoteModel.fromJson(
      _extractMap(res, nestedKey: 'quote'),
    );
  }

  Future<ConstructionPostModel?> acceptQuote({
    required String postId,
    required String quoteId,
  }) async {
    final res = await _api.post(
      '/construction/posts/$postId/quotes/$quoteId/accept',
    );
    if (res is Map<String, dynamic>) {
      if (res['post'] is Map<String, dynamic>) {
        return ConstructionPostModel.fromJson(
          res['post'] as Map<String, dynamic>,
        );
      }
      if (res['id'] != null && res['category'] != null) {
        return ConstructionPostModel.fromJson(res);
      }
    }
    return null;
  }

  // ─── PROJECT TRACKER ─────────────────────────────────────────────────

  Future<List<ProjectModel>> fetchProjects() async {
    final res = await _api.get('/construction/projects');
    return _extractList(res, fallbackKey: 'projects')
        .map(ProjectModel.fromJson)
        .toList();
  }

  Future<ProjectModel> fetchProjectDetail(String projectId) async {
    final res = await _api.get('/construction/projects/$projectId');
    return ProjectModel.fromJson(
      _extractMap(res, nestedKey: 'project'),
    );
  }

  Future<ProjectModel> createProject({
    required String name,
    String description = '',
    String locality = '',
    required double lat,
    required double lng,
    List<String> milestones = kDefaultProjectMilestones,
  }) async {
    final res = await _api.post(
      '/construction/projects',
      body: {
        'name': name,
        'description': description,
        'locality': locality,
        'lat': lat,
        'lng': lng,
        'milestones': milestones,
      },
    );
    return ProjectModel.fromJson(
      _extractMap(res, nestedKey: 'project'),
    );
  }

  Future<ProjectModel> updateProjectStatus({
    required String projectId,
    required ProjectStatus status,
  }) async {
    final res = await _api.patch(
      '/construction/projects/$projectId',
      body: {'status': status.apiValue},
    );
    return ProjectModel.fromJson(
      _extractMap(res, nestedKey: 'project'),
    );
  }

  Future<ProjectMilestoneModel> updateMilestone({
    required String projectId,
    required String milestoneId,
    required MilestoneStatus status,
    String? notes,
    DateTime? date,
  }) async {
    final res = await _api.patch(
      '/construction/projects/$projectId/milestones/$milestoneId',
      body: {
        'status': status.apiValue,
        'notes': ?notes,
        if (date != null) 'date': date.toIso8601String(),
      },
    );
    return ProjectMilestoneModel.fromJson(
      _extractMap(res, nestedKey: 'milestone'),
    );
  }

  Future<ProjectExpenseModel> addExpense({
    required String projectId,
    required String description,
    required double amount,
    required String category,
    DateTime? date,
  }) async {
    final res = await _api.post(
      '/construction/projects/$projectId/expenses',
      body: {
        'description': description,
        'amount': amount,
        'category': category,
        if (date != null) 'date': date.toIso8601String(),
      },
    );
    return ProjectExpenseModel.fromJson(
      _extractMap(res, nestedKey: 'expense'),
    );
  }

  Future<void> deleteExpense({
    required String projectId,
    required String expenseId,
  }) {
    return _api.delete('/construction/projects/$projectId/expenses/$expenseId');
  }
}
