import 'package:go_router/go_router.dart';
import 'package:sellox/core/router/route_paths.dart';
import 'package:sellox/features/search/presentation/screens/search_screen.dart';

/// Exported `go_router` routes for `features/search/` (`P1-APP-10`).
///
/// Wired into `app_router.dart` by W5 `P1-APP-20`.
final List<GoRoute> searchRoutes = <GoRoute>[
  GoRoute(
    path: RoutePaths.search,
    name: 'search',
    builder: (context, state) => const SearchScreen(),
  ),
];
