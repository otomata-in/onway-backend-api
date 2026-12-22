import 'package:go_router/go_router.dart';
import 'package:sellox/core/router/route_paths.dart';
import 'package:sellox/features/explore/presentation/screens/explore_map_screen.dart';

export 'package:sellox/features/explore/application/discovery_filter_provider.dart';

/// Exported `go_router` routes for `features/explore/` (`P1-APP-08`).
///
/// Wired into `app_router.dart` by W5 `P1-APP-20`.
final List<GoRoute> exploreRoutes = <GoRoute>[
  GoRoute(
    path: RoutePaths.explore,
    name: 'explore',
    builder: (context, state) => const ExploreMapScreen(),
  ),
];
