import 'dart:async';
import 'dart:collection';

import 'package:dio/dio.dart';
import 'package:flutter/foundation.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:sellox/core/api/app_failure.dart';
import 'package:sellox/core/api/dio_providers.dart';
import 'package:sellox/core/api/endpoints.dart';

/// Maximum allowed raw media size per `00 §14` (`15 MiB`).
const int kMaxMediaUploadBytes = 15 * 1024 * 1024;

/// Allowed upload MIME types (`image/svg+xml` strictly rejected per `AGENTS.md §4`).
const Set<String> kAllowedMediaMimeTypes = <String>{
  'image/jpeg',
  'image/png',
  'image/webp',
  'image/heic',
  'image/heif',
};

/// Lifecycle stage for an individual photo upload in [PresignedUploadManager].
enum MediaUploadStage {
  queued,
  presigning,
  uploading,
  confirming,
  processing,
  cancelled,
  failed,
}

/// Immutable per-asset upload progress and status snapshot (`07 §5.3`).
@immutable
class MediaUploadState {
  const MediaUploadState({
    required this.localAssetId,
    required this.stage,
    this.progress = 0.0,
    this.mediaId,
    this.etag,
    this.attempt = 0,
    this.failure,
  });

  final String localAssetId;
  final MediaUploadStage stage;
  final double progress;
  final String? mediaId;
  final String? etag;
  final int attempt;
  final AppFailure? failure;

  bool get isTerminal =>
      stage == MediaUploadStage.processing ||
      stage == MediaUploadStage.cancelled ||
      stage == MediaUploadStage.failed;

  MediaUploadState copyWith({
    MediaUploadStage? stage,
    double? progress,
    String? mediaId,
    String? etag,
    int? attempt,
    AppFailure? failure,
    bool clearFailure = false,
  }) {
    return MediaUploadState(
      localAssetId: localAssetId,
      stage: stage ?? this.stage,
      progress: progress ?? this.progress,
      mediaId: mediaId ?? this.mediaId,
      etag: etag ?? this.etag,
      attempt: attempt ?? this.attempt,
      failure: clearFailure ? null : (failure ?? this.failure),
    );
  }
}

/// Input descriptor for a single presigned upload job.
@immutable
class UploadTaskRequest {
  const UploadTaskRequest({
    required this.localAssetId,
    required this.fileName,
    required this.mimeType,
    required this.bytes,
    this.purpose = 'LISTING',
    this.listingId,
    this.takenInApp = false,
    this.clientExifCapturedAt,
    this.idempotencyKey,
  });

  final String localAssetId;
  final String fileName;
  final String mimeType;
  final Uint8List bytes;
  final String purpose;

  /// Owning server listing. The API requires it when [purpose] is `LISTING`.
  final String? listingId;
  final bool takenInApp;
  final DateTime? clientExifCapturedAt;
  final String? idempotencyKey;

  int get sizeBytes => bytes.length;
}

/// Parsed response from `POST /v1/media/upload-url`.
@immutable
class PresignedUploadTarget {
  const PresignedUploadTarget({
    required this.mediaId,
    required this.uploadUrl,
    required this.requiredHeaders,
    required this.expiresAtUtc,
  });

  factory PresignedUploadTarget.fromResponse(Object? raw) {
    if (raw is! Map) {
      throw const FormatException('Invalid /v1/media/upload-url response.');
    }
    final root = Map<String, Object?>.from(raw);
    final data = root['data'] is Map
        ? Map<String, Object?>.from(root['data']! as Map)
        : root;

    final mediaId = (data['mediaId'] ?? data['id'])?.toString().trim() ?? '';
    final uploadUrl = data['uploadUrl']?.toString().trim() ?? '';
    if (mediaId.isEmpty || uploadUrl.isEmpty) {
      throw const FormatException(
        'Presigned upload response missing mediaId or uploadUrl.',
      );
    }

    final headers = <String, String>{};
    final rawHeaders = data['requiredHeaders'];
    if (rawHeaders is Map) {
      for (final entry in rawHeaders.entries) {
        final key = entry.key.toString().trim();
        final value = entry.value?.toString() ?? '';
        if (key.isNotEmpty) {
          headers[key] = value;
        }
      }
    }

    final expiresRaw = data['expiresAt']?.toString();
    final expiresAt = expiresRaw != null
        ? (DateTime.tryParse(expiresRaw)?.toUtc() ??
            DateTime.now().toUtc().add(const Duration(seconds: 300)))
        : DateTime.now().toUtc().add(const Duration(seconds: 300));

    return PresignedUploadTarget(
      mediaId: mediaId,
      uploadUrl: uploadUrl,
      requiredHeaders: Map<String, String>.unmodifiable(headers),
      expiresAtUtc: expiresAt,
    );
  }

  final String mediaId;
  final String uploadUrl;
  final Map<String, String> requiredHeaders;
  final DateTime expiresAtUtc;
}

class _QueuedUploadJob {
  _QueuedUploadJob({
    required this.request,
    required this.cancelToken,
    required this.completer,
  });

  final UploadTaskRequest request;
  final CancelToken cancelToken;
  final Completer<MediaUploadState> completer;
}

/// Concurrency-bounded direct presigned upload pipeline (`00 D-07`, `07 §5.3`).
///
/// Pipeline per asset:
/// 1. Pre-flight validates MIME (rejecting `image/svg+xml`) and `<= 15 MiB`.
/// 2. `POST /v1/media/upload-url` via `apiDio`.
/// 3. Direct `PUT` to R2/MinIO via bare `storageDio` (**zero auth headers!**).
/// 4. Retries transient `PUT` errors up to [maxTransientRetries]; refreshes the
///    presigned URL cleanly if nearing expiry (`expirySafetyMargin`).
/// 5. `POST /v1/media/:id/complete` via `apiDio`.
class PresignedUploadManager {
  PresignedUploadManager({
    required Dio apiDio,
    required Dio storageDio,
    this.maxConcurrency = 2,
    this.maxTransientRetries = 2,
    this.expirySafetyMargin = const Duration(seconds: 20),
    this.retryBaseDelay = const Duration(milliseconds: 250),
    Future<void> Function(Duration delay)? delayFn,
    DateTime Function()? clock,
  })  : assert(maxConcurrency >= 1, 'maxConcurrency must be >= 1'),
        _apiDio = apiDio,
        _storageDio = storageDio,
        _delayFn = delayFn ?? Future<void>.delayed,
        _clock = clock ?? (() => DateTime.now().toUtc());

  final Dio _apiDio;
  final Dio _storageDio;
  final int maxConcurrency;
  final int maxTransientRetries;
  final Duration expirySafetyMargin;
  final Duration retryBaseDelay;
  final Future<void> Function(Duration delay) _delayFn;
  final DateTime Function() _clock;

  final Queue<_QueuedUploadJob> _queue = Queue<_QueuedUploadJob>();
  final Map<String, MediaUploadState> _states = <String, MediaUploadState>{};
  final Map<String, CancelToken> _cancelTokens = <String, CancelToken>{};
  final StreamController<Map<String, MediaUploadState>> _stateController =
      StreamController<Map<String, MediaUploadState>>.broadcast();

  int _activeCount = 0;
  int _peakActiveCount = 0;
  bool _disposed = false;

  /// Latest immutable snapshot map keyed by `localAssetId`.
  Map<String, MediaUploadState> get currentStates =>
      Map<String, MediaUploadState>.unmodifiable(_states);

  /// Broadcast stream emitting updated snapshot maps on every transition.
  Stream<Map<String, MediaUploadState>> get states => _stateController.stream;

  /// Peak concurrent active uploads observed (useful for diagnostics/tests).
  int get peakActiveCount => _peakActiveCount;

  /// Enqueues an upload task and returns its terminal [MediaUploadState].
  Future<MediaUploadState> enqueue(UploadTaskRequest request) {
    final normalizedMime = request.mimeType.trim().toLowerCase();
    if (!kAllowedMediaMimeTypes.contains(normalizedMime) ||
        normalizedMime == 'image/svg+xml') {
      final failure = PayloadMediaFailure(
        errorCode: ApiErrorCode.unsupportedMediaType,
        message: 'Unsupported media type: ${request.mimeType}',
        statusCode: 415,
      );
      final failed = MediaUploadState(
        localAssetId: request.localAssetId,
        stage: MediaUploadStage.failed,
        failure: failure,
      );
      _updateState(failed);
      return Future<MediaUploadState>.value(failed);
    }

    if (request.sizeBytes <= 0 || request.sizeBytes > kMaxMediaUploadBytes) {
      const failure = PayloadMediaFailure(
        errorCode: ApiErrorCode.payloadTooLarge,
        message: 'Media size must be between 1 byte and 15 MB.',
        statusCode: 413,
      );
      final failed = MediaUploadState(
        localAssetId: request.localAssetId,
        stage: MediaUploadStage.failed,
        failure: failure,
      );
      _updateState(failed);
      return Future<MediaUploadState>.value(failed);
    }

    final cancelToken = CancelToken();
    final completer = Completer<MediaUploadState>();
    _cancelTokens[request.localAssetId] = cancelToken;
    _updateState(
      MediaUploadState(
        localAssetId: request.localAssetId,
        stage: MediaUploadStage.queued,
      ),
    );

    _queue.add(
      _QueuedUploadJob(
        request: request,
        cancelToken: cancelToken,
        completer: completer,
      ),
    );
    _pumpQueue();
    return completer.future;
  }

  /// Cancels an active or queued upload by [localAssetId].
  void cancel(String localAssetId) {
    final token = _cancelTokens.remove(localAssetId);
    if (token != null && !token.isCancelled) {
      token.cancel('Cancelled by user.');
    }

    final queuedItems = _queue
        .where((job) => job.request.localAssetId == localAssetId)
        .toList(growable: false);
    for (final job in queuedItems) {
      _queue.remove(job);
      final cancelledState = MediaUploadState(
        localAssetId: localAssetId,
        stage: MediaUploadStage.cancelled,
      );
      _updateState(cancelledState);
      if (!job.completer.isCompleted) {
        job.completer.complete(cancelledState);
      }
    }
  }

  void _pumpQueue() {
    while (!_disposed && _activeCount < maxConcurrency && _queue.isNotEmpty) {
      final job = _queue.removeFirst();
      if (job.cancelToken.isCancelled) {
        final cancelledState = MediaUploadState(
          localAssetId: job.request.localAssetId,
          stage: MediaUploadStage.cancelled,
        );
        _updateState(cancelledState);
        if (!job.completer.isCompleted) {
          job.completer.complete(cancelledState);
        }
        continue;
      }

      _activeCount++;
      if (_activeCount > _peakActiveCount) {
        _peakActiveCount = _activeCount;
      }
      unawaited(_runJob(job).whenComplete(() {
        _activeCount--;
        _cancelTokens.remove(job.request.localAssetId);
        _pumpQueue();
      }));
    }
  }

  Future<void> _runJob(_QueuedUploadJob job) async {
    final req = job.request;
    final id = req.localAssetId;

    try {
      // 1. Request presigned PUT URL via apiDio.
      _updateState(
        MediaUploadState(
          localAssetId: id,
          stage: MediaUploadStage.presigning,
          attempt: 1,
        ),
      );
      var target = await _requestPresignedUrl(req, job.cancelToken);

      // 2. Direct PUT to object storage via bare storageDio with transient retry.
      String? etag;
      var attempt = 0;
      while (true) {
        attempt++;
        _updateState(
          MediaUploadState(
            localAssetId: id,
            stage: MediaUploadStage.uploading,
            mediaId: target.mediaId,
            progress: 0.0,
            attempt: attempt,
          ),
        );

        try {
          etag = await _uploadToStorage(
            target: target,
            request: req,
            cancelToken: job.cancelToken,
            onProgress: (sent, total) {
              final fraction = total > 0
                  ? (sent / total).clamp(0.0, 1.0)
                  : (sent > 0 ? 0.5 : 0.0);
              _updateState(
                MediaUploadState(
                  localAssetId: id,
                  stage: MediaUploadStage.uploading,
                  mediaId: target.mediaId,
                  progress: fraction,
                  attempt: attempt,
                ),
              );
            },
          );
          break;
        } on DioException catch (err) {
          if (err.type == DioExceptionType.cancel || job.cancelToken.isCancelled) {
            rethrow;
          }
          final failure = AppFailure.fromDioException(err);
          final canRetry = failure.isRetryable && attempt <= maxTransientRetries;
          if (!canRetry) {
            rethrow;
          }
          await _delayFn(retryBaseDelay * attempt);

          // Re-presign if the 300s presigned URL is expired or nearly expired.
          final now = _clock();
          if (!now.isBefore(target.expiresAtUtc.subtract(expirySafetyMargin))) {
            _updateState(
              MediaUploadState(
                localAssetId: id,
                stage: MediaUploadStage.presigning,
                mediaId: target.mediaId,
                attempt: attempt + 1,
              ),
            );
            target = await _requestPresignedUrl(req, job.cancelToken);
          }
        }
      }

      // 3. Confirm upload completion via apiDio.
      _updateState(
        MediaUploadState(
          localAssetId: id,
          stage: MediaUploadStage.confirming,
          mediaId: target.mediaId,
          etag: etag,
          progress: 1.0,
          attempt: attempt,
        ),
      );
      await _confirmUpload(
        mediaId: target.mediaId,
        etag: etag,
        cancelToken: job.cancelToken,
      );

      final done = MediaUploadState(
        localAssetId: id,
        stage: MediaUploadStage.processing,
        mediaId: target.mediaId,
        etag: etag,
        progress: 1.0,
        attempt: attempt,
      );
      _updateState(done);
      if (!job.completer.isCompleted) {
        job.completer.complete(done);
      }
    } on DioException catch (err) {
      final isCancelled =
          err.type == DioExceptionType.cancel || job.cancelToken.isCancelled;
      AppFailure? mappedFailure;
      if (!isCancelled) {
        final rawFailure = AppFailure.fromDioException(err);
        final statusCode = err.response?.statusCode;
        if (rawFailure.message.contains('RequestOptions.validateStatus')) {
          mappedFailure = ServerFailure(
            errorCode: rawFailure.errorCode ?? ApiErrorCode.unknown,
            statusCode: statusCode,
            message: statusCode != null
                ? 'Upload failed (HTTP $statusCode). Tap retry.'
                : 'Upload failed. Tap retry.',
          );
        } else {
          mappedFailure = rawFailure;
        }
      }
      final terminal = MediaUploadState(
        localAssetId: id,
        stage: isCancelled ? MediaUploadStage.cancelled : MediaUploadStage.failed,
        failure: mappedFailure,
      );
      _updateState(terminal);
      if (!job.completer.isCompleted) {
        job.completer.complete(terminal);
      }
    } on Object catch (err) {
      final terminal = MediaUploadState(
        localAssetId: id,
        stage: MediaUploadStage.failed,
        failure: ServerFailure(
          errorCode: ApiErrorCode.unknown,
          message: err.toString(),
        ),
      );
      _updateState(terminal);
      if (!job.completer.isCompleted) {
        job.completer.complete(terminal);
      }
    }
  }

  Future<PresignedUploadTarget> _requestPresignedUrl(
    UploadTaskRequest request,
    CancelToken cancelToken,
  ) async {
    final response = await _apiDio.post<Object?>(
      Endpoints.mediaUploadUrl,
      data: <String, Object?>{
        'fileName': request.fileName,
        'mimeType': request.mimeType.trim().toLowerCase(),
        'sizeBytes': request.sizeBytes,
        'purpose': request.purpose,
        if (request.listingId != null) 'listingId': request.listingId,
        'takenInApp': request.takenInApp,
        if (request.clientExifCapturedAt != null)
          'clientExifCapturedAt':
              request.clientExifCapturedAt!.toUtc().toIso8601String(),
      },
      options: Options(
        extra: <String, Object?>{
          if (request.idempotencyKey != null)
            'idempotencyKey': request.idempotencyKey,
        },
      ),
      cancelToken: cancelToken,
    );
    return PresignedUploadTarget.fromResponse(response.data);
  }

  Future<String?> _uploadToStorage({
    required PresignedUploadTarget target,
    required UploadTaskRequest request,
    required CancelToken cancelToken,
    required ProgressCallback onProgress,
  }) async {
    // Only forward explicit server-signed headers; never attach Authorization.
    final sanitizedHeaders = <String, Object?>{};
    for (final entry in target.requiredHeaders.entries) {
      if (entry.key.toLowerCase() == 'authorization') {
        continue;
      }
      sanitizedHeaders[entry.key] = entry.value;
    }
    if (!sanitizedHeaders.keys
        .any((k) => k.toLowerCase() == 'content-type')) {
      sanitizedHeaders['Content-Type'] = request.mimeType.trim().toLowerCase();
    }

    final response = await _storageDio.put<Object?>(
      target.uploadUrl,
      data: Stream<List<int>>.value(request.bytes),
      options: Options(
        headers: sanitizedHeaders,
        contentType: request.mimeType.trim().toLowerCase(),
        responseType: ResponseType.plain,
      ),
      onSendProgress: onProgress,
      cancelToken: cancelToken,
    );

    final rawEtag = response.headers.value('etag');
    if (rawEtag == null || rawEtag.trim().isEmpty) {
      return null;
    }
    return rawEtag.trim().replaceAll('"', '');
  }

  Future<void> _confirmUpload({
    required String mediaId,
    required String? etag,
    required CancelToken cancelToken,
  }) async {
    await _apiDio.post<Object?>(
      Endpoints.mediaComplete(mediaId),
      data: <String, Object?>{
        if (etag != null && etag.isNotEmpty) 'etag': etag,
      },
      cancelToken: cancelToken,
    );
  }

  void _updateState(MediaUploadState next) {
    _states[next.localAssetId] = next;
    if (!_disposed && !_stateController.isClosed) {
      _stateController.add(Map<String, MediaUploadState>.unmodifiable(_states));
    }
  }

  void dispose() {
    if (_disposed) {
      return;
    }
    _disposed = true;
    for (final token in _cancelTokens.values) {
      if (!token.isCancelled) {
        token.cancel('PresignedUploadManager disposed.');
      }
    }
    _cancelTokens.clear();
    _queue.clear();
    unawaited(_stateController.close());
  }
}

/// Canonical Riverpod provider wiring `apiDioProvider` and bare `storageDioProvider`.
final presignedUploadManagerProvider = Provider<PresignedUploadManager>((ref) {
  final apiDio = ref.watch(apiDioProvider);
  final storageDio = ref.watch(storageDioProvider);
  final manager = PresignedUploadManager(
    apiDio: apiDio,
    storageDio: storageDio,
  );
  ref.onDispose(manager.dispose);
  return manager;
});
