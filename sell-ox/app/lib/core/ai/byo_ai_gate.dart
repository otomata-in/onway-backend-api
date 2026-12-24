import 'dart:async';

import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';
import 'package:sellox/core/ai/byo_ai_service.dart';
import 'package:sellox/core/router/route_paths.dart';
import 'package:sellox/core/theme/sellox_colors.dart';
import 'package:sellox/core/theme/sellox_mode_theme_extension.dart';
import 'package:sellox/features/ai_connect/application/ai_connect_controller.dart';

/// Checks whether the user has either on-device BYO-AI configured or an
/// active MCP Personal Access Token configured in `Connect Your AI`.
abstract final class ByoAiGate {
  /// Returns `true` when BYO-AI is enabled with a stored API key OR at least
  /// one non-revoked MCP PAT token is active in [aiConnectControllerProvider].
  static Future<bool> isAiOrMcpConfigured(WidgetRef ref) async {
    final byoConnected = await isByoAiConnected(ref);
    if (byoConnected) return true;
    return isMcpConfigured(ref);
  }

  /// Checks whether on-device BYO-AI (`enabled && hasApiKey`) is connected.
  static Future<bool> isByoAiConnected(WidgetRef ref) async {
    final cached = ref.read(byoAiConfigProvider).valueOrNull;
    if (cached != null) return cached.isConnected;
    try {
      final loaded = await ref.read(byoAiConfigProvider.future);
      return loaded.isConnected;
    } on Object {
      return false;
    }
  }

  /// Synchronously checks whether an active (non-revoked) MCP token exists.
  static bool isMcpConfigured(WidgetRef ref) {
    try {
      return ref.read(aiConnectControllerProvider).activeTokens.isNotEmpty;
    } on Object {
      return false;
    }
  }

  /// Ensures either BYO-AI or MCP is configured before allowing an AI feature.
  ///
  /// When neither is configured, displays a Material 3 popup dialog offering
  /// direct navigation to **Connect your AI** (`RoutePaths.meSettings`) or
  /// **Connect MCP** (`RoutePaths.aiConnect`), and returns `false`.
  static Future<bool> ensureConfigured(
    BuildContext context,
    WidgetRef ref, {
    required String featureName,
    bool allowMcp = true,
  }) async {
    final ready = allowMcp
        ? await isAiOrMcpConfigured(ref)
        : await isByoAiConnected(ref);
    if (ready) return true;
    if (!context.mounted) return false;

    final choice = await showDialog<_GateAction>(
      context: context,
      builder: (dialogCtx) => AlertDialog(
        key: const ValueKey<String>('ai_mcp_gate_dialog'),
        icon: const Icon(Icons.auto_awesome_rounded),
        title: Text(
          allowMcp ? 'Connect AI or MCP first' : 'Connect your AI first',
        ),
        content: Text(
          allowMcp
              ? 'To use $featureName, connect your own AI key (such as Gemini) '
                  'on this device or connect an MCP client.\n\n'
                  'Your API key is stored only on this device and calls go '
                  'directly to your AI provider.'
              : 'To use $featureName, connect your own AI key (such as Gemini) '
                  'in Settings.\n\n'
                  'Your API key is stored only on this device and calls go '
                  'directly to your AI provider.',
        ),
        actions: <Widget>[
          TextButton(
            key: const ValueKey<String>('ai_mcp_gate_cancel_btn'),
            onPressed: () => Navigator.of(dialogCtx).pop(_GateAction.cancel),
            child: const Text('Cancel'),
          ),
          if (allowMcp)
            OutlinedButton.icon(
              key: const ValueKey<String>('ai_mcp_gate_mcp_btn'),
              onPressed: () => Navigator.of(dialogCtx).pop(_GateAction.mcp),
              icon: const Icon(Icons.hub_outlined, size: 18),
              label: const Text('Connect MCP'),
            ),
          FilledButton.icon(
            key: const ValueKey<String>('ai_mcp_gate_byo_ai_btn'),
            onPressed: () => Navigator.of(dialogCtx).pop(_GateAction.byoAi),
            icon: const Icon(Icons.key_rounded, size: 18),
            label: const Text('Connect your AI'),
          ),
        ],
      ),
    );

    if (!context.mounted || choice == null) return false;
    switch (choice) {
      case _GateAction.byoAi:
        unawaited(context.push(RoutePaths.meSettings));
      case _GateAction.mcp:
        unawaited(context.push(RoutePaths.meAi));
      case _GateAction.cancel:
        break;
    }
    return false;
  }
}

enum _GateAction { byoAi, mcp, cancel }

/// Inline banner shown inside `AssistantScreen` if opened directly while
/// neither BYO-AI nor MCP is configured.
class ByoAiNotConfiguredBanner extends StatelessWidget {
  const ByoAiNotConfiguredBanner({
    super.key,
    required this.onConnectByoAi,
    required this.onConnectMcp,
  });

  final VoidCallback onConnectByoAi;
  final VoidCallback onConnectMcp;

  @override
  Widget build(BuildContext context) {
    final modeTheme = SellOxModeThemeExtension.of(context);
    final isDark = Theme.of(context).brightness == Brightness.dark;

    return Container(
      key: const ValueKey<String>('assistant_setup_banner'),
      width: double.infinity,
      margin: const EdgeInsets.fromLTRB(
        SellOxSpacing.lg,
        SellOxSpacing.md,
        SellOxSpacing.lg,
        0,
      ),
      padding: const EdgeInsets.all(SellOxSpacing.md),
      decoration: BoxDecoration(
        color: isDark
            ? SellOxColors.cautionAmberSoftDark
            : SellOxColors.cautionAmberSoftLight,
        borderRadius: BorderRadius.circular(SellOxRadius.md),
        border: Border.all(
          color: SellOxColors.cautionAmber.withValues(alpha: 0.45),
        ),
      ),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: <Widget>[
          Row(
            children: <Widget>[
              Icon(
                Icons.key_rounded,
                size: 18,
                color: isDark
                    ? SellOxColors.cautionAmberTextDark
                    : SellOxColors.cautionAmberTextLight,
              ),
              const SizedBox(width: SellOxSpacing.xs),
              Expanded(
                child: Text(
                  'Connect AI or MCP to chat',
                  style: modeTheme.typography.title.copyWith(
                    fontSize: 15,
                    color: isDark
                        ? SellOxColors.cautionAmberTextDark
                        : SellOxColors.cautionAmberTextLight,
                  ),
                ),
              ),
            ],
          ),
          const SizedBox(height: SellOxSpacing.xs),
          Text(
            'Add your Gemini/OpenAI/Anthropic key on-device or link an MCP '
            'client to enable Ask AI.',
            style: modeTheme.typography.bodySm.copyWith(
              color: isDark
                  ? SellOxColors.cautionAmberTextDark
                  : SellOxColors.cautionAmberTextLight,
            ),
          ),
          const SizedBox(height: SellOxSpacing.sm),
          Wrap(
            spacing: SellOxSpacing.sm,
            runSpacing: SellOxSpacing.xs,
            children: <Widget>[
              FilledButton.icon(
                onPressed: onConnectByoAi,
                icon: const Icon(Icons.key_rounded, size: 16),
                label: const Text('Connect your AI'),
              ),
              OutlinedButton.icon(
                onPressed: onConnectMcp,
                icon: const Icon(Icons.hub_outlined, size: 16),
                label: const Text('Connect MCP'),
              ),
            ],
          ),
        ],
      ),
    );
  }
}
