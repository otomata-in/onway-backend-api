import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:sellox/core/l10n/generated/app_localizations.dart';
import 'package:sellox/core/l10n/locale_provider.dart';
import 'package:sellox/core/l10n/sellox_languages.dart';
import 'package:sellox/features/settings/application/settings_controller.dart';

/// Searchable list of supported platform languages.
///
/// Only fully translated (`full` / `beta`) languages are selectable; incomplete
/// languages are displayed disabled under a "Coming soon" section.
Future<void> showLanguagePickerSheet(BuildContext context) {
  return showModalBottomSheet<void>(
    context: context,
    isScrollControlled: true,
    showDragHandle: true,
    builder: (_) => const LanguagePickerSheet(),
  );
}

class LanguagePickerSheet extends ConsumerStatefulWidget {
  const LanguagePickerSheet({super.key});

  @override
  ConsumerState<LanguagePickerSheet> createState() => _LanguagePickerSheetState();
}

class _LanguagePickerSheetState extends ConsumerState<LanguagePickerSheet> {
  String _query = '';

  bool _matches(SellOxLanguage l, String q) {
    if (q.isEmpty) return true;
    return l.englishName.toLowerCase().contains(q) ||
        l.nativeName.toLowerCase().contains(q) ||
        l.code == q;
  }

  @override
  Widget build(BuildContext context) {
    final l10n = AppLocalizations.of(context);
    final current = ref.watch(localeProvider).languageCode;
    final q = _query.trim().toLowerCase();
    final available = SellOxLanguages.available
        .where((l) => _matches(l, q))
        .toList(growable: false);
    final comingSoon = SellOxLanguages.comingSoon
        .where((l) => _matches(l, q))
        .toList(growable: false);

    final theme = Theme.of(context);

    return SafeArea(
      child: SizedBox(
        height: MediaQuery.sizeOf(context).height * 0.78,
        child: Column(
          children: <Widget>[
            Padding(
              padding: const EdgeInsets.fromLTRB(16, 0, 16, 8),
              child: Text(
                l10n.languagePickerTitle,
                style: theme.textTheme.titleLarge,
              ),
            ),
            Padding(
              padding: const EdgeInsets.symmetric(horizontal: 16),
              child: TextField(
                key: const ValueKey<String>('language_picker_search'),
                decoration: InputDecoration(
                  prefixIcon: const Icon(Icons.search_rounded),
                  hintText: l10n.languageSearchHint,
                  border: const OutlineInputBorder(),
                ),
                onChanged: (v) => setState(() => _query = v),
              ),
            ),
            Padding(
              padding: const EdgeInsets.fromLTRB(16, 8, 16, 4),
              child: Text(
                l10n.languageListingNote,
                style: theme.textTheme.bodySmall,
              ),
            ),
            Expanded(
              child: ListView(
                children: <Widget>[
                  for (final lang in available)
                    ListTile(
                      key: ValueKey<String>('language_option_${lang.code}'),
                      minVerticalPadding: 12,
                      title: Text(lang.nativeName),
                      subtitle: Text(lang.englishName),
                      trailing: Row(
                        mainAxisSize: MainAxisSize.min,
                        children: <Widget>[
                          if (lang.status == LanguageStatus.beta)
                            Container(
                              padding: const EdgeInsets.symmetric(
                                horizontal: 8,
                                vertical: 2,
                              ),
                              decoration: BoxDecoration(
                                borderRadius: BorderRadius.circular(10),
                                border: Border.all(color: theme.dividerColor),
                              ),
                              child: Text(
                                l10n.languageBetaBadge,
                                style: theme.textTheme.labelSmall,
                              ),
                            ),
                          if (lang.code == current)
                            const Padding(
                              padding: EdgeInsetsDirectional.only(start: 8),
                              child: Icon(Icons.check_circle_rounded),
                            ),
                        ],
                      ),
                      onTap: () async {
                        await ref
                            .read(settingsControllerProvider.notifier)
                            .switchLanguage(lang.code);
                        if (context.mounted) Navigator.of(context).pop();
                      },
                    ),
                  if (comingSoon.isNotEmpty) ...<Widget>[
                    const Divider(height: 16),
                    Padding(
                      key: const ValueKey<String>('language_coming_soon_header'),
                      padding: const EdgeInsets.fromLTRB(16, 8, 16, 4),
                      child: Text(
                        l10n.languageComingSoonHeader,
                        style: theme.textTheme.labelLarge?.copyWith(
                          color: theme.disabledColor,
                          fontWeight: FontWeight.w600,
                        ),
                      ),
                    ),
                    for (final lang in comingSoon)
                      ListTile(
                        key: ValueKey<String>('language_option_${lang.code}'),
                        enabled: false,
                        minVerticalPadding: 12,
                        title: Text(
                          lang.nativeName,
                          style: TextStyle(color: theme.disabledColor),
                        ),
                        subtitle: Text(
                          lang.englishName,
                          style: TextStyle(color: theme.disabledColor),
                        ),
                        trailing: Container(
                          padding: const EdgeInsets.symmetric(
                            horizontal: 8,
                            vertical: 2,
                          ),
                          decoration: BoxDecoration(
                            borderRadius: BorderRadius.circular(10),
                            border: Border.all(
                              color: theme.disabledColor.withValues(alpha: 0.4),
                            ),
                          ),
                          child: Text(
                            l10n.languageComingSoonHeader,
                            style: theme.textTheme.labelSmall?.copyWith(
                              color: theme.disabledColor,
                            ),
                          ),
                        ),
                      ),
                  ],
                ],
              ),
            ),
          ],
        ),
      ),
    );
  }
}
