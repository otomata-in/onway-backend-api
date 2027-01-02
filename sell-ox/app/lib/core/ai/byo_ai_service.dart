import 'dart:async';
import 'dart:convert';
import 'dart:math' as math;
import 'dart:typed_data';

import 'package:dio/dio.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:flutter_secure_storage/flutter_secure_storage.dart';
import 'package:sellox/core/ai/byo_ai_models.dart';
import 'package:sellox/features/assistant/domain/assistant_context_window.dart';
import 'package:shared_preferences/shared_preferences.dart';

/// A single chat turn exchanged with a BYO-AI provider.
typedef ByoChatMessage = ({String role, String content});

/// On-device Bring-Your-Own-AI service for zero-platform-cost listing translation.
///
/// Security invariants:
/// - The raw API key is stored ONLY in [FlutterSecureStorage] (`byo_ai_api_key_v1`).
/// - Non-secret settings and a small bounded translation cache are stored in [SharedPreferences].
/// - All AI HTTP calls go directly from this device to the user's chosen HTTPS provider.
/// - Raw API keys are never logged, serialized to config JSON, or sent to Sell-Ox servers.
class ByoAiService {
  ByoAiService({
    Dio? dio,
    FlutterSecureStorage? secureStorage,
    SharedPreferences? prefs,
  })  : _dio = dio ??
            Dio(
              BaseOptions(
                connectTimeout: const Duration(seconds: 15),
                receiveTimeout: const Duration(seconds: 30),
                sendTimeout: const Duration(seconds: 15),
              ),
            ),
        _secureStorage = secureStorage ??
            const FlutterSecureStorage(
              aOptions: AndroidOptions(encryptedSharedPreferences: true),
            ),
        _prefs = prefs;

  static const String apiKeyStorageKey = 'byo_ai_api_key_v1';
  static const String configPrefKey = 'byo_ai_config_v1';
  static const String txCachePrefKey = 'byo_ai_tx_cache_v1';
  static const int maxCacheEntries = 100;

  /// Claude may think before it answers, and thinking counts towards the limit.
  static const int _anthropicMinMaxTokens = 4096;

  final Dio _dio;
  final FlutterSecureStorage _secureStorage;
  SharedPreferences? _prefs;

  Future<SharedPreferences> _getPrefs() async {
    return _prefs ??= await SharedPreferences.getInstance();
  }

  /// Returns a masked representation showing only the last 4 characters.
  static String maskKey(String key) {
    final trimmed = key.trim();
    if (trimmed.isEmpty) return '';
    if (trimmed.length <= 4) return '••••';
    return '••••${trimmed.substring(trimmed.length - 4)}';
  }

  /// Returns only the last 4 characters of [key] for non-secret display metadata.
  static String keyLast4(String key) {
    final trimmed = key.trim();
    if (trimmed.isEmpty) return '';
    if (trimmed.length <= 4) return trimmed;
    return trimmed.substring(trimmed.length - 4);
  }

  /// Validates that [rawUrl] is strictly `https://` and does not target
  /// localhost or private/loopback IPv4 literals.
  ///
  /// Returns the normalized base URL without trailing slash.
  static String validateBaseUrl(String rawUrl) {
    final trimmed = rawUrl.trim();
    if (trimmed.isEmpty) {
      throw const ByoAiException('Please enter an HTTPS base URL.');
    }
    final uri = Uri.tryParse(trimmed);
    if (uri == null || !uri.hasScheme || !uri.hasAuthority) {
      throw const ByoAiException('Enter a valid HTTPS URL (for example https://api.groq.com).');
    }
    if (uri.scheme.toLowerCase() != 'https') {
      throw const ByoAiException('Only HTTPS URLs are allowed.');
    }
    final host = uri.host.trim().toLowerCase();
    if (host.isEmpty) {
      throw const ByoAiException('Enter a valid hostname.');
    }
    if (host == 'localhost' ||
        host.endsWith('.localhost') ||
        host == '::1' ||
        host == '0.0.0.0') {
      throw const ByoAiException('Localhost and loopback addresses are not allowed.');
    }
    if (_isPrivateOrLoopbackIpv4(host)) {
      throw const ByoAiException('Private or loopback IP addresses are not allowed.');
    }
    final normalized = trimmed.replaceAll(RegExp(r'/+$'), '');
    return normalized;
  }

  static bool _isPrivateOrLoopbackIpv4(String host) {
    final parts = host.split('.');
    if (parts.length != 4) return false;
    final octets = <int>[];
    for (final part in parts) {
      final parsed = int.tryParse(part);
      if (parsed == null || parsed < 0 || parsed > 255) return false;
      octets.add(parsed);
    }
    final a = octets[0];
    final b = octets[1];
    if (a == 127) return true; // Loopback 127.0.0.0/8
    if (a == 10) return true; // RFC1918 10.0.0.0/8
    if (a == 192 && b == 168) return true; // RFC1918 192.168.0.0/16
    if (a == 172 && b >= 16 && b <= 31) return true; // RFC1918 172.16.0.0/12
    if (a == 0) return true; // 0.0.0.0/8
    if (a == 169 && b == 254) return true; // Link-local 169.254.0.0/16
    return false;
  }

  /// Builds a deterministic cache key: `listingId|hash(title+desc)|lang`.
  static String buildCacheKey({
    required String listingId,
    required String title,
    required String description,
    required String targetLangCode,
  }) {
    final hash = _fnv1a32Hex('$title\u0000$description');
    return '$listingId|$hash|${targetLangCode.trim().toLowerCase()}';
  }

  static String _fnv1a32Hex(String input) {
    var hash = 0x811c9dc5;
    for (final codeUnit in utf8.encode(input)) {
      hash ^= codeUnit;
      hash = (hash * 0x01000193) & 0xffffffff;
    }
    return hash.toRadixString(16).padLeft(8, '0');
  }

  Future<ByoAiConfig> loadConfig() async {
    final prefs = await _getPrefs();
    final raw = prefs.getString(configPrefKey);
    if (raw == null || raw.isEmpty) {
      return const ByoAiConfig();
    }
    try {
      final decoded = jsonDecode(raw);
      if (decoded is Map<String, dynamic>) {
        return ByoAiConfig.fromJson(decoded);
      }
      if (decoded is Map) {
        return ByoAiConfig.fromJson(Map<String, dynamic>.from(decoded));
      }
    } on FormatException {
      // Fall back to default config if corrupted.
    }
    return const ByoAiConfig();
  }

  Future<String?> loadApiKey() async {
    final raw = await _secureStorage.read(key: apiKeyStorageKey);
    if (raw == null || raw.trim().isEmpty) return null;
    return raw.trim();
  }

  Future<void> saveConfigAndKey(ByoAiConfig config, {String? apiKey}) async {
    final trimmedBaseUrl = config.provider == ByoAiProvider.openaiCompatible
        ? validateBaseUrl(config.baseUrl)
        : validateBaseUrl(config.effectiveBaseUrl);

    var hasKey = config.hasApiKey;
    var last4 = config.apiKeyLast4;

    if (apiKey != null && apiKey.trim().isNotEmpty) {
      final cleanKey = apiKey.trim();
      await _secureStorage.write(key: apiKeyStorageKey, value: cleanKey);
      hasKey = true;
      last4 = keyLast4(cleanKey);
    } else if (!hasKey) {
      final existing = await loadApiKey();
      if (existing != null && existing.isNotEmpty) {
        hasKey = true;
        last4 = keyLast4(existing);
      }
    }

    final safeConfig = config.copyWith(
      baseUrl: trimmedBaseUrl,
      model: config.effectiveModel,
      hasApiKey: hasKey,
      apiKeyLast4: last4,
      enabled: config.enabled && hasKey,
    );

    final prefs = await _getPrefs();
    await prefs.setString(configPrefKey, jsonEncode(safeConfig.toJson()));
  }

  Future<void> clearCredentials() async {
    await _secureStorage.delete(key: apiKeyStorageKey);
    final prefs = await _getPrefs();
    await prefs.remove(configPrefKey);
  }

  /// Sends a minimal "Reply OK" prompt directly to the configured provider.
  Future<void> testConnection(ByoAiConfig config, String apiKey) async {
    final cleanKey = apiKey.trim();
    if (cleanKey.isEmpty) {
      throw const ByoAiException('Please enter an API key first.');
    }
    final baseUrl = validateBaseUrl(
      config.provider == ByoAiProvider.openaiCompatible
          ? config.baseUrl
          : config.effectiveBaseUrl,
    );
    final text = await _callProvider(
      provider: config.provider,
      baseUrl: baseUrl,
      model: config.effectiveModel,
      apiKey: cleanKey,
      systemPrompt: 'You are a connectivity check. Reply only with OK.',
      userPrompt: 'Reply OK',
      maxTokens: 16,
    );
    if (text.trim().isEmpty) {
      throw const ByoAiException('The AI provider returned an empty response.');
    }
  }

  /// Translates an English listing into [targetLangName] using the user's own key.
  ///
  /// Uses a bounded on-device cache (max 100 entries) keyed by
  /// `listingId|hash(title+desc)|lang`.
  Future<ListingTranslationResult> translateListing({
    required String listingId,
    required String title,
    required String description,
    required String targetLangCode,
    required String targetLangName,
  }) async {
    final config = await loadConfig();
    final apiKey = await loadApiKey();
    if (!config.isConnected || apiKey == null || apiKey.isEmpty) {
      throw const ByoAiException(
        'Connect your own AI key in Settings to translate listings.',
      );
    }

    final cacheKey = buildCacheKey(
      listingId: listingId,
      title: title,
      description: description,
      targetLangCode: targetLangCode,
    );

    final cached = await _readFromCache(cacheKey);
    if (cached != null) {
      return cached;
    }

    final baseUrl = validateBaseUrl(config.effectiveBaseUrl);
    final systemPrompt =
        'You are a precise marketplace translator. Translate the English listing title '
        'and description into $targetLangName ($targetLangCode). '
        'Preserve all ₹ rupee amounts, numbers, measurements, phone/code digits, '
        'and brand or model names verbatim. '
        'Return ONLY a valid JSON object with exactly two string keys: '
        '{"title": "...", "description": "..."}.';

    final userPrompt = jsonEncode(<String, String>{
      'title': title,
      'description': description,
    });

    final rawResponse = await _callProvider(
      provider: config.provider,
      baseUrl: baseUrl,
      model: config.effectiveModel,
      apiKey: apiKey,
      systemPrompt: systemPrompt,
      userPrompt: userPrompt,
      maxTokens: 1024,
    );

    final parsed = _parseTranslationJson(rawResponse);
    final result = ListingTranslationResult(
      title: parsed.title.isNotEmpty ? parsed.title : title,
      description:
          parsed.description.isNotEmpty ? parsed.description : description,
      targetLang: targetLangCode,
      provider: config.provider,
      fromCache: false,
    );

    await _writeToCache(cacheKey, result);
    return result;
  }

  /// Generates a concise marketplace assistant reply directly on-device using
  /// the user's configured BYO-AI provider (e.g. Gemini, OpenAI, Anthropic).
  ///
  /// Sends native multi-turn `messages` / `contents` arrays to all providers
  /// whenever [history] is non-empty.
  Future<String> generateChatReply({
    required String message,
    required List<ByoChatMessage> history,
    required String systemPrompt,
    int maxTokens = 1024,
  }) async {
    final config = await loadConfig();
    final apiKey = await loadApiKey();
    if (!config.isConnected || apiKey == null || apiKey.isEmpty) {
      throw const ByoAiException(
        'Connect your own AI key in Settings to use Ask AI.',
      );
    }

    final baseUrl = validateBaseUrl(config.effectiveBaseUrl);
    final trimmedHistory = history.length > 24
        ? history.sublist(history.length - 24)
        : history;
    final cleanMessage = message.trim();

    final nativeMessages = trimmedHistory.isNotEmpty
        ? <ByoChatMessage>[
            ...trimmedHistory,
            (role: 'user', content: cleanMessage),
          ]
        : null;

    final reply = await _callProvider(
      provider: config.provider,
      baseUrl: baseUrl,
      model: config.effectiveModel,
      apiKey: apiKey,
      systemPrompt: systemPrompt,
      userPrompt: cleanMessage,
      messages: nativeMessages,
      maxTokens: maxTokens,
    );

    if (reply.trim().isEmpty) {
      throw ByoAiException(
        '${config.provider.displayName} returned an empty response.',
      );
    }
    return reply.trim();
  }

  /// Generates a lightweight rolling summary of evicted conversation turns
  /// (`maxTokens: 320`, `temperature: 0.1`).
  ///
  /// Returns `null` on any error so callers can seamlessly fall back to
  /// [AssistantContextWindowManager.buildDeterministicSummary].
  Future<String?> summarizeConversation({
    required ByoAiConfig config,
    required String apiKey,
    String? previousSummary,
    required List<ByoChatMessage> turnsToCompact,
  }) async {
    final cleanKey = apiKey.trim();
    if (cleanKey.isEmpty || turnsToCompact.isEmpty) return null;

    try {
      final baseUrl = validateBaseUrl(
        config.provider == ByoAiProvider.openaiCompatible
            ? config.baseUrl
            : config.effectiveBaseUrl,
      );

      final promptBuffer = StringBuffer();
      final prev = previousSummary?.trim() ?? '';
      if (prev.isNotEmpty) {
        promptBuffer.writeln('Existing summary:');
        promptBuffer.writeln(prev);
        promptBuffer.writeln();
      }
      promptBuffer.writeln('Conversation turns to compact:');
      for (final turn in turnsToCompact) {
        final label = turn.role == 'user' ? 'User' : 'Assistant';
        promptBuffer.writeln('$label: ${turn.content.trim()}');
      }

      const systemPrompt =
          'Summarize the marketplace conversation concisely in <= 900 characters. '
          'Preserve user requirements (budget, location, category, preferences), '
          'listing IDs/titles mentioned, and actions taken or pending. '
          'Output plain text only without markdown headers.';

      final summary = await _callProvider(
        provider: config.provider,
        baseUrl: baseUrl,
        model: config.effectiveModel,
        apiKey: cleanKey,
        systemPrompt: systemPrompt,
        userPrompt: promptBuffer.toString().trim(),
        maxTokens: 320,
        temperature: 0.1,
      );
      final trimmed = summary.trim();
      return trimmed.isEmpty ? null : trimmed;
    } on Object {
      return null;
    }
  }

  /// Runs a multi-step **Gemini Function Calling** loop directly on-device so
  /// Gemini can dynamically choose and call Sell-Ox REST tools with exact
  /// schema-validated parameters (preserving `thoughtSignature` across turns).
  Future<String> generateToolAwareReply({
    required String message,
    required List<({String role, String content})> history,
    required String systemPrompt,
    required List<Map<String, Object?>> functionDeclarations,
    required Future<Map<String, Object?>> Function(
      String name,
      Map<String, Object?> args,
    ) onToolCall,
    int maxSteps = 10,
    int maxTokens = 1024,
  }) async {
    final config = await loadConfig();
    final apiKey = await loadApiKey();
    if (!config.isConnected || apiKey == null || apiKey.isEmpty) {
      throw const ByoAiException(
        'Connect your own AI key in Settings to use Ask AI.',
      );
    }

    if (config.provider != ByoAiProvider.gemini) {
      return generateChatReply(
        message: message,
        history: history,
        systemPrompt: systemPrompt,
        maxTokens: maxTokens,
      );
    }

    final baseUrl = validateBaseUrl(config.effectiveBaseUrl);
    final url =
        '$baseUrl/v1beta/models/${Uri.encodeComponent(config.effectiveModel)}:generateContent';

    final trimmedHistory = history.length > 24
        ? history.sublist(history.length - 24)
        : history;

    final contents = <Map<String, Object?>>[
      for (final turn in trimmedHistory)
        <String, Object?>{
          'role': turn.role == 'user' ? 'user' : 'model',
          'parts': <Map<String, Object?>>[
            <String, Object?>{'text': turn.content},
          ],
        },
      <String, Object?>{
        'role': 'user',
        'parts': <Map<String, Object?>>[
          <String, Object?>{'text': message.trim()},
        ],
      },
    ];

    for (var step = 0; step < maxSteps; step++) {
      final response = await _postGeminiRaw(
        url: url,
        apiKey: apiKey,
        data: <String, Object?>{
          'systemInstruction': <String, Object?>{
            'parts': <Map<String, String>>[
              <String, String>{'text': systemPrompt},
            ],
          },
          'contents': contents,
          'tools': <Map<String, Object?>>[
            <String, Object?>{'functionDeclarations': functionDeclarations},
          ],
          'generationConfig': <String, Object?>{
            'maxOutputTokens': maxTokens,
            'temperature': 0.2,
          },
        },
      );

      final map = _asMap(response);
      final candidates = map?['candidates'];
      if (candidates is! List || candidates.isEmpty) {
        return _extractGeminiText(response);
      }

      final first = _asMap(candidates.first);
      final content = _asMap(first?['content']);
      final rawParts = content?['parts'];
      if (rawParts is! List || rawParts.isEmpty) {
        return _extractGeminiText(response);
      }

      final functionCalls = <({String name, Map<String, Object?> args})>[];
      final textBuffer = StringBuffer();

      for (final rawPart in rawParts) {
        final part = _asMap(rawPart);
        if (part == null) continue;
        final fc = _asMap(part['functionCall']);
        if (fc != null) {
          final name = (fc['name'] as String?)?.trim() ?? '';
          final argsMap = _asMap(fc['args']) ?? const <String, Object?>{};
          if (name.isNotEmpty) {
            functionCalls.add((name: name, args: argsMap));
          }
        } else if (part['text'] is String) {
          textBuffer.write(part['text'] as String);
        }
      }

      if (functionCalls.isEmpty) {
        final text = textBuffer.toString().trim();
        if (text.isNotEmpty) return text;
        throw const ByoAiException('Gemini returned an empty response.');
      }

      // Preserve the exact model content (including thoughtSignature for 3.x)
      contents.add(Map<String, Object?>.from(content!));

      final responseParts = <Map<String, Object?>>[];
      for (final call in functionCalls) {
        final toolOutput = await onToolCall(call.name, call.args);
        final clipped = AssistantContextWindowManager.truncateToolPayload(
          toolOutput,
          maxChars: 3500,
        );
        final boundedResponse = clipped is Map<String, Object?>
            ? clipped
            : clipped is Map
                ? Map<String, Object?>.from(clipped)
                : <String, Object?>{'result': clipped};
        responseParts.add(<String, Object?>{
          'functionResponse': <String, Object?>{
            'name': call.name,
            'response': boundedResponse,
          },
        });
      }

      contents.add(<String, Object?>{
        'role': 'user',
        'parts': responseParts,
      });
    }

    // Reached max tool-calling steps: force one final text-only synthesis turn
    // (no `tools` declared) so the user always gets a grounded answer from the
    // tool outputs already fetched instead of a hard error.
    contents.add(<String, Object?>{
      'role': 'user',
      'parts': <Map<String, Object?>>[
        <String, Object?>{
          'text':
              'You have reached the tool-calling limit for this turn. '
              'Summarize the exact tool results returned above clearly and '
              'concisely for the user. If 0 listings matched the user\'s strict '
              'filters (such as budget or distance), state that clearly first and '
              'optionally mention any closest alternatives separately.',
        },
      ],
    });
    final finalResponse = await _postGeminiRaw(
      url: url,
      apiKey: apiKey,
      data: <String, Object?>{
        'systemInstruction': <String, Object?>{
          'parts': <Map<String, String>>[
            <String, String>{'text': systemPrompt},
          ],
        },
        'contents': contents,
        'generationConfig': <String, Object?>{
          'maxOutputTokens': maxTokens,
          'temperature': 0.2,
        },
      },
    );
    final finalText = _extractGeminiText(finalResponse).trim();
    if (finalText.isNotEmpty) {
      return finalText;
    }

    throw const ByoAiException(
      'Gemini returned an empty response after tool calls.',
    );
  }

  Future<dynamic> _postGeminiRaw({
    required String url,
    required String apiKey,
    required Map<String, Object?> data,
  }) async {
    try {
      final response = await _dio.post<dynamic>(
        url,
        data: data,
        options: Options(
          headers: <String, String>{
            'Content-Type': 'application/json',
            'x-goog-api-key': apiKey,
          },
        ),
      );
      return response.data;
    } on DioException catch (e) {
      final status = e.response?.statusCode;
      if (status == 401 || status == 403) {
        throw ByoAiException(
          'API key was rejected by Gemini (HTTP $status).',
        );
      }
      if (status == 404) {
        final detail = _extractProviderErrorMessage(e.response?.data);
        throw ByoAiException(
          detail != null
              ? 'Gemini (HTTP 404): $detail'
              : 'Model or endpoint not found on Gemini (HTTP 404).',
        );
      }
      if (status == 429) {
        throw const ByoAiException(
          'Gemini rate limit or quota exceeded (HTTP 429).',
        );
      }
      if (status != null) {
        final detail = _extractProviderErrorMessage(e.response?.data);
        throw ByoAiException(
          detail != null
              ? 'Gemini error (HTTP $status): $detail'
              : 'Gemini returned an error (HTTP $status).',
        );
      }
      throw const ByoAiException(
        'Could not reach Gemini. Check your connection and URL.',
      );
    } on ByoAiException {
      rethrow;
    } on Object {
      throw const ByoAiException('Unexpected error while contacting Gemini.');
    }
  }

  /// Sends up to 3 local photos + prompt directly to the user's configured
  /// BYO-AI vision-capable model (Gemini / OpenAI / Anthropic / Compatible)
  /// and returns the model's raw text/JSON response.
  Future<String> generateJsonFromImages({
    required String systemPrompt,
    required String userPrompt,
    required List<({Uint8List bytes, String mimeType})> images,
    int maxTokens = 900,
  }) async {
    if (images.isEmpty) {
      throw const ByoAiException('Add at least 1 photo before using AI auto-fill.');
    }
    final config = await loadConfig();
    if (!config.isConnected) {
      throw const ByoAiException(
        'AI is not configured. Open Me → AI Settings to add your API key.',
      );
    }
    final apiKey = await _secureStorage.read(key: apiKeyStorageKey);
    if (apiKey == null || apiKey.trim().isEmpty) {
      throw const ByoAiException(
        'API key not found. Please save your AI key in Me → AI Settings.',
      );
    }

    final baseUrl = config.provider == ByoAiProvider.openaiCompatible
        ? validateBaseUrl(config.baseUrl)
        : config.effectiveBaseUrl;
    final model = config.effectiveModel;
    final boundedImages = images.take(3).toList(growable: false);

    try {
      switch (config.provider) {
        case ByoAiProvider.gemini:
          final url =
              '$baseUrl/v1beta/models/${Uri.encodeComponent(model)}:generateContent';
          final parts = <Map<String, Object?>>[
            <String, Object?>{'text': userPrompt},
            for (final img in boundedImages)
              <String, Object?>{
                'inlineData': <String, String>{
                  'mimeType': img.mimeType,
                  'data': base64Encode(img.bytes),
                },
              },
          ];
          final response = await _dio.post<dynamic>(
            url,
            data: <String, Object?>{
              'systemInstruction': <String, Object?>{
                'parts': <Map<String, String>>[
                  <String, String>{'text': systemPrompt},
                ],
              },
              'contents': <Map<String, Object?>>[
                <String, Object?>{
                  'role': 'user',
                  'parts': parts,
                },
              ],
              'generationConfig': <String, Object?>{
                'maxOutputTokens': maxTokens,
                'temperature': 0.2,
                'responseMimeType': 'application/json',
              },
            },
            options: Options(
              headers: <String, String>{
                'Content-Type': 'application/json',
                'x-goog-api-key': apiKey.trim(),
              },
            ),
          );
          return _extractGeminiText(response.data);

        case ByoAiProvider.openai:
        case ByoAiProvider.openaiCompatible:
          final url = baseUrl.endsWith('/v1')
              ? '$baseUrl/chat/completions'
              : '$baseUrl/v1/chat/completions';
          final contentParts = <Map<String, Object?>>[
            <String, Object?>{'type': 'text', 'text': userPrompt},
            for (final img in boundedImages)
              <String, Object?>{
                'type': 'image_url',
                'image_url': <String, String>{
                  'url': 'data:${img.mimeType};base64,${base64Encode(img.bytes)}',
                  'detail': 'low',
                },
              },
          ];
          final response = await _dio.post<dynamic>(
            url,
            data: <String, Object?>{
              'model': model,
              'temperature': 0.2,
              'max_tokens': maxTokens,
              'messages': <Map<String, Object?>>[
                <String, Object?>{'role': 'system', 'content': systemPrompt},
                <String, Object?>{'role': 'user', 'content': contentParts},
              ],
            },
            options: Options(
              headers: <String, String>{
                'Content-Type': 'application/json',
                'Authorization': 'Bearer ${apiKey.trim()}',
              },
            ),
          );
          return _extractOpenAiText(response.data);

        case ByoAiProvider.anthropic:
          final url = baseUrl.endsWith('/v1')
              ? '$baseUrl/messages'
              : '$baseUrl/v1/messages';
          final contentParts = <Map<String, Object?>>[
            for (final img in boundedImages)
              <String, Object?>{
                'type': 'image',
                'source': <String, String>{
                  'type': 'base64',
                  'media_type': img.mimeType,
                  'data': base64Encode(img.bytes),
                },
              },
            <String, Object?>{'type': 'text', 'text': userPrompt},
          ];
          final response = await _dio.post<dynamic>(
            url,
            data: <String, Object?>{
              'model': model,
              'max_tokens': math.max(maxTokens, _anthropicMinMaxTokens),
              'system': systemPrompt,
              'messages': <Map<String, Object?>>[
                <String, Object?>{'role': 'user', 'content': contentParts},
              ],
            },
            options: Options(
              headers: <String, String>{
                'Content-Type': 'application/json',
                'x-api-key': apiKey.trim(),
                'anthropic-version': '2023-06-01',
              },
            ),
          );
          return _extractAnthropicText(response.data);
      }
    } on DioException catch (e) {
      final status = e.response?.statusCode;
      if (status == 401 || status == 403) {
        throw ByoAiException(
          'API key was rejected by ${config.provider.displayName} (HTTP $status).',
        );
      }
      if (status == 429) {
        throw ByoAiException(
          '${config.provider.displayName} rate limit reached. Please wait a moment and retry.',
        );
      }
      final detail = _extractProviderErrorMessage(e.response?.data);
      throw ByoAiException(
        detail != null && detail.isNotEmpty
            ? '${config.provider.displayName} error: $detail'
            : 'Could not reach ${config.provider.displayName}. Check your connection and retry.',
      );
    }
  }

  Future<String> _callProvider({
    required ByoAiProvider provider,
    required String baseUrl,
    required String model,
    required String apiKey,
    required String systemPrompt,
    required String userPrompt,
    required int maxTokens,
    List<ByoChatMessage>? messages,
    double temperature = 0.2,
  }) async {
    final hasMultiTurn = messages != null && messages.isNotEmpty;
    try {
      switch (provider) {
        case ByoAiProvider.gemini:
          final url =
              '$baseUrl/v1beta/models/${Uri.encodeComponent(model)}:generateContent';
          final contents = hasMultiTurn
              ? <Map<String, Object?>>[
                  for (final turn in messages)
                    <String, Object?>{
                      'role': turn.role == 'user' ? 'user' : 'model',
                      'parts': <Map<String, String>>[
                        <String, String>{'text': turn.content},
                      ],
                    },
                ]
              : <Map<String, Object?>>[
                  <String, Object?>{
                    'role': 'user',
                    'parts': <Map<String, String>>[
                      <String, String>{'text': userPrompt},
                    ],
                  },
                ];
          final response = await _dio.post<dynamic>(
            url,
            data: <String, Object?>{
              'systemInstruction': <String, Object?>{
                'parts': <Map<String, String>>[
                  <String, String>{'text': systemPrompt},
                ],
              },
              'contents': contents,
              'generationConfig': <String, Object?>{
                'maxOutputTokens': maxTokens,
                'temperature': temperature,
              },
            },
            options: Options(
              headers: <String, String>{
                'Content-Type': 'application/json',
                'x-goog-api-key': apiKey,
              },
            ),
          );
          return _extractGeminiText(response.data);

        case ByoAiProvider.openai:
        case ByoAiProvider.openaiCompatible:
          final url = baseUrl.endsWith('/v1')
              ? '$baseUrl/chat/completions'
              : '$baseUrl/v1/chat/completions';
          final openAiMessages = <Map<String, String>>[
            <String, String>{'role': 'system', 'content': systemPrompt},
            if (hasMultiTurn)
              for (final turn in messages)
                <String, String>{
                  'role': turn.role == 'user' ? 'user' : 'assistant',
                  'content': turn.content,
                }
            else
              <String, String>{'role': 'user', 'content': userPrompt},
          ];
          final response = await _dio.post<dynamic>(
            url,
            data: <String, Object?>{
              'model': model,
              'temperature': temperature,
              'max_tokens': maxTokens,
              'messages': openAiMessages,
            },
            options: Options(
              headers: <String, String>{
                'Content-Type': 'application/json',
                'Authorization': 'Bearer $apiKey',
              },
            ),
          );
          return _extractOpenAiText(response.data);

        case ByoAiProvider.anthropic:
          final url = baseUrl.endsWith('/v1')
              ? '$baseUrl/messages'
              : '$baseUrl/v1/messages';
          final anthropicMessages = hasMultiTurn
              ? _normalizeAnthropicMessages(
                  messages,
                  fallbackUserPrompt: userPrompt,
                )
              : <Map<String, String>>[
                  <String, String>{'role': 'user', 'content': userPrompt},
                ];
          final response = await _dio.post<dynamic>(
            url,
            data: <String, Object?>{
              'model': model,
              // No `temperature`: current Claude models reject it.
              'max_tokens': math.max(maxTokens, _anthropicMinMaxTokens),
              'system': systemPrompt,
              'messages': anthropicMessages,
            },
            options: Options(
              headers: <String, String>{
                'Content-Type': 'application/json',
                'x-api-key': apiKey,
                'anthropic-version': '2023-06-01',
              },
            ),
          );
          return _extractAnthropicText(response.data);
      }
    } on DioException catch (e) {
      final status = e.response?.statusCode;
      if (status == 401 || status == 403) {
        throw ByoAiException(
          'API key was rejected by ${provider.displayName} (HTTP $status).',
        );
      }
      if (status == 404) {
        final detail = _extractProviderErrorMessage(e.response?.data);
        throw ByoAiException(
          detail != null
              ? '${provider.displayName} (HTTP 404): $detail'
              : 'Model or endpoint not found on ${provider.displayName} (HTTP 404).',
        );
      }
      if (status == 429) {
        throw ByoAiException(
          '${provider.displayName} rate limit or quota exceeded (HTTP 429).',
        );
      }
      if (status != null) {
        final detail = _extractProviderErrorMessage(e.response?.data);
        throw ByoAiException(
          detail != null
              ? '${provider.displayName} error (HTTP $status): $detail'
              : '${provider.displayName} returned an error (HTTP $status).',
        );
      }
      throw ByoAiException(
        'Could not reach ${provider.displayName}. Check your connection and URL.',
      );
    } on ByoAiException {
      rethrow;
    } on Object {
      throw ByoAiException(
        'Unexpected error while contacting ${provider.displayName}.',
      );
    }
  }

  /// Normalizes multi-turn messages for Anthropic's Messages API:
  /// merges consecutive same-role turns and ensures the first turn is `user`.
  static List<Map<String, String>> _normalizeAnthropicMessages(
    List<ByoChatMessage> messages, {
    required String fallbackUserPrompt,
  }) {
    final normalized = <Map<String, String>>[];
    for (final turn in messages) {
      final text = turn.content.trim();
      if (text.isEmpty) continue;
      final role = turn.role == 'user' ? 'user' : 'assistant';
      if (normalized.isEmpty && role != 'user') {
        continue;
      }
      if (normalized.isNotEmpty && normalized.last['role'] == role) {
        normalized.last = <String, String>{
          'role': role,
          'content': '${normalized.last['content']}\n\n$text',
        };
      } else {
        normalized.add(<String, String>{'role': role, 'content': text});
      }
    }
    if (normalized.isEmpty) {
      return <Map<String, String>>[
        <String, String>{'role': 'user', 'content': fallbackUserPrompt},
      ];
    }
    return normalized;
  }

  String? _extractProviderErrorMessage(dynamic data) {
    final map = _asMap(data);
    final err = map?['error'];
    if (err is Map) {
      final msg = err['message'];
      if (msg is String && msg.trim().isNotEmpty) return msg.trim();
    }
    if (err is String && err.trim().isNotEmpty) return err.trim();
    return null;
  }

  String _extractGeminiText(dynamic data) {
    final map = _asMap(data);
    final candidates = map?['candidates'];
    if (candidates is List && candidates.isNotEmpty) {
      final first = _asMap(candidates.first);
      final content = _asMap(first?['content']);
      final parts = content?['parts'];
      if (parts is List && parts.isNotEmpty) {
        final buffer = StringBuffer();
        for (final part in parts) {
          final text = _asMap(part)?['text'];
          if (text is String) buffer.write(text);
        }
        final result = buffer.toString().trim();
        if (result.isNotEmpty) return result;
      }
      final finishReason = first?['finishReason'];
      if (finishReason is String && finishReason.isNotEmpty) {
        throw ByoAiException('Gemini did not return text ($finishReason).');
      }
    }
    final promptFeedback = _asMap(map?['promptFeedback']);
    final blockReason = promptFeedback?['blockReason'];
    if (blockReason is String && blockReason.isNotEmpty) {
      throw ByoAiException('Gemini blocked this prompt ($blockReason).');
    }
    throw const ByoAiException('Unexpected response format from Gemini.');
  }

  String _extractOpenAiText(dynamic data) {
    final map = _asMap(data);
    final choices = map?['choices'];
    if (choices is List && choices.isNotEmpty) {
      final first = _asMap(choices.first);
      final message = _asMap(first?['message']);
      final content = message?['content'];
      if (content is String) {
        return content.trim();
      }
    }
    throw const ByoAiException('Unexpected response format from AI provider.');
  }

  String _extractAnthropicText(dynamic data) {
    final map = _asMap(data);
    final content = map?['content'];
    if (content is List && content.isNotEmpty) {
      final buffer = StringBuffer();
      for (final block in content) {
        final text = _asMap(block)?['text'];
        if (text is String) buffer.write(text);
      }
      final result = buffer.toString().trim();
      if (result.isNotEmpty) return result;
    }
    throw const ByoAiException('Unexpected response format from Anthropic.');
  }

  Map<String, dynamic>? _asMap(dynamic value) {
    if (value is Map<String, dynamic>) return value;
    if (value is Map) return Map<String, dynamic>.from(value);
    if (value is String) {
      try {
        final decoded = jsonDecode(value);
        if (decoded is Map<String, dynamic>) return decoded;
        if (decoded is Map) return Map<String, dynamic>.from(decoded);
      } on FormatException {
        return null;
      }
    }
    return null;
  }

  ({String title, String description}) _parseTranslationJson(String raw) {
    var cleaned = raw.trim();
    final fenceMatch =
        RegExp(r'```(?:json)?\s*([\s\S]*?)```', caseSensitive: false)
            .firstMatch(cleaned);
    if (fenceMatch != null) {
      cleaned = fenceMatch.group(1)?.trim() ?? cleaned;
    }
    final firstBrace = cleaned.indexOf('{');
    final lastBrace = cleaned.lastIndexOf('}');
    if (firstBrace >= 0 && lastBrace > firstBrace) {
      cleaned = cleaned.substring(firstBrace, lastBrace + 1);
    }

    try {
      final decoded = jsonDecode(cleaned);
      if (decoded is Map) {
        final map = Map<String, dynamic>.from(decoded);
        return (
          title: (map['title'] as String?)?.trim() ?? '',
          description: (map['description'] as String?)?.trim() ?? '',
        );
      }
    } on FormatException {
      // Fall through to error.
    }
    throw const ByoAiException(
      'Could not parse translated text from the AI response.',
    );
  }

  Future<Map<String, Map<String, dynamic>>> _loadCache() async {
    final prefs = await _getPrefs();
    final raw = prefs.getString(txCachePrefKey);
    final map = <String, Map<String, dynamic>>{};
    if (raw == null || raw.isEmpty) return map;
    try {
      final decoded = jsonDecode(raw);
      if (decoded is Map) {
        for (final entry in decoded.entries) {
          final key = entry.key.toString();
          final value = entry.value;
          if (value is Map) {
            map[key] = Map<String, dynamic>.from(value);
          }
        }
      }
    } on FormatException {
      // Reset corrupt cache cleanly.
    }
    return map;
  }

  Future<ListingTranslationResult?> _readFromCache(String cacheKey) async {
    final cache = await _loadCache();
    final entry = cache[cacheKey];
    if (entry == null) return null;
    return ListingTranslationResult.fromJson(entry, fromCache: true);
  }

  Future<void> _writeToCache(
    String cacheKey,
    ListingTranslationResult result,
  ) async {
    final cache = await _loadCache();
    cache.remove(cacheKey);
    cache[cacheKey] = result.toJson();
    while (cache.length > maxCacheEntries) {
      cache.remove(cache.keys.first);
    }
    final prefs = await _getPrefs();
    await prefs.setString(txCachePrefKey, jsonEncode(cache));
  }
}

/// Provides the on-device [ByoAiService].
final byoAiServiceProvider = Provider<ByoAiService>((ref) {
  return ByoAiService();
});

/// Async state notifier managing non-secret [ByoAiConfig].
class ByoAiConfigNotifier extends AsyncNotifier<ByoAiConfig> {
  @override
  FutureOr<ByoAiConfig> build() {
    return ref.read(byoAiServiceProvider).loadConfig();
  }

  Future<void> saveConfigAndKey(ByoAiConfig config, {String? apiKey}) async {
    final service = ref.read(byoAiServiceProvider);
    await service.saveConfigAndKey(config, apiKey: apiKey);
    state = AsyncData(await service.loadConfig());
  }

  Future<void> setAutoTranslate(bool value) async {
    final current = state.valueOrNull ?? await future;
    final next = current.copyWith(autoTranslateListings: value);
    final service = ref.read(byoAiServiceProvider);
    await service.saveConfigAndKey(next);
    state = AsyncData(await service.loadConfig());
  }

  Future<void> clearCredentials() async {
    final service = ref.read(byoAiServiceProvider);
    await service.clearCredentials();
    state = const AsyncData(ByoAiConfig());
  }
}

/// Current non-secret BYO-AI configuration.
final byoAiConfigProvider =
    AsyncNotifierProvider<ByoAiConfigNotifier, ByoAiConfig>(
  ByoAiConfigNotifier.new,
);
