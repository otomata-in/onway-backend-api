import 'package:flutter/material.dart';
import 'package:sellox/core/l10n/generated/app_localizations.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:sellox/core/api/app_failure.dart';
import 'package:sellox/core/auth/auth_state.dart';
import 'package:sellox/core/auth/auth_state_provider.dart';
import 'package:sellox/core/l10n/locale_provider.dart';
import 'package:sellox/core/theme/sellox_mode_theme_extension.dart';
import 'package:sellox/features/settings/application/settings_controller.dart';
import 'package:sellox/features/settings/data/settings_repository.dart';
import 'package:sellox/features/settings/domain/settings_models.dart';
import 'package:sellox/features/settings/presentation/screens/settings_screen.dart';

class _FakeSettingsRepository implements SettingsRepository {
  String? lastPatchedLanguage;
  String? lastSyncedDeviceLocale;
  bool shouldConflictOnDelete = false;
  int deleteCalls = 0;

  @override
  Future<void> patchMe({
    String? language,
    Map<String, Object?>? preferences,
  }) async {
    lastPatchedLanguage = language;
  }

  @override
  Future<void> syncDeviceLocale({required String locale}) async {
    lastSyncedDeviceLocale = locale;
  }

  @override
  Future<List<BlockedUserDto>> fetchBlockedUsers() async =>
      const <BlockedUserDto>[];

  @override
  Future<void> unblockUser(String userId) async {}

  @override
  Future<DataExportResult> requestDataExport() async =>
      const DataExportResult(status: 'QUEUED', jobId: 'exp_1');

  @override
  Future<void> deleteAccount({required String confirmText}) async {
    deleteCalls++;
    if (shouldConflictOnDelete) {
      throw const ConflictFailure(
        errorCode: ApiErrorCode.conflict,
        message: 'You have 1 reserved listing. Complete or release it first.',
      );
    }
  }

  @override
  Future<LegalInfoDto> fetchLegalInfo() async => LegalInfoDto.defaults;
}

class _FakeAuthNotifier extends AuthStateNotifier {
  _FakeAuthNotifier(this._initial);
  final AuthState _initial;

  @override
  AuthState build() => _initial;

  @override
  Future<void> logout({bool allDevices = false}) async {
    state = const AuthGuest();
  }
}

void main() {
  const authedState = AuthAuthenticated(
    user: AuthUserSummary(id: 'u1', displayName: 'Akhil', phoneVerified: true),
  );

  group('P1-APP-07 settings unit tests', () {
    test('en <-> ml switch updates localeProvider and syncs PATCH /v1/me',
        () async {
      final repo = _FakeSettingsRepository();
      final container = ProviderContainer(
        overrides: [
          settingsRepositoryProvider.overrideWithValue(repo),
          authStateProvider.overrideWith(() => _FakeAuthNotifier(authedState)),
        ],
      );
      addTearDown(container.dispose);

      expect(container.read(localeProvider).languageCode, 'en');

      await container
          .read(settingsControllerProvider.notifier)
          .switchLanguage('ml');

      expect(container.read(localeProvider).languageCode, 'ml');
      expect(repo.lastPatchedLanguage, 'ml');
      expect(repo.lastSyncedDeviceLocale, 'ml');
    });

    test('DELETE typed confirmation blocks mismatch and surfaces 409 conflict',
        () async {
      final repo = _FakeSettingsRepository()..shouldConflictOnDelete = true;
      final container = ProviderContainer(
        overrides: [
          settingsRepositoryProvider.overrideWithValue(repo),
          authStateProvider.overrideWith(() => _FakeAuthNotifier(authedState)),
        ],
      );
      addTearDown(container.dispose);

      // Wrong confirmation phrase must never call repository.
      final wrongOk = await container
          .read(settingsControllerProvider.notifier)
          .deleteAccount(confirmText: 'delete');
      expect(wrongOk, isFalse);
      expect(repo.deleteCalls, 0);

      // Exact phrase triggers DELETE /v1/me and surfaces 409 active deal conflict.
      final conflictOk = await container
          .read(settingsControllerProvider.notifier)
          .deleteAccount(confirmText: 'DELETE');
      expect(conflictOk, isFalse);
      expect(repo.deleteCalls, 1);
      expect(
        container.read(settingsControllerProvider).activeDealConflictMessage,
        contains('reserved listing'),
      );
    });
  });

  group('P1-APP-07 SettingsScreen widget sanity', () {
    testWidgets('toggles language en -> ml and gates delete button on DELETE',
        (tester) async {
      final repo = _FakeSettingsRepository();
      await tester.pumpWidget(
        ProviderScope(
          overrides: [
            settingsRepositoryProvider.overrideWithValue(repo),
            authStateProvider.overrideWith(() => _FakeAuthNotifier(authedState)),
          ],
          child: Consumer(
            builder: (context, ref, _) => MaterialApp(
              locale: ref.watch(localeProvider),
              localizationsDelegates: AppLocalizations.localizationsDelegates,
              supportedLocales: AppLocalizations.supportedLocales,
              theme: buildSellOxTheme(
                modeKey: 'all',
                brightness: Brightness.light,
              ),
              home: const SettingsScreen(),
            ),
          ),
        ),
      );
      await tester.pumpAndSettle();

      // Switch to Malayalam
      await tester.tap(find.byKey(SettingsScreen.langMlButtonKey));
      await tester.pumpAndSettle();
      expect(find.text('ക്രമീകരണങ്ങൾ'), findsOneWidget);

      // Scroll to Delete Account tile and open sheet
      await tester.scrollUntilVisible(
        find.byKey(SettingsScreen.deleteAccountTileKey),
        300,
      );
      await tester.ensureVisible(find.byKey(SettingsScreen.deleteAccountTileKey));
      await tester.pumpAndSettle();
      await tester.tap(find.byKey(SettingsScreen.deleteAccountTileKey));
      await tester.pumpAndSettle();

      final confirmBtn =
          find.byKey(const ValueKey<String>('settings_confirm_delete_btn'));
      expect(tester.widget<FilledButton>(confirmBtn).onPressed, isNull);

      await tester.enterText(
        find.byKey(const ValueKey<String>('settings_delete_phrase_field')),
        'DELETE',
      );
      await tester.pump();
      expect(tester.widget<FilledButton>(confirmBtn).onPressed, isNotNull);
    });
  });
}
