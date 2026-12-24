import 'package:flutter/material.dart';

/// Centralized, deduplicated SnackBar helper so rapid consecutive taps never
/// queue up repeating toast messages across Sell-Ox.
abstract final class SxToast {
  static String? _lastMessage;
  static DateTime? _lastShownAt;

  /// Clears any active or queued SnackBar and shows [message], ignoring
  /// identical repeats triggered within [dedupWindow].
  static void show(
    BuildContext context,
    String message, {
    SnackBarAction? action,
    Duration duration = const Duration(seconds: 3),
    Duration dedupWindow = const Duration(milliseconds: 1800),
    SnackBarBehavior? behavior,
    Color? backgroundColor,
  }) {
    final trimmed = message.trim();
    if (trimmed.isEmpty) return;

    final now = DateTime.now();
    if (_lastMessage == trimmed &&
        _lastShownAt != null &&
        now.difference(_lastShownAt!) < dedupWindow) {
      return;
    }

    _lastMessage = trimmed;
    _lastShownAt = now;

    final messenger = ScaffoldMessenger.maybeOf(context);
    if (messenger == null) return;
    messenger
      ..hideCurrentSnackBar()
      ..clearSnackBars()
      ..showSnackBar(
        SnackBar(
          content: Text(trimmed),
          action: action,
          duration: duration,
          behavior: behavior,
          backgroundColor: backgroundColor,
        ),
      );
  }

  /// Resets the deduplication state (useful in widget tests).
  @visibleForTesting
  static void reset() {
    _lastMessage = null;
    _lastShownAt = null;
  }
}

