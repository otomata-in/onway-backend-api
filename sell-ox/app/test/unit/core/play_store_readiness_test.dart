import 'dart:convert';
import 'package:sellox/core/l10n/generated/app_localizations.dart';
import 'dart:io';
import 'dart:typed_data';
import 'dart:ui';

import 'package:dio/dio.dart';
import 'package:flutter/material.dart';
import 'package:flutter_localizations/flutter_localizations.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:sellox/core/config/bootstrap_provider.dart';
import 'package:sellox/core/l10n/locale_provider.dart';
import 'package:sellox/core/telemetry/crash_reporter.dart';
import 'package:sellox/core/theme/sellox_mode_theme_extension.dart';
import 'package:sellox/core/widgets/sx_force_update_gate.dart';
import 'package:url_launcher/url_launcher.dart';

class _RecordingHttpClientAdapter implements HttpClientAdapter {
  _RecordingHttpClientAdapter({this.shouldThrowOffline = false});

  final bool shouldThrowOffline;
  final List<RequestOptions> requests = <RequestOptions>[];

  @override
  Future<ResponseBody> fetch(
    RequestOptions options,
    Stream<Uint8List>? requestStream,
    Future<void>? cancelFuture,
  ) async {
    requests.add(options);
    if (shouldThrowOffline) {
      throw DioException.connectionError(
        requestOptions: options,
        reason: 'Simulated offline network failure',
      );
    }
    return ResponseBody.fromString(
      '{"id":"event123"}',
      200,
      headers: <String, List<String>>{
        Headers.contentTypeHeader: <String>['application/json'],
      },
    );
  }

  @override
  void close({bool force = false}) {}
}

class _FixedBootstrapNotifier extends BootstrapConfigNotifier {
  _FixedBootstrapNotifier(this._config);

  final BootstrapConfig _config;

  @override
  Future<BootstrapConfig> build() async => _config;
}

Widget _buildGateHarness({
  required BootstrapConfig config,
  required Widget child,
  Locale locale = const Locale('en'),
  StoreUriLauncher? urlLauncher,
}) {
  return ProviderScope(
    overrides: <Override>[
      initialLocaleProvider.overrideWithValue(locale),
      bootstrapProvider.overrideWith(() => _FixedBootstrapNotifier(config)),
    ],
    child: MaterialApp(
      locale: locale,
      supportedLocales: SellOxLocales.supported,
      localizationsDelegates: const <LocalizationsDelegate<dynamic>>[
        AppLocalizations.delegate,
        GlobalMaterialLocalizations.delegate,
        GlobalWidgetsLocalizations.delegate,
        GlobalCupertinoLocalizations.delegate,
      ],
      theme: buildSellOxTheme(
        modeKey: 'all',
        brightness: Brightness.light,
        locale: locale,
      ),
      home: SxForceUpdateGate(
        urlLauncher: urlLauncher,
        child: child,
      ),
    ),
  );
}

void main() {
  group('SellOxCrashReporter PII scrubbing & Sentry DSN parsing', () {
    test('scrubPii redacts phone numbers, emails, Bearer JWTs, and sx_* tokens', () {
      const jwt =
          'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.'
          'eyJzdWIiOiJ1c2VyXzk4NzY1NDMyMTAiLCJyb2xlIjoidXNlciJ9.'
          'SflKxwRJSMeKKF2QT4fwpMeJf36POk6yJV_adQssw5c';
      const rawMessage =
          'Auth failed for arun.kumar+tvpm@sellox.app / +919876543210 '
          '(alt +91 94470 12345, local 9895011223) with Authorization: Bearer $jwt '
          'and MCP keys sx_pat_live_9988776655abcd / sx_pub_client_AbC-123_xyz '
          'on release sellox@1.0.0+1 at line 42:17';

      final scrubbed = SellOxCrashReporter.scrubPii(rawMessage);

      expect(scrubbed, isNot(contains('arun.kumar')));
      expect(scrubbed, isNot(contains('onwaymarket.in')));
      expect(scrubbed, isNot(contains('9876543210')));
      expect(scrubbed, isNot(contains('94470')));
      expect(scrubbed, isNot(contains('9895011223')));
      expect(scrubbed, isNot(contains('eyJhbGci')));
      expect(scrubbed, isNot(contains('sx_pat_')));
      expect(scrubbed, isNot(contains('sx_pub_')));
      expect(scrubbed, contains('[REDACTED]'));
      // Non-PII diagnostics remain intact.
      expect(scrubbed, contains('sellox@1.0.0+1'));
      expect(scrubbed, contains('line 42:17'));
    });

    test('ParsedSentryDsn.tryParse parses valid DSNs and rejects malformed values', () {
      final standard = ParsedSentryDsn.tryParse(
        'https://abc123PublicKey@o450000.ingest.sentry.io/987654',
      );
      expect(standard, isNotNull);
      expect(standard!.publicKey, 'abc123PublicKey');
      expect(standard.host, 'o450000.ingest.sentry.io');
      expect(standard.projectId, '987654');
      expect(
        standard.storeUri.toString(),
        'https://o450000.ingest.sentry.io/api/987654/store/',
      );
      expect(standard.storeUri.userInfo, isEmpty);
      expect(standard.sentryAuthHeader, contains('sentry_key=abc123PublicKey'));

      final selfHosted = ParsedSentryDsn.tryParse(
        'https://pubKey99:secretKey@sentry.example.org:8443/custom/42',
      );
      expect(selfHosted, isNotNull);
      expect(selfHosted!.publicKey, 'pubKey99');
      expect(selfHosted.projectId, '42');
      expect(
        selfHosted.storeUri.toString(),
        'https://sentry.example.org:8443/custom/api/42/store/',
      );

      expect(ParsedSentryDsn.tryParse(''), isNull);
      expect(ParsedSentryDsn.tryParse('   '), isNull);
      expect(
        ParsedSentryDsn.tryParse('http://insecureKey@sentry.io/123'),
        isNull,
      );
      expect(
        ParsedSentryDsn.tryParse('https://sentry.io/123'),
        isNull,
      );
      expect(
        ParsedSentryDsn.tryParse('https://pubKey@sentry.io/'),
        isNull,
      );
    });

    test('reportError POSTs scrubbed Sentry store event and survives offline failure', () async {
      final adapter = _RecordingHttpClientAdapter();
      final dio = Dio()..httpClientAdapter = adapter;
      final reporter = SellOxCrashReporter(
        dsn: 'https://pubKeyXYZ@o100.ingest.sentry.io/778899',
        environment: 'production',
        dio: dio,
      );

      final delivered = await reporter.reportError(
        StateError('OTP failed for +919876543210 and user@example.com'),
        StackTrace.fromString(
          '#0 AuthRepo.verify (token=sx_pat_secret123) package:sellox/auth.dart:19:5',
        ),
        context: 'Bearer eyJhbGciOiJIUzI1NiJ9.eyJ1IjoxfQ.sig_123',
      );

      expect(delivered, isTrue);
      expect(adapter.requests, hasLength(1));

      final req = adapter.requests.single;
      expect(
        req.uri.toString(),
        'https://o100.ingest.sentry.io/api/778899/store/',
      );
      expect(req.headers['X-Sentry-Auth'], contains('sentry_key=pubKeyXYZ'));

      final payload = req.data as Map<String, Object?>;
      expect(payload['platform'], 'flutter');
      expect(payload['environment'], 'production');
      expect(payload['release'], 'sellox@1.0.0+1');

      final serialized = jsonEncode(payload);
      expect(serialized, isNot(contains('9876543210')));
      expect(serialized, isNot(contains('user@example.com')));
      expect(serialized, isNot(contains('sx_pat_secret123')));
      expect(serialized, isNot(contains('eyJhbGciOiJIUzI1NiJ9')));
      expect(serialized, contains('[REDACTED]'));

      // Offline resilience: never throws or loops when network fails.
      final offlineDio = Dio()
        ..httpClientAdapter =
            _RecordingHttpClientAdapter(shouldThrowOffline: true);
      final offlineReporter = SellOxCrashReporter(
        dsn: 'https://pubKeyXYZ@o100.ingest.sentry.io/778899',
        environment: 'production',
        dio: offlineDio,
      );
      final offlineResult = await offlineReporter.reportError(
        Exception('Socket disconnected'),
        StackTrace.current,
      );
      expect(offlineResult, isFalse);
    });

    test('install hooks FlutterError.onError and PlatformDispatcher.onError with PII scrubbing', () {
      final logs = <String>[];
      final restore = SellOxCrashReporter.install(
        dsn: '',
        logger: logs.add,
      );
      addTearDown(restore);

      FlutterError.onError?.call(
        FlutterErrorDetails(
          exception: Exception('Leak check test@sellox.app +919999988888'),
          stack: StackTrace.fromString('#0 main (sx_pub_tok999)'),
        ),
      );

      final handled = PlatformDispatcher.instance.onError?.call(
        Exception('Async error Bearer eyJhbGciOiJIUzI1NiJ9.eyJhIjoxfQ.xyz123'),
        StackTrace.empty,
      );

      expect(handled, isTrue);
      expect(logs, hasLength(2));
      expect(logs.join('\n'), isNot(contains('test@sellox.app')));
      expect(logs.join('\n'), isNot(contains('9999988888')));
      expect(logs.join('\n'), isNot(contains('sx_pub_tok999')));
      expect(logs.join('\n'), isNot(contains('eyJhbGciOiJIUzI1NiJ9')));
      expect(logs.join('\n'), contains('[REDACTED]'));
    });
  });

  group('SxForceUpdateGate widget & Play Store deep-link fallback', () {
    testWidgets('passes child through untouched when forceUpdate is false', (
      WidgetTester tester,
    ) async {
      var childTapped = false;
      const config = BootstrapConfig(
        mapTileUrl: 'https://tile.openstreetmap.org/{z}/{x}/{y}.png',
        mapDarkTileUrl: 'https://tile.openstreetmap.org/{z}/{x}/{y}.png',
        mapTileAttribution: '© OpenStreetMap contributors',
        forceUpdate: false,
        latestVersion: <String, String>{'android': '1.2.0'},
      );

      await tester.pumpWidget(
        _buildGateHarness(
          config: config,
          child: Scaffold(
            body: Center(
              child: ElevatedButton(
                onPressed: () => childTapped = true,
                child: const Text('Explore Marketplace'),
              ),
            ),
          ),
        ),
      );
      await tester.pumpAndSettle();

      expect(find.text('Explore Marketplace'), findsOneWidget);
      expect(find.byKey(SxForceUpdateGate.overlayKey), findsNothing);
      expect(find.text('Update Required'), findsNothing);

      await tester.tap(find.text('Explore Marketplace'));
      expect(childTapped, isTrue);
    });

    testWidgets('renders English Play Store prompt and launches market:// URI when forceUpdate is true', (
      WidgetTester tester,
    ) async {
      final launchedUris = <Uri>[];
      var backgroundTapped = false;

      const config = BootstrapConfig(
        mapTileUrl: 'https://tile.openstreetmap.org/{z}/{x}/{y}.png',
        mapDarkTileUrl: 'https://tile.openstreetmap.org/{z}/{x}/{y}.png',
        mapTileAttribution: '© OpenStreetMap contributors',
        forceUpdate: true,
        latestVersion: <String, String>{'android': '2.4.0'},
      );

      await tester.pumpWidget(
        _buildGateHarness(
          config: config,
          urlLauncher: (
            Uri uri, {
            LaunchMode mode = LaunchMode.externalApplication,
          }) async {
            launchedUris.add(uri);
            return true;
          },
          child: Scaffold(
            body: Center(
              child: ElevatedButton(
                onPressed: () => backgroundTapped = true,
                child: const Text('Hidden Child Button'),
              ),
            ),
          ),
        ),
      );
      await tester.pumpAndSettle();

      expect(find.byKey(SxForceUpdateGate.overlayKey), findsOneWidget);
      expect(find.text('Update Required'), findsOneWidget);
      expect(find.text('Latest version: 2.4.0'), findsOneWidget);
      expect(find.text('Update on Google Play'), findsOneWidget);
      expect(backgroundTapped, isFalse);

      await tester.tap(find.byKey(SxForceUpdateGate.updateButtonKey));
      await tester.pump();

      expect(launchedUris, <Uri>[
        Uri.parse('market://details?id=app.sellox.android'),
      ]);
    });

    testWidgets('renders Malayalam Play Store prompt and falls back to HTTPS Play Store URL', (
      WidgetTester tester,
    ) async {
      final launchedUris = <Uri>[];
      const config = BootstrapConfig(
        mapTileUrl: 'https://tile.openstreetmap.org/{z}/{x}/{y}.png',
        mapDarkTileUrl: 'https://tile.openstreetmap.org/{z}/{x}/{y}.png',
        mapTileAttribution: '© OpenStreetMap contributors',
        forceUpdate: true,
        latestVersion: <String, String>{'android': '2.4.0'},
      );

      await tester.pumpWidget(
        _buildGateHarness(
          config: config,
          locale: SellOxLocales.malayalam,
          urlLauncher: (
            Uri uri, {
            LaunchMode mode = LaunchMode.externalApplication,
          }) async {
            launchedUris.add(uri);
            if (uri.scheme == 'market') {
              return false;
            }
            return true;
          },
          child: const Scaffold(body: Text('Background')),
        ),
      );
      await tester.pumpAndSettle();

      expect(find.text('അപ്‌ഡേറ്റ് ആവശ്യമാണ്'), findsOneWidget);
      expect(find.text('പുതിയ പതിപ്പ്: 2.4.0'), findsOneWidget);
      expect(
        find.text('Google Play-യിൽ അപ്‌ഡേറ്റ് ചെയ്യുക'),
        findsOneWidget,
      );

      await tester.tap(find.byKey(SxForceUpdateGate.updateButtonKey));
      await tester.pump();

      expect(launchedUris, <Uri>[
        Uri.parse('market://details?id=app.sellox.android'),
        Uri.parse(
          'https://play.google.com/store/apps/details?id=app.sellox.android',
        ),
      ]);
    });
  });

  group('Production environment configuration (env/prod.json)', () {
    test('uses live OpenStreetMap fallback tile URLs out of the box', () {
      final prodFile = File('env/prod.json');
      expect(prodFile.existsSync(), isTrue);

      final decoded =
          jsonDecode(prodFile.readAsStringSync()) as Map<String, Object?>;
      expect(
        decoded['MAP_TILE_URL'],
        'https://tile.openstreetmap.org/{z}/{x}/{y}.png',
      );
      expect(
        decoded['MAP_DARK_TILE_URL'],
        'https://tile.openstreetmap.org/{z}/{x}/{y}.png',
      );
    });
  });
}
