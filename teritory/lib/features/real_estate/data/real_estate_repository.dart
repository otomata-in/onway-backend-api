import 'package:latlong2/latlong.dart';

import '../../../core/services/api_service.dart';
import '../../../core/services/teritory_repository.dart';
import 'real_estate_models.dart';

class RealEstateRepository {
  RealEstateRepository._();
  static final RealEstateRepository instance = RealEstateRepository._();

  final TeritoryApiService _api = TeritoryApiService.instance;

  List<PropertyListing> _parsePropertyList(dynamic res) {
    final dynamic rawList;
    if (res is List) {
      rawList = res;
    } else if (res is Map<String, dynamic>) {
      rawList = res['properties'] ??
          res['myProperties'] ??
          res['listings'] ??
          res['items'];
    } else {
      rawList = null;
    }
    if (rawList is! List) {
      throw ApiException('Unexpected response while loading properties');
    }
    return rawList
        .whereType<Map>()
        .map((e) => PropertyListing.fromJson(Map<String, dynamic>.from(e)))
        .toList();
  }

  /// Fetches nearby properties around ([lat], [lng]) within [radiusKm].
  Future<List<PropertyListing>> fetchNearbyProperties({
    required double lat,
    required double lng,
    double radiusKm = 15,
    PropertyTypeOption? type,
    double? minPrice,
    double? maxPrice,
    String? search,
  }) async {
    final res = await _api.get(
      '/properties/nearby',
      queryParams: {
        'lat': lat,
        'lng': lng,
        'radiusKm': radiusKm,
        if (type != null) 'type': type.apiValue,
        'minPrice': ?minPrice,
        'maxPrice': ?maxPrice,
        if (search != null && search.trim().isNotEmpty) 'q': search.trim(),
      },
    );
    return _parsePropertyList(res);
  }

  /// Fetches the general property feed with filter and sort parameters.
  Future<List<PropertyListing>> fetchProperties({
    PropertyTypeOption? type,
    PropertySortOption sort = PropertySortOption.newest,
    String? search,
    double? minPrice,
    double? maxPrice,
    double? lat,
    double? lng,
    int page = 1,
    int limit = 30,
  }) async {
    final res = await _api.get(
      '/properties',
      queryParams: {
        'sort': sort.apiValue,
        'page': page,
        'limit': limit,
        if (type != null) 'type': type.apiValue,
        if (search != null && search.trim().isNotEmpty) 'q': search.trim(),
        'minPrice': ?minPrice,
        'maxPrice': ?maxPrice,
        'lat': ?lat,
        'lng': ?lng,
      },
    );
    return _parsePropertyList(res);
  }

  Future<PropertyListing> fetchPropertyDetail(String propertyId) async {
    final res = await _api.get('/properties/$propertyId');
    if (res is! Map<String, dynamic>) {
      throw ApiException('Unexpected response while loading property detail');
    }
    return PropertyListing.fromJson(res);
  }

  Future<PropertyListing> createProperty({
    required PropertyTypeOption type,
    required String title,
    String description = '',
    required double price,
    required double area,
    String areaUnit = 'cents',
    String? facing,
    bool roadAccess = true,
    bool water = true,
    bool electricity = true,
    bool negotiable = true,
    required String locality,
    String district = '',
    required double lat,
    required double lng,
    List<LatLng> boundary = const [],
    List<String> photos = const [],
    String contactPreference = 'PHONE',
  }) async {
    final res = await _api.post(
      '/properties',
      body: {
        'type': type.apiValue,
        'title': title.trim(),
        'description': description.trim(),
        'price': price,
        'area': area,
        'areaUnit': areaUnit,
        if (facing != null && facing.trim().isNotEmpty) 'facing': facing.trim(),
        'roadAccess': roadAccess,
        'water': water,
        'electricity': electricity,
        'negotiable': negotiable,
        'locality': locality.trim(),
        'district': district.trim(),
        'lat': lat,
        'lng': lng,
        'boundary': boundary
            .map((pt) => {'lat': pt.latitude, 'lng': pt.longitude})
            .toList(),
        'photos': photos,
        'contactPreference': contactPreference,
      },
    );
    if (res is! Map<String, dynamic>) {
      throw ApiException('Unexpected response while creating property listing');
    }
    return PropertyListing.fromJson(res);
  }

  Future<PropertyListing> updateProperty(
    String propertyId, {
    String? title,
    String? description,
    double? price,
    double? area,
    String? areaUnit,
    String? status,
    bool? negotiable,
    String? facing,
    bool? roadAccess,
    bool? water,
    bool? electricity,
    String? locality,
    String? district,
  }) async {
    final res = await _api.patch(
      '/properties/$propertyId',
      body: {
        if (title != null) 'title': title.trim(),
        if (description != null) 'description': description.trim(),
        'price': ?price,
        'area': ?area,
        'areaUnit': ?areaUnit,
        'status': ?status,
        'negotiable': ?negotiable,
        'facing': ?facing,
        'roadAccess': ?roadAccess,
        'water': ?water,
        'electricity': ?electricity,
        if (locality != null) 'locality': locality.trim(),
        if (district != null) 'district': district.trim(),
      },
    );
    if (res is! Map<String, dynamic>) {
      throw ApiException('Unexpected response while updating property');
    }
    return PropertyListing.fromJson(res);
  }

  Future<void> deleteProperty(String propertyId) async {
    await _api.delete('/properties/$propertyId');
  }

  Future<bool> toggleSaveProperty(String propertyId) async {
    final res = await _api.post('/properties/$propertyId/save');
    if (res is Map<String, dynamic>) {
      final saved = res['isSaved'] ?? res['saved'];
      if (saved is bool) return saved;
    }
    throw ApiException('Unexpected response while saving property');
  }

  Future<PropertyInquiryModel> logInquiry(
    String propertyId, {
    required String type,
    String? message,
  }) async {
    final res = await _api.post(
      '/properties/$propertyId/inquiry',
      body: {
        'type': type.toUpperCase(),
        if (message != null && message.trim().isNotEmpty)
          'message': message.trim(),
      },
    );
    if (res is Map<String, dynamic>) {
      return PropertyInquiryModel.fromJson(res);
    }
    return PropertyInquiryModel(
      id: '',
      fromUserId: '',
      propertyId: propertyId,
      type: type.toUpperCase(),
      message: message,
      createdAt: DateTime.now(),
    );
  }

  Future<List<PropertyListing>> fetchMyProperties() async {
    final res = await _api.get('/properties/my');
    return _parsePropertyList(res);
  }

  Future<List<PropertyListing>> fetchSavedProperties() async {
    final res = await _api.get('/properties/saved');
    return _parsePropertyList(res);
  }

  Future<List<PropertyInquiryModel>> fetchInquiries() async {
    final res = await _api.get('/properties/inquiries');
    final dynamic rawList;
    if (res is List) {
      rawList = res;
    } else if (res is Map<String, dynamic>) {
      rawList = res['inquiries'] ?? res['items'];
    } else {
      rawList = null;
    }
    if (rawList is! List) {
      throw ApiException('Unexpected response while loading inquiries');
    }
    return rawList
        .whereType<Map>()
        .map(
          (e) => PropertyInquiryModel.fromJson(Map<String, dynamic>.from(e)),
        )
        .toList();
  }

  Future<MarketStatsSnapshot> fetchMarketStats({
    double? lat,
    double? lng,
    String? district,
  }) async {
    final res = await _api.get(
      '/properties/stats',
      queryParams: {
        'lat': ?lat,
        'lng': ?lng,
        if (district != null && district.trim().isNotEmpty)
          'district': district.trim(),
      },
    );
    if (res is! Map<String, dynamic>) {
      throw ApiException('Unexpected response while loading market stats');
    }
    return MarketStatsSnapshot.fromJson(res);
  }

  Future<List<RealEstateAgentModel>> fetchAgents({
    String? locality,
    bool verifiedOnly = false,
  }) async {
    final res = await _api.get(
      '/properties/agents',
      queryParams: {
        if (locality != null && locality.trim().isNotEmpty)
          'locality': locality.trim(),
        if (verifiedOnly) 'verified': 'true',
      },
    );
    final dynamic rawList;
    if (res is List) {
      rawList = res;
    } else if (res is Map<String, dynamic>) {
      rawList = res['agents'] ?? res['items'];
    } else {
      rawList = null;
    }
    if (rawList is! List) {
      throw ApiException('Unexpected response while loading agents');
    }
    return rawList
        .whereType<Map>()
        .map(
          (e) => RealEstateAgentModel.fromJson(Map<String, dynamic>.from(e)),
        )
        .toList();
  }

  Future<RealEstateAgentModel?> fetchMyAgentProfile() async {
    try {
      final res = await _api.get('/properties/agents/me');
      if (res == null) return null;
      if (res is! Map<String, dynamic>) {
        throw ApiException(
          'Unexpected response while loading your agent profile',
        );
      }
      return RealEstateAgentModel.fromJson(res);
    } on ApiException catch (e) {
      if (e.statusCode == 404) return null;
      rethrow;
    }
  }

  Future<RealEstateAgentModel> registerAgent({
    String? licenseNo,
    required String agency,
    required String locality,
    String bio = '',
  }) async {
    final res = await _api.post(
      '/properties/agents/register',
      body: {
        if (licenseNo != null && licenseNo.trim().isNotEmpty)
          'licenseNo': licenseNo.trim(),
        'agency': agency.trim(),
        'locality': locality.trim(),
        'bio': bio.trim(),
      },
    );
    if (res is! Map<String, dynamic>) {
      throw ApiException('Unexpected response while registering agent profile');
    }
    return RealEstateAgentModel.fromJson(res);
  }

  /// Uploads a property photo via the shared `/v1/upload` multipart endpoint.
  Future<String> uploadPhoto(String filePath) {
    return TeritoryRepository.instance.uploadImage(filePath);
  }
}
