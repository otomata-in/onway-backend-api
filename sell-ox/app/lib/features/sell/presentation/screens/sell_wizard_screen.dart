import 'dart:async';
import 'dart:io';

import 'package:flutter/material.dart';
import 'package:flutter/services.dart';
import 'package:flutter_map/flutter_map.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';
import 'package:image_picker/image_picker.dart';
import 'package:sellox/core/api/generated/enums.dart';
import 'package:sellox/core/api/generated/models.dart' as gen;
import 'package:sellox/core/auth/auth_state.dart';
import 'package:sellox/core/auth/auth_state_provider.dart';
import 'package:sellox/core/location/cached_tile_provider.dart';
import 'package:sellox/core/location/location_service.dart';
import 'package:sellox/core/mode/category_schema_provider.dart';
import 'package:sellox/core/mode/mode_config_provider.dart';
import 'package:sellox/core/router/route_paths.dart';
import 'package:sellox/core/theme/sellox_colors.dart';
import 'package:sellox/core/theme/sellox_mode_theme_extension.dart';
import 'package:sellox/core/theme/sellox_typography.dart';
import 'package:sellox/core/utils/inr_formatter.dart';
import 'package:sellox/core/widgets/sx_offline_banner.dart';
import 'package:sellox/core/widgets/sx_schema_form_field.dart';
import 'package:sellox/features/sell/application/sell_draft_controller.dart';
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
  final ImagePicker _picker = ImagePicker();
  bool _initialized = false;
  VideoAttachmentDescriptor? _attachedVideo;
  VideoAttachmentValidationResult? _videoValidationError;
  bool _isVoiceDictating = false;
  bool? _voiceIsMlOverride;

  @override
  void initState() {
    super.initState();
    _effectiveDraftId =
        widget.draftId ?? 'local_${DateTime.now().microsecondsSinceEpoch}';
    _titleController = TextEditingController();
    _descController = TextEditingController();
    _priceController = TextEditingController();

    WidgetsBinding.instance.addPostFrameCallback((_) {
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
      notifier.hydrate(serverListingId: widget.draftId);
    });
  }

  @override
  void dispose() {
    _titleController.dispose();
    _descController.dispose();
    _priceController.dispose();
    super.dispose();
  }

  Future<void> _pickPhoto(ImageSource source) async {
    final isCamera = source == ImageSource.camera;
    final picked = await _picker.pickImage(
      source: source,
      maxWidth: 2048,
      maxHeight: 2048,
      imageQuality: 86,
    );
    if (picked == null || !mounted) return;
    final bytes = await picked.readAsBytes();
    if (!mounted) return;
    final mime = picked.name.toLowerCase().endsWith('.png')
        ? 'image/png'
        : 'image/jpeg';
    await ref
        .read(sellDraftControllerProvider(_effectiveDraftId).notifier)
        .addAndUploadMedia(
          bytes: bytes,
          fileName: picked.name,
          mimeType: mime,
          takenInApp: isCamera,
          localPath: picked.path,
        );
  }

  Future<void> _pickShortVideo() async {
    try {
      final picked = await _picker.pickVideo(
        source: ImageSource.gallery,
        maxDuration: const Duration(seconds: 60),
      );
      if (picked == null || !mounted) return;
      final sizeBytes = await picked.length();
      if (!mounted) return;
      final candidate = VideoAttachmentDescriptor(
        fileName: picked.name,
        sizeBytes: sizeBytes > 0 ? sizeBytes : 1024 * 512,
        durationSeconds: 30.0,
        mimeType: picked.mimeType,
        localPath: picked.path,
      );
      final validation = VideoAttachmentValidator.validate(
        candidate,
        existingVideoCount: _attachedVideo != null ? 1 : 0,
      );
      setState(() {
        if (validation.isValid) {
          _attachedVideo = candidate;
          _videoValidationError = null;
        } else {
          _videoValidationError = validation;
        }
      });
    } on Object {
      if (!mounted) return;
      setState(() {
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
    } else if (key == 'priceInr' || key == 'suggestedPriceInr') {
      final parsed = val is num ? val.toInt() : int.tryParse(val.toString());
      if (parsed != null) {
        notifier.setPriceInr(parsed);
      }
    } else {
      notifier.setAttribute(key, val);
    }
    ref.read(aiDraftControllerProvider.notifier).markAccepted(key);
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
    final res = await locService.acquireCurrentFix();
    if (!mounted) return;
    ref
        .read(sellDraftControllerProvider(_effectiveDraftId).notifier)
        .setLocation(
          SellLocationPoint(
            lat: res.position.latitude,
            lng: res.position.longitude,
            localityLabel: res.localityLabel ?? 'Technopark, Kazhakkoottam',
          ),
        );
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
    final priceText = draft.priceInr?.toString() ?? '';
    if (_priceController.text != priceText && !draft.isGiveaway) {
      _priceController.value = TextEditingValue(
        text: priceText,
        selection: TextSelection.collapsed(offset: priceText.length),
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
                  ? const Center(child: CircularProgressIndicator())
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
                        ? (draft.canPublish ? () => notifier.publish() : null)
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
    final mediaIds = draft.mediaItems
        .map((m) => m.mediaId ?? m.localAssetId)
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
          onAutoFill: () => unawaited(
            aiNotifier.requestAutoFill(
              mediaIds: mediaIds,
              modeKey: draft.modeKey,
            ),
          ),
          onApplySuggestion: (suggestion) =>
              _applyAiSuggestion(suggestion, notifier),
          onApplyAll: () {
            for (final suggestion in aiState.suggestions.values) {
              _applyAiSuggestion(suggestion, notifier);
            }
            aiNotifier.markAllAccepted();
          },
          onContinueManually: aiNotifier.continueManually,
        ),
        const SizedBox(height: SellOxSpacing.md),
        ShortVideoSlot(
          attachedVideo: _attachedVideo,
          validationError: _videoValidationError,
          onPickVideo: _pickShortVideo,
          onRemoveVideo: () => setState(() {
            _attachedVideo = null;
            _videoValidationError = null;
          }),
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

    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: <Widget>[
        // Concrete mode picker (required when entering from `all`).
        Text(strings.pickModeTitle, style: ext.typography.title),
        const SizedBox(height: SellOxSpacing.xs),
        Wrap(
          spacing: SellOxSpacing.sm,
          runSpacing: SellOxSpacing.xs,
          children: <Widget>[
            for (final modeKey in kConcreteSellModes)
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
            ChoiceChip(
              label: Text(strings.typeSale),
              selected: draft.listingType == ListingType.sale,
              onSelected: (_) => notifier.setListingType(ListingType.sale),
            ),
            if (draft.isRealEstate)
              ChoiceChip(
                label: Text(strings.typeRent),
                selected: draft.listingType == ListingType.rent,
                onSelected: (_) => notifier.setListingType(ListingType.rent),
              ),
            ChoiceChip(
              label: Text(strings.typeGiveaway),
              selected: draft.listingType == ListingType.giveaway,
              onSelected: (_) => notifier.setListingType(ListingType.giveaway),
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
            loading: () => const Center(child: CircularProgressIndicator()),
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
                    Padding(
                      padding: const EdgeInsets.only(bottom: SellOxSpacing.md),
                      child: Builder(
                        builder: (_) {
                          final fieldDef = gen.CategoryFieldDef.fromJson(
                            Map<String, Object?>.from(raw),
                          );
                          return SxSchemaFormField(
                            field: fieldDef,
                            value: draft.attributes[fieldDef.key],
                            allValues: draft.attributes,
                            listingType: draft.listingType,
                            errorText: draft.fieldErrors[fieldDef.key],
                            locale: locale,
                            onChanged: (val) =>
                                notifier.setAttribute(fieldDef.key, val),
                          );
                        },
                      ),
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
    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: <Widget>[
        ClipRRect(
          borderRadius: BorderRadius.circular(SellOxRadius.lg),
          child: SizedBox(
            height: 200,
            child: FlutterMap(
              options: MapOptions(
                initialCenter: draft.location.latLng,
                initialZoom: 14,
                onTap: (_, pt) => notifier.setLocation(
                  draft.location.copyWith(lat: pt.latitude, lng: pt.longitude),
                ),
              ),
              children: <Widget>[
                TileLayer(
                  urlTemplate: 'https://tile.openstreetmap.org/{z}/{x}/{y}.png',
                  userAgentPackageName: 'app.sellox.mobile',
                  tileProvider: CachedTileProvider(),
                ),
                MarkerLayer(
                  markers: <Marker>[
                    Marker(
                      point: draft.location.latLng,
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
        if (draft.isRealEstate) ...<Widget>[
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
          ),
        ],
      ],
    );
  }

  // ---------------------------------------------------------------------------
  // Step 4: Price (integer INR, Giveaway lock, missing-zero warning)
  // ---------------------------------------------------------------------------
  Widget _buildPriceStep({
    required SellDraftState draft,
    required SellDraftController notifier,
    required SellStrings strings,
    required SellOxModeThemeExtension ext,
    required Locale locale,
  }) {
    final formattedPreview = draft.isGiveaway
        ? InrFormatter.freeLabel(locale)
        : (draft.priceInr != null && draft.priceInr! > 0
            ? InrFormatter.formatCompact(
                draft.priceInr!,
                locale: locale,
                isRent: draft.listingType == ListingType.rent,
              )
            : null);

    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: <Widget>[
        TextField(
          controller: _priceController,
          enabled: !draft.isGiveaway,
          keyboardType: TextInputType.number,
          inputFormatters: <TextInputFormatter>[
            FilteringTextInputFormatter.digitsOnly,
          ],
          style: ext.typography.h2.copyWith(
            fontFeatures: const <FontFeature>[FontFeature.tabularFigures()],
          ),
          decoration: InputDecoration(
            prefixText: '₹ ',
            labelText: strings.priceLabel,
            border: const OutlineInputBorder(),
            helperText: draft.isGiveaway
                ? strings.freeGiveawayNote
                : formattedPreview,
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
          onChanged: draft.isGiveaway ? null : notifier.setNegotiable,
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
                Text(
                  InrFormatter.formatListingPrice(
                    draft.isGiveaway ? 0 : (draft.priceInr ?? 0),
                    listingType: draft.listingType.wireValue,
                    locale: locale,
                  ),
                  style: ext.typography.h2.copyWith(
                    color: ext.primary,
                    fontFeatures: const <FontFeature>[
                      FontFeature.tabularFigures(),
                    ],
                  ),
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
