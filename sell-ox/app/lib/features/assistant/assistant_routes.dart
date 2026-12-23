import 'package:go_router/go_router.dart';
import 'package:sellox/core/router/route_paths.dart';
import 'package:sellox/features/assistant/presentation/screens/assistant_screen.dart';

/// Exported `go_router` routes for `features/assistant/` (`P2-APP-06`).
///
/// Composed into `app_router.dart` in `W8a`.
final List<RouteBase> assistantRoutes = <RouteBase>[
  GoRoute(
    path: RoutePaths.assistant,
    name: 'assistant',
    builder: (context, state) {
      final qp = state.uri.queryParameters;
      return AssistantScreen(
        scopedListingId: qp['listingId'],
        scopedListingTitle: qp['listingTitle'],
        initialPrompt: qp['q'],
        modeKey: qp['mode'],
        localityLabel: qp['locality'],
        onOpenListing: (id) => context.push(RoutePaths.listingDetail(id)),
      );
    },
  ),
];
