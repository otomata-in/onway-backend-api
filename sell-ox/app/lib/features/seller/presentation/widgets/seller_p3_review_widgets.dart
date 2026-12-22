import 'package:flutter/material.dart';
import 'package:sellox/core/theme/sellox_colors.dart';
import 'package:sellox/core/theme/sellox_mode_theme_extension.dart';
import 'package:sellox/core/theme/sellox_typography.dart';

/// Canonical post-deal verified review bounds (`packages/contracts/src/dto/reviews.ts`).
const int kMinReviewRatingStars = 1;
const int kMaxReviewRatingStars = 5;
const int kReviewSubmitWindowDays = 14;
const int kReviewEditWindowHours = 48;
const int kMaxReviewEdits = 1;
const int kMaxReviewCommentLength = 600;

/// Structured review compliment tags (`packages/contracts/src/dto/reviews.ts`).
enum DealReviewTag {
  punctual('PUNCTUAL'),
  fairPrice('FAIR_PRICE'),
  itemAsDescribed('ITEM_AS_DESCRIBED'),
  responsive('RESPONSIVE'),
  polite('POLITE');

  const DealReviewTag(this.wireValue);

  final String wireValue;

  String labelFor(Locale locale) {
    final isMl = locale.languageCode == 'ml';
    return switch (this) {
      DealReviewTag.punctual => isMl ? 'സമയനിഷ്ഠ' : 'Punctual',
      DealReviewTag.fairPrice => isMl ? 'ന്യായമായ വില' : 'Fair price',
      DealReviewTag.itemAsDescribed =>
        isMl ? 'വിവരിച്ചതുപോലെ' : 'As described',
      DealReviewTag.responsive => isMl ? 'വേഗത്തിലുള്ള മറുപടി' : 'Responsive',
      DealReviewTag.polite => isMl ? 'മാന്യമായ പെരുമാറ്റം' : 'Polite',
    };
  }
}

/// Validates integer `1..5` star bounds, `14d` submit window, and `48h` single-edit window
/// (`P3-APP-02`).
abstract final class DealReviewBoundsValidator {
  static bool isValidStarRating(int rating) =>
      rating >= kMinReviewRatingStars && rating <= kMaxReviewRatingStars;

  static int assertValidStarRating(int rating) {
    if (!isValidStarRating(rating)) {
      throw RangeError.range(
        rating,
        kMinReviewRatingStars,
        kMaxReviewRatingStars,
        'rating',
        'Star rating must be an integer between 1 and 5.',
      );
    }
    return rating;
  }

  static bool canSubmitWithin14d({
    required DateTime dealCompletedAt,
    required DateTime now,
  }) {
    final elapsed = now.difference(dealCompletedAt);
    return !elapsed.isNegative &&
        elapsed <= const Duration(days: kReviewSubmitWindowDays);
  }

  static bool canEditSingleTimeWithin48h({
    required DateTime reviewCreatedAt,
    required DateTime now,
    required int editCount,
  }) {
    if (editCount >= kMaxReviewEdits) return false;
    final elapsed = now.difference(reviewCreatedAt);
    return !elapsed.isNegative &&
        elapsed <= const Duration(hours: kReviewEditWindowHours);
  }
}

/// Draft payload emitted by [SxVerifiedReviewComposer] (`P3-APP-02`).
@immutable
class VerifiedDealReviewDraft {
  VerifiedDealReviewDraft({
    required int rating,
    this.comment,
    List<DealReviewTag> tags = const <DealReviewTag>[],
  })  : rating = DealReviewBoundsValidator.assertValidStarRating(rating),
        tags = List<DealReviewTag>.unmodifiable(tags.toSet());

  final int rating;
  final String? comment;
  final List<DealReviewTag> tags;
}

/// Public verified review model rendered by [SxVerifiedReviewCard] (zero PII, `P3-APP-02`).
@immutable
class VerifiedDealReviewDto {
  VerifiedDealReviewDto({
    required this.id,
    required this.conversationId,
    required this.reviewerDisplayName,
    required int rating,
    required this.createdAt,
    this.listingTitle,
    this.comment,
    this.tags = const <DealReviewTag>[],
    this.editCount = 0,
    this.editedAt,
  }) : rating = DealReviewBoundsValidator.assertValidStarRating(rating);

  final String id;
  final String conversationId;
  final String reviewerDisplayName;
  final String? listingTitle;
  final int rating;
  final String? comment;
  final List<DealReviewTag> tags;
  final int editCount;
  final DateTime createdAt;
  final DateTime? editedAt;

  bool canEditAt(DateTime now) =>
      DealReviewBoundsValidator.canEditSingleTimeWithin48h(
        reviewCreatedAt: createdAt,
        now: now,
        editCount: editCount,
      );
}

/// Mutual 1–5★ post-deal verified review composer with `14d` submit & `48h`
/// single-edit policy badge (`P3-APP-02`).
class SxVerifiedReviewComposer extends StatefulWidget {
  const SxVerifiedReviewComposer({
    super.key,
    required this.counterpartyName,
    required this.onSubmit,
    this.dealCompletedAt,
    this.now,
    this.initialRating = 0,
    this.initialTags = const <DealReviewTag>{},
    this.initialComment = '',
    this.isEditing = false,
    this.locale,
  });

  final String counterpartyName;
  final ValueChanged<VerifiedDealReviewDraft> onSubmit;
  final DateTime? dealCompletedAt;
  final DateTime? now;
  final int initialRating;
  final Set<DealReviewTag> initialTags;
  final String initialComment;
  final bool isEditing;
  final Locale? locale;

  @override
  State<SxVerifiedReviewComposer> createState() =>
      _SxVerifiedReviewComposerState();
}

class _SxVerifiedReviewComposerState extends State<SxVerifiedReviewComposer> {
  late int _rating;
  late Set<DealReviewTag> _selectedTags;
  late final TextEditingController _commentController;

  @override
  void initState() {
    super.initState();
    _rating = DealReviewBoundsValidator.isValidStarRating(widget.initialRating)
        ? widget.initialRating
        : 0;
    _selectedTags = Set<DealReviewTag>.of(widget.initialTags);
    _commentController = TextEditingController(text: widget.initialComment);
  }

  @override
  void dispose() {
    _commentController.dispose();
    super.dispose();
  }

  bool get _isWithinSubmitWindow {
    if (widget.isEditing) return true;
    final completedAt = widget.dealCompletedAt;
    if (completedAt == null) return true;
    final current = widget.now ?? DateTime.now().toUtc();
    return DealReviewBoundsValidator.canSubmitWithin14d(
      dealCompletedAt: completedAt,
      now: current,
    );
  }

  @override
  Widget build(BuildContext context) {
    final ext = SellOxModeThemeExtension.of(context);
    final isDark = Theme.of(context).brightness == Brightness.dark;
    final activeLocale = widget.locale ?? Localizations.localeOf(context);
    final isMl = activeLocale.languageCode == 'ml';
    final type = SxTypography.forLocale(
      activeLocale,
      inkPrimary: ext.inkPrimary,
      inkSecondary: ext.inkSecondary,
      inkMuted: ext.inkMuted,
    );
    final withinWindow = _isWithinSubmitWindow;
    final canSubmit =
        withinWindow && DealReviewBoundsValidator.isValidStarRating(_rating);

    final windowBadgeLabel = isMl
        ? '14 ദിവസത്തിനുള്ളിൽ സമർപ്പിക്കാം • 48 മണിക്കൂറിനുള്ളിൽ 1 തവണ തിരുത്താം'
        : '14d submit window • 48h single-edit';

    return Semantics(
      container: true,
      label: isMl
          ? '${widget.counterpartyName} എന്നയാൾക്ക് റിവ്യൂ നൽകുക'
          : 'Write verified review for ${widget.counterpartyName}',
      child: Container(
        padding: const EdgeInsets.all(SxSpacing.lg),
        decoration: BoxDecoration(
          color: ext.surface,
          borderRadius: BorderRadius.circular(SxRadius.md),
          border: Border.all(color: ext.borderSubtle),
        ),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.stretch,
          mainAxisSize: MainAxisSize.min,
          children: <Widget>[
            Text(
              isMl
                  ? '${widget.counterpartyName} — ഡീൽ റിവ്യൂ'
                  : 'Rate your deal with ${widget.counterpartyName}',
              style: type.title,
              textHeightBehavior: SxTypography.safeTextHeightBehavior,
            ),
            const SizedBox(height: SxSpacing.xs),
            Container(
              key: const ValueKey<String>('review_policy_window_badge'),
              padding: const EdgeInsets.symmetric(
                horizontal: SxSpacing.sm,
                vertical: 4,
              ),
              decoration: BoxDecoration(
                color: ext.surfaceMuted,
                borderRadius: BorderRadius.circular(SxRadius.pill),
              ),
              child: Text(
                windowBadgeLabel,
                style: type.badge.copyWith(color: ext.inkSecondary),
                textHeightBehavior: SxTypography.safeTextHeightBehavior,
              ),
            ),
            const SizedBox(height: SxSpacing.sm),
            Wrap(
              spacing: SxSpacing.xs,
              children: List<Widget>.generate(kMaxReviewRatingStars, (idx) {
                final starValue = idx + 1;
                final filled = starValue <= _rating;
                return IconButton(
                  key: ValueKey<String>('review_star_$starValue'),
                  constraints: const BoxConstraints(
                    minWidth: SxSpacing.touchMin,
                    minHeight: SxSpacing.touchMin,
                  ),
                  tooltip: '$starValue ★',
                  onPressed: withinWindow
                      ? () => setState(() => _rating = starValue)
                      : null,
                  icon: Icon(
                    filled ? Icons.star_rounded : Icons.star_border_rounded,
                    size: 28,
                    color: filled
                        ? (isDark
                            ? SxColors.goldAmberTextDark
                            : SxColors.goldAmberRim)
                        : ext.inkMuted,
                  ),
                );
              }),
            ),
            const SizedBox(height: SxSpacing.xs),
            Wrap(
              spacing: SxSpacing.xs,
              runSpacing: SxSpacing.xs,
              children: DealReviewTag.values.map((tag) {
                final selected = _selectedTags.contains(tag);
                return FilterChip(
                  key: ValueKey<String>('review_tag_${tag.wireValue}'),
                  label: Text(
                    tag.labelFor(activeLocale),
                    style: type.bodySm.copyWith(color: ext.inkPrimary),
                    textHeightBehavior: SxTypography.safeTextHeightBehavior,
                  ),
                  selected: selected,
                  selectedColor: ext.primarySoft,
                  materialTapTargetSize: MaterialTapTargetSize.padded,
                  onSelected: withinWindow
                      ? (next) {
                          setState(() {
                            if (next) {
                              _selectedTags.add(tag);
                            } else {
                              _selectedTags.remove(tag);
                            }
                          });
                        }
                      : null,
                );
              }).toList(growable: false),
            ),
            const SizedBox(height: SxSpacing.sm),
            TextField(
              key: const ValueKey<String>('review_comment_field'),
              controller: _commentController,
              enabled: withinWindow,
              maxLength: kMaxReviewCommentLength,
              maxLines: 2,
              style: type.body,
              decoration: InputDecoration(
                hintText: isMl
                    ? 'അനുഭവം പങ്കിടുക (ഐച്ഛികം)'
                    : 'Share deal experience (optional)',
              ),
            ),
            if (!withinWindow) ...<Widget>[
              const SizedBox(height: SxSpacing.xs),
              Text(
                isMl
                    ? '14 ദിവസത്തെ റിവ്യൂ സമയം അവസാനിച്ചു.'
                    : 'The 14-day review submission window has closed.',
                style: type.caption.copyWith(
                  color: isDark
                      ? SxColors.dangerRedTextDark
                      : SxColors.dangerRedTextLight,
                ),
                textHeightBehavior: SxTypography.safeTextHeightBehavior,
              ),
            ],
            const SizedBox(height: SxSpacing.sm),
            FilledButton(
              key: const ValueKey<String>('review_submit_button'),
              onPressed: canSubmit
                  ? () {
                      final trimmed = _commentController.text.trim();
                      widget.onSubmit(
                        VerifiedDealReviewDraft(
                          rating: _rating,
                          comment: trimmed.isEmpty ? null : trimmed,
                          tags: _selectedTags.toList(growable: false),
                        ),
                      );
                    }
                  : null,
              style: FilledButton.styleFrom(
                backgroundColor: ext.ctaBg,
                foregroundColor: ext.onPrimary,
                minimumSize: const Size(double.infinity, SxSpacing.touchMin),
              ),
              child: Text(
                widget.isEditing
                    ? (isMl ? 'റിവ്യൂ അപ്ഡേറ്റ് ചെയ്യുക' : 'Save single edit')
                    : (isMl ? 'റിവ്യൂ സമർപ്പിക്കുക' : 'Submit verified review'),
                textHeightBehavior: SxTypography.safeTextHeightBehavior,
              ),
            ),
          ],
        ),
      ),
    );
  }
}

/// Post-deal verified review card showing 1–5★ rating, verified deal badge,
/// and `48h` single-edit status badge (`P3-APP-02`).
class SxVerifiedReviewCard extends StatelessWidget {
  const SxVerifiedReviewCard({
    super.key,
    required this.review,
    this.now,
    this.onEdit,
    this.locale,
  });

  final VerifiedDealReviewDto review;
  final DateTime? now;
  final VoidCallback? onEdit;
  final Locale? locale;

  @override
  Widget build(BuildContext context) {
    final ext = SellOxModeThemeExtension.of(context);
    final isDark = Theme.of(context).brightness == Brightness.dark;
    final activeLocale = locale ?? Localizations.localeOf(context);
    final isMl = activeLocale.languageCode == 'ml';
    final type = SxTypography.forLocale(
      activeLocale,
      inkPrimary: ext.inkPrimary,
      inkSecondary: ext.inkSecondary,
      inkMuted: ext.inkMuted,
    );
    final referenceNow = now ?? DateTime.now().toUtc();
    final canEdit = review.canEditAt(referenceNow);

    final greenBg = isDark
        ? SxColors.verifiedGreenSoftDark
        : SxColors.verifiedGreenSoftLight;
    final greenFg = isDark
        ? SxColors.verifiedGreenTextDark
        : SxColors.verifiedGreenTextLight;

    final editBadgeText = review.editCount > 0
        ? (isMl ? 'തിരുത്തിയത് (1/1)' : 'Edited (1/1)')
        : (canEdit
            ? (isMl ? '48h ഒറ്റത്തവണ തിരുത്തൽ ലഭ്യം' : '48h single-edit open')
            : (isMl ? '14d വെരിഫൈഡ് ഡീൽ' : '14d verified deal'));

    return Container(
      padding: const EdgeInsets.all(SxSpacing.lg),
      decoration: BoxDecoration(
        color: ext.surface,
        borderRadius: BorderRadius.circular(SxRadius.md),
        border: Border.all(color: ext.borderSubtle),
      ),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        mainAxisSize: MainAxisSize.min,
        children: <Widget>[
          Wrap(
            alignment: WrapAlignment.spaceBetween,
            crossAxisAlignment: WrapCrossAlignment.center,
            spacing: SxSpacing.sm,
            runSpacing: SxSpacing.xs,
            children: <Widget>[
              Text(
                review.reviewerDisplayName,
                style: type.title,
                textHeightBehavior: SxTypography.safeTextHeightBehavior,
              ),
              Row(
                mainAxisSize: MainAxisSize.min,
                children: List<Widget>.generate(kMaxReviewRatingStars, (idx) {
                  final filled = idx < review.rating;
                  return Icon(
                    filled ? Icons.star_rounded : Icons.star_border_rounded,
                    size: 18,
                    color: filled
                        ? (isDark
                            ? SxColors.goldAmberTextDark
                            : SxColors.goldAmberRim)
                        : ext.inkMuted,
                  );
                }),
              ),
            ],
          ),
          const SizedBox(height: SxSpacing.xs),
          Wrap(
            spacing: SxSpacing.xs,
            runSpacing: 4,
            children: <Widget>[
              Container(
                padding: const EdgeInsets.symmetric(
                  horizontal: SxSpacing.sm,
                  vertical: 2,
                ),
                decoration: BoxDecoration(
                  color: greenBg,
                  borderRadius: BorderRadius.circular(SxRadius.pill),
                ),
                child: Text(
                  isMl ? 'വെരിഫൈഡ് ഡീൽ' : 'Verified Deal',
                  style: type.badge.copyWith(color: greenFg),
                  textHeightBehavior: SxTypography.safeTextHeightBehavior,
                ),
              ),
              Container(
                key: const ValueKey<String>('review_card_edit_window_badge'),
                padding: const EdgeInsets.symmetric(
                  horizontal: SxSpacing.sm,
                  vertical: 2,
                ),
                decoration: BoxDecoration(
                  color: ext.surfaceMuted,
                  borderRadius: BorderRadius.circular(SxRadius.pill),
                ),
                child: Text(
                  editBadgeText,
                  style: type.badge.copyWith(color: ext.inkSecondary),
                  textHeightBehavior: SxTypography.safeTextHeightBehavior,
                ),
              ),
            ],
          ),
          if (review.tags.isNotEmpty) ...<Widget>[
            const SizedBox(height: SxSpacing.sm),
            Wrap(
              spacing: SxSpacing.xs,
              runSpacing: 4,
              children: review.tags
                  .map(
                    (tag) => Container(
                      padding: const EdgeInsets.symmetric(
                        horizontal: 8,
                        vertical: 3,
                      ),
                      decoration: BoxDecoration(
                        color: ext.primarySoft,
                        borderRadius: BorderRadius.circular(SxRadius.pill),
                      ),
                      child: Text(
                        tag.labelFor(activeLocale),
                        style: type.badge.copyWith(color: ext.badgeText),
                        textHeightBehavior: SxTypography.safeTextHeightBehavior,
                      ),
                    ),
                  )
                  .toList(growable: false),
            ),
          ],
          if (review.comment != null && review.comment!.trim().isNotEmpty) ...<Widget>[
            const SizedBox(height: SxSpacing.sm),
            Text(
              review.comment!.trim(),
              style: type.body,
              textHeightBehavior: SxTypography.safeTextHeightBehavior,
            ),
          ],
          if (canEdit && onEdit != null) ...<Widget>[
            const SizedBox(height: SxSpacing.xs),
            Align(
              alignment: AlignmentDirectional.centerEnd,
              child: TextButton.icon(
                key: const ValueKey<String>('review_card_edit_button'),
                onPressed: onEdit,
                style: TextButton.styleFrom(
                  minimumSize:
                      const Size(SxSpacing.touchMin, SxSpacing.touchMin),
                ),
                icon: const Icon(Icons.edit_outlined, size: 16),
                label: Text(
                  isMl ? 'തിരുത്തുക (48h)' : 'Edit once (48h)',
                  textHeightBehavior: SxTypography.safeTextHeightBehavior,
                ),
              ),
            ),
          ],
        ],
      ),
    );
  }
}
