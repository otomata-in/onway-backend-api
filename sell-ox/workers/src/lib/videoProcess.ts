import { MEDIA_LIMITS } from '@sellox/config';

/** Allowed Phase 2 video MIME types (`P2-WRK-03`). */
export const ALLOWED_VIDEO_MIME_TYPES = [
  'video/mp4',
  'video/quicktime',
  'video/webm',
] as const;

export type AllowedVideoMimeType = (typeof ALLOWED_VIDEO_MIME_TYPES)[number];

export const MAX_VIDEO_DURATION_SEC = MEDIA_LIMITS.MAX_VIDEO_DURATION_SEC; // 60s
export const MAX_VIDEO_BYTES = MEDIA_LIMITS.MAX_VIDEO_BYTES; // 100 MB

export type VideoPolicyRejectionReason =
  | 'UNSUPPORTED_VIDEO_MIME'
  | 'VIDEO_TOO_LARGE'
  | 'VIDEO_TOO_LONG'
  | 'INVALID_VIDEO_METADATA';

export interface VideoPolicyCheckInput {
  readonly mimeType: string;
  readonly sizeBytes: number;
  readonly durationSec: number;
}

export interface VideoPolicyCheckResult {
  readonly ok: boolean;
  readonly mimeType: AllowedVideoMimeType | null;
  readonly rejectionReason: VideoPolicyRejectionReason | null;
  readonly message: string | null;
}

const ALLOWED_VIDEO_MIME_SET = new Set<string>(ALLOWED_VIDEO_MIME_TYPES);

/**
 * Validates Phase 2 listing video upload policy (`<= 60s`, `<= 100 MB`, MP4/MOV/WebM).
 */
export function validateVideoUploadPolicy(
  input: VideoPolicyCheckInput,
): VideoPolicyCheckResult {
  const normalizedMime = input.mimeType.trim().toLowerCase();
  if (!ALLOWED_VIDEO_MIME_SET.has(normalizedMime)) {
    return {
      ok: false,
      mimeType: null,
      rejectionReason: 'UNSUPPORTED_VIDEO_MIME',
      message: `Unsupported video MIME type "${input.mimeType}". Allowed: ${ALLOWED_VIDEO_MIME_TYPES.join(', ')}`,
    };
  }

  if (
    !Number.isFinite(input.sizeBytes) ||
    input.sizeBytes <= 0 ||
    !Number.isFinite(input.durationSec) ||
    input.durationSec <= 0
  ) {
    return {
      ok: false,
      mimeType: normalizedMime as AllowedVideoMimeType,
      rejectionReason: 'INVALID_VIDEO_METADATA',
      message: 'Video size and duration must be positive finite numbers',
    };
  }

  if (input.sizeBytes > MAX_VIDEO_BYTES) {
    return {
      ok: false,
      mimeType: normalizedMime as AllowedVideoMimeType,
      rejectionReason: 'VIDEO_TOO_LARGE',
      message: `Video exceeds maximum allowed size of ${MAX_VIDEO_BYTES} bytes (100 MB)`,
    };
  }

  if (input.durationSec > MAX_VIDEO_DURATION_SEC) {
    return {
      ok: false,
      mimeType: normalizedMime as AllowedVideoMimeType,
      rejectionReason: 'VIDEO_TOO_LONG',
      message: `Video exceeds maximum allowed duration of ${MAX_VIDEO_DURATION_SEC} seconds`,
    };
  }

  return {
    ok: true,
    mimeType: normalizedMime as AllowedVideoMimeType,
    rejectionReason: null,
    message: null,
  };
}

export interface VideoTranscodeCommandDescriptor {
  readonly binary: 'ffmpeg';
  readonly args: readonly string[];
  readonly stripsMetadata: true;
  readonly stripsGps: true;
  readonly fastStart: true;
  readonly maxDurationSec: number;
}

/**
 * Builds a safe `ffmpeg` command descriptor that unconditionally strips all container/EXIF/GPS
 * metadata (`-map_metadata -1`), enforces `maxDurationSec` (`<= 60s`), and outputs web-optimized MP4.
 */
export function buildVideoMetadataStripCommand(params: {
  readonly inputPath: string;
  readonly outputPath: string;
  readonly maxDurationSec?: number;
}): VideoTranscodeCommandDescriptor {
  const maxDurationSec = Math.min(
    MAX_VIDEO_DURATION_SEC,
    Math.max(1, Math.floor(params.maxDurationSec ?? MAX_VIDEO_DURATION_SEC)),
  );

  return {
    binary: 'ffmpeg',
    args: [
      '-y',
      '-i',
      params.inputPath,
      '-map_metadata',
      '-1',
      '-map_chapters',
      '-1',
      '-fflags',
      '+bitexact',
      '-c:v',
      'libx264',
      '-preset',
      'veryfast',
      '-crf',
      '26',
      '-c:a',
      'aac',
      '-b:a',
      '128k',
      '-movflags',
      '+faststart',
      '-t',
      String(maxDurationSec),
      params.outputPath,
    ],
    stripsMetadata: true,
    stripsGps: true,
    fastStart: true,
    maxDurationSec,
  };
}
