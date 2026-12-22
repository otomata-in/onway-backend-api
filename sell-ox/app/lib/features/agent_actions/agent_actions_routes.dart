import 'package:go_router/go_router.dart';
import 'package:sellox/core/router/route_paths.dart';
import 'package:sellox/features/agent_actions/presentation/screens/agent_actions_inbox_screen.dart';

/// Exported `go_router` routes for `features/agent_actions/` (`P2-APP-07`).
///
/// Composed into `app_router.dart` in `W8a`.
final List<RouteBase> agentActionsRoutes = <RouteBase>[
  GoRoute(
    path: RoutePaths.agentActionsInbox,
    name: 'agentActionsInbox',
    builder: (context, state) => const AgentActionsInboxScreen(),
  ),
];
