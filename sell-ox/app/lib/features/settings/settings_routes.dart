import 'package:go_router/go_router.dart';
import 'package:sellox/core/router/route_paths.dart';
import 'package:sellox/features/settings/presentation/screens/help_faq_screen.dart';
import 'package:sellox/features/settings/presentation/screens/settings_screen.dart';

/// Exported `go_router` routes for `features/settings/` (`P1-APP-07`).
///
/// Wired into `app_router.dart` by W5 `P1-APP-20`.
final List<GoRoute> settingsRoutes = <GoRoute>[
  GoRoute(
    path: RoutePaths.meSettings,
    name: 'meSettings',
    builder: (context, state) => const SettingsScreen(),
  ),
  GoRoute(
    path: RoutePaths.settingsHelp,
    name: 'settingsHelp',
    builder: (context, state) => const HelpFaqScreen(),
  ),
];
