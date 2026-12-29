import 'dart:async';

import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';
import 'package:sellox/core/ai/byo_ai_gate.dart';
import 'package:sellox/core/ai/byo_ai_service.dart';
import 'package:sellox/core/location/location_service.dart';
import 'package:sellox/core/router/route_paths.dart';
import 'package:sellox/core/theme/sellox_colors.dart';
import 'package:sellox/core/theme/sellox_mode_theme_extension.dart';
import 'package:sellox/core/utils/inr_formatter.dart';
import 'package:sellox/core/widgets/sx_fair_price_badge.dart';
import 'package:sellox/features/ai_connect/application/ai_connect_controller.dart';
import 'package:sellox/features/assistant/application/assistant_controller.dart';
import 'package:sellox/features/assistant/domain/assistant_models.dart';
import 'package:sellox/features/assistant/presentation/assistant_strings.dart';
import 'package:sellox/features/assistant/presentation/widgets/assistant_sessions_sheet.dart';

/// Mode/location/locale-aware **In-App AI Assistant** screen (`/assistant`, `P2-APP-06`).
class AssistantScreen extends ConsumerStatefulWidget {
  const AssistantScreen({
    super.key,
    this.scopedListingId,
    this.scopedListingTitle,
    this.initialPrompt,
    this.modeKey,
    this.localityLabel,
    this.onOpenListing,
  });

  static const Key composerFieldKey =
      ValueKey<String>('assistant_composer_field');
  static const Key sendButtonKey = ValueKey<String>('assistant_send_btn');

  final String? scopedListingId;
  final String? scopedListingTitle;
  final String? initialPrompt;
  final String? modeKey;
  final String? localityLabel;
  final ValueChanged<String>? onOpenListing;

  @override
  ConsumerState<AssistantScreen> createState() => _AssistantScreenState();
}

class _AssistantScreenState extends ConsumerState<AssistantScreen> {
  final TextEditingController _inputController = TextEditingController();
  final ScrollController _scrollController = ScrollController();

  @override
  void initState() {
    super.initState();
    Future<void>.microtask(() {
      if (!mounted) return;
      final locale = Localizations.localeOf(context);
      final locService = ref.read(locationServiceProvider);
      final existingFix =
          locService.lastGpsResolution ?? locService.lastResolution;
      ref.read(assistantControllerProvider.notifier).configureContext(
            modeKey: widget.modeKey,
            localeCode: locale.languageCode,
            localityLabel: widget.localityLabel ?? existingFix?.localityLabel,
            latitude: existingFix?.position.latitude,
            longitude: existingFix?.position.longitude,
            scopedListingId: widget.scopedListingId,
            scopedListingTitle: widget.scopedListingTitle,
            replaceScope: true,
          );
      if (existingFix == null) {
        unawaited(() async {
          try {
            final fresh = await locService.acquireCurrentFix();
            if (!mounted) return;
            ref.read(assistantControllerProvider.notifier).configureContext(
                  latitude: fresh.position.latitude,
                  longitude: fresh.position.longitude,
                  localityLabel: widget.localityLabel ?? fresh.localityLabel,
                );
          } on Object {
            // Gracefully keep default/manual context if GPS is unavailable.
          }
        }());
      }
      final initial = widget.initialPrompt?.trim();
      if (initial != null && initial.isNotEmpty) {
        unawaited(ref.read(assistantControllerProvider.notifier).sendMessage(initial));
      }
    });
  }

  void _showMemoryDialog(BuildContext context, String summary) {
    unawaited(
      showDialog<void>(
        context: context,
        builder: (dialogContext) {
          return AlertDialog(
            title: const Row(
              children: <Widget>[
                Icon(Icons.auto_awesome_rounded, size: 20),
                SizedBox(width: SellOxSpacing.sm),
                Text('Active chat memory'),
              ],
            ),
            content: SingleChildScrollView(
              child: Text(summary),
            ),
            actions: <Widget>[
              TextButton(
                onPressed: () => Navigator.of(dialogContext).pop(),
                child: const Text('Close'),
              ),
            ],
          );
        },
      ),
    );
  }

  @override
  void dispose() {
    _inputController.dispose();
    _scrollController.dispose();
    super.dispose();
  }

  void _sendPrompt(String text) {
    final trimmed = text.trim();
    if (trimmed.isEmpty) return;
    _inputController.clear();
    unawaited(
      () async {
        final ok = await ByoAiGate.ensureConfigured(
          context,
          ref,
          featureName: 'Ask AI',
        );
        if (!ok || !mounted) return;
        await ref.read(assistantControllerProvider.notifier).sendMessage(trimmed);
        Future<void>.delayed(const Duration(milliseconds: 80), () {
          if (_scrollController.hasClients) {
            unawaited(
              _scrollController.animateTo(
                _scrollController.position.maxScrollExtent,
                duration: SellOxDurations.microTap,
                curve: Curves.easeOut,
              ),
            );
          }
        });
      }(),
    );
  }

  @override
  Widget build(BuildContext context) {
    final locale = Localizations.localeOf(context);
    final isMl = locale.languageCode == 'ml';
    final s = AssistantStrings.of(isMl);
    final modeTheme = SellOxModeThemeExtension.of(context);
    final isDark = Theme.of(context).brightness == Brightness.dark;
    final state = ref.watch(assistantControllerProvider);
    ref.listen<String?>(
      assistantControllerProvider.select((s) => s.pendingNavigationRoute),
      (prev, next) {
        if (next == null || next.isEmpty || !mounted) return;
        ref
            .read(assistantControllerProvider.notifier)
            .clearPendingNavigation();
        final isTabRoot = const <String>{
          RoutePaths.explore,
          RoutePaths.browse,
          RoutePaths.sell,
          RoutePaths.deals,
          RoutePaths.me,
        }.contains(next);
        if (isTabRoot) {
          context.go(next);
        } else {
          unawaited(context.push(next));
        }
      },
    );
    final byoConnected =
        ref.watch(byoAiConfigProvider).valueOrNull?.isConnected ?? false;
    final mcpConnected = ref
        .watch(aiConnectControllerProvider)
        .activeTokens
        .isNotEmpty;
    final showSetupBanner = !byoConnected && !mcpConnected;

    final chips = state.hasListingScope
        ? AssistantPromptChip.forListing(
            state.scopedListingTitle,
            modeKey: state.modeKey,
          )
        : AssistantPromptChip.generalDefaults;

    return Scaffold(
      appBar: AppBar(
        title: Text(s.appBarTitle),
        actions: <Widget>[
          IconButton(
            tooltip: 'Chat history',
            icon: const Icon(Icons.history_rounded),
            onPressed: () => unawaited(AssistantSessionsSheet.show(context)),
          ),
          IconButton(
            tooltip: 'New chat',
            icon: const Icon(Icons.add_comment_outlined),
            onPressed: () => unawaited(
              ref.read(assistantControllerProvider.notifier).startNewChat(),
            ),
          ),
        ],
      ),
      body: SafeArea(
        child: Column(
          children: <Widget>[
            // Context chips: mode, locale, location, scoped listing, memory
            _ContextStrip(
              state: state,
              strings: s,
              modeTheme: modeTheme,
              onClearListing: () => unawaited(
                ref
                    .read(assistantControllerProvider.notifier)
                    .clearListingScope(),
              ),
              onTapMemory: state.rollingSummary != null &&
                      state.rollingSummary!.trim().isNotEmpty
                  ? () => _showMemoryDialog(context, state.rollingSummary!)
                  : null,
            ),
            if (showSetupBanner)
              ByoAiNotConfiguredBanner(
                onConnectByoAi: () => context.push(RoutePaths.meSettings),
                onConnectMcp: () => context.push(RoutePaths.meAi),
              ),
            if (state.errorMessage != null)
              _ErrorBanner(
                message: state.errorMessage!,
                isDark: isDark,
                modeTheme: modeTheme,
              ),
            Expanded(
              child: state.messages.isEmpty
                  ? _EmptyState(
                      strings: s,
                      chips: chips,
                      isMl: isMl,
                      modeTheme: modeTheme,
                      onChipTap: _sendPrompt,
                    )
                  : ListView.builder(
                      controller: _scrollController,
                      padding: const EdgeInsets.symmetric(
                        horizontal: SellOxSpacing.lg,
                        vertical: SellOxSpacing.md,
                      ),
                      itemCount: state.messages.length,
                      itemBuilder: (context, index) {
                        final message = state.messages[index];
                        return _MessageBubble(
                          message: message,
                          strings: s,
                          locale: locale,
                          isMl: isMl,
                          isDark: isDark,
                          modeTheme: modeTheme,
                          onOpenListing: widget.onOpenListing,
                          onResolveHitl: (confirm, approve) => ref
                              .read(assistantControllerProvider.notifier)
                              .resolveHitlAction(
                                agentActionId: confirm.agentActionId,
                                approve: approve,
                                payloadDigest: confirm.payloadDigest,
                              ),
                        );
                      },
                    ),
            ),
            if (state.messages.isNotEmpty && state.hasListingScope)
              _CompactPromptChipStrip(
                chips: chips,
                isMl: isMl,
                onChipTap: state.isStreaming ? null : _sendPrompt,
              ),
            _ComposerBar(
              controller: _inputController,
              strings: s,
              isStreaming: state.isStreaming,
              modeTheme: modeTheme,
              onSend: () => _sendPrompt(_inputController.text),
              onCancel: () =>
                  ref.read(assistantControllerProvider.notifier).cancelStream(),
            ),
          ],
        ),
      ),
    );
  }
}

class _ContextStrip extends StatelessWidget {
  const _ContextStrip({
    required this.state,
    required this.strings,
    required this.modeTheme,
    required this.onClearListing,
    this.onTapMemory,
  });

  final AssistantState state;
  final AssistantStrings strings;
  final SellOxModeThemeExtension modeTheme;
  final VoidCallback onClearListing;
  final VoidCallback? onTapMemory;

  @override
  Widget build(BuildContext context) {
    final hasMemory = state.rollingSummary != null &&
        state.rollingSummary!.trim().isNotEmpty;
    return Container(
      width: double.infinity,
      padding: const EdgeInsets.symmetric(
        horizontal: SellOxSpacing.lg,
        vertical: SellOxSpacing.sm,
      ),
      decoration: BoxDecoration(
        color: modeTheme.surfaceMuted,
        border: Border(bottom: BorderSide(color: modeTheme.borderSubtle)),
      ),
      child: Wrap(
        spacing: SellOxSpacing.sm,
        runSpacing: SellOxSpacing.xs,
        crossAxisAlignment: WrapCrossAlignment.center,
        children: <Widget>[
          _ContextPill(
            icon: Icons.layers_outlined,
            label: state.modeKey.toUpperCase(),
            modeTheme: modeTheme,
          ),
          _ContextPill(
            icon: Icons.translate_rounded,
            label: state.localeCode.toUpperCase(),
            modeTheme: modeTheme,
          ),
          if (state.localityLabel != null && state.localityLabel!.isNotEmpty)
            _ContextPill(
              icon: Icons.location_on_outlined,
              label: state.localityLabel!,
              modeTheme: modeTheme,
            ),
          if (hasMemory)
            InkWell(
              borderRadius: BorderRadius.circular(SellOxRadius.pill),
              onTap: onTapMemory,
              child: Container(
                padding: const EdgeInsets.symmetric(
                  horizontal: SellOxSpacing.sm,
                  vertical: SellOxSpacing.xs,
                ),
                decoration: BoxDecoration(
                  color: modeTheme.primarySoft,
                  borderRadius: BorderRadius.circular(SellOxRadius.pill),
                  border: Border.all(
                    color: modeTheme.primary.withValues(alpha: 0.35),
                  ),
                ),
                child: Row(
                  mainAxisSize: MainAxisSize.min,
                  children: <Widget>[
                    Icon(
                      Icons.auto_awesome_rounded,
                      size: 14,
                      color: modeTheme.primary,
                    ),
                    const SizedBox(width: SellOxSpacing.xs),
                    Text(
                      'Memory active',
                      style: modeTheme.typography.badge.copyWith(
                        color: modeTheme.badgeText,
                      ),
                    ),
                  ],
                ),
              ),
            ),
          if (state.hasListingScope)
            InputChip(
              avatar: Icon(
                Icons.sell_outlined,
                size: 16,
                color: modeTheme.primary,
              ),
              label: Text(
                '${strings.listingContextPrefix} ${state.scopedListingTitle ?? state.scopedListingId}',
                overflow: TextOverflow.ellipsis,
              ),
              onDeleted: onClearListing,
              deleteButtonTooltipMessage: strings.clearScope,
            ),
        ],
      ),
    );
  }
}

class _ContextPill extends StatelessWidget {
  const _ContextPill({
    required this.icon,
    required this.label,
    required this.modeTheme,
  });

  final IconData icon;
  final String label;
  final SellOxModeThemeExtension modeTheme;

  @override
  Widget build(BuildContext context) {
    return Container(
      padding: const EdgeInsets.symmetric(
        horizontal: SellOxSpacing.sm,
        vertical: SellOxSpacing.xs,
      ),
      decoration: BoxDecoration(
        color: modeTheme.surface,
        borderRadius: BorderRadius.circular(SellOxRadius.pill),
        border: Border.all(color: modeTheme.borderSubtle),
      ),
      child: Row(
        mainAxisSize: MainAxisSize.min,
        children: <Widget>[
          Icon(icon, size: 14, color: modeTheme.inkSecondary),
          const SizedBox(width: SellOxSpacing.xs),
          Text(
            label,
            style: modeTheme.typography.badge.copyWith(
              color: modeTheme.inkSecondary,
            ),
          ),
        ],
      ),
    );
  }
}

class _EmptyState extends StatelessWidget {
  const _EmptyState({
    required this.strings,
    required this.chips,
    required this.isMl,
    required this.modeTheme,
    required this.onChipTap,
  });

  final AssistantStrings strings;
  final List<AssistantPromptChip> chips;
  final bool isMl;
  final SellOxModeThemeExtension modeTheme;
  final ValueChanged<String> onChipTap;

  @override
  Widget build(BuildContext context) {
    return ListView(
      padding: const EdgeInsets.all(SellOxSpacing.lg),
      children: <Widget>[
        Container(
          padding: const EdgeInsets.all(SellOxSpacing.lg),
          decoration: BoxDecoration(
            color: modeTheme.primarySoft,
            borderRadius: BorderRadius.circular(SellOxRadius.lg),
            border: Border.all(color: modeTheme.primary.withValues(alpha: 0.25)),
          ),
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: <Widget>[
              Row(
                children: <Widget>[
                  Icon(Icons.auto_awesome_rounded, color: modeTheme.primary),
                  const SizedBox(width: SellOxSpacing.sm),
                  Expanded(
                    child: Text(
                      strings.askAiTitle,
                      style: modeTheme.typography.h2
                          .copyWith(color: modeTheme.badgeText),
                    ),
                  ),
                ],
              ),
              const SizedBox(height: SellOxSpacing.xs),
              Text(
                strings.askAiSubtitle,
                style: modeTheme.typography.bodySm
                    .copyWith(color: modeTheme.inkSecondary),
              ),
            ],
          ),
        ),
        const SizedBox(height: SellOxSpacing.lg),
        Wrap(
          spacing: SellOxSpacing.sm,
          runSpacing: SellOxSpacing.sm,
          children: chips.map((chip) {
            return ActionChip(
              avatar: Icon(
                Icons.chat_bubble_outline_rounded,
                size: 16,
                color: modeTheme.primary,
              ),
              label: Text(chip.label(isMl)),
              onPressed: () => onChipTap(chip.prompt(isMl)),
            );
          }).toList(growable: false),
        ),
      ],
    );
  }
}

class _CompactPromptChipStrip extends StatelessWidget {
  const _CompactPromptChipStrip({
    required this.chips,
    required this.isMl,
    required this.onChipTap,
  });

  final List<AssistantPromptChip> chips;
  final bool isMl;
  final ValueChanged<String>? onChipTap;

  @override
  Widget build(BuildContext context) {
    return SingleChildScrollView(
      scrollDirection: Axis.horizontal,
      padding: const EdgeInsets.symmetric(
        horizontal: SellOxSpacing.lg,
        vertical: SellOxSpacing.xs,
      ),
      child: Row(
        children: chips.map((chip) {
          return Padding(
            padding: const EdgeInsets.only(right: SellOxSpacing.sm),
            child: ActionChip(
              label: Text(chip.label(isMl)),
              onPressed: onChipTap == null ? null : () => onChipTap!(chip.prompt(isMl)),
            ),
          );
        }).toList(growable: false),
      ),
    );
  }
}

class _MessageBubble extends StatelessWidget {
  const _MessageBubble({
    required this.message,
    required this.strings,
    required this.locale,
    required this.isMl,
    required this.isDark,
    required this.modeTheme,
    required this.onOpenListing,
    required this.onResolveHitl,
  });

  final AssistantMessage message;
  final AssistantStrings strings;
  final Locale locale;
  final bool isMl;
  final bool isDark;
  final SellOxModeThemeExtension modeTheme;
  final ValueChanged<String>? onOpenListing;
  final void Function(AssistantHitlConfirm confirm, bool approve) onResolveHitl;

  @override
  Widget build(BuildContext context) {
    final isUser = message.role == AssistantMessageRole.user;

    return Padding(
      padding: const EdgeInsets.only(bottom: SellOxSpacing.md),
      child: Column(
        crossAxisAlignment:
            isUser ? CrossAxisAlignment.end : CrossAxisAlignment.start,
        children: <Widget>[
          if (!isUser && message.toolCalls.isNotEmpty)
            Padding(
              padding: const EdgeInsets.only(bottom: SellOxSpacing.xs),
              child: Wrap(
                spacing: SellOxSpacing.xs,
                runSpacing: SellOxSpacing.xs,
                children: message.toolCalls
                    .map(
                      (tc) => _ToolCallChip(
                        toolCall: tc,
                        strings: strings,
                        isDark: isDark,
                        modeTheme: modeTheme,
                      ),
                    )
                    .toList(growable: false),
              ),
            ),
          if (message.text.isNotEmpty || message.isStreaming)
            ConstrainedBox(
              constraints: const BoxConstraints(maxWidth: 520),
              child: Container(
                padding: const EdgeInsets.all(SellOxSpacing.md),
                decoration: BoxDecoration(
                  color: isUser ? modeTheme.primary : modeTheme.surface,
                  borderRadius: BorderRadius.circular(SellOxRadius.md),
                  border: isUser
                      ? null
                      : Border.all(color: modeTheme.borderSubtle),
                ),
                child: isUser || message.text.isEmpty
                    ? Text(
                        message.text.isEmpty ? strings.streaming : message.text,
                        style: modeTheme.typography.body.copyWith(
                          color: isUser ? Colors.white : modeTheme.inkPrimary,
                        ),
                      )
                    : _FormattedAssistantText(
                        text: message.text,
                        baseStyle: modeTheme.typography.body.copyWith(
                          color: modeTheme.inkPrimary,
                        ),
                      ),
              ),
            ),
          if (!isUser && message.listings.isNotEmpty) ...<Widget>[
            const SizedBox(height: SellOxSpacing.sm),
            SingleChildScrollView(
              scrollDirection: Axis.horizontal,
              child: Row(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: message.listings
                    .map(
                      (listing) => Padding(
                        padding: const EdgeInsets.only(right: SellOxSpacing.sm),
                        child: _MiniListingCard(
                          listing: listing,
                          locale: locale,
                          strings: strings,
                          modeTheme: modeTheme,
                          onTap: onOpenListing == null
                              ? null
                              : () => onOpenListing!(listing.id),
                        ),
                      ),
                    )
                    .toList(growable: false),
              ),
            ),
          ],
          if (!isUser && message.hitlConfirms.isNotEmpty) ...<Widget>[
            const SizedBox(height: SellOxSpacing.sm),
            ...message.hitlConfirms.map(
              (confirm) => Padding(
                padding: const EdgeInsets.only(bottom: SellOxSpacing.sm),
                child: _InlineHitlCard(
                  confirm: confirm,
                  strings: strings,
                  isDark: isDark,
                  modeTheme: modeTheme,
                  onApprove: () => onResolveHitl(confirm, true),
                  onReject: () => onResolveHitl(confirm, false),
                ),
              ),
            ),
          ],
          if (message.errorMessage != null) ...<Widget>[
            const SizedBox(height: SellOxSpacing.xs),
            Text(
              message.errorMessage!,
              style: modeTheme.typography.caption.copyWith(
                color: isDark
                    ? SellOxColors.dangerRedTextDark
                    : SellOxColors.dangerRedTextLight,
              ),
            ),
          ],
        ],
      ),
    );
  }
}

class _FormattedAssistantText extends StatelessWidget {
  const _FormattedAssistantText({
    required this.text,
    required this.baseStyle,
  });

  final String text;
  final TextStyle baseStyle;

  @override
  Widget build(BuildContext context) {
    // Normalize markdown headings ("### "), dividers ("---"), and bullets ("* " / "- ")
    final normalizedLines = text
        .split('\n')
        .where((line) => !RegExp(r'^\s*-{3,}\s*$').hasMatch(line))
        .map((line) {
          final headingMatch = RegExp(r'^#{1,6}\s+(.*)$').firstMatch(line);
          if (headingMatch != null) {
            return '**${headingMatch.group(1)}**';
          }
          final bulletMatch = RegExp(r'^(\s*)[*-]\s+(.*)$').firstMatch(line);
          if (bulletMatch != null) {
            return '${bulletMatch.group(1)}• ${bulletMatch.group(2)}';
          }
          return line;
        })
        .join('\n')
        .replaceAll('`', '');

    final spans = <TextSpan>[];
    final pattern = RegExp(r'\*\*(.+?)\*\*|\*([^*\n]+?)\*');
    var cursor = 0;

    for (final match in pattern.allMatches(normalizedLines)) {
      if (match.start > cursor) {
        spans.add(
          TextSpan(text: normalizedLines.substring(cursor, match.start)),
        );
      }
      final boldText = match.group(1);
      final italicText = match.group(2);
      if (boldText != null) {
        spans.add(
          TextSpan(
            text: boldText,
            style: const TextStyle(fontWeight: FontWeight.w700),
          ),
        );
      } else if (italicText != null) {
        spans.add(
          TextSpan(
            text: italicText,
            style: const TextStyle(fontStyle: FontStyle.italic),
          ),
        );
      }
      cursor = match.end;
    }
    if (cursor < normalizedLines.length) {
      spans.add(TextSpan(text: normalizedLines.substring(cursor)));
    }

    return SelectableText.rich(
      TextSpan(style: baseStyle, children: spans),
    );
  }
}

class _ToolCallChip extends StatelessWidget {
  const _ToolCallChip({
    required this.toolCall,
    required this.strings,
    required this.isDark,
    required this.modeTheme,
  });

  final AssistantToolCall toolCall;
  final AssistantStrings strings;
  final bool isDark;
  final SellOxModeThemeExtension modeTheme;

  @override
  Widget build(BuildContext context) {
    final (icon, color, statusText) = switch (toolCall.status) {
      AssistantToolCallStatus.started => (
          Icons.sync_rounded,
          modeTheme.primary,
          strings.toolRunning,
        ),
      AssistantToolCallStatus.succeeded => (
          Icons.check_circle_outline_rounded,
          isDark ? SellOxColors.verifiedGreenTextDark : SellOxColors.verifiedGreen,
          strings.toolDone,
        ),
      AssistantToolCallStatus.failed => (
          Icons.error_outline_rounded,
          isDark ? SellOxColors.dangerRedTextDark : SellOxColors.dangerRed,
          strings.toolFailed,
        ),
    };

    return Container(
      padding: const EdgeInsets.symmetric(
        horizontal: SellOxSpacing.sm,
        vertical: SellOxSpacing.xs,
      ),
      decoration: BoxDecoration(
        color: modeTheme.surfaceMuted,
        borderRadius: BorderRadius.circular(SellOxRadius.pill),
        border: Border.all(color: modeTheme.borderSubtle),
      ),
      child: Row(
        mainAxisSize: MainAxisSize.min,
        children: <Widget>[
          Icon(icon, size: 14, color: color),
          const SizedBox(width: SellOxSpacing.xs),
          Text(
            '${toolCall.tool} · $statusText',
            style: modeTheme.typography.mono.copyWith(fontSize: 11),
          ),
        ],
      ),
    );
  }
}

class _MiniListingCard extends StatelessWidget {
  const _MiniListingCard({
    required this.listing,
    required this.locale,
    required this.strings,
    required this.modeTheme,
    this.onTap,
  });

  final AssistantMiniListing listing;
  final Locale locale;
  final AssistantStrings strings;
  final SellOxModeThemeExtension modeTheme;
  final VoidCallback? onTap;

  @override
  Widget build(BuildContext context) {
    final priceText = InrFormatter.formatListingPrice(
      listing.priceInr,
      listingType: listing.listingType,
      locale: locale,
      compact: true,
    );

    return SizedBox(
      width: 220,
      child: Card(
        margin: EdgeInsets.zero,
        child: InkWell(
          borderRadius: BorderRadius.circular(SellOxRadius.md),
          onTap: onTap,
          child: Padding(
            padding: const EdgeInsets.all(SellOxSpacing.md),
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: <Widget>[
                Text(
                  listing.title,
                  maxLines: 2,
                  overflow: TextOverflow.ellipsis,
                  style: modeTheme.typography.title,
                ),
                const SizedBox(height: SellOxSpacing.xs),
                Text(
                  priceText,
                  style: modeTheme.typography.priceHero.copyWith(fontSize: 18),
                ),
                if (listing.locality != null && listing.locality!.isNotEmpty) ...<Widget>[
                  const SizedBox(height: SellOxSpacing.xs),
                  Text(
                    listing.locality!,
                    maxLines: 1,
                    overflow: TextOverflow.ellipsis,
                    style: modeTheme.typography.caption,
                  ),
                ],
                const SizedBox(height: SellOxSpacing.sm),
                SxFairPriceBadge.fromWire(
                  listing.priceVerdict,
                  deltaPct: listing.deltaPct,
                  compact: true,
                  locale: locale,
                ),
              ],
            ),
          ),
        ),
      ),
    );
  }
}

class _InlineHitlCard extends StatelessWidget {
  const _InlineHitlCard({
    required this.confirm,
    required this.strings,
    required this.isDark,
    required this.modeTheme,
    required this.onApprove,
    required this.onReject,
  });

  final AssistantHitlConfirm confirm;
  final AssistantStrings strings;
  final bool isDark;
  final SellOxModeThemeExtension modeTheme;
  final VoidCallback onApprove;
  final VoidCallback onReject;

  @override
  Widget build(BuildContext context) {
    final bg = isDark
        ? SellOxColors.cautionAmberSoftDark
        : SellOxColors.cautionAmberSoftLight;
    final fg = isDark
        ? SellOxColors.cautionAmberTextDark
        : SellOxColors.cautionAmberTextLight;

    final kindLabel = switch (confirm.kind.toLowerCase()) {
      'send_offer' => strings.sendOfferLabel,
      'ask_seller_question' => strings.askSellerLabel,
      'send_enquiry' => 'Send Seller Enquiry',
      'archive_deals' => 'Archive Deals',
      'redeem_free_boost' => 'Activate 5-Day Free Boost',
      'schedule_visit' => 'Schedule Visit',
      'manage_my_listing' => 'Manage Listing',
      'draft_listing' => 'Create Draft Listing',
      'respond_offer' => 'Respond to Offer',
      'ask_public_question' => 'Post Public Question',
      _ => confirm.kind,
    };

    return Container(
      constraints: const BoxConstraints(maxWidth: 460),
      padding: const EdgeInsets.all(SellOxSpacing.md),
      decoration: BoxDecoration(
        color: bg,
        borderRadius: BorderRadius.circular(SellOxRadius.md),
        border: Border.all(color: SellOxColors.cautionAmber.withValues(alpha: 0.6)),
      ),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.stretch,
        children: <Widget>[
          Row(
            children: <Widget>[
              Icon(Icons.shield_outlined, size: 18, color: fg),
              const SizedBox(width: SellOxSpacing.xs),
              Expanded(
                child: Text(
                  '${strings.approvalRequired} · $kindLabel',
                  style: modeTheme.typography.title.copyWith(color: fg),
                ),
              ),
            ],
          ),
          const SizedBox(height: SellOxSpacing.xs),
          Text(
            confirm.summary,
            style: modeTheme.typography.bodySm.copyWith(color: fg),
          ),
          if (confirm.payloadDigest.isNotEmpty) ...<Widget>[
            const SizedBox(height: SellOxSpacing.xs),
            Text(
              'SHA-256: ${confirm.shortDigest}',
              style: modeTheme.typography.mono.copyWith(fontSize: 11, color: fg),
            ),
          ],
          const SizedBox(height: SellOxSpacing.sm),
          if (confirm.status == AssistantHitlCardStatus.pending)
            Wrap(
              spacing: SellOxSpacing.sm,
              runSpacing: SellOxSpacing.sm,
              alignment: WrapAlignment.end,
              children: <Widget>[
                OutlinedButton(
                  style: OutlinedButton.styleFrom(
                    minimumSize: const Size(96, SellOxSpacing.touchMin),
                    foregroundColor: fg,
                    side: BorderSide(color: fg.withValues(alpha: 0.6)),
                  ),
                  onPressed: onReject,
                  child: Text(strings.reject),
                ),
                FilledButton(
                  style: FilledButton.styleFrom(
                    minimumSize: const Size(112, SellOxSpacing.touchMin),
                    backgroundColor: modeTheme.primary,
                  ),
                  onPressed: onApprove,
                  child: Text(strings.approve),
                ),
              ],
            )
          else if (confirm.status == AssistantHitlCardStatus.expired)
            Container(
              padding: const EdgeInsets.symmetric(
                horizontal: SellOxSpacing.sm,
                vertical: SellOxSpacing.xs,
              ),
              decoration: BoxDecoration(
                color: modeTheme.surfaceMuted,
                borderRadius: BorderRadius.circular(SellOxRadius.pill),
                border: Border.all(color: modeTheme.borderSubtle),
              ),
              child: Row(
                mainAxisSize: MainAxisSize.min,
                children: <Widget>[
                  Icon(
                    Icons.schedule_rounded,
                    size: 14,
                    color: modeTheme.inkSecondary,
                  ),
                  const SizedBox(width: SellOxSpacing.xs),
                  Flexible(
                    child: Text(
                      'Session expired — ask again to retry',
                      style: modeTheme.typography.badge.copyWith(
                        color: modeTheme.inkSecondary,
                      ),
                    ),
                  ),
                ],
              ),
            )
          else
            Text(
              confirm.status == AssistantHitlCardStatus.approved
                  ? strings.approved
                  : confirm.status == AssistantHitlCardStatus.rejected
                      ? strings.rejected
                      : (confirm.errorMessage ?? strings.toolFailed),
              style: modeTheme.typography.badge.copyWith(color: fg),
            ),
        ],
      ),
    );
  }
}

class _ErrorBanner extends StatelessWidget {
  const _ErrorBanner({
    required this.message,
    required this.isDark,
    required this.modeTheme,
  });

  final String message;
  final bool isDark;
  final SellOxModeThemeExtension modeTheme;

  @override
  Widget build(BuildContext context) {
    final bg = isDark
        ? SellOxColors.dangerRedSoftDark
        : SellOxColors.dangerRedSoftLight;
    final fg = isDark
        ? SellOxColors.dangerRedTextDark
        : SellOxColors.dangerRedTextLight;

    return Container(
      width: double.infinity,
      padding: const EdgeInsets.symmetric(
        horizontal: SellOxSpacing.lg,
        vertical: SellOxSpacing.sm,
      ),
      color: bg,
      child: Row(
        children: <Widget>[
          Icon(Icons.error_outline_rounded, size: 18, color: fg),
          const SizedBox(width: SellOxSpacing.sm),
          Expanded(
            child: Text(
              message,
              style: modeTheme.typography.bodySm.copyWith(color: fg),
            ),
          ),
        ],
      ),
    );
  }
}

class _ComposerBar extends StatelessWidget {
  const _ComposerBar({
    required this.controller,
    required this.strings,
    required this.isStreaming,
    required this.modeTheme,
    required this.onSend,
    required this.onCancel,
  });

  final TextEditingController controller;
  final AssistantStrings strings;
  final bool isStreaming;
  final SellOxModeThemeExtension modeTheme;
  final VoidCallback onSend;
  final VoidCallback onCancel;

  @override
  Widget build(BuildContext context) {
    return Container(
      padding: const EdgeInsets.all(SellOxSpacing.sm),
      decoration: BoxDecoration(
        color: modeTheme.surface,
        border: Border(top: BorderSide(color: modeTheme.borderSubtle)),
      ),
      child: Row(
        children: <Widget>[
          Expanded(
            child: TextField(
              key: AssistantScreen.composerFieldKey,
              controller: controller,
              minLines: 1,
              maxLines: 3,
              textInputAction: TextInputAction.send,
              onSubmitted: (_) => onSend(),
              decoration: InputDecoration(
                hintText: strings.composerHint,
                border: OutlineInputBorder(
                  borderRadius: BorderRadius.circular(SellOxRadius.md),
                ),
                contentPadding: const EdgeInsets.symmetric(
                  horizontal: SellOxSpacing.md,
                  vertical: SellOxSpacing.sm,
                ),
              ),
            ),
          ),
          const SizedBox(width: SellOxSpacing.sm),
          SizedBox(
            width: SellOxSpacing.touchMin,
            height: SellOxSpacing.touchMin,
            child: IconButton.filled(
              key: AssistantScreen.sendButtonKey,
              tooltip: isStreaming ? strings.stop : strings.send,
              onPressed: isStreaming ? onCancel : onSend,
              icon: Icon(
                isStreaming ? Icons.stop_rounded : Icons.send_rounded,
              ),
            ),
          ),
        ],
      ),
    );
  }
}
