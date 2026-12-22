import 'package:flutter/material.dart';
import 'package:sellox/core/theme/sellox_colors.dart';
import 'package:sellox/core/theme/sellox_mode_theme_extension.dart';
import 'package:sellox/core/theme/sellox_typography.dart';
import 'package:sellox/features/deals/domain/deals_p2_models.dart';

/// Privacy-preserving masked call action button with chat-only toggle (`P2-APP-05`).
///
/// Triggers a `tel:` bridge URI for the Sell-Ox relay and never exposes the
/// counterparty's personal phone number.
class MaskedCallButton extends StatelessWidget {
  const MaskedCallButton({
    super.key,
    required this.bridgeState,
    required this.onCallBridge,
    required this.onToggleChatOnly,
    this.locale,
  });

  final MaskedCallBridgeState bridgeState;
  final ValueChanged<Uri> onCallBridge;
  final ValueChanged<bool> onToggleChatOnly;
  final Locale? locale;

  @override
  Widget build(BuildContext context) {
    final ext = SellOxModeThemeExtension.of(context);
    final activeLocale = locale ?? Localizations.localeOf(context);
    final isMl = activeLocale.languageCode == 'ml';
    final uri = bridgeState.bridgeTelUri;
    final canCall = !bridgeState.chatOnly && !bridgeState.isConnecting && uri != null;

    final callLabel = bridgeState.chatOnly
        ? (isMl ? 'ചാറ്റ് മാത്രം' : 'Chat only')
        : (isMl ? 'സുരക്ഷിത കോൾ' : 'Masked Call');

    return Wrap(
      spacing: SellOxSpacing.sm,
      runSpacing: SellOxSpacing.xs,
      crossAxisAlignment: WrapCrossAlignment.center,
      children: <Widget>[
        Semantics(
          button: true,
          enabled: canCall,
          label: bridgeState.chatOnly
              ? (isMl
                  ? 'കോൾ ഓഫാണ് — ചാറ്റ് മാത്രം'
                  : 'Calls disabled — chat only mode')
              : (isMl
                  ? 'നമ്പർ മറച്ചുവെച്ച് സുരക്ഷിത കോൾ ചെയ്യുക'
                  : 'Place a privacy-protected masked call'),
          child: OutlinedButton.icon(
            onPressed: canCall ? () => onCallBridge(uri) : null,
            style: OutlinedButton.styleFrom(
              foregroundColor: ext.primary,
              minimumSize: const Size(
                SellOxSpacing.touchMin,
                SellOxSpacing.touchMin,
              ),
            ),
            icon: Icon(
              bridgeState.chatOnly
                  ? Icons.phone_disabled_outlined
                  : Icons.phone_in_talk_outlined,
              size: 18,
            ),
            label: Text(
              callLabel,
              textHeightBehavior: SellOxTypography.safeTextHeightBehavior,
            ),
          ),
        ),
        FilterChip(
          selected: bridgeState.chatOnly,
          onSelected: onToggleChatOnly,
          avatar: Icon(
            bridgeState.chatOnly
                ? Icons.chat_bubble_rounded
                : Icons.chat_bubble_outline_rounded,
            size: 16,
          ),
          label: Text(
            isMl ? 'ചാറ്റ് മാത്രം' : 'Chat only',
            textHeightBehavior: SellOxTypography.safeTextHeightBehavior,
          ),
        ),
      ],
    );
  }
}

