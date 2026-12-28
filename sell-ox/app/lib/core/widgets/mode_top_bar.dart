import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:sellox/core/auth/auth_state_provider.dart';
import 'package:sellox/core/l10n/generated/app_localizations.dart';
import 'package:sellox/core/mode/active_mode_provider.dart';
import 'package:sellox/core/mode/mode_config_provider.dart';
import 'package:sellox/core/theme/mode_theme_provider.dart';
import 'package:sellox/core/theme/sellox_colors.dart';
import 'package:sellox/core/theme/sellox_mode_theme_extension.dart';
import 'package:sellox/core/widgets/mode_selector_sheet.dart';
import 'package:sellox/features/notifications/application/notifications_providers.dart';

/// Top marketplace mode switcher bar (`SxModeSwitcherBar`, `06 §6.1 #1`).
///
/// Features:
/// - `56dp` nominal height (`ConstrainedBox(minHeight: 56)` so `2.0x` Malayalam
///   text scaling never clips or overflows vertically)
/// - `>= 48×48dp` interactive tap target on the mode switcher pill displaying
///   mode icon badge + localized `en`/`ml` mode label + dropdown chevron
/// - Smooth `260ms` `AnimatedContainer` mode accent tint transitions
/// - Trailing `>= 48×48dp` quick actions for Search, AI Assistant, and
///   Notifications (with unread count badge)
class ModeTopBar extends ConsumerWidget implements PreferredSizeWidget {
  const ModeTopBar({
    super.key,
    this.isFloatingOverlay = false,
    this.unreadNotificationsCount = 0,
    this.onModeTap,
    this.onSearchTap,
    this.onAssistantTap,
    this.onNotificationsTap,
    this.showSearchAction = true,
    this.showAssistantAction = true,
    this.showNotificationsAction = true,
    this.extraActions = const <Widget>[],
  });

  static const Key modePillKey = ValueKey<String>('mode_top_bar_pill');
  static const Key searchActionKey = ValueKey<String>('mode_top_bar_search');
  static const Key assistantActionKey =
      ValueKey<String>('mode_top_bar_assistant');
  static const Key notificationsActionKey =
      ValueKey<String>('mode_top_bar_notifications');

  final bool isFloatingOverlay;
  final int unreadNotificationsCount;
  final VoidCallback? onModeTap;
  final VoidCallback? onSearchTap;
  final VoidCallback? onAssistantTap;
  final VoidCallback? onNotificationsTap;
  final bool showSearchAction;
  final bool showAssistantAction;
  final bool showNotificationsAction;
  final List<Widget> extraActions;

  @override
  Size get preferredSize => const Size.fromHeight(56);

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final locale = Localizations.localeOf(context);
    final isMl = locale.languageCode == 'ml';
    final l10n = Localizations.of<AppLocalizations>(context, AppLocalizations);

    final activeMode = ref.watch(activeModeProvider);
    final modeDef = ref.watch(
      modeConfigProvider.select((catalog) => catalog.modeFor(activeMode)),
    );
    final modeTheme = SellOxModeThemeExtension.of(context);
    final isDark = Theme.of(context).brightness == Brightness.dark;
    final isAuthenticated = ref.watch(isAuthenticatedProvider);
    final effectiveUnreadCount = unreadNotificationsCount > 0
        ? unreadNotificationsCount
        : (isAuthenticated ? ref.watch(unreadNotificationCountProvider) : 0);

    final modeLabel = modeDef.localizedName(locale);
    final modeSemanticsLabel = isMl
        ? 'നിലവിലെ വിഭാഗം: $modeLabel. വിഭാഗം മാറ്റാൻ ടാപ്പ് ചെയ്യുക'
        : 'Current mode: $modeLabel. Tap to switch category mode';
    final searchLabel = l10n?.actionSearch ?? (isMl ? 'തിരയുക' : 'Search');
    final assistantLabel = isMl ? 'Sell-Ox AI സഹായി' : 'Sell-Ox AI Assistant';
    final notificationsLabel = effectiveUnreadCount > 0
        ? (isMl
            ? 'അറിയിപ്പുകൾ, $effectiveUnreadCount വായിക്കാത്തവ'
            : 'Notifications, $effectiveUnreadCount unread')
        : (isMl ? 'അറിയിപ്പുകൾ' : 'Notifications');

    final barDecoration = isFloatingOverlay
        ? BoxDecoration(
            color: modeTheme.surfaceElevated,
            borderRadius: BorderRadius.circular(SellOxRadius.xl),
            border: Border.all(
              color: isDark
                  ? Colors.white.withValues(alpha: 0.12)
                  : modeTheme.borderSubtle,
            ),
            boxShadow: isDark
                ? const <BoxShadow>[]
                : <BoxShadow>[
                    BoxShadow(
                      color:
                          SellOxColors.inkPrimaryLight.withValues(alpha: 0.14),
                      blurRadius: 16,
                      offset: const Offset(0, 6),
                    ),
                  ],
          )
        : BoxDecoration(
            color: Color.alphaBlend(
              modeTheme.primary.withValues(alpha: isDark ? 0.08 : 0.04),
              modeTheme.surface,
            ),
            border: Border(
              bottom: BorderSide(
                color: Color.alphaBlend(
                  modeTheme.primary.withValues(alpha: 0.18),
                  modeTheme.borderSubtle,
                ),
              ),
            ),
          );

    return AnimatedContainer(
      duration: sellOxModeThemeAnimationDuration,
      curve: SellOxCurves.modeSwitch,
      decoration: barDecoration,
      child: SafeArea(
        bottom: false,
        top: !isFloatingOverlay,
        child: ConstrainedBox(
          constraints: const BoxConstraints(minHeight: 56),
          child: Padding(
            padding: const EdgeInsets.symmetric(
              horizontal: SellOxSpacing.md,
              vertical: 0,
            ),
            child: Row(
              children: <Widget>[
                Expanded(
                  child: Semantics(
                    button: true,
                    label: modeSemanticsLabel,
                    child: Material(
                      color: Colors.transparent,
                      child: InkWell(
                        key: modePillKey,
                        borderRadius: BorderRadius.circular(SellOxRadius.pill),
                        onTap: () {
                          final customTap = onModeTap;
                          if (customTap != null) {
                            customTap();
                            return;
                          }
                          ModeSelectorSheet.show(context);
                        },
                        child: ConstrainedBox(
                          constraints: const BoxConstraints(
                            minWidth: SellOxSpacing.touchMin,
                            minHeight: SellOxSpacing.touchMin,
                          ),
                          child: Align(
                            alignment: AlignmentDirectional.centerStart,
                            child: AnimatedContainer(
                              duration: sellOxModeThemeAnimationDuration,
                              curve: SellOxCurves.modeSwitch,
                              padding: const EdgeInsets.symmetric(
                                horizontal: SellOxSpacing.md,
                                vertical: 6,
                              ),
                              decoration: BoxDecoration(
                                color: modeTheme.primarySoft,
                                borderRadius:
                                    BorderRadius.circular(SellOxRadius.pill),
                                border: Border.all(
                                  color:
                                      modeTheme.primary.withValues(alpha: 0.36),
                                  width: 1.5,
                                ),
                              ),
                              child: Row(
                                mainAxisSize: MainAxisSize.min,
                                children: <Widget>[
                                  AnimatedContainer(
                                    duration: sellOxModeThemeAnimationDuration,
                                    curve: SellOxCurves.modeSwitch,
                                    width: 26,
                                    height: 26,
                                    decoration: BoxDecoration(
                                      shape: BoxShape.circle,
                                      gradient: LinearGradient(
                                        begin: Alignment.topLeft,
                                        end: Alignment.bottomRight,
                                        colors: <Color>[
                                          modeTheme.gradientStart,
                                          modeTheme.gradientEnd,
                                        ],
                                      ),
                                    ),
                                    child: Icon(
                                      modeDef.icon,
                                      size: 15,
                                      color: Colors.white,
                                    ),
                                  ),
                                  const SizedBox(width: SellOxSpacing.sm),
                                  Flexible(
                                    child: Text(
                                      modeLabel,
                                      maxLines: 1,
                                      overflow: TextOverflow.ellipsis,
                                      style:
                                          modeTheme.typography.title.copyWith(
                                        color: modeTheme.badgeText,
                                        fontWeight: FontWeight.w700,
                                      ),
                                    ),
                                  ),
                                  const SizedBox(width: SellOxSpacing.xs),
                                  Icon(
                                    Icons.keyboard_arrow_down_rounded,
                                    size: 20,
                                    color: modeTheme.badgeText,
                                  ),
                                ],
                              ),
                            ),
                          ),
                        ),
                      ),
                    ),
                  ),
                ),
                if (showSearchAction)
                  _TopBarUtilityButton(
                    buttonKey: searchActionKey,
                    icon: Icons.search_rounded,
                    semanticsLabel: searchLabel,
                    modeTheme: modeTheme,
                    onTap: onSearchTap,
                  ),
                if (showAssistantAction)
                  _TopBarUtilityButton(
                    buttonKey: assistantActionKey,
                    icon: Icons.auto_awesome_rounded,
                    semanticsLabel: assistantLabel,
                    iconColor: modeTheme.primary,
                    modeTheme: modeTheme,
                    onTap: onAssistantTap,
                  ),
                ...extraActions,
                if (showNotificationsAction)
                  _TopBarUtilityButton(
                    buttonKey: notificationsActionKey,
                    icon: Icons.notifications_none_rounded,
                    semanticsLabel: notificationsLabel,
                    badgeCount: effectiveUnreadCount,
                    modeTheme: modeTheme,
                    onTap: onNotificationsTap,
                  ),
              ],
            ),
          ),
        ),
      ),
    );
  }
}

class _TopBarUtilityButton extends StatelessWidget {
  const _TopBarUtilityButton({
    required this.buttonKey,
    required this.icon,
    required this.semanticsLabel,
    required this.modeTheme,
    this.iconColor,
    this.badgeCount = 0,
    this.onTap,
  });

  final Key buttonKey;
  final IconData icon;
  final String semanticsLabel;
  final SellOxModeThemeExtension modeTheme;
  final Color? iconColor;
  final int badgeCount;
  final VoidCallback? onTap;

  @override
  Widget build(BuildContext context) {
    final badgeText = badgeCount > 99 ? '99+' : '$badgeCount';

    return Semantics(
      button: true,
      label: semanticsLabel,
      child: Material(
        color: Colors.transparent,
        child: InkWell(
          key: buttonKey,
          borderRadius: BorderRadius.circular(SellOxRadius.pill),
          onTap: onTap ?? () {},
          child: ConstrainedBox(
            constraints: const BoxConstraints(
              minWidth: SellOxSpacing.touchMin,
              minHeight: SellOxSpacing.touchMin,
            ),
            child: Center(
              child: Stack(
                clipBehavior: Clip.none,
                children: <Widget>[
                  Icon(
                    icon,
                    size: 22,
                    color: iconColor ?? modeTheme.inkPrimary,
                  ),
                  if (badgeCount > 0)
                    Positioned(
                      right: -6,
                      top: -6,
                      child: Container(
                        padding: const EdgeInsets.symmetric(
                          horizontal: 4,
                          vertical: 1,
                        ),
                        constraints: const BoxConstraints(
                          minWidth: 16,
                          minHeight: 16,
                        ),
                        decoration: BoxDecoration(
                          color: SellOxColors.dangerRed,
                          borderRadius:
                              BorderRadius.circular(SellOxRadius.pill),
                          border: Border.all(
                            color: modeTheme.surface,
                            width: 1.5,
                          ),
                        ),
                        child: Center(
                          child: Text(
                            badgeText,
                            maxLines: 1,
                            style: const TextStyle(
                              color: Colors.white,
                              fontSize: 10,
                              fontWeight: FontWeight.w700,
                              height: 1.1,
                            ),
                          ),
                        ),
                      ),
                    ),
                ],
              ),
            ),
          ),
        ),
      ),
    );
  }
}

/// Canonical alias matching `SxModeSwitcherBar` in `06_UI_DESIGN_SYSTEM.md §6.1`.
typedef SxModeSwitcherBar = ModeTopBar;
