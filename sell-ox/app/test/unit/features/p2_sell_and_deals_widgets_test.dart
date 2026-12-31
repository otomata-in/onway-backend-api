import 'package:flutter/material.dart';
import 'package:sellox/core/l10n/generated/app_localizations.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:sellox/core/theme/sellox_mode_theme_extension.dart';
import 'package:sellox/features/deals/deals_p2_exports.dart';
import 'package:sellox/features/sell/domain/sell_models.dart';
import 'package:sellox/features/sell/sell_p2_exports.dart';

Widget _wrapTestApp(
  Widget child, {
  Locale locale = const Locale('en'),
}) {
  return MaterialApp(
    locale: locale,
    localizationsDelegates: AppLocalizations.localizationsDelegates,
    supportedLocales: AppLocalizations.supportedLocales,
    theme: ThemeData.light().copyWith(
      extensions: <ThemeExtension<dynamic>>[
        SellOxModeThemeExtension.resolve(
          modeKey: 'motors',
          brightness: Brightness.light,
          locale: locale,
        ),
      ],
    ),
    home: Scaffold(
      body: SingleChildScrollView(
        padding: const EdgeInsets.all(16),
        child: child,
      ),
    ),
  );
}

class _FakeAiDraftDataSource implements AiDraftDataSource {
  _FakeAiDraftDataSource({
    this.pollResponses = const <AiDraftPollResult>[],
    this.throwOnCreate = false,
  });

  final String jobId = 'job-123';
  final List<AiDraftPollResult> pollResponses;
  final bool throwOnCreate;
  int _pollIndex = 0;

  @override
  Future<String> createDraftJob({
    required List<String> mediaIds,
    String? modeKey,
  }) async {
    if (throwOnCreate) {
      throw Exception('Network unavailable');
    }
    return jobId;
  }

  @override
  Future<AiDraftPollResult> pollDraftJob(String jobId) async {
    if (pollResponses.isEmpty) {
      return const AiDraftPollResult(isComplete: false);
    }
    final idx =
        _pollIndex < pollResponses.length ? _pollIndex++ : pollResponses.length - 1;
    return pollResponses[idx];
  }
}

void main() {
  group('P2-APP-04 VideoAttachmentValidator', () {
    test('accepts valid MP4/MOV/WebM within 30s and 50 MB', () {
      for (final ext in <String>['mp4', 'mov', 'webm']) {
        final result = VideoAttachmentValidator.validate(
          VideoAttachmentDescriptor(
            fileName: 'walkaround.$ext',
            sizeBytes: VideoAttachmentValidator.maxBytes,
            durationSeconds: VideoAttachmentValidator.maxDurationSeconds,
          ),
        );
        expect(result.isValid, isTrue, reason: 'expected $ext to be valid');
      }
    });

    test('rejects duration > 30s', () {
      final result = VideoAttachmentValidator.validate(
        const VideoAttachmentDescriptor(
          fileName: 'clip.mp4',
          sizeBytes: 5 * 1024 * 1024,
          durationSeconds: 30.1,
        ),
      );
      expect(result.isValid, isFalse);
      expect(result.error, VideoValidationError.tooLong);
    });

    test('rejects size > 50 MB', () {
      final result = VideoAttachmentValidator.validate(
        const VideoAttachmentDescriptor(
          fileName: 'clip.mov',
          sizeBytes: VideoAttachmentValidator.maxBytes + 1,
          durationSeconds: 30,
        ),
      );
      expect(result.isValid, isFalse);
      expect(result.error, VideoValidationError.tooLarge);
    });

    test('rejects unsupported format and second video', () {
      final badFormat = VideoAttachmentValidator.validate(
        const VideoAttachmentDescriptor(
          fileName: 'clip.avi',
          sizeBytes: 1024,
          durationSeconds: 10,
        ),
      );
      expect(badFormat.isValid, isFalse);
      expect(badFormat.error, VideoValidationError.unsupportedFormat);

      final secondVideo = VideoAttachmentValidator.validate(
        const VideoAttachmentDescriptor(
          fileName: 'clip2.webm',
          sizeBytes: 1024,
          durationSeconds: 10,
        ),
        existingVideoCount: 1,
      );
      expect(secondVideo.isValid, isFalse);
      expect(secondVideo.error, VideoValidationError.alreadyAttached);
    });
  });

  group('P2-APP-04 AiDraftController & AiDraftCard', () {
    test('polls until completed and marks accepted suggestions', () async {
      final controller = AiDraftController(
        pollInterval: Duration.zero,
        maxPolls: 3,
        dataSource: _FakeAiDraftDataSource(
          pollResponses: const <AiDraftPollResult>[
            AiDraftPollResult(isComplete: false),
            AiDraftPollResult(
              isComplete: true,
              suggestions: <String, AiDraftFieldSuggestion>{
                'title': AiDraftFieldSuggestion(
                  fieldKey: 'title',
                  value: 'Honda Activa 6G 2022',
                  confidence: 0.92,
                ),
              },
            ),
          ],
        ),
      );

      const serverMediaId = '11111111-1111-4111-8111-111111111111';
      await controller.requestAutoFill(mediaIds: const <String>[serverMediaId]);
      expect(controller.state.status, AiDraftStatus.completed);
      expect(controller.state.pollAttempts, 2);
      expect(controller.state.suggestions['title']?.accepted, isFalse);

      controller.markAccepted('title');
      expect(controller.state.suggestions['title']?.accepted, isTrue);
      controller.dispose();
    });

    test('falls back to manual on timeout and error', () async {
      const serverMediaId = '11111111-1111-4111-8111-111111111111';
      final timeoutController = AiDraftController(
        pollInterval: Duration.zero,
        maxPolls: 2,
        dataSource: _FakeAiDraftDataSource(
          pollResponses: const <AiDraftPollResult>[
            AiDraftPollResult(isComplete: false),
          ],
        ),
      );
      await timeoutController
          .requestAutoFill(mediaIds: const <String>[serverMediaId]);
      expect(timeoutController.state.status, AiDraftStatus.timeout);
      expect(timeoutController.state.isManualFallback, isTrue);
      timeoutController.continueManually();
      expect(timeoutController.state.status, AiDraftStatus.idle);
      timeoutController.dispose();

      final errorController = AiDraftController(
        pollInterval: Duration.zero,
        maxPolls: 2,
        dataSource: _FakeAiDraftDataSource(throwOnCreate: true),
      );
      await errorController
          .requestAutoFill(mediaIds: const <String>[serverMediaId]);
      expect(errorController.state.status, AiDraftStatus.error);
      expect(errorController.state.isManualFallback, isTrue);
      errorController.dispose();
    });

    testWidgets('renders idle CTA, confidence chip, and manual fallback',
        (tester) async {
      var autoFillTapped = 0;
      await tester.pumpWidget(
        _wrapTestApp(
          AiDraftCard(
            state: const AiDraftState(status: AiDraftStatus.idle),
            onAutoFill: () => autoFillTapped++,
            onApplySuggestion: (_) {},
          ),
        ),
      );
      expect(find.text('Auto-fill with AI'), findsOneWidget);
      await tester.tap(find.text('Auto-fill with AI'));
      expect(autoFillTapped, 1);

      AiDraftFieldSuggestion? applied;
      await tester.pumpWidget(
        _wrapTestApp(
          AiDraftCard(
            state: const AiDraftState(
              status: AiDraftStatus.completed,
              suggestions: <String, AiDraftFieldSuggestion>{
                'title': AiDraftFieldSuggestion(
                  fieldKey: 'title',
                  value: 'iPhone 13 128GB',
                  confidence: 0.87,
                ),
              },
            ),
            onAutoFill: () {},
            onApplySuggestion: (s) => applied = s,
          ),
        ),
      );
      expect(find.text('Title: iPhone 13 128GB (87%)'), findsOneWidget);
      await tester.tap(find.byType(ActionChip));
      expect(applied?.fieldKey, 'title');

      await tester.pumpWidget(
        _wrapTestApp(
          AiDraftCard(
            state: const AiDraftState(status: AiDraftStatus.timeout),
            onAutoFill: () {},
            onApplySuggestion: (_) {},
            onContinueManually: () {},
          ),
        ),
      );
      expect(find.text('Continue manually'), findsOneWidget);
      expect(find.text('Retry'), findsOneWidget);
    });
  });

  group('P2-APP-04 VoiceDescriptionButton & PrePublishHintsBanner', () {
    testWidgets('switches en/ml locale on voice button', (tester) async {
      String? lastLocale;
      await tester.pumpWidget(
        _wrapTestApp(
          VoiceDescriptionButton(
            isListening: false,
            isMl: true,
            onToggle: (loc) => lastLocale = loc,
          ),
        ),
      );
      await tester.tap(find.byType(OutlinedButton));
      expect(lastLocale, 'ml_IN');
    });

    testWidgets('renders quality and price hints from evaluator',
        (tester) async {
      const draft = SellDraftState(
        localDraftId: 'd1',
        title: 'Used scooter',
        description: 'Short',
        priceInr: 5000,
        comparableMedianInr: 50000,
      );
      final hints = PrePublishHintEvaluator.evaluate(draft);
      expect(hints.any((h) => h.code == 'no_photos'), isTrue);
      expect(hints.any((h) => h.code == 'price_missing_zero'), isTrue);

      await tester.pumpWidget(
        _wrapTestApp(PrePublishHintsBanner(hints: hints)),
      );
      expect(find.text('Before you publish'), findsOneWidget);
      expect(find.textContaining('Price looks unusually low'), findsOneWidget);
    });
  });

  group('P2-APP-05 SxOfferCard, MaskedCallButton & SxChatScamBanner', () {
    testWidgets('renders received offer actions, 48h countdown, and exchange note',
        (tester) async {
      final now = DateTime.utc(2026, 12, 22, 12, 0);
      final offer = DealOffer(
        id: 'off-1',
        conversationId: 'conv-1',
        senderId: 'buyer-1',
        amountInr: 45000,
        expiresAt: now.add(kOfferExpiryDuration),
        exchangeNote: 'Can exchange with iPad Air + cash',
      );

      var accepted = false;
      var countered = false;
      var declined = false;
      await tester.pumpWidget(
        _wrapTestApp(
          SxOfferCard(
            offer: offer,
            isFromMe: false,
            now: now,
            onAccept: () => accepted = true,
            onCounter: () => countered = true,
            onDecline: () => declined = true,
          ),
        ),
      );

      expect(find.text('₹45,000'), findsOneWidget);
      expect(find.text('Expires in 48h 0m'), findsOneWidget);
      expect(find.text('Can exchange with iPad Air + cash'), findsOneWidget);

      await tester.tap(find.text('Accept'));
      await tester.tap(find.text('Counter'));
      await tester.tap(find.text('Decline'));
      expect(accepted, isTrue);
      expect(countered, isTrue);
      expect(declined, isTrue);
    });

    testWidgets('renders sender Withdraw and draft Send actions', (tester) async {
      final now = DateTime.utc(2026, 12, 22, 12, 0);
      var withdrawn = false;
      var sent = false;

      await tester.pumpWidget(
        _wrapTestApp(
          Column(
            children: <Widget>[
              SxOfferCard(
                offer: DealOffer(
                  id: 'off-send',
                  conversationId: 'conv-1',
                  senderId: 'me',
                  amountInr: 20000,
                  expiresAt: now.add(const Duration(hours: 12)),
                ),
                isFromMe: true,
                now: now,
                onWithdraw: () => withdrawn = true,
              ),
              SxOfferCard(
                offer: DealOffer(
                  id: 'off-draft',
                  conversationId: 'conv-1',
                  senderId: 'me',
                  amountInr: 18000,
                  status: DealOfferStatus.draft,
                  expiresAt: now.add(kOfferExpiryDuration),
                ),
                isFromMe: true,
                now: now,
                onSend: () => sent = true,
              ),
            ],
          ),
        ),
      );

      await tester.tap(find.text('Withdraw'));
      await tester.tap(find.text('Send Offer'));
      expect(withdrawn, isTrue);
      expect(sent, isTrue);
    });

    testWidgets('MaskedCallButton emits tel: bridge URI and honors chat-only',
        (tester) async {
      Uri? dialed;
      bool? toggled;
      await tester.pumpWidget(
        _wrapTestApp(
          MaskedCallButton(
            bridgeState: const MaskedCallBridgeState(
              bridgeNumber: '+914712000100',
              chatOnly: false,
            ),
            onCallBridge: (uri) => dialed = uri,
            onToggleChatOnly: (val) => toggled = val,
          ),
        ),
      );
      expect(find.textContaining('914712000100'), findsNothing);
      await tester.tap(find.text('Masked Call'));
      expect(dialed?.scheme, 'tel');
      expect(dialed?.path, '+914712000100');

      await tester.tap(find.byType(FilterChip));
      expect(toggled, isTrue);
    });

    testWidgets('SxChatScamBanner renders high-contrast warning in en and ml',
        (tester) async {
      await tester.pumpWidget(
        _wrapTestApp(
          const SxChatScamBanner(
            warning: ChatScamWarning.advancePaymentDefault,
            locale: Locale('en'),
          ),
          locale: const Locale('en'),
        ),
      );
      expect(find.text('Stay safe — never pay in advance'), findsOneWidget);

      await tester.pumpWidget(
        _wrapTestApp(
          const SxChatScamBanner(
            warning: ChatScamWarning.advancePaymentDefault,
            locale: Locale('ml'),
          ),
          locale: const Locale('ml'),
        ),
      );
      expect(
        find.text('സുരക്ഷിതരായിരിക്കുക — മുൻകൂർ പണം നൽകരുത്'),
        findsOneWidget,
      );
    });
  });
}
