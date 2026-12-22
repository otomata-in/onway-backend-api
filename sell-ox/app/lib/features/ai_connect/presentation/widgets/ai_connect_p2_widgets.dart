import 'package:flutter/material.dart';
import 'package:sellox/core/theme/sellox_colors.dart';
import 'package:sellox/core/theme/sellox_typography.dart';

/// Phase 2 connected OAuth 2.1 client model (`P2-APP-09`).
@immutable
class ConnectedOauthClientDto {
  const ConnectedOauthClientDto({
    required this.clientId,
    required this.clientName,
    required this.scopes,
    required this.connectedAt,
    this.lastUsedAt,
    this.redirectOrigin,
  });

  final String clientId;
  final String clientName;
  final List<String> scopes;
  final DateTime connectedAt;
  final DateTime? lastUsedAt;
  final String? redirectOrigin;
}

/// Pill badge highlighting Phase 2 OAuth write scopes (`listings:write`,
/// `offers:write`, `alerts:write`) with HITL caution semantics (`P2-APP-09`).
class OauthWriteScopeBadge extends StatelessWidget {
  const OauthWriteScopeBadge({
    super.key,
    required this.scope,
    this.locale = const Locale('en'),
  });

  /// Canonical Phase 2 write scopes requiring HITL approval.
  static const Set<String> phase2WriteScopes = <String>{
    'listings:write',
    'offers:write',
    'alerts:write',
  };

  static bool isPhase2WriteScope(String scope) =>
      phase2WriteScopes.contains(scope.trim());

  final String scope;
  final Locale locale;

  @override
  Widget build(BuildContext context) {
    final isDark = Theme.of(context).brightness == Brightness.dark;
    final isWrite = isPhase2WriteScope(scope);
    final bg = isWrite
        ? (isDark
            ? SellOxColors.cautionAmberSoftDark
            : SellOxColors.cautionAmberSoftLight)
        : (isDark
            ? SellOxColors.surfaceMutedDark
            : SellOxColors.surfaceMutedLight);
    final fg = isWrite
        ? (isDark
            ? SellOxColors.cautionAmberTextDark
            : SellOxColors.cautionAmberTextLight)
        : (isDark
            ? SellOxColors.inkSecondaryDark
            : SellOxColors.inkSecondaryLight);
    final type = SellOxTypography.forLocale(
      locale,
      inkPrimary: fg,
      inkSecondary: fg,
      inkMuted: fg,
    );

    return Container(
      padding: const EdgeInsets.symmetric(
        horizontal: SellOxSpacing.sm,
        vertical: SellOxSpacing.xs,
      ),
      decoration: BoxDecoration(
        color: bg,
        borderRadius: BorderRadius.circular(SellOxRadius.pill),
        border: Border.all(
          color: isWrite
              ? SellOxColors.cautionAmber.withValues(alpha: 0.45)
              : fg.withValues(alpha: 0.2),
        ),
      ),
      child: Row(
        mainAxisSize: MainAxisSize.min,
        children: <Widget>[
          Icon(
            isWrite ? Icons.edit_note_rounded : Icons.visibility_outlined,
            size: 14,
            color: fg,
          ),
          const SizedBox(width: 4),
          Text(
            scope,
            style: type.badge.copyWith(
              color: fg,
              fontFamily: SellOxTypography.monoFamily,
            ),
            textHeightBehavior: SellOxTypography.safeTextHeightBehavior,
          ),
        ],
      ),
    );
  }
}

/// Connected OAuth 2.1 clients list widget with write-scope badges and
/// Disconnect action (`P2-APP-09`).
class ConnectedOauthClientsList extends StatelessWidget {
  const ConnectedOauthClientsList({
    super.key,
    required this.clients,
    required this.onDisconnect,
    this.isSubmitting = false,
    this.locale = const Locale('en'),
  });

  final List<ConnectedOauthClientDto> clients;
  final ValueChanged<String> onDisconnect;
  final bool isSubmitting;
  final Locale locale;

  @override
  Widget build(BuildContext context) {
    final isDark = Theme.of(context).brightness == Brightness.dark;
    final isMl = locale.languageCode == 'ml';
    final surface =
        isDark ? SellOxColors.surfaceDark : SellOxColors.surfaceLight;
    final border =
        isDark ? SellOxColors.borderSubtleDark : SellOxColors.borderSubtleLight;
    final type = SellOxTypography.forLocale(
      locale,
      inkPrimary:
          isDark ? SellOxColors.inkPrimaryDark : SellOxColors.inkPrimaryLight,
      inkSecondary: isDark
          ? SellOxColors.inkSecondaryDark
          : SellOxColors.inkSecondaryLight,
      inkMuted: isDark ? SellOxColors.inkMutedDark : SellOxColors.inkMutedLight,
    );

    if (clients.isEmpty) {
      return Container(
        width: double.infinity,
        padding: const EdgeInsets.all(SellOxSpacing.lg),
        decoration: BoxDecoration(
          color: surface,
          borderRadius: BorderRadius.circular(SellOxRadius.md),
          border: Border.all(color: border),
        ),
        child: Text(
          isMl
              ? 'OAuth 2.1 ആപ്പുകൾ ഒന്നും കണക്റ്റ് ചെയ്തിട്ടില്ല.'
              : 'No connected OAuth 2.1 clients yet.',
          style: type.bodySm,
          textHeightBehavior: SellOxTypography.safeTextHeightBehavior,
        ),
      );
    }

    return Column(
      crossAxisAlignment: CrossAxisAlignment.stretch,
      children: <Widget>[
        for (var i = 0; i < clients.length; i++) ...<Widget>[
          if (i > 0) const SizedBox(height: SellOxSpacing.md),
          _ConnectedOauthClientCard(
            client: clients[i],
            onDisconnect: onDisconnect,
            isSubmitting: isSubmitting,
            locale: locale,
            surface: surface,
            border: border,
            type: type,
          ),
        ],
      ],
    );
  }
}

class _ConnectedOauthClientCard extends StatelessWidget {
  const _ConnectedOauthClientCard({
    required this.client,
    required this.onDisconnect,
    required this.isSubmitting,
    required this.locale,
    required this.surface,
    required this.border,
    required this.type,
  });

  final ConnectedOauthClientDto client;
  final ValueChanged<String> onDisconnect;
  final bool isSubmitting;
  final Locale locale;
  final Color surface;
  final Color border;
  final SellOxTypography type;

  @override
  Widget build(BuildContext context) {
    final isMl = locale.languageCode == 'ml';
    final hasWriteScope =
        client.scopes.any(OauthWriteScopeBadge.isPhase2WriteScope);

    return Container(
      padding: const EdgeInsets.all(SellOxSpacing.lg),
      decoration: BoxDecoration(
        color: surface,
        borderRadius: BorderRadius.circular(SellOxRadius.md),
        border: Border.all(color: border),
      ),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: <Widget>[
          Row(
            children: <Widget>[
              const Icon(Icons.apps_rounded, size: 20),
              const SizedBox(width: SellOxSpacing.sm),
              Expanded(
                child: Text(
                  client.clientName,
                  style: type.title,
                  textHeightBehavior: SellOxTypography.safeTextHeightBehavior,
                ),
              ),
              TextButton.icon(
                onPressed:
                    isSubmitting ? null : () => onDisconnect(client.clientId),
                style: TextButton.styleFrom(
                  foregroundColor: SellOxColors.dangerRed,
                  minimumSize: const Size(0, SellOxSpacing.touchMin),
                ),
                icon: const Icon(Icons.link_off_rounded, size: 18),
                label: Text(isMl ? 'വിച്ഛേദിക്കുക' : 'Disconnect'),
              ),
            ],
          ),
          if (client.redirectOrigin != null &&
              client.redirectOrigin!.trim().isNotEmpty) ...<Widget>[
            const SizedBox(height: SellOxSpacing.xs),
            Text(
              client.redirectOrigin!.trim(),
              style: type.caption,
              textHeightBehavior: SellOxTypography.safeTextHeightBehavior,
            ),
          ],
          const SizedBox(height: SellOxSpacing.sm),
          Wrap(
            spacing: SellOxSpacing.xs,
            runSpacing: SellOxSpacing.xs,
            children: <Widget>[
              for (final scope in client.scopes)
                OauthWriteScopeBadge(scope: scope, locale: locale),
            ],
          ),
          if (hasWriteScope) ...<Widget>[
            const SizedBox(height: SellOxSpacing.sm),
            Text(
              isMl
                  ? 'എല്ലാ റൈറ്റ് ആക്ഷനുകൾക്കും നിങ്ങളുടെ HITL അനുമതി ആവശ്യമാണ്.'
                  : 'Write scopes require your explicit HITL approval.',
              style: type.caption,
              textHeightBehavior: SellOxTypography.safeTextHeightBehavior,
            ),
          ],
        ],
      ),
    );
  }
}
