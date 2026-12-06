import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';
import 'package:google_fonts/google_fonts.dart';

import '../../../core/models/api_user.dart';
import '../../../core/providers/app_mode_provider.dart';
import '../../../core/services/api_service.dart';
import '../../../core/theme/mode_theme.dart';
import '../../notifications/presentation/notification_bell.dart';
import '../application/profile_providers.dart';
import 'edit_profile_sheet.dart';
import 'widgets/constructions_profile_body.dart';
import 'widgets/explorer_profile_body.dart';
import 'widgets/jobs_profile_body.dart';
import 'widgets/med_profile_body.dart';
import 'widgets/profile_shared_header.dart';
import 'widgets/real_estate_profile_body.dart';

/// Mode-aware Profile screen shell.
///
/// Watches [appModeProvider] and [myProfileProvider] and delegates body
/// rendering to the dedicated per-mode widget under `widgets/`.
class ProfileScreen extends ConsumerStatefulWidget {
  const ProfileScreen({super.key});

  @override
  ConsumerState<ProfileScreen> createState() => _ProfileScreenState();
}

class _ProfileScreenState extends ConsumerState<ProfileScreen> {
  Future<void> _refreshProfile(ApiUser profile) async {
    ref.invalidate(myProfileProvider);
    if (ref.read(appModeProvider) == TeritoryMode.explorer) {
      ref.invalidate(userFlagsProvider(profile.id));
    }
    try {
      await ref.read(myProfileProvider.future);
    } on ApiException {
      // The error state renders the message; refresh just ends here.
    }
  }

  Future<void> _openEditProfile(ApiUser? profile) async {
    if (profile == null) {
      ScaffoldMessenger.of(context).showSnackBar(
        const SnackBar(content: Text('Your profile is still loading')),
      );
      return;
    }

    final saved = await EditProfileSheet.show(context, profile);
    if (saved == true && mounted) {
      ScaffoldMessenger.of(context).showSnackBar(
        const SnackBar(content: Text('Profile updated')),
      );
    }
  }

  @override
  Widget build(BuildContext context) {
    final mode = ref.watch(appModeProvider);
    final modeTheme = TeritoryModeTheme.of(mode);
    final profileAsync = ref.watch(myProfileProvider);

    final title = switch (mode) {
      TeritoryMode.explorer => 'Traveler Footprint',
      TeritoryMode.realEstate => 'Property Profile',
      TeritoryMode.jobsLabors => 'Work & Labor Profile',
      TeritoryMode.constructions => 'Builder & Site Profile',
      TeritoryMode.med => 'Medical & Care Profile',
    };

    return Scaffold(
      appBar: AppBar(
        title: Text(
          title,
          overflow: TextOverflow.ellipsis,
          style: GoogleFonts.plusJakartaSans(
            fontWeight: FontWeight.w800,
            fontSize: 17,
          ),
        ),
        actions: [
          const NotificationBell(),
          if (mode == TeritoryMode.explorer)
            IconButton(
              tooltip: 'Saved Expeditions & Wishlist',
              visualDensity: VisualDensity.compact,
              icon: const Icon(Icons.bookmark_outline_rounded, size: 20),
              onPressed: () => context.push('/trips/saved'),
            ),
          IconButton(
            tooltip: 'Edit profile',
            visualDensity: VisualDensity.compact,
            icon: const Icon(Icons.edit_outlined, size: 20),
            onPressed: () => _openEditProfile(profileAsync.valueOrNull),
          ),
          if (mode == TeritoryMode.explorer)
            IconButton(
              tooltip: 'Friends',
              visualDensity: VisualDensity.compact,
              icon: const Icon(Icons.people_outline_rounded, size: 20),
              onPressed: () => context.go('/profile/friends'),
            ),
          IconButton(
            tooltip: 'Settings',
            visualDensity: VisualDensity.compact,
            icon: const Icon(Icons.settings_outlined, size: 20),
            onPressed: () => context.go('/profile/settings'),
          ),
        ],
      ),
      body: profileAsync.when(
        loading: () => Center(
          child: CircularProgressIndicator(color: modeTheme.primary),
        ),
        error: (error, _) => ProfileErrorState(
          message: error is ApiException
              ? error.message
              : 'Could not load your profile. Check the API and retry.',
          onRetry: () => ref.invalidate(myProfileProvider),
          accentColor: modeTheme.primary,
        ),
        data: (profile) => switch (mode) {
          TeritoryMode.explorer => ExplorerProfileBody(
              profile: profile,
              onRefreshProfile: () => _refreshProfile(profile),
            ),
          TeritoryMode.realEstate => RealEstateProfileBody(
              profile: profile,
              onRefreshProfile: () => _refreshProfile(profile),
            ),
          TeritoryMode.jobsLabors => JobsProfileBody(
              profile: profile,
              onRefreshProfile: () => _refreshProfile(profile),
            ),
          TeritoryMode.constructions => ConstructionsProfileBody(
              profile: profile,
              onRefreshProfile: () => _refreshProfile(profile),
            ),
          TeritoryMode.med => MedProfileBody(
              profile: profile,
              onRefreshProfile: () => _refreshProfile(profile),
            ),
        },
      ),
    );
  }
}
