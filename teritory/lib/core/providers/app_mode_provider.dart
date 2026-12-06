import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:shared_preferences/shared_preferences.dart';

/// The five operational modes of the Teritory platform.
enum TeritoryMode {
  explorer, // Territory flags, clans, trips, rankings
  realEstate, // Property buying/selling with boundary regions
  jobsLabors, // Daily-wage labor marketplace & job posts
  constructions, // Construction workers, equipment, materials
  med, // Nearby clinics, live slots/tokens, diagnostics & health
}

/// Human-readable labels for each mode.
extension TeritoryModeLabel on TeritoryMode {
  String get label => switch (this) {
        TeritoryMode.explorer => 'Teritory Explorer',
        TeritoryMode.realEstate => 'Teritory Real Estate',
        TeritoryMode.jobsLabors => 'Teritory Jobs & Labors',
        TeritoryMode.constructions => 'Teritory Constructions',
        TeritoryMode.med => 'Teritory Med',
      };

  String get subtitle => switch (this) {
        TeritoryMode.explorer => 'Explore • Flag • Travel',
        TeritoryMode.realEstate => 'Buy • Sell • Property',
        TeritoryMode.jobsLabors => 'Hire • Work • Connect',
        TeritoryMode.constructions => 'Build • Equip • Contract',
        TeritoryMode.med => 'Clinics • Slots • Health',
      };

  String get topBarSubtitle => switch (this) {
        TeritoryMode.explorer => 'FOOTPRINTS',
        TeritoryMode.realEstate => 'REAL ESTATE',
        TeritoryMode.jobsLabors => 'JOBS & LABORS',
        TeritoryMode.constructions => 'CONSTRUCTIONS',
        TeritoryMode.med => 'TERITORY MED',
      };
}

const _prefKey = 'teritory_app_mode';

/// Persisted app mode provider. Stored in [SharedPreferences] so the mode
/// survives app restarts but stays device-local.
final appModeProvider =
    NotifierProvider<AppModeNotifier, TeritoryMode>(AppModeNotifier.new);

class AppModeNotifier extends Notifier<TeritoryMode> {
  @override
  TeritoryMode build() {
    _loadFromPrefs();
    return TeritoryMode.explorer;
  }

  Future<void> _loadFromPrefs() async {
    final prefs = await SharedPreferences.getInstance();
    final stored = prefs.getString(_prefKey);
    if (stored != null) {
      final parsed = TeritoryMode.values.where((m) => m.name == stored);
      if (parsed.isNotEmpty) {
        state = parsed.first;
      }
    }
  }

  Future<void> setMode(TeritoryMode mode) async {
    state = mode;
    final prefs = await SharedPreferences.getInstance();
    await prefs.setString(_prefKey, mode.name);
  }
}

