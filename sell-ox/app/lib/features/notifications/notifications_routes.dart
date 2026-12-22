import 'package:go_router/go_router.dart';
import 'package:sellox/core/router/route_paths.dart';
import 'package:sellox/features/notifications/presentation/screens/notifications_screen.dart';

/// Exported `go_router` routes for `features/notifications/` (`P1-APP-14`).
///
/// Wired into `app_router.dart` by W5 `P1-APP-20`.
final List<GoRoute> notificationRoutes = <GoRoute>[
  GoRoute(
    path: RoutePaths.notifications,
    name: 'notifications',
    builder: (context, state) => const NotificationsScreen(),
  ),
];
