/// Pure Dart domain models for **Connect Your AI** (`/me/ai`, `09 §9`, `05 §9`).
///
/// Strictly free of `flutter/material.dart`, `Dio`, and `data/` imports (`07 §2.1`).
library;

/// Supported MCP client configuration snippet tabs (`05 §9`, `09 §9.4`).
enum McpSnippetClient {
  claudeDesktop('claude_desktop', 'Claude Desktop'),
  claudeWeb('claude_web', 'Claude.ai'),
  geminiCli('gemini_cli', 'Gemini CLI'),
  chatgpt('chatgpt', 'ChatGPT'),
  cursor('cursor', 'Cursor'),
  vscode('vscode', 'VS Code');

  const McpSnippetClient(this.wireKey, this.label);

  final String wireKey;
  final String label;
}

/// Canonical MCP OAuth/PAT scope definition (`00 §11`, `09 §9.4`).
class McpScopeDefinition {
  const McpScopeDefinition({
    required this.key,
    required this.labelEn,
    required this.labelMl,
    required this.descriptionEn,
    required this.descriptionMl,
    required this.isWriteOrPrivate,
  });

  final String key;
  final String labelEn;
  final String labelMl;
  final String descriptionEn;
  final String descriptionMl;

  /// `true` for Phase 2+ scopes that are disabled when `writesEnabled == false`.
  final bool isWriteOrPrivate;

  /// Phase 1 strictly read-only scopes allowed for PAT minting (`00 D-14`).
  static const List<String> phase1ReadScopes = <String>[
    'listings:read',
    'market:read',
    'account:read',
  ];

  static const List<McpScopeDefinition> all = <McpScopeDefinition>[
    McpScopeDefinition(
      key: 'listings:read',
      labelEn: 'Read Listings',
      labelMl: 'ലിസ്റ്റിംഗുകൾ വായിക്കുക',
      descriptionEn: 'Search, browse, compare, and inspect public listings.',
      descriptionMl: 'പൊതു ലിസ്റ്റിംഗുകൾ തിരയാനും താരതമ്യം ചെയ്യാനും.',
      isWriteOrPrivate: false,
    ),
    McpScopeDefinition(
      key: 'market:read',
      labelEn: 'Read Market Stats',
      labelMl: 'വിപണി വിവരങ്ങൾ വായിക്കുക',
      descriptionEn: 'Fair-price bands, locality medians, and price trends.',
      descriptionMl: 'ന്യായവില വിവരങ്ങളും പ്രാദേശിക നിരക്കുകളും.',
      isWriteOrPrivate: false,
    ),
    McpScopeDefinition(
      key: 'account:read',
      labelEn: 'Read My Account',
      labelMl: 'എന്റെ അക്കൗണ്ട് വായിക്കുക',
      descriptionEn: 'View your own saved items, alerts, and listing summaries.',
      descriptionMl: 'സേവ് ചെയ്തവയും അലേർട്ടുകളും സ്വന്തം ലിസ്റ്റിംഗുകളും.',
      isWriteOrPrivate: false,
    ),
    McpScopeDefinition(
      key: 'listings:write',
      labelEn: 'Write Listings',
      labelMl: 'ലിസ്റ്റിംഗുകൾ മാറ്റുക',
      descriptionEn: 'Draft, update, publish, or mark listings sold (HITL approval).',
      descriptionMl: 'ഡ്രാഫ്റ്റ് തയ്യാറാക്കുക, അപ്ഡേറ്റ് ചെയ്യുക (അനുമതി ആവശ്യം).',
      isWriteOrPrivate: true,
    ),
    McpScopeDefinition(
      key: 'alerts:write',
      labelEn: 'Manage Alerts',
      labelMl: 'അലേർട്ടുകൾ നിയന്ത്രിക്കുക',
      descriptionEn: 'Create or pause saved searches and watchlist items.',
      descriptionMl: 'സേവ് ചെയ്ത തിരയലുകളും വാച്ച്ലിസ്റ്റും നിയന്ത്രിക്കുക.',
      isWriteOrPrivate: true,
    ),
    McpScopeDefinition(
      key: 'offers:write',
      labelEn: 'Send Offers',
      labelMl: 'ഓഫറുകൾ അയയ്ക്കുക',
      descriptionEn: 'Propose offers after your explicit approval.',
      descriptionMl: 'നിങ്ങളുടെ അനുമതിയോടെ ഓഫറുകൾ അയയ്ക്കുക.',
      isWriteOrPrivate: true,
    ),
  ];

  static bool isAllowedInPhase1(String scopeKey) =>
      phase1ReadScopes.contains(scopeKey);
}

/// Starter prompt shown in `"Try asking your AI"` carousel (`09 §9.3`).
class AiStarterPrompt {
  const AiStarterPrompt({
    required this.titleEn,
    required this.titleMl,
    required this.promptEn,
    required this.promptMl,
  });

  final String titleEn;
  final String titleMl;
  final String promptEn;
  final String promptMl;

  static const List<AiStarterPrompt> defaults = <AiStarterPrompt>[
    AiStarterPrompt(
      titleEn: 'Best-value plots',
      titleMl: 'മികച്ച വിലയുള്ള പ്ലോട്ടുകൾ',
      promptEn:
          'Find best-value residential plots within 5 km of Technopark Kazhakkoottam under ₹60 Lakhs and compare price per cent.',
      promptMl:
          'കഴക്കൂട്ടം ടെക്നോപാർക്കിന് 5 കി.മീ ചുറ്റളവിൽ ₹60 ലക്ഷത്തിൽ താഴെയുള്ള മികച്ച പ്ലോട്ടുകൾ കണ്ടെത്തി സെന്റ് നിരക്ക് താരതമ്യം ചെയ്യുക.',
    ),
    AiStarterPrompt(
      titleEn: 'Scooter price check',
      titleMl: 'സ്കൂട്ടർ വില പരിശോധന',
      promptEn:
          'Compare Honda Activa listings in Thiruvananthapuram under ₹55,000 and highlight any great deals.',
      promptMl:
          'തിരുവനന്തപുരത്ത് ₹55,000-ൽ താഴെയുള്ള Honda Activa ലിസ്റ്റിംഗുകൾ താരതമ്യം ചെയ്ത് മികച്ച ഡീലുകൾ കാണിക്കുക.',
    ),
    AiStarterPrompt(
      titleEn: 'Laptop deals nearby',
      titleMl: 'അടുത്തുള്ള ലാപ്ടോപ്പ് ഡീലുകൾ',
      promptEn:
          'List verified laptops with 16 GB RAM under ₹45,000 near Pattom or Kowdiar.',
      promptMl:
          'പട്ടം, കവടിയാർ ഭാഗങ്ങളിൽ ₹45,000-ൽ താഴെയുള്ള 16 GB RAM ലാപ്ടോപ്പുകൾ കാണിക്കുക.',
    ),
  ];
}

/// MCP server status and daily quota snapshot from `GET /v1/me/mcp-status`.
class McpStatusDto {
  const McpStatusDto({
    required this.endpointUrl,
    this.isOnline = true,
    this.writesEnabled = false,
    this.oauthEnabled = false,
    this.dailyCallsUsed = 0,
    this.dailyCallsLimit = 600,
    this.exportRowsUsed = 0,
    this.exportRowsLimit = 2000,
    this.resetAtUtc,
    this.isPro = false,
  });

  factory McpStatusDto.fromJson(Map<String, Object?> rawJson) {
    final json = _unwrapDataMap(rawJson);
    final quota = json['quota'] is Map<Object?, Object?>
        ? Map<String, Object?>.from(json['quota']! as Map<Object?, Object?>)
        : json;

    final rawStatus = json['status']?.toString().toUpperCase();
    final endpoint = (json['mcpEndpointUrl'] ??
            json['endpointUrl'] ??
            'https://mcp.onwaymarket.in/mcp')
        .toString()
        .trim();

    return McpStatusDto(
      endpointUrl: endpoint.isEmpty ? 'https://mcp.onwaymarket.in/mcp' : endpoint,
      isOnline: json['online'] == true ||
          rawStatus == null ||
          rawStatus == 'ONLINE' ||
          rawStatus == 'OK',
      writesEnabled: json['writesEnabled'] == true,
      oauthEnabled: json['oauthEnabled'] == true,
      dailyCallsUsed: _readInt(
        quota['dailyCallsUsed'] ?? quota['dailyUsed'] ?? quota['callsUsed'],
        fallback: 0,
      ),
      dailyCallsLimit: _readInt(
        quota['dailyCallsLimit'] ?? quota['dailyLimit'] ?? quota['callsLimit'],
        fallback: 600,
      ),
      exportRowsUsed: _readInt(quota['exportRowsUsed'], fallback: 0),
      exportRowsLimit: _readInt(quota['exportRowsLimit'], fallback: 2000),
      resetAtUtc: _parseDate(quota['resetAt'] ?? json['resetAt']),
      isPro: json['isPro'] == true || json['tier']?.toString() == 'PRO',
    );
  }

  final String endpointUrl;
  final bool isOnline;
  final bool writesEnabled;
  final bool oauthEnabled;
  final int dailyCallsUsed;
  final int dailyCallsLimit;
  final int exportRowsUsed;
  final int exportRowsLimit;
  final DateTime? resetAtUtc;
  final bool isPro;

  double get usageRatio {
    if (dailyCallsLimit <= 0) return 0;
    return (dailyCallsUsed / dailyCallsLimit).clamp(0.0, 1.0);
  }
}

/// Non-secret metadata for a Personal Access Token from `GET /v1/me/api-tokens`.
class ApiTokenMetaDto {
  const ApiTokenMetaDto({
    required this.id,
    required this.name,
    required this.tokenPrefix,
    required this.scopes,
    required this.createdAt,
    this.lastUsedAt,
    this.expiresAt,
    this.revokedAt,
  });

  factory ApiTokenMetaDto.fromJson(Map<String, Object?> json) {
    final rawScopes = json['scopes'];
    final scopes = rawScopes is List<Object?>
        ? rawScopes.map((e) => e.toString()).toList(growable: false)
        : const <String>[];

    return ApiTokenMetaDto(
      id: (json['id']?.toString() ?? '').trim(),
      name: (json['name'] ?? json['label'] ?? 'PAT').toString().trim(),
      tokenPrefix:
          (json['tokenPrefix'] ?? json['prefix'] ?? 'sx_pat_...').toString(),
      scopes: scopes,
      createdAt: _parseDate(json['createdAt']) ?? DateTime.now().toUtc(),
      lastUsedAt: _parseDate(json['lastUsedAt']),
      expiresAt: _parseDate(json['expiresAt']),
      revokedAt: _parseDate(json['revokedAt']),
    );
  }

  final String id;
  final String name;
  final String tokenPrefix;
  final List<String> scopes;
  final DateTime createdAt;
  final DateTime? lastUsedAt;
  final DateTime? expiresAt;
  final DateTime? revokedAt;

  bool get isRevoked => revokedAt != null;
}

/// Result of `POST /v1/me/api-tokens` containing the show-once [rawToken].
class MintedPatDto {
  const MintedPatDto({
    required this.token,
    required this.rawToken,
  });

  factory MintedPatDto.fromJson(Map<String, Object?> rawJson) {
    final json = _unwrapDataMap(rawJson);
    final metaNode = json['token'] ?? json['tokenMeta'];
    final metaMap = metaNode is Map<Object?, Object?>
        ? Map<String, Object?>.from(metaNode)
        : json;
    final rawToken =
        (json['rawToken'] ?? json['plaintextToken'] ?? json['secret'] ?? '')
            .toString()
            .trim();
    return MintedPatDto(
      token: ApiTokenMetaDto.fromJson(metaMap),
      rawToken: rawToken,
    );
  }

  final ApiTokenMetaDto token;

  /// Held strictly in volatile RAM until dismissed or screen disposed (`09 §9.7`).
  final String rawToken;
}

/// Audit log row returned by `GET /v1/me/mcp-activity`.
class McpAuditLogDto {
  const McpAuditLogDto({
    required this.id,
    required this.toolName,
    required this.status,
    required this.createdAt,
    this.clientName,
    this.scopesUsed = const <String>[],
    this.durationMs,
    this.resultCount,
  });

  factory McpAuditLogDto.fromJson(Map<String, Object?> json) {
    final rawScopes = json['scopesUsed'] ?? json['scopes'];
    final scopes = rawScopes is List<Object?>
        ? rawScopes.map((e) => e.toString()).toList(growable: false)
        : const <String>[];

    return McpAuditLogDto(
      id: (json['id']?.toString() ?? '').trim(),
      toolName: (json['toolName'] ?? json['tool'] ?? 'unknown').toString(),
      status: (json['status']?.toString() ?? 'OK').toUpperCase(),
      createdAt: _parseDate(json['createdAt']) ?? DateTime.now().toUtc(),
      clientName: json['clientName']?.toString(),
      scopesUsed: scopes,
      durationMs: _readNullableInt(json['durationMs']),
      resultCount: _readNullableInt(json['resultCount']),
    );
  }

  final String id;
  final String toolName;
  final String status;
  final DateTime createdAt;
  final String? clientName;
  final List<String> scopesUsed;
  final int? durationMs;
  final int? resultCount;
}

/// Generates canonical copy-ready client configs (`05 §9`, `09 §9.4`).
abstract final class McpClientConfigSnippetBuilder {
  static const String placeholderToken = '<YOUR_SELLOX_PAT>';

  static String build({
    required McpSnippetClient client,
    required String endpointUrl,
    String? rawToken,
    String languageCode = 'en',
  }) {
    final token = (rawToken != null && rawToken.trim().isNotEmpty)
        ? rawToken.trim()
        : placeholderToken;
    final cleanUrl = endpointUrl.trim().isEmpty
        ? 'https://mcp.onwaymarket.in/mcp'
        : endpointUrl.trim();
    final lang = switch (languageCode) {
      'ml' => 'ml',
      _ => 'en',
    };

    return switch (client) {
      McpSnippetClient.claudeDesktop => '''{
  "mcpServers": {
    "sellox": {
      "command": "npx",
      "args": ["-y", "@sellox/mcp-stdio"],
      "env": {
        "SELLOX_MCP_URL": "$cleanUrl",
        "SELLOX_PAT": "$token",
        "SELLOX_LANG": "$lang"
      }
    }
  }
}''',
      McpSnippetClient.claudeWeb => '''Remote MCP URL: $cleanUrl
Authorization: Bearer $token
Accept-Language: $lang''',
      McpSnippetClient.geminiCli => '''{
  "mcpServers": {
    "sellox": {
      "httpUrl": "$cleanUrl",
      "headers": {
        "Authorization": "Bearer $token",
        "Accept-Language": "$lang"
      }
    }
  }
}''',
      McpSnippetClient.chatgpt => '''Connector URL: $cleanUrl
Auth Type: Bearer Token (OAuth 2.1 in Phase 2)
Header: Authorization: Bearer $token''',
      McpSnippetClient.cursor => '''{
  "mcpServers": {
    "sellox": {
      "url": "$cleanUrl",
      "headers": {
        "Authorization": "Bearer $token"
      }
    }
  }
}''',
      McpSnippetClient.vscode => '''{
  "servers": {
    "sellox": {
      "type": "http",
      "url": "$cleanUrl",
      "headers": {
        "Authorization": "Bearer \${input:sellox_pat}",
        "Accept-Language": "$lang"
      }
    }
  },
  "inputs": [
    {
      "id": "sellox_pat",
      "type": "promptString",
      "description": "Sell-Ox Personal Access Token ($token)",
      "password": true
    }
  ]
}''',
    };
  }
}

/// Immutable state for `AiConnectController`.
class AiConnectState {
  const AiConnectState({
    this.isLoading = false,
    this.isSubmitting = false,
    this.status = const McpStatusDto(endpointUrl: 'https://mcp.onwaymarket.in/mcp'),
    this.tokens = const <ApiTokenMetaDto>[],
    this.activity = const <McpAuditLogDto>[],
    this.activityNextCursor,
    this.hasMoreActivity = false,
    this.selectedToolFilter,
    this.errorMessage,
    this.statusMessage,
  });

  final bool isLoading;
  final bool isSubmitting;
  final McpStatusDto status;
  final List<ApiTokenMetaDto> tokens;
  final List<McpAuditLogDto> activity;
  final String? activityNextCursor;
  final bool hasMoreActivity;
  final String? selectedToolFilter;
  final String? errorMessage;
  final String? statusMessage;

  List<ApiTokenMetaDto> get activeTokens =>
      tokens.where((t) => !t.isRevoked).toList(growable: false);

  AiConnectState copyWith({
    bool? isLoading,
    bool? isSubmitting,
    McpStatusDto? status,
    List<ApiTokenMetaDto>? tokens,
    List<McpAuditLogDto>? activity,
    Object? activityNextCursor = _sentinel,
    bool? hasMoreActivity,
    Object? selectedToolFilter = _sentinel,
    Object? errorMessage = _sentinel,
    Object? statusMessage = _sentinel,
  }) {
    return AiConnectState(
      isLoading: isLoading ?? this.isLoading,
      isSubmitting: isSubmitting ?? this.isSubmitting,
      status: status ?? this.status,
      tokens: tokens ?? this.tokens,
      activity: activity ?? this.activity,
      activityNextCursor: identical(activityNextCursor, _sentinel)
          ? this.activityNextCursor
          : activityNextCursor as String?,
      hasMoreActivity: hasMoreActivity ?? this.hasMoreActivity,
      selectedToolFilter: identical(selectedToolFilter, _sentinel)
          ? this.selectedToolFilter
          : selectedToolFilter as String?,
      errorMessage: identical(errorMessage, _sentinel)
          ? this.errorMessage
          : errorMessage as String?,
      statusMessage: identical(statusMessage, _sentinel)
          ? this.statusMessage
          : statusMessage as String?,
    );
  }
}

const Object _sentinel = Object();

Map<String, Object?> _unwrapDataMap(Map<String, Object?> rawJson) {
  final data = rawJson['data'];
  if (data is Map<Object?, Object?>) {
    return Map<String, Object?>.from(data);
  }
  return rawJson;
}

int _readInt(Object? raw, {required int fallback}) {
  if (raw is num) return raw.toInt();
  if (raw is String) return int.tryParse(raw.trim()) ?? fallback;
  return fallback;
}

int? _readNullableInt(Object? raw) {
  if (raw is num) return raw.toInt();
  if (raw is String) return int.tryParse(raw.trim());
  return null;
}

DateTime? _parseDate(Object? raw) {
  if (raw is DateTime) return raw.toUtc();
  if (raw is String && raw.trim().isNotEmpty) {
    return DateTime.tryParse(raw.trim())?.toUtc();
  }
  return null;
}
