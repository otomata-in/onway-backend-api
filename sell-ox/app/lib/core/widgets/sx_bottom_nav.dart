import 'package:flutter/material.dart';
import 'package:sellox/core/l10n/generated/app_localizations.dart';
import 'package:sellox/core/theme/mode_theme_provider.dart';
import 'package:sellox/core/theme/sellox_colors.dart';
import 'package:sellox/core/theme/sellox_mode_theme_extension.dart';

/// Persistent 5-tab mode-tinted bottom navigation bar (`06 §6.1 #3`, `07 §4.1`).
///
/// Branches (`00 §12`):
/// - `0`: `Explore` (`മാപ്പ്`)
/// - `1`: `Browse` (`ലിസ്റ്റ്`)
/// - `2`: `+ Sell` (`വിൽക്കുക` — prominent center pill filled with `mode.ctaBg`)
/// - `3`: `Deals` (`ഡീലുകൾ` — numeric unread badge count)
/// - `4`: `Me` (`ഞാൻ` — verification / pending `AgentAction` indicator dot)
class SxBottomNav extends StatelessWidget {
  const SxBottomNav({
    super.key,
    required this.currentIndex,
    required this.onTap,
    this.dealsUnreadCount = 0,
    this.pendingAgentActionsCount = 0,
    this.showMeVerificationDot = false,
  });

  static const int exploreIndex = 0;
  static const int browseIndex = 1;
  static const int sellIndex = 2;
  static const int dealsIndex = 3;
  static const int meIndex = 4;

  static ValueKey<String> tabKeyFor(int index) =>
      ValueKey<String>('sx_bottom_nav_tab_$index');

  final int currentIndex;
  final ValueChanged<int> onTap;
  final int dealsUnreadCount;
  final int pendingAgentActionsCount;
  final bool showMeVerificationDot;

  @override
  Widget build(BuildContext context) {
    final locale = Localizations.localeOf(context);
    final isMl = locale.languageCode == 'ml';
    final l10n = Localizations.of<AppLocalizations>(context, AppLocalizations);
    final modeTheme = SellOxModeThemeExtension.of(context);
    final isDark = Theme.of(context).brightness == Brightness.dark;

    final exploreLabel = l10n?.navExplore ?? (isMl ? 'മാപ്പ്' : 'Explore');
    final browseLabel = l10n?.navBrowse ?? (isMl ? 'ലിസ്റ്റ്' : 'Browse');
    final sellLabel = l10n?.navSell ?? (isMl ? 'വിൽക്കുക' : 'Sell');
    final dealsLabel = l10n?.navDeals ?? (isMl ? 'ഡീലുകൾ' : 'Deals');
    final meLabel = l10n?.navMe ?? (isMl ? 'ഞാൻ' : 'Me');

    final showMeDot = showMeVerificationDot || pendingAgentActionsCount > 0;

    final dealsSemantics = dealsUnreadCount > 0
        ? (isMl
            ? '$dealsLabel ടാബ്, $dealsUnreadCount വായിക്കാത്ത സന്ദേശങ്ങൾ'
            : '$dealsLabel tab, $dealsUnreadCount unread messages')
        : (isMl ? '$dealsLabel ടാബ്' : '$dealsLabel tab');

    final meSemantics = showMeDot
        ? (isMl
            ? '$meLabel ടാബ്, ശ്രദ്ധിക്കേണ്ട നടപടി ഉണ്ട്'
            : '$meLabel tab, pending verification or action')
        : (isMl ? '$meLabel ടാബ്' : '$meLabel tab');

    return DecoratedBox(
      decoration: BoxDecoration(
        color: modeTheme.surface,
        border: Border(
          top: BorderSide(
            color: isDark
                ? Colors.white.withValues(alpha: 0.14)
                : modeTheme.borderSubtle,
          ),
        ),
        boxShadow: isDark
            ? const <BoxShadow>[]
            : <BoxShadow>[
                BoxShadow(
                  color: SellOxColors.inkPrimaryLight.withValues(alpha: 0.08),
                  blurRadius: 18,
                  offset: const Offset(0, -4),
                ),
              ],
      ),
      child: SafeArea(
        top: false,
        child: ConstrainedBox(
          constraints: const BoxConstraints(minHeight: 64),
          child: Padding(
            padding: const EdgeInsets.symmetric(
              horizontal: SellOxSpacing.xs,
              vertical: SellOxSpacing.xs,
            ),
            child: IntrinsicHeight(
              child: Row(
                crossAxisAlignment: CrossAxisAlignment.stretch,
                children: <Widget>[
                  Expanded(
                    flex: 5,
                    child: _StandardNavTab(
                      tabKey: tabKeyFor(exploreIndex),
                      label: exploreLabel,
                      semanticsLabel:
                          isMl ? '$exploreLabel ടാബ്' : '$exploreLabel tab',
                      icon: Icons.map_outlined,
                      activeIcon: Icons.map_rounded,
                      isSelected: currentIndex == exploreIndex,
                      modeTheme: modeTheme,
                      onTap: () => onTap(exploreIndex),
                    ),
                  ),
                  Expanded(
                    flex: 5,
                    child: _StandardNavTab(
                      tabKey: tabKeyFor(browseIndex),
                      label: browseLabel,
                      semanticsLabel:
                          isMl ? '$browseLabel ടാബ്' : '$browseLabel tab',
                      icon: Icons.view_agenda_outlined,
                      activeIcon: Icons.view_agenda_rounded,
                      isSelected: currentIndex == browseIndex,
                      modeTheme: modeTheme,
                      onTap: () => onTap(browseIndex),
                    ),
                  ),
                  Expanded(
                    flex: 6,
                    child: _CenterSellPillTab(
                      tabKey: tabKeyFor(sellIndex),
                      label: sellLabel,
                      semanticsLabel: isMl
                          ? 'പുതിയ പരസ്യം ചേർക്കുക ($sellLabel)'
                          : 'Create listing ($sellLabel)',
                      isSelected: currentIndex == sellIndex,
                      modeTheme: modeTheme,
                      onTap: () => onTap(sellIndex),
                    ),
                  ),
                  Expanded(
                    flex: 5,
                    child: _StandardNavTab(
                      tabKey: tabKeyFor(dealsIndex),
                      label: dealsLabel,
                      semanticsLabel: dealsSemantics,
                      icon: Icons.forum_outlined,
                      activeIcon: Icons.forum_rounded,
                      isSelected: currentIndex == dealsIndex,
                      badgeCount: dealsUnreadCount,
                      modeTheme: modeTheme,
                      onTap: () => onTap(dealsIndex),
                    ),
                  ),
                  Expanded(
                    flex: 5,
                    child: _StandardNavTab(
                      tabKey: tabKeyFor(meIndex),
                      label: meLabel,
                      semanticsLabel: meSemantics,
                      icon: Icons.person_outline_rounded,
                      activeIcon: Icons.person_rounded,
                      isSelected: currentIndex == meIndex,
                      showAlertDot: showMeDot,
                      modeTheme: modeTheme,
                      onTap: () => onTap(meIndex),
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

class _StandardNavTab extends StatelessWidget {
  const _StandardNavTab({
    required this.tabKey,
    required this.label,
    required this.semanticsLabel,
    required this.icon,
    required this.activeIcon,
    required this.isSelected,
    required this.modeTheme,
    required this.onTap,
    this.badgeCount = 0,
    this.showAlertDot = false,
  });

  final Key tabKey;
  final String label;
  final String semanticsLabel;
  final IconData icon;
  final IconData activeIcon;
  final bool isSelected;
  final int badgeCount;
  final bool showAlertDot;
  final SellOxModeThemeExtension modeTheme;
  final VoidCallback onTap;

  @override
  Widget build(BuildContext context) {
    final badgeText = badgeCount > 99 ? '99+' : '$badgeCount';

    return Semantics(
      button: true,
      selected: isSelected,
      label: semanticsLabel,
      child: Material(
        color: Colors.transparent,
        child: InkWell(
          key: tabKey,
          borderRadius: BorderRadius.circular(SellOxRadius.md),
          onTap: onTap,
          child: ConstrainedBox(
            constraints: const BoxConstraints(
              minWidth: SellOxSpacing.touchMin,
              minHeight: SellOxSpacing.touchMin,
            ),
            child: Padding(
              padding: const EdgeInsets.symmetric(
                horizontal: 2,
                vertical: 2,
              ),
              child: Column(
                mainAxisSize: MainAxisSize.min,
                mainAxisAlignment: MainAxisAlignment.center,
                children: <Widget>[
                  AnimatedContainer(
                    duration: sellOxModeThemeAnimationDuration,
                    curve: SellOxCurves.modeSwitch,
                    width: 48,
                    height: 28,
                    decoration: BoxDecoration(
                      color: isSelected
                          ? modeTheme.primarySoft
                          : Colors.transparent,
                      borderRadius: BorderRadius.circular(SellOxRadius.pill),
                    ),
                    child: Center(
                      child: Stack(
                        clipBehavior: Clip.none,
                        children: <Widget>[
                          Icon(
                            isSelected ? activeIcon : icon,
                            size: 22,
                            color: isSelected
                                ? modeTheme.badgeText
                                : modeTheme.inkSecondary,
                          ),
                          if (badgeCount > 0)
                            Positioned(
                              right: -9,
                              top: -5,
                              child: Container(
                                key: const ValueKey<String>(
                                  'sx_bottom_nav_deals_badge',
                                ),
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
                            )
                          else if (showAlertDot)
                            Positioned(
                              right: -3,
                              top: -2,
                              child: Container(
                                key: const ValueKey<String>(
                                  'sx_bottom_nav_me_dot',
                                ),
                                width: 9,
                                height: 9,
                                decoration: BoxDecoration(
                                  color: SellOxColors.cautionAmber,
                                  shape: BoxShape.circle,
                                  border: Border.all(
                                    color: modeTheme.surface,
                                    width: 1.5,
                                  ),
                                ),
                              ),
                            ),
                        ],
                      ),
                    ),
                  ),
                  const SizedBox(height: 2),
                  Text(
                    label,
                    maxLines: 1,
                    overflow: TextOverflow.ellipsis,
                    textAlign: TextAlign.center,
                    style: modeTheme.typography.badge.copyWith(
                      color: isSelected
                          ? modeTheme.badgeText
                          : modeTheme.inkSecondary,
                      fontWeight:
                          isSelected ? FontWeight.w700 : FontWeight.w500,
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

class _CenterSellPillTab extends StatelessWidget {
  const _CenterSellPillTab({
    required this.tabKey,
    required this.label,
    required this.semanticsLabel,
    required this.isSelected,
    required this.modeTheme,
    required this.onTap,
  });

  final Key tabKey;
  final String label;
  final String semanticsLabel;
  final bool isSelected;
  final SellOxModeThemeExtension modeTheme;
  final VoidCallback onTap;

  @override
  Widget build(BuildContext context) {
    return Padding(
      padding: const EdgeInsets.symmetric(horizontal: 2),
      child: Semantics(
        button: true,
        selected: isSelected,
        label: semanticsLabel,
        child: Material(
          color: Colors.transparent,
          child: InkWell(
            key: tabKey,
            borderRadius: BorderRadius.circular(SellOxRadius.pill),
            onTap: onTap,
            child: ConstrainedBox(
              constraints: const BoxConstraints(
                minWidth: SellOxSpacing.touchMin,
                minHeight: SellOxSpacing.touchMin,
              ),
              child: Center(
                child: AnimatedContainer(
                  duration: sellOxModeThemeAnimationDuration,
                  curve: SellOxCurves.modeSwitch,
                  constraints: const BoxConstraints(
                    minWidth: SellOxSpacing.touchMin,
                    minHeight: 44,
                  ),
                  padding: const EdgeInsets.symmetric(
                    horizontal: 10,
                    vertical: 8,
                  ),
                  decoration: BoxDecoration(
                    color: modeTheme.ctaBg,
                    borderRadius: BorderRadius.circular(SellOxRadius.pill),
                  ),
                  child: Row(
                    mainAxisSize: MainAxisSize.min,
                    mainAxisAlignment: MainAxisAlignment.center,
                    children: <Widget>[
                      Icon(
                        Icons.add_rounded,
                        size: 18,
                        color: modeTheme.onPrimary,
                      ),
                      const SizedBox(width: 2),
                      Flexible(
                        child: Text(
                          label,
                          maxLines: 1,
                          overflow: TextOverflow.ellipsis,
                          style: modeTheme.typography.badge.copyWith(
                            color: modeTheme.onPrimary,
                            fontWeight: FontWeight.w700,
                          ),
                        ),
                      ),
                    ],
                  ),
                ),
              ),
            ),
          ),
        ),
      ),
    );
  }
}
