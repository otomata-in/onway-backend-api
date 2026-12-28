import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:sellox/core/router/route_paths.dart';

/// Holds a cold-start deep link (`sellox://...` or `https://onwaymarket.in/...` or
/// terminated FCM push target) captured while `/splash` finishes bootstrap (`07 §4.3`, `08 §1.3`).
class PendingDeepLinkNotifier extends Notifier<String?> {
  @override
  String? build() => null;

  void captureUri(Uri uri) {
    state = DeepLinkNormalizer.toRouterPath(uri);
  }

  void captureRaw(String rawLink) {
    state = DeepLinkNormalizer.normalize(rawLink);
  }

  String? consume() {
    final pending = state;
    state = null;
    return pending;
  }

  void clear() {
    state = null;
  }
}

final pendingDeepLinkProvider =
    NotifierProvider<PendingDeepLinkNotifier, String?>(
  PendingDeepLinkNotifier.new,
);

/// Normalizes custom-scheme (`sellox://...`) and Universal / App Link
/// (`https://onwaymarket.in/...`, `https://www.onwaymarket.in/...`) URIs into canonical
/// `GoRouter` locations, resolves route aliases, and blocks open-redirect
/// attacks on `?from=` targets (`00 D-18`, `00 §12`, `07 §4.2–4.4`, `DEC-001 REC-04`).
abstract final class DeepLinkNormalizer {
  static const String customScheme = 'sellox';

  static const Set<String> allowedWebHosts = <String>{
    'onwaymarket.in',
    'www.onwaymarket.in',
    'sellox.in',
    'www.sellox.in',
  };

  static final RegExp _controlOrBackslashPattern =
      RegExp(r'[\x00-\x1F\x7F\\]');

  /// Converts a raw deep-link string (`sellox://...`, `https://onwaymarket.in/...`,
  /// or internal `/path`) into a safe canonical `GoRouter` location, falling
  /// back to [RoutePaths.explore] for unrecognized or untrusted links.
  static String normalize(String rawLink) {
    final trimmed = rawLink.trim();
    if (trimmed.isEmpty || _controlOrBackslashPattern.hasMatch(trimmed)) {
      return RoutePaths.explore;
    }

    // Reject protocol-relative `//evil.com` immediately.
    if (trimmed.startsWith('//')) {
      return RoutePaths.explore;
    }

    final parsed = Uri.tryParse(trimmed);
    if (parsed == null) {
      return RoutePaths.explore;
    }

    if (!parsed.hasScheme) {
      if (!trimmed.startsWith('/')) {
        return RoutePaths.explore;
      }
      return _normalizeInternalPathAndQuery(
            rawPath: parsed.path,
            queryParametersAll: parsed.queryParametersAll,
          ) ??
          RoutePaths.explore;
    }

    return toRouterPath(parsed);
  }

  /// Normalizes an incoming [Uri] from OS deep-link intents or FCM payloads
  /// into a canonical `GoRouter` path + sanitized query string (`07 §4.4`).
  ///
  /// Note: Dart parses `sellox://listing/SX-7K3P9Q` with `uri.host == 'listing'`
  /// and `uri.path == '/SX-7K3P9Q'`. This method reconstructs `'/listing/SX-7K3P9Q'`
  /// cleanly before alias resolution and route validation.
  static String toRouterPath(Uri uri) {
    final rawString = uri.toString();
    if (_controlOrBackslashPattern.hasMatch(rawString)) {
      return RoutePaths.explore;
    }

    final scheme = uri.scheme.toLowerCase();
    String candidatePath;

    if (scheme == customScheme) {
      final host = uri.host.trim();
      final lowerHost = host.toLowerCase();
      if (host.isEmpty || allowedWebHosts.contains(lowerHost)) {
        candidatePath = uri.path.isEmpty ? RoutePaths.explore : uri.path;
      } else {
        // Reassemble host as leading route segment (preserve case only if needed,
        // though top-level Sell-Ox route segments are lowercase ASCII).
        final suffix = uri.path;
        candidatePath = suffix.isEmpty || suffix == '/'
            ? '/$lowerHost'
            : '/$lowerHost$suffix';
      }
    } else if (scheme == 'https') {
      final lowerHost = uri.host.toLowerCase();
      if (!allowedWebHosts.contains(lowerHost)) {
        return RoutePaths.explore;
      }
      candidatePath = uri.path.isEmpty ? RoutePaths.explore : uri.path;
    } else if (scheme.isEmpty && !uri.hasAuthority && uri.path.startsWith('/')) {
      if (rawString.startsWith('//')) {
        return RoutePaths.explore;
      }
      candidatePath = uri.path;
    } else {
      // Rejects `http://`, `javascript:`, `data:`, `file:`, and unknown schemes.
      return RoutePaths.explore;
    }

    return _normalizeInternalPathAndQuery(
          rawPath: candidatePath,
          queryParametersAll: uri.queryParametersAll,
        ) ??
        RoutePaths.explore;
  }

  /// Validates and canonicalizes a `?from=` post-login redirect target (`07 §4.3`).
  ///
  /// Strictly requires a single leading `/` on a known internal Sell-Ox route,
  /// returning `null` for open-redirect payloads (`//evil.com`, `/\evil.com`,
  /// `http://...`, `https://...`, `javascript:...`, `data:...`, `sellox://...`,
  /// `%2f%2fevil.com`, or self-looping `/login`).
  static String? sanitizeInternalRedirect(String? rawFrom) {
    if (rawFrom == null) {
      return null;
    }
    final trimmed = rawFrom.trim();
    if (trimmed.isEmpty) {
      return null;
    }

    // Must begin with a single `/` (never `//` and never an external scheme).
    if (!trimmed.startsWith('/') || trimmed.startsWith('//')) {
      return null;
    }

    if (_controlOrBackslashPattern.hasMatch(trimmed)) {
      return null;
    }

    // Guard against percent-encoded double-slash / backslash open redirects
    // such as `/%2f/evil.com` or `/%5cevil.com`.
    try {
      final decodedCheck = Uri.decodeFull(trimmed);
      if (decodedCheck.startsWith('//') ||
          _controlOrBackslashPattern.hasMatch(decodedCheck)) {
        return null;
      }
    } on ArgumentError {
      return null;
    }

    final parsed = Uri.tryParse(trimmed);
    if (parsed == null ||
        parsed.hasScheme ||
        parsed.hasAuthority ||
        parsed.host.isNotEmpty ||
        parsed.userInfo.isNotEmpty) {
      return null;
    }

    final normalized = _normalizeInternalPathAndQuery(
      rawPath: parsed.path,
      queryParametersAll: parsed.queryParametersAll,
      allowNestedFromParam: false,
    );
    if (normalized == null) {
      return null;
    }

    final cleanTargetPath = Uri.tryParse(normalized)?.path ?? normalized;
    if (cleanTargetPath == RoutePaths.login ||
        cleanTargetPath == RoutePaths.loginOtp ||
        cleanTargetPath == RoutePaths.splash) {
      return null;
    }

    return normalized;
  }

  static String? _normalizeInternalPathAndQuery({
    required String rawPath,
    required Map<String, List<String>> queryParametersAll,
    bool allowNestedFromParam = true,
  }) {
    var path = rawPath.trim();
    if (path.isEmpty || path == '/') {
      path = RoutePaths.explore;
    }
    if (!path.startsWith('/')) {
      path = '/$path';
    }

    // Collapse accidental duplicate internal slashes (e.g. `/listing//SX-1` -> `/listing/SX-1`)
    // and strip trailing slashes on non-root paths.
    path = path.replaceAll(RegExp(r'/+'), '/');
    if (path.length > 1 && path.endsWith('/')) {
      path = path.substring(0, path.length - 1);
    }

    // Rewrite referral invite links (`/invite/SX-XXXXXX`) to `/login?ref=SX-XXXXXX`
    // so unauthenticated invitees land on Login with their referral code
    // prefilled, while authenticated users redirect cleanly to `/me/referrals?ref=SX-XXXXXX`.
    final segments = path
        .split('/')
        .where((s) => s.isNotEmpty)
        .toList(growable: false);
    Map<String, List<String>> effectiveQueryParams = queryParametersAll;
    if (segments.length == 2 && segments[0].toLowerCase() == 'invite') {
      final rawCode = segments[1].trim().toUpperCase();
      if (rawCode.isNotEmpty) {
        path = RoutePaths.login;
        effectiveQueryParams = <String, List<String>>{
          ...queryParametersAll,
          'ref': <String>[rawCode],
        };
      }
    }

    // Canonicalize known redirect aliases (`/deals/agent-actions` -> `/inbox/agent-actions`,
    // `/conversations/:id` -> `/deals/:id`, `/chat/:id` -> `/deals/:id`,
    // `/chats/:id` -> `/deals/:id`, `/listings/:id` -> `/listing/:id`,
    // `/actions/:id` -> `/inbox/agent-actions`, `/agent-actions/:id` -> `/inbox/agent-actions`).
    final canonicalPath = RoutePaths.resolveAlias(path);

    if (!RoutePaths.isKnownCanonicalPath(canonicalPath)) {
      return null;
    }

    if (effectiveQueryParams.isEmpty) {
      return canonicalPath;
    }

    // Rebuild query string while sanitizing any `?from=` parameter so an
    // incoming `sellox://login?from=//evil.com` link drops the unsafe `from`.
    final sanitizedQueryPairs = <String>[];
    for (final entry in effectiveQueryParams.entries) {
      final key = entry.key;
      if (key.isEmpty) {
        continue;
      }
      if (key == 'from') {
        if (!allowNestedFromParam) {
          continue;
        }
        final firstVal = entry.value.isNotEmpty ? entry.value.first : null;
        final safeFrom = sanitizeInternalRedirect(firstVal);
        if (safeFrom != null) {
          sanitizedQueryPairs.add(
            'from=${Uri.encodeQueryComponent(safeFrom)}',
          );
        }
        continue;
      }

      for (final val in entry.value) {
        if (val.isEmpty) {
          sanitizedQueryPairs.add(Uri.encodeQueryComponent(key));
        } else {
          sanitizedQueryPairs.add(
            '${Uri.encodeQueryComponent(key)}=${Uri.encodeQueryComponent(val)}',
          );
        }
      }
    }

    if (sanitizedQueryPairs.isEmpty) {
      return canonicalPath;
    }
    return '$canonicalPath?${sanitizedQueryPairs.join('&')}';
  }
}

