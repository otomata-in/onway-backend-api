import 'package:flutter/cupertino.dart';
import 'package:flutter/material.dart';
import 'package:flutter_localizations/flutter_localizations.dart';

/// Wraps a framework localizations delegate so languages Flutter's Material/Cupertino/Widgets
/// packages do not ship (e.g. Santali, Bodo, Dogri, Konkani, Manipuri, Maithili) fall back to
/// English framework strings instead of failing to load. App strings use the app ARB catalogs.
class _FallbackDelegate<T> extends LocalizationsDelegate<T> {
  const _FallbackDelegate(this._inner);

  final LocalizationsDelegate<T> _inner;

  @override
  bool isSupported(Locale locale) => true;

  @override
  Future<T> load(Locale locale) {
    final target = _inner.isSupported(locale) ? locale : const Locale('en');
    return _inner.load(target);
  }

  @override
  bool shouldReload(covariant LocalizationsDelegate<T> old) => false;
}

const List<LocalizationsDelegate<dynamic>> sellOxFrameworkDelegates =
    <LocalizationsDelegate<dynamic>>[
  _FallbackDelegate<MaterialLocalizations>(GlobalMaterialLocalizations.delegate),
  _FallbackDelegate<WidgetsLocalizations>(GlobalWidgetsLocalizations.delegate),
  _FallbackDelegate<CupertinoLocalizations>(GlobalCupertinoLocalizations.delegate),
];

