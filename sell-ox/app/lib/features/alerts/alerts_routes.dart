import 'package:go_router/go_router.dart';
import 'package:sellox/core/router/route_paths.dart';
import 'package:sellox/features/alerts/presentation/screens/alerts_screen.dart';

/// Exported `go_router` routes for `features/alerts/` (`P1-APP-19`).
///
/// Wired into `app_router.dart` by W5 `P1-APP-20`.
final List<GoRoute> alertsRoutes = <GoRoute>[
  GoRoute(
    path: RoutePaths.meAlerts,
    name: 'meAlerts',
    builder: (context, state) => const AlertsScreen(),
  ),
];
