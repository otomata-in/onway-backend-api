import 'dart:async';

/// Timer-backed trailing debouncer (e.g. `300ms` map camera settle or `400ms`
/// draft auto-save per `07 §8.2`, `07 §9.3`).
class Debouncer {
  Debouncer({required this.delay});

  final Duration delay;
  Timer? _timer;
  bool _isDisposed = false;

  /// Whether a scheduled callback is currently waiting to fire.
  bool get isActive => _timer?.isActive ?? false;

  /// Resets the countdown and invokes [action] after [delay] elapses without
  /// another [run] call. Ignored if [dispose] has already been called.
  void run(void Function() action) {
    if (_isDisposed) {
      return;
    }
    _timer?.cancel();
    _timer = Timer(delay, () {
      if (!_isDisposed) {
        action();
      }
    });
  }

  /// Cancels any pending invocation without disposing the [Debouncer].
  void cancel() {
    _timer?.cancel();
    _timer = null;
  }

  /// Cancels pending timers and prevents any further callbacks from scheduling.
  void dispose() {
    _isDisposed = true;
    cancel();
  }
}

/// Leading-edge (with optional trailing-edge) rate-limiting throttler (e.g.
/// Socket.IO `typing` indicator bursts or rapid scroll telemetry).
class Throttler {
  Throttler({
    required this.interval,
    this.leading = true,
    this.trailing = true,
  });

  final Duration interval;
  final bool leading;
  final bool trailing;

  Timer? _cooldownTimer;
  void Function()? _pendingTrailingAction;
  bool _isDisposed = false;

  /// Whether the throttler is currently inside an active cooldown window.
  bool get isCoolingDown => _cooldownTimer?.isActive ?? false;

  /// Executes [action] immediately on the leading edge of [interval], and
  /// optionally schedules the latest suppressed [action] on the trailing edge.
  void run(void Function() action) {
    if (_isDisposed) {
      return;
    }

    if (!isCoolingDown) {
      if (leading) {
        action();
      } else if (trailing) {
        _pendingTrailingAction = action;
      }
      _startCooldown();
      return;
    }

    if (trailing) {
      _pendingTrailingAction = action;
    }
  }

  void _startCooldown() {
    _cooldownTimer?.cancel();
    _cooldownTimer = Timer(interval, () {
      _cooldownTimer = null;
      if (_isDisposed) {
        _pendingTrailingAction = null;
        return;
      }
      final trailingAction = _pendingTrailingAction;
      _pendingTrailingAction = null;
      if (trailingAction != null) {
        trailingAction();
        _startCooldown();
      }
    });
  }

  /// Cancels active cooldown state and drops any queued trailing callback.
  void cancel() {
    _cooldownTimer?.cancel();
    _cooldownTimer = null;
    _pendingTrailingAction = null;
  }

  /// Disposes timers and blocks future invocations.
  void dispose() {
    _isDisposed = true;
    cancel();
  }
}
