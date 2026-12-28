import 'package:flutter/material.dart';
import 'package:sellox/core/api/generated/enums.dart';
import 'package:sellox/core/theme/sellox_colors.dart';
import 'package:sellox/core/theme/sellox_mode_theme_extension.dart';
import 'package:sellox/core/theme/sellox_typography.dart';

/// Supported tokenized `GOVT_ID` KYC document channels (`packages/contracts/src/dto/p3Modes.ts`).
enum GovtIdDocumentType {
  digilocker('DIGILOCKER'),
  drivingLicense('DRIVING_LICENSE'),
  passport('PASSPORT');

  const GovtIdDocumentType(this.wireValue);

  final String wireValue;

  IconData get icon => switch (this) {
        GovtIdDocumentType.digilocker => Icons.account_balance_outlined,
        GovtIdDocumentType.drivingLicense => Icons.badge_outlined,
        GovtIdDocumentType.passport => Icons.public_rounded,
      };

  String labelFor(Locale locale) {
    final isMl = locale.languageCode == 'ml';
    return switch (this) {
      GovtIdDocumentType.digilocker => isMl ? 'ഡിജിലോക്കർ' : 'DigiLocker',
      GovtIdDocumentType.drivingLicense =>
        isMl ? 'ഡ്രൈവിംഗ് ലൈസൻസ്' : 'Driving License',
      GovtIdDocumentType.passport => isMl ? 'പാസ്പോർട്ട്' : 'Passport',
    };
  }
}

/// DPDP & KYC privacy guard ensuring zero raw Aadhaar or PAN numbers are stored
/// or rendered in client state (`04 §2.9`, `10 §12.4`, `P3-APP-02`).
abstract final class TokenizedGovtIdPrivacyGuard {
  static final RegExp _rawAadhaarRegex =
      RegExp(r'(?:^|\D)\d{4}[\s-]?\d{4}[\s-]?\d{4}(?:\D|$)');
  static final RegExp _rawPanRegex = RegExp(
    r'(?:^|[^A-Za-z0-9])[A-Z]{5}[0-9]{4}[A-Z](?:$|[^A-Za-z0-9])',
    caseSensitive: false,
  );
  static final RegExp _maskCharRegex = RegExp(r'[*X]');

  /// Returns `true` if [value] contains an unmasked 12-digit Aadhaar or 10-char PAN pattern.
  static bool containsRawGovtId(String value) {
    return _rawAadhaarRegex.hasMatch(value) || _rawPanRegex.hasMatch(value);
  }

  /// Validates an opaque `providerRef` token (must never contain raw Aadhaar/PAN).
  static String assertSafeProviderRef(String providerRef) {
    final trimmed = providerRef.trim();
    if (trimmed.length < 4 ||
        trimmed.length > 128 ||
        containsRawGovtId(trimmed)) {
      throw ArgumentError.value(
        providerRef,
        'providerRef',
        'providerRef must be an opaque KYC token and must never contain raw Aadhaar or PAN numbers.',
      );
    }
    return trimmed;
  }

  /// Validates a masked target (e.g. `XXXX-XXXX-4210`), rejecting raw Aadhaar/PAN or unmasked strings.
  static String? assertSafeMaskedTarget(String? maskedTarget) {
    if (maskedTarget == null) return null;
    final trimmed = maskedTarget.trim();
    if (trimmed.isEmpty) return null;
    if (containsRawGovtId(trimmed) || !_maskCharRegex.hasMatch(trimmed)) {
      throw ArgumentError.value(
        maskedTarget,
        'maskedTarget',
        'maskedTarget must be masked with * or X and must never contain raw Aadhaar or PAN numbers.',
      );
    }
    return trimmed;
  }
}

/// Immutable tokenized `GOVT_ID` KYC session model (`P3-APP-02`).
///
/// Holds exclusively opaque `providerRef` + `maskedTarget` — zero raw Aadhaar/PAN fields.
@immutable
class TokenizedGovtIdSession {
  TokenizedGovtIdSession({
    required this.verificationId,
    required String providerRef,
    required this.status,
    this.documentType = GovtIdDocumentType.digilocker,
    String? maskedTarget,
    this.providerSessionUrl,
    this.verifiedAt,
    this.rejectedReason,
  })  : providerRef =
            TokenizedGovtIdPrivacyGuard.assertSafeProviderRef(providerRef),
        maskedTarget =
            TokenizedGovtIdPrivacyGuard.assertSafeMaskedTarget(maskedTarget);

  final String verificationId;
  final GovtIdDocumentType documentType;
  final VerificationStatus status;
  final String providerRef;
  final String? maskedTarget;
  final String? providerSessionUrl;
  final DateTime? verifiedAt;
  final String? rejectedReason;

  bool get isVerified => status == VerificationStatus.verified;
}

/// `"ID Verified"` shield trust badge styled with Sell-Ox verified green tokens (`P3-APP-02`).
class SxIdVerifiedShieldBadge extends StatelessWidget {
  const SxIdVerifiedShieldBadge({
    super.key,
    this.maskedTarget,
    this.compact = false,
    this.locale,
  });

  final String? maskedTarget;
  final bool compact;
  final Locale? locale;

  @override
  Widget build(BuildContext context) {
    final isDark = Theme.of(context).brightness == Brightness.dark;
    final activeLocale = locale ?? Localizations.localeOf(context);
    final isMl = activeLocale.languageCode == 'ml';
    final bg = isDark
        ? SxColors.verifiedGreenSoftDark
        : SxColors.verifiedGreenSoftLight;
    final fg = isDark
        ? SxColors.verifiedGreenTextDark
        : SxColors.verifiedGreenTextLight;
    final type = SxTypography.forLocale(
      activeLocale,
      inkPrimary: fg,
      inkSecondary: fg,
      inkMuted: fg,
    );

    final safeMask = TokenizedGovtIdPrivacyGuard.assertSafeMaskedTarget(
      maskedTarget,
    );
    final baseLabel = isMl ? 'ID പരിശോധിച്ചു' : 'ID Verified';
    final fullLabel =
        (!compact && safeMask != null) ? '$baseLabel • $safeMask' : baseLabel;

    return Semantics(
      label: fullLabel,
      child: ExcludeSemantics(
        child: Container(
          padding: EdgeInsets.symmetric(
            horizontal: compact ? SxSpacing.sm : SxSpacing.md,
            vertical: compact ? 4 : 6,
          ),
          decoration: BoxDecoration(
            color: bg,
            borderRadius: BorderRadius.circular(SxRadius.pill),
            border: Border.all(
              color: SxColors.verifiedGreen.withValues(alpha: 0.55),
            ),
          ),
          child: Row(
            mainAxisSize: MainAxisSize.min,
            children: <Widget>[
              Icon(
                Icons.verified_user_rounded,
                size: compact ? 14 : 16,
                color: fg,
              ),
              const SizedBox(width: SxSpacing.xs),
              Flexible(
                child: Text(
                  fullLabel,
                  maxLines: 1,
                  overflow: TextOverflow.ellipsis,
                  style: type.badge.copyWith(color: fg),
                  textHeightBehavior: SxTypography.safeTextHeightBehavior,
                ),
              ),
            ],
          ),
        ),
      ),
    );
  }
}

/// Tokenized `GOVT_ID` KYC session flow card (`P3-APP-02`).
///
/// Renders zero raw Aadhaar/PAN text fields — delegates document verification
/// exclusively to an external tokenized KYC session (`providerRef` + `maskedTarget`).
class SxGovtIdKycSessionCard extends StatefulWidget {
  const SxGovtIdKycSessionCard({
    super.key,
    required this.onLaunchTokenizedKyc,
    this.session,
    this.initialDocumentType = GovtIdDocumentType.digilocker,
    this.isLaunching = false,
    this.locale,
  });

  final TokenizedGovtIdSession? session;
  final GovtIdDocumentType initialDocumentType;
  final ValueChanged<GovtIdDocumentType> onLaunchTokenizedKyc;
  final bool isLaunching;
  final Locale? locale;

  @override
  State<SxGovtIdKycSessionCard> createState() => _SxGovtIdKycSessionCardState();
}

class _SxGovtIdKycSessionCardState extends State<SxGovtIdKycSessionCard> {
  late GovtIdDocumentType _selectedDocType;

  @override
  void initState() {
    super.initState();
    _selectedDocType =
        widget.session?.documentType ?? widget.initialDocumentType;
  }

  @override
  void didUpdateWidget(covariant SxGovtIdKycSessionCard oldWidget) {
    super.didUpdateWidget(oldWidget);
    if (oldWidget.session == null && widget.session != null) {
      _selectedDocType = widget.session!.documentType;
    }
  }

  @override
  Widget build(BuildContext context) {
    final ext = SellOxModeThemeExtension.of(context);
    final isDark = Theme.of(context).brightness == Brightness.dark;
    final activeLocale = widget.locale ?? Localizations.localeOf(context);
    final isMl = activeLocale.languageCode == 'ml';
    final type = SxTypography.forLocale(
      activeLocale,
      inkPrimary: ext.inkPrimary,
      inkSecondary: ext.inkSecondary,
      inkMuted: ext.inkMuted,
    );
    final session = widget.session;
    final isVerified = session?.isVerified ?? false;

    return Semantics(
      container: true,
      label: isMl ? 'സർക്കാർ തിരിച്ചറിയൽ പരിശോധന' : 'Government ID KYC Verification',
      child: Container(
        padding: const EdgeInsets.all(SxSpacing.lg),
        decoration: BoxDecoration(
          color: ext.surface,
          borderRadius: BorderRadius.circular(SxRadius.md),
          border: Border.all(color: ext.borderSubtle),
        ),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.stretch,
          mainAxisSize: MainAxisSize.min,
          children: <Widget>[
            Wrap(
              alignment: WrapAlignment.spaceBetween,
              crossAxisAlignment: WrapCrossAlignment.center,
              spacing: SxSpacing.sm,
              runSpacing: SxSpacing.xs,
              children: <Widget>[
                Row(
                  mainAxisSize: MainAxisSize.min,
                  children: <Widget>[
                    Icon(Icons.shield_outlined, size: 20, color: ext.primary),
                    const SizedBox(width: SxSpacing.xs),
                    Flexible(
                      child: Text(
                        isMl
                            ? 'സർക്കാർ ID പരിശോധന (KYC)'
                            : 'Government ID KYC',
                        style: type.title,
                        textHeightBehavior: SxTypography.safeTextHeightBehavior,
                      ),
                    ),
                  ],
                ),
                if (isVerified)
                  SxIdVerifiedShieldBadge(
                    locale: activeLocale,
                    compact: true,
                  ),
              ],
            ),
            const SizedBox(height: SxSpacing.xs),
            Text(
              isMl
                  ? 'Sell-Ox ഒരിക്കലും നിങ്ങളുടെ ആധാർ / പാൻ നമ്പറുകൾ ശേഖരിക്കുകയോ സൂക്ഷിക്കുകയോ ചെയ്യുന്നില്ല. ടോക്കണൈസ് ചെയ്ത സെഷൻ വഴി മാത്രമാണ് പരിശോധന.'
                  : 'Sell-Ox never collects or stores raw Aadhaar or PAN numbers. Verification runs via an external tokenized KYC session.',
              style: type.bodySm,
              textHeightBehavior: SxTypography.safeTextHeightBehavior,
            ),
            if (session != null) ...<Widget>[
              const SizedBox(height: SxSpacing.md),
              Container(
                padding: const EdgeInsets.all(SxSpacing.md),
                decoration: BoxDecoration(
                  color: ext.surfaceMuted,
                  borderRadius: BorderRadius.circular(SxRadius.sm),
                ),
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: <Widget>[
                    if (session.maskedTarget != null) ...<Widget>[
                      Text(
                        '${isMl ? 'മാസ്ക് ചെയ്ത ID' : 'Masked ID'}: ${session.maskedTarget}',
                        key: const ValueKey<String>('govt_id_masked_target'),
                        style: type.mono,
                        textHeightBehavior: SxTypography.safeTextHeightBehavior,
                      ),
                      const SizedBox(height: 4),
                    ],
                    Text(
                      '${isMl ? 'ടോക്കൺ റഫറൻസ്' : 'Token ref'}: ${session.providerRef}',
                      key: const ValueKey<String>('govt_id_provider_ref'),
                      style: type.caption.copyWith(
                        fontFamily: SxTypography.monoFamily,
                      ),
                      textHeightBehavior: SxTypography.safeTextHeightBehavior,
                    ),
                    if (session.status == VerificationStatus.rejected &&
                        session.rejectedReason != null &&
                        session.rejectedReason!.trim().isNotEmpty) ...<Widget>[
                      const SizedBox(height: 4),
                      Text(
                        session.rejectedReason!.trim(),
                        style: type.caption.copyWith(
                          color: isDark
                              ? SxColors.dangerRedTextDark
                              : SxColors.dangerRedTextLight,
                        ),
                        textHeightBehavior: SxTypography.safeTextHeightBehavior,
                      ),
                    ],
                  ],
                ),
              ),
            ],
            if (!isVerified) ...<Widget>[
              const SizedBox(height: SxSpacing.md),
              Wrap(
                spacing: SxSpacing.xs,
                runSpacing: SxSpacing.xs,
                children: GovtIdDocumentType.values.map((docType) {
                  final selected = _selectedDocType == docType;
                  return ChoiceChip(
                    key: ValueKey<String>('govt_id_doc_${docType.wireValue}'),
                    avatar: Icon(docType.icon, size: 16, color: ext.inkPrimary),
                    label: Text(
                      docType.labelFor(activeLocale),
                      style: type.bodySm.copyWith(color: ext.inkPrimary),
                      textHeightBehavior: SxTypography.safeTextHeightBehavior,
                    ),
                    selected: selected,
                    selectedColor: ext.primarySoft,
                    materialTapTargetSize: MaterialTapTargetSize.padded,
                    onSelected: (_) =>
                        setState(() => _selectedDocType = docType),
                  );
                }).toList(growable: false),
              ),
              const SizedBox(height: SxSpacing.md),
              FilledButton.icon(
                key: const ValueKey<String>('govt_id_launch_kyc_button'),
                onPressed: widget.isLaunching
                    ? null
                    : () => widget.onLaunchTokenizedKyc(_selectedDocType),
                style: FilledButton.styleFrom(
                  backgroundColor: ext.ctaBg,
                  foregroundColor: ext.onPrimary,
                  minimumSize:
                      const Size(double.infinity, SxSpacing.touchMin),
                ),
                icon: widget.isLaunching
                    ? SizedBox(
                        width: 16,
                        height: 16,
                        child: CircularProgressIndicator(
                          strokeWidth: 2,
                          color: ext.onPrimary,
                        ),
                      )
                    : const Icon(Icons.open_in_new_rounded, size: 18),
                label: Text(
                  session?.status == VerificationStatus.pending
                      ? (isMl
                          ? 'KYC സെഷൻ തുടരുക'
                          : 'Resume tokenized KYC session')
                      : (isMl
                          ? '${_selectedDocType.labelFor(activeLocale)} വഴി പരിശോധിക്കുക'
                          : 'Verify via ${_selectedDocType.labelFor(activeLocale)}'),
                  textHeightBehavior: SxTypography.safeTextHeightBehavior,
                ),
              ),
            ],
          ],
        ),
      ),
    );
  }
}
