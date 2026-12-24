/// English-only listing content policy (mirrors `@sellox/contracts` `englishText.ts`).
///
/// Listing titles, descriptions and free-text attributes are stored in English so search,
/// filters and MCP results stay uniform. UI chrome is translated per user locale.
final RegExp _nonLatinLetter = RegExp(r'(?![\p{Script=Latin}])\p{L}', unicode: true);

bool containsNonEnglishScript(String text) => _nonLatinLetter.hasMatch(text);

bool attributesContainNonEnglish(Map<String, Object?> attributes) {
  for (final value in attributes.values) {
    if (value is String && containsNonEnglishScript(value)) return true;
    if (value is List &&
        value.any((v) => v is String && containsNonEnglishScript(v))) {
      return true;
    }
  }
  return false;
}

const String kEnglishOnlyMessage =
    'Please write listing details in English. Buyers see them in their own language settings automatically.';
const String kEnglishOnlyMessageMl =
    'ലിസ്റ്റിംഗ് വിവരങ്ങൾ ഇംഗ്ലീഷിൽ എഴുതുക. വാങ്ങുന്നവർക്ക് അവരുടെ ഭാഷാ ക്രമീകരണത്തിൽ കാണാം.';
