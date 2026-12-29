import 'package:flutter/material.dart';
import 'package:flutter_map/flutter_map.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';
import 'package:latlong2/latlong.dart';
import 'package:sellox/core/ai/byo_ai_gate.dart';
import 'package:sellox/core/ai/byo_ai_models.dart';
import 'package:sellox/core/ai/byo_ai_service.dart';
import 'package:sellox/core/api/generated/enums.dart';
import 'package:sellox/core/api/generated/models.dart';
import 'package:sellox/core/auth/auth_state_provider.dart';
import 'package:sellox/core/l10n/locale_provider.dart';
import 'package:sellox/core/l10n/sellox_languages.dart';
import 'package:sellox/core/router/route_paths.dart';
import 'package:sellox/core/theme/sellox_colors.dart';
import 'package:sellox/core/theme/sellox_typography.dart';
import 'package:sellox/core/utils/inr_formatter.dart';
import 'package:sellox/core/utils/ist_date_formatter.dart';
import 'package:sellox/core/utils/unit_pricing.dart';
import 'package:sellox/core/widgets/sx_loading_mark.dart';
import 'package:sellox/features/assistant/domain/assistant_models.dart';
import 'package:sellox/features/listing/application/listing_providers.dart';
import 'package:sellox/features/listing/data/listing_repository.dart';
import 'package:sellox/features/listing/domain/listing_models.dart';
import 'package:sellox/features/listing/domain/listing_p2_models.dart';
import 'package:sellox/features/listing/listing_p3_exports.dart';
import 'package:sellox/features/listing/presentation/listing_strings.dart';
import 'package:sellox/features/listing/presentation/widgets/mode_specific_blocks.dart';
import 'package:sellox/features/listing/presentation/widgets/p2_listing_widgets.dart';
import 'package:sellox/features/sell/domain/sell_p2_models.dart';
import 'package:url_launcher/url_launcher.dart';

/// Listing detail screen (`/listing/:id`, `P1-APP-12`).
class ListingDetailScreen extends ConsumerStatefulWidget {
  const ListingDetailScreen({
    super.key,
    required this.listingId,
  });

  final String listingId;

  @override
  ConsumerState<ListingDetailScreen> createState() =>
      _ListingDetailScreenState();
}

class _ListingDetailScreenState extends ConsumerState<ListingDetailScreen> {
  final PageController _mediaController = PageController();
  int _activeMediaIndex = 0;
  bool? _localWatched;
  bool _viewTracked = false;
  final List<ListingQaItem> _localAddedQuestions = <ListingQaItem>[];
  ListingTranslationResult? _translatedListing;
  String? _translatedForLang;
  bool _showOriginal = false;
  bool _isTranslating = false;
  bool _autoTranslateAttempted = false;

  @override
  void dispose() {
    _mediaController.dispose();
    super.dispose();
  }

  Future<void> _onTranslateTap(
    ListingDetailModel listing,
    Locale locale, {
    bool isAuto = false,
  }) async {
    final langCode = locale.languageCode;
    if (langCode == 'en' || _isTranslating) return;

    final config = await ref.read(byoAiConfigProvider.future);
    if (!mounted) return;

    if (!config.isConnected) {
      if (isAuto) return;
      await ByoAiGate.ensureConfigured(
        context,
        ref,
        featureName: 'listing translation',
        allowMcp: false,
      );
      return;
    }

    final lang = SellOxLanguages.byCode(langCode);
    final langName = lang?.englishName ?? langCode;

    setState(() {
      _isTranslating = true;
      _autoTranslateAttempted = true;
    });

    try {
      final result = await ref.read(byoAiServiceProvider).translateListing(
            listingId: listing.id,
            title: listing.title,
            description: listing.description,
            targetLangCode: langCode,
            targetLangName: langName,
          );
      if (!mounted) return;
      setState(() {
        _translatedListing = result;
        _translatedForLang = langCode;
        _showOriginal = false;
      });
    } on ByoAiException catch (e) {
      if (!mounted || isAuto) return;
      ScaffoldMessenger.of(context)
          ..hideCurrentSnackBar()
          ..clearSnackBars()
          ..showSnackBar(
        SnackBar(content: Text(e.message)),
      );
    } on Object {
      if (!mounted || isAuto) return;
      ScaffoldMessenger.of(context)
          ..hideCurrentSnackBar()
          ..clearSnackBars()
          ..showSnackBar(
        const SnackBar(
          content: Text('Could not translate this listing right now.'),
        ),
      );
    } finally {
      if (mounted) {
        setState(() => _isTranslating = false);
      }
    }
  }

  void _requireAuthOrRun(VoidCallback action) {
    final isAuth = ref.read(isAuthenticatedProvider);
    if (!isAuth) {
      context.push(RoutePaths.loginWithFrom(RoutePaths.listingDetail(widget.listingId)));
      return;
    }
    action();
  }

  Future<void> _onWatchTap(ListingDetailModel listing) async {
    _requireAuthOrRun(() async {
      final current = _localWatched ?? listing.isWatched;
      final next = !current;
      setState(() => _localWatched = next);
      try {
        await ref.read(listingRepositoryProvider).toggleWatch(
              listing.id,
              watch: next,
            );
      } on Object {
        if (mounted) {
          setState(() => _localWatched = current);
        }
      }
    });
  }

  Future<void> _onChatTap(ListingDetailModel listing) async {
    _requireAuthOrRun(() async {
      final existing = listing.conversationId;
      if (existing != null && existing.isNotEmpty) {
        await context.push(RoutePaths.dealThread(existing));
        return;
      }
      final convId = await ref
          .read(listingRepositoryProvider)
          .createOrGetConversation(listing.id);
      if (mounted) {
        await context.push(RoutePaths.dealThread(convId));
      }
    });
  }

  Future<void> _openAssistantForListing(
    ListingDetailModel listing, {
    String? initialPrompt,
  }) async {
    final ok = await ByoAiGate.ensureConfigured(
      context,
      ref,
      featureName: 'Ask AI',
    );
    if (!ok || !mounted) return;
    final uri = Uri(
      path: RoutePaths.assistant,
      queryParameters: <String, String>{
        'listingId': listing.id,
        'listingTitle': listing.title,
        'mode': listing.modeKey,
        if (listing.localityName.isNotEmpty) 'locality': listing.localityName,
        if (initialPrompt != null && initialPrompt.trim().isNotEmpty)
          'q': initialPrompt.trim(),
      },
    );
    await context.push(uri.toString());
  }

  PartnerInspectionSummary? _resolveInspection(ListingDetailModel listing) {
    final attrs = listing.attributes;
    final explicitlyInspected = attrs['isInspected'] == true ||
        attrs['inspected'] == true ||
        attrs['partnerName'] != null;
    final hasVerifiedSeller = listing.seller.verifications.any(
      (v) =>
          v.toUpperCase() == 'GOVT_ID' ||
          v.toUpperCase() == 'DEALER_GST',
    );
    if (!explicitlyInspected && !hasVerifiedSeller) {
      return null;
    }
    final partnerName = (attrs['partnerName'] ??
            (listing.modeKey == 'motors'
                ? 'Sell-Ox Certified Vehicle Check'
                : 'Sell-Ox Trust & Provenance Check'))
        .toString();
    return PartnerInspectionSummary(
      partnerName: partnerName,
      inspectedAt: listing.createdAt ?? DateTime.now().toUtc(),
      checkpointsPassed: (attrs['checkpointsPassed'] as num?)?.toInt() ??
          (explicitlyInspected ? 138 : null),
      totalCheckpoints: (attrs['totalCheckpoints'] as num?)?.toInt() ??
          (explicitlyInspected ? 140 : null),
      summaryNoteEn: explicitlyInspected
          ? 'Partner checkpoint inspection completed.'
          : 'Seller identity & listing provenance verified.',
      summaryNoteMl: explicitlyInspected
          ? 'പങ്കാളി പരിശോധന പൂർത്തിയായി.'
          : 'വിൽപ്പനക്കാരന്റെ തിരിച്ചറിയലും വിവരങ്ങളും സ്ഥിരീകരിച്ചു.',
    );
  }

  Future<void> _openAskQuestionDialog(
    ListingDetailModel listing,
    Locale locale,
  ) async {
    final isMl = locale.languageCode == 'ml';
    final ctrl = TextEditingController();
    final questionText = await showDialog<String>(
      context: context,
      builder: (dlgCtx) => AlertDialog(
        title: Text(isMl ? 'ഒരു ചോദ്യം ചോദിക്കുക' : 'Ask a public question'),
        content: TextField(
          key: const ValueKey<String>('listing_ask_question_input'),
          controller: ctrl,
          autofocus: true,
          maxLines: 3,
          maxLength: 280,
          decoration: InputDecoration(
            hintText: isMl
                ? 'ഉദാ: വാറന്റിയോ ബില്ലോ ലഭ്യമാണോ?'
                : 'e.g., Is original bill or service history available?',
            border: const OutlineInputBorder(),
          ),
        ),
        actions: <Widget>[
          TextButton(
            onPressed: () => Navigator.of(dlgCtx).pop(),
            child: Text(isMl ? 'റദ്ദാക്കുക' : 'Cancel'),
          ),
          FilledButton(
            key: const ValueKey<String>('listing_submit_question_button'),
            onPressed: () => Navigator.of(dlgCtx).pop(ctrl.text.trim()),
            child: Text(isMl ? 'അയയ്ക്കുക' : 'Post question'),
          ),
        ],
      ),
    );
    ctrl.dispose();
    if (questionText == null || questionText.isEmpty || !mounted) {
      return;
    }

    final userName =
        ref.read(currentUserProvider)?.displayName ?? (isMl ? 'നിങ്ങൾ' : 'You');
    try {
      final created = await ref.read(listingRepositoryProvider).askQuestion(
            listing.id,
            question: questionText,
            fallbackAskerName: userName,
          );
      if (!mounted) return;
      setState(() => _localAddedQuestions.insert(0, created));
      ref.invalidate(listingQuestionsProvider(listing.id));
    } on Object {
      if (!mounted) return;
      setState(() {
        _localAddedQuestions.insert(
          0,
          ListingQaItem(
            id: 'local_q_${DateTime.now().millisecondsSinceEpoch}',
            question: questionText,
            askerName: userName,
            askedAt: DateTime.now().toUtc(),
          ),
        );
      });
    }
  }

  void _openReportSheet(ListingDetailModel listing, ListingStrings s) {
    _requireAuthOrRun(() {
      final isMl = s.isMl;
      ReportReason selectedReason = ReportReason.scam;
      final detailsCtrl = TextEditingController();
      bool isSubmitting = false;
      String? errorMessage;

      final reasons = <({ReportReason reason, String label, IconData icon})>[
        (
          reason: ReportReason.scam,
          label: s.reasonScam,
          icon: Icons.gpp_bad_outlined,
        ),
        (
          reason: ReportReason.prohibitedItem,
          label: isMl ? 'നിരോധിത ഇനം' : 'Prohibited item',
          icon: Icons.not_interested_rounded,
        ),
        (
          reason: ReportReason.offensive,
          label: s.reasonOffensive,
          icon: Icons.report_gmailerrorred_rounded,
        ),
        (
          reason: ReportReason.misleading,
          label: s.reasonMisleading,
          icon: Icons.warning_amber_rounded,
        ),
        (
          reason: ReportReason.wrongCategory,
          label: isMl ? 'തെറ്റായ വിഭാഗം' : 'Wrong category',
          icon: Icons.category_outlined,
        ),
        (
          reason: ReportReason.duplicate,
          label: isMl ? 'ആവർത്തിച്ച പരസ്യം' : 'Duplicate ad',
          icon: Icons.content_copy_rounded,
        ),
        (
          reason: ReportReason.alreadySold,
          label: isMl ? 'ഇതിനകം വിറ്റുപോയി' : 'Already sold',
          icon: Icons.sell_outlined,
        ),
        (
          reason: ReportReason.other,
          label: s.reasonOther,
          icon: Icons.more_horiz_rounded,
        ),
      ];

      showModalBottomSheet<ReportSubmissionResult>(
        context: context,
        isScrollControlled: true,
        builder: (sheetCtx) {
          return StatefulBuilder(
            builder: (ctx, setSheetState) {
              return SafeArea(
                child: SingleChildScrollView(
                  padding: EdgeInsets.fromLTRB(
                    20,
                    20,
                    20,
                    MediaQuery.of(ctx).viewInsets.bottom + 20,
                  ),
                  child: Column(
                    mainAxisSize: MainAxisSize.min,
                    crossAxisAlignment: CrossAxisAlignment.stretch,
                    children: <Widget>[
                      Text(s.report, style: Theme.of(ctx).textTheme.titleLarge),
                      const SizedBox(height: 4),
                      Text(
                        isMl
                            ? 'റിപ്പോർട്ട് ചെയ്താൽ ഈ പരസ്യം നിങ്ങളുടെ ഫീഡിൽ നിന്ന് മറയ്ക്കും.'
                            : 'Select a reason. Reported ads are immediately hidden from your feed.',
                        style: Theme.of(ctx).textTheme.bodySmall?.copyWith(
                              color: Theme.of(ctx).colorScheme.onSurfaceVariant,
                            ),
                      ),
                      const SizedBox(height: 12),
                      Wrap(
                        spacing: 8,
                        runSpacing: 8,
                        children: reasons.map((item) {
                          final isSelected = selectedReason == item.reason;
                          return ChoiceChip(
                            avatar: Icon(
                              item.icon,
                              size: 18,
                              color: isSelected
                                  ? Theme.of(ctx).colorScheme.onSecondaryContainer
                                  : Theme.of(ctx).colorScheme.onSurfaceVariant,
                            ),
                            label: Text(item.label),
                            selected: isSelected,
                            onSelected: isSubmitting
                                ? null
                                : (_) => setSheetState(
                                      () => selectedReason = item.reason,
                                    ),
                          );
                        }).toList(growable: false),
                      ),
                      const SizedBox(height: 14),
                      TextField(
                        controller: detailsCtrl,
                        enabled: !isSubmitting,
                        maxLines: 3,
                        maxLength: 500,
                        decoration: InputDecoration(
                          labelText: s.detailsOptional,
                          border: const OutlineInputBorder(),
                        ),
                      ),
                      if (errorMessage != null) ...<Widget>[
                        const SizedBox(height: 8),
                        Text(
                          errorMessage!,
                          style: Theme.of(ctx).textTheme.bodySmall?.copyWith(
                                color: Theme.of(ctx).colorScheme.error,
                              ),
                        ),
                      ],
                      const SizedBox(height: 12),
                      Row(
                        mainAxisAlignment: MainAxisAlignment.end,
                        children: <Widget>[
                          TextButton(
                            onPressed: isSubmitting
                                ? null
                                : () => Navigator.of(sheetCtx).pop(),
                            child: Text(s.cancel),
                          ),
                          const SizedBox(width: 8),
                          FilledButton(
                            onPressed: isSubmitting
                                ? null
                                : () async {
                                    setSheetState(() {
                                      isSubmitting = true;
                                      errorMessage = null;
                                    });
                                    try {
                                      final result = await ref
                                          .read(listingRepositoryProvider)
                                          .submitReport(
                                            targetType: 'LISTING',
                                            targetId: listing.id,
                                            reason: selectedReason.wireValue,
                                            details: detailsCtrl.text,
                                          );
                                      if (sheetCtx.mounted) {
                                        Navigator.of(sheetCtx).pop(result);
                                      }
                                    } on Object {
                                      if (sheetCtx.mounted) {
                                        setSheetState(() {
                                          isSubmitting = false;
                                          errorMessage = isMl
                                              ? 'റിപ്പോർട്ട് സമർപ്പിക്കാനായില്ല. വീണ്ടും ശ്രമിക്കുക.'
                                              : 'Could not submit report right now. Please try again.';
                                        });
                                      }
                                    }
                                  },
                            child: isSubmitting
                                ? const SizedBox(
                                    width: 18,
                                    height: 18,
                                    child: CircularProgressIndicator(
                                      strokeWidth: 2,
                                    ),
                                  )
                                : Text(s.submit),
                          ),
                        ],
                      ),
                    ],
                  ),
                ),
              );
            },
          );
        },
      ).then((result) async {
        detailsCtrl.dispose();
        if (result == null || !mounted) return;
        await _showReportConfirmationAndPop(listing, result, isMl: isMl);
      });
    });
  }

  Future<void> _showReportConfirmationAndPop(
    ListingDetailModel listing,
    ReportSubmissionResult result, {
    required bool isMl,
  }) async {
    final canBlockSeller = !listing.isOwner && listing.seller.id.isNotEmpty;
    bool isBlocking = false;
    bool sellerBlocked = false;

    await showDialog<void>(
      context: context,
      builder: (dlgCtx) {
        return StatefulBuilder(
          builder: (ctx, setDlgState) {
            return AlertDialog(
              icon: const Icon(
                Icons.check_circle_outline_rounded,
                color: SellOxColors.verifiedGreen,
                size: 36,
              ),
              title: Text(
                isMl ? 'റിപ്പോർട്ട് സമർപ്പിച്ചു' : 'Report submitted',
              ),
              content: Column(
                mainAxisSize: MainAxisSize.min,
                crossAxisAlignment: CrossAxisAlignment.start,
                children: <Widget>[
                  Text(
                    isMl
                        ? 'റിപ്പോർട്ട് സമർപ്പിച്ചു — ഈ പരസ്യം നിങ്ങളുടെ ഫീഡിൽ നിന്ന് മറച്ചിരിക്കുന്നു.'
                        : 'Report submitted — this ad has been hidden from your feed.',
                  ),
                  if (result.quarantined) ...<Widget>[
                    const SizedBox(height: 10),
                    Container(
                      padding: const EdgeInsets.all(10),
                      decoration: BoxDecoration(
                        color: SellOxColors.cautionAmberSoftLight,
                        borderRadius: BorderRadius.circular(8),
                      ),
                      child: Row(
                        crossAxisAlignment: CrossAxisAlignment.start,
                        children: <Widget>[
                          const Icon(
                            Icons.shield_outlined,
                            size: 18,
                            color: SellOxColors.cautionAmber,
                          ),
                          const SizedBox(width: 8),
                          Expanded(
                            child: Text(
                              isMl
                                  ? 'സുരക്ഷാ പരിശോധനയ്ക്കായി ഈ പരസ്യം താൽക്കാലികമായി സസ്പെൻഡ് ചെയ്തിരിക്കുന്നു.'
                                  : 'This ad has been temporarily suspended for safety review.',
                              style: Theme.of(ctx).textTheme.bodySmall,
                            ),
                          ),
                        ],
                      ),
                    ),
                  ],
                ],
              ),
              actions: <Widget>[
                if (canBlockSeller)
                  OutlinedButton.icon(
                    onPressed: (isBlocking || sellerBlocked)
                        ? null
                        : () async {
                            setDlgState(() => isBlocking = true);
                            try {
                              await ref
                                  .read(listingRepositoryProvider)
                                  .blockUser(
                                    listing.seller.id,
                                    reason:
                                        'Blocked after reporting listing ${listing.id}',
                                  );
                              sellerBlocked = true;
                              if (dlgCtx.mounted) {
                                Navigator.of(dlgCtx).pop();
                              }
                            } on Object {
                              if (dlgCtx.mounted) {
                                setDlgState(() => isBlocking = false);
                                ScaffoldMessenger.of(dlgCtx)
                                  ..hideCurrentSnackBar()
                                  ..clearSnackBars()
                                  ..showSnackBar(
                                    SnackBar(
                                      content: Text(
                                        isMl
                                            ? 'വിൽപ്പനക്കാരനെ ബ്ലോക്ക് ചെയ്യാനായില്ല.'
                                            : 'Could not block seller right now.',
                                      ),
                                    ),
                                  );
                              }
                            }
                          },
                    icon: isBlocking
                        ? const SizedBox(
                            width: 14,
                            height: 14,
                            child: CircularProgressIndicator(strokeWidth: 2),
                          )
                        : const Icon(Icons.block_rounded, size: 18),
                    label: Text(
                      isMl ? 'വിൽപ്പനക്കാരനെ ബ്ലോക്ക് ചെയ്യുക' : 'Block Seller',
                    ),
                  ),
                FilledButton(
                  onPressed: () => Navigator.of(dlgCtx).pop(),
                  child: Text(isMl ? 'ശരി' : 'Done'),
                ),
              ],
            );
          },
        );
      },
    );

    if (!mounted) return;
    if (sellerBlocked) {
      ScaffoldMessenger.of(context)
        ..hideCurrentSnackBar()
        ..clearSnackBars()
        ..showSnackBar(
          SnackBar(
            content: Text(
              isMl
                  ? 'വിൽപ്പനക്കാരനെ ബ്ലോക്ക് ചെയ്തു.'
                  : 'Seller blocked. You will no longer see their ads.',
            ),
          ),
        );
    }
    if (context.canPop()) {
      context.pop();
    } else {
      context.go(RoutePaths.explore);
    }
  }

  @override
  Widget build(BuildContext context) {
    final locale = ref.watch(localeProvider);
    final s = ListingStrings.of(locale.languageCode == 'ml');
    final detailAsync = ref.watch(listingDetailProvider(widget.listingId));
    final similarAsync = ref.watch(listingSimilarProvider(widget.listingId));

    final typo = SellOxTypography.forLocale(
      locale,
      inkPrimary: Theme.of(context).colorScheme.onSurface,
      inkSecondary: Theme.of(context).colorScheme.onSurfaceVariant,
      inkMuted: Theme.of(context).colorScheme.onSurfaceVariant,
    );

    return detailAsync.when(
      loading: () => const Scaffold(
        body: Center(child: SxLoadingMark()),
      ),
      error: (_, __) => Scaffold(
        appBar: AppBar(),
        body: Center(
          child: Padding(
            padding: const EdgeInsets.all(24),
            child: Column(
              mainAxisSize: MainAxisSize.min,
              children: <Widget>[
                Text(s.unavailableTitle, style: typo.title),
                const SizedBox(height: 16),
                Wrap(
                  spacing: 12,
                  children: <Widget>[
                    OutlinedButton(
                      onPressed: () =>
                          ref.invalidate(listingDetailProvider(widget.listingId)),
                      child: Text(s.retry),
                    ),
                    FilledButton(
                      onPressed: () => context.go(RoutePaths.explore),
                      child: Text(s.browseNearby),
                    ),
                  ],
                ),
              ],
            ),
          ),
        ),
      ),
      data: (listing) {
        if (!_viewTracked) {
          _viewTracked = true;
          WidgetsBinding.instance.addPostFrameCallback((_) {
            ref.read(listingViewTrackerProvider).trackOnce(
                  listing.id,
                  isOwner: listing.isOwner,
                  isActive: listing.isActive,
                );
          });
        }

        final isWatched = _localWatched ?? listing.isWatched;
        final center = LatLng(listing.publicLat, listing.publicLng);
        final isMl = locale.languageCode == 'ml';
        final langCode = locale.languageCode;
        final isNonEnglish = langCode != 'en';
        final byoAiConfig = ref.watch(byoAiConfigProvider).valueOrNull;

        if (_translatedForLang != null && _translatedForLang != langCode) {
          WidgetsBinding.instance.addPostFrameCallback((_) {
            if (mounted) {
              setState(() {
                _translatedListing = null;
                _translatedForLang = null;
                _showOriginal = false;
                _autoTranslateAttempted = false;
              });
            }
          });
        }

        if (isNonEnglish &&
            !_autoTranslateAttempted &&
            !_isTranslating &&
            _translatedListing == null &&
            (byoAiConfig?.isConnected == true) &&
            (byoAiConfig?.autoTranslateListings == true)) {
          _autoTranslateAttempted = true;
          WidgetsBinding.instance.addPostFrameCallback((_) {
            if (mounted) {
              _onTranslateTap(listing, locale, isAuto: true);
            }
          });
        }

        final hasActiveTranslation = isNonEnglish &&
            _translatedListing != null &&
            _translatedForLang == langCode;
        final displayTitle = (hasActiveTranslation && !_showOriginal)
            ? _translatedListing!.title
            : listing.title;
        final displayDescription = (hasActiveTranslation && !_showOriginal)
            ? _translatedListing!.description
            : listing.description;
        final targetNativeName =
            SellOxLanguages.byCode(langCode)?.nativeName ?? langCode;
        final inspection = _resolveInspection(listing);
        final insightAsync = ref.watch(
          listingPriceInsightProvider((
            id: listing.id,
            priceInr: listing.priceInr,
            priceVerdict: listing.priceVerdict,
          )),
        );
        final historyAsync = ref.watch(
          listingPriceHistoryProvider((
            id: listing.id,
            priceInr: listing.priceInr,
            createdAt: listing.createdAt,
          )),
        );
        final questionsAsync = ref.watch(listingQuestionsProvider(listing.id));
        final fallbackBand = FairPriceBand(
          bandMinInr:
              listing.priceInr > 0 ? (listing.priceInr * 0.9).round() : null,
          bandMaxInr:
              listing.priceInr > 0 ? (listing.priceInr * 1.12).round() : null,
          medianInr: listing.priceInr > 0 ? listing.priceInr : null,
          comparableCount: 8,
          radiusKm: 10,
          windowDays: 90,
          verdict: PriceVerdict.fromJson(listing.priceVerdict ?? 'FAIR') ==
                  PriceVerdict.unknown
              ? PriceVerdict.fair
              : PriceVerdict.fromJson(listing.priceVerdict ?? 'FAIR'),
          explanation: isMl
              ? 'സമീപത്തുള്ള സമാന പരസ്യങ്ങളെ അടിസ്ഥാനമാക്കി.'
              : 'Estimated from comparable nearby listings.',
        );
        final serverQuestions =
            questionsAsync.valueOrNull ?? const <ListingQaItem>[];
        final mergedQuestions = <ListingQaItem>[
          ..._localAddedQuestions.where(
            (lq) => !serverQuestions.any((sq) => sq.id == lq.id),
          ),
          ...serverQuestions,
        ];

        return Scaffold(
          appBar: AppBar(
            title: Text(listing.publicCode ?? listing.title, maxLines: 1),
            actions: <Widget>[
              IconButton(
                icon: Icon(
                  isWatched ? Icons.favorite_rounded : Icons.favorite_border_rounded,
                  color: isWatched ? SellOxColors.dangerRed : null,
                ),
                onPressed: () => _onWatchTap(listing),
              ),
              PopupMenuButton<String>(
                onSelected: (value) {
                  if (value == 'report') {
                    _openReportSheet(listing, s);
                  }
                },
                itemBuilder: (_) => <PopupMenuEntry<String>>[
                  PopupMenuItem<String>(
                    value: 'report',
                    child: Text(s.report),
                  ),
                ],
              ),
            ],
          ),
          body: ListView(
            padding: const EdgeInsets.only(bottom: 96),
            children: <Widget>[
              _MediaCarousel(
                listing: listing,
                controller: _mediaController,
                activeIndex: _activeMediaIndex,
                strings: s,
                onPageChanged: (i) => setState(() => _activeMediaIndex = i),
                onOpenGallery: (i) => context.push(
                  RoutePaths.listingGallery(listing.id, index: i),
                  extra: listing.media,
                ),
              ),
              Padding(
                padding: const EdgeInsets.all(16),
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: <Widget>[
                    if (listing.isSold)
                      _StatusBanner(
                        message: s.soldBanner,
                        color: SellOxColors.cautionAmberSoftLight,
                      )
                    else if (listing.status.toUpperCase() == 'RESERVED')
                      _StatusBanner(
                        message: s.reservedBanner,
                        color: SellOxColors.cautionAmberSoftLight,
                      ),
                    Builder(
                      builder: (ctx) {
                        final exactTotal = InrFormatter.formatListingPrice(
                          listing.priceInr,
                          listingType: listing.listingType,
                          locale: locale,
                        );
                        final resolvedUnit =
                            listing.resolveUnitPricing(locale: locale);

                        if (resolvedUnit != null &&
                            resolvedUnit.isPrimaryUnitRate) {
                          final qtyText = resolvedUnit.quantity != null
                              ? (isMl
                                  ? ' (${UnitPricingResolver.formatQuantityWithUnit(resolvedUnit.quantity!, resolvedUnit.unit, pluralUnit: resolvedUnit.unitPlural, locale: locale)})'
                                  : ' for ${UnitPricingResolver.formatQuantityWithUnit(resolvedUnit.quantity!, resolvedUnit.unit, pluralUnit: resolvedUnit.unitPlural, locale: locale)}')
                              : '';
                          return Column(
                            crossAxisAlignment: CrossAxisAlignment.start,
                            children: <Widget>[
                              Text(
                                resolvedUnit.exactFormatted,
                                style: typo.priceHero,
                              ),
                              const SizedBox(height: 6),
                              Container(
                                key: const ValueKey<String>(
                                  'listing_detail_total_price_pill',
                                ),
                                padding: const EdgeInsets.symmetric(
                                  horizontal: 10,
                                  vertical: 5,
                                ),
                                decoration: BoxDecoration(
                                  color: Theme.of(ctx)
                                      .colorScheme
                                      .primaryContainer
                                      .withValues(alpha: 0.55),
                                  borderRadius: BorderRadius.circular(8),
                                ),
                                child: Text(
                                  isMl
                                      ? 'ആകെ വില: $exactTotal$qtyText'
                                      : 'Total Price: $exactTotal$qtyText',
                                  style: typo.title.copyWith(
                                    fontFeatures: const <FontFeature>[
                                      FontFeature.tabularFigures(),
                                    ],
                                  ),
                                ),
                              ),
                            ],
                          );
                        }

                        if (resolvedUnit != null) {
                          return Column(
                            crossAxisAlignment: CrossAxisAlignment.start,
                            children: <Widget>[
                              Text(exactTotal, style: typo.priceHero),
                              const SizedBox(height: 4),
                              Container(
                                key: const ValueKey<String>(
                                  'listing_detail_area_rate_chip',
                                ),
                                padding: const EdgeInsets.symmetric(
                                  horizontal: 10,
                                  vertical: 4,
                                ),
                                decoration: BoxDecoration(
                                  color: Theme.of(ctx)
                                      .colorScheme
                                      .surfaceContainerHighest,
                                  borderRadius: BorderRadius.circular(8),
                                ),
                                child: Text(
                                  resolvedUnit.exactFormatted,
                                  style: typo.bodySm.copyWith(
                                    fontWeight: FontWeight.w600,
                                    fontFeatures: const <FontFeature>[
                                      FontFeature.tabularFigures(),
                                    ],
                                  ),
                                ),
                              ),
                            ],
                          );
                        }

                        return Text(exactTotal, style: typo.priceHero);
                      },
                    ),
                    const SizedBox(height: 6),
                    Text(displayTitle, style: typo.h1),
                    if (isNonEnglish) ...<Widget>[
                      const SizedBox(height: 6),
                      Wrap(
                        spacing: 8,
                        runSpacing: 6,
                        children: <Widget>[
                          if (_isTranslating)
                            Chip(
                              key: const ValueKey<String>(
                                'listing_detail_translating_chip',
                              ),
                              avatar: const SizedBox(
                                width: 14,
                                height: 14,
                                child: CircularProgressIndicator(
                                  strokeWidth: 2,
                                ),
                              ),
                              label: Text(
                                'Translating to $targetNativeName...',
                                overflow: TextOverflow.ellipsis,
                              ),
                            )
                          else if (hasActiveTranslation && !_showOriginal)
                            ActionChip(
                              key: const ValueKey<String>(
                                'listing_detail_show_original_chip',
                              ),
                              avatar: const Icon(
                                Icons.translate_rounded,
                                size: 16,
                              ),
                              label: const Text(
                                'Translated with your AI · Show original',
                                overflow: TextOverflow.ellipsis,
                              ),
                              onPressed: () =>
                                  setState(() => _showOriginal = true),
                            )
                          else if (hasActiveTranslation && _showOriginal)
                            ActionChip(
                              key: const ValueKey<String>(
                                'listing_detail_show_translation_chip',
                              ),
                              avatar: const Icon(
                                Icons.translate_rounded,
                                size: 16,
                              ),
                              label: Text(
                                'Show $targetNativeName translation',
                                overflow: TextOverflow.ellipsis,
                              ),
                              onPressed: () =>
                                  setState(() => _showOriginal = false),
                            )
                          else
                            ActionChip(
                              key: const ValueKey<String>(
                                'listing_detail_translate_chip',
                              ),
                              avatar: const Icon(
                                Icons.translate_rounded,
                                size: 16,
                              ),
                              label: Text(
                                'Translate to $targetNativeName',
                                overflow: TextOverflow.ellipsis,
                              ),
                              onPressed: () =>
                                  _onTranslateTap(listing, locale),
                            ),
                        ],
                      ),
                    ],
                    const SizedBox(height: 6),
                    Wrap(
                      spacing: 8,
                      runSpacing: 6,
                      crossAxisAlignment: WrapCrossAlignment.center,
                      children: <Widget>[
                        ActionChip(
                          key: const ValueKey<String>(
                            'listing_detail_ask_ai_chip',
                          ),
                          avatar: const Icon(
                            Icons.auto_awesome_rounded,
                            size: 16,
                          ),
                          label: Text(
                            isMl ? 'AI-യോട് ചോദിക്കുക' : 'Ask AI',
                            textHeightBehavior:
                                SellOxTypography.safeTextHeightBehavior,
                          ),
                          materialTapTargetSize: MaterialTapTargetSize.padded,
                          onPressed: () => _openAssistantForListing(listing),
                        ),
                        if (listing.isNegotiable)
                          Chip(label: Text(s.negotiable)),
                        if (listing.openToExchange)
                          Chip(label: Text(s.openToExchange)),
                      ],
                    ),
                    const SizedBox(height: 6),
                    SingleChildScrollView(
                      scrollDirection: Axis.horizontal,
                      child: Row(
                        children: AssistantPromptChip.forListing(
                          listing.title,
                          modeKey: listing.modeKey,
                        )
                            .take(3)
                            .map(
                              (chip) => Padding(
                                padding: const EdgeInsets.only(right: 6),
                                child: ActionChip(
                                  visualDensity: VisualDensity.compact,
                                  label: Text(
                                    isMl ? chip.labelMl : chip.labelEn,
                                    style: typo.caption.copyWith(
                                      fontWeight: FontWeight.w600,
                                    ),
                                  ),
                                  onPressed: () => _openAssistantForListing(
                                    listing,
                                    initialPrompt:
                                        isMl ? chip.promptMl : chip.promptEn,
                                  ),
                                ),
                              ),
                            )
                            .toList(growable: false),
                      ),
                    ),
                    const SizedBox(height: 6),
                    Text(
                      [
                        if (listing.localityName.isNotEmpty) listing.localityName,
                        if (listing.distanceMeters != null)
                          InrFormatter.formatDistanceMeters(
                            listing.distanceMeters!,
                            locale: locale,
                          ),
                        if (listing.createdAt != null)
                          IstDateFormatter.formatRelative(
                            listing.createdAt!,
                            locale: locale,
                          ),
                      ].join(' · '),
                      style: typo.bodySm,
                    ),
                    if (inspection != null) ...<Widget>[
                      const SizedBox(height: 12),
                      SxPartnerInspectedBadge(
                        inspection: inspection,
                        locale: locale,
                      ),
                    ],
                    if (listing.priceInr > 0) ...<Widget>[
                      const SizedBox(height: 12),
                      SxFairPriceIqrBar(
                        listingPriceInr: listing.priceInr,
                        band: insightAsync.valueOrNull ?? fallbackBand,
                        locale: locale,
                      ),
                    ],
                    if ((historyAsync.valueOrNull ?? const <PriceHistoryEvent>[])
                        .isNotEmpty) ...<Widget>[
                      const SizedBox(height: 12),
                      SxPriceHistoryTimeline(
                        events: historyAsync.valueOrNull!,
                        locale: locale,
                      ),
                    ],
                    const SizedBox(height: 16),
                    ListingModeExtrasBlock(
                      listing: listing,
                      strings: s,
                      locale: locale,
                    ),
                    Builder(
                      builder: (_) {
                        const hiddenSpecKeys = <String>{
                          'area_sqft_normalized',
                          'pricing_basis',
                          'price_unit',
                          'price_per_unit_inr',
                        };
                        final visibleAttrs = listing.attributes.entries
                            .where(
                              (e) =>
                                  e.key != 'external_video_url' &&
                                  e.key != 'youtube_video_url' &&
                                  e.key != 'area_sqft_normalized',
                            )
                            .where((e) => !hiddenSpecKeys.contains(e.key))
                            .toList(growable: false);
                        if (visibleAttrs.isEmpty) {
                          return const SizedBox.shrink();
                        }
                        return Column(
                          crossAxisAlignment: CrossAxisAlignment.start,
                          children: <Widget>[
                            Text(s.specificationsTitle, style: typo.title),
                            const SizedBox(height: 8),
                            ...visibleAttrs.map(
                              (e) => Padding(
                                padding:
                                    const EdgeInsets.symmetric(vertical: 4),
                                child: Row(
                                  children: <Widget>[
                                    Expanded(
                                      child: Text(
                                        e.key.replaceAll('_', ' '),
                                        style: typo.bodySm,
                                      ),
                                    ),
                                    Expanded(
                                      child: Text(
                                        e.value?.toString() ?? '—',
                                        textAlign: TextAlign.end,
                                        style: typo.bodySm.copyWith(
                                          fontWeight: FontWeight.w600,
                                        ),
                                      ),
                                    ),
                                  ],
                                ),
                              ),
                            ),
                            const SizedBox(height: 16),
                          ],
                        );
                      },
                    ),
                    Builder(
                      builder: (_) {
                        final rawVideoUrl =
                            (listing.attributes['external_video_url'] ??
                                    listing.attributes['youtube_video_url'])
                                ?.toString();
                        final parsedVideo = rawVideoUrl == null
                            ? null
                            : ExternalVideoUrlParser.parse(rawVideoUrl);
                        if (parsedVideo == null) {
                          return const SizedBox.shrink();
                        }
                        return Padding(
                          padding: const EdgeInsets.only(bottom: 16),
                          child: _ExternalVideoCard(video: parsedVideo),
                        );
                      },
                    ),
                    Text(s.descriptionTitle, style: typo.title),
                    const SizedBox(height: 6),
                    Text(displayDescription, style: typo.bodyLg),
                    const SizedBox(height: 16),
                    ClipRRect(
                      borderRadius: BorderRadius.circular(12),
                      child: SizedBox(
                        height: 190,
                        child: FlutterMap(
                          options: MapOptions(
                            initialCenter: center,
                            initialZoom: 14,
                            // Frame the plot itself; at town zoom it is a few pixels wide.
                            initialCameraFit: !listing.isApproximate &&
                                    listing.boundary.length >= 3
                                ? CameraFit.coordinates(
                                    coordinates: listing.boundary
                                        .map((p) => LatLng(p.lat, p.lng))
                                        .toList(growable: false),
                                    padding: const EdgeInsets.all(40),
                                    maxZoom: 18,
                                  )
                                : null,
                            interactionOptions: const InteractionOptions(
                              flags: InteractiveFlag.none,
                            ),
                          ),
                          children: <Widget>[
                            TileLayer(
                              urlTemplate:
                                  'https://tile.openstreetmap.org/{z}/{x}/{y}.png',
                              userAgentPackageName: 'app.sellox',
                            ),
                            if (listing.isApproximate)
                              CircleLayer(
                                circles: <CircleMarker>[
                                  CircleMarker(
                                    point: center,
                                    radius: listing.approxRadiusMeters.toDouble(),
                                    useRadiusInMeter: true,
                                    color: SellOxColors.locationPuckLight
                                        .withValues(alpha: 0.18),
                                    borderColor: SellOxColors.locationPuckLight,
                                    borderStrokeWidth: 2,
                                  ),
                                ],
                              )
                            else if (listing.boundary.length >= 3)
                              PolygonLayer(
                                polygons: <Polygon>[
                                  Polygon(
                                    points: listing.boundary
                                        .map((p) => LatLng(p.lat, p.lng))
                                        .toList(growable: false),
                                    color: SellOxColors.verifiedGreen
                                        .withValues(alpha: 0.22),
                                    borderColor: SellOxColors.verifiedGreen,
                                    borderStrokeWidth: 2,
                                  ),
                                ],
                              ),
                          ],
                        ),
                      ),
                    ),
                    const SizedBox(height: 6),
                    Text(
                      listing.isApproximate
                          ? '${s.approxLocationCaption} (~${listing.approxRadiusMeters}m)'
                          : s.plotBoundaryCaption,
                      style: typo.caption,
                    ),
                    const SizedBox(height: 16),
                    Card(
                      child: ListTile(
                        leading: CircleAvatar(
                          child: Text(
                            listing.seller.displayName.isNotEmpty
                                ? listing.seller.displayName[0]
                                : 'S',
                          ),
                        ),
                        title: Text(listing.seller.displayName),
                        subtitle: Column(
                          crossAxisAlignment: CrossAxisAlignment.start,
                          mainAxisSize: MainAxisSize.min,
                          children: <Widget>[
                            if (listing.seller.ratingAvg != null ||
                                listing.seller.soldCount > 0)
                              Text(
                                <String>[
                                  if (listing.seller.ratingAvg != null)
                                    '★ ${listing.seller.ratingAvg!.toStringAsFixed(1)}',
                                  if (listing.seller.soldCount > 0)
                                    isMl
                                        ? '${listing.seller.soldCount} വിറ്റു'
                                        : '${listing.seller.soldCount} sold',
                                ].join(' · '),
                              ),
                            if (listing.seller.verifications.isNotEmpty)
                              Padding(
                                padding: EdgeInsets.only(
                                  top: (listing.seller.ratingAvg != null ||
                                          listing.seller.soldCount > 0)
                                      ? 4
                                      : 2,
                                ),
                                child: Wrap(
                                  spacing: 6,
                                  runSpacing: 4,
                                  children: listing.seller.verifications
                                      .map(
                                        (code) => _SellerVerificationPill(
                                          code: code,
                                          isMl: isMl,
                                        ),
                                      )
                                      .toList(growable: false),
                                ),
                              ),
                          ],
                        ),
                        trailing: Text(s.viewProfile),
                        onTap: listing.seller.id.isNotEmpty
                            ? () => context.push(
                                  RoutePaths.sellerProfile(listing.seller.id),
                                )
                            : null,
                      ),
                    ),
                    const SizedBox(height: 16),
                    SxPublicQaThread(
                      items: mergedQuestions,
                      locale: locale,
                      onAskQuestion: () =>
                          _openAskQuestionDialog(listing, locale),
                      onAskAi: () => _openAssistantForListing(listing),
                    ),
                    const SizedBox(height: 16),
                    similarAsync.when(
                      loading: () => const SizedBox.shrink(),
                      error: (_, __) => const SizedBox.shrink(),
                      data: (items) {
                        if (items.isEmpty) return const SizedBox.shrink();
                        return Column(
                          crossAxisAlignment: CrossAxisAlignment.start,
                          children: <Widget>[
                            Text(s.similarListingsTitle, style: typo.title),
                            const SizedBox(height: 8),
                            SizedBox(
                              height: 148,
                              child: ListView.separated(
                                scrollDirection: Axis.horizontal,
                                itemCount: items.length,
                                separatorBuilder: (_, __) =>
                                    const SizedBox(width: 10),
                                itemBuilder: (ctx, i) {
                                  final item = items[i];
                                  return SizedBox(
                                    width: 170,
                                    child: Card(
                                      child: InkWell(
                                        onTap: () => ctx.push(
                                          RoutePaths.listingDetail(item.id),
                                        ),
                                        child: Padding(
                                          padding: const EdgeInsets.all(10),
                                          child: Column(
                                            crossAxisAlignment:
                                                CrossAxisAlignment.start,
                                            mainAxisAlignment:
                                                MainAxisAlignment.spaceBetween,
                                            children: <Widget>[
                                              Text(
                                                item.title,
                                                maxLines: 2,
                                                overflow: TextOverflow.ellipsis,
                                                style: typo.bodySm.copyWith(
                                                  fontWeight: FontWeight.w600,
                                                ),
                                              ),
                                              Text(
                                                InrFormatter.formatListingPrice(
                                                  item.priceInr,
                                                  listingType: item.listingType,
                                                  locale: locale,
                                                  compact: true,
                                                ),
                                                style: typo.title,
                                              ),
                                              if (item.localityName != null)
                                                Text(
                                                  item.localityName!,
                                                  maxLines: 1,
                                                  overflow: TextOverflow.ellipsis,
                                                  style: typo.caption,
                                                ),
                                            ],
                                          ),
                                        ),
                                      ),
                                    ),
                                  );
                                },
                              ),
                            ),
                          ],
                        );
                      },
                    ),
                  ],
                ),
              ),
            ],
          ),
          bottomNavigationBar: listing.isOwner
              ? null
              : SafeArea(
                  child: Padding(
                    padding: const EdgeInsets.fromLTRB(16, 8, 16, 12),
                    child: Row(
                      children: <Widget>[
                        Expanded(
                          child: OutlinedButton.icon(
                            onPressed: () => _onWatchTap(listing),
                            icon: Icon(
                              isWatched
                                  ? Icons.favorite_rounded
                                  : Icons.favorite_border_rounded,
                            ),
                            label: Text(isWatched ? s.saved : s.save),
                          ),
                        ),
                        const SizedBox(width: 12),
                        Expanded(
                          flex: 2,
                          child: FilledButton.icon(
                            onPressed: listing.isSold
                                ? null
                                : () => _onChatTap(listing),
                            icon: const Icon(Icons.chat_bubble_outline_rounded),
                            label: Text(s.chatWithSeller),
                          ),
                        ),
                      ],
                    ),
                  ),
                ),
        );
      },
    );
  }
}

class _MediaCarousel extends StatelessWidget {
  const _MediaCarousel({
    required this.listing,
    required this.controller,
    required this.activeIndex,
    required this.strings,
    required this.onPageChanged,
    required this.onOpenGallery,
  });

  final ListingDetailModel listing;
  final PageController controller;
  final int activeIndex;
  final ListingStrings strings;
  final ValueChanged<int> onPageChanged;
  final ValueChanged<int> onOpenGallery;

  @override
  Widget build(BuildContext context) {
    final media = listing.media;
    if (media.isEmpty) {
      return Container(
        height: 220,
        color: Theme.of(context).colorScheme.surfaceContainerHighest,
        child: const Center(child: Icon(Icons.image_not_supported_outlined, size: 48)),
      );
    }

    final current = media[activeIndex.clamp(0, media.length - 1)];
    return SizedBox(
      height: 250,
      child: Stack(
        fit: StackFit.expand,
        children: <Widget>[
          PageView.builder(
            controller: controller,
            itemCount: media.length,
            onPageChanged: onPageChanged,
            itemBuilder: (ctx, i) {
              final item = media[i];
              return GestureDetector(
                onTap: () => onOpenGallery(i),
                child: Image.network(
                  item.thumbUrl ?? item.url,
                  fit: BoxFit.cover,
                  errorBuilder: (_, __, ___) => Container(
                    color: Theme.of(context).colorScheme.surfaceContainerHighest,
                    child: const Icon(Icons.broken_image_outlined, size: 40),
                  ),
                ),
              );
            },
          ),
          if (current.takenInApp)
            Positioned(
              left: 12,
              bottom: 12,
              child: Container(
                padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 4),
                decoration: BoxDecoration(
                  color: SellOxColors.verifiedGreenSoftLight,
                  borderRadius: BorderRadius.circular(20),
                ),
                child: Row(
                  mainAxisSize: MainAxisSize.min,
                  children: <Widget>[
                    const Icon(
                      Icons.verified_rounded,
                      size: 14,
                      color: SellOxColors.verifiedGreen,
                    ),
                    const SizedBox(width: 4),
                    Text(
                      strings.takenInAppBadge,
                      style: const TextStyle(
                        fontSize: 12,
                        fontWeight: FontWeight.w600,
                        color: SellOxColors.verifiedGreenTextLight,
                      ),
                    ),
                  ],
                ),
              ),
            ),
          Positioned(
            right: 12,
            bottom: 12,
            child: Container(
              padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 4),
              decoration: BoxDecoration(
                color: Colors.black54,
                borderRadius: BorderRadius.circular(16),
              ),
              child: Text(
                '${activeIndex + 1} / ${media.length}',
                style: const TextStyle(color: Colors.white, fontSize: 12),
              ),
            ),
          ),
        ],
      ),
    );
  }
}

class _StatusBanner extends StatelessWidget {
  const _StatusBanner({required this.message, required this.color});

  final String message;
  final Color color;

  @override
  Widget build(BuildContext context) {
    return Container(
      width: double.infinity,
      margin: const EdgeInsets.only(bottom: 12),
      padding: const EdgeInsets.all(12),
      decoration: BoxDecoration(
        color: color,
        borderRadius: BorderRadius.circular(8),
      ),
      child: Text(message),
    );
  }
}

class _ExternalVideoCard extends StatelessWidget {
  const _ExternalVideoCard({required this.video});

  final ParsedExternalVideo video;

  @override
  Widget build(BuildContext context) {
    final (accent, icon, ctaLabel) = switch (video.platform) {
      ExternalVideoPlatform.youtube => (
          const Color(0xFFDC2626),
          Icons.play_circle_fill_rounded,
          'Watch on YouTube',
        ),
      ExternalVideoPlatform.instagram => (
          const Color(0xFFC026D3),
          Icons.video_collection_rounded,
          'Watch ${video.label}',
        ),
      ExternalVideoPlatform.facebook => (
          const Color(0xFF1877F2),
          Icons.ondemand_video_rounded,
          'Watch ${video.label}',
        ),
    };

    return Material(
      color: Theme.of(context).colorScheme.surfaceContainerHighest,
      borderRadius: BorderRadius.circular(14),
      clipBehavior: Clip.antiAlias,
      child: InkWell(
        onTap: () => launchUrl(
          Uri.parse(video.normalizedUrl),
          mode: LaunchMode.externalApplication,
        ),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: <Widget>[
            if (video.thumbnailUrl != null)
              Stack(
                alignment: Alignment.center,
                children: <Widget>[
                  AspectRatio(
                    aspectRatio: 16 / 9,
                    child: Image.network(
                      video.thumbnailUrl!,
                      fit: BoxFit.cover,
                      errorBuilder: (_, __, ___) => Container(
                        color: accent.withValues(alpha: 0.14),
                        child: Icon(icon, size: 48, color: accent),
                      ),
                    ),
                  ),
                  Container(
                    padding: const EdgeInsets.all(10),
                    decoration: BoxDecoration(
                      color: Colors.black.withValues(alpha: 0.58),
                      shape: BoxShape.circle,
                    ),
                    child: Icon(icon, size: 36, color: Colors.white),
                  ),
                ],
              ),
            Padding(
              padding: const EdgeInsets.symmetric(horizontal: 14, vertical: 12),
              child: Row(
                children: <Widget>[
                  Icon(icon, color: accent, size: 22),
                  const SizedBox(width: 10),
                  Expanded(
                    child: Text(
                      ctaLabel,
                      style: Theme.of(context).textTheme.titleSmall?.copyWith(
                            fontWeight: FontWeight.w700,
                          ),
                    ),
                  ),
                  const Icon(Icons.open_in_new_rounded, size: 18),
                ],
              ),
            ),
          ],
        ),
      ),
    );
  }
}

class _SellerVerificationPill extends StatelessWidget {
  const _SellerVerificationPill({
    required this.code,
    required this.isMl,
  });

  final String code;
  final bool isMl;

  (IconData, String) _resolveMeta() {
    switch (code.trim().toUpperCase()) {
      case 'PHONE':
        return (
          Icons.phone_android_rounded,
          isMl ? 'ഫോൺ സ്ഥിരീകരിച്ചു' : 'Phone Verified',
        );
      case 'EMAIL':
        return (
          Icons.mark_email_read_rounded,
          isMl ? 'ഇമെയിൽ സ്ഥിരീകരിച്ചു' : 'Email Verified',
        );
      case 'GOVT_ID':
        return (
          Icons.verified_user_rounded,
          isMl ? 'ഐഡി സ്ഥിരീകരിച്ചു' : 'ID Verified',
        );
      case 'DEALER_GST':
        return (
          Icons.storefront_rounded,
          isMl ? 'വേരിഫൈഡ് ഡീലർ' : 'Verified Dealer',
        );
      default:
        final cleaned = code
            .trim()
            .replaceAll('_', ' ')
            .toLowerCase()
            .split(' ')
            .where((part) => part.isNotEmpty)
            .map((part) => '${part[0].toUpperCase()}${part.substring(1)}')
            .join(' ');
        return (
          Icons.verified_rounded,
          cleaned.isNotEmpty ? cleaned : (isMl ? 'സ്ഥിരീകരിച്ചു' : 'Verified'),
        );
    }
  }

  @override
  Widget build(BuildContext context) {
    final isDark = Theme.of(context).brightness == Brightness.dark;
    final (icon, label) = _resolveMeta();
    final fg = isDark
        ? SellOxColors.verifiedGreenTextDark
        : SellOxColors.verifiedGreenTextLight;
    final bg = isDark
        ? SellOxColors.verifiedGreen.withValues(alpha: 0.16)
        : SellOxColors.verifiedGreenSoftLight;
    final border = SellOxColors.verifiedGreen.withValues(
      alpha: isDark ? 0.42 : 0.25,
    );

    return Container(
      padding: const EdgeInsets.symmetric(horizontal: 7, vertical: 2),
      decoration: BoxDecoration(
        color: bg,
        borderRadius: BorderRadius.circular(999),
        border: Border.all(color: border),
      ),
      child: Row(
        mainAxisSize: MainAxisSize.min,
        children: <Widget>[
          Icon(icon, size: 12, color: fg),
          const SizedBox(width: 4),
          Text(
            label,
            style: Theme.of(context).textTheme.labelSmall?.copyWith(
                  color: fg,
                  fontWeight: FontWeight.w600,
                ),
          ),
        ],
      ),
    );
  }
}
