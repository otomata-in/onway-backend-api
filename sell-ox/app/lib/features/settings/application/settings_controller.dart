import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:sellox/core/api/app_failure.dart';
import 'package:sellox/core/api/dio_providers.dart';
import 'package:sellox/core/auth/auth_state_provider.dart';
import 'package:sellox/core/l10n/locale_provider.dart';
import 'package:sellox/features/settings/data/settings_repository.dart';
import 'package:sellox/features/settings/domain/settings_models.dart';
import 'package:sellox/features/settings/presentation/widgets/settings_p2_widgets.dart';

/// Overridable repository provider for tests.
final settingsRepositoryProvider = Provider<SettingsRepository>((ref) {
  return DioSettingsRepository(ref.watch(apiDioProvider));
});

/// App appearance preference (`System` / `Light` / `Dark`, `09 §11.3`).
final themePreferenceProvider = StateProvider<AppThemePreference>(
  (ref) => AppThemePreference.system,
);

/// Night map tile preference (`Auto 6 PM-6 AM IST` / `Always Dark` / `Match App`).
final nightMapPreferenceProvider = StateProvider<NightMapPreference>(
  (ref) => NightMapPreference.autoIst,
);

/// Low-data mode toggle (uses compact `thumb_320` images).
final lowDataModeProvider = StateProvider<bool>((ref) => false);

/// Overnight IST quiet-hours preference (`22:30–07:00 IST` default, `P2-APP-08`).
final quietHoursConfigProvider = StateProvider<QuietHoursIstConfig>(
  (ref) => const QuietHoursIstConfig(),
);

/// Controller managing `/me/settings` language sync, privacy, blocks, DPDP export,
/// account deletion (`DELETE` phrase + `409 CONFLICT` active deal), and legal copy.
class SettingsController extends Notifier<SettingsState> {
  @override
  SettingsState build() => const SettingsState();

  SettingsRepository get _repo => ref.read(settingsRepositoryProvider);

  /// Switches `localeProvider` immediately, then syncs `PATCH /v1/me` and
  /// best-effort `POST /v1/me/devices` when authenticated (`09 §11.4`).
  Future<void> switchLanguage(String languageCode) async {
    final normalized = SellOxLocales.fromCode(languageCode).languageCode;
    await ref.read(localeProvider.notifier).setLanguageCode(normalized);

    final isSignedIn = ref.read(isAuthenticatedProvider);
    if (!isSignedIn) {
      return;
    }
    try {
      await _repo.patchMe(language: normalized);
      await _repo.syncDeviceLocale(locale: normalized);
    } on AppFailure catch (e) {
      state = state.copyWith(errorMessage: e.displayMessage);
    }
  }

  Future<void> updateLocationPrecision(
    DefaultLocationPrecision precision,
  ) async {
    final previous = state.defaultLocationPrecision;
    state = state.copyWith(
      defaultLocationPrecision: precision,
      errorMessage: null,
    );
    if (!ref.read(isAuthenticatedProvider)) return;
    try {
      await _repo.patchMe(
        preferences: <String, Object?>{
          'defaultLocationPrecision': precision.wireValue,
        },
      );
    } on AppFailure catch (e) {
      state = state.copyWith(
        defaultLocationPrecision: previous,
        errorMessage: e.displayMessage,
      );
    }
  }

  Future<void> updateShowPhoneOnApproved(bool value) async {
    final previous = state.showPhoneOnApproved;
    state = state.copyWith(showPhoneOnApproved: value, errorMessage: null);
    if (!ref.read(isAuthenticatedProvider)) return;
    try {
      await _repo.patchMe(
        preferences: <String, Object?>{'showPhoneOnApproved': value},
      );
    } on AppFailure catch (e) {
      state = state.copyWith(
        showPhoneOnApproved: previous,
        errorMessage: e.displayMessage,
      );
    }
  }

  Future<void> updateNotifications(NotificationCategoryPrefs next) async {
    final previous = state.notifications;
    state = state.copyWith(notifications: next, errorMessage: null);
    if (!ref.read(isAuthenticatedProvider)) return;
    try {
      await _repo.patchMe(
        preferences: <String, Object?>{'notifications': next.toJson()},
      );
    } on AppFailure catch (e) {
      state = state.copyWith(
        notifications: previous,
        errorMessage: e.displayMessage,
      );
    }
  }

  Future<void> updateQuietHours(QuietHoursIstConfig next) async {
    ref.read(quietHoursConfigProvider.notifier).state = next;
    if (!ref.read(isAuthenticatedProvider)) return;
    try {
      await _repo.patchMe(
        preferences: <String, Object?>{
          'quietHours': <String, Object?>{
            'enabled': next.enabled,
            'startMinutesIst': next.startMinutes,
            'endMinutesIst': next.endMinutes,
          },
        },
      );
    } on AppFailure catch (e) {
      state = state.copyWith(errorMessage: e.displayMessage);
    }
  }

  Future<void> loadBlockedUsers() async {
    state = state.copyWith(isLoadingBlocks: true, errorMessage: null);
    try {
      final blocks = await _repo.fetchBlockedUsers();
      state = state.copyWith(isLoadingBlocks: false, blockedUsers: blocks);
    } on AppFailure catch (e) {
      state = state.copyWith(
        isLoadingBlocks: false,
        errorMessage: e.displayMessage,
      );
    }
  }

  Future<bool> unblockUser(String userId) async {
    state = state.copyWith(isBusy: true, errorMessage: null);
    try {
      await _repo.unblockUser(userId);
      final remaining = state.blockedUsers
          .where((u) => u.userId != userId)
          .toList(growable: false);
      state = state.copyWith(isBusy: false, blockedUsers: remaining);
      return true;
    } on AppFailure catch (e) {
      state = state.copyWith(isBusy: false, errorMessage: e.displayMessage);
      return false;
    }
  }

  Future<DataExportResult?> requestDataExport() async {
    state = state.copyWith(isBusy: true, errorMessage: null, statusMessage: null);
    try {
      final result = await _repo.requestDataExport();
      state = state.copyWith(isBusy: false, exportResult: result);
      return result;
    } on AppFailure catch (e) {
      state = state.copyWith(isBusy: false, errorMessage: e.displayMessage);
      return null;
    }
  }

  /// Executes `DELETE /v1/me` after verifying typed `DELETE` confirmation.
  /// Handles `409 CONFLICT` (active reserved deal / fraud hold) explicitly.
  Future<bool> deleteAccount({required String confirmText}) async {
    if (confirmText.trim() != 'DELETE') {
      state = state.copyWith(
        errorMessage: 'Type DELETE in uppercase to confirm account erasure.',
      );
      return false;
    }
    state = state.copyWith(
      isBusy: true,
      errorMessage: null,
      activeDealConflictMessage: null,
    );
    try {
      await _repo.deleteAccount(confirmText: confirmText);
      await ref.read(authStateProvider.notifier).logout();
      state = state.copyWith(isBusy: false);
      return true;
    } on ConflictFailure catch (e) {
      state = state.copyWith(
        isBusy: false,
        activeDealConflictMessage: e.displayMessage.isNotEmpty
            ? e.displayMessage
            : 'Complete or release your active deals before deleting your account.',
      );
      return false;
    } on AppFailure catch (e) {
      state = state.copyWith(
        isBusy: false,
        errorMessage: e.displayMessage,
      );
      return false;
    }
  }

  Future<void> logout({bool allDevices = false}) async {
    state = state.copyWith(isBusy: true, errorMessage: null);
    await ref.read(authStateProvider.notifier).logout(allDevices: allDevices);
    state = state.copyWith(isBusy: false);
  }

  Future<void> loadLegalInfo() async {
    final info = await _repo.fetchLegalInfo();
    state = state.copyWith(legalInfo: info);
  }
}

final settingsControllerProvider =
    NotifierProvider<SettingsController, SettingsState>(
  SettingsController.new,
);
