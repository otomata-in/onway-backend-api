import 'package:flutter/foundation.dart';
import 'package:sellox/core/l10n/generated/app_localizations.dart';

/// Bilingual text pair `{ en, ml }` returned by `GET /v1/me/referrals`.
@immutable
class BilingualCopy {
  const BilingualCopy({
    required this.en,
    required this.ml,
  });

  factory BilingualCopy.fromJson(
    Object? raw, {
    String fallbackEn = '',
    String? fallbackMl,
  }) {
    if (raw is Map<Object?, Object?>) {
      final en = (raw['en']?.toString() ?? fallbackEn).trim();
      final ml = (raw['ml']?.toString() ?? fallbackMl ?? en).trim();
      return BilingualCopy(
        en: en.isNotEmpty ? en : fallbackEn,
        ml: ml.isNotEmpty ? ml : (fallbackMl ?? en),
      );
    }
    if (raw is String && raw.trim().isNotEmpty) {
      final text = raw.trim();
      return BilingualCopy(en: text, ml: fallbackMl ?? text);
    }
    return BilingualCopy(en: fallbackEn, ml: fallbackMl ?? fallbackEn);
  }

  final String en;
  final String ml;

  String resolve(AppLocalizations l10n) =>
      l10n.localeName.startsWith('ml') ? ml : en;

  Map<String, Object?> toJson() => <String, Object?>{
        'en': en,
        'ml': ml,
      };
}

/// Visual status for each milestone in the 3-step referral ladder.
enum ReferralMilestoneStatus {
  unlocked,
  inProgress,
  locked;

  static ReferralMilestoneStatus fromWire(
    Object? raw, {
    required int currentProgress,
    required int requiredReferrals,
  }) {
    final upper = (raw?.toString() ?? '').trim().toUpperCase();
    if (upper == 'UNLOCKED' ||
        upper == 'COMPLETED' ||
        currentProgress >= requiredReferrals) {
      return ReferralMilestoneStatus.unlocked;
    }
    if (upper == 'IN_PROGRESS' || currentProgress > 0) {
      return ReferralMilestoneStatus.inProgress;
    }
    return ReferralMilestoneStatus.locked;
  }
}

/// One tier in `milestones` from `GET /v1/me/referrals`.
@immutable
class ReferralMilestone {
  const ReferralMilestone({
    required this.tier,
    required this.key,
    required this.requiredReferrals,
    required this.currentProgress,
    required this.status,
    required this.title,
    required this.description,
    this.expiresAt,
  });

  factory ReferralMilestone.fromJson(Map<String, Object?> json) {
    final tier = _readInt(json['tier'], fallback: 1);
    final req = _readInt(json['requiredReferrals'], fallback: 1);
    final cur = _readInt(json['currentProgress'], fallback: 0);
    return ReferralMilestone(
      tier: tier,
      key: (json['key']?.toString() ?? 'tier_$tier').trim(),
      requiredReferrals: req > 0 ? req : 1,
      currentProgress: cur.clamp(0, req > 0 ? req : 100),
      status: ReferralMilestoneStatus.fromWire(
        json['status'],
        currentProgress: cur,
        requiredReferrals: req > 0 ? req : 1,
      ),
      title: BilingualCopy.fromJson(json['title']),
      description: BilingualCopy.fromJson(json['description']),
      expiresAt: _tryParseDate(json['expiresAt']),
    );
  }

  final int tier;
  final String key;
  final int requiredReferrals;
  final int currentProgress;
  final ReferralMilestoneStatus status;
  final BilingualCopy title;
  final BilingualCopy description;
  final DateTime? expiresAt;

  double get progressRatio => requiredReferrals <= 0
      ? 0.0
      : (currentProgress / requiredReferrals).clamp(0.0, 1.0);

  /// Canonical 3-step referral reward ladder fallback when API returns empty milestones.
  static List<ReferralMilestone> defaultLadder({
    required int qualifiedReferralsCount,
    DateTime? tier3ExpiresAt,
  }) {
    final c = qualifiedReferralsCount < 0 ? 0 : qualifiedReferralsCount;
    return <ReferralMilestone>[
      ReferralMilestone(
        tier: 1,
        key: 'MONTHLY_50_ADS',
        requiredReferrals: 1,
        currentProgress: c.clamp(0, 1),
        status: c >= 1
            ? ReferralMilestoneStatus.unlocked
            : ReferralMilestoneStatus.inProgress,
        title: const BilingualCopy(
          en: 'Every Friend · +5 Ads / Month',
          ml: 'ഓരോ സുഹൃത്തിനും · മാസം +5 പരസ്യങ്ങൾ',
        ),
        description: const BilingualCopy(
          en: 'You start with 5 free ads a month. Each verified friend adds 5 more, up to 50 friends. Rewards last 1 year.',
          ml: 'ആദ്യം മാസം 5 പരസ്യങ്ങൾ. ഓരോ സുഹൃത്തിനും 5 വീതം കൂടി (പരമാവധി 50 പേർ), 1 വർഷം സജീവം.',
        ),
      ),
      ReferralMilestone(
        tier: 2,
        key: 'FREE_5_BOOSTS_5D',
        requiredReferrals: 3,
        currentProgress: c.clamp(0, 3),
        status: c >= 3
            ? ReferralMilestoneStatus.unlocked
            : (c >= 1
                ? ReferralMilestoneStatus.inProgress
                : ReferralMilestoneStatus.locked),
        title: const BilingualCopy(
          en: 'Every 3rd Friend · 3 Free Boosts (5 Days Each)',
          ml: 'ഓരോ 3-ാമത്തെ സുഹൃത്തിനും · 3 സൗജന്യ ബൂസ്റ്റ് (5 ദിവസം വീതം)',
        ),
        description: const BilingualCopy(
          en: 'Friends 3, 6, 9 … 48 each unlock 3 free 5-day Promoted boosts.',
          ml: 'മൊത്തം 3 സുഹൃത്തുക്കളെ ചേർക്കുമ്പോൾ 5 ദിവസത്തെ 5 സൗജന്യ പ്രമോട്ട് ബൂസ്റ്റുകൾ ലഭിക്കും.',
        ),
      ),
      ReferralMilestone(
        tier: 3,
        key: 'BONUS_10_ADS_3M',
        requiredReferrals: 5,
        currentProgress: c.clamp(0, 5),
        status: c >= 5
            ? ReferralMilestoneStatus.unlocked
            : (c >= 3
                ? ReferralMilestoneStatus.inProgress
                : ReferralMilestoneStatus.locked),
        title: const BilingualCopy(
          en: 'Level 50 · 255 Ads / Month',
          ml: 'ലെവൽ 50 · മാസം 255 പരസ്യങ്ങൾ',
        ),
        description: const BilingualCopy(
          en: 'Refer 50 verified friends to reach the maximum 255 ads a month.',
          ml: '50 സുഹൃത്തുക്കളെ ചേർത്താൽ മാസം 255 പരസ്യങ്ങൾ വരെ.',
        ),
        expiresAt: tier3ExpiresAt,
      ),
    ];
  }
}

/// Recent invitee row from `recentReferrals` in `GET /v1/me/referrals`.
@immutable
class RecentReferralEntry {
  const RecentReferralEntry({
    required this.id,
    required this.inviteeDisplayNameMasked,
    required this.status,
    this.qualifiedAt,
    this.createdAt,
  });

  factory RecentReferralEntry.fromJson(Map<String, Object?> json) {
    return RecentReferralEntry(
      id: (json['id']?.toString() ?? '').trim(),
      inviteeDisplayNameMasked:
          (json['inviteeDisplayNameMasked']?.toString() ?? 'Friend').trim(),
      status: (json['status']?.toString() ?? 'PENDING').trim().toUpperCase(),
      qualifiedAt: _tryParseDate(json['qualifiedAt']),
      createdAt: _tryParseDate(json['createdAt']),
    );
  }

  final String id;
  final String inviteeDisplayNameMasked;
  final String status;
  final DateTime? qualifiedAt;
  final DateTime? createdAt;

  bool get isQualified =>
      status == 'QUALIFIED' || status == 'VERIFIED' || qualifiedAt != null;
}

/// Complete referral & rewards hub snapshot from `GET /v1/me/referrals`.
@immutable
class MeReferralSummary {
  const MeReferralSummary({
    required this.referralCode,
    required this.shareUrl,
    required this.shareMessage,
    this.qualifiedReferralsCount = 0,
    this.pendingReferralsCount = 0,
    this.canClaimCode = false,
    this.referredByCode,
    this.monthlyAdsLimit = 20,
    this.monthlyAdsBase = 20,
    this.monthlyAdsBonus = 0,
    this.monthlyAdsBonusExpiresAt,
    this.monthlyAdsUsed = 0,
    this.boostCreditsTotal = 0,
    this.boostCreditsUsed = 0,
    this.boostCreditsAvailable = 0,
    this.boostDurationDays = 5,
    this.paidBoostsEnabled = false,
    this.milestones = const <ReferralMilestone>[],
    this.recentReferrals = const <RecentReferralEntry>[],
  });

  factory MeReferralSummary.fromJson(Map<String, Object?> rawJson) {
    final json = _unwrapData(rawJson);
    final code = (json['referralCode']?.toString() ?? 'SX-INVITE').trim();
    final rawShareUrl = (json['shareUrl']?.toString() ?? '').trim();
    final shareUrl = rawShareUrl.isNotEmpty
        ? rawShareUrl
        : 'https://onwaymarket.in/invite/$code';

    final defaultEnMsg =
        'Join me on Sell-Ox! Use my invite code $code to buy & sell locally: $shareUrl';
    final defaultMlMsg =
        'Sell-Ox-ൽ ചേരൂ! എന്റെ റഫറൽ കോഡ് $code ഉപയോഗിച്ച് പ്രാദേശികമായി വാങ്ങുകയും വിൽക്കുകയും ചെയ്യാം: $shareUrl';

    final qualified = _readInt(json['qualifiedReferralsCount']);
    final bonusExpiresAt = _tryParseDate(json['monthlyAdsBonusExpiresAt']);

    final rawMilestones = json['milestones'];
    final parsedMilestones = <ReferralMilestone>[];
    if (rawMilestones is List<Object?>) {
      for (final item in rawMilestones) {
        if (item is Map<Object?, Object?>) {
          parsedMilestones.add(
            ReferralMilestone.fromJson(Map<String, Object?>.from(item)),
          );
        }
      }
    }

    final rawRecent = json['recentReferrals'];
    final parsedRecent = <RecentReferralEntry>[];
    if (rawRecent is List<Object?>) {
      for (final item in rawRecent) {
        if (item is Map<Object?, Object?>) {
          parsedRecent.add(
            RecentReferralEntry.fromJson(Map<String, Object?>.from(item)),
          );
        }
      }
    }

    final totalCredits = _readInt(json['boostCreditsTotal']);
    final usedCredits = _readInt(json['boostCreditsUsed']);
    final availCredits = json.containsKey('boostCreditsAvailable')
        ? _readInt(json['boostCreditsAvailable'])
        : (totalCredits - usedCredits).clamp(0, totalCredits);

    return MeReferralSummary(
      referralCode: code,
      shareUrl: shareUrl,
      shareMessage: BilingualCopy.fromJson(
        json['shareMessage'],
        fallbackEn: defaultEnMsg,
        fallbackMl: defaultMlMsg,
      ),
      qualifiedReferralsCount: qualified,
      pendingReferralsCount: _readInt(json['pendingReferralsCount']),
      canClaimCode: json['canClaimCode'] == true,
      referredByCode: _nonEmpty(json['referredByCode']),
      monthlyAdsLimit: _readInt(json['monthlyAdsLimit'], fallback: 20),
      monthlyAdsBase: _readInt(json['monthlyAdsBase'], fallback: 20),
      monthlyAdsBonus: _readInt(json['monthlyAdsBonus']),
      monthlyAdsBonusExpiresAt: bonusExpiresAt,
      monthlyAdsUsed: _readInt(json['monthlyAdsUsed']),
      boostCreditsTotal: totalCredits,
      boostCreditsUsed: usedCredits,
      boostCreditsAvailable: availCredits,
      boostDurationDays: _readInt(json['boostDurationDays'], fallback: 5),
      paidBoostsEnabled: json['paidBoostsEnabled'] == true,
      milestones: parsedMilestones.isNotEmpty
          ? parsedMilestones
          : ReferralMilestone.defaultLadder(
              qualifiedReferralsCount: qualified,
              tier3ExpiresAt: bonusExpiresAt,
            ),
      recentReferrals: parsedRecent,
    );
  }

  /// Safe fallback summary when offline or uninitialized.
  factory MeReferralSummary.empty({
    String referralCode = 'SX-INVITE',
    int monthlyAdsLimit = 20,
    int boostCreditsAvailable = 0,
    int boostCreditsTotal = 0,
  }) {
    final url = 'https://onwaymarket.in/invite/$referralCode';
    return MeReferralSummary(
      referralCode: referralCode,
      shareUrl: url,
      shareMessage: BilingualCopy(
        en: 'Join me on Sell-Ox! Use my invite code $referralCode: $url',
        ml: 'Sell-Ox-ൽ ചേരൂ! എന്റെ റഫറൽ കോഡ് $referralCode ഉപയോഗിക്കുക: $url',
      ),
      monthlyAdsLimit: monthlyAdsLimit,
      boostCreditsAvailable: boostCreditsAvailable,
      boostCreditsTotal: boostCreditsTotal,
      milestones: ReferralMilestone.defaultLadder(qualifiedReferralsCount: 0),
    );
  }

  final String referralCode;
  final String shareUrl;
  final BilingualCopy shareMessage;
  final int qualifiedReferralsCount;
  final int pendingReferralsCount;
  final bool canClaimCode;
  final String? referredByCode;
  final int monthlyAdsLimit;
  final int monthlyAdsBase;
  final int monthlyAdsBonus;
  final DateTime? monthlyAdsBonusExpiresAt;
  final int monthlyAdsUsed;
  final int boostCreditsTotal;
  final int boostCreditsUsed;
  final int boostCreditsAvailable;
  final int boostDurationDays;
  final bool paidBoostsEnabled;
  final List<ReferralMilestone> milestones;
  final List<RecentReferralEntry> recentReferrals;
}

/// Result from `POST /v1/me/referrals/claim`.
@immutable
class ReferralClaimResult {
  const ReferralClaimResult({
    required this.claimed,
    required this.status,
    required this.referralCode,
    required this.message,
  });

  factory ReferralClaimResult.fromJson(Map<String, Object?> rawJson) {
    final json = _unwrapData(rawJson);
    return ReferralClaimResult(
      claimed: json['claimed'] != false,
      status: (json['status']?.toString() ?? 'CLAIMED').trim(),
      referralCode: (json['referralCode']?.toString() ?? '').trim(),
      message: (json['message']?.toString() ?? 'Referral code applied!').trim(),
    );
  }

  final bool claimed;
  final String status;
  final String referralCode;
  final String message;
}

/// Result from `POST /v1/boosts/redeem-referral`.
@immutable
class ReferralBoostRedeemResult {
  const ReferralBoostRedeemResult({
    required this.boostId,
    required this.listingId,
    this.plan = 'REFERRAL_5D',
    this.durationDays = 5,
    this.startsAt,
    this.endsAt,
    this.boostCreditsRemaining = 0,
  });

  factory ReferralBoostRedeemResult.fromJson(Map<String, Object?> rawJson) {
    final json = _unwrapData(rawJson);
    return ReferralBoostRedeemResult(
      boostId: (json['boostId']?.toString() ?? '').trim(),
      listingId: (json['listingId']?.toString() ?? '').trim(),
      plan: (json['plan']?.toString() ?? 'REFERRAL_5D').trim(),
      durationDays: _readInt(json['durationDays'], fallback: 5),
      startsAt: _tryParseDate(json['startsAt']),
      endsAt: _tryParseDate(json['endsAt']),
      boostCreditsRemaining: _readInt(json['boostCreditsRemaining']),
    );
  }

  final String boostId;
  final String listingId;
  final String plan;
  final int durationDays;
  final DateTime? startsAt;
  final DateTime? endsAt;
  final int boostCreditsRemaining;
}

Map<String, Object?> _unwrapData(Map<String, Object?> rawJson) {
  final data = rawJson['data'];
  if (data is Map<Object?, Object?>) {
    return Map<String, Object?>.from(data);
  }
  return rawJson;
}

String? _nonEmpty(Object? raw) {
  final text = raw?.toString().trim();
  return (text != null && text.isNotEmpty) ? text : null;
}

int _readInt(Object? raw, {int fallback = 0}) {
  if (raw is num) {
    return raw.toInt();
  }
  if (raw is String) {
    return int.tryParse(raw.trim()) ?? fallback;
  }
  return fallback;
}

DateTime? _tryParseDate(Object? raw) {
  if (raw == null) {
    return null;
  }
  if (raw is DateTime) {
    return raw.toUtc();
  }
  return DateTime.tryParse(raw.toString())?.toUtc();
}

