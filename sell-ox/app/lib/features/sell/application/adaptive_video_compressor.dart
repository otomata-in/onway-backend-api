import 'dart:io';

import 'package:sellox/features/sell/domain/sell_p2_models.dart';
import 'package:video_compress/video_compress.dart';

/// Quality tiers used by [VideoCompressionPlanner] to hit the `<= 30 MB` target
/// (with `<= 50 MB` hard exception cap) while preserving crisp mobile clarity.
class VideoCompressionTier {
  const VideoCompressionTier({
    required this.label,
    required this.quality,
    required this.targetFrameRate,
  });

  final String label;
  final VideoQuality quality;
  final int targetFrameRate;
}

/// Orientation-aware output dimensions preserving portrait vs landscape aspect.
class TargetVideoDimensions {
  const TargetVideoDimensions({
    required this.width,
    required this.height,
  });

  final int width;
  final int height;
}

/// Pure, unit-testable adaptive compression planner using bitrate budget and
/// bits-per-pixel-per-frame (`bppf`) pre-flight complexity analysis.
abstract final class VideoCompressionPlanner {
  /// Skip encoding when the source file is already compact & compatible.
  static const int fastSkipMaxBytes = 15 * 1024 * 1024; // 15 MB

  /// Maximum total bitrate budget (kbps) for the `30 MB` target with 10%
  /// container overhead and `96 kbps` reserved for audio.
  static int computeTargetBitrateKbps({
    required double durationSeconds,
    int targetBytes = VideoAttachmentValidator.targetMaxBytes,
  }) {
    final safeDuration = durationSeconds <= 0 ? 1.0 : durationSeconds;
    final totalBudgetKbps = (targetBytes * 8 / 1000.0 / safeDuration) * 0.90;
    const audioReserveKbps = 96.0;
    final videoKbps = (totalBudgetKbps - audioReserveKbps).floor();
    return videoKbps.clamp(500, 3500);
  }

  /// Computes source bits-per-pixel-per-frame (`bppf`) complexity metric.
  /// Higher values indicate noisy/high-motion/4K footage that benefits from
  /// starting straight at a more aggressive resolution/FPS tier.
  static double estimateBitsPerPixelPerFrame({
    required int inputBytes,
    required double durationSeconds,
    int? width,
    int? height,
    double frameRate = 30.0,
  }) {
    final w = (width ?? 1280).clamp(160, 7680);
    final h = (height ?? 720).clamp(160, 7680);
    final safeDur = durationSeconds <= 0 ? 1.0 : durationSeconds;
    final safeFps = frameRate <= 0 ? 30.0 : frameRate;
    final bitsPerSecond = (inputBytes * 8.0) / safeDur;
    return bitsPerSecond / (w * h * safeFps);
  }

  /// Computes orientation-aware dimensions capped at [maxLongEdge] (even integers).
  static TargetVideoDimensions fitDimensions({
    required int width,
    required int height,
    int maxLongEdge = 1280,
  }) {
    if (width <= 0 || height <= 0) {
      return TargetVideoDimensions(width: maxLongEdge, height: (maxLongEdge * 9 ~/ 16) & ~1);
    }
    final longEdge = width > height ? width : height;
    if (longEdge <= maxLongEdge) {
      return TargetVideoDimensions(width: width & ~1, height: height & ~1);
    }
    final scale = maxLongEdge / longEdge;
    return TargetVideoDimensions(
      width: (width * scale).round() & ~1,
      height: (height * scale).round() & ~1,
    );
  }

  /// Returns `true` when [sizeBytes] is already small enough in MP4/H.264 to
  /// skip re-encoding for an instant upload.
  static bool shouldSkipCompression({
    required int sizeBytes,
    required double durationSeconds,
    int? width,
    int? height,
  }) {
    if (sizeBytes <= 0 || sizeBytes > fastSkipMaxBytes) {
      return false;
    }
    if (durationSeconds > VideoAttachmentValidator.maxDurationSeconds) {
      return false;
    }
    final maxDim = (width ?? 0) > (height ?? 0) ? (width ?? 0) : (height ?? 0);
    if (maxDim > 1280) {
      return false;
    }
    return true;
  }

  /// Builds the ordered adaptive compression ladder based on input size,
  /// duration, and `bppf` complexity so ultra-dense sources don't waste a pass.
  static List<VideoCompressionTier> planLadder({
    required int inputBytes,
    required double durationSeconds,
    int? width,
    int? height,
  }) {
    final mbPerSec =
        durationSeconds <= 0 ? 0.0 : (inputBytes / (1024 * 1024)) / durationSeconds;
    final bppf = estimateBitsPerPixelPerFrame(
      inputBytes: inputBytes,
      durationSeconds: durationSeconds,
      width: width,
      height: height,
    );

    // Extremely dense/noisy clips skip straight to 540p24 to avoid a doomed 720p pass.
    if (mbPerSec >= 6.0 || bppf >= 0.45) {
      return const <VideoCompressionTier>[
        VideoCompressionTier(
          label: '540p · 24 fps',
          quality: VideoQuality.Res960x540Quality,
          targetFrameRate: 24,
        ),
        VideoCompressionTier(
          label: '480p · 24 fps',
          quality: VideoQuality.Res640x480Quality,
          targetFrameRate: 24,
        ),
      ];
    }

    // High-bitrate 4K/60fps sources start at balanced 720p30 and step down cleanly.
    if (mbPerSec >= 3.0 || inputBytes > 80 * 1024 * 1024) {
      return const <VideoCompressionTier>[
        VideoCompressionTier(
          label: '720p · 30 fps',
          quality: VideoQuality.Res1280x720Quality,
          targetFrameRate: 30,
        ),
        VideoCompressionTier(
          label: '540p · 24 fps',
          quality: VideoQuality.Res960x540Quality,
          targetFrameRate: 24,
        ),
        VideoCompressionTier(
          label: '480p · 24 fps',
          quality: VideoQuality.Res640x480Quality,
          targetFrameRate: 24,
        ),
      ];
    }

    return const <VideoCompressionTier>[
      VideoCompressionTier(
        label: '720p · 30 fps',
        quality: VideoQuality.Res1280x720Quality,
        targetFrameRate: 30,
      ),
      VideoCompressionTier(
        label: '540p · 24 fps',
        quality: VideoQuality.Res960x540Quality,
        targetFrameRate: 24,
      ),
    ];
  }
}

/// Output summary produced by [AdaptiveVideoCompressor.compressAdaptive].
class AdaptiveCompressionResult {
  const AdaptiveCompressionResult({
    required this.filePath,
    required this.originalBytes,
    required this.compressedBytes,
    required this.durationSeconds,
    required this.wasSkipped,
    required this.tierLabel,
    required this.isExceptionBand,
    this.thumbnailPath,
  });

  final String filePath;
  final int originalBytes;
  final int compressedBytes;
  final double durationSeconds;
  final bool wasSkipped;
  final String tierLabel;
  final String? thumbnailPath;

  /// `true` when output fell in the `30–50 MB` allowed exception band.
  final bool isExceptionBand;

  int get savedPercent {
    if (originalBytes <= 0 || compressedBytes >= originalBytes) {
      return 0;
    }
    return (((originalBytes - compressedBytes) / originalBytes) * 100).round();
  }
}

/// Hardware-accelerated adaptive on-device video compressor using `video_compress`.
class AdaptiveVideoCompressor {
  AdaptiveVideoCompressor();

  Future<MediaInfo?> readMediaInfo(String filePath) async {
    try {
      return await VideoCompress.getMediaInfo(filePath);
    } catch (_) {
      return null;
    }
  }

  Future<void> cancel() async {
    try {
      await VideoCompress.cancelCompression();
    } catch (_) {}
  }

  Future<void> cleanupCache() async {
    try {
      await VideoCompress.deleteAllCache();
    } catch (_) {}
  }

  /// Generates a lightweight on-device poster thumbnail JPEG for listing cards.
  Future<String?> generatePosterThumbnail(String videoPath) async {
    try {
      final file = await VideoCompress.getFileThumbnail(
        videoPath,
        quality: 75,
        position: 500,
      );
      return file.existsSync() ? file.path : null;
    } catch (_) {
      return null;
    }
  }

  /// Compresses [inputPath] along the adaptive ladder until output is
  /// `<= 30 MB` (or returns the best output `<= 50 MB` as an exception).
  ///
  /// Throws a [StateError] if cancelled or if the video cannot be compressed
  /// under the `50 MB` hard cap.
  Future<AdaptiveCompressionResult> compressAdaptive({
    required String inputPath,
    required int originalBytes,
    required double durationSeconds,
    int? width,
    int? height,
    void Function(double progressPercent, String tierLabel)? onProgress,
  }) async {
    if (VideoCompressionPlanner.shouldSkipCompression(
      sizeBytes: originalBytes,
      durationSeconds: durationSeconds,
      width: width,
      height: height,
    )) {
      return AdaptiveCompressionResult(
        filePath: inputPath,
        originalBytes: originalBytes,
        compressedBytes: originalBytes,
        durationSeconds: durationSeconds,
        wasSkipped: true,
        tierLabel: 'Original',
        isExceptionBand: false,
      );
    }

    final ladder = VideoCompressionPlanner.planLadder(
      inputBytes: originalBytes,
      durationSeconds: durationSeconds,
      width: width,
      height: height,
    );

    AdaptiveCompressionResult? bestUnderHardCap;
    Subscription? sub;

    try {
      for (final tier in ladder) {
        sub?.unsubscribe();
        sub = VideoCompress.compressProgress$.subscribe((progress) {
          onProgress?.call(progress.clamp(0.0, 100.0), tier.label);
        });

        final info = await VideoCompress.compressVideo(
          inputPath,
          quality: tier.quality,
          frameRate: tier.targetFrameRate,
          deleteOrigin: false,
          includeAudio: true,
        );
        final outFile = info?.file;
        if (outFile == null || !outFile.existsSync()) {
          throw StateError('Video compression was cancelled.');
        }

        final outBytes = await File(outFile.path).length();
        final outDurationSec = ((info?.duration ?? 0) / 1000.0) > 0
            ? (info!.duration! / 1000.0)
            : durationSeconds;

        final result = AdaptiveCompressionResult(
          filePath: outFile.path,
          originalBytes: originalBytes,
          compressedBytes: outBytes,
          durationSeconds: outDurationSec,
          wasSkipped: false,
          tierLabel: tier.label,
          isExceptionBand: outBytes > VideoAttachmentValidator.targetMaxBytes &&
              outBytes <= VideoAttachmentValidator.maxBytes,
        );

        if (outBytes <= VideoAttachmentValidator.targetMaxBytes) {
          return result;
        }
        if (outBytes <= VideoAttachmentValidator.maxBytes) {
          if (bestUnderHardCap == null ||
              outBytes < bestUnderHardCap.compressedBytes) {
            bestUnderHardCap = result;
          }
        }
      }

      if (bestUnderHardCap != null) {
        return bestUnderHardCap;
      }

      throw StateError(
        'Could not compress video below 50 MB. Please trim it or paste a YouTube link.',
      );
    } finally {
      sub?.unsubscribe();
    }
  }
}

