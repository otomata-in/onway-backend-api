import 'package:go_router/go_router.dart';
import 'package:sellox/core/router/route_paths.dart';
import 'package:sellox/features/saved/presentation/screens/saved_items_screen.dart';

/// Exported `go_router` routes for `features/saved/` (`P1-APP-18`).
///
/// Wired into `app_router.dart` by W5 `P1-APP-20`.
final List<GoRoute> savedRoutes = <GoRoute>[
  GoRoute(
    path: RoutePaths.meSaved,
    name: 'meSaved',
    builder: (context, state) => const SavedItemsScreen(),
  ),
];
