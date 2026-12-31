import 'package:flutter/widgets.dart';

/// Lifecycle state for visual (image) search on `/search` (`P2-APP-02`).
enum VisualSearchStatus {
  idle,
  picking,
  analyzing,
  ready,
  error,
}

/// Immutable state rendered by `SxVisualSearchCard`.
@immutable
class VisualSearchState {
  const VisualSearchState({
    this.status = VisualSearchStatus.idle,
    this.selectedImageLabel,
    this.matchedCategoryHint,
    this.errorMessage,
  });

  final VisualSearchStatus status;
  final String? selectedImageLabel;
  final String? matchedCategoryHint;
  final String? errorMessage;

  VisualSearchState copyWith({
    VisualSearchStatus? status,
    String? selectedImageLabel,
    String? matchedCategoryHint,
    String? errorMessage,
  }) {
    return VisualSearchState(
      status: status ?? this.status,
      selectedImageLabel: selectedImageLabel ?? this.selectedImageLabel,
      matchedCategoryHint: matchedCategoryHint ?? this.matchedCategoryHint,
      errorMessage: errorMessage ?? this.errorMessage,
    );
  }
}

/// Locale tag used by voice search (`en-IN` / `ml-IN`, `P2-APP-02`).
enum VoiceSearchLocaleTag {
  enIn('en-IN', 'EN'),
  mlIn('ml-IN', 'ML');

  const VoiceSearchLocaleTag(this.bcp47, this.shortLabel);

  final String bcp47;
  final String shortLabel;

  static VoiceSearchLocaleTag fromLocale(Locale locale) {
    return locale.languageCode == const Locale('ml').languageCode
        ? VoiceSearchLocaleTag.mlIn
        : VoiceSearchLocaleTag.enIn;
  }

  VoiceSearchLocaleTag get toggled => this == VoiceSearchLocaleTag.enIn
      ? VoiceSearchLocaleTag.mlIn
      : VoiceSearchLocaleTag.enIn;
}
