import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:sellox/core/l10n/generated/app_localizations.dart';
import 'package:sellox/core/l10n/locale_provider.dart';
import 'package:sellox/core/l10n/sellox_languages.dart';
import 'package:sellox/features/settings/application/settings_controller.dart';

/// Searchable list of all supported platform languages (native + English names).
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

  @override
  Widget build(BuildContext context) {
    final l10n = AppLocalizations.of(context);
    final current = ref.watch(localeProvider).languageCode;
    final q = _query.trim().toLowerCase();
    final items = SellOxLanguages.all.where((l) {
      if (q.isEmpty) return true;
      return l.englishName.toLowerCase().contains(q) ||
          l.nativeName.toLowerCase().contains(q) ||
          l.code == q;
    }).toList(growable: false);

    return SafeArea(
      child: SizedBox(
        height: MediaQuery.sizeOf(context).height * 0.78,
        child: Column(
          children: <Widget>[
            Padding(
              padding: const EdgeInsets.fromLTRB(16, 0, 16, 8),
              child: Text(
                l10n.languagePickerTitle,
                style: Theme.of(context).textTheme.titleLarge,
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
                style: Theme.of(context).textTheme.bodySmall,
              ),
            ),
            Expanded(
              child: ListView.builder(
                itemCount: items.length,
                itemBuilder: (ctx, i) {
                  final lang = items[i];
                  final selected = lang.code == current;
                  return ListTile(
                    key: ValueKey<String>('language_option_${lang.code}'),
                    minVerticalPadding: 12,
                    title: Text(lang.nativeName),
                    subtitle: Text(lang.englishName),
                    trailing: Row(
                      mainAxisSize: MainAxisSize.min,
                      children: <Widget>[
                        if (!lang.reviewed)
                          Container(
                            padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 2),
                            decoration: BoxDecoration(
                              borderRadius: BorderRadius.circular(10),
                              border: Border.all(color: Theme.of(ctx).dividerColor),
                            ),
                            child: Text(
                              l10n.languageBetaBadge,
                              style: Theme.of(ctx).textTheme.labelSmall,
                            ),
                          ),
                        if (selected) const Padding(
                          padding: EdgeInsets.only(left: 8),
                          child: Icon(Icons.check_circle_rounded),
                        ),
                      ],
                    ),
                    onTap: () async {
                      await ref
                          .read(settingsControllerProvider.notifier)
                          .switchLanguage(lang.code);
                      if (ctx.mounted) Navigator.of(ctx).pop();
                    },
                  );
                },
              ),
            ),
          ],
        ),
      ),
    );
  }
}
