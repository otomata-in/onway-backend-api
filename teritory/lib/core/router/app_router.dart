import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';
import '../providers/app_mode_provider.dart';
import '../providers/auth_provider.dart';
import '../providers/preferences_provider.dart';
import '../theme/mode_theme.dart';
import '../widgets/sea_wave_nav_bar.dart';
import '../../features/auth/presentation/login_screen.dart';
import '../../features/auth/presentation/splash_screen.dart';

// ─── Screen imports ─────────────────────────────────────────────────────
import '../../features/home/presentation/home_map_screen.dart';
import '../../features/profile/presentation/profile_screen.dart';
import '../../features/clans/presentation/clan_browser_screen.dart';
import '../../features/clans/presentation/clan_detail_screen.dart';
import '../../features/community/presentation/community_detail_screen.dart';
import '../../features/community/presentation/community_create_screen.dart';
import '../../features/community/presentation/community_members_screen.dart';
import '../../features/community/presentation/community_chat_screen.dart';
import '../../features/trips/presentation/trips_hub_screen.dart';
import '../../features/trips/presentation/trip_planner_screen.dart';
import '../../features/trips/presentation/trip_plan_detail_screen.dart';
import '../../features/trips/presentation/active_trip_screen.dart';
import '../../features/trips/presentation/saved_plans_screen.dart';
import '../../features/trips/presentation/trip_history_screen.dart';
import '../../features/rankings/presentation/leaderboard_screen.dart';
import '../../features/real_estate/presentation/property_map_screen.dart';
import '../../features/real_estate/presentation/listings_screen.dart';
import '../../features/real_estate/presentation/my_properties_screen.dart';
import '../../features/real_estate/presentation/market_stats_screen.dart';
import '../../features/jobs/presentation/labor_map_screen.dart';
import '../../features/jobs/presentation/workers_directory_screen.dart';
import '../../features/jobs/presentation/jobs_board_screen.dart';
import '../../features/jobs/presentation/my_jobs_screen.dart';
import '../../features/constructions/presentation/site_map_screen.dart';
import '../../features/constructions/presentation/contractors_screen.dart';
import '../../features/constructions/presentation/equipment_materials_screen.dart';
import '../../features/constructions/presentation/project_tracker_screen.dart';
import '../../features/med/presentation/med_map_screen.dart';
import '../../features/med/presentation/specialties_directory_screen.dart';
import '../../features/med/presentation/appointments_hub_screen.dart';
import '../../features/med/presentation/care_services_screen.dart';
import '../../features/profile/presentation/friends_list_screen.dart';
import '../../features/profile/presentation/friend_profile_screen.dart';
import '../../features/profile/presentation/friend_requests_screen.dart';
import '../../features/profile/presentation/completed_trips_screen.dart';
import '../../features/profile/presentation/settings_screen.dart';
import '../../features/profile/presentation/info_page_screen.dart';
import '../../features/notifications/presentation/notifications_screen.dart';
import '../../features/wonders/presentation/wonders_catalog_screen.dart';

// ─── Navigation keys ───────────────────────────────────────────────────

final _rootNavigatorKey = GlobalKey<NavigatorState>();
final _shellNavigatorExploreKey = GlobalKey<NavigatorState>(
  debugLabel: 'explore',
);
final _shellNavigatorClansKey = GlobalKey<NavigatorState>(debugLabel: 'clans');
final _shellNavigatorTripsKey = GlobalKey<NavigatorState>(debugLabel: 'trips');
final _shellNavigatorRankingsKey = GlobalKey<NavigatorState>(
  debugLabel: 'rankings',
);
final _shellNavigatorProfileKey = GlobalKey<NavigatorState>(
  debugLabel: 'profile',
);

// ─── Router ────────────────────────────────────────────────────────────

/// The router lives behind a provider so its redirect follows the session
/// state: restoring → `/splash`, signed out → `/login`, signed in → the shell.
final routerProvider = Provider<GoRouter>((ref) {
  final authRefresh = ValueNotifier<AuthStatus>(ref.read(authStatusProvider));
  ref.listen<AuthStatus>(authStatusProvider, (_, next) {
    authRefresh.value = next;
  });
  ref.onDispose(authRefresh.dispose);

  return GoRouter(
    navigatorKey: _rootNavigatorKey,
    initialLocation: '/explore',
    refreshListenable: authRefresh,
    redirect: (context, state) {
      final status = ref.read(authStatusProvider);
      final location = state.matchedLocation;

      if (status == AuthStatus.restoring) {
        return location == '/splash' ? null : '/splash';
      }
      if (status == AuthStatus.signedOut) {
        return location == '/login' ? null : '/login';
      }
      if (location == '/login' || location == '/splash') return '/explore';
      return null;
    },
    routes: [
      GoRoute(
        path: '/splash',
        builder: (context, state) => const SplashScreen(),
      ),
      GoRoute(path: '/login', builder: (context, state) => const LoginScreen()),
      GoRoute(
        path: '/notifications',
        builder: (context, state) => const NotificationsScreen(),
      ),
      GoRoute(
        path: '/wonders',
        builder: (context, state) => const WondersCatalogScreen(),
      ),
      GoRoute(
        path: '/user/:userId',
        builder: (context, state) => FriendProfileScreen(
          userId: state.pathParameters['userId']!,
        ),
      ),
      StatefulShellRoute.indexedStack(
        builder: (context, state, navigationShell) {
          return _MainScaffold(navigationShell: navigationShell);
        },
        branches: [
          // Tab 0: Explore / Mode Home Map
          StatefulShellBranch(
            navigatorKey: _shellNavigatorExploreKey,
            routes: [
              GoRoute(
                path: '/explore',
                builder: (context, state) => const _ModeHomeScreen(),
              ),
            ],
          ),

          // Tab 1: Clans / Mode Directory
          StatefulShellBranch(
            navigatorKey: _shellNavigatorClansKey,
            routes: [
              GoRoute(
                path: '/clans',
                builder: (context, state) => const _ModeDirectoryScreen(),
                routes: [
                  GoRoute(
                    path: ':clanId',
                    builder: (context, state) => ClanDetailScreen(
                      clanId: state.pathParameters['clanId']!,
                    ),
                    routes: [
                      GoRoute(
                        path: 'create',
                        builder: (context, state) => CommunityCreateScreen(
                          clanId: state.pathParameters['clanId']!,
                        ),
                      ),
                      GoRoute(
                        path: 'communities/:communityId',
                        builder: (context, state) => CommunityDetailScreen(
                          communityId: state.pathParameters['communityId']!,
                        ),
                        routes: [
                          GoRoute(
                            path: 'chat',
                            builder: (context, state) => CommunityChatScreen(
                              communityId: state.pathParameters['communityId']!,
                            ),
                          ),
                          GoRoute(
                            path: 'members',
                            builder: (context, state) => CommunityMembersScreen(
                              communityId: state.pathParameters['communityId']!,
                            ),
                          ),
                        ],
                      ),
                    ],
                  ),
                ],
              ),
            ],
          ),

          // Tab 2: Trips / Mode Workspace
          StatefulShellBranch(
            navigatorKey: _shellNavigatorTripsKey,
            routes: [
              GoRoute(
                path: '/trips',
                builder: (context, state) => const _ModeWorkspaceScreen(),
                routes: [
                  GoRoute(
                    path: 'planner',
                    builder: (context, state) => TripPlannerScreen(
                      communityId: state.uri.queryParameters['communityId'],
                      communityName: state.uri.queryParameters['communityName'],
                    ),
                  ),
                  GoRoute(
                    path: 'saved',
                    builder: (context, state) => const SavedPlansScreen(),
                  ),
                  GoRoute(
                    path: 'history',
                    builder: (context, state) => const TripHistoryScreen(),
                  ),
                  GoRoute(
                    path: ':tripId',
                    builder: (context, state) => TripPlanDetailScreen(
                      tripPlanId: state.pathParameters['tripId']!,
                    ),
                    routes: [
                      GoRoute(
                        path: 'active',
                        builder: (context, state) => ActiveTripScreen(
                          tripId: state.pathParameters['tripId']!,
                        ),
                      ),
                    ],
                  ),
                ],
              ),
            ],
          ),

          // Tab 3: Rankings / Mode Insights
          StatefulShellBranch(
            navigatorKey: _shellNavigatorRankingsKey,
            routes: [
              GoRoute(
                path: '/rankings',
                builder: (context, state) => const _ModeInsightsScreen(),
              ),
            ],
          ),

          // Tab 4: Profile
          StatefulShellBranch(
            navigatorKey: _shellNavigatorProfileKey,
            routes: [
              GoRoute(
                path: '/profile',
                builder: (context, state) => const ProfileScreen(),
                routes: [
                  GoRoute(
                    path: 'friends',
                    builder: (context, state) => const FriendsListScreen(),
                    routes: [
                      GoRoute(
                        path: ':friendId',
                        builder: (context, state) => FriendProfileScreen(
                          userId: state.pathParameters['friendId']!,
                        ),
                      ),
                    ],
                  ),
                  GoRoute(
                    path: 'friend-requests',
                    builder: (context, state) => const FriendRequestsScreen(),
                  ),
                  GoRoute(
                    path: 'completed-trips',
                    builder: (context, state) => const CompletedTripsScreen(),
                  ),
                  GoRoute(
                    path: 'settings',
                    builder: (context, state) => const SettingsScreen(),
                    routes: [
                      GoRoute(
                        path: 'about',
                        builder: (context, state) => InfoPageScreen.about(),
                      ),
                      GoRoute(
                        path: 'terms',
                        builder: (context, state) => InfoPageScreen.terms(),
                      ),
                      GoRoute(
                        path: 'privacy',
                        builder: (context, state) => InfoPageScreen.privacy(),
                      ),
                    ],
                  ),
                ],
              ),
            ],
          ),
        ],
      ),
    ],
  );
});

// ─── Mode-switching branch roots ───────────────────────────────────────

class _ModeHomeScreen extends ConsumerWidget {
  const _ModeHomeScreen();

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    return switch (ref.watch(appModeProvider)) {
      TeritoryMode.explorer => const HomeMapScreen(),
      TeritoryMode.realEstate => const PropertyMapScreen(),
      TeritoryMode.jobsLabors => const LaborMapScreen(),
      TeritoryMode.constructions => const SiteMapScreen(),
      TeritoryMode.med => const MedMapScreen(),
    };
  }
}

class _ModeDirectoryScreen extends ConsumerWidget {
  const _ModeDirectoryScreen();

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    return switch (ref.watch(appModeProvider)) {
      TeritoryMode.explorer => const ClanBrowserScreen(),
      TeritoryMode.realEstate => const ListingsScreen(),
      TeritoryMode.jobsLabors => const WorkersDirectoryScreen(),
      TeritoryMode.constructions => const ContractorsScreen(),
      TeritoryMode.med => const SpecialtiesDirectoryScreen(),
    };
  }
}

class _ModeWorkspaceScreen extends ConsumerWidget {
  const _ModeWorkspaceScreen();

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    return switch (ref.watch(appModeProvider)) {
      TeritoryMode.explorer => const TripsHubScreen(),
      TeritoryMode.realEstate => const MyPropertiesScreen(),
      TeritoryMode.jobsLabors => const JobsBoardScreen(),
      TeritoryMode.constructions => const EquipmentMaterialsScreen(),
      TeritoryMode.med => const AppointmentsHubScreen(),
    };
  }
}

class _ModeInsightsScreen extends ConsumerWidget {
  const _ModeInsightsScreen();

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    return switch (ref.watch(appModeProvider)) {
      TeritoryMode.explorer => const LeaderboardScreen(),
      TeritoryMode.realEstate => const MarketStatsScreen(),
      TeritoryMode.jobsLabors => const MyJobsScreen(),
      TeritoryMode.constructions => const ProjectTrackerScreen(),
      TeritoryMode.med => const CareServicesScreen(),
    };
  }
}

// ─── Main scaffold with bottom nav ─────────────────────────────────────

class _MainScaffold extends ConsumerWidget {
  final StatefulNavigationShell navigationShell;
  const _MainScaffold({required this.navigationShell});

  static const _explorerItems = [
    SeaWaveNavItem(icon: Icons.explore_rounded, label: 'Explore'),
    SeaWaveNavItem(icon: Icons.shield_rounded, label: 'Clans'),
    SeaWaveNavItem(icon: Icons.route_rounded, label: 'Trips'),
    SeaWaveNavItem(icon: Icons.leaderboard_rounded, label: 'Rankings'),
    SeaWaveNavItem(icon: Icons.person_pin_rounded, label: 'Profile'),
  ];

  static const _realEstateItems = [
    SeaWaveNavItem(icon: Icons.map_rounded, label: 'Map'),
    SeaWaveNavItem(icon: Icons.apartment_rounded, label: 'Listings'),
    SeaWaveNavItem(icon: Icons.home_work_rounded, label: 'My Properties'),
    SeaWaveNavItem(icon: Icons.analytics_rounded, label: 'Market'),
    SeaWaveNavItem(icon: Icons.person_pin_rounded, label: 'Profile'),
  ];

  static const _jobsLaborsItems = [
    SeaWaveNavItem(icon: Icons.near_me_rounded, label: 'Nearby'),
    SeaWaveNavItem(icon: Icons.engineering_rounded, label: 'Workers'),
    SeaWaveNavItem(icon: Icons.work_rounded, label: 'Jobs Board'),
    SeaWaveNavItem(icon: Icons.assignment_rounded, label: 'My Jobs'),
    SeaWaveNavItem(icon: Icons.person_pin_rounded, label: 'Profile'),
  ];

  static const _constructionsItems = [
    SeaWaveNavItem(icon: Icons.location_city_rounded, label: 'Sites'),
    SeaWaveNavItem(icon: Icons.groups_rounded, label: 'Contractors'),
    SeaWaveNavItem(icon: Icons.construction_rounded, label: 'Equipment'),
    SeaWaveNavItem(icon: Icons.architecture_rounded, label: 'Projects'),
    SeaWaveNavItem(icon: Icons.person_pin_rounded, label: 'Profile'),
  ];

  static const _medItems = [
    SeaWaveNavItem(icon: Icons.local_hospital_rounded, label: 'Clinics'),
    SeaWaveNavItem(icon: Icons.medical_services_rounded, label: 'Specialties'),
    SeaWaveNavItem(icon: Icons.calendar_month_rounded, label: 'Appointments'),
    SeaWaveNavItem(icon: Icons.biotech_rounded, label: 'Labs & Care'),
    SeaWaveNavItem(icon: Icons.person_pin_rounded, label: 'Profile'),
  ];

  static List<SeaWaveNavItem> _itemsFor(TeritoryMode mode) => switch (mode) {
    TeritoryMode.explorer => _explorerItems,
    TeritoryMode.realEstate => _realEstateItems,
    TeritoryMode.jobsLabors => _jobsLaborsItems,
    TeritoryMode.constructions => _constructionsItems,
    TeritoryMode.med => _medItems,
  };

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final mode = ref.watch(appModeProvider);
    final isDark = mode == TeritoryMode.explorer
        ? ref.watch(mapThemeProvider) && navigationShell.currentIndex == 0
        : false;

    return Scaffold(
      extendBody: true,
      body: navigationShell,
      bottomNavigationBar: SeaWaveNavBar(
        currentIndex: navigationShell.currentIndex,
        items: _itemsFor(mode),
        modeTheme: TeritoryModeTheme.of(mode),
        isDark: isDark,
        onTap: (index) => navigationShell.goBranch(
          index,
          initialLocation: index == navigationShell.currentIndex,
        ),
      ),
    );
  }
}
