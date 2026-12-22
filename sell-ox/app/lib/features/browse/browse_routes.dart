import 'package:go_router/go_router.dart';
import 'package:sellox/core/router/route_paths.dart';
import 'package:sellox/features/browse/presentation/screens/browse_feed_screen.dart';

/// Exported `go_router` routes for `features/browse/` (`P1-APP-09`).
///
/// Wired into `app_router.dart` by W5 `P1-APP-20`.
final List<GoRoute> browseRoutes = <GoRoute>[
  GoRoute(
    path: RoutePaths.browse,
    name: 'browse',
    builder: (context, state) => const BrowseFeedScreen(),
  ),
];
