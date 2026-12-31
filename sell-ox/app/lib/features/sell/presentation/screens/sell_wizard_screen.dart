import 'dart:async';
import 'dart:io';

import 'package:flutter/material.dart';
import 'package:flutter/services.dart';
import 'package:flutter_map/flutter_map.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';
import 'package:image_picker/image_picker.dart';
import 'package:latlong2/latlong.dart';
import 'package:sellox/core/ai/byo_ai_gate.dart';
import 'package:sellox/core/api/generated/enums.dart';
import 'package:sellox/core/api/generated/models.dart' as gen;
import 'package:sellox/core/auth/auth_state.dart';
import 'package:sellox/core/auth/auth_state_provider.dart';
import 'package:sellox/core/location/cached_tile_provider.dart';
import 'package:sellox/core/location/location_service.dart';
import 'package:sellox/core/mode/category_schema_provider.dart';
import 'package:sellox/core/mode/mode_config_provider.dart';
import 'package:sellox/core/review/review_prompt_service.dart';
import 'package:sellox/core/router/route_paths.dart';
import 'package:sellox/core/theme/sellox_colors.dart';
import 'package:sellox/core/theme/sellox_mode_theme_extension.dart';
import 'package:sellox/core/theme/sellox_typography.dart';
import 'package:sellox/core/utils/english_text.dart';
import 'package:sellox/core/utils/inr_formatter.dart';
import 'package:sellox/core/utils/unit_pricing.dart';
import 'package:sellox/core/widgets/sx_loading_mark.dart';
import 'package:sellox/core/widgets/sx_offline_banner.dart';
import 'package:sellox/core/widgets/sx_schema_form_field.dart';
import 'package:sellox/core/widgets/sx_toast.dart';
import 'package:sellox/features/sell/application/adaptive_video_compressor.dart';
import 'package:sellox/features/sell/application/sell_draft_controller.dart';
import 'package:sellox/features/sell/domain/mode_conflict_detector.dart';
import 'package:sellox/features/sell/domain/sell_models.dart';
import 'package:sellox/features/sell/presentation/sell_strings.dart';
import 'package:sellox/features/sell/presentation/widgets/sell_boundary_drawer.dart';
import 'package:sellox/features/sell/sell_p2_exports.dart';

/// 5-step schema-driven Sell / Edit Listing Wizard (`P1-APP-15`, `09 §1`).
class SellWizardScreen extends ConsumerStatefulWidget {
  const SellWizardScreen({
    super.key,
    this.draftId,
    this.initialModeKey,
    this.initialCategoryKey,
  });

  final String? draftId;
  final String? initialModeKey;
  final String? initialCategoryKey;

  @override
  ConsumerState<SellWizardScreen> createState() => _SellWizardScreenState();
}

class _SellWizardScreenState extends ConsumerState<SellWizardScreen> {
  late final String _effectiveDraftId;
  late final TextEditingController _titleController;
  late final TextEditingController _descController;
  late final TextEditingController _priceController;
  late final TextEditingController _perUnitPriceController;
  late final TextEditingController _inlineQuantityController;
  final TextEditingController _aiPromptController = TextEditingController();
  final TextEditingController _giveawayZeroController =
      TextEditingController(text: '0');
  late final FocusNode _priceFocusNode;
  late final FocusNode _perUnitPriceFocusNode;
  late final FocusNode _inlineQuantityFocusNode;
  final MapController _locationMapController = MapController();
  late final CachedTileProvider _locationTileProvider;
  LatLng? _lastRenderedPin;
  final ImagePicker _picker = ImagePicker();
  bool _initialized = false;
  VideoAttachmentDescriptor? _attachedVideo;
  VideoAttachmentValidationResult? _videoValidationError;
  final AdaptiveVideoCompressor _videoCompressor = AdaptiveVideoCompressor();
  bool _isCompressingVideo = false;
  double _videoCompressionProgress = 0;
  String? _videoCompressionTier;
  String? _videoCompressionSummary;
  bool _isVoiceDictating = false;
  bool? _voiceIsMlOverride;
  String? _dismissedModeConflictKey;
  String? _lastAppliedSchemaKey;

  @override
  void initState() {
    super.initState();
    _effectiveDraftId =
        widget.draftId ?? 'local_${DateTime.now().microsecondsSinceEpoch}';
    _titleController = TextEditingController();
    _descController = TextEditingController();
    _priceController = TextEditingController();
    _perUnitPriceController = TextEditingController();
    _inlineQuantityController = TextEditingController();
    _priceFocusNode = FocusNode();
    _perUnitPriceFocusNode = FocusNode();
    _inlineQuantityFocusNode = FocusNode();
    _locationTileProvider = CachedTileProvider();

    WidgetsBinding.instance.addPostFrameCallback((_) async {
      if (!mounted || _initialized) return;
      _initialized = true;
      final notifier =
          ref.read(sellDraftControllerProvider(_effectiveDraftId).notifier);
      if (widget.initialModeKey != null &&
          widget.initialModeKey!.isNotEmpty &&
          widget.initialModeKey != 'all') {
        notifier.selectMode(widget.initialModeKey!);
      }
      if (widget.initialCategoryKey != null &&
          widget.initialCategoryKey!.isNotEmpty) {
        notifier.selectCategory(widget.initialCategoryKey!);
      }
      await notifier.hydrate(serverListingId: widget.draftId);
      if (!mounted) return;
      if (widget.draftId == null) {
        unawaited(_autoSeedGpsForNewDraft());
      } else {
        _moveLocationMiniMapSafely(
          ref.read(sellDraftControllerProvider(_effectiveDraftId)).location.latLng,
        );
      }
    });
  }

  @override
  void dispose() {
    _locationMapController.dispose();
    _titleController.dispose();
    _descController.dispose();
    _priceController.dispose();
    _perUnitPriceController.dispose();
    _inlineQuantityController.dispose();
    _aiPromptController.dispose();
    _giveawayZeroController.dispose();
    _priceFocusNode.dispose();
    _perUnitPriceFocusNode.dispose();
    _inlineQuantityFocusNode.dispose();
    super.dispose();
  }

  void _syncIntController({
    required TextEditingController controller,
    required FocusNode focusNode,
    required int? targetValue,
  }) {
    final targetText = targetValue?.toString() ?? '';
    if (focusNode.hasFocus) {
      final currentParsed = int.tryParse(controller.text.trim());
      if (currentParsed == targetValue) {
        return;
      }
    }
    if (controller.text != targetText) {
      controller.value = TextEditingValue(
        text: targetText,
        selection: TextSelection.collapsed(offset: targetText.length),
      );
    }
  }

  void _syncDoubleController({
    required TextEditingController controller,
    required FocusNode focusNode,
    required double? targetValue,
  }) {
    final targetText = targetValue == null
        ? ''
        : ((targetValue - targetValue.roundToDouble()).abs() < 1e-6
            ? targetValue.round().toString()
            : targetValue
                .toStringAsFixed(2)
                .replaceFirst(RegExp(r'\.0+$'), '')
                .replaceFirst(RegExp(r'(\.\d*[1-9])0+$'), r'$1'));
    if (focusNode.hasFocus) {
      final raw = controller.text.trim();
      final currentParsed = double.tryParse(raw);
      if ((raw.isEmpty && targetValue == null) ||
          (currentParsed != null &&
              targetValue != null &&
              (currentParsed - targetValue).abs() < 1e-5)) {
        return;
      }
    }
    if (controller.text != targetText) {
      controller.value = TextEditingValue(
        text: targetText,
        selection: TextSelection.collapsed(offset: targetText.length),
      );
    }
  }

  void _moveLocationMiniMapSafely(LatLng target, {double zoom = 15}) {
    _lastRenderedPin = target;
    try {
      _locationMapController.move(target, zoom);
    } on Object {
      // Step 3 map is mounted only when viewing Step 3; initialCenter handles mount.
    }
  }

  Future<void> _autoSeedGpsForNewDraft() async {
    final locService = ref.read(locationServiceProvider);
    final res = await locService.acquireCurrentFix(
      requestPermissionIfDenied: true,
    );
    if (!mounted || res.source == LocationFixSource.technoparkDefault) {
      return;
    }
    final inferred = inferLocalityForPosition(res.position);
    final nextPoint = SellLocationPoint(
      lat: res.position.latitude,
      lng: res.position.longitude,
      localityLabel: res.localityLabel ?? inferred.localityLabel,
      district: inferred.district,
    );
    ref
        .read(sellDraftControllerProvider(_effectiveDraftId).notifier)
        .seedDefaultLocationIfUntouched(nextPoint);
    _moveLocationMiniMapSafely(res.position);
  }

  static const int _maxPhotosPerListing = 15;

  Future<void> _pickPhoto(ImageSource source) async {
    final isCamera = source == ImageSource.camera;
    final notifier =
        ref.read(sellDraftControllerProvider(_effectiveDraftId).notifier);
    final currentCount =
        ref.read(sellDraftControllerProvider(_effectiveDraftId)).mediaItems.length;
    final remaining = _maxPhotosPerListing - currentCount;
    if (remaining <= 0) {
      if (mounted) {
        SxToast.show(context, 'Maximum $_maxPhotosPerListing photos allowed per listing.');
      }
      return;
    }

    if (isCamera) {
      final picked = await _picker.pickImage(
        source: ImageSource.camera,
        maxWidth: 1600,
        maxHeight: 1600,
        imageQuality: 80,
      );
      if (picked == null || !mounted) return;
      final bytes = await picked.readAsBytes();
      if (!mounted) return;
      final mime = picked.name.toLowerCase().endsWith('.png')
          ? 'image/png'
          : 'image/jpeg';
      await notifier.addAndUploadMedia(
        bytes: bytes,
        fileName: picked.name,
        mimeType: mime,
        takenInApp: true,
        localPath: picked.path,
      );
      return;
    }

    final pickedList = await _picker.pickMultiImage(
      maxWidth: 1600,
      maxHeight: 1600,
      imageQuality: 80,
      limit: remaining,
    );
    if (pickedList.isEmpty || !mounted) return;

    final toUpload = pickedList.take(remaining).toList(growable: false);
    if (pickedList.length > remaining && mounted) {
      SxToast.show(
        context,
        'Added first $remaining photos (max $_maxPhotosPerListing per listing).',
      );
    }

    for (final picked in toUpload) {
      if (!mounted) return;
      final bytes = await picked.readAsBytes();
      if (!mounted) return;
      final mime = picked.name.toLowerCase().endsWith('.png')
          ? 'image/png'
          : 'image/jpeg';
      await notifier.addAndUploadMedia(
        bytes: bytes,
        fileName: picked.name,
        mimeType: mime,
        takenInApp: false,
        localPath: picked.path,
      );
    }
  }

  Future<void> _pickShortVideo() async {
    try {
      final picked = await _picker.pickVideo(
        source: ImageSource.gallery,
        maxDuration: const Duration(seconds: 30),
      );
      if (picked == null || !mounted) return;
      final rawBytes = await picked.length();
      final mediaInfo = await _videoCompressor.readMediaInfo(picked.path);
      final durationSec = ((mediaInfo?.duration ?? 0) / 1000.0) > 0
          ? (mediaInfo!.duration! / 1000.0)
          : 30.0;
      if (!mounted) return;

      final rawCandidate = VideoAttachmentDescriptor(
        fileName: picked.name,
        sizeBytes: rawBytes > 0 ? rawBytes : 1024 * 512,
        durationSeconds: durationSec,
        mimeType: picked.mimeType,
        localPath: picked.path,
      );
      final rawValidation = VideoAttachmentValidator.validate(
        rawCandidate,
        existingVideoCount: _attachedVideo != null ? 1 : 0,
        isRawPreCompression: true,
      );
      if (!rawValidation.isValid) {
        setState(() {
          _videoValidationError = rawValidation;
          _videoCompressionSummary = null;
        });
        return;
      }

      setState(() {
        _isCompressingVideo = true;
        _videoCompressionProgress = 0;
        _videoCompressionTier = '720p · 30 fps';
        _videoValidationError = null;
        _videoCompressionSummary = null;
      });

      final compressed = await _videoCompressor.compressAdaptive(
        inputPath: picked.path,
        originalBytes: rawCandidate.sizeBytes,
        durationSeconds: durationSec,
        width: mediaInfo?.width,
        height: mediaInfo?.height,
        onProgress: (progress, tierLabel) {
          if (!mounted) return;
          setState(() {
            _videoCompressionProgress = progress;
            _videoCompressionTier = tierLabel;
          });
        },
      );
      if (!mounted) return;

      final finalCandidate = VideoAttachmentDescriptor(
        fileName: picked.name,
        sizeBytes: compressed.compressedBytes,
        durationSeconds: compressed.durationSeconds,
        mimeType: 'video/mp4',
        localPath: compressed.filePath,
      );
      final finalValidation = VideoAttachmentValidator.validate(
        finalCandidate,
        existingVideoCount: _attachedVideo != null ? 1 : 0,
      );
      final origMb = (compressed.originalBytes / (1024 * 1024)).toStringAsFixed(1);
      final outMb = (compressed.compressedBytes / (1024 * 1024)).toStringAsFixed(1);
      final summary = compressed.wasSkipped
          ? 'Already optimized ($outMb MB · ready to upload)'
          : compressed.isExceptionBand
              ? 'Optimized: $origMb MB → $outMb MB (${compressed.tierLabel} · within 50 MB max)'
              : 'Optimized: $origMb MB → $outMb MB (${compressed.savedPercent}% smaller · ${compressed.tierLabel})';

      setState(() {
        _isCompressingVideo = false;
        if (finalValidation.isValid) {
          _attachedVideo = finalCandidate;
          _videoValidationError = null;
          _videoCompressionSummary = summary;
        } else {
          _videoValidationError = finalValidation;
          _videoCompressionSummary = null;
        }
      });
    } on StateError catch (err) {
      if (!mounted) return;
      setState(() {
        _isCompressingVideo = false;
        _videoValidationError = VideoAttachmentValidationResult(
          isValid: false,
          error: VideoValidationError.tooLarge,
          messageEn: err.message,
          messageMl: err.message,
        );
      });
    } on Object {
      if (!mounted) return;
      setState(() {
        _isCompressingVideo = false;
        _videoValidationError = const VideoAttachmentValidationResult(
          isValid: false,
          error: VideoValidationError.unsupportedFormat,
          messageEn: 'Video picker is unavailable on this device.',
          messageMl: 'ഈ ഉപകരണത്തിൽ വീഡിയോ തിരഞ്ഞെടുക്കാനാവില്ല.',
        );
      });
    }
  }

  void _applyAiSuggestion(
    AiDraftFieldSuggestion suggestion,
    SellDraftController notifier,
  ) {
    final key = suggestion.fieldKey;
    final val = suggestion.value;
    if (key == 'title') {
      notifier.setTitle(val.toString());
    } else if (key == 'description') {
      notifier.setDescription(val.toString());
    } else if (key == 'categoryKey') {
      final cat = val.toString();
      final dot = cat.indexOf('.');
      if (dot > 0) {
        notifier.selectMode(cat.substring(0, dot));
      }
      notifier.selectCategory(cat);
    } else if (key == 'modeKey') {
      notifier.selectMode(val.toString());
    } else if (key == 'listingType') {
      final raw = val.toString().toUpperCase();
      if (raw == 'SALE') {
        notifier.setListingType(ListingType.sale);
      } else if (raw == 'RENT') {
        notifier.setListingType(ListingType.rent);
      } else if (raw == 'GIVEAWAY') {
        notifier.setListingType(ListingType.giveaway);
      }
    } else if (key == 'condition') {
      final raw = val.toString().toUpperCase();
      final mapped = switch (raw) {
        'NEW' => ItemCondition.newItem,
        'LIKE_NEW' => ItemCondition.likeNew,
        'GOOD' => ItemCondition.good,
        'FAIR' => ItemCondition.fair,
        'FOR_PARTS' => ItemCondition.forParts,
        _ => null,
      };
      if (mapped != null) {
        notifier.setCondition(mapped);
      }
    } else if (key == 'price_per_unit_inr') {
      final parsed = val is num ? val.round() : int.tryParse(val.toString());
      if (parsed != null && parsed > 0) {
        notifier.setPerUnitPriceInr(parsed);
      }
    } else if (key == 'priceInr' || key == 'suggestedPriceInr') {
      final parsed = val is num ? val.round() : int.tryParse(val.toString());
      if (parsed != null && parsed >= 0) {
        notifier.setPriceInr(parsed);
      }
    } else {
      notifier.setAttribute(key, val);
    }
    ref.read(aiDraftControllerProvider.notifier).markAccepted(key);
  }

  void _applyAllAiSuggestions(
    Map<String, AiDraftFieldSuggestion> suggestions,
    SellDraftController notifier,
  ) {
    final beforeState = ref.read(sellDraftControllerProvider(_effectiveDraftId));
    final beforeMode = beforeState.modeKey;
    final suggestedCat = suggestions['categoryKey']?.value.toString() ?? '';
    final suggestedMode = suggestedCat.contains('.')
        ? suggestedCat.split('.').first
        : '';
    if (beforeState.isCategoryLocked &&
        suggestedMode.isNotEmpty &&
        suggestedMode != beforeMode) {
      SxToast.show(
        context,
        'Category is locked on published listings. Kept ${ModeConflictDetector.labelForMode(beforeMode)}.',
      );
    }

    // Apply in deterministic order:
    // 1. categoryKey/modeKey first so category change doesn't clear attributes/pricing
    // 2. listingType & condition
    // 3. title & description
    // 4. attributes (area_value, area_unit, brand, model, storage_gb, etc.)
    // 5. price_per_unit_inr (auto-computes total) or total priceInr last
    const priorityOrder = <String>[
      'modeKey',
      'categoryKey',
      'listingType',
      'condition',
      'title',
      'description',
    ];
    final applied = <String>{};
    for (final key in priorityOrder) {
      final s = suggestions[key];
      if (s != null) {
        _applyAiSuggestion(s, notifier);
        applied.add(key);
      }
    }
    for (final entry in suggestions.entries) {
      if (applied.contains(entry.key) ||
          entry.key == 'priceInr' ||
          entry.key == 'suggestedPriceInr' ||
          entry.key == 'price_per_unit_inr') {
        continue;
      }
      _applyAiSuggestion(entry.value, notifier);
      applied.add(entry.key);
    }
    final perUnit = suggestions['price_per_unit_inr'];
    final total = suggestions['priceInr'] ?? suggestions['suggestedPriceInr'];
    if (perUnit != null) {
      _applyAiSuggestion(perUnit, notifier);
    } else if (total != null) {
      _applyAiSuggestion(total, notifier);
    }
    ref.read(aiDraftControllerProvider.notifier).markAllAccepted();
    final afterMode =
        ref.read(sellDraftControllerProvider(_effectiveDraftId)).modeKey;
    if (afterMode != beforeMode) {
      SxToast.show(
        context,
        'Switched to ${ModeConflictDetector.labelForMode(afterMode)} & applied AI suggestions.',
      );
    } else {
      SxToast.show(context, 'AI suggestions applied to your listing.');
    }
  }

  Future<void> _handleVoiceDictationToggle(
    String localeId,
    SellDraftController notifier,
  ) async {
    if (_isVoiceDictating) {
      setState(() => _isVoiceDictating = false);
      return;
    }
    setState(() => _isVoiceDictating = true);
    final dictatingMl = localeId.startsWith('ml');
    final inputCtrl = TextEditingController();
    final transcript = await showModalBottomSheet<String>(
      context: context,
      isScrollControlled: true,
      useSafeArea: true,
      builder: (sheetCtx) {
        final ext = SellOxModeThemeExtension.of(sheetCtx);
        return Padding(
          padding: EdgeInsets.fromLTRB(
            SellOxSpacing.lg,
            SellOxSpacing.lg,
            SellOxSpacing.lg,
            MediaQuery.viewInsetsOf(sheetCtx).bottom + SellOxSpacing.lg,
          ),
          child: Column(
            mainAxisSize: MainAxisSize.min,
            crossAxisAlignment: CrossAxisAlignment.stretch,
            children: <Widget>[
              Text(
                dictatingMl
                    ? 'ശബ്ദം വഴി വിവരണം ($localeId)'
                    : 'Voice description ($localeId)',
                style: ext.typography.h2,
              ),
              const SizedBox(height: SellOxSpacing.sm),
              TextField(
                controller: inputCtrl,
                autofocus: true,
                maxLines: 3,
                decoration: InputDecoration(
                  hintText: dictatingMl
                      ? 'കീബോർഡ് മൈക്ക് ഉപയോഗിച്ച് വിവരണം പറയുക...'
                      : 'Use keyboard mic or type spoken highlights...',
                  border: const OutlineInputBorder(),
                ),
              ),
              const SizedBox(height: SellOxSpacing.md),
              FilledButton.icon(
                onPressed: () => Navigator.of(sheetCtx).pop(inputCtrl.text),
                icon: const Icon(Icons.check_rounded),
                label: Text(
                  dictatingMl ? 'വിവരണത്തിൽ ചേർക്കുക' : 'Append to description',
                ),
              ),
            ],
          ),
        );
      },
    );
    inputCtrl.dispose();
    if (!mounted) return;
    setState(() => _isVoiceDictating = false);
    if (transcript != null && transcript.trim().isNotEmpty) {
      final merged = VoiceDescriptionHelper.appendTranscript(
        _descController.text,
        transcript,
      );
      notifier.setDescription(merged);
    }
  }

  Future<void> _useCurrentGps() async {
    final locService = ref.read(locationServiceProvider);
    final res = await locService.acquireCurrentFix(
      requestPermissionIfDenied: true,
    );
    if (!mounted) return;
    if (res.source != LocationFixSource.gps &&
        res.failureReason != LocationFailureReason.none) {
      final isMl = Localizations.localeOf(context).languageCode == 'ml';
      ScaffoldMessenger.of(context)
        ..hideCurrentSnackBar()
        ..showSnackBar(
          SnackBar(
            content: Text(
              isMl
                  ? 'GPS സ്ഥാനം ലഭ്യമായില്ല — ഫോണിലെ ലൊക്കേഷൻ അനുമതി പരിശോധിക്കുക.'
                  : 'Could not read live GPS — please check Location permission/GPS.',
            ),
          ),
        );
      return;
    }
    final inferred = inferLocalityForPosition(res.position);
    ref
        .read(sellDraftControllerProvider(_effectiveDraftId).notifier)
        .setLocation(
          SellLocationPoint(
            lat: res.position.latitude,
            lng: res.position.longitude,
            localityLabel: res.localityLabel ?? inferred.localityLabel,
            district: inferred.district,
          ),
        );
    _moveLocationMiniMapSafely(res.position, zoom: 16);
  }

  Future<void> _confirmExit(SellStrings s) async {
    final choice = await showModalBottomSheet<String>(
      context: context,
      useSafeArea: true,
      builder: (ctx) {
        final ext = SellOxModeThemeExtension.of(ctx);
        return Padding(
          padding: const EdgeInsets.all(SellOxSpacing.lg),
          child: Column(
            mainAxisSize: MainAxisSize.min,
            crossAxisAlignment: CrossAxisAlignment.stretch,
            children: <Widget>[
              Text(
                s.exitConfirmTitle,
                textHeightBehavior: SellOxTypography.safeTextHeightBehavior,
                style: ext.typography.h2,
              ),
              const SizedBox(height: SellOxSpacing.md),
              FilledButton(
                onPressed: () => Navigator.of(ctx).pop('save'),
                style: FilledButton.styleFrom(
                  minimumSize: const Size.fromHeight(SellOxSpacing.touchMin),
                ),
                child: Text(s.saveAndExit),
              ),
              const SizedBox(height: SellOxSpacing.sm),
              OutlinedButton(
                onPressed: () => Navigator.of(ctx).pop('discard'),
                style: OutlinedButton.styleFrom(
                  minimumSize: const Size.fromHeight(SellOxSpacing.touchMin),
                  foregroundColor: SellOxColors.dangerRed,
                ),
                child: Text(s.discardDraft),
              ),
            ],
          ),
        );
      },
    );

    if (!mounted) return;
    final notifier =
        ref.read(sellDraftControllerProvider(_effectiveDraftId).notifier);
    if (choice == 'save') {
      await notifier.persistLocally();
      unawaited(notifier.flushPendingSync());
      if (mounted) context.pop();
    } else if (choice == 'discard') {
      unawaited(notifier.discardDraft());
      if (mounted) context.pop();
    }
  }

  @override
  Widget build(BuildContext context) {
    final locale = Localizations.localeOf(context);
    final isMl = locale.languageCode == 'ml';
    final s = SellStrings.of(isMl);
    final ext = SellOxModeThemeExtension.of(context);
    final auth = ref.watch(authStateProvider);

    // Enforce phoneVerified gate (`09 §1.2`, `P1-APP-15`).
    final isPhoneVerified =
        auth is AuthAuthenticated && auth.user.hasVerifiedPhone;
    if (auth is AuthAuthenticated && !isPhoneVerified) {
      return _PhoneVerificationGateScreen(
        strings: s,
        onVerifyTap: () => context.push(
          '${RoutePaths.meVerification}?requiredFor=sell&from=%2Fsell',
        ),
      );
    }

    final draft = ref.watch(sellDraftControllerProvider(_effectiveDraftId));
    final notifier =
        ref.read(sellDraftControllerProvider(_effectiveDraftId).notifier);

    final activeSchema = draft.categoryKey.isNotEmpty
        ? ref.watch(categorySchemaProvider(draft.categoryKey)).valueOrNull
        : null;
    if (activeSchema != null && activeSchema.categoryKey == draft.categoryKey) {
      final schemaSignature =
          '${activeSchema.categoryKey}:${activeSchema.schemaVersion}';
      if (_lastAppliedSchemaKey != schemaSignature) {
        _lastAppliedSchemaKey = schemaSignature;
        WidgetsBinding.instance.addPostFrameCallback((_) {
          if (!mounted) return;
          ref
              .read(sellDraftControllerProvider(_effectiveDraftId).notifier)
              .applyCategorySchema(activeSchema);
        });
      }
    } else if (draft.categoryKey.isEmpty) {
      _lastAppliedSchemaKey = null;
    }

    if (_titleController.text != draft.title) {
      _titleController.value = TextEditingValue(
        text: draft.title,
        selection: TextSelection.collapsed(offset: draft.title.length),
      );
    }
    if (_descController.text != draft.description) {
      _descController.value = TextEditingValue(
        text: draft.description,
        selection: TextSelection.collapsed(offset: draft.description.length),
      );
    }
    if (!draft.isGiveaway) {
      _syncIntController(
        controller: _priceController,
        focusNode: _priceFocusNode,
        targetValue: draft.priceInr,
      );
      _syncIntController(
        controller: _perUnitPriceController,
        focusNode: _perUnitPriceFocusNode,
        targetValue: draft.perUnitPriceInr,
      );
      final inlineAttrKey =
          draft.categoryKey.trim().toLowerCase() == 'commercial.wholesale_lot'
              ? 'lot_quantity'
              : 'area_value';
      final explicitQty =
          UnitPricingResolver.toPositiveDouble(draft.attributes[inlineAttrKey]);
      _syncDoubleController(
        controller: _inlineQuantityController,
        focusNode: _inlineQuantityFocusNode,
        targetValue: explicitQty,
      );
    }

    if (draft.isPublished) {
      return _PublishCelebrationView(
        draft: draft,
        strings: s,
        onDone: () => context.go(RoutePaths.meListings),
      );
    }

    final stepLabels = s.stepLabels;

    return PopScope(
      canPop: false,
      onPopInvokedWithResult: (didPop, _) {
        if (!didPop) {
          _confirmExit(s);
        }
      },
      child: Scaffold(
        appBar: AppBar(
          leading: IconButton(
            onPressed: () => _confirmExit(s),
            icon: const Icon(Icons.close_rounded),
          ),
          title: Text(
            draft.publicCode != null ? s.editTitle(draft.publicCode!) : s.title,
            textHeightBehavior: SellOxTypography.safeTextHeightBehavior,
          ),
          actions: <Widget>[
            TextButton(
              onPressed: draft.isSaving ? null : () => notifier.flushPendingSync(),
              style: TextButton.styleFrom(
                minimumSize: const Size(
                  SellOxSpacing.touchMin,
                  SellOxSpacing.touchMin,
                ),
              ),
              child: Text(s.saveDraft),
            ),
          ],
          bottom: PreferredSize(
            preferredSize: const Size.fromHeight(44),
            child: _WizardProgressBar(
              currentIndex: draft.currentStep.stepIndex,
              labels: stepLabels,
              onStepTap: (idx) => notifier.goToStep(SellWizardStep.fromIndex(idx)),
            ),
          ),
        ),
        body: Column(
          children: <Widget>[
            SxOfflineBanner(
              isOffline: draft.isOffline,
              customMessage: s.offlineSavedHint,
            ),
            if (draft.errorMessage != null)
              Container(
                width: double.infinity,
                color: SellOxColors.dangerRedSoftLight,
                padding: const EdgeInsets.symmetric(
                  horizontal: SellOxSpacing.md,
                  vertical: SellOxSpacing.sm,
                ),
                child: Text(
                  draft.errorMessage!,
                  textHeightBehavior: SellOxTypography.safeTextHeightBehavior,
                  style: ext.typography.bodySm.copyWith(
                    color: SellOxColors.dangerRedTextLight,
                  ),
                ),
              ),
            Expanded(
              child: draft.isLoading
                  ? const Center(child: SxLoadingMark())
                  : SingleChildScrollView(
                      padding: const EdgeInsets.all(SellOxSpacing.md),
                      child: switch (draft.currentStep) {
                        SellWizardStep.photos => _buildPhotosStep(
                            draft: draft,
                            notifier: notifier,
                            strings: s,
                            ext: ext,
                          ),
                        SellWizardStep.specs => _buildSpecsStep(
                            draft: draft,
                            notifier: notifier,
                            strings: s,
                            ext: ext,
                            locale: locale,
                          ),
                        SellWizardStep.location => _buildLocationStep(
                            draft: draft,
                            notifier: notifier,
                            strings: s,
                            ext: ext,
                          ),
                        SellWizardStep.price => _buildPriceStep(
                            draft: draft,
                            notifier: notifier,
                            strings: s,
                            ext: ext,
                            locale: locale,
                          ),
                        SellWizardStep.review => _buildReviewStep(
                            draft: draft,
                            strings: s,
                            ext: ext,
                            locale: locale,
                          ),
                      },
                    ),
            ),
          ],
        ),
        bottomNavigationBar: SafeArea(
          child: Container(
            padding: const EdgeInsets.all(SellOxSpacing.md),
            decoration: BoxDecoration(
              color: ext.surface,
              border: Border(top: BorderSide(color: ext.borderSubtle)),
            ),
            child: Row(
              children: <Widget>[
                if (draft.currentStep != SellWizardStep.photos) ...<Widget>[
                  OutlinedButton(
                    onPressed: notifier.previousStep,
                    style: OutlinedButton.styleFrom(
                      minimumSize: const Size(96, SellOxSpacing.touchMin),
                    ),
                    child: Text(s.back),
                  ),
                  const SizedBox(width: SellOxSpacing.sm),
                ],
                Expanded(
                  child: FilledButton(
                    onPressed: draft.currentStep == SellWizardStep.review
                        ? (draft.canPublish
                            ? () async {
                                final ok = await notifier.publish();
                                if (ok && mounted) {
                                  unawaited(maybeRequestReview(ref));
                                }
                              }
                            : null)
                        : notifier.nextStep,
                    style: FilledButton.styleFrom(
                      minimumSize: const Size.fromHeight(SellOxSpacing.touchMin),
                      backgroundColor: ext.ctaBg,
                      foregroundColor: ext.onPrimary,
                    ),
                    child: draft.isPublishing
                        ? const SizedBox(
                            width: 20,
                            height: 20,
                            child: CircularProgressIndicator(
                              strokeWidth: 2,
                              color: Colors.white,
                            ),
                          )
                        : Text(
                            draft.currentStep == SellWizardStep.review
                                ? (draft.status == ListingStatus.active
                                    ? s.saveChanges
                                    : s.publish)
                                : s.next,
                          ),
                  ),
                ),
              ],
            ),
          ),
        ),
      ),
    );
  }

  // ---------------------------------------------------------------------------
  // Step 1: Photos (camera takenInApp=true, gallery, drag reorder)
  // ---------------------------------------------------------------------------
  Widget _buildPhotosStep({
    required SellDraftState draft,
    required SellDraftController notifier,
    required SellStrings strings,
    required SellOxModeThemeExtension ext,
  }) {
    final aiState = ref.watch(aiDraftControllerProvider);
    final aiNotifier = ref.read(aiDraftControllerProvider.notifier);
    final serverMediaIds = draft.mediaItems
        .map((m) => m.mediaId)
        .whereType<String>()
        .where((id) => id.isNotEmpty)
        .toList(growable: false);

    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: <Widget>[
        Text(
          strings.photoHint,
          textHeightBehavior: SellOxTypography.safeTextHeightBehavior,
          style: ext.typography.bodySm.copyWith(color: ext.inkSecondary),
        ),
        const SizedBox(height: SellOxSpacing.md),
        Wrap(
          spacing: SellOxSpacing.sm,
          runSpacing: SellOxSpacing.xs,
          children: <Widget>[
            FilledButton.tonalIcon(
              onPressed: draft.mediaItems.length >= 15
                  ? null
                  : () => _pickPhoto(ImageSource.camera),
              style: FilledButton.styleFrom(
                minimumSize: const Size(140, SellOxSpacing.touchMin),
              ),
              icon: const Icon(Icons.camera_alt_rounded),
              label: Text(strings.addFromCamera),
            ),
            OutlinedButton.icon(
              onPressed: draft.mediaItems.length >= 15
                  ? null
                  : () => _pickPhoto(ImageSource.gallery),
              style: OutlinedButton.styleFrom(
                minimumSize: const Size(140, SellOxSpacing.touchMin),
              ),
              icon: const Icon(Icons.photo_library_rounded),
              label: Text(strings.addFromGallery),
            ),
          ],
        ),
        const SizedBox(height: SellOxSpacing.md),
        AiDraftCard(
          state: aiState,
          promptController: _aiPromptController,
          currentModeKey: draft.modeKey,
          isCategoryLocked: draft.isCategoryLocked,
          onAutoFill: () async {
            final ok = await ByoAiGate.ensureConfigured(
              context,
              ref,
              featureName: 'AI Photo Draft',
            );
            if (!ok || !mounted) return;
            final photos = await notifier.readPhotoBytesForAi();
            if (!mounted) return;

            final catalog = ref.read(modeConfigProvider);
            final allCategoryKeys = <String>[
              for (final mode in catalog.enabledModes)
                if (mode.key != 'all')
                  for (final cat in catalog.categoriesForMode(mode.key))
                    cat.key,
            ];

            final activeFieldKeys = <String>[];
            final activeCat = draft.categoryKey;
            if (activeCat.isNotEmpty) {
              final schema =
                  ref.read(categorySchemaProvider(activeCat)).valueOrNull;
              final rawFields = schema?.rawJson['fields'];
              if (rawFields is List<Object?>) {
                for (final raw in rawFields.whereType<Map<Object?, Object?>>()) {
                  final k = raw['key']?.toString();
                  if (k != null && k.isNotEmpty && k != 'area_sqft_normalized') {
                    activeFieldKeys.add(k);
                  }
                }
              }
            }

            unawaited(
              aiNotifier.requestAutoFill(
                mediaIds: serverMediaIds,
                photos: photos,
                userPrompt: _aiPromptController.text,
                modeKey: draft.modeKey,
                availableCategories: allCategoryKeys,
                activeCategoryFields: activeFieldKeys,
              ),
            );
          },
          onApplySuggestion: (suggestion) =>
              _applyAiSuggestion(suggestion, notifier),
          onApplyAll: () =>
              _applyAllAiSuggestions(aiState.suggestions, notifier),
          onContinueManually: aiNotifier.continueManually,
        ),
        const SizedBox(height: SellOxSpacing.md),
        ShortVideoSlot(
          attachedVideo: _attachedVideo,
          validationError: _videoValidationError,
          isCompressing: _isCompressingVideo,
          compressionProgress: _videoCompressionProgress,
          compressionTierLabel: _videoCompressionTier,
          compressionSummary: _videoCompressionSummary,
          onCancelCompression: () {
            unawaited(_videoCompressor.cancel());
            setState(() => _isCompressingVideo = false);
          },
          onPickVideo: _pickShortVideo,
          onRemoveVideo: () {
            unawaited(_videoCompressor.cleanupCache());
            setState(() {
              _attachedVideo = null;
              _videoValidationError = null;
              _videoCompressionSummary = null;
            });
          },
          youtubeUrl: (draft.attributes['external_video_url'] ??
                  draft.attributes['youtube_video_url'])
              ?.toString(),
          onYoutubeUrlChanged: (url) =>
              notifier.setAttribute('external_video_url', url),
        ),
        const SizedBox(height: SellOxSpacing.md),
        if (draft.mediaItems.isEmpty)
          Container(
            width: double.infinity,
            padding: const EdgeInsets.all(SellOxSpacing.xl),
            decoration: BoxDecoration(
              color: ext.surface,
              borderRadius: BorderRadius.circular(SellOxRadius.lg),
              border: Border.all(color: ext.borderSubtle),
            ),
            child: Column(
              children: <Widget>[
                Icon(
                  Icons.add_photo_alternate_outlined,
                  size: 40,
                  color: ext.inkMuted,
                ),
                const SizedBox(height: SellOxSpacing.sm),
                Text(
                  strings.photoHint,
                  textAlign: TextAlign.center,
                  style: ext.typography.bodySm.copyWith(color: ext.inkMuted),
                ),
              ],
            ),
          )
        else
          ReorderableListView.builder(
            shrinkWrap: true,
            physics: const NeverScrollableScrollPhysics(),
            itemCount: draft.mediaItems.length,
            onReorder: notifier.reorderMedia,
            itemBuilder: (ctx, index) {
              final item = draft.mediaItems[index];
              final isCover = index == 0;
              return Card(
                key: ValueKey<String>(item.localAssetId),
                margin: const EdgeInsets.only(bottom: SellOxSpacing.sm),
                child: ListTile(
                  minVerticalPadding: SellOxSpacing.sm,
                  leading: ClipRRect(
                    borderRadius: BorderRadius.circular(SellOxRadius.sm),
                    child: SizedBox(
                      width: 56,
                      height: 56,
                      child: item.localPath != null
                          ? Image.file(File(item.localPath!), fit: BoxFit.cover)
                          : (item.remoteUrl != null
                              ? Image.network(item.remoteUrl!, fit: BoxFit.cover)
                              : ColoredBox(
                                  color: ext.surface,
                                  child: const Icon(Icons.image_rounded),
                                )),
                    ),
                  ),
                  title: Wrap(
                    spacing: SellOxSpacing.xs,
                    runSpacing: 4,
                    children: <Widget>[
                      if (isCover)
                        Chip(
                          label: Text(strings.coverBadge),
                          visualDensity: VisualDensity.compact,
                          backgroundColor: ext.primarySoft,
                        ),
                      if (item.takenInApp)
                        Chip(
                          label: Text(strings.inAppBadge),
                          visualDensity: VisualDensity.compact,
                        ),
                    ],
                  ),
                  subtitle: switch (item.status) {
                    SellMediaItemStatus.uploading => LinearProgressIndicator(
                        value: item.progress > 0 ? item.progress : null,
                      ),
                    SellMediaItemStatus.processing => Text(strings.processingBadge),
                    SellMediaItemStatus.queued => Text(
                        draft.hasCategory
                            ? strings.waitingToUpload
                            : strings.waitingForCategory,
                      ),
                    SellMediaItemStatus.failed => Text(
                        item.errorMessage ?? strings.failedBadge,
                        maxLines: 2,
                        overflow: TextOverflow.ellipsis,
                        style: const TextStyle(color: SellOxColors.dangerRed),
                      ),
                    _ => Text(item.fileName),
                  },
                  trailing: Row(
                    mainAxisSize: MainAxisSize.min,
                    children: <Widget>[
                      if (item.status == SellMediaItemStatus.failed)
                        IconButton(
                          tooltip: strings.retryUpload,
                          onPressed: () => notifier.retryMedia(item.localAssetId),
                          icon: const Icon(Icons.refresh_rounded),
                        ),
                      IconButton(
                        onPressed: () => notifier.removeMedia(item.localAssetId),
                        icon: const Icon(Icons.delete_outline_rounded),
                      ),
                      const Icon(Icons.drag_handle_rounded),
                    ],
                  ),
                ),
              );
            },
          ),
      ],
    );
  }

  // ---------------------------------------------------------------------------
  // Step 2: Mode / Category picker & Dynamic Schema Fields
  // ---------------------------------------------------------------------------
  Widget _buildSpecsStep({
    required SellDraftState draft,
    required SellDraftController notifier,
    required SellStrings strings,
    required SellOxModeThemeExtension ext,
    required Locale locale,
  }) {
    final catalog = ref.watch(modeConfigProvider);
    final availableCategories = draft.needsConcreteMode
        ? const <CategorySummary>[]
        : catalog.categoriesForMode(draft.modeKey);
    final schemaAsync = draft.categoryKey.isNotEmpty
        ? ref.watch(categorySchemaProvider(draft.categoryKey))
        : null;
    final activeSchema = schemaAsync?.valueOrNull;

    final concreteModeKeys = catalog.enabledModes
        .where((m) => m.key != 'all' && !m.isVirtual)
        .map((m) => m.key)
        .toList(growable: false);
    final selectableModeKeys =
        concreteModeKeys.isNotEmpty ? concreteModeKeys : kConcreteSellModes;

    final schemaAllowedTypes = <ListingType>{
      if (activeSchema != null)
        for (final rawType in activeSchema.allowedListingTypes)
          if (!ListingType.fromJson(rawType).isUnknown)
            ListingType.fromJson(rawType),
    }.toList(growable: false);
    final effectiveListingTypes = schemaAllowedTypes.isNotEmpty
        ? schemaAllowedTypes
        : <ListingType>[
            ListingType.sale,
            if (draft.isRealEstate) ListingType.rent,
            ListingType.giveaway,
          ];

    final modeConflict = draft.isCategoryLocked
        ? null
        : ModeConflictDetector.detectMismatch(
            currentModeKey: draft.modeKey,
            title: draft.title,
            description: draft.description,
          );
    final conflictKey = modeConflict == null
        ? null
        : '${draft.modeKey}->${modeConflict.suggestedModeKey}';
    final showConflictBanner =
        modeConflict != null && conflictKey != _dismissedModeConflictKey;

    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: <Widget>[
        if (showConflictBanner) ...<Widget>[
          Container(
            width: double.infinity,
            padding: const EdgeInsets.all(SellOxSpacing.md),
            decoration: BoxDecoration(
              color: SellOxColors.cautionAmber.withValues(alpha: 0.14),
              borderRadius: BorderRadius.circular(SellOxRadius.md),
              border: Border.all(
                color: SellOxColors.cautionAmber.withValues(alpha: 0.65),
              ),
            ),
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: <Widget>[
                Row(
                  children: <Widget>[
                    const Icon(
                      Icons.swap_horiz_rounded,
                      size: 20,
                      color: SellOxColors.cautionAmber,
                    ),
                    const SizedBox(width: SellOxSpacing.xs),
                    Expanded(
                      child: Text(
                        locale.languageCode == 'ml'
                            ? 'ഇത് ${modeConflict.suggestedModeLabel} വിഭാഗത്തിലാണെന്ന് തോന്നുന്നു.'
                            : 'This looks like ${modeConflict.suggestedModeLabel} instead of ${ModeConflictDetector.labelForMode(draft.modeKey)}.',
                        style: ext.typography.bodySm.copyWith(
                          fontWeight: FontWeight.w600,
                        ),
                      ),
                    ),
                  ],
                ),
                const SizedBox(height: SellOxSpacing.sm),
                Wrap(
                  spacing: SellOxSpacing.sm,
                  runSpacing: SellOxSpacing.xs,
                  children: <Widget>[
                    FilledButton.tonalIcon(
                      onPressed: () {
                        notifier.selectMode(modeConflict.suggestedModeKey);
                        notifier
                            .selectCategory(modeConflict.suggestedCategoryKey);
                        setState(() => _dismissedModeConflictKey = null);
                        SxToast.show(
                          context,
                          'Switched to ${modeConflict.suggestedModeLabel}.',
                        );
                      },
                      icon: const Icon(Icons.swap_horiz_rounded, size: 16),
                      label: Text(
                        locale.languageCode == 'ml'
                            ? '${modeConflict.suggestedModeLabel}-ലേക്ക് മാറുക'
                            : 'Switch to ${modeConflict.suggestedModeLabel}',
                      ),
                    ),
                    TextButton(
                      onPressed: () =>
                          setState(() => _dismissedModeConflictKey = conflictKey),
                      child: Text(
                        locale.languageCode == 'ml' ? 'വേണ്ട' : 'Keep current',
                      ),
                    ),
                  ],
                ),
              ],
            ),
          ),
          const SizedBox(height: SellOxSpacing.md),
        ],
        // Concrete mode picker (required when entering from `all`).
        Text(strings.pickModeTitle, style: ext.typography.title),
        const SizedBox(height: SellOxSpacing.xs),
        Wrap(
          spacing: SellOxSpacing.sm,
          runSpacing: SellOxSpacing.xs,
          children: <Widget>[
            for (final modeKey in selectableModeKeys)
              ChoiceChip(
                label: Text(
                  catalog
                      .modes
                      .where((m) => m.key == modeKey)
                      .map((m) => m.localizedName(locale))
                      .firstOrNull ?? modeKey,
                ),
                selected: draft.modeKey == modeKey,
                onSelected: draft.isCategoryLocked
                    ? null
                    : (_) => notifier.selectMode(modeKey),
              ),
          ],
        ),
        if (availableCategories.isNotEmpty) ...<Widget>[
          const SizedBox(height: SellOxSpacing.md),
          Text(strings.pickCategoryTitle, style: ext.typography.title),
          const SizedBox(height: SellOxSpacing.xs),
          Wrap(
            spacing: SellOxSpacing.sm,
            runSpacing: SellOxSpacing.xs,
            children: <Widget>[
              for (final cat in availableCategories)
                ChoiceChip(
                  label: Text(cat.localizedName(locale)),
                  selected: draft.categoryKey == cat.key,
                  onSelected: draft.isCategoryLocked
                      ? null
                      : (_) => notifier.selectCategory(cat.key),
                ),
            ],
          ),
        ],
        const SizedBox(height: SellOxSpacing.md),
        Text(strings.listingTypeLabel, style: ext.typography.title),
        const SizedBox(height: SellOxSpacing.xs),
        Wrap(
          spacing: SellOxSpacing.sm,
          children: <Widget>[
            for (final type in effectiveListingTypes)
              ChoiceChip(
                label: Text(
                  switch (type) {
                    ListingType.sale => strings.typeSale,
                    ListingType.rent => strings.typeRent,
                    ListingType.giveaway => strings.typeGiveaway,
                    ListingType.unknown => type.wireValue,
                  },
                ),
                selected: draft.listingType == type,
                onSelected: (_) => notifier.setListingType(type),
              ),
          ],
        ),
        if (!draft.isRealEstate) ...<Widget>[
          const SizedBox(height: SellOxSpacing.md),
          Text(strings.conditionLabel, style: ext.typography.title),
          const SizedBox(height: SellOxSpacing.xs),
          Wrap(
            spacing: SellOxSpacing.sm,
            runSpacing: SellOxSpacing.xs,
            children: <Widget>[
              for (final cond in const <ItemCondition>[
                ItemCondition.newItem,
                ItemCondition.likeNew,
                ItemCondition.good,
                ItemCondition.fair,
                ItemCondition.forParts,
              ])
                ChoiceChip(
                  label: Text(cond.wireValue.replaceAll('_', ' ')),
                  selected: draft.condition == cond,
                  onSelected: (sel) =>
                      notifier.setCondition(sel ? cond : null),
                ),
            ],
          ),
        ],
        const SizedBox(height: SellOxSpacing.md),
        TextField(
          controller: _titleController,
          decoration: InputDecoration(
            labelText: strings.titleLabel,
            hintText: strings.titleHint,
            border: const OutlineInputBorder(),
            errorText: containsNonEnglishScript(draft.title)
                ? (locale.languageCode == 'ml'
                    ? kEnglishOnlyMessageMl
                    : kEnglishOnlyMessage)
                : null,
            errorMaxLines: 3,
          ),
          onChanged: notifier.setTitle,
        ),
        const SizedBox(height: SellOxSpacing.md),
        TextField(
          controller: _descController,
          maxLines: 3,
          decoration: InputDecoration(
            labelText: strings.descriptionLabel,
            hintText: strings.descriptionHint,
            border: const OutlineInputBorder(),
            errorText: containsNonEnglishScript(draft.description)
                ? (locale.languageCode == 'ml'
                    ? kEnglishOnlyMessageMl
                    : kEnglishOnlyMessage)
                : null,
            errorMaxLines: 3,
          ),
          onChanged: notifier.setDescription,
        ),
        const SizedBox(height: SellOxSpacing.sm),
        VoiceDescriptionButton(
          isListening: _isVoiceDictating,
          isMl: _voiceIsMlOverride ?? (locale.languageCode == 'ml'),
          onLocaleChanged: (val) => setState(() => _voiceIsMlOverride = val),
          onToggle: (localeId) =>
              unawaited(_handleVoiceDictationToggle(localeId, notifier)),
        ),
        if (schemaAsync != null) ...<Widget>[
          const SizedBox(height: SellOxSpacing.lg),
          schemaAsync.when(
            loading: () => const Center(child: SxLoadingMark()),
            error: (_, __) => const SizedBox.shrink(),
            data: (schema) {
              final rawFields = schema.rawJson['fields'];
              if (rawFields is! List<Object?>) {
                return const SizedBox.shrink();
              }
              return Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: <Widget>[
                  for (final raw in rawFields.whereType<Map<Object?, Object?>>())
                    Builder(
                      builder: (_) {
                        final fieldDef = gen.CategoryFieldDef.fromJson(
                          Map<String, Object?>.from(raw),
                        );
                        // Derived index field auto-computed from Area + Area Unit.
                        if (fieldDef.key == 'area_sqft_normalized') {
                          final sqft = UnitPricingResolver.toPositiveDouble(
                            draft.attributes['area_sqft_normalized'],
                          );
                          if (sqft == null || sqft <= 0) {
                            return const SizedBox.shrink();
                          }
                          final formatted = sqft.round().toString().replaceAllMapped(
                                RegExp(r'\B(?=(\d{3})+(?!\d))'),
                                (_) => ',',
                              );
                          return Padding(
                            padding: const EdgeInsets.only(
                              bottom: SellOxSpacing.md,
                            ),
                            child: Row(
                              children: <Widget>[
                                Icon(
                                  Icons.auto_fix_high_rounded,
                                  size: 14,
                                  color: ext.inkMuted,
                                ),
                                const SizedBox(width: 6),
                                Text(
                                  locale.languageCode == 'ml'
                                      ? 'ഓട്ടോ കണക്കുകൂട്ടൽ: $formatted sq.ft'
                                      : 'Auto-calculated: $formatted sq.ft',
                                  style: ext.typography.caption.copyWith(
                                    color: ext.inkSecondary,
                                  ),
                                ),
                              ],
                            ),
                          );
                        }
                        return Padding(
                          padding: const EdgeInsets.only(
                            bottom: SellOxSpacing.md,
                          ),
                          child: SxSchemaFormField(
                            field: fieldDef,
                            value: draft.attributes[fieldDef.key],
                            allValues: draft.attributes,
                            listingType: draft.listingType,
                            errorText: draft.fieldErrors[fieldDef.key],
                            locale: locale,
                            onChanged: (val) =>
                                notifier.setAttribute(fieldDef.key, val),
                          ),
                        );
                      },
                    ),
                ],
              );
            },
          ),
        ],
      ],
    );
  }

  // ---------------------------------------------------------------------------
  // Step 3: Location pin, Service Area Guard, Privacy & Boundary Drawer
  // ---------------------------------------------------------------------------
  Widget _buildLocationStep({
    required SellDraftState draft,
    required SellDraftController notifier,
    required SellStrings strings,
    required SellOxModeThemeExtension ext,
  }) {
    final activeSchema = draft.categoryKey.isNotEmpty
        ? ref.watch(categorySchemaProvider(draft.categoryKey)).valueOrNull
        : null;
    final supportsBoundary = activeSchema == null
        ? true
        : (activeSchema.rawJson['supportsBoundary'] is bool
            ? activeSchema.rawJson['supportsBoundary']! as bool
            : activeSchema.supportsBoundary);
    final pin = draft.location.latLng;
    final prevPin = _lastRenderedPin;
    if (prevPin != null &&
        ((prevPin.latitude - pin.latitude).abs() > 1e-6 ||
            (prevPin.longitude - pin.longitude).abs() > 1e-6)) {
      WidgetsBinding.instance.addPostFrameCallback((_) {
        if (mounted) {
          _moveLocationMiniMapSafely(pin);
        }
      });
    } else {
      _lastRenderedPin = pin;
    }

    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: <Widget>[
        ClipRRect(
          borderRadius: BorderRadius.circular(SellOxRadius.lg),
          child: SizedBox(
            height: 200,
            child: FlutterMap(
              mapController: _locationMapController,
              options: MapOptions(
                initialCenter: pin,
                initialZoom: 15,
                onTap: (_, pt) {
                  final inferred = inferLocalityForPosition(pt);
                  final candidate = draft.location.copyWith(
                    lat: pt.latitude,
                    lng: pt.longitude,
                    localityLabel: inferred.localityLabel,
                    district: inferred.district,
                  );
                  if (!draft.isRealEstate && draft.privacyRadiusM > 0) {
                    notifier.setShiftedLocation(candidate);
                  } else {
                    notifier.setLocation(candidate);
                  }
                },
              ),
              children: <Widget>[
                TileLayer(
                  urlTemplate: 'https://tile.openstreetmap.org/{z}/{x}/{y}.png',
                  userAgentPackageName: 'app.sellox.android',
                  tileProvider: _locationTileProvider,
                ),
                MarkerLayer(
                  markers: <Marker>[
                    Marker(
                      point: pin,
                      width: 36,
                      height: 36,
                      child: Icon(
                        Icons.location_pin,
                        size: 36,
                        color: ext.primary,
                      ),
                    ),
                  ],
                ),
              ],
            ),
          ),
        ),
        const SizedBox(height: SellOxSpacing.sm),
        Row(
          children: <Widget>[
            Expanded(
              child: Text(
                draft.location.localityLabel,
                style: ext.typography.body,
              ),
            ),
            TextButton.icon(
              onPressed: _useCurrentGps,
              style: TextButton.styleFrom(
                minimumSize: const Size(
                  SellOxSpacing.touchMin,
                  SellOxSpacing.touchMin,
                ),
              ),
              icon: const Icon(Icons.my_location_rounded, size: 18),
              label: Text(strings.useGps),
            ),
          ],
        ),
        if (!draft.isInServiceArea) ...<Widget>[
          const SizedBox(height: SellOxSpacing.sm),
          Container(
            width: double.infinity,
            padding: const EdgeInsets.all(SellOxSpacing.sm),
            decoration: BoxDecoration(
              color: SellOxColors.dangerRedSoftLight,
              borderRadius: BorderRadius.circular(SellOxRadius.md),
            ),
            child: Text(
              strings.outsideServiceArea,
              style: ext.typography.bodySm.copyWith(
                color: SellOxColors.dangerRedTextLight,
              ),
            ),
          ),
        ],
        const SizedBox(height: SellOxSpacing.md),
        Text(strings.privacyLabel, style: ext.typography.title),
        const SizedBox(height: SellOxSpacing.xs),
        RadioGroup<LocationPrecision>(
          groupValue: draft.locationPrecision,
          onChanged: (val) {
            if (val != null) notifier.setLocationPrecision(val);
          },
          child: Column(
            children: <Widget>[
              RadioListTile<LocationPrecision>(
                value: LocationPrecision.approximate,
                title: Text(strings.precisionApproximate),
                subtitle: Text(strings.precisionApproximateDesc),
              ),
              RadioListTile<LocationPrecision>(
                value: LocationPrecision.exact,
                title: Text(strings.precisionExact),
              ),
            ],
          ),
        ),
        if (draft.locationPrecision == LocationPrecision.exact)
          Container(
            width: double.infinity,
            margin: const EdgeInsets.only(bottom: SellOxSpacing.md),
            padding: const EdgeInsets.all(SellOxSpacing.sm),
            decoration: BoxDecoration(
              color: SellOxColors.cautionAmberSoftLight,
              borderRadius: BorderRadius.circular(SellOxRadius.md),
            ),
            child: Text(
              strings.precisionExactWarning,
              style: ext.typography.bodySm.copyWith(
                color: SellOxColors.cautionAmberTextLight,
              ),
            ),
          ),
        if (!draft.isRealEstate) ...<Widget>[
          const SizedBox(height: SellOxSpacing.md),
          Builder(
            builder: (privacyCtx) {
              final isMl = Localizations.localeOf(privacyCtx).languageCode == 'ml';
              return Container(
            padding: const EdgeInsets.all(SellOxSpacing.md),
            decoration: BoxDecoration(
              color: ext.surfaceMuted,
              borderRadius: BorderRadius.circular(SellOxRadius.md),
              border: Border.all(color: ext.borderSubtle),
            ),
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: <Widget>[
                Row(
                  children: <Widget>[
                    Icon(Icons.shield_outlined, size: 18, color: ext.primary),
                    const SizedBox(width: SellOxSpacing.xs),
                    Expanded(
                      child: Text(
                        isMl
                            ? 'സ്വകാര്യതയ്ക്കായി ലൊക്കേഷൻ മാറ്റുക (3 കി.മീ വരെ)'
                            : 'Privacy location shift (up to 3 km)',
                        style: ext.typography.title,
                      ),
                    ),
                  ],
                ),
                const SizedBox(height: SellOxSpacing.xs),
                Text(
                  isMl
                      ? 'വീടിന്റെ കൃത്യമായ വിലാസം മറയ്ക്കാൻ അടുത്തുള്ള പൊതു സ്ഥലത്തേക്ക് (3 കി.മീ വരെ) പിൻ മാറ്റാം.'
                      : 'Hide your exact home by shifting the public pin up to 3 km to a nearby area. Your true anchor is never saved or shown to buyers.',
                  style: ext.typography.bodySm.copyWith(color: ext.inkSecondary),
                ),
                const SizedBox(height: SellOxSpacing.sm),
                Wrap(
                  spacing: SellOxSpacing.xs,
                  runSpacing: SellOxSpacing.xs,
                  children: <(int, String)>[
                    (0, isMl ? 'സാധാരണം (250–600m)' : 'Standard (250–600m)'),
                    (1000, isMl ? '1 കി.മീ വരെ' : 'Within 1 km'),
                    (3000, isMl ? '3 കി.മീ വരെ' : 'Within 3 km'),
                  ].map((option) {
                    final (radiusM, label) = option;
                    return ChoiceChip(
                      label: Text(label),
                      selected: draft.privacyRadiusM == radiusM,
                      selectedColor: ext.primarySoft,
                      onSelected: (_) => notifier.setPrivacyRadius(radiusM),
                    );
                  }).toList(growable: false),
                ),
                if (draft.privacyRadiusM > 0) ...<Widget>[
                  const SizedBox(height: SellOxSpacing.sm),
                  Text(
                    isMl
                        ? 'പരമാവധി പരിധി: ${(draft.privacyRadiusM / 1000).toStringAsFixed(0)} കി.മീ · നിലവിലെ മാറ്റം: ${(draft.privacyOffsetMeters / 1000).toStringAsFixed(2)} കി.മീ'
                        : 'Max radius: ${(draft.privacyRadiusM / 1000).toStringAsFixed(0)} km · Current shift: ${(draft.privacyOffsetMeters / 1000).toStringAsFixed(2)} km',
                    style: ext.typography.caption.copyWith(
                      color: ext.inkSecondary,
                      fontWeight: FontWeight.w600,
                    ),
                  ),
                ],
              ],
            ),
              );
            },
          ),
        ],
        if (draft.isRealEstate && supportsBoundary) ...<Widget>[
          const SizedBox(height: SellOxSpacing.md),
          SellBoundaryDrawer(
            center: draft.location.latLng,
            vertices: draft.boundaryVertices,
            precision: draft.locationPrecision,
            summary: draft.boundarySummary,
            errorText: draft.boundaryError,
            onAddVertex: (pt) => notifier.addBoundaryVertex(pt),
            onUndo: notifier.undoBoundaryVertex,
            onClear: notifier.clearBoundary,
            onApplyArea: () => notifier.applyBoundaryAreaToAttributes(),
            onRecenterToMyLocation: _useCurrentGps,
          ),
        ],
      ],
    );
  }

  // ---------------------------------------------------------------------------
  // Step 4: Price (unit vs single-item pricing, Giveaway lock, missing-zero warning)
  // ---------------------------------------------------------------------------
  Widget _buildPriceStep({
    required SellDraftState draft,
    required SellDraftController notifier,
    required SellStrings strings,
    required SellOxModeThemeExtension ext,
    required Locale locale,
  }) {
    final isMl = locale.languageCode == 'ml';
    final catKey = draft.categoryKey.trim().toLowerCase();
    final kind = draft.pricingKind;

    if (draft.isGiveaway) {
      return Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: <Widget>[
          TextField(
            enabled: false,
            controller: _giveawayZeroController,
            style: ext.typography.h2.copyWith(
              fontFeatures: const <FontFeature>[FontFeature.tabularFigures()],
            ),
            decoration: InputDecoration(
              prefixText: '₹ ',
              labelText: strings.itemPriceLabel,
              border: const OutlineInputBorder(),
              helperText: strings.freeGiveawayNote,
            ),
          ),
          const SizedBox(height: SellOxSpacing.md),
          SwitchListTile(
            value: draft.openToExchange,
            onChanged: notifier.setOpenToExchange,
            title: Text(strings.exchangeLabel),
          ),
        ],
      );
    }

    final formattedCompactTotal =
        (draft.priceInr != null && draft.priceInr! > 0)
            ? InrFormatter.formatCompact(
                draft.priceInr!,
                locale: locale,
                isRent: draft.listingType == ListingType.rent,
              )
            : null;

    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: <Widget>[
        if (kind == CategoryPricingKind.primaryUnit)
          _buildPrimaryUnitPriceSection(
            draft: draft,
            notifier: notifier,
            strings: strings,
            ext: ext,
            locale: locale,
            isMl: isMl,
            isWholesaleLot: catKey == 'commercial.wholesale_lot',
          )
        else if (kind == CategoryPricingKind.areaRate)
          _buildAreaRatePriceSection(
            draft: draft,
            notifier: notifier,
            strings: strings,
            ext: ext,
            locale: locale,
            isMl: isMl,
            formattedCompactTotal: formattedCompactTotal,
          )
        else
          TextField(
            key: const ValueKey<String>('sell_single_item_price_input'),
            controller: _priceController,
            focusNode: _priceFocusNode,
            keyboardType: TextInputType.number,
            inputFormatters: <TextInputFormatter>[
              FilteringTextInputFormatter.digitsOnly,
            ],
            style: ext.typography.h2.copyWith(
              fontFeatures: const <FontFeature>[FontFeature.tabularFigures()],
            ),
            decoration: InputDecoration(
              prefixText: '₹ ',
              labelText: draft.listingType == ListingType.rent
                  ? strings.monthlyRentLabel
                  : strings.itemPriceLabel,
              border: const OutlineInputBorder(),
              helperText: draft.listingType == ListingType.rent
                  ? formattedCompactTotal
                  : (formattedCompactTotal != null
                      ? '$formattedCompactTotal · ${strings.itemPriceHelper}'
                      : strings.itemPriceHelper),
            ),
            onChanged: (raw) => notifier.setPriceInr(int.tryParse(raw.trim())),
          ),
        if (draft.showsMissingZeroWarning) ...<Widget>[
          const SizedBox(height: SellOxSpacing.sm),
          Container(
            width: double.infinity,
            padding: const EdgeInsets.all(SellOxSpacing.sm),
            decoration: BoxDecoration(
              color: SellOxColors.cautionAmberSoftLight,
              borderRadius: BorderRadius.circular(SellOxRadius.md),
            ),
            child: Text(
              strings.missingZeroWarning,
              style: ext.typography.bodySm.copyWith(
                color: SellOxColors.cautionAmberTextLight,
              ),
            ),
          ),
        ],
        const SizedBox(height: SellOxSpacing.md),
        SwitchListTile(
          value: draft.negotiable,
          onChanged: notifier.setNegotiable,
          title: Text(strings.negotiableLabel),
        ),
        SwitchListTile(
          value: draft.openToExchange,
          onChanged: notifier.setOpenToExchange,
          title: Text(strings.exchangeLabel),
        ),
      ],
    );
  }

  Widget _buildPrimaryUnitPriceSection({
    required SellDraftState draft,
    required SellDraftController notifier,
    required SellStrings strings,
    required SellOxModeThemeExtension ext,
    required Locale locale,
    required bool isMl,
    required bool isWholesaleLot,
  }) {
    final basis = draft.pricingBasis;
    final unit = draft.effectivePriceUnit;
    final unitTitle = UnitPricingResolver.unitTitleLabel(unit, isMl: isMl);
    final qty = draft.effectiveUnitQuantity;
    final perUnitVal = draft.perUnitPriceInr;
    final totalVal = draft.priceInr;
    final resolved = draft.resolvedUnitPrice(locale: locale);

    final unitMeta = isWholesaleLot
        ? UnitPricingResolver.normalizeLotUnitLabels(
            draft.attributes['lot_unit'] ?? 'unit',
          )
        : UnitPricingResolver.normalizeAreaUnitLabels(
            draft.attributes['area_unit'] ?? 'cents',
          );

    final currentUnitDropdownValue = isWholesaleLot
        ? (UnitPricingResolver.lotUnitOptions.contains(unitMeta.singular)
            ? unitMeta.singular
            : 'unit')
        : switch (unitMeta.singular) {
            'acre' => 'acres',
            'sqft' => 'sqft',
            'sqm' => 'sqm',
            _ => 'cents',
          };

    final explicitArea =
        UnitPricingResolver.toPositiveDouble(draft.attributes['area_value']);
    final drawnCents = draft.boundarySummary.isValid
        ? double.parse(draft.boundarySummary.cents.toStringAsFixed(2))
        : null;
    final showDrawnAreaChip = !isWholesaleLot &&
        drawnCents != null &&
        drawnCents > 0 &&
        (explicitArea == null ||
            (explicitArea - drawnCents).abs() >= 0.01 ||
            unitMeta.singular != 'cent');

    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: <Widget>[
        SizedBox(
          width: double.infinity,
          child: SegmentedButton<PricingInputBasis>(
            key: const ValueKey<String>('sell_pricing_basis_toggle'),
            segments: <ButtonSegment<PricingInputBasis>>[
              ButtonSegment<PricingInputBasis>(
                value: PricingInputBasis.perUnit,
                icon: const Icon(Icons.straighten_rounded, size: 18),
                label: Text(
                  UnitPricingResolver.perUnitToggleLabel(unit, isMl: isMl),
                ),
              ),
              ButtonSegment<PricingInputBasis>(
                value: PricingInputBasis.total,
                icon: const Icon(Icons.payments_outlined, size: 18),
                label: Text(strings.totalPriceSegment),
              ),
            ],
            selected: <PricingInputBasis>{basis},
            onSelectionChanged: (sel) {
              _priceFocusNode.unfocus();
              _perUnitPriceFocusNode.unfocus();
              notifier.setPricingBasis(sel.first);
            },
          ),
        ),
        const SizedBox(height: SellOxSpacing.md),
        Row(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: <Widget>[
            Expanded(
              flex: 3,
              child: TextField(
                key: const ValueKey<String>('sell_inline_quantity_input'),
                controller: _inlineQuantityController,
                focusNode: _inlineQuantityFocusNode,
                keyboardType: const TextInputType.numberWithOptions(
                  decimal: true,
                ),
                inputFormatters: <TextInputFormatter>[
                  FilteringTextInputFormatter.allow(RegExp(r'^\d*\.?\d{0,2}')),
                ],
                decoration: InputDecoration(
                  labelText: isWholesaleLot
                      ? strings.lotQuantityInlineLabel
                      : strings.plotAreaInlineLabel,
                  hintText: isWholesaleLot ? 'e.g. 50' : 'e.g. 6',
                  border: const OutlineInputBorder(),
                ),
                onChanged: (raw) {
                  final parsed = double.tryParse(raw.trim());
                  if (isWholesaleLot) {
                    if (draft.attributes['lot_unit'] == null &&
                        parsed != null) {
                      notifier.setAttribute('lot_unit', 'unit');
                    }
                    notifier.setAttribute('lot_quantity', parsed);
                  } else {
                    if (draft.attributes['area_unit'] == null &&
                        parsed != null) {
                      notifier.setAttribute('area_unit', 'cents');
                    }
                    notifier.setAttribute('area_value', parsed);
                  }
                },
              ),
            ),
            const SizedBox(width: SellOxSpacing.sm),
            Expanded(
              flex: 2,
              child: DropdownButtonFormField<String>(
                key: const ValueKey<String>('sell_inline_unit_dropdown'),
                initialValue: currentUnitDropdownValue,
                decoration: InputDecoration(
                  labelText: strings.unitInlineLabel,
                  border: const OutlineInputBorder(),
                ),
                items: (isWholesaleLot
                        ? UnitPricingResolver.lotUnitOptions
                        : UnitPricingResolver.areaUnitOptions)
                    .map(
                      (opt) => DropdownMenuItem<String>(
                        value: opt,
                        child: Text(
                          UnitPricingResolver.unitTitleLabel(opt, isMl: isMl),
                          overflow: TextOverflow.ellipsis,
                        ),
                      ),
                    )
                    .toList(growable: false),
                onChanged: (nextUnit) {
                  if (nextUnit == null) return;
                  notifier.setAttribute(
                    isWholesaleLot ? 'lot_unit' : 'area_unit',
                    nextUnit,
                  );
                },
              ),
            ),
          ],
        ),
        if (showDrawnAreaChip) ...<Widget>[
          const SizedBox(height: SellOxSpacing.xs),
          ActionChip(
            key: const ValueKey<String>('sell_use_drawn_area_chip'),
            avatar: const Icon(Icons.square_foot_rounded, size: 16),
            label: Text(
              strings.useDrawnPlotAreaChip(
                draft.boundarySummary.cents.toStringAsFixed(2),
              ),
            ),
            onPressed: () {
              _inlineQuantityFocusNode.unfocus();
              notifier.applyBoundaryAreaToAttributes();
            },
          ),
        ],
        const SizedBox(height: SellOxSpacing.md),
        if (basis == PricingInputBasis.perUnit)
          TextField(
            key: const ValueKey<String>('sell_per_unit_price_input'),
            controller: _perUnitPriceController,
            focusNode: _perUnitPriceFocusNode,
            keyboardType: TextInputType.number,
            inputFormatters: <TextInputFormatter>[
              FilteringTextInputFormatter.digitsOnly,
            ],
            style: ext.typography.h2.copyWith(
              fontFeatures: const <FontFeature>[FontFeature.tabularFigures()],
            ),
            decoration: InputDecoration(
              prefixText: '₹ ',
              labelText: strings.pricePerUnitLabel(unitTitle),
              border: const OutlineInputBorder(),
              helperText: perUnitVal != null && perUnitVal > 0
                  ? '${UnitPricingResolver.formatReadableUnitInr(perUnitVal)}/$unit'
                  : null,
            ),
            onChanged: (raw) =>
                notifier.setPerUnitPriceInr(int.tryParse(raw.trim())),
          )
        else
          TextField(
            key: const ValueKey<String>('sell_total_price_input'),
            controller: _priceController,
            focusNode: _priceFocusNode,
            keyboardType: TextInputType.number,
            inputFormatters: <TextInputFormatter>[
              FilteringTextInputFormatter.digitsOnly,
            ],
            style: ext.typography.h2.copyWith(
              fontFeatures: const <FontFeature>[FontFeature.tabularFigures()],
            ),
            decoration: InputDecoration(
              prefixText: '₹ ',
              labelText: isWholesaleLot
                  ? strings.totalLotPriceLabel
                  : strings.totalPlotPriceLabel,
              border: const OutlineInputBorder(),
              helperText: totalVal != null && totalVal > 0
                  ? InrFormatter.formatCompact(totalVal, locale: locale)
                  : null,
            ),
            onChanged: (raw) => notifier.setPriceInr(int.tryParse(raw.trim())),
          ),
        const SizedBox(height: SellOxSpacing.md),
        Container(
          key: const ValueKey<String>('sell_unit_pricing_breakdown_card'),
          width: double.infinity,
          padding: const EdgeInsets.all(SellOxSpacing.md),
          decoration: BoxDecoration(
            color: ext.primarySoft,
            borderRadius: BorderRadius.circular(SellOxRadius.md),
            border: Border.all(color: ext.borderSubtle),
          ),
          child: (qty == null || qty <= 0 || (isWholesaleLot && qty <= 1))
              ? Text(
                  isWholesaleLot
                      ? strings.enterLotQtyPrompt
                      : strings.enterPlotAreaPrompt(unitMeta.plural),
                  style: ext.typography.bodySm.copyWith(
                    color: ext.inkSecondary,
                  ),
                )
              : Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: <Widget>[
                    Text(
                      '${strings.perUnitRateHeading}: '
                      '${resolved != null ? '${resolved.exactFormatted} · ${resolved.compactFormatted}' : (perUnitVal != null && perUnitVal > 0 ? '${UnitPricingResolver.formatExactUnitInr(perUnitVal)} / $unit' : '—')}',
                      style: ext.typography.bodySm.copyWith(
                        fontWeight: FontWeight.w700,
                        color: ext.primary,
                        fontFeatures: const <FontFeature>[
                          FontFeature.tabularFigures(),
                        ],
                      ),
                    ),
                    const SizedBox(height: SellOxSpacing.xs),
                    Text(
                      '${strings.totalListingPriceHeading}: '
                      '${totalVal != null && totalVal > 0 ? '${InrFormatter.formatExact(totalVal, locale: locale)} · ${InrFormatter.formatCompact(totalVal, locale: locale)} (${UnitPricingResolver.formatQuantityWithUnit(qty, unitMeta.singular, pluralUnit: unitMeta.plural, locale: locale)})' : '—'}',
                      style: ext.typography.body.copyWith(
                        fontWeight: FontWeight.w600,
                        fontFeatures: const <FontFeature>[
                          FontFeature.tabularFigures(),
                        ],
                      ),
                    ),
                  ],
                ),
        ),
      ],
    );
  }

  Widget _buildAreaRatePriceSection({
    required SellDraftState draft,
    required SellDraftController notifier,
    required SellStrings strings,
    required SellOxModeThemeExtension ext,
    required Locale locale,
    required bool isMl,
    required String? formattedCompactTotal,
  }) {
    final qty = draft.effectiveUnitQuantity;
    final hasArea = qty != null && qty > 0;
    final basis = hasArea ? draft.pricingBasis : PricingInputBasis.total;
    final unit = draft.effectivePriceUnit;
    final unitTitle = UnitPricingResolver.unitTitleLabel(unit, isMl: isMl);
    final resolved = draft.resolvedUnitPrice(locale: locale);
    final isRent = draft.listingType == ListingType.rent;

    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: <Widget>[
        if (hasArea) ...<Widget>[
          SizedBox(
            width: double.infinity,
            child: SegmentedButton<PricingInputBasis>(
              key: const ValueKey<String>('sell_pricing_basis_toggle'),
              segments: <ButtonSegment<PricingInputBasis>>[
                ButtonSegment<PricingInputBasis>(
                  value: PricingInputBasis.total,
                  icon: const Icon(Icons.payments_outlined, size: 18),
                  label: Text(strings.totalPriceSegment),
                ),
                ButtonSegment<PricingInputBasis>(
                  value: PricingInputBasis.perUnit,
                  icon: const Icon(Icons.straighten_rounded, size: 18),
                  label: Text(
                    UnitPricingResolver.perUnitToggleLabel(unit, isMl: isMl),
                  ),
                ),
              ],
              selected: <PricingInputBasis>{basis},
              onSelectionChanged: (sel) {
                _priceFocusNode.unfocus();
                _perUnitPriceFocusNode.unfocus();
                notifier.setPricingBasis(sel.first);
              },
            ),
          ),
          const SizedBox(height: SellOxSpacing.md),
        ],
        if (basis == PricingInputBasis.perUnit && hasArea)
          TextField(
            key: const ValueKey<String>('sell_per_unit_price_input'),
            controller: _perUnitPriceController,
            focusNode: _perUnitPriceFocusNode,
            keyboardType: TextInputType.number,
            inputFormatters: <TextInputFormatter>[
              FilteringTextInputFormatter.digitsOnly,
            ],
            style: ext.typography.h2.copyWith(
              fontFeatures: const <FontFeature>[FontFeature.tabularFigures()],
            ),
            decoration: InputDecoration(
              prefixText: '₹ ',
              labelText: strings.pricePerUnitLabel(
                isRent ? '$unitTitle / mo' : unitTitle,
              ),
              border: const OutlineInputBorder(),
              helperText: formattedCompactTotal != null
                  ? '${strings.totalListingPriceHeading}: $formattedCompactTotal'
                  : null,
            ),
            onChanged: (raw) =>
                notifier.setPerUnitPriceInr(int.tryParse(raw.trim())),
          )
        else
          TextField(
            key: const ValueKey<String>('sell_total_price_input'),
            controller: _priceController,
            focusNode: _priceFocusNode,
            keyboardType: TextInputType.number,
            inputFormatters: <TextInputFormatter>[
              FilteringTextInputFormatter.digitsOnly,
            ],
            style: ext.typography.h2.copyWith(
              fontFeatures: const <FontFeature>[FontFeature.tabularFigures()],
            ),
            decoration: InputDecoration(
              prefixText: '₹ ',
              labelText: isRent
                  ? strings.monthlyRentLabel
                  : strings.totalPropertyPriceLabel,
              border: const OutlineInputBorder(),
              helperText: formattedCompactTotal,
            ),
            onChanged: (raw) => notifier.setPriceInr(int.tryParse(raw.trim())),
          ),
        if (resolved != null) ...<Widget>[
          const SizedBox(height: SellOxSpacing.sm),
          Container(
            key: const ValueKey<String>('sell_derived_area_rate_badge'),
            padding: const EdgeInsets.symmetric(
              horizontal: SellOxSpacing.md,
              vertical: SellOxSpacing.sm,
            ),
            decoration: BoxDecoration(
              color: ext.primarySoft,
              borderRadius: BorderRadius.circular(SellOxRadius.md),
            ),
            child: Text(
              '≈ ${resolved.exactFormatted}'
              '${draft.priceInr != null && draft.priceInr! > 0 ? ' · ${strings.totalListingPriceHeading} ${InrFormatter.formatExact(draft.priceInr!, locale: locale, isRent: isRent)}' : ''}',
              style: ext.typography.bodySm.copyWith(
                color: ext.primary,
                fontWeight: FontWeight.w600,
                fontFeatures: const <FontFeature>[FontFeature.tabularFigures()],
              ),
            ),
          ),
        ],
      ],
    );
  }

  // ---------------------------------------------------------------------------
  // Step 5: Review & Publish checklist
  // ---------------------------------------------------------------------------
  Widget _buildReviewStep({
    required SellDraftState draft,
    required SellStrings strings,
    required SellOxModeThemeExtension ext,
    required Locale locale,
  }) {
    final checks = <(String, bool)>[
      (strings.checkPhotos, draft.usableMediaCount >= 1),
      (strings.checkCategory, draft.hasCategory),
      if (!draft.isRealEstate) (strings.conditionLabel, draft.hasValidCondition),
      (strings.checkTitle, draft.hasValidTitle),
      (strings.checkPrice, draft.hasValidPrice),
      (strings.checkArea, draft.isInServiceArea),
      if (draft.boundaryVertices.isNotEmpty)
        (strings.checkBoundary, draft.hasValidBoundary),
    ];
    final prePublishHints = PrePublishHintEvaluator.evaluate(draft);

    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: <Widget>[
        Text(strings.reviewTitle, style: ext.typography.h2),
        if (prePublishHints.isNotEmpty) ...<Widget>[
          const SizedBox(height: SellOxSpacing.md),
          PrePublishHintsBanner(
            hints: prePublishHints,
            locale: locale,
          ),
        ],
        const SizedBox(height: SellOxSpacing.md),
        Card(
          child: Padding(
            padding: const EdgeInsets.all(SellOxSpacing.md),
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: <Widget>[
                Text(
                  draft.title.isEmpty ? '—' : draft.title,
                  style: ext.typography.title,
                ),
                const SizedBox(height: SellOxSpacing.xs),
                Builder(
                  builder: (_) {
                    final exactTotal = InrFormatter.formatListingPrice(
                      draft.isGiveaway ? 0 : (draft.priceInr ?? 0),
                      listingType: draft.listingType.wireValue,
                      locale: locale,
                    );
                    final resolvedUnit = draft.resolvedUnitPrice(locale: locale);
                    if (!draft.isGiveaway &&
                        resolvedUnit != null &&
                        resolvedUnit.isPrimaryUnitRate) {
                      final qtySuffix = resolvedUnit.quantity != null
                          ? ' (${UnitPricingResolver.formatQuantityWithUnit(resolvedUnit.quantity!, resolvedUnit.unit, pluralUnit: resolvedUnit.unitPlural, locale: locale)})'
                          : '';
                      return Text(
                        '${resolvedUnit.compactFormatted} · ${strings.totalListingPriceHeading} $exactTotal$qtySuffix',
                        style: ext.typography.h2.copyWith(
                          color: ext.primary,
                          fontFeatures: const <FontFeature>[
                            FontFeature.tabularFigures(),
                          ],
                        ),
                      );
                    }
                    if (!draft.isGiveaway && resolvedUnit != null) {
                      return Text(
                        '$exactTotal (${resolvedUnit.compactFormatted})',
                        style: ext.typography.h2.copyWith(
                          color: ext.primary,
                          fontFeatures: const <FontFeature>[
                            FontFeature.tabularFigures(),
                          ],
                        ),
                      );
                    }
                    return Text(
                      exactTotal,
                      style: ext.typography.h2.copyWith(
                        color: ext.primary,
                        fontFeatures: const <FontFeature>[
                          FontFeature.tabularFigures(),
                        ],
                      ),
                    );
                  },
                ),
                const SizedBox(height: SellOxSpacing.xs),
                Text(
                  '${draft.location.localityLabel} · ${draft.locationPrecision.wireValue}',
                  style: ext.typography.bodySm.copyWith(color: ext.inkSecondary),
                ),
              ],
            ),
          ),
        ),
        const SizedBox(height: SellOxSpacing.md),
        for (final (label, passed) in checks)
          ListTile(
            dense: true,
            leading: Icon(
              passed ? Icons.check_circle_rounded : Icons.radio_button_unchecked_rounded,
              color: passed ? SellOxColors.verifiedGreen : ext.inkMuted,
            ),
            title: Text(label),
          ),
        if (draft.hasPhotosInProgress) ...<Widget>[
          const SizedBox(height: SellOxSpacing.sm),
          const LinearProgressIndicator(),
          const SizedBox(height: SellOxSpacing.sm),
          Text(
            strings.photosInProgress,
            style: ext.typography.bodySm.copyWith(color: ext.inkSecondary),
          ),
        ],
        if (draft.isOffline) ...<Widget>[
          const SizedBox(height: SellOxSpacing.sm),
          Text(
            strings.connectToPublish,
            style: ext.typography.bodySm.copyWith(
              color: SellOxColors.cautionAmberTextLight,
            ),
          ),
        ],
      ],
    );
  }
}

class _WizardProgressBar extends StatelessWidget {
  const _WizardProgressBar({
    required this.currentIndex,
    required this.labels,
    required this.onStepTap,
  });

  final int currentIndex;
  final List<String> labels;
  final ValueChanged<int> onStepTap;

  @override
  Widget build(BuildContext context) {
    final ext = SellOxModeThemeExtension.of(context);
    return SingleChildScrollView(
      scrollDirection: Axis.horizontal,
      padding: const EdgeInsets.symmetric(
        horizontal: SellOxSpacing.sm,
        vertical: SellOxSpacing.xs,
      ),
      child: Row(
        children: <Widget>[
          for (var i = 0; i < labels.length; i++)
            Padding(
              padding: const EdgeInsets.only(right: SellOxSpacing.xs),
              child: ChoiceChip(
                label: Text('${i + 1}. ${labels[i]}'),
                selected: i == currentIndex,
                selectedColor: ext.primarySoft,
                onSelected: (_) => onStepTap(i),
              ),
            ),
        ],
      ),
    );
  }
}

class _PhoneVerificationGateScreen extends StatelessWidget {
  const _PhoneVerificationGateScreen({
    required this.strings,
    required this.onVerifyTap,
  });

  final SellStrings strings;
  final VoidCallback onVerifyTap;

  @override
  Widget build(BuildContext context) {
    final ext = SellOxModeThemeExtension.of(context);
    return Scaffold(
      appBar: AppBar(title: Text(strings.title)),
      body: Center(
        child: Padding(
          padding: const EdgeInsets.all(SellOxSpacing.lg),
          child: Column(
            mainAxisSize: MainAxisSize.min,
            children: <Widget>[
              Icon(Icons.verified_user_outlined, size: 56, color: ext.primary),
              const SizedBox(height: SellOxSpacing.md),
              Text(
                strings.phoneGateTitle,
                textAlign: TextAlign.center,
                style: ext.typography.h2,
              ),
              const SizedBox(height: SellOxSpacing.sm),
              Text(
                strings.phoneGateSubtitle,
                textAlign: TextAlign.center,
                style: ext.typography.body.copyWith(color: ext.inkSecondary),
              ),
              const SizedBox(height: SellOxSpacing.lg),
              FilledButton(
                onPressed: onVerifyTap,
                style: FilledButton.styleFrom(
                  minimumSize: const Size(220, SellOxSpacing.touchMin),
                ),
                child: Text(strings.verifyNow),
              ),
            ],
          ),
        ),
      ),
    );
  }
}

class _PublishCelebrationView extends StatelessWidget {
  const _PublishCelebrationView({
    required this.draft,
    required this.strings,
    required this.onDone,
  });

  final SellDraftState draft;
  final SellStrings strings;
  final VoidCallback onDone;

  @override
  Widget build(BuildContext context) {
    final ext = SellOxModeThemeExtension.of(context);
    final isPending = draft.status == ListingStatus.pendingReview;
    return Scaffold(
      body: SafeArea(
        child: Center(
          child: Padding(
            padding: const EdgeInsets.all(SellOxSpacing.lg),
            child: Column(
              mainAxisSize: MainAxisSize.min,
              children: <Widget>[
                Icon(
                  isPending
                      ? Icons.hourglass_top_rounded
                      : Icons.check_circle_rounded,
                  size: 64,
                  color: isPending
                      ? SellOxColors.cautionAmber
                      : SellOxColors.verifiedGreen,
                ),
                const SizedBox(height: SellOxSpacing.md),
                Text(
                  isPending
                      ? strings.pendingReviewTitle
                      : strings.publishedTitle,
                  style: ext.typography.h2,
                  textAlign: TextAlign.center,
                ),
                if (draft.publicCode != null) ...<Widget>[
                  const SizedBox(height: SellOxSpacing.sm),
                  Chip(label: Text(draft.publicCode!)),
                ],
                const SizedBox(height: SellOxSpacing.lg),
                FilledButton(
                  onPressed: onDone,
                  style: FilledButton.styleFrom(
                    minimumSize: const Size(200, SellOxSpacing.touchMin),
                  ),
                  child: Text(strings.done),
                ),
              ],
            ),
          ),
        ),
      ),
    );
  }
}
