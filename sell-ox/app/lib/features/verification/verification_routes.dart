import 'package:go_router/go_router.dart';
import 'package:sellox/core/router/route_paths.dart';
import 'package:sellox/features/verification/presentation/screens/verification_screen.dart';

/// Exported `go_router` routes for `features/verification/` (`P1-APP-06`).
///
/// Wired into `app_router.dart` by W5 `P1-APP-20`.
final List<GoRoute> verificationRoutes = <GoRoute>[
  GoRoute(
    path: RoutePaths.meVerification,
    name: 'meVerification',
    builder: (context, state) => VerificationScreen(
      requiredFor: state.uri.queryParameters['requiredFor'],
      fromRoute: state.uri.queryParameters['from'],
    ),
  ),
];
