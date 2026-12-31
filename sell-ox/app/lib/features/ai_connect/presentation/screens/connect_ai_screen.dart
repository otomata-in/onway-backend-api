import 'dart:async';

import 'package:flutter/material.dart';
import 'package:flutter/services.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:sellox/core/api/dio_providers.dart';
import 'package:sellox/core/api/endpoints.dart';
import 'package:sellox/core/l10n/generated/app_localizations.dart';
import 'package:sellox/core/theme/sellox_colors.dart';
import 'package:sellox/core/theme/sellox_mode_theme_extension.dart';
import 'package:sellox/core/utils/ist_date_formatter.dart';
import 'package:sellox/core/widgets/sx_loading_mark.dart';
import 'package:sellox/core/widgets/sx_offline_banner.dart';
import 'package:sellox/features/ai_connect/ai_connect_p3_exports.dart';
import 'package:sellox/features/ai_connect/application/ai_connect_controller.dart';
import 'package:sellox/features/ai_connect/domain/ai_connect_models.dart';
import 'package:sellox/features/ai_connect/presentation/ai_connect_strings.dart';
import 'package:sellox/features/ai_connect/presentation/widgets/ai_connect_p2_widgets.dart';

/// Connect Your AI screen (`/me/ai`, `09 §9`).
class ConnectAiScreen extends ConsumerStatefulWidget {
  const ConnectAiScreen({
    super.key,
    this.isOffline = false,
  });

  static const Key generatePatButtonKey =
      ValueKey<String>('ai_connect_generate_pat_btn');
  static const Key showOnceBannerKey =
      ValueKey<String>('ai_connect_show_once_banner');
  static const Key revokeAllButtonKey =
      ValueKey<String>('ai_connect_revoke_all_btn');

  final bool isOffline;

  @override
  ConsumerState<ConnectAiScreen> createState() => _ConnectAiScreenState();
}

class _ConnectAiScreenState extends ConsumerState<ConnectAiScreen> {
  List<ConnectedOauthClientDto> _oauthClients = const <ConnectedOauthClientDto>[];
  McpClientApprovalRule _approvalRule = McpClientApprovalRule.alwaysAsk;
  bool _isSavingPolicy = false;

  @override
  void initState() {
    super.initState();
    Future<void>.microtask(() {
      if (mounted) {
        unawaited(ref.read(aiConnectControllerProvider.notifier).loadAll());
        unawaited(_loadOauthClients());
      }
    });
  }

  Future<void> _loadOauthClients() async {
    try {
      final resp =
          await ref.read(apiDioProvider).get<Object?>(Endpoints.meMcpClients);
      final raw = resp.data;
      Object? listObj = raw;
      if (raw is Map<Object?, Object?>) {
        final d = raw['data'];
        if (d is List<Object?>) {
          listObj = d;
        } else if (d is Map<Object?, Object?>) {
          listObj = d['items'] ?? d['clients'] ?? d['policies'];
        } else {
          listObj = raw['items'] ?? raw['clients'] ?? raw['policies'];
        }
      }
      if (listObj is List<Object?> && mounted) {
        final parsed = listObj
            .whereType<Map<Object?, Object?>>()
            .map((item) {
              final m = Map<String, Object?>.from(item);
              final scopesRaw = m['scopes'] ?? m['grantedScopes'];
              final scopes = scopesRaw is List<Object?>
                  ? scopesRaw.map((e) => e.toString()).toList(growable: false)
                  : const <String>['listings:read'];
              final ruleRaw = m['defaultRule']?.toString().toUpperCase();
              if (ruleRaw == 'ALLOW_LOW_RISK') {
                _approvalRule = McpClientApprovalRule.allowLowRisk;
              } else if (ruleRaw == 'NEVER_ALLOW') {
                _approvalRule = McpClientApprovalRule.neverAllow;
              }
              return ConnectedOauthClientDto(
                clientId: (m['clientId'] ?? m['id'] ?? 'client').toString(),
                clientName:
                    (m['clientName'] ?? m['name'] ?? 'MCP Client').toString(),
                scopes: scopes,
                connectedAt: DateTime.tryParse(
                      (m['connectedAt'] ?? m['updatedAt'] ?? '').toString(),
                    ) ??
                    DateTime.now().toUtc(),
                redirectOrigin: m['redirectOrigin']?.toString(),
              );
            })
            .toList(growable: false);
        setState(() => _oauthClients = parsed);
      }
    } on Object {
      // Optional Phase 2/3 client list; keep empty state when offline.
    }
  }

  Future<void> _disconnectOauthClient(String clientId) async {
    try {
      await ref
          .read(apiDioProvider)
          .delete<Object?>(Endpoints.meMcpClient(clientId));
    } on Object {
      // Remove optimistically even if offline.
    }
    if (!mounted) return;
    setState(() {
      _oauthClients = _oauthClients
          .where((c) => c.clientId != clientId)
          .toList(growable: false);
    });
  }

  Future<void> _updateApprovalPolicy(
    String clientId,
    McpClientApprovalRule nextRule,
  ) async {
    setState(() {
      _approvalRule = nextRule;
      _isSavingPolicy = true;
    });
    try {
      await ref.read(apiDioProvider).put<Object?>(
        Endpoints.meMcpClientPolicy(clientId),
        data: <String, Object?>{'defaultRule': nextRule.wireValue},
      );
    } on Object {
      // Persist local rule selection gracefully when offline.
    }
    if (mounted) {
      setState(() => _isSavingPolicy = false);
    }
  }

  @override
  void dispose() {
    // Wipe show-once plaintext token from RAM when leaving `/me/ai` (`09 §9.7`).
    try {
      ref.read(newlyMintedPatProvider.notifier).state = null;
    } on Object {
      // Container may already be disposed in tests.
    }
    super.dispose();
  }

  Future<void> _copyText(String text, AiConnectStrings s) async {
    await Clipboard.setData(ClipboardData(text: text));
    if (!mounted) return;
    ScaffoldMessenger.of(context)
          ..hideCurrentSnackBar()
          ..clearSnackBars()
          ..showSnackBar(
      SnackBar(content: Text(s.copiedToast)),
    );
  }

  Future<void> _openCreatePatSheet(AiConnectStrings s) async {
    final writesEnabled =
        ref.read(aiConnectControllerProvider).status.writesEnabled;
    final result = await showModalBottomSheet<({
      String name,
      List<String> scopes,
      int expiresInDays,
    })>(
      context: context,
      isScrollControlled: true,
      builder: (_) => _CreatePatSheet(
        strings: s,
        writesEnabled: writesEnabled,
      ),
    );
    if (result == null || !mounted) return;
    await ref.read(aiConnectControllerProvider.notifier).createPat(
          name: result.name,
          scopes: result.scopes,
          expiresInDays: result.expiresInDays,
        );
  }

  Future<void> _confirmRevokeAll(AiConnectStrings s) async {
    final confirmed = await showDialog<bool>(
      context: context,
      builder: (ctx) => AlertDialog(
        title: Text(s.revokeAllConfirmTitle),
        content: Text(s.revokeAllConfirmBody),
        actions: <Widget>[
          TextButton(
            onPressed: () => Navigator.of(ctx).pop(false),
            child: Text(s.cancel),
          ),
          FilledButton(
            style: FilledButton.styleFrom(
              backgroundColor: SellOxColors.dangerRed,
            ),
            onPressed: () => Navigator.of(ctx).pop(true),
            child: Text(s.confirm),
          ),
        ],
      ),
    );
    if (confirmed == true && mounted) {
      await ref.read(aiConnectControllerProvider.notifier).revokeAllPats();
    }
  }

  @override
  Widget build(BuildContext context) {
    final locale = Localizations.localeOf(context);
    final s = AiConnectStrings.of(AppLocalizations.of(context));
    final modeTheme = SellOxModeThemeExtension.of(context);
    final isDark = Theme.of(context).brightness == Brightness.dark;
    final state = ref.watch(aiConnectControllerProvider);
    final rawToken = ref.watch(newlyMintedPatProvider);
    final selectedClient = ref.watch(selectedSnippetClientProvider);

    final snippetText = McpClientConfigSnippetBuilder.build(
      client: selectedClient,
      endpointUrl: state.status.endpointUrl,
      rawToken: rawToken,
      languageCode: locale.languageCode,
    );

    return Scaffold(
      appBar: AppBar(
        title: Text(s.appBarTitle),
        actions: <Widget>[
          IconButton(
            onPressed: state.isLoading
                ? null
                : () => ref.read(aiConnectControllerProvider.notifier).loadAll(),
            icon: const Icon(Icons.refresh_rounded),
            tooltip: s.refresh,
          ),
        ],
      ),
      body: Column(
        children: <Widget>[
          SxOfflineBanner(isOffline: widget.isOffline),
          Expanded(
            child: RefreshIndicator(
              onRefresh: () =>
                  ref.read(aiConnectControllerProvider.notifier).loadAll(),
              child: ListView(
                padding: const EdgeInsets.all(SellOxSpacing.lg),
                children: <Widget>[
                  if (state.errorMessage != null) ...<Widget>[
                    _InlineAlertBanner(
                      message: state.errorMessage!,
                      isError: true,
                      isDark: isDark,
                    ),
                    const SizedBox(height: SellOxSpacing.md),
                  ],

                  // 1. Hero Explainer + Try asking prompts
                  _HeroCard(
                    strings: s,
                    modeTheme: modeTheme,
                    onPromptTap: (prompt) => _copyText(prompt, s),
                  ),
                  const SizedBox(height: SellOxSpacing.lg),

                  // 2. Show-once newly minted PAT banner (volatile RAM only)
                  if (rawToken != null && rawToken.isNotEmpty) ...<Widget>[
                    _ShowOncePatCard(
                      key: ConnectAiScreen.showOnceBannerKey,
                      strings: s,
                      rawToken: rawToken,
                      isDark: isDark,
                      modeTheme: modeTheme,
                      onCopy: () => _copyText(rawToken, s),
                      onDismiss: () => ref
                          .read(aiConnectControllerProvider.notifier)
                          .dismissShowOnceToken(),
                    ),
                    const SizedBox(height: SellOxSpacing.lg),
                  ],

                  // 3. Server Status & Quota Card
                  _McpStatusCard(
                    strings: s,
                    status: state.status,
                    modeTheme: modeTheme,
                    isDark: isDark,
                    onCopyUrl: () => _copyText(state.status.endpointUrl, s),
                  ),
                  const SizedBox(height: SellOxSpacing.lg),

                  // 4. One-tap client config snippets
                  Text(
                    s.configSnippetsTitle,
                    style: modeTheme.typography.title,
                  ),
                  const SizedBox(height: SellOxSpacing.sm),
                  SingleChildScrollView(
                    scrollDirection: Axis.horizontal,
                    child: Row(
                      children: McpSnippetClient.values.map((client) {
                        final selected = client == selectedClient;
                        return Padding(
                          padding: const EdgeInsetsDirectional.only(end: SellOxSpacing.sm),
                          child: ChoiceChip(
                            label: Text(client.label),
                            selected: selected,
                            onSelected: (_) => ref
                                .read(selectedSnippetClientProvider.notifier)
                                .state = client,
                          ),
                        );
                      }).toList(growable: false),
                    ),
                  ),
                  const SizedBox(height: SellOxSpacing.sm),
                  Container(
                    padding: const EdgeInsets.all(SellOxSpacing.md),
                    decoration: BoxDecoration(
                      color: modeTheme.surfaceMuted,
                      borderRadius: BorderRadius.circular(SellOxRadius.md),
                      border: Border.all(color: modeTheme.borderSubtle),
                    ),
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.stretch,
                      children: <Widget>[
                        SelectableText(
                          snippetText,
                          style: modeTheme.typography.mono.copyWith(fontSize: 12),
                        ),
                        const SizedBox(height: SellOxSpacing.sm),
                        Align(
                          alignment: AlignmentDirectional.centerEnd,
                          child: OutlinedButton.icon(
                            onPressed: () => _copyText(snippetText, s),
                            icon: const Icon(Icons.copy_rounded, size: 18),
                            label: Text(s.copyConfig),
                          ),
                        ),
                      ],
                    ),
                  ),
                  const SizedBox(height: SellOxSpacing.xl),

                  // 5. Personal Access Tokens (PAT)
                  Wrap(
                    alignment: WrapAlignment.spaceBetween,
                    crossAxisAlignment: WrapCrossAlignment.center,
                    spacing: SellOxSpacing.sm,
                    runSpacing: SellOxSpacing.sm,
                    children: <Widget>[
                      Text(s.patSectionTitle, style: modeTheme.typography.title),
                      FilledButton.icon(
                        key: ConnectAiScreen.generatePatButtonKey,
                        onPressed: (widget.isOffline || state.isSubmitting)
                            ? null
                            : () => _openCreatePatSheet(s),
                        icon: const Icon(Icons.add_rounded, size: 18),
                        label: Text(s.generatePat),
                      ),
                    ],
                  ),
                  const SizedBox(height: SellOxSpacing.sm),
                  if (state.isLoading && state.tokens.isEmpty)
                    const Center(
                      child: Padding(
                        padding: EdgeInsets.all(SellOxSpacing.lg),
                        child: SxLoadingMark(),
                      ),
                    )
                  else if (state.activeTokens.isEmpty)
                    Card(
                      child: Padding(
                        padding: const EdgeInsets.all(SellOxSpacing.lg),
                        child: Text(
                          s.noTokensYet,
                          style: modeTheme.typography.bodySm
                              .copyWith(color: modeTheme.inkSecondary),
                        ),
                      ),
                    )
                  else
                    ...state.activeTokens.map(
                      (token) => _PatTile(
                        strings: s,
                        token: token,
                        locale: locale,
                        modeTheme: modeTheme,
                        disabled: widget.isOffline || state.isSubmitting,
                        onRevoke: () => ref
                            .read(aiConnectControllerProvider.notifier)
                            .revokePat(token.id),
                      ),
                    ),
                  const SizedBox(height: SellOxSpacing.xl),

                  // 5b. Connected OAuth 2.1 Clients & MCP Approval Policy (P2-APP-09, P3-APP-03)
                  Text(
                    s.connectedOauthTitle,
                    style: modeTheme.typography.title,
                  ),
                  const SizedBox(height: SellOxSpacing.sm),
                  ConnectedOauthClientsList(
                    clients: _oauthClients,
                    isSubmitting: widget.isOffline || state.isSubmitting,
                    locale: locale,
                    onDisconnect: _disconnectOauthClient,
                  ),
                  const SizedBox(height: SellOxSpacing.lg),
                  SxMcpApprovalPolicySelector(
                    clientId: _oauthClients.isNotEmpty
                        ? _oauthClients.first.clientId
                        : selectedClient.name,
                    clientName: _oauthClients.isNotEmpty
                        ? _oauthClients.first.clientName
                        : selectedClient.label,
                    selectedRule: _approvalRule,
                    isSaving: widget.isOffline || _isSavingPolicy,
                    locale: locale,
                    onRuleChanged: (rule) => _updateApprovalPolicy(
                      _oauthClients.isNotEmpty
                          ? _oauthClients.first.clientId
                          : selectedClient.name,
                      rule,
                    ),
                  ),
                  const SizedBox(height: SellOxSpacing.xl),

                  // 6. MCP Audit Log
                  Text(s.auditTitle, style: modeTheme.typography.title),
                  const SizedBox(height: SellOxSpacing.sm),
                  SingleChildScrollView(
                    scrollDirection: Axis.horizontal,
                    child: Row(
                      children: <String?>[
                        null,
                        'search_listings',
                        'get_listing',
                        'estimate_price',
                      ].map((tool) {
                        final selected = state.selectedToolFilter == tool;
                        return Padding(
                          padding: const EdgeInsetsDirectional.only(end: SellOxSpacing.sm),
                          child: ChoiceChip(
                            label: Text(tool ?? s.allTools),
                            selected: selected,
                            onSelected: (_) => ref
                                .read(aiConnectControllerProvider.notifier)
                                .filterActivityByTool(tool),
                          ),
                        );
                      }).toList(growable: false),
                    ),
                  ),
                  const SizedBox(height: SellOxSpacing.sm),
                  if (state.activity.isEmpty)
                    Card(
                      child: Padding(
                        padding: const EdgeInsets.all(SellOxSpacing.lg),
                        child: Text(
                          s.auditEmpty,
                          style: modeTheme.typography.bodySm
                              .copyWith(color: modeTheme.inkSecondary),
                        ),
                      ),
                    )
                  else ...<Widget>[
                    ...state.activity.map(
                      (log) => _AuditLogTile(
                        log: log,
                        locale: locale,
                        modeTheme: modeTheme,
                        isDark: isDark,
                      ),
                    ),
                    if (state.hasMoreActivity)
                      Center(
                        child: TextButton(
                          onPressed: () => ref
                              .read(aiConnectControllerProvider.notifier)
                              .loadMoreActivity(),
                          child: Text(s.loadMore),
                        ),
                      ),
                  ],
                  const SizedBox(height: SellOxSpacing.xl),

                  // 7. Emergency Revoke All Card
                  Card(
                    child: Padding(
                      padding: const EdgeInsets.all(SellOxSpacing.lg),
                      child: Column(
                        crossAxisAlignment: CrossAxisAlignment.stretch,
                        children: <Widget>[
                          Text(
                            s.revokeAllTitle,
                            style: modeTheme.typography.title.copyWith(
                              color: isDark
                                  ? SellOxColors.dangerRedTextDark
                                  : SellOxColors.dangerRed,
                            ),
                          ),
                          const SizedBox(height: SellOxSpacing.xs),
                          Text(
                            s.revokeAllSubtitle,
                            style: modeTheme.typography.bodySm
                                .copyWith(color: modeTheme.inkSecondary),
                          ),
                          const SizedBox(height: SellOxSpacing.md),
                          OutlinedButton.icon(
                            key: ConnectAiScreen.revokeAllButtonKey,
                            style: OutlinedButton.styleFrom(
                              foregroundColor: isDark
                                  ? SellOxColors.dangerRedTextDark
                                  : SellOxColors.dangerRed,
                              side: BorderSide(
                                color: SellOxColors.dangerRed
                                    .withValues(alpha: 0.6),
                              ),
                              minimumSize: const Size(
                                double.infinity,
                                SellOxSpacing.touchMin,
                              ),
                            ),
                            onPressed: (widget.isOffline ||
                                    state.isSubmitting ||
                                    state.activeTokens.isEmpty)
                                ? null
                                : () => _confirmRevokeAll(s),
                            icon: const Icon(Icons.gpp_bad_outlined),
                            label: Text(s.revokeAllTitle),
                          ),
                        ],
                      ),
                    ),
                  ),
                ],
              ),
            ),
          ),
        ],
      ),
    );
  }
}

class _HeroCard extends StatelessWidget {
  const _HeroCard({
    required this.strings,
    required this.modeTheme,
    required this.onPromptTap,
  });

  final AiConnectStrings strings;
  final SellOxModeThemeExtension modeTheme;
  final ValueChanged<String> onPromptTap;

  @override
  Widget build(BuildContext context) {
    return Container(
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
                  strings.heroHeadline,
                  style: modeTheme.typography.title
                      .copyWith(color: modeTheme.badgeText),
                ),
              ),
            ],
          ),
          const SizedBox(height: SellOxSpacing.xs),
          Text(
            strings.heroSubhead,
            style: modeTheme.typography.bodySm
                .copyWith(color: modeTheme.inkSecondary),
          ),
          const SizedBox(height: SellOxSpacing.md),
          Text(
            strings.tryAskingTitle,
            style: modeTheme.typography.badge
                .copyWith(color: modeTheme.badgeText),
          ),
          const SizedBox(height: SellOxSpacing.xs),
          ...AiStarterPrompt.defaults.asMap().entries.map((entry) {
            final idx = entry.key;
            final p = entry.value;
            final prompt = strings.starterPrompt(idx, fallback: p.promptEn);
            final title = strings.starterTitle(idx, fallback: p.titleEn);
            return Padding(
              padding: const EdgeInsets.only(top: SellOxSpacing.xs),
              child: InkWell(
                borderRadius: BorderRadius.circular(SellOxRadius.sm),
                onTap: () => onPromptTap(prompt),
                child: Container(
                  padding: const EdgeInsets.symmetric(
                    horizontal: SellOxSpacing.md,
                    vertical: SellOxSpacing.sm,
                  ),
                  decoration: BoxDecoration(
                    color: modeTheme.surface,
                    borderRadius: BorderRadius.circular(SellOxRadius.sm),
                    border: Border.all(color: modeTheme.borderSubtle),
                  ),
                  child: Row(
                    children: <Widget>[
                      Expanded(
                        child: Column(
                          crossAxisAlignment: CrossAxisAlignment.start,
                          children: <Widget>[
                            Text(
                              title,
                              style: modeTheme.typography.badge,
                            ),
                            Text(
                              prompt,
                              maxLines: 2,
                              overflow: TextOverflow.ellipsis,
                              style: modeTheme.typography.bodySm
                                  .copyWith(color: modeTheme.inkSecondary),
                            ),
                          ],
                        ),
                      ),
                      const SizedBox(width: SellOxSpacing.sm),
                      Icon(
                        Icons.copy_rounded,
                        size: 18,
                        color: modeTheme.inkMuted,
                      ),
                    ],
                  ),
                ),
              ),
            );
          }),
        ],
      ),
    );
  }
}

class _ShowOncePatCard extends StatelessWidget {
  const _ShowOncePatCard({
    super.key,
    required this.strings,
    required this.rawToken,
    required this.isDark,
    required this.modeTheme,
    required this.onCopy,
    required this.onDismiss,
  });

  final AiConnectStrings strings;
  final String rawToken;
  final bool isDark;
  final SellOxModeThemeExtension modeTheme;
  final VoidCallback onCopy;
  final VoidCallback onDismiss;

  @override
  Widget build(BuildContext context) {
    final bg = isDark
        ? SellOxColors.cautionAmberSoftDark
        : SellOxColors.cautionAmberSoftLight;
    final fg = isDark
        ? SellOxColors.cautionAmberTextDark
        : SellOxColors.cautionAmberTextLight;

    return Container(
      padding: const EdgeInsets.all(SellOxSpacing.lg),
      decoration: BoxDecoration(
        color: bg,
        borderRadius: BorderRadius.circular(SellOxRadius.md),
        border: Border.all(color: SellOxColors.cautionAmber.withValues(alpha: 0.6)),
      ),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.stretch,
        children: <Widget>[
          Row(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: <Widget>[
              Icon(Icons.key_rounded, color: fg),
              const SizedBox(width: SellOxSpacing.sm),
              Expanded(
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: <Widget>[
                    Text(
                      strings.showOnceTitle,
                      style: modeTheme.typography.title.copyWith(color: fg),
                    ),
                    const SizedBox(height: SellOxSpacing.xs),
                    Text(
                      strings.showOnceBody,
                      style: modeTheme.typography.bodySm.copyWith(color: fg),
                    ),
                  ],
                ),
              ),
            ],
          ),
          const SizedBox(height: SellOxSpacing.md),
          Container(
            padding: const EdgeInsets.all(SellOxSpacing.md),
            decoration: BoxDecoration(
              color: modeTheme.surface,
              borderRadius: BorderRadius.circular(SellOxRadius.sm),
            ),
            child: SelectableText(
              rawToken,
              style: modeTheme.typography.mono.copyWith(fontSize: 13),
            ),
          ),
          const SizedBox(height: SellOxSpacing.sm),
          Wrap(
            alignment: WrapAlignment.end,
            spacing: SellOxSpacing.sm,
            runSpacing: SellOxSpacing.sm,
            children: <Widget>[
              TextButton(
                onPressed: onDismiss,
                child: Text(strings.dismiss),
              ),
              FilledButton.icon(
                onPressed: onCopy,
                icon: const Icon(Icons.copy_rounded, size: 18),
                label: Text(strings.copyToken),
              ),
            ],
          ),
        ],
      ),
    );
  }
}

class _McpStatusCard extends StatelessWidget {
  const _McpStatusCard({
    required this.strings,
    required this.status,
    required this.modeTheme,
    required this.isDark,
    required this.onCopyUrl,
  });

  final AiConnectStrings strings;
  final McpStatusDto status;
  final SellOxModeThemeExtension modeTheme;
  final bool isDark;
  final VoidCallback onCopyUrl;

  @override
  Widget build(BuildContext context) {
    final ratio = status.usageRatio;
    final meterColor = ratio >= 1.0
        ? SellOxColors.dangerRed
        : (ratio >= 0.8 ? SellOxColors.cautionAmber : modeTheme.primary);
    final statusColor = status.isOnline
        ? SellOxColors.verifiedGreen
        : SellOxColors.dangerRed;

    return Card(
      child: Padding(
        padding: const EdgeInsets.all(SellOxSpacing.lg),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: <Widget>[
            Row(
              children: <Widget>[
                Icon(Icons.circle, size: 10, color: statusColor),
                const SizedBox(width: SellOxSpacing.xs),
                Text(
                  status.isOnline ? strings.serverOnline : strings.serverOffline,
                  style: modeTheme.typography.badge,
                ),
              ],
            ),
            const SizedBox(height: SellOxSpacing.sm),
            Row(
              children: <Widget>[
                Expanded(
                  child: SelectableText(
                    status.endpointUrl,
                    style: modeTheme.typography.mono.copyWith(fontSize: 12),
                  ),
                ),
                TextButton.icon(
                  onPressed: onCopyUrl,
                  icon: const Icon(Icons.copy_rounded, size: 16),
                  label: Text(strings.copyUrl),
                ),
              ],
            ),
            const Divider(),
            Text(
              strings.dailyCalls(
                status.dailyCallsUsed,
                status.dailyCallsLimit,
                status.isPro,
              ),
              style: modeTheme.typography.bodySm.copyWith(
                fontFeatures: const <FontFeature>[FontFeature.tabularFigures()],
              ),
            ),
            const SizedBox(height: SellOxSpacing.xs),
            LinearProgressIndicator(
              value: ratio,
              color: meterColor,
              backgroundColor:
                  isDark ? SellOxColors.surfaceMutedDark : SellOxColors.surfaceMutedLight,
              minHeight: 8,
              borderRadius: BorderRadius.circular(SellOxRadius.pill),
            ),
            const SizedBox(height: SellOxSpacing.xs),
            Text(
              strings.resetsAtIst,
              style: modeTheme.typography.bodySm
                  .copyWith(color: modeTheme.inkMuted),
            ),
          ],
        ),
      ),
    );
  }
}

class _PatTile extends StatelessWidget {
  const _PatTile({
    required this.strings,
    required this.token,
    required this.locale,
    required this.modeTheme,
    required this.disabled,
    required this.onRevoke,
  });

  final AiConnectStrings strings;
  final ApiTokenMetaDto token;
  final Locale locale;
  final SellOxModeThemeExtension modeTheme;
  final bool disabled;
  final VoidCallback onRevoke;

  @override
  Widget build(BuildContext context) {
    final lastUsed = token.lastUsedAt != null
        ? IstDateFormatter.formatRelative(token.lastUsedAt!, locale: locale)
        : strings.neverUsed;

    return Card(
      margin: const EdgeInsets.only(bottom: SellOxSpacing.sm),
      child: Padding(
        padding: const EdgeInsets.all(SellOxSpacing.md),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: <Widget>[
            Row(
              children: <Widget>[
                Expanded(
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: <Widget>[
                      Text(token.name, style: modeTheme.typography.title),
                      Text(
                        '${token.tokenPrefix} · $lastUsed',
                        style: modeTheme.typography.mono.copyWith(
                          fontSize: 12,
                          color: modeTheme.inkSecondary,
                        ),
                      ),
                    ],
                  ),
                ),
                TextButton(
                  onPressed: disabled ? null : onRevoke,
                  style: TextButton.styleFrom(
                    foregroundColor: SellOxColors.dangerRed,
                    minimumSize: const Size(
                      SellOxSpacing.touchMin,
                      SellOxSpacing.touchMin,
                    ),
                  ),
                  child: Text(strings.revoke),
                ),
              ],
            ),
            const SizedBox(height: SellOxSpacing.xs),
            Wrap(
              spacing: SellOxSpacing.xs,
              runSpacing: SellOxSpacing.xs,
              children: token.scopes
                  .map(
                    (scope) => Chip(
                      label: Text(scope),
                      visualDensity: VisualDensity.compact,
                    ),
                  )
                  .toList(growable: false),
            ),
          ],
        ),
      ),
    );
  }
}

class _AuditLogTile extends StatelessWidget {
  const _AuditLogTile({
    required this.log,
    required this.locale,
    required this.modeTheme,
    required this.isDark,
  });

  final McpAuditLogDto log;
  final Locale locale;
  final SellOxModeThemeExtension modeTheme;
  final bool isDark;

  @override
  Widget build(BuildContext context) {
    final isOk = log.status == 'OK' || log.status == 'SUCCESS';
    final badgeBg = isOk
        ? (isDark
            ? SellOxColors.verifiedGreenSoftDark
            : SellOxColors.verifiedGreenSoftLight)
        : (isDark
            ? SellOxColors.cautionAmberSoftDark
            : SellOxColors.cautionAmberSoftLight);
    final badgeFg = isOk
        ? (isDark
            ? SellOxColors.verifiedGreenTextDark
            : SellOxColors.verifiedGreenTextLight)
        : (isDark
            ? SellOxColors.cautionAmberTextDark
            : SellOxColors.cautionAmberTextLight);

    return Card(
      margin: const EdgeInsets.only(bottom: SellOxSpacing.xs),
      child: ListTile(
        title: Text(log.toolName, style: modeTheme.typography.mono),
        subtitle: Text(
          [
            if (log.clientName != null) log.clientName!,
            if (log.durationMs != null) '${log.durationMs}ms',
            if (log.resultCount != null) '${log.resultCount} results',
            IstDateFormatter.formatDateTime(log.createdAt, locale: locale),
          ].join(' · '),
          style: modeTheme.typography.bodySm.copyWith(
            color: modeTheme.inkSecondary,
            fontFeatures: const <FontFeature>[FontFeature.tabularFigures()],
          ),
        ),
        trailing: Container(
          padding: const EdgeInsets.symmetric(
            horizontal: SellOxSpacing.sm,
            vertical: SellOxSpacing.xs,
          ),
          decoration: BoxDecoration(
            color: badgeBg,
            borderRadius: BorderRadius.circular(SellOxRadius.pill),
          ),
          child: Row(
            mainAxisSize: MainAxisSize.min,
            children: <Widget>[
              Icon(
                isOk ? Icons.check_circle_outline_rounded : Icons.info_outline_rounded,
                size: 14,
                color: badgeFg,
              ),
              const SizedBox(width: 4),
              Text(
                log.status,
                style: modeTheme.typography.badge.copyWith(
                  color: badgeFg,
                  fontSize: 11,
                ),
              ),
            ],
          ),
        ),
      ),
    );
  }
}

class _CreatePatSheet extends StatefulWidget {
  const _CreatePatSheet({
    required this.strings,
    required this.writesEnabled,
  });

  final AiConnectStrings strings;
  final bool writesEnabled;

  @override
  State<_CreatePatSheet> createState() => _CreatePatSheetState();
}

class _CreatePatSheetState extends State<_CreatePatSheet> {
  final TextEditingController _nameController = TextEditingController();
  final Set<String> _selectedScopes = <String>{'listings:read', 'market:read'};
  int _expiresInDays = 90;

  @override
  void dispose() {
    _nameController.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    final s = widget.strings;
    final modeTheme = SellOxModeThemeExtension.of(context);
    final canSubmit =
        _nameController.text.trim().length >= 2 && _selectedScopes.isNotEmpty;

    return Padding(
      padding: EdgeInsets.only(
        left: SellOxSpacing.lg,
        right: SellOxSpacing.lg,
        top: SellOxSpacing.lg,
        bottom: MediaQuery.of(context).viewInsets.bottom + SellOxSpacing.lg,
      ),
      child: SingleChildScrollView(
        child: Column(
          mainAxisSize: MainAxisSize.min,
          crossAxisAlignment: CrossAxisAlignment.stretch,
          children: <Widget>[
            Text(s.createPatTitle, style: modeTheme.typography.h2),
            const SizedBox(height: SellOxSpacing.md),
            TextField(
              controller: _nameController,
              decoration: InputDecoration(
                labelText: s.tokenLabel,
                hintText: s.tokenLabelHint,
                border: const OutlineInputBorder(),
              ),
              onChanged: (_) => setState(() {}),
            ),
            const SizedBox(height: SellOxSpacing.md),
            Text(s.scopesLabel, style: modeTheme.typography.title),
            const SizedBox(height: SellOxSpacing.xs),
            ...McpScopeDefinition.all.map((scope) {
              final disabled = scope.isWriteOrPrivate && !widget.writesEnabled;
              return CheckboxListTile(
                value: !disabled && _selectedScopes.contains(scope.key),
                onChanged: disabled
                    ? null
                    : (checked) {
                        setState(() {
                          if (checked == true) {
                            _selectedScopes.add(scope.key);
                          } else {
                            _selectedScopes.remove(scope.key);
                          }
                        });
                      },
                title: Wrap(
                  spacing: SellOxSpacing.xs,
                  crossAxisAlignment: WrapCrossAlignment.center,
                  children: <Widget>[
                    Text(s.scopeLabel(scope.key, fallback: scope.labelEn)),
                    if (disabled)
                      Chip(
                        label: Text(s.phase2Badge),
                        visualDensity: VisualDensity.compact,
                      ),
                  ],
                ),
                subtitle: Text(
                  s.scopeDescription(scope.key, fallback: scope.descriptionEn),
                ),
                controlAffinity: ListTileControlAffinity.leading,
                contentPadding: EdgeInsets.zero,
              );
            }),
            const SizedBox(height: SellOxSpacing.md),
            Text(s.expiryLabel, style: modeTheme.typography.title),
            const SizedBox(height: SellOxSpacing.xs),
            Wrap(
              spacing: SellOxSpacing.sm,
              children: <int>[30, 90, 180, 365].map((days) {
                return ChoiceChip(
                  label: Text(s.daysLabel(days)),
                  selected: _expiresInDays == days,
                  onSelected: (_) => setState(() => _expiresInDays = days),
                );
              }).toList(growable: false),
            ),
            const SizedBox(height: SellOxSpacing.lg),
            FilledButton(
              onPressed: canSubmit
                  ? () {
                      Navigator.of(context).pop((
                        name: _nameController.text.trim(),
                        scopes: _selectedScopes.toList(growable: false),
                        expiresInDays: _expiresInDays,
                      ));
                    }
                  : null,
              child: Text(s.generatePat),
            ),
          ],
        ),
      ),
    );
  }
}

class _InlineAlertBanner extends StatelessWidget {
  const _InlineAlertBanner({
    required this.message,
    required this.isError,
    required this.isDark,
  });

  final String message;
  final bool isError;
  final bool isDark;

  @override
  Widget build(BuildContext context) {
    final bg = isError
        ? (isDark
            ? SellOxColors.dangerRedSoftDark
            : SellOxColors.dangerRedSoftLight)
        : (isDark
            ? SellOxColors.verifiedGreenSoftDark
            : SellOxColors.verifiedGreenSoftLight);
    final fg = isError
        ? (isDark
            ? SellOxColors.dangerRedTextDark
            : SellOxColors.dangerRedTextLight)
        : (isDark
            ? SellOxColors.verifiedGreenTextDark
            : SellOxColors.verifiedGreenTextLight);

    return Container(
      padding: const EdgeInsets.all(SellOxSpacing.md),
      decoration: BoxDecoration(
        color: bg,
        borderRadius: BorderRadius.circular(SellOxRadius.md),
      ),
      child: Row(
        children: <Widget>[
          Icon(
            isError ? Icons.error_outline_rounded : Icons.check_circle_outline_rounded,
            color: fg,
          ),
          const SizedBox(width: SellOxSpacing.sm),
          Expanded(
            child: Text(message, style: TextStyle(color: fg)),
          ),
        ],
      ),
    );
  }
}
