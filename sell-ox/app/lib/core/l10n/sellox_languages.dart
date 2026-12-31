import 'package:flutter/widgets.dart';
import 'package:sellox/core/l10n/l10n_coverage.g.dart';

/// Availability status for a platform UI language in the language picker.
enum LanguageStatus {
  /// 100% translated and reviewed by a native speaker.
  full,

  /// 100% translated and validated, pending native speaker review.
  beta,

  /// Incomplete catalog; shown greyed out under "Coming soon".
  hidden,
}

/// One supported platform UI language. Listing content itself always stays English.
@immutable
class SellOxLanguage {
  const SellOxLanguage({
    required this.code,
    required this.englishName,
    required this.nativeName,
    required this.script,
    this.rtl = false,
    this.reviewed = false,
  });

  final String code;
  final String englishName;
  final String nativeName;

  /// ISO 15924 script code (mirrors `@sellox/contracts` `languages.ts`).
  final String script;

  final bool rtl;

  /// `true` once a native speaker reviewed the UI catalog; others show a Beta badge.
  final bool reviewed;

  /// Live picker availability derived from generated coverage (`l10n_coverage.g.dart`).
  LanguageStatus get status {
    final count = kL10nKeyCount[code] ?? 0;
    if (kL10nTemplateKeyCount == 0 || count < kL10nTemplateKeyCount) {
      return LanguageStatus.hidden;
    }
    return reviewed ? LanguageStatus.full : LanguageStatus.beta;
  }

  bool get isAvailable => status != LanguageStatus.hidden;

  Locale get locale => Locale(code);
}

/// English + all 22 scheduled Indian languages (mirrors `@sellox/contracts` `languages.ts`).
abstract final class SellOxLanguages {
  static const List<SellOxLanguage> all = <SellOxLanguage>[
    SellOxLanguage(code: 'en', englishName: 'English', nativeName: 'English', script: 'Latn', reviewed: true),
    SellOxLanguage(code: 'hi', englishName: 'Hindi', nativeName: 'हिन्दी', script: 'Deva'),
    SellOxLanguage(code: 'ml', englishName: 'Malayalam', nativeName: 'മലയാളം', script: 'Mlym', reviewed: true),
    SellOxLanguage(code: 'ta', englishName: 'Tamil', nativeName: 'தமிழ்', script: 'Taml'),
    SellOxLanguage(code: 'te', englishName: 'Telugu', nativeName: 'తెలుగు', script: 'Telu'),
    SellOxLanguage(code: 'kn', englishName: 'Kannada', nativeName: 'ಕನ್ನಡ', script: 'Knda'),
    SellOxLanguage(code: 'mr', englishName: 'Marathi', nativeName: 'मराठी', script: 'Deva'),
    SellOxLanguage(code: 'bn', englishName: 'Bengali', nativeName: 'বাংলা', script: 'Beng'),
    SellOxLanguage(code: 'gu', englishName: 'Gujarati', nativeName: 'ગુજરાતી', script: 'Gujr'),
    SellOxLanguage(code: 'pa', englishName: 'Punjabi', nativeName: 'ਪੰਜਾਬੀ', script: 'Guru'),
    SellOxLanguage(code: 'or', englishName: 'Odia', nativeName: 'ଓଡ଼ିଆ', script: 'Orya'),
    SellOxLanguage(code: 'as', englishName: 'Assamese', nativeName: 'অসমীয়া', script: 'Beng'),
    SellOxLanguage(code: 'ur', englishName: 'Urdu', nativeName: 'اردو', script: 'Arab', rtl: true),
    SellOxLanguage(code: 'mai', englishName: 'Maithili', nativeName: 'मैथिली', script: 'Deva'),
    SellOxLanguage(code: 'sat', englishName: 'Santali', nativeName: 'ᱥᱟᱱᱛᱟᱞᱤ', script: 'Olck'),
    SellOxLanguage(code: 'ks', englishName: 'Kashmiri', nativeName: 'کٲشُر', script: 'Arab', rtl: true),
    SellOxLanguage(code: 'ne', englishName: 'Nepali', nativeName: 'नेपाली', script: 'Deva'),
    SellOxLanguage(code: 'sd', englishName: 'Sindhi', nativeName: 'سنڌي', script: 'Arab', rtl: true),
    SellOxLanguage(code: 'kok', englishName: 'Konkani', nativeName: 'कोंकणी', script: 'Deva'),
    SellOxLanguage(code: 'doi', englishName: 'Dogri', nativeName: 'डोगरी', script: 'Deva'),
    SellOxLanguage(code: 'mni', englishName: 'Manipuri (Meitei)', nativeName: 'ꯃꯤꯇꯩꯂꯣꯟ', script: 'Mtei'),
    SellOxLanguage(code: 'brx', englishName: 'Bodo', nativeName: 'बड़ो', script: 'Deva'),
    SellOxLanguage(code: 'sa', englishName: 'Sanskrit', nativeName: 'संस्कृतम्', script: 'Deva'),
  ];

  /// Languages at 100% translation coverage (`full` or `beta`).
  static List<SellOxLanguage> get available =>
      all.where((l) => l.isAvailable).toList(growable: false);

  /// Incomplete languages displayed disabled under "Coming soon".
  static List<SellOxLanguage> get comingSoon =>
      all.where((l) => !l.isAvailable).toList(growable: false);

  static SellOxLanguage? byCode(String? code) {
    if (code == null) return null;
    final base = code.trim().toLowerCase().split(RegExp(r'[-_]')).first;
    for (final l in all) {
      if (l.code == base) return l;
    }
    return null;
  }

  static bool isAvailableCode(String? code) => byCode(code)?.isAvailable ?? false;

  static bool isRtl(String? code) => byCode(code)?.rtl ?? false;
}
