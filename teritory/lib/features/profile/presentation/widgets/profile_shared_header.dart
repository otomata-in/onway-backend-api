import 'package:cached_network_image/cached_network_image.dart';
import 'package:flutter/material.dart';
import 'package:google_fonts/google_fonts.dart';

import '../../../../core/models/api_user.dart';
import '../../../../core/providers/app_mode_provider.dart';
import '../../../../core/theme/mode_theme.dart';
import '../../../../core/theme/teritory_theme.dart';
import '../../../../core/widgets/mode_top_bar.dart';

/// Shared top identity header reused by every mode's Profile body.
/// Adapts avatar border tint, role pill, mode switcher pill, and primary/
/// secondary navigation buttons cleanly to the active [TeritoryMode].
class ProfileSharedHeader extends StatelessWidget {
  const ProfileSharedHeader({
    super.key,
    required this.profile,
    required this.mode,
    this.ringColor,
    this.rolePill,
    required this.primaryActionLabel,
    required this.primaryActionIcon,
    required this.onPrimaryAction,
    required this.secondaryActionLabel,
    required this.secondaryActionIcon,
    required this.onSecondaryAction,
  });

  final ApiUser profile;
  final TeritoryMode mode;
  final Color? ringColor;
  final Widget? rolePill;
  final String primaryActionLabel;
  final IconData primaryActionIcon;
  final VoidCallback onPrimaryAction;
  final String secondaryActionLabel;
  final IconData secondaryActionIcon;
  final VoidCallback onSecondaryAction;

  @override
  Widget build(BuildContext context) {
    final modeTheme = TeritoryModeTheme.of(mode);
    final effectiveRing = ringColor ?? modeTheme.primary;

    return Padding(
      padding: const EdgeInsets.fromLTRB(16, 12, 16, 0),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Row(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Container(
                decoration: BoxDecoration(
                  shape: BoxShape.circle,
                  border: Border.all(color: effectiveRing, width: 2.5),
                ),
                child: ClipOval(
                  child: profile.avatarUrl.isNotEmpty
                      ? CachedNetworkImage(
                          imageUrl: profile.avatarUrl,
                          width: 72,
                          height: 72,
                          fit: BoxFit.cover,
                          placeholder: (_, _) => _AvatarFallback(
                            color: effectiveRing,
                          ),
                          errorWidget: (_, _, _) => _AvatarFallback(
                            color: effectiveRing,
                          ),
                        )
                      : _AvatarFallback(color: effectiveRing),
                ),
              ),
              const SizedBox(width: 14),
              Expanded(
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Row(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        Expanded(
                          child: Text(
                            profile.displayName,
                            maxLines: 1,
                            overflow: TextOverflow.ellipsis,
                            style: GoogleFonts.plusJakartaSans(
                              fontSize: 18,
                              fontWeight: FontWeight.w800,
                              color: TeritoryColors.textPrimary,
                            ),
                          ),
                        ),
                        const SizedBox(width: 8),
                        const ModeSwitcherPill(),
                      ],
                    ),
                    Text(
                      '@${profile.handle}',
                      style: GoogleFonts.plusJakartaSans(
                        fontSize: 13,
                        color: TeritoryColors.textSecondary,
                      ),
                    ),
                    if (profile.locationLabel.isNotEmpty) ...[
                      const SizedBox(height: 4),
                      Row(
                        children: [
                          const Icon(
                            Icons.place_outlined,
                            size: 13,
                            color: TeritoryColors.textMuted,
                          ),
                          const SizedBox(width: 3),
                          Flexible(
                            child: Text(
                              profile.locationLabel,
                              maxLines: 1,
                              overflow: TextOverflow.ellipsis,
                              style: GoogleFonts.plusJakartaSans(
                                fontSize: 12,
                                color: TeritoryColors.textSecondary,
                              ),
                            ),
                          ),
                        ],
                      ),
                    ],
                    if (rolePill != null) ...[
                      const SizedBox(height: 6),
                      rolePill!,
                    ],
                  ],
                ),
              ),
            ],
          ),
          if (profile.bio.trim().isNotEmpty) ...[
            const SizedBox(height: 12),
            Text(
              profile.bio,
              style: GoogleFonts.plusJakartaSans(
                fontSize: 13,
                color: TeritoryColors.textPrimary,
                height: 1.4,
              ),
            ),
          ],
          const SizedBox(height: 12),
          Row(
            children: [
              Expanded(
                child: OutlinedButton.icon(
                  onPressed: onPrimaryAction,
                  icon: Icon(primaryActionIcon, size: 18),
                  label: Text(
                    primaryActionLabel,
                    maxLines: 1,
                    overflow: TextOverflow.ellipsis,
                    style: GoogleFonts.plusJakartaSans(
                      fontSize: 13,
                      fontWeight: FontWeight.w700,
                    ),
                  ),
                  style: OutlinedButton.styleFrom(
                    foregroundColor: TeritoryColors.textPrimary,
                    side: const BorderSide(color: TeritoryColors.border),
                    padding: const EdgeInsets.symmetric(vertical: 10),
                    shape: RoundedRectangleBorder(
                      borderRadius: BorderRadius.circular(12),
                    ),
                  ),
                ),
              ),
              const SizedBox(width: 8),
              Expanded(
                child: OutlinedButton.icon(
                  onPressed: onSecondaryAction,
                  icon: Icon(secondaryActionIcon, size: 18),
                  label: Text(
                    secondaryActionLabel,
                    maxLines: 1,
                    overflow: TextOverflow.ellipsis,
                    style: GoogleFonts.plusJakartaSans(
                      fontSize: 13,
                      fontWeight: FontWeight.w700,
                    ),
                  ),
                  style: OutlinedButton.styleFrom(
                    foregroundColor: TeritoryColors.textPrimary,
                    side: const BorderSide(color: TeritoryColors.border),
                    padding: const EdgeInsets.symmetric(vertical: 10),
                    shape: RoundedRectangleBorder(
                      borderRadius: BorderRadius.circular(12),
                    ),
                  ),
                ),
              ),
            ],
          ),
        ],
      ),
    );
  }
}

class _AvatarFallback extends StatelessWidget {
  const _AvatarFallback({required this.color});
  final Color color;

  @override
  Widget build(BuildContext context) {
    return Container(
      width: 72,
      height: 72,
      color: color.withValues(alpha: 0.10),
      child: Icon(Icons.person_rounded, size: 34, color: color),
    );
  }
}

/// Compact KPI tile shared across Profile modes.
class ProfileKpiCard extends StatelessWidget {
  const ProfileKpiCard({
    super.key,
    required this.value,
    required this.label,
    required this.icon,
    required this.color,
  });

  final String value;
  final String label;
  final IconData icon;
  final Color color;

  @override
  Widget build(BuildContext context) {
    return Container(
      padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 12),
      decoration: BoxDecoration(
        color: Colors.white,
        borderRadius: BorderRadius.circular(16),
        border: Border.all(color: TeritoryColors.border),
      ),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Row(
            children: [
              Container(
                padding: const EdgeInsets.all(6),
                decoration: BoxDecoration(
                  color: color.withValues(alpha: 0.12),
                  borderRadius: BorderRadius.circular(8),
                ),
                child: Icon(icon, size: 15, color: color),
              ),
              const SizedBox(width: 8),
              Expanded(
                child: Text(
                  value,
                  maxLines: 1,
                  overflow: TextOverflow.ellipsis,
                  style: GoogleFonts.plusJakartaSans(
                    fontSize: 17,
                    fontWeight: FontWeight.w900,
                    color: TeritoryColors.textPrimary,
                  ),
                ),
              ),
            ],
          ),
          const SizedBox(height: 6),
          Text(
            label,
            maxLines: 1,
            overflow: TextOverflow.ellipsis,
            style: GoogleFonts.plusJakartaSans(
              fontSize: 11,
              fontWeight: FontWeight.w600,
              color: TeritoryColors.textSecondary,
            ),
          ),
        ],
      ),
    );
  }
}

/// Shared error retry view for Profile sections.
class ProfileErrorState extends StatelessWidget {
  const ProfileErrorState({
    super.key,
    required this.message,
    required this.onRetry,
    this.accentColor = TeritoryColors.primary,
  });

  final String message;
  final VoidCallback onRetry;
  final Color accentColor;

  @override
  Widget build(BuildContext context) {
    return ListView(
      physics: const AlwaysScrollableScrollPhysics(),
      children: [
        Padding(
          padding: const EdgeInsets.fromLTRB(24, 80, 24, 24),
          child: Column(
            children: [
              const Icon(
                Icons.cloud_off_rounded,
                size: 52,
                color: TeritoryColors.textMuted,
              ),
              const SizedBox(height: 12),
              Text(
                message,
                textAlign: TextAlign.center,
                style: GoogleFonts.plusJakartaSans(
                  fontSize: 14,
                  color: TeritoryColors.textSecondary,
                ),
              ),
              const SizedBox(height: 16),
              FilledButton(
                style: FilledButton.styleFrom(backgroundColor: accentColor),
                onPressed: onRetry,
                child: const Text('Retry'),
              ),
            ],
          ),
        ),
      ],
    );
  }
}

