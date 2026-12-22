/// Compile-time environment configuration populated via
/// `--dart-define-from-file=env/{dev,staging,prod}.json` (`00 §13`, `07 §10.2`).
abstract final class AppEnv {
  /// Active environment name (`development` | `staging` | `production`).
  static const String env = String.fromEnvironment(
    'ENV',
    defaultValue: 'development',
  );

  /// REST API `/v1` base URL (e.g. `http://10.0.2.2:4100/v1` or `https://api.sellox.app/v1`).
  static const String apiBaseUrl = String.fromEnvironment(
    'API_BASE_URL',
    defaultValue: 'http://10.0.2.2:4100/v1',
  );

  /// Socket.IO realtime host base URL (connects to `$rtBaseUrl/rt` per `00 §9`).
  static const String rtBaseUrl = String.fromEnvironment(
    'RT_BASE_URL',
    defaultValue: 'http://10.0.2.2:4100',
  );

  /// Public Streamable HTTP MCP endpoint displayed in `/me/ai` (`00 §11`, `00 §13`).
  static const String mcpPublicBaseUrl = String.fromEnvironment(
    'MCP_PUBLIC_BASE_URL',
    defaultValue: 'http://localhost:4200/mcp',
  );

  static const String _mapTileUrlPrimary = String.fromEnvironment('MAP_TILE_URL');
  static const String _mapTileUrlTemplateFallback = String.fromEnvironment(
    'MAP_TILE_URL_TEMPLATE',
    defaultValue: 'https://tile.openstreetmap.org/{z}/{x}/{y}.png',
  );

  /// Default light-mode map tile URL template (`{z}/{x}/{y}`), overridable at
  /// runtime by `GET /v1/meta/version` (`00 D-16`, `00 §13`).
  static String get mapTileUrl =>
      _mapTileUrlPrimary.isNotEmpty ? _mapTileUrlPrimary : _mapTileUrlTemplateFallback;

  static const String _mapDarkTileUrlPrimary = String.fromEnvironment('MAP_DARK_TILE_URL');
  static const String _mapDarkTileUrlTemplateFallback = String.fromEnvironment(
    'MAP_DARK_TILE_URL_TEMPLATE',
    defaultValue: 'https://basemaps.cartocdn.com/dark_all/{z}/{x}/{y}.png',
  );

  /// Default dark-mode map tile URL template (`{z}/{x}/{y}`).
  static String get mapDarkTileUrl => _mapDarkTileUrlPrimary.isNotEmpty
      ? _mapDarkTileUrlPrimary
      : _mapDarkTileUrlTemplateFallback;

  /// Required map tile copyright attribution text (`00 §13`).
  static const String mapTileAttribution = String.fromEnvironment(
    'MAP_TILE_ATTRIBUTION',
    defaultValue: '© OpenStreetMap contributors',
  );

  /// Optional Google OAuth Web/Server client ID for `google_sign_in`.
  static const String googleServerClientId = String.fromEnvironment(
    'GOOGLE_SERVER_CLIENT_ID',
  );

  /// Optional Sentry DSN for mobile crash telemetry (`00 §13`).
  static const String sentryDsn = String.fromEnvironment('SENTRY_DSN');

  static bool get isDevelopment => env == 'development' || env == 'dev';
  static bool get isStaging => env == 'staging';
  static bool get isProduction => env == 'production' || env == 'prod';
}
