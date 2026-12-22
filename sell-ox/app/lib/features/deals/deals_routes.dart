import 'package:go_router/go_router.dart';
import 'package:sellox/core/router/route_paths.dart';
import 'package:sellox/features/deals/presentation/screens/chat_thread_screen.dart';
import 'package:sellox/features/deals/presentation/screens/deals_inbox_screen.dart';

/// Exported `go_router` routes for `features/deals/` (`P1-APP-16`).
///
/// Wired into `app_router.dart` by W5 `P1-APP-20`.
final List<GoRoute> dealsRoutes = <GoRoute>[
  GoRoute(
    path: RoutePaths.deals,
    name: 'deals',
    builder: (context, state) => DealsInboxScreen(
      initialRole: state.uri.queryParameters['role'],
    ),
  ),
  GoRoute(
    path: RoutePaths.dealThreadPattern,
    name: 'dealThread',
    builder: (context, state) => ChatThreadScreen(
      conversationId: state.pathParameters['conversationId'] ?? '',
    ),
  ),
];

