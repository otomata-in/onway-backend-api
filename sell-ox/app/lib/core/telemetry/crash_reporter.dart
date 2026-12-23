import 'dart:async';

import 'package:dio/dio.dart';
import 'package:flutter/foundation.dart';
import 'package:sellox/core/config/app_env.dart';
import 'package:uuid/uuid.dart';

/// Parsed components of a valid Sentry DSN
/// (`https://<publicKey>@<host>[/<pathPrefix>]/<projectId>`).
@immutable
class ParsedSentryDsn {
  const ParsedSentryDsn({
    required this.publicKey,
    required this.host,
    required this.projectId,
    required this.storeUri,
  });

  final String publicKey;
  final String host;
  final String projectId;
  final Uri storeUri;

  /// Builds the `X-Sentry-Auth` header for Sentry `/api/<projectId>/store/`.
  String get sentryAuthHeader =>
      'Sentry sentry_version=7, sentry_client=sellox-flutter/1.0.0, sentry_key=$publicKey';

  /// Safely parses a Sentry DSN string, returning `null` when empty or malformed.
  static ParsedSentryDsn? tryParse(String? rawDsn) {
    final trimmed = rawDsn?.trim() ?? '';
    if (trimmed.isEmpty) {
      return null;
    }

    final uri = Uri.tryParse(trimmed);
    if (uri == null || uri.scheme != 'https' || uri.host.isEmpty) {
      return null;
    }

    if (uri.userInfo.isEmpty) {
      return null;
    }
    final publicKey = uri.userInfo.split(':').first.trim();
    if (publicKey.isEmpty) {
      return null;
    }

    final segments = uri.pathSegments
        .map((String s) => s.trim())
        .where((String s) => s.isNotEmpty)
        .toList(growable: false);
    if (segments.isEmpty) {
      return null;
    }

    final projectId = segments.last;
    if (!_validProjectIdPattern.hasMatch(projectId)) {
      return null;
    }

    final pathPrefix = segments.length > 1
        ? '/${segments.sublist(0, segments.length - 1).join('/')}'
        : '';
    final hostPort = uri.hasPort ? '${uri.host}:${uri.port}' : uri.host;
    final storeUri = Uri.parse(
      'https://$hostPort$pathPrefix/api/$projectId/store/',
    );

    return ParsedSentryDsn(
      publicKey: publicKey,
      host: uri.host,
      projectId: projectId,
      storeUri: storeUri,
    );
  }

  static final RegExp _validProjectIdPattern = RegExp(r'^[A-Za-z0-9_-]+$');
}

/// Pure-Dart zero-PII crash reporter keeping Android release APK `< 25 MB`
/// with zero native Sentry SDK bloat (`PS-06`).
class SellOxCrashReporter {
  SellOxCrashReporter({
    String? dsn,
    String? environment,
    this.release = defaultRelease,
    Dio? dio,
    void Function(String message)? logger,
  })  : parsedDsn = ParsedSentryDsn.tryParse(dsn ?? AppEnv.sentryDsn),
        environment = (environment != null && environment.trim().isNotEmpty)
            ? environment.trim()
            : AppEnv.env,
        _dio = dio ?? _createDefaultTelemetryDio(),
        _logger = logger;

  static const String defaultRelease = 'sellox@1.0.0+1';
  static const String redactedPlaceholder = '[REDACTED]';
  static const Duration deliveryTimeout = Duration(seconds: 3);

  static const Uuid _uuid = Uuid();

  // Order matters: scrub JWTs and sx_pat_*/sx_pub_* tokens before emails/phones
  // so embedded digit sequences inside base64url tokens are redacted intact.
  static final RegExp _bearerJwtPattern = RegExp(
    r'(?:Bearer\s+)?eyJ[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+',
    caseSensitive: false,
  );
  static final RegExp _sellOxTokenPattern = RegExp(
    r'sx_(?:pat|pub)_[A-Za-z0-9_-]+',
  );
  static final RegExp _emailPattern = RegExp(
    r'[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}',
  );
  static final RegExp _formattedInPhonePattern = RegExp(
    r'\+91[\s-]?\d{5}[\s-]?\d{5}',
  );
  static final RegExp _phonePattern = RegExp(
    r'\+?\d{10,15}',
  );

  final ParsedSentryDsn? parsedDsn;
  final String environment;
  final String release;
  final Dio _dio;
  final void Function(String message)? _logger;

  bool _isReporting = false;

  static Dio _createDefaultTelemetryDio() {
    final dio = Dio(
      BaseOptions(
        connectTimeout: deliveryTimeout,
        sendTimeout: deliveryTimeout,
        receiveTimeout: deliveryTimeout,
        contentType: 'application/json; charset=utf-8',
        responseType: ResponseType.plain,
      ),
    );
    dio.interceptors.clear();
    return dio;
  }

  /// Strips phone numbers, email addresses, Bearer JWTs, and `sx_pat_*` /
  /// `sx_pub_*` tokens from [input] before logging or transmitting telemetry.
  static String scrubPii(String input) {
    if (input.isEmpty) {
      return input;
    }
    return input
        .replaceAll(_bearerJwtPattern, redactedPlaceholder)
        .replaceAll(_sellOxTokenPattern, redactedPlaceholder)
        .replaceAll(_emailPattern, redactedPlaceholder)
        .replaceAll(_formattedInPhonePattern, redactedPlaceholder)
        .replaceAll(_phonePattern, redactedPlaceholder);
  }

  /// Installs global [FlutterError.onError] and [PlatformDispatcher.instance.onError]
  /// hooks and returns a restore callback for deterministic teardown in tests.
  static VoidCallback install({
    String? dsn,
    String? environment,
    String release = defaultRelease,
    Dio? dio,
    void Function(String message)? logger,
  }) {
    final reporter = SellOxCrashReporter(
      dsn: dsn,
      environment: environment,
      release: release,
      dio: dio,
      logger: logger,
    );

    final previousFlutterOnError = FlutterError.onError;
    final previousPlatformOnError = PlatformDispatcher.instance.onError;

    FlutterError.onError = (FlutterErrorDetails details) {
      reporter.handleFlutterError(details);
    };

    PlatformDispatcher.instance.onError = (Object error, StackTrace stack) {
      return reporter.handlePlatformError(error, stack);
    };

    return () {
      FlutterError.onError = previousFlutterOnError;
      PlatformDispatcher.instance.onError = previousPlatformOnError;
    };
  }

  /// Handles synchronous/framework [FlutterErrorDetails] with PII scrubbing.
  void handleFlutterError(FlutterErrorDetails details) {
    final contextDesc = details.context?.toDescription();
    _logScrubbed(
      details.exception,
      details.stack,
      context: contextDesc,
    );
    unawaited(
      reportError(
        details.exception,
        details.stack,
        context: contextDesc,
      ),
    );
  }

  /// Handles uncaught asynchronous [PlatformDispatcher] errors without crashing.
  bool handlePlatformError(Object error, StackTrace stackTrace) {
    _logScrubbed(error, stackTrace, context: 'PlatformDispatcher.onError');
    unawaited(
      reportError(
        error,
        stackTrace,
        context: 'PlatformDispatcher.onError',
      ),
    );
    return true;
  }

  /// Builds a scrubbed Sentry `/api/<projectId>/store/` JSON event payload.
  Map<String, Object?> buildSentryEvent(
    Object error,
    StackTrace? stackTrace, {
    String? context,
  }) {
    final scrubbedMessage = scrubPii(error.toString());
    final scrubbedType = scrubPii(error.runtimeType.toString());
    final scrubbedStack =
        stackTrace != null ? scrubPii(stackTrace.toString()) : null;
    final frames =
        scrubbedStack != null ? _parseStackFrames(scrubbedStack) : null;

    return <String, Object?>{
      'event_id': _uuid.v4().replaceAll('-', ''),
      'timestamp': DateTime.now().toUtc().toIso8601String(),
      'level': 'error',
      'platform': 'flutter',
      'environment': environment,
      'release': release,
      'exception': <String, Object?>{
        'values': <Map<String, Object?>>[
          <String, Object?>{
            'type': scrubbedType,
            'value': scrubbedMessage,
            if (frames != null && frames.isNotEmpty)
              'stacktrace': <String, Object?>{
                'frames': frames,
              },
          },
        ],
      },
      if (context != null && context.trim().isNotEmpty)
        'extra': <String, Object?>{
          'context': scrubPii(context),
        },
    };
  }

  /// Best-effort (`3s` timeout) asynchronous delivery to Sentry store API.
  ///
  /// Swallows all network/serialization errors so offline devices never enter
  /// a recursive crash loop.
  Future<bool> reportError(
    Object error,
    StackTrace? stackTrace, {
    String? context,
  }) async {
    final targetDsn = parsedDsn;
    if (targetDsn == null || _isReporting) {
      return false;
    }

    _isReporting = true;
    try {
      final payload = buildSentryEvent(
        error,
        stackTrace,
        context: context,
      );
      await _dio.postUri<Object?>(
        targetDsn.storeUri,
        data: payload,
        options: Options(
          sendTimeout: deliveryTimeout,
          receiveTimeout: deliveryTimeout,
          headers: <String, Object?>{
            Headers.contentTypeHeader: 'application/json; charset=utf-8',
            'X-Sentry-Auth': targetDsn.sentryAuthHeader,
          },
        ),
      );
      return true;
    } on Object {
      // Best-effort telemetry: never rethrow or trigger secondary error hooks.
      return false;
    } finally {
      _isReporting = false;
    }
  }

  void _logScrubbed(
    Object error,
    StackTrace? stackTrace, {
    String? context,
  }) {
    final customLogger = _logger;
    if (customLogger == null && kReleaseMode) {
      return;
    }
    final scrubbedError = scrubPii(error.toString());
    final scrubbedContext =
        (context != null && context.isNotEmpty) ? ' (${scrubPii(context)})' : '';
    final scrubbedStack =
        stackTrace != null ? '\n${scrubPii(stackTrace.toString())}' : '';
    final output =
        '[SellOxCrashReporter]$scrubbedContext $scrubbedError$scrubbedStack';
    if (customLogger != null) {
      customLogger(output);
    } else {
      debugPrint(output);
    }
  }

  static List<Map<String, Object?>> _parseStackFrames(String scrubbedStack) {
    final lines = scrubbedStack
        .split('\n')
        .map((String line) => line.trim())
        .where((String line) => line.isNotEmpty)
        .take(50)
        .toList(growable: false);

    // Sentry expects frames ordered oldest-to-newest.
    return lines.reversed
        .map(
          (String line) => <String, Object?>{
            'function': line,
          },
        )
        .toList(growable: false);
  }
}
