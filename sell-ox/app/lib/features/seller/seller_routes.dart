import 'package:go_router/go_router.dart';
import 'package:sellox/core/router/route_paths.dart';
import 'package:sellox/features/seller/presentation/screens/public_seller_screen.dart';

/// Exported `go_router` routes for `features/seller/` (`P1-APP-13`).
///
/// Wired into `app_router.dart` by W5 `P1-APP-20`.
final List<GoRoute> sellerRoutes = <GoRoute>[
  GoRoute(
    path: RoutePaths.sellerProfilePattern,
    name: 'sellerProfile',
    builder: (context, state) => PublicSellerScreen(
      sellerId: state.pathParameters['id'] ?? '',
    ),
  ),
];
