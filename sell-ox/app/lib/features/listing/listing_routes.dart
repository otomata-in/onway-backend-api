import 'package:go_router/go_router.dart';
import 'package:sellox/core/router/route_paths.dart';
import 'package:sellox/features/listing/domain/listing_models.dart';
import 'package:sellox/features/listing/presentation/screens/listing_detail_screen.dart';
import 'package:sellox/features/listing/presentation/screens/listing_gallery_screen.dart';

/// Exported `go_router` routes for `features/listing/` (`P1-APP-12`).
///
/// Wired into `app_router.dart` by W5 `P1-APP-20`.
final List<GoRoute> listingRoutes = <GoRoute>[
  GoRoute(
    path: RoutePaths.listingDetailPattern,
    name: 'listingDetail',
    builder: (context, state) => ListingDetailScreen(
      listingId: state.pathParameters['id'] ?? '',
    ),
  ),
  GoRoute(
    path: RoutePaths.listingGalleryPattern,
    name: 'listingGallery',
    builder: (context, state) {
      final index = int.tryParse(state.uri.queryParameters['index'] ?? '0') ?? 0;
      final extra = state.extra;
      return ListingGalleryScreen(
        listingId: state.pathParameters['id'] ?? '',
        initialIndex: index,
        preloadedMedia: extra is List<ListingMediaItem> ? extra : null,
      );
    },
  ),
];
