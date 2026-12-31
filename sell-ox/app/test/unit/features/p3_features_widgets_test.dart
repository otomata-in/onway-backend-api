import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:sellox/core/l10n/generated/app_localizations.dart';
import 'package:sellox/core/api/generated/enums.dart'
    hide
        DealReviewTag,
        GovtIdDocumentType,
        McpClientApprovalRule,
        SafeMeetSpotType,
        SellerAnalyticsWindow;
import 'package:sellox/core/theme/sellox_mode_theme_extension.dart';
import 'package:sellox/features/ai_connect/ai_connect_p3_exports.dart';
import 'package:sellox/features/deals/deals_p3_exports.dart';
import 'package:sellox/features/explore/explore_p3_exports.dart';
import 'package:sellox/features/listing/listing_p3_exports.dart';
import 'package:sellox/features/me/me_p3_exports.dart';
import 'package:sellox/features/seller/seller_p3_exports.dart';
import 'package:sellox/features/verification/verification_p3_exports.dart';

Widget _wrapTestApp(
  Widget child, {
  Locale locale = const Locale('en'),
  Brightness brightness = Brightness.light,
  String modeKey = 'motors',
  double width = 360,
}) {
  return MaterialApp(
      localizationsDelegates: AppLocalizations.localizationsDelegates,
      supportedLocales: AppLocalizations.supportedLocales,
    locale: locale,
    theme: buildSellOxTheme(
      modeKey: modeKey,
      brightness: brightness,
      locale: locale,
    ),
    home: MediaQuery(
      data: MediaQueryData(size: Size(width, 800)),
      child: Scaffold(
        body: SizedBox(
          width: width,
          child: SingleChildScrollView(
            padding: const EdgeInsets.all(16),
            child: child,
          ),
        ),
      ),
    ),
  );
}

Future<void> _tapVisible(WidgetTester tester, Finder finder) async {
  await tester.ensureVisible(finder);
  await tester.pumpAndSettle();
  await tester.tap(finder);
  await tester.pumpAndSettle();
}

void main() {
  group('P3-APP-01: Visit exactLocationRevealed privacy guard & .ics RFC 5545',
      () {
    test(
        'strictly hides private exact address/point until CONFIRMED and revokes on reschedule/cancel',
        () {
      final scheduledAt = DateTime.utc(2026, 12, 24, 10, 30);

      // Even if a caller passes exactLocationRevealed: true on a PROPOSED state,
      // the model invariant forces exactLocationRevealed == false.
      const forgedProposed = VisitScheduleState(
        id: '11111111-1111-4111-8111-111111111111',
        conversationId: 'conv-1',
        listingTitle: 'Royal Enfield Classic 350',
        proposerId: 'buyer-1',
        counterpartyName: 'Arun K',
        scheduledAt: ConstDateTimePlaceholder.sampleUtc,
        approximateLocalityLabel: 'Kazhakkoottam, Thiruvananthapuram',
        privateExactAddress: 'Flat 12B, Asset Homes, Kazhakkoottam',
        privateExactLat: 8.5684,
        privateExactLng: 76.8731,
        status: VisitStatus.proposed,
        exactLocationRevealed: true,
      );
      expect(forgedProposed.exactLocationRevealed, isFalse);
      expect(forgedProposed.revealedExactAddress, isNull);
      expect(forgedProposed.revealedPoint, isNull);
      expect(
        forgedProposed.displayLocation(),
        'Kazhakkoottam, Thiruvananthapuram',
      );

      final proposed = VisitScheduleStateHelper.propose(
        id: '22222222-2222-4222-8222-222222222222',
        conversationId: 'conv-2',
        listingTitle: 'MacBook Air M2',
        proposerId: 'buyer-1',
        counterpartyName: 'Meera S',
        scheduledAt: scheduledAt,
        approximateLocalityLabel: 'Kakkanad, Kochi',
        privateExactAddress: 'Door 44, Infopark Road, Kakkanad',
        privateExactLat: 10.0159,
        privateExactLng: 76.3419,
      );
      expect(proposed.exactLocationRevealed, isFalse);
      expect(proposed.revealedExactAddress, isNull);

      // Proposer cannot self-confirm.
      expect(
        () => VisitScheduleStateHelper.confirm(
          proposed,
          actorUserId: 'buyer-1',
          revealExactLocation: true,
        ),
        throwsStateError,
      );

      // Counterparty confirms with revealExactLocation: true -> revealed!
      final confirmed = VisitScheduleStateHelper.confirm(
        proposed,
        actorUserId: 'seller-1',
        revealExactLocation: true,
      );
      expect(confirmed.status, VisitStatus.confirmed);
      expect(confirmed.exactLocationRevealed, isTrue);
      expect(
        confirmed.revealedExactAddress,
        'Door 44, Infopark Road, Kakkanad',
      );
      expect(confirmed.revealedPoint?.lat, 10.0159);
      expect(
        confirmed.displayLocation(),
        'Door 44, Infopark Road, Kakkanad',
      );

      // Rescheduling immediately revokes exactLocationRevealed!
      final rescheduled = VisitScheduleStateHelper.reschedule(
        confirmed,
        actorUserId: 'buyer-1',
        scheduledAt: scheduledAt.add(const Duration(hours: 3)),
      );
      expect(rescheduled.status, VisitStatus.rescheduled);
      expect(rescheduled.exactLocationRevealed, isFalse);
      expect(rescheduled.revealedExactAddress, isNull);
      expect(rescheduled.revealedPoint, isNull);
      expect(rescheduled.displayLocation(), 'Kakkanad, Kochi');

      // Cancelling a confirmed visit also revokes exactLocationRevealed!
      final cancelled = VisitScheduleStateHelper.cancel(
        confirmed,
        reason: 'Out of station',
      );
      expect(cancelled.status, VisitStatus.cancelled);
      expect(cancelled.exactLocationRevealed, isFalse);
      expect(cancelled.revealedExactAddress, isNull);
    });

    test(
        'VisitIcsExporter generates valid RFC 5545 VCALENDAR and enforces privacy guard',
        () {
      final startUtc = DateTime.utc(2026, 12, 25, 9, 0, 0);
      final proposed = VisitScheduleStateHelper.propose(
        id: '33333333-3333-4333-8333-333333333333',
        conversationId: 'conv-3',
        listingTitle: 'iPhone 15 Pro',
        proposerId: 'buyer-1',
        counterpartyName: 'Rahul Menon',
        scheduledAt: startUtc,
        approximateLocalityLabel: 'Edappally, Kochi',
        privateExactAddress: 'Secret Villa 99, Private Lane',
      );

      final proposedIcs = VisitIcsExporter.generateIcs(
        proposed,
        dtStampUtc: startUtc,
      );
      expect(proposedIcs.startsWith('BEGIN:VCALENDAR\r\n'), isTrue);
      expect(proposedIcs.trimRight().endsWith('END:VCALENDAR'), isTrue);
      expect(proposedIcs, contains('VERSION:2.0\r\n'));
      expect(proposedIcs, contains('BEGIN:VEVENT\r\n'));
      expect(proposedIcs, contains('DTSTART:20261225T090000Z\r\n'));
      expect(proposedIcs, contains('DTEND:20261225T094500Z\r\n'));
      expect(proposedIcs, contains('STATUS:TENTATIVE\r\n'));
      expect(proposedIcs, contains('LOCATION:Edappally\\, Kochi\r\n'));
      expect(proposedIcs.contains('Secret Villa 99'), isFalse);

      final proposedTrip = VisitIcsExporter.formatSafetyTripSummary(l10n: lookupAppLocalizations(const Locale('en')), proposed);
      expect(proposedTrip, contains('Edappally, Kochi'));
      expect(proposedTrip.contains('Secret Villa 99'), isFalse);

      final confirmed = VisitScheduleStateHelper.confirm(
        proposed,
        actorUserId: 'seller-1',
        revealExactLocation: true,
      );
      final confirmedIcs = VisitIcsExporter.generateIcs(confirmed);
      expect(confirmedIcs, contains('STATUS:CONFIRMED\r\n'));
      expect(
        confirmedIcs,
        contains('LOCATION:Secret Villa 99\\, Private Lane\r\n'),
      );
    });

    testWidgets(
        'SxVisitScheduleCard hides private address until CONFIRMED and exports .ics / safety summary',
        (tester) async {
      final proposed = VisitScheduleStateHelper.propose(
        id: '44444444-4444-4444-8444-444444444444',
        conversationId: 'conv-4',
        listingTitle: 'Honda City ZX',
        proposerId: 'buyer-1',
        counterpartyName: 'Nikhil P',
        scheduledAt: DateTime.utc(2026, 12, 26, 11, 0),
        approximateLocalityLabel: 'Pattom, Thiruvananthapuram',
        privateExactAddress: 'House 7, Hidden Street, Pattom',
      );

      var confirmTapped = false;
      String? exportedIcs;
      String? sharedSummary;

      await tester.pumpWidget(
        _wrapTestApp(
          SxVisitScheduleCard(
            visit: proposed,
            currentUserId: 'seller-1',
            onConfirm: () => confirmTapped = true,
            onReschedule: () {},
            onCancel: () {},
            onExportIcs: (ics) => exportedIcs = ics,
            onShareSafetySummary: (summary) => sharedSummary = summary,
          ),
        ),
      );

      expect(find.text('Pattom, Thiruvananthapuram'), findsOneWidget);
      expect(find.textContaining('Hidden Street'), findsNothing);
      expect(
        find.text('Exact address hidden until visit is CONFIRMED'),
        findsOneWidget,
      );

      await tester.tap(find.byKey(const ValueKey<String>('visit_confirm_button')));
      await tester
          .tap(find.byKey(const ValueKey<String>('visit_export_ics_button')));
      await tester
          .tap(find.byKey(const ValueKey<String>('visit_share_safety_button')));

      expect(confirmTapped, isTrue);
      expect(exportedIcs, isNotNull);
      expect(exportedIcs!, startsWith('BEGIN:VCALENDAR'));
      expect(exportedIcs!.contains('Hidden Street'), isFalse);
      expect(sharedSummary, contains('Sell-Ox Safety Trip Summary'));
      expect(sharedSummary!.contains('Hidden Street'), isFalse);
    });
  });

  group(
      'P3-APP-01: 5-stage DealStage timeline & SafeMeetSpot rendering (en/ml, light/dark, zero overflow)',
      () {
    const spots = <SafeMeetSpotDto>[
      SafeMeetSpotDto(
        id: 'spot-police',
        nameEn: 'Technopark Police Aid Post',
        nameMl: 'ടെക്നോപാർക്ക് പോലീസ് എയ്ഡ് പോസ്റ്റ്',
        spotType: SafeMeetSpotType.policeAid,
        address: 'NH 66 Bypass, Kazhakkoottam',
        lat: 8.558,
        lng: 76.881,
        distanceMeters: 450,
        hasCctv: true,
        is24Hours: true,
      ),
      SafeMeetSpotDto(
        id: 'spot-metro',
        nameEn: 'Edappally Metro Station Concourse',
        nameMl: 'ഇടപ്പള്ളി മെട്രോ സ്റ്റേഷൻ',
        spotType: SafeMeetSpotType.metro,
        address: 'Edappally Toll Junction, Kochi',
        lat: 10.026,
        lng: 76.308,
        distanceMeters: 1200,
      ),
      SafeMeetSpotDto(
        id: 'spot-mall',
        nameEn: 'Lulu Mall Main Atrium Gate',
        nameMl: 'ലുലു മാൾ മെയിൻ ഗേറ്റ്',
        spotType: SafeMeetSpotType.mall,
        address: 'Edappally, Kochi',
        lat: 10.027,
        lng: 76.308,
        distanceMeters: 1400,
      ),
      SafeMeetSpotDto(
        id: 'spot-techpark',
        nameEn: 'Infopark Phase 1 Main Gate',
        nameMl: 'ഇൻഫോപാർക്ക് ഫേസ് 1 ഗേറ്റ്',
        spotType: SafeMeetSpotType.techparkGate,
        address: 'Kakkanad, Kochi',
        lat: 10.010,
        lng: 76.362,
        distanceMeters: 2500,
      ),
    ];

    for (final locale in const <Locale>[Locale('en'), Locale('ml')]) {
      for (final brightness in const <Brightness>[
        Brightness.light,
        Brightness.dark,
      ]) {
        testWidgets(
            'renders 5-stage DealStage timeline & SafeMeetSpot picker without overflow (${locale.languageCode}, ${brightness.name})',
            (tester) async {
          SafeMeetSpotDto? picked;
          await tester.pumpWidget(
            _wrapTestApp(
              Column(
                children: <Widget>[
                  SxDealStageTimeline(
                    stage: DealStage.visitScheduled,
                    locale: locale,
                  ),
                  const SizedBox(height: 12),
                  SxSafeMeetSpotPicker(
                    spots: spots,
                    selectedSpotId: 'spot-police',
                    locale: locale,
                    onSpotSelected: (s) => picked = s,
                  ),
                ],
              ),
              locale: locale,
              brightness: brightness,
              width: 320,
            ),
          );

          // Verify zero layout overflow errors on narrow 320dp screen.
          expect(tester.takeException(), isNull);

          // All 5 stages exist in timeline order: INQUIRY -> NEGOTIATING -> VISIT_SCHEDULED -> AGREED -> COMPLETED
          for (final code in const <String>[
            'INQUIRY',
            'NEGOTIATING',
            'VISIT_SCHEDULED',
            'AGREED',
            'COMPLETED',
          ]) {
            expect(
              find.byKey(ValueKey<String>('deal_stage_step_$code')),
              findsOneWidget,
            );
          }

          // All 4 primary SafeMeetSpot chips exist: POLICE_AID, METRO, MALL, TECHPARK_GATE
          for (final code in const <String>[
            'POLICE_AID',
            'METRO',
            'MALL',
            'TECHPARK_GATE',
          ]) {
            expect(
              find.byKey(ValueKey<String>('safe_spot_chip_$code')),
              findsOneWidget,
            );
          }

          // Filter by METRO chip and select the metro pin.
          await _tapVisible(
            tester,
            find.byKey(const ValueKey<String>('safe_spot_chip_METRO')),
          );
          expect(
            find.byKey(const ValueKey<String>('safe_spot_pin_spot-metro')),
            findsOneWidget,
          );
          expect(
            find.byKey(const ValueKey<String>('safe_spot_pin_spot-police')),
            findsNothing,
          );

          await _tapVisible(
            tester,
            find.byKey(const ValueKey<String>('safe_spot_pin_spot-metro')),
          );
          expect(picked?.id, 'spot-metro');
        });
      }
    }
  });

  group(
      'P3-APP-02: GOVT_ID masked display, 1–5★ review bounds, and 7d/30d/90d funnel bars',
      () {
    test('TokenizedGovtIdPrivacyGuard rejects raw Aadhaar and PAN inputs', () {
      expect(
        () => TokenizedGovtIdSession(
          verificationId: 'v-1',
          providerRef: 'kyc_sess_9821_safe',
          maskedTarget: '4321 8765 9012',
          status: VerificationStatus.verified,
        ),
        throwsArgumentError,
      );
      expect(
        () => TokenizedGovtIdSession(
          verificationId: 'v-2',
          providerRef: 'ABCDE1234F',
          maskedTarget: 'XXXX-XXXX-9012',
          status: VerificationStatus.verified,
        ),
        throwsArgumentError,
      );

      final safe = TokenizedGovtIdSession(
        verificationId: 'v-3',
        providerRef: 'digilocker_ref_88910a',
        maskedTarget: 'XXXX-XXXX-4210',
        status: VerificationStatus.verified,
      );
      expect(safe.maskedTarget, 'XXXX-XXXX-4210');
      expect(safe.providerRef, 'digilocker_ref_88910a');
    });

    testWidgets(
        'SxGovtIdKycSessionCard renders zero raw ID text inputs and shows maskedTarget + ID Verified shield',
        (tester) async {
      GovtIdDocumentType? launchedType;

      await tester.pumpWidget(
        _wrapTestApp(
          SxGovtIdKycSessionCard(
            onLaunchTokenizedKyc: (docType) => launchedType = docType,
          ),
        ),
      );

      // Strictly zero TextField inputs for raw Aadhaar/PAN entry.
      expect(find.byType(TextField), findsNothing);
      await tester
          .tap(find.byKey(const ValueKey<String>('govt_id_doc_PASSPORT')));
      await tester.pumpAndSettle();
      await tester
          .tap(find.byKey(const ValueKey<String>('govt_id_launch_kyc_button')));
      expect(launchedType, GovtIdDocumentType.passport);

      final verifiedSession = TokenizedGovtIdSession(
        verificationId: 'v-verified',
        providerRef: 'kyc_tok_77219b',
        maskedTarget: 'XXXX-XXXX-4210',
        status: VerificationStatus.verified,
      );

      await tester.pumpWidget(
        _wrapTestApp(
          SxGovtIdKycSessionCard(
            session: verifiedSession,
            onLaunchTokenizedKyc: (_) {},
          ),
        ),
      );

      expect(find.text('ID Verified'), findsOneWidget);
      expect(find.textContaining('XXXX-XXXX-4210'), findsOneWidget);
      expect(find.textContaining('kyc_tok_77219b'), findsOneWidget);
    });

    testWidgets(
        '1–5★ review bounds validator, composer, and 14d/48h single-edit review card',
        (tester) async {
      expect(() => VerifiedDealReviewDraft(rating: 0), throwsRangeError);
      expect(() => VerifiedDealReviewDraft(rating: 6), throwsRangeError);
      expect(VerifiedDealReviewDraft(rating: 1).rating, 1);
      expect(VerifiedDealReviewDraft(rating: 5).rating, 5);

      final baseTime = DateTime.utc(2026, 12, 1, 10, 0);
      expect(
        DealReviewBoundsValidator.canSubmitWithin14d(
          dealCompletedAt: baseTime,
          now: baseTime.add(const Duration(days: 14)),
        ),
        isTrue,
      );
      expect(
        DealReviewBoundsValidator.canSubmitWithin14d(
          dealCompletedAt: baseTime,
          now: baseTime.add(const Duration(days: 15)),
        ),
        isFalse,
      );
      expect(
        DealReviewBoundsValidator.canEditSingleTimeWithin48h(
          reviewCreatedAt: baseTime,
          now: baseTime.add(const Duration(hours: 47)),
          editCount: 0,
        ),
        isTrue,
      );
      expect(
        DealReviewBoundsValidator.canEditSingleTimeWithin48h(
          reviewCreatedAt: baseTime,
          now: baseTime.add(const Duration(hours: 2)),
          editCount: 1,
        ),
        isFalse,
      );

      VerifiedDealReviewDraft? submitted;
      var editClicked = false;

      await tester.pumpWidget(
        _wrapTestApp(
          Column(
            children: <Widget>[
              SxVerifiedReviewComposer(
                counterpartyName: 'Anjali Nair',
                dealCompletedAt: baseTime,
                now: baseTime.add(const Duration(days: 2)),
                onSubmit: (draft) => submitted = draft,
              ),
              const SizedBox(height: 12),
              SxVerifiedReviewCard(
                review: VerifiedDealReviewDto(
                  id: 'rev-1',
                  conversationId: 'conv-9',
                  reviewerDisplayName: 'Vishnu R',
                  rating: 5,
                  comment: 'Smooth handover at metro station.',
                  tags: const <DealReviewTag>[
                    DealReviewTag.punctual,
                    DealReviewTag.itemAsDescribed,
                  ],
                  createdAt: baseTime,
                  editCount: 0,
                ),
                now: baseTime.add(const Duration(hours: 12)),
                onEdit: () => editClicked = true,
              ),
            ],
          ),
        ),
      );

      expect(
        find.text('14d submit window • 48h single-edit'),
        findsOneWidget,
      );
      expect(find.text('48h single-edit open'), findsOneWidget);

      // Submit button is disabled before picking 1..5 stars.
      final submitButtonBefore = tester.widget<FilledButton>(
        find.byKey(const ValueKey<String>('review_submit_button')),
      );
      expect(submitButtonBefore.onPressed, isNull);

      await tester.tap(find.byKey(const ValueKey<String>('review_star_4')));
      await tester
          .tap(find.byKey(const ValueKey<String>('review_tag_PUNCTUAL')));
      await tester.enterText(
        find.byKey(const ValueKey<String>('review_comment_field')),
        'Very polite buyer',
      );
      await tester.pumpAndSettle();

      await _tapVisible(
        tester,
        find.byKey(const ValueKey<String>('review_submit_button')),
      );
      expect(submitted?.rating, 4);
      expect(submitted?.tags, contains(DealReviewTag.punctual));
      expect(submitted?.comment, 'Very polite buyer');

      await _tapVisible(
        tester,
        find.byKey(const ValueKey<String>('review_card_edit_button')),
      );
      expect(editClicked, isTrue);
    });

    testWidgets(
        'SxSellerFunnelAnalyticsCard renders 7d/30d/90d switcher & views->saves->chats->offers->deals bars',
        (tester) async {
      SellerAnalyticsWindow activeWindow = SellerAnalyticsWindow.w30d;

      await tester.pumpWidget(
        _wrapTestApp(
          StatefulBuilder(
            builder: (context, setState) {
              return SxSellerFunnelAnalyticsCard(
                analytics: SellerFunnelAnalyticsData(
                  window: activeWindow,
                  views: 1000,
                  saves: 250,
                  chats: 80,
                  offers: 32,
                  deals: 12,
                ),
                onWindowChanged: (next) => setState(() => activeWindow = next),
              );
            },
          ),
        ),
      );

      for (final stageKey in const <String>[
        'views',
        'saves',
        'chats',
        'offers',
        'deals',
      ]) {
        expect(
          find.byKey(ValueKey<String>('funnel_bar_$stageKey')),
          findsOneWidget,
        );
      }
      expect(find.text('1000'), findsOneWidget);
      expect(find.text('25.0%'), findsOneWidget);

      await tester.tap(find.byKey(const ValueKey<String>('funnel_window_7d')));
      await tester.pumpAndSettle();
      expect(activeWindow, SellerAnalyticsWindow.w7d);

      await tester.tap(find.byKey(const ValueKey<String>('funnel_window_90d')));
      await tester.pumpAndSettle();
      expect(activeWindow, SellerAnalyticsWindow.w90d);
    });
  });

  group(
      'P3-APP-03: <= 50 batch draft cap, NEVER_ALLOW policy selector, and Inspected badge',
      () {
    testWidgets(
        'SxDealerBatchDraftQueue enforces <= 50 cap validation and bulk select/clear',
        (tester) async {
      List<BatchDraftQueueItem> buildItems(int count) =>
          List<BatchDraftQueueItem>.generate(
            count,
            (i) => BatchDraftQueueItem(
              clientRefId: 'ref-$i',
              title: 'Used Maruti Swift #$i',
              categoryKey: 'motors.cars',
              priceInr: 450000 + (i * 1000),
            ),
          );

      // 51 items -> exceeds 50 cap, shows error banner and disables submit CTA.
      await tester.pumpWidget(
        _wrapTestApp(
          SxDealerBatchDraftQueue(
            items: buildItems(51),
            onSubmitSelected: (_) {},
          ),
        ),
      );

      expect(
        find.byKey(const ValueKey<String>('batch_draft_cap_error_banner')),
        findsOneWidget,
      );
      expect(find.text('51 / 50 max'), findsOneWidget);
      final overCapButton = tester.widget<FilledButton>(
        find.byKey(const ValueKey<String>('batch_draft_submit_button')),
      );
      expect(overCapButton.onPressed, isNull);

      // 50 items -> valid within cap, supports bulk clear & bulk select all.
      List<BatchDraftQueueItem>? submittedBatch;
      await tester.pumpWidget(
        _wrapTestApp(
          SxDealerBatchDraftQueue(
            items: buildItems(50),
            onSubmitSelected: (batch) => submittedBatch = batch,
          ),
        ),
      );

      expect(
        find.byKey(const ValueKey<String>('batch_draft_cap_error_banner')),
        findsNothing,
      );
      expect(find.text('50 / 50 max'), findsOneWidget);
      expect(find.text('Create 50 drafts'), findsOneWidget);

      // Clear all via bulk toggle.
      await _tapVisible(
        tester,
        find.byKey(const ValueKey<String>('batch_draft_bulk_toggle_button')),
      );
      expect(find.text('Create 0 drafts'), findsOneWidget);

      // Select all valid again via bulk toggle and submit.
      await _tapVisible(
        tester,
        find.byKey(const ValueKey<String>('batch_draft_bulk_toggle_button')),
      );
      await _tapVisible(
        tester,
        find.byKey(const ValueKey<String>('batch_draft_submit_button')),
      );
      expect(submittedBatch?.length, 50);
    });

    testWidgets(
        'SxMcpApprovalPolicySelector switches rules and renders NEVER_ALLOW warning note',
        (tester) async {
      McpClientApprovalRule rule = McpClientApprovalRule.alwaysAsk;

      await tester.pumpWidget(
        _wrapTestApp(
          StatefulBuilder(
            builder: (context, setState) {
              return SxMcpApprovalPolicySelector(
                clientId: 'claude-desktop',
                clientName: 'Claude Desktop',
                selectedRule: rule,
                onRuleChanged: (next) => setState(() => rule = next),
              );
            },
          ),
        ),
      );

      expect(
        find.byKey(const ValueKey<String>('mcp_policy_never_allow_warning')),
        findsNothing,
      );

      await tester.tap(
        find.byKey(const ValueKey<String>('mcp_policy_rule_ALLOW_LOW_RISK')),
      );
      await tester.pumpAndSettle();
      expect(rule, McpClientApprovalRule.allowLowRisk);

      await tester.tap(
        find.byKey(const ValueKey<String>('mcp_policy_rule_NEVER_ALLOW')),
      );
      await tester.pumpAndSettle();
      expect(rule, McpClientApprovalRule.neverAllow);
      expect(
        find.byKey(const ValueKey<String>('mcp_policy_never_allow_warning')),
        findsOneWidget,
      );
      expect(find.textContaining('Warning (NEVER_ALLOW)'), findsOneWidget);
    });

    testWidgets(
        'SxPartnerInspectedBadge renders compact pill & full trust card in en/ml',
        (tester) async {
      var viewedReport = false;
      final inspection = PartnerInspectionSummary(
        partnerName: 'AutoCheck Kerala',
        inspectedAt: DateTime.utc(2026, 12, 20),
        checkpointsPassed: 138,
        totalCheckpoints: 140,
        summaryNoteEn: 'Engine, chassis, and odometer verified.',
        summaryNoteMl: 'എഞ്ചിൻ, ഷാസി, ഓഡോമീറ്റർ എന്നിവ പരിശോധിച്ചു.',
      );

      await tester.pumpWidget(
        _wrapTestApp(
          Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: <Widget>[
              SxPartnerInspectedBadge(
                inspection: inspection,
                compact: true,
              ),
              const SizedBox(height: 12),
              SxPartnerInspectedBadge(
                inspection: inspection,
                onViewReport: () => viewedReport = true,
              ),
            ],
          ),
        ),
      );

      expect(find.text('Inspected'), findsNWidgets(2));
      expect(find.text('138/140 checkpoints passed'), findsOneWidget);
      expect(find.textContaining('AutoCheck Kerala'), findsOneWidget);

      await tester.tap(
        find.byKey(const ValueKey<String>('partner_inspected_report_button')),
      );
      expect(viewedReport, isTrue);

      await tester.pumpWidget(
        _wrapTestApp(
          SxPartnerInspectedBadge(
            inspection: inspection,
            locale: const Locale('ml'),
          ),
          locale: const Locale('ml'),
          brightness: Brightness.dark,
        ),
      );
      expect(tester.takeException(), isNull);
      expect(find.text('പരിശോധിച്ചത്'), findsOneWidget);
    });
  });
}

abstract final class ConstDateTimePlaceholder {
  static const DateTime sampleUtc = ConstUtcDateTime();
}

class ConstUtcDateTime implements DateTime {
  const ConstUtcDateTime();

  DateTime get _real => DateTime.utc(2026, 12, 24, 10, 30);

  @override
  DateTime add(Duration duration) => _real.add(duration);
  @override
  int compareTo(DateTime other) => _real.compareTo(other);
  @override
  int get day => _real.day;
  @override
  Duration difference(DateTime other) => _real.difference(other);
  @override
  int get hour => _real.hour;
  @override
  bool isAfter(DateTime other) => _real.isAfter(other);
  @override
  bool isAtSameMomentAs(DateTime other) => _real.isAtSameMomentAs(other);
  @override
  bool isBefore(DateTime other) => _real.isBefore(other);
  @override
  bool get isUtc => true;
  @override
  int get microsecond => 0;
  @override
  int get microsecondsSinceEpoch => _real.microsecondsSinceEpoch;
  @override
  int get millisecond => 0;
  @override
  int get millisecondsSinceEpoch => _real.millisecondsSinceEpoch;
  @override
  int get minute => _real.minute;
  @override
  int get month => _real.month;
  @override
  int get second => 0;
  @override
  DateTime subtract(Duration duration) => _real.subtract(duration);
  @override
  String get timeZoneName => _real.timeZoneName;
  @override
  Duration get timeZoneOffset => _real.timeZoneOffset;
  @override
  String toIso8601String() => _real.toIso8601String();
  @override
  DateTime toLocal() => _real.toLocal();
  @override
  DateTime toUtc() => _real;
  @override
  int get weekday => _real.weekday;
  @override
  int get year => _real.year;
}
