import 'package:go_router/go_router.dart';
import 'package:sellox/core/router/route_paths.dart';
import 'package:sellox/features/compare/presentation/screens/compare_screen.dart';

/// Exported `go_router` routes for `features/compare/` (`P1-APP-11`).
///
/// Wired into `app_router.dart` by W5 `P1-APP-20`.
final List<GoRoute> compareRoutes = <GoRoute>[
  GoRoute(
    path: RoutePaths.compare,
    name: 'compare',
    builder: (context, state) => CompareScreen(
      idsQueryParam: state.uri.queryParameters['ids'],
    ),
  ),
];
