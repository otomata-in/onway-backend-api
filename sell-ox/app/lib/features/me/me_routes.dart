import 'package:go_router/go_router.dart';
import 'package:sellox/core/router/route_paths.dart';
import 'package:sellox/features/me/presentation/screens/me_dashboard_screen.dart';
import 'package:sellox/features/me/presentation/screens/my_listings_screen.dart';
import 'package:sellox/features/me/presentation/screens/referral_dashboard_screen.dart';

/// Exported `go_router` routes for `features/me/` (`P1-APP-17`).
///
/// Wired into `app_router.dart` by W5 `P1-APP-20`.
final List<GoRoute> meRoutes = <GoRoute>[
  GoRoute(
    path: RoutePaths.me,
    name: 'me',
    builder: (context, state) => const MeDashboardScreen(),
  ),
  GoRoute(
    path: RoutePaths.meListings,
    name: 'meListings',
    builder: (context, state) => const MyListingsScreen(),
  ),
  GoRoute(
    path: RoutePaths.meReferrals,
    name: 'meReferrals',
    builder: (context, state) => ReferralDashboardScreen(
      initialClaimCode: state.uri.queryParameters['ref'],
    ),
  ),
];
