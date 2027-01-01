import 'dart:async';

import 'package:flutter/material.dart';
import 'package:sellox/core/l10n/generated/app_localizations.dart';
import 'package:flutter_localizations/flutter_localizations.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:sellox/core/api/generated/enums.dart';
import 'package:sellox/core/api/generated/models.dart';
import 'package:sellox/core/mode/visible_when_evaluator.dart';
import 'package:sellox/core/theme/sellox_mode_theme_extension.dart';
import 'package:sellox/core/widgets/sx_facet_filter_sheet.dart';
import 'package:sellox/core/widgets/sx_schema_form_field.dart';

CategorySchemaDto _sampleSchema() {
  return const CategorySchemaDto(
    categoryKey: 'motors.car',
    modeKey: ModeKey.motors,
    schemaVersion: 1,
    name: LocalizedText(en: 'Cars', ml: 'കാറുകൾ'),
    allowedListingTypes: <ListingType>[ListingType.sale, ListingType.rent],
    requiresCondition: true,
    fields: <CategoryFieldDef>[
      CategoryFieldDef(
        key: 'brand',
        type: CategoryFieldType.string,
        label: LocalizedText(en: 'Brand', ml: 'ബ്രാൻഡ്'),
        requiredForPublish: true,
        validation: CategoryFieldValidation(minLength: 2, maxLength: 40),
        uiHint: CategoryFieldUiHint(
          group: 'basic',
          widget: CategoryFieldUiHintWidget.text,
          placeholder: LocalizedText(en: 'e.g. Maruti', ml: 'ഉദാ. മാരുതി'),
        ),
      ),
      CategoryFieldDef(
        key: 'year',
        type: CategoryFieldType.integer,
        label: LocalizedText(en: 'Year', ml: 'വർഷം'),
        requiredForPublish: true,
        validation: CategoryFieldValidation(min: 2000, max: 2026),
        uiHint: CategoryFieldUiHint(
          group: 'basic',
          widget: CategoryFieldUiHintWidget.number,
        ),
      ),
      CategoryFieldDef(
        key: 'engine_cc',
        type: CategoryFieldType.number,
        label: LocalizedText(en: 'Engine', ml: 'എഞ്ചിൻ'),
        unit: CategoryFieldUnit(en: 'cc', ml: 'സിസി'),
        validation: CategoryFieldValidation(min: 50, max: 6000),
      ),
      CategoryFieldDef(
        key: 'fuel_type',
        type: CategoryFieldType.enumValue,
        label: LocalizedText(en: 'Fuel Type', ml: 'ഇന്ധന തരം'),
        options: <CategoryFieldOption>[
          CategoryFieldOption(
            value: 'petrol',
            label: LocalizedText(en: 'Petrol', ml: 'പെട്രോൾ'),
          ),
          CategoryFieldOption(
            value: 'diesel',
            label: LocalizedText(en: 'Diesel', ml: 'ഡീസൽ'),
          ),
          CategoryFieldOption(
            value: 'electric',
            label: LocalizedText(en: 'Electric', ml: 'ഇലക്ട്രിക്'),
          ),
        ],
        uiHint: CategoryFieldUiHint(
          group: 'specs',
          widget: CategoryFieldUiHintWidget.chips,
        ),
      ),
      CategoryFieldDef(
        key: 'battery_kwh',
        type: CategoryFieldType.number,
        label: LocalizedText(en: 'Battery Capacity', ml: 'ബാറ്ററി ശേഷി'),
        unit: CategoryFieldUnit(en: 'kWh', ml: 'kWh'),
        visibleWhen: CategoryVisibleWhen(
          fieldKey: 'fuel_type',
          op: VisibleWhenOperator.eq,
          value: 'electric',
        ),
      ),
      CategoryFieldDef(
        key: 'features',
        type: CategoryFieldType.multiEnum,
        label: LocalizedText(en: 'Features', ml: 'സവിശേഷതകൾ'),
        options: <CategoryFieldOption>[
          CategoryFieldOption(
            value: 'abs',
            label: LocalizedText(en: 'ABS', ml: 'എബിഎസ്'),
          ),
          CategoryFieldOption(
            value: 'sunroof',
            label: LocalizedText(en: 'Sunroof', ml: 'സൺറൂഫ്'),
          ),
        ],
      ),
      CategoryFieldDef(
        key: 'insurance_active',
        type: CategoryFieldType.boolean,
        label: LocalizedText(en: 'Insurance Active', ml: 'ഇൻഷുറൻസ് ഉണ്ട്'),
      ),
      CategoryFieldDef(
        key: 'registration_date',
        type: CategoryFieldType.date,
        label: LocalizedText(en: 'Registration Date', ml: 'രജിസ്ട്രേഷൻ തീയതി'),
      ),
    ],
    facets: <CategoryFacetConfig>[
      CategoryFacetConfig(
        fieldKey: 'year',
        filterType: CategoryFacetFilterType.range,
        priority: 1,
        presets: <CategoryFacetPreset>[
          CategoryFacetPreset(
            label: LocalizedText(en: '2020+', ml: '2020+'),
            min: 2020,
            max: 2026,
          ),
        ],
      ),
      CategoryFacetConfig(
        fieldKey: 'fuel_type',
        filterType: CategoryFacetFilterType.multiEnum,
        priority: 2,
      ),
      CategoryFacetConfig(
        fieldKey: 'insurance_active',
        filterType: CategoryFacetFilterType.boolean,
        priority: 3,
      ),
    ],
  );
}

Widget _wrap({
  required Widget child,
  Locale locale = const Locale('en'),
  Brightness brightness = Brightness.light,
  double textScale = 1.0,
}) {
  return MaterialApp(
    locale: locale,
    supportedLocales: const <Locale>[Locale('en'), Locale('ml')],
    localizationsDelegates: const <LocalizationsDelegate<dynamic>>[
      AppLocalizations.delegate,
      GlobalMaterialLocalizations.delegate,
      GlobalWidgetsLocalizations.delegate,
      GlobalCupertinoLocalizations.delegate,
    ],
    theme: buildSellOxTheme(
      modeKey: 'motors',
      brightness: brightness,
      locale: locale,
    ),
    home: MediaQuery(
      data: MediaQueryData(
        size: const Size(390, 844),
        textScaler: TextScaler.linear(textScale),
      ),
      child: Scaffold(
        body: SingleChildScrollView(
          padding: const EdgeInsets.all(16),
          child: child,
        ),
      ),
    ),
  );
}

void main() {
  group('VisibleWhenEvaluator', () {
    test('evaluates eq, neq, in, not_in rules correctly', () {
      const vals = <String, Object?>{'fuel_type': 'electric', 'year': 2023};

      expect(
        VisibleWhenEvaluator.evaluateRaw(
          fieldKey: 'fuel_type',
          op: 'eq',
          expectedValue: 'electric',
          values: vals,
        ),
        isTrue,
      );
      expect(
        VisibleWhenEvaluator.evaluateRaw(
          fieldKey: 'fuel_type',
          op: 'neq',
          expectedValue: 'petrol',
          values: vals,
        ),
        isTrue,
      );
      expect(
        VisibleWhenEvaluator.evaluateRaw(
          fieldKey: 'fuel_type',
          op: 'in',
          expectedValue: <String>['electric', 'hybrid'],
          values: vals,
        ),
        isTrue,
      );
      expect(
        VisibleWhenEvaluator.evaluateRaw(
          fieldKey: 'fuel_type',
          op: 'not_in',
          expectedValue: <String>['petrol', 'diesel'],
          values: vals,
        ),
        isTrue,
      );
      expect(
        VisibleWhenEvaluator.evaluateRaw(
          fieldKey: 'fuel_type',
          op: 'not_in',
          expectedValue: <String>['electric', 'diesel'],
          values: vals,
        ),
        isFalse,
      );
    });

    test('validates required and numeric bounds in en and ml', () {
      final yearField =
          _sampleSchema().fields.firstWhere((f) => f.key == 'year');

      expect(
        VisibleWhenEvaluator.validateFieldValue(
          yearField,
          null,
          locale: const Locale('en'),
        ),
        'Year is required',
      );
      expect(
        VisibleWhenEvaluator.validateFieldValue(
          yearField,
          1990,
          locale: const Locale('en'),
        ),
        'Minimum value is 2000',
      );
      expect(
        VisibleWhenEvaluator.validateFieldValue(
          yearField,
          2030,
          locale: const Locale('ml'),
        ),
        'പരമാവധി 2026 വരെ മാത്രം',
      );
      expect(
        VisibleWhenEvaluator.validateFieldValue(
          yearField,
          2022,
          locale: const Locale('en'),
        ),
        isNull,
      );
    });
  });

  group('SxSchemaFormField', () {
    testWidgets(
      'renders all field types and toggles visibleWhen cleanly at 2.0x in en/ml',
      (tester) async {
        final schema = _sampleSchema();

        for (final locale in const <Locale>[Locale('en'), Locale('ml')]) {
          for (final brightness in Brightness.values) {
            var values = <String, Object?>{'fuel_type': 'petrol'};

            await tester.pumpWidget(
              StatefulBuilder(
                builder: (context, setState) {
                  return _wrap(
                    locale: locale,
                    brightness: brightness,
                    textScale: 2.0,
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: schema.fields.map((field) {
                        return Padding(
                          padding: const EdgeInsets.only(bottom: 12),
                          child: SxSchemaFormField(
                            field: field,
                            value: values[field.key],
                            allValues: values,
                            locale: locale,
                            isAiPrefilled: field.key == 'brand',
                            onChanged: (next) {
                              setState(() {
                                values = Map<String, Object?>.of(values)
                                  ..[field.key] = next;
                              });
                            },
                          ),
                        );
                      }).toList(),
                    ),
                  );
                },
              ),
            );
            await tester.pumpAndSettle();

            final batteryLabel = locale.languageCode == 'ml'
                ? 'ബാറ്ററി ശേഷി'
                : 'Battery Capacity';
            // Hidden while fuel_type == petrol
            expect(find.text(batteryLabel), findsNothing);

            // Switch to electric -> battery_kwh appears!
            final electricLabel =
                locale.languageCode == 'ml' ? 'ഇലക്ട്രിക്' : 'Electric';
            await tester.ensureVisible(find.text(electricLabel));
            await tester.tap(find.text(electricLabel));
            await tester.pumpAndSettle();

            expect(find.text(batteryLabel), findsOneWidget);
            expect(tester.takeException(), isNull);
          }
        }
      },
    );
  });

  group('SxFacetFilterSheet', () {
    testWidgets(
      'generates attr.* range sliders & multi-select chips with Apply/Reset',
      (tester) async {
        Map<String, Object?>? applied;
        var resetCalled = false;

        await tester.pumpWidget(
          _wrap(
            locale: const Locale('en'),
            textScale: 1.5,
            child: SxFacetFilterSheet(
              schema: _sampleSchema(),
              liveCount: 42,
              onApply: (filters) => applied = filters,
              onReset: () => resetCalled = true,
            ),
          ),
        );
        await tester.pumpAndSettle();

        expect(find.byType(RangeSlider), findsOneWidget);
        expect(find.text('Petrol'), findsOneWidget);
        expect(find.text('2020+'), findsOneWidget);

        await tester.tap(find.text('2020+'));
        await tester.pumpAndSettle();

        await tester.tap(find.text('Petrol'));
        await tester.pumpAndSettle();

        await tester.tap(find.text('Show 42 Listings'));
        await tester.pumpAndSettle();

        expect(applied, isNotNull);
        expect(applied!['attr.year'], <String, num>{'min': 2020, 'max': 2026});
        expect(applied!['attr.fuel_type'], <String>['petrol']);

        // Reset button in bottom bar
        await tester.tap(find.text('Reset').last);
        await tester.pumpAndSettle();
        expect(resetCalled, isTrue);

        expect(tester.takeException(), isNull);
      },
    );

    testWidgets('renders cleanly in Malayalam dark mode at 2.0x text scale',
        (tester) async {
      await tester.pumpWidget(
        _wrap(
          locale: const Locale('ml'),
          brightness: Brightness.dark,
          textScale: 2.0,
          child: SxFacetFilterSheet(
            schema: _sampleSchema(),
            liveCount: 12,
            onApply: (_) {},
          ),
        ),
      );
      await tester.pumpAndSettle();

      expect(find.text('ഫിൽട്ടറുകൾ'), findsOneWidget);
      expect(find.text('12 പരസ്യങ്ങൾ കാണിക്കുക'), findsOneWidget);
      expect(tester.takeException(), isNull);
    });

    Future<void> pumpSheet(
      WidgetTester tester, {
      CategorySchemaDto? schema,
      Future<int?> Function(Map<String, Object?>)? countFor,
      Map<String, Object?> initialFilters = const <String, Object?>{},
      ValueChanged<Map<String, Object?>>? onApply,
    }) async {
      await tester.pumpWidget(
        _wrap(
          locale: const Locale('en'),
          child: SxFacetFilterSheet(
            schema: schema ?? _sampleSchema(),
            initialFilters: initialFilters,
            countFor: countFor,
            onApply: onApply ?? (_) {},
          ),
        ),
      );
      await tester.pumpAndSettle();
    }

    CategorySchemaDto schemaWithFacets(
      List<CategoryFacetConfig> facets, {
      List<CategoryFieldDef> extraFields = const <CategoryFieldDef>[],
    }) {
      final base = _sampleSchema();
      return base.copyWith(
        fields: <CategoryFieldDef>[...base.fields, ...extraFields],
        facets: facets,
      );
    }

    testWidgets('live count follows the draft', (tester) async {
      final drafts = <Map<String, Object?>>[];
      await pumpSheet(
        tester,
        countFor: (draft) async {
          drafts.add(draft);
          return draft.containsKey('attr.fuel_type') ? 1 : 6;
        },
      );
      expect(find.text('Show 6 Listings'), findsOneWidget);

      await tester.tap(find.text('Petrol'));
      await tester.pump();
      expect(find.text('Apply Filters'), findsOneWidget);
      await tester.pump(const Duration(milliseconds: 400));
      await tester.pump();
      expect(find.text('Show 1 Listing'), findsOneWidget);
      expect(drafts.last['attr.fuel_type'], <String>['petrol']);

      await tester.tap(find.text('Reset').last);
      await tester.pump(const Duration(milliseconds: 400));
      await tester.pump();
      expect(find.text('Show 6 Listings'), findsOneWidget);
    });

    testWidgets('ignores a stale count that arrives late', (tester) async {
      final replies = <Completer<int?>>[];
      await pumpSheet(
        tester,
        countFor: (_) {
          final reply = Completer<int?>();
          replies.add(reply);
          return reply.future;
        },
      );
      await tester.tap(find.text('Petrol'));
      await tester.pump(const Duration(milliseconds: 400));
      expect(replies, hasLength(2));

      replies[1].complete(3);
      await tester.pump();
      replies[0].complete(99);
      await tester.pump();
      expect(find.text('Show 3 Listings'), findsOneWidget);

      await tester.tap(find.text('Diesel'));
      await tester.pump(const Duration(milliseconds: 400));
      await tester.pumpWidget(const SizedBox.shrink());
      replies[2].complete(5);
      await tester.pump();
      expect(tester.takeException(), isNull);
    });

    testWidgets('null or failed count falls back to a working Apply button',
        (tester) async {
      var applied = 0;
      await pumpSheet(
        tester,
        countFor: (draft) async =>
            draft.isEmpty ? null : throw StateError('offline'),
        onApply: (_) => applied++,
      );
      await tester.tap(find.text('Apply Filters'));
      await tester.tap(find.text('Petrol'));
      await tester.pump(const Duration(milliseconds: 400));
      await tester.pump();
      await tester.tap(find.text('Apply Filters'));
      expect(applied, 2);
      expect(tester.takeException(), isNull);
    });

    testWidgets('brand is a text filter that applies, prefills and resets',
        (tester) async {
      Map<String, Object?>? applied;
      await pumpSheet(
        tester,
        schema: schemaWithFacets(const <CategoryFacetConfig>[
          CategoryFacetConfig(
            fieldKey: 'brand',
            filterType: CategoryFacetFilterType.exact,
            priority: 1,
          ),
        ]),
        initialFilters: const <String, Object?>{
          'attr.brand': <String>['Honda'],
        },
        onApply: (filters) => applied = filters,
      );
      final field = find.byKey(const ValueKey<String>('facet_text_brand'));
      expect(find.text('Honda'), findsOneWidget);
      expect(
        tester.getSize(field).height,
        greaterThanOrEqualTo(48),
      );

      await tester.enterText(field, '  Maruti, Suzuki ');
      await tester.tap(find.text('Apply Filters'));
      expect(applied, <String, Object?>{'attr.brand': 'Maruti Suzuki'});

      await tester.tap(find.text('Reset').last);
      await tester.pump();
      expect(tester.widget<TextField>(field).controller!.text, isEmpty);
      await tester.tap(find.text('Apply Filters'));
      expect(applied, isEmpty);
    });

    testWidgets('hides an option facet that has no options', (tester) async {
      await pumpSheet(
        tester,
        schema: schemaWithFacets(
          const <CategoryFacetConfig>[
            CategoryFacetConfig(
              fieldKey: 'colour',
              filterType: CategoryFacetFilterType.multiEnum,
              priority: 1,
            ),
          ],
          extraFields: const <CategoryFieldDef>[
            CategoryFieldDef(
              key: 'colour',
              type: CategoryFieldType.enumValue,
              label: LocalizedText(en: 'Colour', ml: 'നിറം'),
            ),
          ],
        ),
      );
      expect(find.text('Colour'), findsNothing);
      expect(
        find.text('No additional filters for this category.'),
        findsOneWidget,
      );
    });
  });
}
