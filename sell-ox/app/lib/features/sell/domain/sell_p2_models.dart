import 'package:flutter/foundation.dart';
import 'package:sellox/features/sell/domain/sell_models.dart';

/// Lifecycle states for AI Photo Draft Auto-Fill (`P2-APP-04`).
enum AiDraftStatus {
  idle,
  submitting,
  polling,
  completed,
  timeout,
  error;

  bool get isBusy =>
      this == AiDraftStatus.submitting || this == AiDraftStatus.polling;

  bool get isManualFallback =>
      this == AiDraftStatus.timeout || this == AiDraftStatus.error;
}

/// Confidence-scored AI suggestion for a single listing draft field.
@immutable
class AiDraftFieldSuggestion {
  const AiDraftFieldSuggestion({
    required this.fieldKey,
    required this.value,
    required this.confidence,
    this.accepted = false,
  });

  final String fieldKey;
  final Object value;

  /// Normalized confidence score in `[0.0, 1.0]`.
  final double confidence;
  final bool accepted;

  int get confidencePercent => (confidence.clamp(0.0, 1.0) * 100).round();

  String get confidenceTier {
    if (confidence >= 0.8) return 'high';
    if (confidence >= 0.55) return 'medium';
    return 'low';
  }

  AiDraftFieldSuggestion copyWith({
    bool? accepted,
  }) {
    return AiDraftFieldSuggestion(
      fieldKey: fieldKey,
      value: value,
      confidence: confidence,
      accepted: accepted ?? this.accepted,
    );
  }
}

/// Immutable state for the AI Photo Draft Auto-Fill controller (`P2-APP-04`).
@immutable
class AiDraftState {
  const AiDraftState({
    this.status = AiDraftStatus.idle,
    this.jobId,
    this.suggestions = const <String, AiDraftFieldSuggestion>{},
    this.pollAttempts = 0,
    this.errorMessage,
  });

  final AiDraftStatus status;
  final String? jobId;
  final Map<String, AiDraftFieldSuggestion> suggestions;
  final int pollAttempts;
  final String? errorMessage;

  bool get isBusy => status.isBusy;
  bool get isManualFallback => status.isManualFallback;
  bool get hasSuggestions => suggestions.isNotEmpty;

  AiDraftState copyWith({
    AiDraftStatus? status,
    String? jobId,
    Map<String, AiDraftFieldSuggestion>? suggestions,
    int? pollAttempts,
    String? errorMessage,
    bool clearError = false,
  }) {
    return AiDraftState(
      status: status ?? this.status,
      jobId: jobId ?? this.jobId,
      suggestions: suggestions ?? this.suggestions,
      pollAttempts: pollAttempts ?? this.pollAttempts,
      errorMessage: clearError ? null : (errorMessage ?? this.errorMessage),
    );
  }
}

/// Metadata for a short video attachment inside Step 1 (`P2-APP-04`).
@immutable
class VideoAttachmentDescriptor {
  const VideoAttachmentDescriptor({
    required this.fileName,
    required this.sizeBytes,
    required this.durationSeconds,
    this.mimeType,
    this.localPath,
  });

  final String fileName;
  final int sizeBytes;
  final double durationSeconds;
  final String? mimeType;
  final String? localPath;

  double get sizeMegabytes => sizeBytes / (1024 * 1024);

  String get normalizedExtension {
    final idx = fileName.lastIndexOf('.');
    if (idx < 0 || idx == fileName.length - 1) return '';
    return fileName.substring(idx + 1).trim().toLowerCase();
  }
}

/// Validation failure reasons for short video attachments (`P2-APP-04`).
enum VideoValidationError {
  alreadyAttached,
  unsupportedFormat,
  tooLong,
  tooLarge,
  invalidDuration,
  invalidSize,
}

/// Result returned by [VideoAttachmentValidator.validate].
@immutable
class VideoAttachmentValidationResult {
  const VideoAttachmentValidationResult({
    required this.isValid,
    this.error,
    this.messageEn,
    this.messageMl,
  });

  const VideoAttachmentValidationResult.valid()
      : isValid = true,
        error = null,
        messageEn = null,
        messageMl = null;

  final bool isValid;
  final VideoValidationError? error;
  final String? messageEn;
  final String? messageMl;

  String? messageFor(bool isMl) => isMl ? messageMl : messageEn;
}

/// Enforces short video bounds: `<= 30s`, raw `<= 200 MB`, target compressed
/// `<= 30 MB` (hard exception cap `<= 50 MB`), MP4/MOV/WebM, max 1 video.
abstract final class VideoAttachmentValidator {
  static const int maxCount = 1;
  static const double maxDurationSeconds = 30.0;
  static const int rawMaxBytes = 200 * 1024 * 1024; // 200 MB raw before compression
  static const int targetMaxBytes = 30 * 1024 * 1024; // 30 MB standard target
  static const int maxBytes = 50 * 1024 * 1024; // 50 MB exception hard cap

  static const Set<String> allowedExtensions = <String>{
    'mp4',
    'mov',
    'webm',
  };

  static const Set<String> allowedMimeTypes = <String>{
    'video/mp4',
    'video/quicktime',
    'video/webm',
  };

  static VideoAttachmentValidationResult validate(
    VideoAttachmentDescriptor candidate, {
    int existingVideoCount = 0,
    bool isRawPreCompression = false,
  }) {
    if (existingVideoCount >= maxCount) {
      return const VideoAttachmentValidationResult(
        isValid: false,
        error: VideoValidationError.alreadyAttached,
        messageEn: 'Only 1 short video can be attached per listing.',
        messageMl: 'ഒരു പരസ്യത്തിൽ 1 ചെറിയ വീഡിയോ മാത്രമേ ചേർക്കാനാകൂ.',
      );
    }

    final ext = candidate.normalizedExtension;
    final mime = candidate.mimeType?.trim().toLowerCase() ?? '';
    final extAllowed = allowedExtensions.contains(ext);
    final mimeAllowed = mime.isNotEmpty && allowedMimeTypes.contains(mime);
    if (!extAllowed && !mimeAllowed) {
      return const VideoAttachmentValidationResult(
        isValid: false,
        error: VideoValidationError.unsupportedFormat,
        messageEn: 'Unsupported format. Use MP4, MOV, or WebM.',
        messageMl: 'ഈ ഫോർമാറ്റ് അനുവദനീയമല്ല. MP4, MOV, അല്ലെങ്കിൽ WebM ഉപയോഗിക്കുക.',
      );
    }
    if (mime.isNotEmpty && !mimeAllowed) {
      return const VideoAttachmentValidationResult(
        isValid: false,
        error: VideoValidationError.unsupportedFormat,
        messageEn: 'Unsupported MIME type. Use MP4, MOV, or WebM.',
        messageMl: 'ഈ വീഡിയോ തരം അനുവദനീയമല്ല. MP4, MOV, അല്ലെങ്കിൽ WebM ഉപയോഗിക്കുക.',
      );
    }

    if (candidate.durationSeconds <= 0) {
      return const VideoAttachmentValidationResult(
        isValid: false,
        error: VideoValidationError.invalidDuration,
        messageEn: 'Video duration must be greater than 0 seconds.',
        messageMl: 'വീഡിയോ ദൈർഘ്യം 0 സെക്കൻഡിൽ കൂടുതലായിരിക്കണം.',
      );
    }
    if (candidate.durationSeconds > maxDurationSeconds) {
      return const VideoAttachmentValidationResult(
        isValid: false,
        error: VideoValidationError.tooLong,
        messageEn:
            'Video must be 30 seconds or shorter. Paste a YouTube link for longer walkthroughs.',
        messageMl:
            'വീഡിയോയ്ക്ക് 30 സെക്കൻഡ് അല്ലെങ്കിൽ അതിൽ കുറവായിരിക്കണം. വലിയ വീഡിയോകൾക്ക് YouTube ലിങ്ക് ചേർക്കുക.',
      );
    }

    if (candidate.sizeBytes <= 0) {
      return const VideoAttachmentValidationResult(
        isValid: false,
        error: VideoValidationError.invalidSize,
        messageEn: 'Video file appears to be empty.',
        messageMl: 'വീഡിയോ ഫയൽ ശൂന്യമാണ്.',
      );
    }
    final byteCap = isRawPreCompression ? rawMaxBytes : maxBytes;
    if (candidate.sizeBytes > byteCap) {
      return VideoAttachmentValidationResult(
        isValid: false,
        error: VideoValidationError.tooLarge,
        messageEn: isRawPreCompression
            ? 'Raw video must be 200 MB or smaller. Use a YouTube link for larger videos.'
            : 'Compressed video is still over 50 MB. Please trim it or use a YouTube link.',
        messageMl: isRawPreCompression
            ? 'വീഡിയോ ഫയൽ 200 MB-ൽ താഴെയായിരിക്കണം. വലിയ വീഡിയോകൾക്ക് YouTube ലിങ്ക് ഉപയോഗിക്കുക.'
            : 'കംപ്രസ് ചെയ്ത വീഡിയോ 50 MB-ൽ കൂടുതലാണ്. ചെറുതാക്കുക അല്ലെങ്കിൽ YouTube ലിങ്ക് ഉപയോഗിക്കുക.',
      );
    }

    return const VideoAttachmentValidationResult.valid();
  }
}

/// Supported external video platforms (no duration limit; zero platform egress).
enum ExternalVideoPlatform {
  youtube,
  instagram,
  facebook,
}

/// Normalized external video link parsed by [ExternalVideoUrlParser].
class ParsedExternalVideo {
  const ParsedExternalVideo({
    required this.platform,
    required this.normalizedUrl,
    required this.label,
    this.videoId,
    this.thumbnailUrl,
  });

  final ExternalVideoPlatform platform;
  final String normalizedUrl;
  final String label;
  final String? videoId;
  final String? thumbnailUrl;
}

/// Strict allowlist parser for YouTube, Instagram Reels/Posts, and Facebook Videos.
///
/// Rejects arbitrary or spoofed domains so listings only link to trusted hosts.
abstract final class ExternalVideoUrlParser {
  static final RegExp _ytIdPattern = RegExp(r'^[A-Za-z0-9_-]{11}$');
  static final RegExp _igCodePattern = RegExp(r'^[A-Za-z0-9_-]{5,40}$');
  static final RegExp _fbDigitsPattern = RegExp(r'^\d{5,30}$');
  static final RegExp _fbShortPattern = RegExp(r'^[A-Za-z0-9_-]{4,40}$');

  static ParsedExternalVideo? parse(String rawUrl) {
    final trimmed = rawUrl.trim();
    if (trimmed.isEmpty) {
      return null;
    }
    final uri = Uri.tryParse(trimmed);
    if (uri == null || !uri.hasScheme) {
      return null;
    }
    final scheme = uri.scheme.toLowerCase();
    if (scheme != 'https' && scheme != 'http') {
      return null;
    }
    final host = uri.host
        .toLowerCase()
        .replaceFirst(RegExp(r'^www\.|^m\.|^web\.|^mobile\.'), '');

    // 1. YouTube
    if (host == 'youtu.be' ||
        host == 'youtube.com' ||
        host == 'youtube-nocookie.com') {
      String? id;
      if (host == 'youtu.be' && uri.pathSegments.isNotEmpty) {
        id = uri.pathSegments.first;
      } else if (uri.path == '/watch') {
        id = uri.queryParameters['v'];
      } else if (uri.pathSegments.length >= 2 &&
          (uri.pathSegments.first == 'shorts' ||
              uri.pathSegments.first == 'embed' ||
              uri.pathSegments.first == 'live')) {
        id = uri.pathSegments[1];
      }
      if (id != null && _ytIdPattern.hasMatch(id)) {
        return ParsedExternalVideo(
          platform: ExternalVideoPlatform.youtube,
          normalizedUrl: 'https://youtu.be/$id',
          label: 'YouTube Video',
          videoId: id,
          thumbnailUrl: 'https://img.youtube.com/vi/$id/hqdefault.jpg',
        );
      }
      return null;
    }

    // 2. Instagram Reels / Videos / Posts
    if (host == 'instagram.com' || host == 'instagr.am') {
      final segs = uri.pathSegments;
      if (segs.length >= 2 &&
          (segs[0] == 'reel' || segs[0] == 'reels' || segs[0] == 'p')) {
        final code = segs[1];
        if (_igCodePattern.hasMatch(code)) {
          final kind = segs[0] == 'p' ? 'p' : 'reel';
          return ParsedExternalVideo(
            platform: ExternalVideoPlatform.instagram,
            normalizedUrl: 'https://www.instagram.com/$kind/$code/',
            label: kind == 'reel' ? 'Instagram Reel' : 'Instagram Video',
            videoId: code,
          );
        }
      }
      return null;
    }

    // 3. Facebook Videos / Reels / Watch / fb.watch
    if (host == 'fb.watch') {
      if (uri.pathSegments.isNotEmpty &&
          _fbShortPattern.hasMatch(uri.pathSegments.first)) {
        final code = uri.pathSegments.first;
        return ParsedExternalVideo(
          platform: ExternalVideoPlatform.facebook,
          normalizedUrl: 'https://fb.watch/$code/',
          label: 'Facebook Video',
          videoId: code,
        );
      }
      return null;
    }
    if (host == 'facebook.com' || host == 'fb.com') {
      final segs = uri.pathSegments;
      if (segs.length >= 2 && segs[0] == 'reel' && _fbDigitsPattern.hasMatch(segs[1])) {
        return ParsedExternalVideo(
          platform: ExternalVideoPlatform.facebook,
          normalizedUrl: 'https://www.facebook.com/reel/${segs[1]}/',
          label: 'Facebook Reel',
          videoId: segs[1],
        );
      }
      if (uri.path == '/watch' || (segs.length == 1 && segs[0] == 'watch')) {
        final v = uri.queryParameters['v'];
        if (v != null && _fbDigitsPattern.hasMatch(v)) {
          return ParsedExternalVideo(
            platform: ExternalVideoPlatform.facebook,
            normalizedUrl: 'https://www.facebook.com/watch/?v=$v',
            label: 'Facebook Video',
            videoId: v,
          );
        }
      }
      final videosIdx = segs.indexOf('videos');
      if (videosIdx >= 0 && videosIdx + 1 < segs.length) {
        final maybeId = segs[videosIdx + 1];
        if (_fbDigitsPattern.hasMatch(maybeId)) {
          return ParsedExternalVideo(
            platform: ExternalVideoPlatform.facebook,
            normalizedUrl: 'https://www.facebook.com/watch/?v=$maybeId',
            label: 'Facebook Video',
            videoId: maybeId,
          );
        }
      }
      if (segs.length >= 2 && segs[0] == 'share' && (segs[1] == 'r' || segs[1] == 'v')) {
        final code = segs.length >= 3 ? segs[2] : null;
        if (code != null && _fbShortPattern.hasMatch(code)) {
          return ParsedExternalVideo(
            platform: ExternalVideoPlatform.facebook,
            normalizedUrl: 'https://www.facebook.com/share/${segs[1]}/$code/',
            label: segs[1] == 'r' ? 'Facebook Reel' : 'Facebook Video',
            videoId: code,
          );
        }
      }
      return null;
    }

    return null;
  }

  static String? normalize(String rawUrl) => parse(rawUrl)?.normalizedUrl;
}

/// Backwards-compatible wrapper delegating to [ExternalVideoUrlParser].
abstract final class YouTubeUrlParser {
  static String? extractVideoId(String rawUrl) {
    final parsed = ExternalVideoUrlParser.parse(rawUrl);
    return parsed?.platform == ExternalVideoPlatform.youtube
        ? parsed?.videoId
        : null;
  }

  static String? normalize(String rawUrl) {
    final parsed = ExternalVideoUrlParser.parse(rawUrl);
    return parsed?.platform == ExternalVideoPlatform.youtube
        ? parsed?.normalizedUrl
        : null;
  }
}

/// Locale mapping and text-merging helpers for voice description dictation (`en`/`ml`).
abstract final class VoiceDescriptionHelper {
  static String speechLocaleId(bool isMl) => isMl ? 'ml_IN' : 'en_IN';

  static String languageLabel(bool isMl) => isMl ? 'മലയാളം' : 'English';

  static String buttonLabel({
    required bool isListening,
    required bool isMl,
  }) {
    if (isListening) {
      return isMl ? 'കേൾക്കുന്നു... നിർത്താൻ ടാപ്പ് ചെയ്യുക' : 'Listening... Tap to stop';
    }
    return isMl ? 'ശബ്ദം വഴി വിവരണം' : 'Dictate description';
  }

  /// Appends a recognized transcript chunk cleanly onto an existing description.
  static String appendTranscript(String existing, String transcript) {
    final cleanTranscript = transcript.trim();
    if (cleanTranscript.isEmpty) return existing;
    final cleanExisting = existing.trimRight();
    if (cleanExisting.isEmpty) return cleanTranscript;
    return '$cleanExisting $cleanTranscript';
  }
}

/// Visual severity for pre-publish quality & price hints (`P2-APP-04`).
enum PrePublishHintSeverity { info, warning, error }

/// Single actionable hint shown before publishing a listing draft.
@immutable
class PrePublishHint {
  const PrePublishHint({
    required this.code,
    required this.severity,
    required this.titleEn,
    required this.titleMl,
    required this.bodyEn,
    required this.bodyMl,
  });

  final String code;
  final PrePublishHintSeverity severity;
  final String titleEn;
  final String titleMl;
  final String bodyEn;
  final String bodyMl;

  String titleFor(bool isMl) => isMl ? titleMl : titleEn;
  String bodyFor(bool isMl) => isMl ? bodyMl : bodyEn;
}

/// Pure evaluator generating quality and price hints for a [SellDraftState].
abstract final class PrePublishHintEvaluator {
  static List<PrePublishHint> evaluate(SellDraftState draft) {
    final hints = <PrePublishHint>[];

    if (draft.usableMediaCount == 0) {
      hints.add(
        const PrePublishHint(
          code: 'no_photos',
          severity: PrePublishHintSeverity.error,
          titleEn: 'Add at least 1 photo',
          titleMl: 'കുറഞ്ഞത് 1 ഫോട്ടോ ചേർക്കുക',
          bodyEn: 'Listings require a clear cover photo before publishing.',
          bodyMl: 'പ്രസിദ്ധീകരിക്കുന്നതിന് മുമ്പ് വ്യക്തമായ കവർ ഫോട്ടോ ആവശ്യമാണ്.',
        ),
      );
    } else if (draft.usableMediaCount < 3) {
      hints.add(
        const PrePublishHint(
          code: 'few_photos',
          severity: PrePublishHintSeverity.info,
          titleEn: 'Add more angles for faster replies',
          titleMl: 'വേഗത്തിലുള്ള മറുപടിക്ക് കൂടുതൽ ഫോട്ടോകൾ ചേർക്കുക',
          bodyEn: 'Listings with 3+ photos typically receive more buyer chats.',
          bodyMl: '3-ൽ കൂടുതൽ ഫോട്ടോയുള്ള പരസ്യങ്ങൾക്ക് കൂടുതൽ അന്വേഷണങ്ങൾ ലഭിക്കാറുണ്ട്.',
        ),
      );
    }

    if (draft.description.trim().length < 20) {
      hints.add(
        const PrePublishHint(
          code: 'short_description',
          severity: PrePublishHintSeverity.warning,
          titleEn: 'Expand your description',
          titleMl: 'വിവരണം അല്പം കൂടി വിശദമാക്കുക',
          bodyEn: 'Mention age, condition, and included accessories or use voice input.',
          bodyMl: 'പഴക്കം, നിലവാരം, ഉൾപ്പെടുത്തിയ സാധനങ്ങൾ എന്നിവ ശബ്ദം വഴിയോ ടൈപ്പ് ചെയ്തോ ചേർക്കുക.',
        ),
      );
    }

    if (draft.showsMissingZeroWarning) {
      hints.add(
        const PrePublishHint(
          code: 'price_missing_zero',
          severity: PrePublishHintSeverity.warning,
          titleEn: 'Price looks unusually low',
          titleMl: 'വില സാധാരണയേക്കാൾ വളരെ കുറവാണ്',
          bodyEn: 'Double-check whether a zero is missing compared to similar local listings.',
          bodyMl: 'സമീപത്തുള്ള സമാന പരസ്യങ്ങളുമായി താരതമ്യം ചെയ്ത് പൂജ്യം വിട്ടുപോയോ എന്ന് പരിശോധിക്കുക.',
        ),
      );
    } else if (!draft.isGiveaway &&
        draft.comparableMedianInr != null &&
        draft.comparableMedianInr! > 0 &&
        draft.priceInr != null &&
        draft.priceInr! > (draft.comparableMedianInr! * 1.35)) {
      hints.add(
        const PrePublishHint(
          code: 'price_above_market',
          severity: PrePublishHintSeverity.info,
          titleEn: 'Above typical local price',
          titleMl: 'സമീപത്തുള്ള ശരാശരി വിലയേക്കാൾ കൂടുതലാണ്',
          bodyEn: 'Consider competitive pricing or mark the price as negotiable.',
          bodyMl: 'വില മത്സരാധിഷ്ഠിതമാക്കുകയോ ചർച്ച ചെയ്യാവുന്നതായി അടയാളപ്പെടുത്തുകയോ ചെയ്യുക.',
        ),
      );
    }

    return List<PrePublishHint>.unmodifiable(hints);
  }
}

