import 'dart:async';

import 'package:flutter/material.dart';
import 'package:flutter/services.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';
import 'package:image_picker/image_picker.dart';
import 'package:latlong2/latlong.dart';
import 'package:sellox/core/ai/byo_ai_gate.dart';
import 'package:sellox/core/api/dio_providers.dart';
import 'package:sellox/core/api/endpoints.dart';
import 'package:sellox/core/api/generated/enums.dart' hide SafeMeetSpotType;
import 'package:sellox/core/auth/auth_state_provider.dart';
import 'package:sellox/core/location/location_service.dart';
import 'package:sellox/core/review/review_prompt_service.dart';
import 'package:sellox/core/router/route_paths.dart';
import 'package:sellox/core/theme/sellox_colors.dart';
import 'package:sellox/core/theme/sellox_mode_theme_extension.dart';
import 'package:sellox/core/theme/sellox_typography.dart';
import 'package:sellox/core/utils/inr_formatter.dart';
import 'package:sellox/core/utils/ist_date_formatter.dart';
import 'package:sellox/core/widgets/sx_loading_mark.dart';
import 'package:sellox/core/widgets/sx_offline_banner.dart';
import 'package:sellox/core/widgets/sx_safety_nudge_banner.dart';
import 'package:sellox/features/deals/application/ai_safe_meet_service.dart';
import 'package:sellox/features/deals/application/chat_thread_controller.dart';
import 'package:sellox/features/deals/deals_p2_exports.dart';
import 'package:sellox/features/deals/deals_p3_exports.dart';
import 'package:sellox/features/deals/domain/deals_models.dart';
import 'package:sellox/features/deals/presentation/deals_strings.dart';
import 'package:sellox/features/explore/explore_p3_exports.dart';

/// Realtime Chat Thread & Deal Workspace (`/deals/:conversationId`, `P1-APP-16`, `09 §3`).
class ChatThreadScreen extends ConsumerStatefulWidget {
  const ChatThreadScreen({super.key, required this.conversationId});

  final String conversationId;

  @override
  ConsumerState<ChatThreadScreen> createState() => _ChatThreadScreenState();
}

class _ChatThreadScreenState extends ConsumerState<ChatThreadScreen> {
  final TextEditingController _composerController = TextEditingController();
  final ImagePicker _picker = ImagePicker();
  bool _showDealTimeline = false;
  DealOffer? _activeOffer;
  VisitScheduleState? _activeVisit;
  MaskedCallBridgeState _callBridgeState = const MaskedCallBridgeState(
    bridgeNumber: '+918040123456',
  );

  @override
  void initState() {
    super.initState();
    WidgetsBinding.instance.addPostFrameCallback((_) {
      if (!mounted) return;
      ref
          .read(chatThreadControllerProvider(widget.conversationId).notifier)
          .loadInitial();
      unawaited(_hydrateOffersAndVisits());
    });
  }

  Future<void> _hydrateOffersAndVisits() async {
    final dio = ref.read(apiDioProvider);
    try {
      final offersResp = await dio.get<Object?>(
        Endpoints.conversationOffers(widget.conversationId),
      );
      final raw = offersResp.data;
      if (raw is Map<Object?, Object?>) {
        final data = raw['data'];
        final list = data is List<Object?>
            ? data
            : (data is Map<Object?, Object?>
                ? data['items'] ?? data['offers']
                : raw['items'] ?? raw['offers']);
        if (list is List<Object?> && list.isNotEmpty) {
          final first = list.whereType<Map<Object?, Object?>>().firstOrNull;
          if (first != null && mounted) {
            final m = Map<String, Object?>.from(first);
            setState(() {
              _activeOffer = DealOffer(
                id: (m['id'] ?? 'off_1').toString(),
                conversationId: widget.conversationId,
                senderId:
                    (m['senderId'] ?? m['proposerId'] ?? '').toString(),
                amountInr: (m['amountInr'] as num?)?.toInt() ?? 0,
                expiresAt: DateTime.tryParse(
                      (m['expiresAt'] ?? '').toString(),
                    ) ??
                    DateTime.now().toUtc().add(kOfferExpiryDuration),
                status: DealOfferStatus.fromString(m['status']),
                exchangeNote:
                    (m['exchangeText'] ?? m['note'])?.toString(),
              );
            });
          }
        }
      }
    } on Object {
      // Optional enrichment; keep thread responsive offline.
    }
  }

  @override
  void dispose() {
    _composerController.dispose();
    super.dispose();
  }

  Future<void> _sendText() async {
    final text = _composerController.text;
    if (text.trim().isEmpty) return;
    _composerController.clear();
    await ref
        .read(chatThreadControllerProvider(widget.conversationId).notifier)
        .sendTextMessage(text);
  }

  Future<void> _pickAndSendImage() async {
    final picked = await _picker.pickImage(
      source: ImageSource.gallery,
      maxWidth: 1600,
      imageQuality: 85,
    );
    if (picked == null || !mounted) return;
    final bytes = await picked.readAsBytes();
    if (!mounted) return;
    final mime = picked.name.toLowerCase().endsWith('.png')
        ? 'image/png'
        : 'image/jpeg';
    await ref
        .read(chatThreadControllerProvider(widget.conversationId).notifier)
        .sendImageMessage(
          bytes: bytes,
          fileName: picked.name,
          mimeType: mime,
        );
  }

  Future<void> _confirmBlock(DealsStrings s) async {
    final confirmed = await showDialog<bool>(
      context: context,
      builder: (ctx) => AlertDialog(
        title: Text(s.blockConfirmTitle),
        actions: <Widget>[
          TextButton(
            onPressed: () => Navigator.of(ctx).pop(false),
            child: Text(s.cancel),
          ),
          FilledButton(
            onPressed: () => Navigator.of(ctx).pop(true),
            style: FilledButton.styleFrom(
              backgroundColor: SellOxColors.dangerRed,
            ),
            child: Text(s.confirm),
          ),
        ],
      ),
    );
    if (confirmed == true && mounted) {
      await ref
          .read(chatThreadControllerProvider(widget.conversationId).notifier)
          .blockCounterparty();
    }
  }

  Future<void> _openReportSheet(DealsStrings s) async {
    ReportReason selected = ReportReason.scam;
    final detailsController = TextEditingController();
    final submitted = await showModalBottomSheet<bool>(
      context: context,
      isScrollControlled: true,
      useSafeArea: true,
      builder: (ctx) {
        return StatefulBuilder(
          builder: (ctx, setModalState) => Padding(
            padding: EdgeInsets.only(
              left: SellOxSpacing.lg,
              right: SellOxSpacing.lg,
              top: SellOxSpacing.lg,
              bottom: MediaQuery.of(ctx).viewInsets.bottom + SellOxSpacing.lg,
            ),
            child: Column(
              mainAxisSize: MainAxisSize.min,
              crossAxisAlignment: CrossAxisAlignment.stretch,
              children: <Widget>[
                Text(s.report, style: SellOxModeThemeExtension.of(ctx).typography.h2),
                const SizedBox(height: SellOxSpacing.sm),
                Wrap(
                  spacing: SellOxSpacing.xs,
                  runSpacing: SellOxSpacing.xs,
                  children: <Widget>[
                    for (final reason in const <ReportReason>[
                      ReportReason.scam,
                      ReportReason.offensive,
                      ReportReason.misleading,
                      ReportReason.other,
                    ])
                      ChoiceChip(
                        label: Text(reason.wireValue.replaceAll('_', ' ')),
                        selected: selected == reason,
                        onSelected: (_) => setModalState(() => selected = reason),
                      ),
                  ],
                ),
                const SizedBox(height: SellOxSpacing.sm),
                TextField(
                  controller: detailsController,
                  maxLines: 2,
                  decoration: const InputDecoration(border: OutlineInputBorder()),
                ),
                const SizedBox(height: SellOxSpacing.md),
                FilledButton(
                  onPressed: () => Navigator.of(ctx).pop(true),
                  style: FilledButton.styleFrom(
                    minimumSize: const Size.fromHeight(SellOxSpacing.touchMin),
                  ),
                  child: Text(s.submit),
                ),
              ],
            ),
          ),
        );
      },
    );

    if (submitted == true && mounted) {
      await ref
          .read(chatThreadControllerProvider(widget.conversationId).notifier)
          .reportCounterparty(
            reason: selected,
            details: detailsController.text,
          );
      if (mounted) {
        ScaffoldMessenger.of(context)
          ..hideCurrentSnackBar()
          ..clearSnackBars()
          ..showSnackBar(
          SnackBar(content: Text(s.reportSubmitted)),
        );
      }
    }
    detailsController.dispose();
  }

  Future<void> _initiateMaskedCall(Uri bridgeUri, Locale locale) async {
    setState(() {
      _callBridgeState = MaskedCallBridgeState(
        bridgeNumber: _callBridgeState.bridgeNumber,
        chatOnly: _callBridgeState.chatOnly,
        isConnecting: true,
      );
    });
    var relayNumber = _callBridgeState.bridgeNumber;
    try {
      final resp = await ref.read(apiDioProvider).post<Object?>(
        Endpoints.conversationCall(widget.conversationId),
        data: const <String, Object?>{},
      );
      final raw = resp.data;
      if (raw is Map<Object?, Object?>) {
        final data = raw['data'] is Map<Object?, Object?>
            ? Map<String, Object?>.from(raw['data']! as Map<Object?, Object?>)
            : Map<String, Object?>.from(raw);
        final masked = data['maskedNumber']?.toString();
        if (masked != null && masked.isNotEmpty) {
          relayNumber = masked;
        }
      }
    } on Object {
      // Use platform relay fallback number when offline.
    }
    if (!mounted) return;
    setState(() {
      _callBridgeState = MaskedCallBridgeState(
        bridgeNumber: relayNumber,
        chatOnly: _callBridgeState.chatOnly,
        isConnecting: false,
      );
    });
    final isMl = locale.languageCode == 'ml';
    ScaffoldMessenger.of(context)
          ..hideCurrentSnackBar()
          ..clearSnackBars()
          ..showSnackBar(
      SnackBar(
        content: Text(
          isMl
              ? 'സ്വകാര്യത സംരക്ഷിച്ച റിലേ കോൾ തയ്യാറായി (${bridgeUri.scheme}: relay)'
              : 'Masked relay call bridge ready (${bridgeUri.scheme}: relay)',
        ),
      ),
    );
  }

  Future<void> _openMakeOfferSheet({
    required ConversationSummary? conv,
    required String currentUserId,
    required Locale locale,
  }) async {
    final isMl = locale.languageCode == 'ml';
    final initialAmount = _activeOffer?.amountInr ??
        ((conv?.listing.priceInr ?? 0) > 0
            ? (conv!.listing.priceInr * 0.92).round()
            : 10000);
    final amountCtrl = TextEditingController(text: '$initialAmount');
    final noteCtrl = TextEditingController();

    await showModalBottomSheet<void>(
      context: context,
      isScrollControlled: true,
      useSafeArea: true,
      builder: (sheetCtx) {
        return StatefulBuilder(
          builder: (ctx, setSheetState) {
            final parsedAmount = int.tryParse(amountCtrl.text.trim()) ?? 0;
            final draftOffer = DealOffer(
              id: 'draft_offer',
              conversationId: widget.conversationId,
              senderId: currentUserId,
              amountInr: parsedAmount > 0 ? parsedAmount : initialAmount,
              expiresAt: DateTime.now().toUtc().add(kOfferExpiryDuration),
              status: DealOfferStatus.draft,
              exchangeNote: noteCtrl.text.trim().isEmpty
                  ? null
                  : noteCtrl.text.trim(),
            );
            return SingleChildScrollView(
              padding: EdgeInsets.fromLTRB(
                SellOxSpacing.lg,
                SellOxSpacing.lg,
                SellOxSpacing.lg,
                MediaQuery.viewInsetsOf(ctx).bottom + SellOxSpacing.lg,
              ),
              child: Column(
                mainAxisSize: MainAxisSize.min,
                crossAxisAlignment: CrossAxisAlignment.stretch,
                children: <Widget>[
                  TextField(
                    key: const ValueKey<String>('offer_amount_input'),
                    controller: amountCtrl,
                    keyboardType: TextInputType.number,
                    inputFormatters: <TextInputFormatter>[
                      FilteringTextInputFormatter.digitsOnly,
                    ],
                    decoration: InputDecoration(
                      prefixText: '₹ ',
                      labelText: isMl ? 'നിങ്ങളുടെ ഓഫർ വില' : 'Offer amount (INR)',
                      border: const OutlineInputBorder(),
                    ),
                    onChanged: (_) => setSheetState(() {}),
                  ),
                  const SizedBox(height: SellOxSpacing.sm),
                  TextField(
                    key: const ValueKey<String>('offer_note_input'),
                    controller: noteCtrl,
                    decoration: InputDecoration(
                      labelText: isMl
                          ? 'എക്സ്ചേഞ്ച് / കുറിപ്പ് (ഐച്ഛികം)'
                          : 'Exchange or pickup note (optional)',
                      border: const OutlineInputBorder(),
                    ),
                    onChanged: (_) => setSheetState(() {}),
                  ),
                  const SizedBox(height: SellOxSpacing.md),
                  SxOfferCard(
                    offer: draftOffer,
                    isFromMe: true,
                    locale: locale,
                    onSend: () async {
                      var offerId =
                          'off_${DateTime.now().millisecondsSinceEpoch}';
                      try {
                        final resp = await ref
                            .read(apiDioProvider)
                            .post<Object?>(
                          Endpoints.conversationOffers(widget.conversationId),
                          data: <String, Object?>{
                            'amountInr': draftOffer.amountInr,
                            'expiresInHours': 48,
                            if (draftOffer.exchangeNote != null)
                              'exchangeText': draftOffer.exchangeNote,
                          },
                        );
                        final raw = resp.data;
                        if (raw is Map<Object?, Object?>) {
                          final d = raw['data'] is Map<Object?, Object?>
                              ? raw['data']! as Map<Object?, Object?>
                              : raw;
                          offerId = (d['id'] ?? offerId).toString();
                        }
                      } on Object {
                        // Keep optimistic structured offer card in thread.
                      }
                      if (sheetCtx.mounted) {
                        Navigator.of(sheetCtx).pop();
                      }
                      if (mounted) {
                        setState(() {
                          _activeOffer = DealOffer(
                            id: offerId,
                            conversationId: widget.conversationId,
                            senderId: currentUserId,
                            amountInr: draftOffer.amountInr,
                            expiresAt: draftOffer.expiresAt,
                            status: DealOfferStatus.pending,
                            exchangeNote: draftOffer.exchangeNote,
                          );
                        });
                      }
                    },
                  ),
                ],
              ),
            );
          },
        );
      },
    );
    amountCtrl.dispose();
    noteCtrl.dispose();
  }

  Future<void> _mutateActiveOffer(
    DealOfferStatus nextStatus, {
    required Future<void> Function(String offerId) remoteCall,
  }) async {
    final current = _activeOffer;
    if (current == null) return;
    try {
      await remoteCall(current.id);
    } on Object {
      // Apply graceful local transition when offline/mocked.
    }
    if (!mounted) return;
    setState(() {
      _activeOffer = DealOffer(
        id: current.id,
        conversationId: current.conversationId,
        senderId: current.senderId,
        amountInr: current.amountInr,
        expiresAt: current.expiresAt,
        status: nextStatus,
        exchangeNote: current.exchangeNote,
      );
    });
  }

  Future<void> _openScheduleVisitSheet({
    required ConversationSummary? conv,
    required String currentUserId,
    required Locale locale,
  }) async {
    final isMl = locale.languageCode == 'ml';
    // Gate AI-powered Safe-Meet Spot suggestions behind BYO-AI / MCP connection
    final ok = await ByoAiGate.ensureConfigured(
      context,
      ref,
      featureName: 'Safe Meet Spots',
    );
    if (!ok || !mounted) return;

    // Prioritize the listing's public location (seller's posted area) so
    // Safe-Meet Spots are convenient for meeting at the item's area rather
    // than only the buyer's current GPS. Fall back to live GPS if unavailable.
    LatLng? listingCenter;
    String? listingLocalityHint = conv?.listing.locality;
    final listingId = conv?.listing.id.trim() ?? '';
    if (listingId.isNotEmpty) {
      try {
        final listingResp =
            await ref.read(apiDioProvider).get<Object?>(Endpoints.listing(listingId));
        final raw = listingResp.data;
        if (raw is Map<Object?, Object?>) {
          final data = raw['data'] is Map<Object?, Object?>
              ? raw['data']! as Map<Object?, Object?>
              : raw;
          final pt = data['publicPoint'] ?? data['publicLocation'] ?? data['location'];
          if (pt is Map<Object?, Object?>) {
            final lat = (pt['lat'] as num?)?.toDouble();
            final lng = (pt['lng'] as num?)?.toDouble();
            if (lat != null && lng != null) {
              listingCenter = LatLng(lat, lng);
            }
          }
          final locName = (data['localityName'] ?? data['locality'] ?? '').toString().trim();
          final district = (data['district'] ?? '').toString().trim();
          if (locName.isNotEmpty) {
            listingLocalityHint = district.isNotEmpty && !locName.toLowerCase().contains(district.toLowerCase())
                ? '$locName, $district'
                : locName;
          }
        }
      } on Object {
        // Fall back to conversation summary locality or live GPS below.
      }
    }

    final locService = ref.read(locationServiceProvider);
    var fix = locService.lastGpsResolution ?? locService.lastResolution;
    if (listingCenter == null && fix == null) {
      try {
        fix = await locService.acquireCurrentFix();
      } on Object {
        // Leave null if unavailable.
      }
    }
    if (!mounted) return;
    final targetCenter = listingCenter ?? fix?.position ?? kTechnoparkDefaultCenter;
    final localityHint = (listingLocalityHint != null && listingLocalityHint.trim().isNotEmpty)
        ? listingLocalityHint.trim()
        : fix?.localityLabel;
    final isUsingListingArea = listingCenter != null ||
        (listingLocalityHint != null && listingLocalityHint.trim().isNotEmpty);

    List<SafeMeetSpotDto> spots = const <SafeMeetSpotDto>[];
    SafeMeetSpotDto? selectedSpot;
    String? errorMsg;
    var loading = true;
    var fetchStarted = false;
    final notesCtrl = TextEditingController();
    final scheduledAt = DateTime.now().toUtc().add(const Duration(hours: 24));

    await showModalBottomSheet<void>(
      context: context,
      isScrollControlled: true,
      useSafeArea: true,
      builder: (sheetCtx) {
        return StatefulBuilder(
          builder: (ctx, setSheetState) {
            if (!fetchStarted && loading && errorMsg == null && spots.isEmpty) {
              fetchStarted = true;
              unawaited(
                () async {
                  try {
                    final fetched = await ref
                        .read(aiSafeMeetServiceProvider)
                        .fetchSpots(
                          center: targetCenter,
                          localityHint: localityHint,
                        );
                    if (!ctx.mounted) return;
                    setSheetState(() {
                      spots = fetched;
                      selectedSpot = fetched.firstOrNull;
                      loading = false;
                      if (fetched.isEmpty) {
                        errorMsg = isMl
                            ? 'ഈ പ്രദേശത്ത് സുരക്ഷിത മീറ്റ് സ്പോട്ടുകൾ കണ്ടെത്താനായില്ല.'
                            : 'Could not find safe meet spots for this location yet.';
                      }
                    });
                  } on Object catch (e) {
                    if (!ctx.mounted) return;
                    setSheetState(() {
                      loading = false;
                      errorMsg = e.toString();
                    });
                  }
                }(),
              );
            }

            return DraggableScrollableSheet(
              expand: false,
              initialChildSize: 0.78,
              minChildSize: 0.5,
              maxChildSize: 0.94,
              builder: (_, scrollCtrl) => SingleChildScrollView(
                controller: scrollCtrl,
                padding: EdgeInsets.fromLTRB(
                  SellOxSpacing.lg,
                  SellOxSpacing.lg,
                  SellOxSpacing.lg,
                  MediaQuery.viewInsetsOf(ctx).bottom + SellOxSpacing.lg,
                ),
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.stretch,
                  children: <Widget>[
                    if (loading)
                      Padding(
                        padding: const EdgeInsets.symmetric(vertical: 36),
                        child: Column(
                          children: <Widget>[
                            const SxLoadingMark(),
                            const SizedBox(height: SellOxSpacing.md),
                            Text(
                              isMl
                                  ? 'നിങ്ങളുടെ സ്ഥലത്തിനടുത്തുള്ള സുരക്ഷിത മീറ്റ് സ്പോട്ടുകൾ AI കണ്ടെത്തുന്നു...'
                                  : 'Finding safe meet spots near your location with AI...',
                              textAlign: TextAlign.center,
                            ),
                          ],
                        ),
                      )
                    else if (errorMsg != null)
                      Padding(
                        padding: const EdgeInsets.symmetric(vertical: 24),
                        child: Column(
                          children: <Widget>[
                            Text(errorMsg!, textAlign: TextAlign.center),
                            const SizedBox(height: SellOxSpacing.md),
                            FilledButton(
                              onPressed: () => setSheetState(() {
                                errorMsg = null;
                                loading = true;
                                fetchStarted = false;
                              }),
                              child: Text(isMl ? 'വീണ്ടും ശ്രമിക്കുക' : 'Retry'),
                            ),
                          ],
                        ),
                      )
                    else ...<Widget>[
                      if (localityHint != null && localityHint.isNotEmpty)
                        Padding(
                          padding: const EdgeInsets.only(bottom: SellOxSpacing.xs),
                          child: Text(
                            isUsingListingArea
                                ? (isMl
                                    ? 'പരസ്യ പ്രദേശത്തിനടുത്ത്: $localityHint'
                                    : 'Suggested near listing area: $localityHint')
                                : (isMl
                                    ? 'നിങ്ങളുടെ സ്ഥലത്തിനടുത്ത്: $localityHint'
                                    : 'Suggested near you: $localityHint'),
                            style: SellOxModeThemeExtension.of(ctx)
                                .typography
                                .caption
                                .copyWith(
                                  color: SellOxModeThemeExtension.of(ctx)
                                      .inkSecondary,
                                ),
                          ),
                        ),
                      SxSafeMeetSpotPicker(
                        spots: spots,
                        selectedSpotId: selectedSpot?.id,
                        locale: locale,
                        onSpotSelected: (spot) =>
                            setSheetState(() => selectedSpot = spot),
                      ),
                    ],
                    const SizedBox(height: SellOxSpacing.md),
                    TextField(
                      key: const ValueKey<String>('visit_notes_input'),
                      controller: notesCtrl,
                      decoration: InputDecoration(
                        labelText: isMl
                            ? 'സന്ദർശന കുറിപ്പ് (ഐച്ഛികം)'
                            : 'Meeting notes (optional)',
                        border: const OutlineInputBorder(),
                      ),
                    ),
                    const SizedBox(height: SellOxSpacing.md),
                    FilledButton.icon(
                      key: const ValueKey<String>('visit_propose_submit_btn'),
                      onPressed: selectedSpot == null
                          ? null
                          : () async {
                        final spot = selectedSpot!;
                        var visitId =
                            'vis_${DateTime.now().millisecondsSinceEpoch}';
                        try {
                          final isAiSpot = spot.id.startsWith('ai_spot_');
                          final resp = await ref
                              .read(apiDioProvider)
                              .post<Object?>(
                            Endpoints.conversationVisits(widget.conversationId),
                            data: <String, Object?>{
                              'scheduledAt': scheduledAt.toIso8601String(),
                              if (isAiSpot)
                                'customLocation': <String, Object?>{
                                  'label': spot.nameEn,
                                }
                              else
                                'safeMeetSpotId': spot.id,
                              if (notesCtrl.text.trim().isNotEmpty)
                                'notes': notesCtrl.text.trim(),
                            },
                          );
                          final raw = resp.data;
                          if (raw is Map<Object?, Object?>) {
                            final d = raw['data'] is Map<Object?, Object?>
                                ? raw['data']! as Map<Object?, Object?>
                                : raw;
                            visitId = (d['id'] ?? visitId).toString();
                          }
                        } on Object {
                          // Graceful offline proposal state.
                        }
                        if (sheetCtx.mounted) {
                          Navigator.of(sheetCtx).pop();
                        }
                        if (mounted) {
                          setState(() {
                            _activeVisit = VisitScheduleStateHelper.propose(
                              id: visitId,
                              conversationId: widget.conversationId,
                              listingId: conv?.listing.id,
                              listingTitle: conv?.listing.title ?? 'Listing',
                              proposerId: currentUserId.isEmpty
                                  ? 'me'
                                  : currentUserId,
                              counterpartyName:
                                  conv?.counterparty.displayName ?? 'Seller',
                              scheduledAt: scheduledAt,
                              approximateLocalityLabel: spot.address,
                              safeMeetSpot: spot,
                              notes: notesCtrl.text.trim().isEmpty
                                  ? null
                                  : notesCtrl.text.trim(),
                            );
                          });
                        }
                      },
                      style: FilledButton.styleFrom(
                        minimumSize: const Size(
                          double.infinity,
                          SellOxSpacing.touchMin,
                        ),
                      ),
                      icon: const Icon(Icons.event_available_rounded),
                      label: Text(
                        isMl ? 'സന്ദർശനം നിർദ്ദേശിക്കുക' : 'Propose SafeMeetSpot visit',
                      ),
                    ),
                  ],
                ),
              ),
            );
          },
        );
      },
    );
    notesCtrl.dispose();
  }

  @override
  Widget build(BuildContext context) {
    final locale = Localizations.localeOf(context);
    final isMl = locale.languageCode == 'ml';
    final s = DealsStrings.of(isMl);
    final ext = SellOxModeThemeExtension.of(context);
    final state = ref.watch(chatThreadControllerProvider(widget.conversationId));
    final notifier =
        ref.read(chatThreadControllerProvider(widget.conversationId).notifier);
    final currentUserId = ref.watch(authStateProvider).userOrNull?.id ?? '';
    final conv = state.conversation;
    final isSeller = conv != null && conv.sellerId == currentUserId;
    final quickReplies = s.quickReplies(isSeller: isSeller);

    return Scaffold(
      appBar: AppBar(
        title: conv == null
            ? Text(s.title)
            : InkWell(
                onTap: () => context.push(
                  RoutePaths.sellerProfile(conv.counterparty.id),
                ),
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: <Widget>[
                    Row(
                      mainAxisSize: MainAxisSize.min,
                      children: <Widget>[
                        Flexible(
                          child: Text(
                            conv.counterparty.displayName,
                            maxLines: 1,
                            overflow: TextOverflow.ellipsis,
                            style: ext.typography.title,
                          ),
                        ),
                        if (conv.counterparty.govtIdVerified ||
                            conv.counterparty.isDealerVerified ||
                            conv.counterparty.phoneVerified) ...<Widget>[
                          const SizedBox(width: 4),
                          Tooltip(
                            message: conv.counterparty.govtIdVerified
                                ? (isMl ? 'ഐഡി സ്ഥിരീകരിച്ചു' : 'ID Verified')
                                : conv.counterparty.isDealerVerified
                                    ? (isMl
                                        ? 'വേരിഫൈഡ് ഡീലർ'
                                        : 'Verified Dealer')
                                    : (isMl
                                        ? 'ഫോൺ സ്ഥിരീകരിച്ചു'
                                        : 'Phone Verified'),
                            child: Icon(
                              conv.counterparty.govtIdVerified
                                  ? Icons.verified_user_rounded
                                  : Icons.verified_rounded,
                              size: 16,
                              color:
                                  Theme.of(context).brightness == Brightness.dark
                                      ? SellOxColors.verifiedGreenTextDark
                                      : SellOxColors.verifiedGreen,
                            ),
                          ),
                        ],
                      ],
                    ),
                    if (state.isCounterpartTyping)
                      Text(
                        s.typingLabel,
                        style: ext.typography.caption.copyWith(
                          color: ext.primary,
                        ),
                      ),
                  ],
                ),
              ),
        actions: <Widget>[
          PopupMenuButton<String>(
            onSelected: (val) async {
              if (val == 'archive') {
                await notifier.archiveThread(
                  archived: conv?.status != ConversationStatus.archived,
                );
              } else if (val == 'block') {
                await _confirmBlock(s);
              } else if (val == 'report') {
                await _openReportSheet(s);
              } else if (val == 'sold') {
                final ok = await notifier.markListingSold();
                if (ok && mounted) {
                  unawaited(maybeRequestReview(ref));
                }
              }
            },
            itemBuilder: (_) => <PopupMenuEntry<String>>[
              if (isSeller && conv.listing.status != ListingStatus.sold)
                PopupMenuItem<String>(value: 'sold', child: Text(s.markSold)),
              PopupMenuItem<String>(value: 'archive', child: Text(s.archive)),
              PopupMenuItem<String>(value: 'report', child: Text(s.report)),
              PopupMenuItem<String>(
                value: 'block',
                child: Text(
                  s.blockUser,
                  style: const TextStyle(color: SellOxColors.dangerRed),
                ),
              ),
            ],
          ),
        ],
      ),
      body: Column(
        children: <Widget>[
          SxOfflineBanner(
            isOffline: state.isReconnecting,
            customMessage: s.reconnecting,
          ),
          if (conv != null)
            InkWell(
              onTap: () => context.push(RoutePaths.listingDetail(conv.listing.id)),
              child: Container(
                padding: const EdgeInsets.symmetric(
                  horizontal: SellOxSpacing.md,
                  vertical: SellOxSpacing.sm,
                ),
                decoration: BoxDecoration(
                  color: ext.surface,
                  border: Border(bottom: BorderSide(color: ext.borderSubtle)),
                ),
                child: Row(
                  children: <Widget>[
                    ClipRRect(
                      borderRadius: BorderRadius.circular(8),
                      child: SizedBox(
                        width: 44,
                        height: 44,
                        child: conv.listing.thumbUrl != null
                            ? Image.network(conv.listing.thumbUrl!, fit: BoxFit.cover)
                            : ColoredBox(
                                color: ext.primarySoft,
                                child: Icon(Icons.image_outlined, color: ext.badgeText),
                              ),
                      ),
                    ),
                    const SizedBox(width: SellOxSpacing.sm),
                    Expanded(
                      child: Column(
                        crossAxisAlignment: CrossAxisAlignment.start,
                        children: <Widget>[
                          Text(
                            conv.listing.title,
                            maxLines: 1,
                            overflow: TextOverflow.ellipsis,
                            style: ext.typography.bodySm.copyWith(
                              fontWeight: FontWeight.w600,
                            ),
                          ),
                          Text(
                            InrFormatter.formatCompact(
                              conv.listing.priceInr,
                              locale: locale,
                              isGiveaway:
                                  conv.listing.listingType == ListingType.giveaway,
                              isRent:
                                  conv.listing.listingType == ListingType.rent,
                            ),
                            style: ext.typography.bodySm.copyWith(
                              color: ext.primary,
                              fontWeight: FontWeight.w700,
                              fontFeatures: const <FontFeature>[
                                FontFeature.tabularFigures(),
                              ],
                            ),
                          ),
                        ],
                      ),
                    ),
                    Chip(
                      label: Text(conv.dealStage.wireValue.replaceAll('_', ' ')),
                      visualDensity: VisualDensity.compact,
                    ),
                  ],
                ),
              ),
            ),
          // Deal Workspace toolbar: Make Offer | Schedule Visit | Timeline | Masked Call
          Container(
            width: double.infinity,
            padding: const EdgeInsets.symmetric(
              horizontal: SellOxSpacing.md,
              vertical: SellOxSpacing.xs,
            ),
            decoration: BoxDecoration(
              color: ext.surface,
              border: Border(bottom: BorderSide(color: ext.borderSubtle)),
            ),
            child: Wrap(
              spacing: SellOxSpacing.xs,
              runSpacing: SellOxSpacing.xs,
              crossAxisAlignment: WrapCrossAlignment.center,
              children: <Widget>[
                ActionChip(
                  key: const ValueKey<String>('chat_make_offer_button'),
                  avatar: Icon(
                    Icons.local_offer_outlined,
                    size: 16,
                    color: ext.primary,
                  ),
                  label: Text(isMl ? 'ഓഫർ നൽകുക' : 'Make Offer'),
                  onPressed: () => _openMakeOfferSheet(
                    conv: conv,
                    currentUserId:
                        currentUserId.isEmpty ? 'me' : currentUserId,
                    locale: locale,
                  ),
                ),
                ActionChip(
                  key: const ValueKey<String>('chat_schedule_visit_button'),
                  avatar: Icon(
                    Icons.event_note_rounded,
                    size: 16,
                    color: ext.primary,
                  ),
                  label: Text(isMl ? 'സന്ദർശനം' : 'Schedule Visit'),
                  onPressed: () => _openScheduleVisitSheet(
                    conv: conv,
                    currentUserId:
                        currentUserId.isEmpty ? 'me' : currentUserId,
                    locale: locale,
                  ),
                ),
                FilterChip(
                  key: const ValueKey<String>('chat_deal_timeline_toggle'),
                  avatar: Icon(
                    Icons.timeline_rounded,
                    size: 16,
                    color: ext.primary,
                  ),
                  label: Text(isMl ? 'ഡീൽ ഘട്ടം' : 'Deal stage'),
                  selected: _showDealTimeline,
                  onSelected: (val) =>
                      setState(() => _showDealTimeline = val),
                ),
                MaskedCallButton(
                  bridgeState: _callBridgeState,
                  locale: locale,
                  onCallBridge: (uri) =>
                      unawaited(_initiateMaskedCall(uri, locale)),
                  onToggleChatOnly: (chatOnly) => setState(() {
                    _callBridgeState = MaskedCallBridgeState(
                      bridgeNumber: _callBridgeState.bridgeNumber,
                      chatOnly: chatOnly,
                    );
                  }),
                ),
              ],
            ),
          ),
          if (_showDealTimeline || _activeOffer != null || _activeVisit != null)
            ConstrainedBox(
              constraints: BoxConstraints(
                maxHeight: (MediaQuery.sizeOf(context).height * 0.38)
                    .clamp(140.0, 340.0),
              ),
              child: SingleChildScrollView(
                padding: const EdgeInsets.only(bottom: SellOxSpacing.xs),
                child: Column(
                  mainAxisSize: MainAxisSize.min,
                  children: <Widget>[
                    if (_showDealTimeline)
                      Padding(
                        padding: const EdgeInsets.fromLTRB(
                          SellOxSpacing.md,
                          SellOxSpacing.xs,
                          SellOxSpacing.md,
                          0,
                        ),
                        child: SxDealStageTimeline(
                          stage: conv?.dealStage ?? DealStage.enquiry,
                          locale: locale,
                        ),
                      ),
                    if (_activeOffer != null)
                      Padding(
                        padding: const EdgeInsets.fromLTRB(
                          SellOxSpacing.md,
                          SellOxSpacing.xs,
                          SellOxSpacing.md,
                          0,
                        ),
                        child: SxOfferCard(
                          offer: _activeOffer!,
                          isFromMe: _activeOffer!.isFromUser(
                            currentUserId.isEmpty ? 'me' : currentUserId,
                          ),
                          locale: locale,
                          onAccept: () => _mutateActiveOffer(
                            DealOfferStatus.accepted,
                            remoteCall: (id) =>
                                ref.read(apiDioProvider).post<Object?>(
                                      Endpoints.offerAccept(id),
                                      data: const <String, Object?>{},
                                    ),
                          ),
                          onDecline: () => _mutateActiveOffer(
                            DealOfferStatus.declined,
                            remoteCall: (id) =>
                                ref.read(apiDioProvider).post<Object?>(
                                      Endpoints.offerDecline(id),
                                      data: const <String, Object?>{},
                                    ),
                          ),
                          onWithdraw: () => _mutateActiveOffer(
                            DealOfferStatus.withdrawn,
                            remoteCall: (id) =>
                                ref.read(apiDioProvider).post<Object?>(
                                      Endpoints.offerWithdraw(id),
                                      data: const <String, Object?>{},
                                    ),
                          ),
                          onCounter: () => _openMakeOfferSheet(
                            conv: conv,
                            currentUserId:
                                currentUserId.isEmpty ? 'me' : currentUserId,
                            locale: locale,
                          ),
                        ),
                      ),
                    if (_activeVisit != null)
                      Padding(
                        padding: const EdgeInsets.fromLTRB(
                          SellOxSpacing.md,
                          SellOxSpacing.xs,
                          SellOxSpacing.md,
                          0,
                        ),
                        child: SxVisitScheduleCard(
                          visit: _activeVisit!,
                          currentUserId:
                              currentUserId.isEmpty ? 'me' : currentUserId,
                          locale: locale,
                          onConfirm: () async {
                            final cur = _activeVisit!;
                            try {
                              await ref.read(apiDioProvider).post<Object?>(
                                Endpoints.visitConfirm(cur.id),
                                data: const <String, Object?>{},
                              );
                            } on Object {
                              // Graceful local confirm.
                            }
                            if (!mounted) return;
                            setState(() {
                              _activeVisit = VisitScheduleStateHelper.confirm(
                                cur,
                                actorUserId: currentUserId.isEmpty
                                    ? 'counterparty'
                                    : currentUserId,
                              );
                            });
                          },
                          onReschedule: () => _openScheduleVisitSheet(
                            conv: conv,
                            currentUserId:
                                currentUserId.isEmpty ? 'me' : currentUserId,
                            locale: locale,
                          ),
                          onCancel: () async {
                            final cur = _activeVisit!;
                            try {
                              await ref.read(apiDioProvider).post<Object?>(
                                Endpoints.visitCancel(cur.id),
                                data: const <String, Object?>{},
                              );
                            } on Object {
                              // Graceful local cancel.
                            }
                            if (!mounted) return;
                            setState(() {
                              _activeVisit =
                                  VisitScheduleStateHelper.cancel(cur);
                            });
                          },
                          onExportIcs: (ics) async {
                            await Clipboard.setData(ClipboardData(text: ics));
                            if (!context.mounted) return;
                            ScaffoldMessenger.of(context)
          ..hideCurrentSnackBar()
          ..clearSnackBars()
          ..showSnackBar(
                              SnackBar(
                                content: Text(
                                  isMl
                                      ? 'കലണ്ടർ (.ics) ക്ലിപ്പ്ബോർഡിലേക്ക് പകർത്തി'
                                      : 'Calendar invite (.ics) copied to clipboard',
                                ),
                              ),
                            );
                          },
                          onShareSafetySummary: (summary) async {
                            await Clipboard.setData(
                              ClipboardData(text: summary),
                            );
                            if (!context.mounted) return;
                            ScaffoldMessenger.of(context)
          ..hideCurrentSnackBar()
          ..clearSnackBars()
          ..showSnackBar(
                              SnackBar(
                                content: Text(
                                  isMl
                                      ? 'സുരക്ഷാ യാത്രാ വിവരങ്ങൾ പകർത്തി'
                                      : 'Safety trip summary copied to share',
                                ),
                              ),
                            );
                          },
                        ),
                      ),
                  ],
                ),
              ),
            ),
          Expanded(
            child: state.isLoading && state.messages.isEmpty
                ? const Center(child: SxLoadingMark())
                : state.messages.isEmpty
                    ? Center(
                        child: Padding(
                          padding: const EdgeInsets.all(SellOxSpacing.lg),
                          child: Text(
                            s.startSafelyPrompt,
                            textAlign: TextAlign.center,
                            style: ext.typography.body.copyWith(color: ext.inkMuted),
                          ),
                        ),
                      )
                    : ListView.builder(
                        reverse: true,
                        padding: const EdgeInsets.all(SellOxSpacing.md),
                        itemCount: state.messages.length,
                        itemBuilder: (_, index) {
                          final msg =
                              state.messages[state.messages.length - 1 - index];
                          final isOwn = msg.senderId == currentUserId;
                          return _ChatBubbleRow(
                            message: msg,
                            isOwn: isOwn,
                            locale: locale,
                            strings: s,
                            onRetry: msg.clientTempId != null
                                ? () =>
                                    notifier.retryFailedMessage(msg.clientTempId!)
                                : null,
                            onReportMessage: () => _openReportSheet(s),
                          );
                        },
                      ),
          ),
          if (state.isBlocked)
            Container(
              width: double.infinity,
              padding: const EdgeInsets.all(SellOxSpacing.md),
              color: ext.surface,
              child: Text(
                s.blockedBanner,
                textAlign: TextAlign.center,
                style: ext.typography.bodySm.copyWith(color: ext.inkMuted),
              ),
            )
          else
            SafeArea(
              top: false,
              child: DecoratedBox(
                decoration: BoxDecoration(
                  color: ext.surface,
                  border: Border(top: BorderSide(color: ext.borderSubtle)),
                ),
                child: Column(
                  mainAxisSize: MainAxisSize.min,
                  children: <Widget>[
                    SizedBox(
                      height: 44,
                      child: ListView.separated(
                        scrollDirection: Axis.horizontal,
                        padding: const EdgeInsets.symmetric(
                          horizontal: SellOxSpacing.md,
                          vertical: 4,
                        ),
                        itemCount: quickReplies.length,
                        separatorBuilder: (_, __) =>
                            const SizedBox(width: SellOxSpacing.xs),
                        itemBuilder: (_, i) => ActionChip(
                          label: Text(quickReplies[i]),
                          onPressed: () =>
                              notifier.sendTextMessage(quickReplies[i]),
                        ),
                      ),
                    ),
                    Padding(
                      padding: const EdgeInsets.fromLTRB(
                        SellOxSpacing.xs,
                        SellOxSpacing.xs,
                        SellOxSpacing.sm,
                        SellOxSpacing.sm,
                      ),
                      child: Row(
                        children: <Widget>[
                          IconButton(
                            onPressed: state.isUploadingImage
                                ? null
                                : _pickAndSendImage,
                            icon: state.isUploadingImage
                                ? const SizedBox(
                                    width: 18,
                                    height: 18,
                                    child: CircularProgressIndicator(strokeWidth: 2),
                                  )
                                : const Icon(Icons.photo_camera_outlined),
                          ),
                          Expanded(
                            child: TextField(
                              controller: _composerController,
                              maxLength: 2000,
                              decoration: InputDecoration(
                                hintText: s.typeMessageHint,
                                counterText: '',
                                border: OutlineInputBorder(
                                  borderRadius: BorderRadius.circular(24),
                                ),
                                contentPadding: const EdgeInsets.symmetric(
                                  horizontal: SellOxSpacing.md,
                                  vertical: SellOxSpacing.sm,
                                ),
                              ),
                              onChanged: notifier.onComposerChanged,
                              onSubmitted: (_) => _sendText(),
                            ),
                          ),
                          const SizedBox(width: SellOxSpacing.xs),
                          IconButton.filled(
                            onPressed: _sendText,
                            style: IconButton.styleFrom(
                              minimumSize: const Size(
                                SellOxSpacing.touchMin,
                                SellOxSpacing.touchMin,
                              ),
                              backgroundColor: ext.ctaBg,
                              foregroundColor: ext.onPrimary,
                            ),
                            icon: const Icon(Icons.send_rounded),
                          ),
                        ],
                      ),
                    ),
                  ],
                ),
              ),
            ),
        ],
      ),
    );
  }
}

class _ChatBubbleRow extends StatelessWidget {
  const _ChatBubbleRow({
    required this.message,
    required this.isOwn,
    required this.locale,
    required this.strings,
    this.onRetry,
    this.onReportMessage,
  });

  final ChatMessage message;
  final bool isOwn;
  final Locale locale;
  final DealsStrings strings;
  final VoidCallback? onRetry;
  final VoidCallback? onReportMessage;

  static bool _isSystemScamWarning(ChatMessage msg) {
    if (msg.riskWarnings.isNotEmpty) return true;
    final lower = (msg.body ?? '').toLowerCase();
    return lower.contains('scam') ||
        lower.contains('advance') ||
        lower.contains('upi') ||
        lower.contains('qr') ||
        lower.contains('otp') ||
        lower.contains('warning') ||
        lower.contains('മുൻകൂർ');
  }

  @override
  Widget build(BuildContext context) {
    final ext = SellOxModeThemeExtension.of(context);
    if (message.type == MessageType.system) {
      if (_isSystemScamWarning(message)) {
        final customBody = (message.body ?? '').trim();
        final warning = customBody.isNotEmpty
            ? ChatScamWarning(
                id: message.id,
                level: ChatScamRiskLevel.high,
                titleEn: ChatScamWarning.advancePaymentDefault.titleEn,
                titleMl: ChatScamWarning.advancePaymentDefault.titleMl,
                bodyEn: customBody,
                bodyMl: customBody,
                reasonCode: message.riskWarnings.firstOrNull,
              )
            : ChatScamWarning.advancePaymentDefault;
        return Padding(
          padding: const EdgeInsets.symmetric(vertical: SellOxSpacing.xs),
          child: SxChatScamBanner(
            warning: warning,
            onReportTap: onReportMessage,
            locale: locale,
          ),
        );
      }
      return Center(
        child: Container(
          margin: const EdgeInsets.symmetric(vertical: SellOxSpacing.xs),
          padding: const EdgeInsets.symmetric(
            horizontal: SellOxSpacing.md,
            vertical: SellOxSpacing.xs,
          ),
          decoration: BoxDecoration(
            color: ext.surface,
            borderRadius: BorderRadius.circular(16),
          ),
          child: Text(
            message.body ?? '',
            style: ext.typography.caption.copyWith(color: ext.inkSecondary),
          ),
        ),
      );
    }

    final bubbleColor = isOwn ? ext.primarySoft : ext.surface;
    final textColor = isOwn ? ext.badgeText : ext.inkPrimary;
    final timeLabel = IstDateFormatter.formatTime(message.createdAt);

    return Column(
      crossAxisAlignment:
          isOwn ? CrossAxisAlignment.end : CrossAxisAlignment.start,
      children: <Widget>[
        GestureDetector(
          onTap: message.isFailed ? onRetry : null,
          child: Container(
            constraints: const BoxConstraints(maxWidth: 280),
            margin: const EdgeInsets.symmetric(vertical: 4),
            padding: const EdgeInsets.symmetric(
              horizontal: SellOxSpacing.md,
              vertical: SellOxSpacing.sm,
            ),
            decoration: BoxDecoration(
              color: bubbleColor,
              borderRadius: BorderRadius.circular(SellOxRadius.md),
              border: Border.all(
                color: message.isFailed
                    ? SellOxColors.dangerRed
                    : ext.borderSubtle,
              ),
            ),
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.end,
              children: <Widget>[
                if (message.type == MessageType.image &&
                    message.mediaUrl != null)
                  ClipRRect(
                    borderRadius: BorderRadius.circular(8),
                    child: Image.network(
                      message.mediaUrl!,
                      width: 220,
                      fit: BoxFit.cover,
                    ),
                  )
                else
                  Align(
                    alignment: Alignment.centerLeft,
                    child: Text(
                      message.body ?? strings.photoLabel,
                      textHeightBehavior: SellOxTypography.safeTextHeightBehavior,
                      style: ext.typography.body.copyWith(color: textColor),
                    ),
                  ),
                const SizedBox(height: 4),
                Row(
                  mainAxisSize: MainAxisSize.min,
                  children: <Widget>[
                    Text(
                      message.isFailed ? strings.tapToRetry : timeLabel,
                      style: ext.typography.caption.copyWith(
                        color: message.isFailed
                            ? SellOxColors.dangerRed
                            : ext.inkMuted,
                      ),
                    ),
                    if (isOwn) ...<Widget>[
                      const SizedBox(width: 4),
                      Icon(
                        switch (message.deliveryStatus) {
                          MessageDeliveryStatus.sending => Icons.schedule_rounded,
                          MessageDeliveryStatus.sent => Icons.done_rounded,
                          MessageDeliveryStatus.read => Icons.done_all_rounded,
                          MessageDeliveryStatus.failed => Icons.error_outline_rounded,
                        },
                        size: 14,
                        color: switch (message.deliveryStatus) {
                          MessageDeliveryStatus.read => ext.primary,
                          MessageDeliveryStatus.failed => SellOxColors.dangerRed,
                          _ => ext.inkMuted,
                        },
                      ),
                    ],
                  ],
                ),
              ],
            ),
          ),
        ),
        if (message.riskWarnings.isNotEmpty)
          Padding(
            padding: const EdgeInsets.only(bottom: SellOxSpacing.xs),
            child: SxSafetyNudgeBanner(
              tone: SxSafetyBannerTone.danger,
              title: message.riskWarnings.first.replaceAll('_', ' '),
              body: strings.scamWarningDefault,
              reportLabel: strings.report,
              onReportTap: onReportMessage,
              locale: locale,
            ),
          ),
      ],
    );
  }
}
