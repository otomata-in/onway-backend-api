import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:google_fonts/google_fonts.dart';
import '../providers/app_mode_provider.dart';
import '../theme/mode_theme.dart';
import '../../features/notifications/presentation/notification_bell.dart';
import 'mode_selector_sheet.dart';

/// Shared floating top bar for the map and secondary mode screens.
/// Tapping the brand pill opens [ModeSelectorSheet] to switch between
/// Explorer, Real Estate, Jobs & Labors, and Constructions.
class ModeTopBar extends ConsumerWidget {
  final TeritoryMode mode;
  final VoidCallback? onSearchTap;
  final String searchTooltip;
  final Widget? trailingAction;
  final bool floating;

  const ModeTopBar({
    super.key,
    required this.mode,
    this.onSearchTap,
    this.searchTooltip = 'Search',
    this.trailingAction,
    this.floating = true,
  });

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final modeTheme = TeritoryModeTheme.of(mode);
    return Container(
      padding: const EdgeInsets.symmetric(horizontal: 14, vertical: 8),
      decoration: BoxDecoration(
        color: Colors.white,
        borderRadius: BorderRadius.circular(floating ? 24 : 18),
        border: Border.all(
          color: modeTheme.primary.withValues(alpha: 0.16),
          width: 1.0,
        ),
        boxShadow: [
          BoxShadow(
            color: Colors.black.withValues(alpha: floating ? 0.16 : 0.06),
            blurRadius: floating ? 18 : 10,
            offset: Offset(0, floating ? 4 : 2),
          ),
        ],
      ),
      child: Row(
        children: [
          Material(
            color: Colors.transparent,
            child: InkWell(
              onTap: () => ModeSelectorSheet.show(context),
              borderRadius: BorderRadius.circular(18),
              child: Padding(
                padding: const EdgeInsets.symmetric(horizontal: 2, vertical: 2),
                child: Row(
                  mainAxisSize: MainAxisSize.min,
                  children: [
                    Container(
                      width: 34,
                      height: 34,
                      decoration: BoxDecoration(
                        shape: BoxShape.circle,
                        gradient: LinearGradient(
                          begin: Alignment.topLeft,
                          end: Alignment.bottomRight,
                          colors: modeTheme.activeDiscGradient,
                        ),
                      ),
                      child: Icon(
                        modeTheme.icon,
                        size: 18,
                        color: Colors.white,
                      ),
                    ),
                    const SizedBox(width: 8),
                    Column(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      mainAxisSize: MainAxisSize.min,
                      children: [
                        Text(
                          'TERITORY',
                          style: GoogleFonts.plusJakartaSans(
                            fontSize: 14,
                            fontWeight: FontWeight.w900,
                            letterSpacing: 1.2,
                            color: const Color(0xFF0F172A),
                            height: 1.1,
                          ),
                        ),
                        Text(
                          mode.topBarSubtitle,
                          style: GoogleFonts.plusJakartaSans(
                            fontSize: 8.5,
                            fontWeight: FontWeight.w800,
                            letterSpacing: 0.9,
                            color: modeTheme.primary,
                            height: 1.2,
                          ),
                        ),
                      ],
                    ),
                    const SizedBox(width: 4),
                    Icon(
                      Icons.keyboard_arrow_down_rounded,
                      size: 18,
                      color: modeTheme.primary,
                    ),
                  ],
                ),
              ),
            ),
          ),
          const Spacer(),
          if (onSearchTap != null) ...[
            IconButton(
              onPressed: onSearchTap,
              tooltip: searchTooltip,
              visualDensity: VisualDensity.compact,
              padding: EdgeInsets.zero,
              constraints: const BoxConstraints.tightFor(width: 32, height: 32),
              icon: Icon(
                Icons.search_rounded,
                size: 22,
                color: modeTheme.primary,
              ),
            ),
            const SizedBox(width: 4),
          ],
          if (trailingAction != null) ...[
            trailingAction!,
            const SizedBox(width: 4),
          ],
          const NotificationBell(),
        ],
      ),
    );
  }
}

/// Compact pill badge that can be placed inside secondary tab AppBars so users
/// can also switch Teritory modes from any screen without going back to Home.
class ModeSwitcherPill extends ConsumerWidget {
  const ModeSwitcherPill({super.key});

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final mode = ref.watch(appModeProvider);
    final modeTheme = TeritoryModeTheme.of(mode);
    return InkWell(
      onTap: () => ModeSelectorSheet.show(context),
      borderRadius: BorderRadius.circular(20),
      child: Container(
        padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 5),
        decoration: BoxDecoration(
          color: modeTheme.primaryLight,
          borderRadius: BorderRadius.circular(20),
          border: Border.all(
            color: modeTheme.primary.withValues(alpha: 0.35),
          ),
        ),
        child: Row(
          mainAxisSize: MainAxisSize.min,
          children: [
            Icon(modeTheme.icon, size: 14, color: modeTheme.primary),
            const SizedBox(width: 5),
            Text(
              mode.topBarSubtitle,
              style: GoogleFonts.plusJakartaSans(
                fontSize: 10,
                fontWeight: FontWeight.w800,
                letterSpacing: 0.5,
                color: modeTheme.primary,
              ),
            ),
            const SizedBox(width: 2),
            Icon(
              Icons.keyboard_arrow_down_rounded,
              size: 14,
              color: modeTheme.primary,
            ),
          ],
        ),
      ),
    );
  }
}

