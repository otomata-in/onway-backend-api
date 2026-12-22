import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';
import 'package:image_picker/image_picker.dart';
import 'package:sellox/core/api/generated/enums.dart';
import 'package:sellox/core/auth/auth_state_provider.dart';
import 'package:sellox/core/router/route_paths.dart';
import 'package:sellox/core/theme/sellox_colors.dart';
import 'package:sellox/core/theme/sellox_mode_theme_extension.dart';
import 'package:sellox/core/theme/sellox_typography.dart';
import 'package:sellox/core/utils/inr_formatter.dart';
import 'package:sellox/core/utils/ist_date_formatter.dart';
import 'package:sellox/core/widgets/sx_offline_banner.dart';
import 'package:sellox/core/widgets/sx_safety_nudge_banner.dart';
import 'package:sellox/features/deals/application/chat_thread_controller.dart';
import 'package:sellox/features/deals/domain/deals_models.dart';
import 'package:sellox/features/deals/presentation/deals_strings.dart';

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

  @override
  void initState() {
    super.initState();
    WidgetsBinding.instance.addPostFrameCallback((_) {
      if (!mounted) return;
      ref
          .read(chatThreadControllerProvider(widget.conversationId).notifier)
          .loadInitial();
    });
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
        ScaffoldMessenger.of(context).showSnackBar(
          SnackBar(content: Text(s.reportSubmitted)),
        );
      }
    }
    detailsController.dispose();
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
                    Text(
                      conv.counterparty.displayName,
                      maxLines: 1,
                      overflow: TextOverflow.ellipsis,
                      style: ext.typography.title,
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
                await notifier.markListingSold();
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
          Expanded(
            child: state.isLoading && state.messages.isEmpty
                ? const Center(child: CircularProgressIndicator())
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

  @override
  Widget build(BuildContext context) {
    final ext = SellOxModeThemeExtension.of(context);
    if (message.type == MessageType.system) {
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
