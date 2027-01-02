import 'package:flutter/foundation.dart';

/// Supported user-supplied AI providers for on-device translation.
enum ByoAiProvider {
  gemini(
    id: 'gemini',
    displayName: 'Gemini',
    defaultModel: 'gemini-3.5-flash-lite',
    defaultBaseUrl: 'https://generativelanguage.googleapis.com',
    apiKeyHint: 'AQ. or AIza...',
  ),
  openai(
    id: 'openai',
    displayName: 'OpenAI',
    defaultModel: 'gpt-4o-mini',
    defaultBaseUrl: 'https://api.openai.com',
    apiKeyHint: 'sk-...',
  ),
  anthropic(
    id: 'anthropic',
    displayName: 'Anthropic',
    defaultModel: 'claude-haiku-5-5',
    defaultBaseUrl: 'https://api.anthropic.com',
    apiKeyHint: 'sk-ant-...',
  ),
  openaiCompatible(
    id: 'openaiCompatible',
    displayName: 'Custom HTTPS',
    defaultModel: 'llama-3.3-70b-versatile',
    defaultBaseUrl: '',
    apiKeyHint: 'Your provider API key',
  );

  const ByoAiProvider({
    required this.id,
    required this.displayName,
    required this.defaultModel,
    required this.defaultBaseUrl,
    required this.apiKeyHint,
  });

  final String id;
  final String displayName;
  final String defaultModel;
  final String defaultBaseUrl;
  final String apiKeyHint;

  static ByoAiProvider fromId(String? raw) {
    for (final provider in ByoAiProvider.values) {
      if (provider.id == raw || provider.name == raw) {
        return provider;
      }
    }
    return ByoAiProvider.gemini;
  }
}

/// Non-secret BYO-AI configuration stored in `SharedPreferences`.
///
/// The raw API key MUST NEVER be included in this object or its JSON output.
@immutable
class ByoAiConfig {
  const ByoAiConfig({
    this.enabled = false,
    this.provider = ByoAiProvider.gemini,
    this.model = 'gemini-3.5-flash-lite',
    this.baseUrl = 'https://generativelanguage.googleapis.com',
    this.autoTranslateListings = false,
    this.hasApiKey = false,
    this.apiKeyLast4 = '',
  });

  final bool enabled;
  final ByoAiProvider provider;
  final String model;
  final String baseUrl;
  final bool autoTranslateListings;
  final bool hasApiKey;
  final String apiKeyLast4;

  bool get isConnected => enabled && hasApiKey;

  String get effectiveModel =>
      model.trim().isNotEmpty ? model.trim() : provider.defaultModel;

  String get effectiveBaseUrl {
    final trimmed = baseUrl.trim();
    if (trimmed.isNotEmpty) return trimmed;
    return provider.defaultBaseUrl;
  }

  ByoAiConfig copyWith({
    bool? enabled,
    ByoAiProvider? provider,
    String? model,
    String? baseUrl,
    bool? autoTranslateListings,
    bool? hasApiKey,
    String? apiKeyLast4,
  }) {
    return ByoAiConfig(
      enabled: enabled ?? this.enabled,
      provider: provider ?? this.provider,
      model: model ?? this.model,
      baseUrl: baseUrl ?? this.baseUrl,
      autoTranslateListings:
          autoTranslateListings ?? this.autoTranslateListings,
      hasApiKey: hasApiKey ?? this.hasApiKey,
      apiKeyLast4: apiKeyLast4 ?? this.apiKeyLast4,
    );
  }

  Map<String, Object?> toJson() => <String, Object?>{
        'enabled': enabled,
        'provider': provider.id,
        'model': model,
        'baseUrl': baseUrl,
        'autoTranslateListings': autoTranslateListings,
        'hasApiKey': hasApiKey,
        'apiKeyLast4': apiKeyLast4,
      };

  factory ByoAiConfig.fromJson(Map<String, dynamic> json) {
    final provider = ByoAiProvider.fromId(json['provider'] as String?);
    final rawModel = (json['model'] as String?)?.trim() ?? '';
    final rawBaseUrl = (json['baseUrl'] as String?)?.trim() ?? '';
    return ByoAiConfig(
      enabled: json['enabled'] == true,
      provider: provider,
      // The former Anthropic default has been shut down.
      model: rawModel.isNotEmpty && rawModel != 'claude-3-5-haiku-latest'
          ? rawModel
          : provider.defaultModel,
      baseUrl: rawBaseUrl.isNotEmpty ? rawBaseUrl : provider.defaultBaseUrl,
      autoTranslateListings: json['autoTranslateListings'] == true,
      hasApiKey: json['hasApiKey'] == true,
      apiKeyLast4: (json['apiKeyLast4'] as String?) ?? '',
    );
  }

  @override
  bool operator ==(Object other) =>
      identical(this, other) ||
      other is ByoAiConfig &&
          runtimeType == other.runtimeType &&
          enabled == other.enabled &&
          provider == other.provider &&
          model == other.model &&
          baseUrl == other.baseUrl &&
          autoTranslateListings == other.autoTranslateListings &&
          hasApiKey == other.hasApiKey &&
          apiKeyLast4 == other.apiKeyLast4;

  @override
  int get hashCode => Object.hash(
        enabled,
        provider,
        model,
        baseUrl,
        autoTranslateListings,
        hasApiKey,
        apiKeyLast4,
      );
}

/// Result of translating a listing title and description via BYO-AI.
@immutable
class ListingTranslationResult {
  const ListingTranslationResult({
    required this.title,
    required this.description,
    required this.targetLang,
    required this.provider,
    this.fromCache = false,
  });

  final String title;
  final String description;
  final String targetLang;
  final ByoAiProvider provider;
  final bool fromCache;

  Map<String, Object?> toJson() => <String, Object?>{
        'title': title,
        'description': description,
        'targetLang': targetLang,
        'provider': provider.id,
      };

  factory ListingTranslationResult.fromJson(
    Map<String, dynamic> json, {
    bool fromCache = true,
  }) {
    return ListingTranslationResult(
      title: (json['title'] as String?) ?? '',
      description: (json['description'] as String?) ?? '',
      targetLang: (json['targetLang'] as String?) ?? '',
      provider: ByoAiProvider.fromId(json['provider'] as String?),
      fromCache: fromCache,
    );
  }
}

/// Safe, user-facing exception thrown by [ByoAiService].
///
/// Messages never include raw API keys.
class ByoAiException implements Exception {
  const ByoAiException(this.message);

  final String message;

  @override
  String toString() => message;
}
