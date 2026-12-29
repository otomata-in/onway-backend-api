import 'dart:async';
import 'dart:convert';

import 'package:dio/dio.dart';
import 'package:sellox/core/api/app_failure.dart';
import 'package:sellox/core/api/endpoints.dart';
import 'package:sellox/features/assistant/domain/assistant_models.dart';

/// Repository contract for the In-App AI Assistant (`POST /v1/ai/chat` SSE).
abstract interface class AssistantRepository {
  Stream<AssistantSseEvent> streamChat({
    required String message,
    String? sessionId,
    List<AssistantHistoryEntry> history = const <AssistantHistoryEntry>[],
    required String localeCode,
    required String modeKey,
    double? latitude,
    double? longitude,
    String? listingId,
  });

  Future<void> decideHitlAction({
    required String agentActionId,
    required bool approve,
    String? payloadDigest,
  });
}

/// Concrete Dio SSE implementation targeting `POST /v1/ai/chat` and HITL endpoints.
class DioAssistantRepository implements AssistantRepository {
  const DioAssistantRepository(this._dio);

  final Dio _dio;

  @override
  Stream<AssistantSseEvent> streamChat({
    required String message,
    String? sessionId,
    List<AssistantHistoryEntry> history = const <AssistantHistoryEntry>[],
    required String localeCode,
    required String modeKey,
    double? latitude,
    double? longitude,
    String? listingId,
  }) async* {
    final trimmedListingId = listingId?.trim();
    final hasListingId = trimmedListingId != null && trimmedListingId.isNotEmpty;
    final trimmedMessage = hasListingId
        ? '[Listing: $trimmedListingId] ${message.trim()}'
        : message.trim();

    final body = <String, Object?>{
      if (sessionId != null && sessionId.trim().isNotEmpty)
        'sessionId': sessionId.trim(),
      'message': trimmedMessage,
      'history': history.map((e) => e.toJson()).toList(growable: false),
      'locale': localeCode == 'ml' ? 'ml' : 'en',
      if (modeKey.trim().isNotEmpty && modeKey != 'all')
        'modeKey': modeKey.trim(),
      if (latitude != null && longitude != null)
        'point': <String, Object?>{'lat': latitude, 'lng': longitude},
      if (hasListingId) 'listingId': trimmedListingId,
    };

    try {
      final response = await _dio.post<ResponseBody>(
        Endpoints.aiChat,
        data: body,
        options: Options(
          responseType: ResponseType.stream,
          headers: const <String, String>{
            'Accept': 'text/event-stream',
          },
        ),
      );

      final responseBody = response.data;
      if (responseBody == null) {
        yield const AssistantErrorEvent(
          code: 'UPSTREAM_UNAVAILABLE',
          message: 'Empty assistant response stream.',
          retryable: true,
        );
        return;
      }

      var buffer = '';
      await for (final chunk in responseBody.stream.cast<List<int>>()) {
        buffer += utf8.decode(chunk, allowMalformed: true);
        buffer = buffer.replaceAll('\r\n', '\n');

        while (true) {
          final separatorIndex = buffer.indexOf('\n\n');
          if (separatorIndex == -1) break;
          final frame = buffer.substring(0, separatorIndex);
          buffer = buffer.substring(separatorIndex + 2);
          final parsed = AssistantSseEvent.parseFrame(frame);
          if (parsed != null) {
            yield parsed;
          }
        }
      }

      if (buffer.trim().isNotEmpty) {
        final tail = AssistantSseEvent.parseFrame(buffer);
        if (tail != null) {
          yield tail;
        }
      }
    } on DioException catch (e) {
      final failure = AppFailure.fromDioException(e);
      yield AssistantErrorEvent(
        code: failure.errorCode?.wireCode ?? 'UPSTREAM_UNAVAILABLE',
        message: failure.displayMessage,
        retryable: failure.statusCode == null || (failure.statusCode ?? 0) >= 500,
      );
    }
  }

  @override
  Future<void> decideHitlAction({
    required String agentActionId,
    required bool approve,
    String? payloadDigest,
  }) async {
    try {
      if (approve) {
        await _dio.post<Object?>(
          Endpoints.agentActionApprove(agentActionId),
          data: <String, Object?>{
            if (payloadDigest != null && payloadDigest.trim().isNotEmpty)
              'payloadDigest': payloadDigest.trim(),
          },
        );
      } else {
        await _dio.post<Object?>(
          Endpoints.agentActionReject(agentActionId),
          data: const <String, Object?>{},
        );
      }
    } on DioException catch (e) {
      throw AppFailure.fromDioException(e);
    }
  }
}
