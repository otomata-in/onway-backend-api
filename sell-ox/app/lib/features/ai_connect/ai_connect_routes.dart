import 'package:go_router/go_router.dart';
import 'package:sellox/core/router/route_paths.dart';
import 'package:sellox/features/ai_connect/presentation/screens/connect_ai_screen.dart';

/// Exported `go_router` routes for `features/ai_connect/` (`P1-APP-05`).
///
/// Wired into `app_router.dart` by W5 `P1-APP-20`.
final List<GoRoute> aiConnectRoutes = <GoRoute>[
  GoRoute(
    path: RoutePaths.meAi,
    name: 'meAi',
    builder: (context, state) => const ConnectAiScreen(),
  ),
];
