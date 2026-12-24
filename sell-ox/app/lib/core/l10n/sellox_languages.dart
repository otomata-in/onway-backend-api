import 'package:flutter/widgets.dart';

/// One supported platform UI language. Listing content itself always stays English.
@immutable
class SellOxLanguage {
  const SellOxLanguage({
    required this.code,
    required this.englishName,
    required this.nativeName,
    this.rtl = false,
    this.reviewed = false,
  });

  final String code;
  final String englishName;
  final String nativeName;
  final bool rtl;

  /// `true` once a native speaker reviewed the UI catalog; others show a Beta badge.
  final bool reviewed;

  Locale get locale => Locale(code);
}

/// English + all 22 scheduled Indian languages (mirrors `@sellox/contracts` `languages.ts`).
abstract final class SellOxLanguages {
  static const List<SellOxLanguage> all = <SellOxLanguage>[
    SellOxLanguage(code: 'en', englishName: 'English', nativeName: 'English', reviewed: true),
    SellOxLanguage(code: 'hi', englishName: 'Hindi', nativeName: 'हिन्दी'),
    SellOxLanguage(code: 'ml', englishName: 'Malayalam', nativeName: 'മലയാളം', reviewed: true),
    SellOxLanguage(code: 'ta', englishName: 'Tamil', nativeName: 'தமிழ்'),
    SellOxLanguage(code: 'te', englishName: 'Telugu', nativeName: 'తెలుగు'),
    SellOxLanguage(code: 'kn', englishName: 'Kannada', nativeName: 'ಕನ್ನಡ'),
    SellOxLanguage(code: 'mr', englishName: 'Marathi', nativeName: 'मराठी'),
    SellOxLanguage(code: 'bn', englishName: 'Bengali', nativeName: 'বাংলা'),
    SellOxLanguage(code: 'gu', englishName: 'Gujarati', nativeName: 'ગુજરાતી'),
    SellOxLanguage(code: 'pa', englishName: 'Punjabi', nativeName: 'ਪੰਜਾਬੀ'),
    SellOxLanguage(code: 'or', englishName: 'Odia', nativeName: 'ଓଡ଼ିଆ'),
    SellOxLanguage(code: 'as', englishName: 'Assamese', nativeName: 'অসমীয়া'),
    SellOxLanguage(code: 'ur', englishName: 'Urdu', nativeName: 'اردو', rtl: true),
    SellOxLanguage(code: 'mai', englishName: 'Maithili', nativeName: 'मैथिली'),
    SellOxLanguage(code: 'sat', englishName: 'Santali', nativeName: 'ᱥᱟᱱᱛᱟᱞᱤ'),
    SellOxLanguage(code: 'ks', englishName: 'Kashmiri', nativeName: 'کٲشُر', rtl: true),
    SellOxLanguage(code: 'ne', englishName: 'Nepali', nativeName: 'नेपाली'),
    SellOxLanguage(code: 'sd', englishName: 'Sindhi', nativeName: 'سنڌي', rtl: true),
    SellOxLanguage(code: 'kok', englishName: 'Konkani', nativeName: 'कोंकणी'),
    SellOxLanguage(code: 'doi', englishName: 'Dogri', nativeName: 'डोगरी'),
    SellOxLanguage(code: 'mni', englishName: 'Manipuri (Meitei)', nativeName: 'মৈতৈলোন্'),
    SellOxLanguage(code: 'brx', englishName: 'Bodo', nativeName: 'बड़ो'),
    SellOxLanguage(code: 'sa', englishName: 'Sanskrit', nativeName: 'संस्कृतम्'),
  ];

  static SellOxLanguage? byCode(String? code) {
    if (code == null) return null;
    final base = code.trim().toLowerCase().split(RegExp(r'[-_]')).first;
    for (final l in all) {
      if (l.code == base) return l;
    }
    return null;
  }

  static bool isRtl(String? code) => byCode(code)?.rtl ?? false;
}
