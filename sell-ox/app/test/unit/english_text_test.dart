import 'package:flutter_test/flutter_test.dart';
import 'package:sellox/core/utils/english_text.dart';

void main() {
  test('allows English, digits, symbols and emoji', () {
    expect(containsNonEnglishScript('iPhone 15 Pro 256GB — ₹48,000 😀 café'), isFalse);
    expect(containsNonEnglishScript('6 cent plot near Technopark'), isFalse);
  });

  test('flags Malayalam and other Indic scripts', () {
    expect(containsNonEnglishScript('വീട് വിൽക്കാനുണ്ട്'), isTrue);
    expect(containsNonEnglishScript('Plot പ്ലോട്ട്'), isTrue);
    expect(containsNonEnglishScript('घर बिकाऊ है'), isTrue);
    expect(attributesContainNonEnglish(<String, Object?>{'brand': 'ആപ്പിൾ'}), isTrue);
    expect(attributesContainNonEnglish(<String, Object?>{'brand': 'Apple', 'ram_gb': 8}), isFalse);
  });
}
