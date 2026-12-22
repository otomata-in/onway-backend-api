import 'package:go_router/go_router.dart';
import 'package:sellox/core/router/route_paths.dart';
import 'package:sellox/features/sell/presentation/screens/sell_wizard_screen.dart';

/// Exported `go_router` routes for `features/sell/` (`P1-APP-15`).
///
/// Wired into `app_router.dart` by W5 `P1-APP-20`.
final List<GoRoute> sellRoutes = <GoRoute>[
  GoRoute(
    path: RoutePaths.sell,
    name: 'sell',
    builder: (context, state) => SellWizardScreen(
      initialModeKey: state.uri.queryParameters['mode'],
      initialCategoryKey: state.uri.queryParameters['category'],
    ),
  ),
  GoRoute(
    path: RoutePaths.sellDraftPattern,
    name: 'sellDraft',
    builder: (context, state) => SellWizardScreen(
      draftId: state.pathParameters['id'],
    ),
  ),
];

