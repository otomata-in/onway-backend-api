import 'package:flutter_test/flutter_test.dart';
import 'package:sellox/features/sell/application/adaptive_video_compressor.dart';
import 'package:sellox/features/sell/domain/sell_p2_models.dart';

void main() {
  group('ExternalVideoUrlParser', () {
    test('parses YouTube, Instagram Reels, and Facebook Videos', () {
      final yt = ExternalVideoUrlParser.parse(
        'https://www.youtube.com/watch?v=dQw4w9WgXcQ',
      );
      expect(yt?.platform, ExternalVideoPlatform.youtube);
      expect(yt?.normalizedUrl, 'https://youtu.be/dQw4w9WgXcQ');
      expect(yt?.thumbnailUrl, contains('img.youtube.com/vi/dQw4w9WgXcQ'));

      final ig = ExternalVideoUrlParser.parse(
        'https://www.instagram.com/reel/CxAbCd12345/?igsh=abc',
      );
      expect(ig?.platform, ExternalVideoPlatform.instagram);
      expect(ig?.normalizedUrl, 'https://www.instagram.com/reel/CxAbCd12345/');
      expect(ig?.label, 'Instagram Reel');

      final fbReel = ExternalVideoUrlParser.parse(
        'https://www.facebook.com/reel/123456789012345',
      );
      expect(fbReel?.platform, ExternalVideoPlatform.facebook);
      expect(fbReel?.label, 'Facebook Reel');

      final fbWatch = ExternalVideoUrlParser.parse(
        'https://fb.watch/abCD1234/',
      );
      expect(fbWatch?.platform, ExternalVideoPlatform.facebook);
      expect(fbWatch?.normalizedUrl, 'https://fb.watch/abCD1234/');
    });

    test('rejects spoofed or unsupported domains', () {
      expect(ExternalVideoUrlParser.parse('https://vimeo.com/123456'), isNull);
      expect(ExternalVideoUrlParser.parse('https://evil-youtube.com/watch?v=dQw4w9WgXcQ'), isNull);
      expect(ExternalVideoUrlParser.parse('not-a-url'), isNull);
    });
  });

  group('YouTubeUrlParser', () {
    test('extracts and normalizes supported YouTube URLs', () {
      expect(
        YouTubeUrlParser.normalize('https://www.youtube.com/watch?v=dQw4w9WgXcQ'),
        'https://youtu.be/dQw4w9WgXcQ',
      );
      expect(
        YouTubeUrlParser.normalize('https://youtu.be/dQw4w9WgXcQ?t=12'),
        'https://youtu.be/dQw4w9WgXcQ',
      );
      expect(
        YouTubeUrlParser.normalize('https://youtube.com/shorts/dQw4w9WgXcQ'),
        'https://youtu.be/dQw4w9WgXcQ',
      );
    });

    test('rejects invalid or non-YouTube URLs', () {
      expect(YouTubeUrlParser.normalize('https://vimeo.com/123456'), isNull);
      expect(YouTubeUrlParser.normalize('not-a-url'), isNull);
      expect(YouTubeUrlParser.normalize('https://youtu.be/short'), isNull);
    });
  });

  group('VideoAttachmentValidator', () {
    test('enforces 30s duration cap and 30-50 MB compressed caps', () {
      const tooLong = VideoAttachmentDescriptor(
        fileName: 'walkthrough.mp4',
        durationSeconds: 31,
        sizeBytes: 12 * 1024 * 1024,
      );
      expect(VideoAttachmentValidator.validate(tooLong).isValid, isFalse);

      const okTarget = VideoAttachmentDescriptor(
        fileName: 'plot.mp4',
        durationSeconds: 28,
        sizeBytes: 28 * 1024 * 1024,
      );
      expect(VideoAttachmentValidator.validate(okTarget).isValid, isTrue);

      const okException = VideoAttachmentDescriptor(
        fileName: 'plot_hd.mp4',
        durationSeconds: 29,
        sizeBytes: 45 * 1024 * 1024,
      );
      expect(VideoAttachmentValidator.validate(okException).isValid, isTrue);

      const overHardCap = VideoAttachmentDescriptor(
        fileName: 'huge.mp4',
        durationSeconds: 29,
        sizeBytes: 55 * 1024 * 1024,
      );
      expect(VideoAttachmentValidator.validate(overHardCap).isValid, isFalse);
    });

    test('allows raw videos up to 200 MB pre-compression', () {
      const raw4k = VideoAttachmentDescriptor(
        fileName: 'raw.mp4',
        durationSeconds: 25,
        sizeBytes: 140 * 1024 * 1024,
      );
      expect(
        VideoAttachmentValidator.validate(raw4k, isRawPreCompression: true).isValid,
        isTrue,
      );
    });
  });

  group('VideoCompressionPlanner', () {
    test('skips compression for small <= 720p videos', () {
      expect(
        VideoCompressionPlanner.shouldSkipCompression(
          sizeBytes: 10 * 1024 * 1024,
          durationSeconds: 20,
          width: 1280,
          height: 720,
        ),
        isTrue,
      );
      expect(
        VideoCompressionPlanner.shouldSkipCompression(
          sizeBytes: 45 * 1024 * 1024,
          durationSeconds: 20,
          width: 1920,
          height: 1080,
        ),
        isFalse,
      );
    });

    test('uses 3-step ladder for heavy high-bitrate 4K input', () {
      final heavy = VideoCompressionPlanner.planLadder(
        inputBytes: 100 * 1024 * 1024,
        durationSeconds: 25,
        width: 3840,
        height: 2160,
      );
      expect(heavy.length, 3);
      expect(heavy.first.label, '720p · 30 fps');
      expect(heavy.last.label, '480p · 24 fps');
    });

    test('skips straight to 540p24 for ultra-dense footage', () {
      final dense = VideoCompressionPlanner.planLadder(
        inputBytes: 190 * 1024 * 1024,
        durationSeconds: 25,
        width: 1920,
        height: 1080,
      );
      expect(dense.first.label, '540p · 24 fps');
    });

    test('preserves portrait and landscape orientation in fitDimensions', () {
      final portrait = VideoCompressionPlanner.fitDimensions(
        width: 1080,
        height: 1920,
      );
      expect(portrait.height, 1280);
      expect(portrait.width, 720);

      final landscape = VideoCompressionPlanner.fitDimensions(
        width: 3840,
        height: 2160,
      );
      expect(landscape.width, 1280);
      expect(landscape.height, 720);
    });
  });
}

