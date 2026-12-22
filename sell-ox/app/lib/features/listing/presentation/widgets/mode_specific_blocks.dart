import 'package:flutter/material.dart';
import 'package:sellox/core/theme/sellox_colors.dart';
import 'package:sellox/core/utils/inr_formatter.dart';
import 'package:sellox/features/listing/domain/listing_models.dart';
import 'package:sellox/features/listing/presentation/listing_strings.dart';

/// Renders mode-specific blocks (`real_estate`, `motors`, `gadgets`/`appliances`/`furniture`).
class ListingModeExtrasBlock extends StatelessWidget {
  const ListingModeExtrasBlock({
    super.key,
    required this.listing,
    required this.strings,
    required this.locale,
  });

  final ListingDetailModel listing;
  final ListingStrings strings;
  final Locale locale;

  @override
  Widget build(BuildContext context) {
    final mode = listing.modeKey.toLowerCase();
    if (mode == 'real_estate') {
      final conv = LandAreaConversion.fromAttributes(
        listing.attributes,
        priceInr: listing.priceInr,
      );
      if (conv == null) return const SizedBox.shrink();
      return _RealEstateConverterCard(
        conversion: conv,
        strings: strings,
        locale: locale,
      );
    }

    if (mode == 'motors') {
      return _MotorsEmiCard(
        priceInr: listing.priceInr,
        strings: strings,
        locale: locale,
      );
    }

    if (mode == 'gadgets' || mode == 'appliances' || mode == 'furniture') {
      return _SpecCalloutsCard(
        attributes: listing.attributes,
        strings: strings,
      );
    }

    return const SizedBox.shrink();
  }
}

class _RealEstateConverterCard extends StatelessWidget {
  const _RealEstateConverterCard({
    required this.conversion,
    required this.strings,
    required this.locale,
  });

  final LandAreaConversion conversion;
  final ListingStrings strings;
  final Locale locale;

  @override
  Widget build(BuildContext context) {
    return Card(
      margin: const EdgeInsets.only(bottom: 16),
      child: Padding(
        padding: const EdgeInsets.all(14),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: <Widget>[
            Text(
              strings.areaConverterTitle,
              style: Theme.of(context).textTheme.titleMedium,
            ),
            const SizedBox(height: 10),
            Wrap(
              spacing: 12,
              runSpacing: 8,
              children: <Widget>[
                _MetricPill(
                  label: 'Cents',
                  value: conversion.cents.toStringAsFixed(2),
                ),
                _MetricPill(
                  label: 'Sq.ft',
                  value: conversion.sqft.round().toString(),
                ),
                _MetricPill(
                  label: 'Acres',
                  value: conversion.acres.toStringAsFixed(3),
                ),
                if (conversion.inrPerCent != null)
                  _MetricPill(
                    label: '₹ / cent',
                    value: InrFormatter.formatCompact(
                      conversion.inrPerCent!,
                      locale: locale,
                    ),
                  ),
                if (conversion.inrPerSqft != null)
                  _MetricPill(
                    label: '₹ / sqft',
                    value: InrFormatter.formatCompact(
                      conversion.inrPerSqft!,
                      locale: locale,
                    ),
                  ),
              ],
            ),
          ],
        ),
      ),
    );
  }
}

class _MotorsEmiCard extends StatefulWidget {
  const _MotorsEmiCard({
    required this.priceInr,
    required this.strings,
    required this.locale,
  });

  final int priceInr;
  final ListingStrings strings;
  final Locale locale;

  @override
  State<_MotorsEmiCard> createState() => _MotorsEmiCardState();
}

class _MotorsEmiCardState extends State<_MotorsEmiCard> {
  double _downPct = 20;
  double _rate = 9.5;
  int _tenureMonths = 36;

  @override
  Widget build(BuildContext context) {
    final downPayment = (widget.priceInr * (_downPct / 100)).round();
    final principal = (widget.priceInr - downPayment).clamp(0, widget.priceInr);
    final estimate = MotorsEmiEstimate.calculate(
      principalInr: principal,
      annualRatePercent: _rate,
      tenureMonths: _tenureMonths,
    );

    return Card(
      margin: const EdgeInsets.only(bottom: 16),
      child: Padding(
        padding: const EdgeInsets.all(14),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: <Widget>[
            Text(
              widget.strings.emiEstimatorTitle,
              style: Theme.of(context).textTheme.titleMedium,
            ),
            const SizedBox(height: 8),
            Text(
              '${widget.strings.emiMonthlyLabel}: ${InrFormatter.formatExact(estimate.monthlyEmi, locale: widget.locale)} / mo',
              style: Theme.of(context).textTheme.titleLarge?.copyWith(
                    fontFeatures: const <FontFeature>[
                      FontFeature.tabularFigures(),
                    ],
                  ),
            ),
            const SizedBox(height: 8),
            Text(
              '${widget.strings.downPaymentLabel}: ${_downPct.round()}% (${InrFormatter.formatCompact(downPayment, locale: widget.locale)})',
            ),
            Slider(
              min: 0,
              max: 60,
              divisions: 12,
              value: _downPct,
              onChanged: (v) => setState(() => _downPct = v),
            ),
            Text('${widget.strings.interestRateLabel}: ${_rate.toStringAsFixed(1)}%'),
            Slider(
              min: 6,
              max: 18,
              divisions: 24,
              value: _rate,
              onChanged: (v) => setState(() => _rate = v),
            ),
            Row(
              children: <Widget>[
                Text('${widget.strings.tenureLabel}: '),
                const SizedBox(width: 8),
                Wrap(
                  spacing: 6,
                  children: <int>[12, 24, 36, 48, 60].map((m) {
                    return ChoiceChip(
                      label: Text('${m}m'),
                      selected: _tenureMonths == m,
                      onSelected: (_) => setState(() => _tenureMonths = m),
                    );
                  }).toList(growable: false),
                ),
              ],
            ),
          ],
        ),
      ),
    );
  }
}

class _SpecCalloutsCard extends StatelessWidget {
  const _SpecCalloutsCard({
    required this.attributes,
    required this.strings,
  });

  final Map<String, Object?> attributes;
  final ListingStrings strings;

  @override
  Widget build(BuildContext context) {
    final battery = (attributes['battery_health_pct'] as num?)?.toInt();
    final hasBill = attributes['bill_available'] == true;
    final hasBox = attributes['box_available'] == true;
    final warranty = attributes['warranty_status']?.toString();
    final pickupSize = attributes['pickup_size']?.toString();

    if (battery == null &&
        !hasBill &&
        !hasBox &&
        warranty == null &&
        pickupSize == null) {
      return const SizedBox.shrink();
    }

    return Card(
      margin: const EdgeInsets.only(bottom: 16),
      child: Padding(
        padding: const EdgeInsets.all(14),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: <Widget>[
            Text(
              strings.gadgetCalloutsTitle,
              style: Theme.of(context).textTheme.titleMedium,
            ),
            const SizedBox(height: 10),
            if (battery != null) ...<Widget>[
              Text('${strings.batteryHealth}: $battery%'),
              const SizedBox(height: 4),
              LinearProgressIndicator(
                value: (battery / 100).clamp(0.0, 1.0),
                color: battery >= 85
                    ? SellOxColors.verifiedGreen
                    : SellOxColors.cautionAmber,
              ),
              const SizedBox(height: 10),
            ],
            Wrap(
              spacing: 8,
              runSpacing: 8,
              children: <Widget>[
                if (hasBill)
                  Chip(
                    avatar: const Icon(Icons.receipt_long_rounded, size: 16),
                    label: Text(strings.billAvailable),
                  ),
                if (hasBox)
                  Chip(
                    avatar: const Icon(Icons.inventory_2_outlined, size: 16),
                    label: Text(strings.boxAvailable),
                  ),
                if (warranty != null && warranty.isNotEmpty)
                  Chip(
                    avatar: const Icon(Icons.verified_user_outlined, size: 16),
                    label: Text('${strings.warrantyLabel}: $warranty'),
                  ),
                if (pickupSize != null && pickupSize.isNotEmpty)
                  Chip(
                    avatar: const Icon(Icons.local_shipping_outlined, size: 16),
                    label: Text('${strings.pickupSizeLabel}: $pickupSize'),
                  ),
              ],
            ),
          ],
        ),
      ),
    );
  }
}

class _MetricPill extends StatelessWidget {
  const _MetricPill({
    required this.label,
    required this.value,
  });

  final String label;
  final String value;

  @override
  Widget build(BuildContext context) {
    return Container(
      padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 6),
      decoration: BoxDecoration(
        color: Theme.of(context).colorScheme.surfaceContainerHighest,
        borderRadius: BorderRadius.circular(8),
      ),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        mainAxisSize: MainAxisSize.min,
        children: <Widget>[
          Text(label, style: Theme.of(context).textTheme.bodySmall),
          Text(
            value,
            style: Theme.of(context).textTheme.titleSmall?.copyWith(
                  fontFeatures: const <FontFeature>[FontFeature.tabularFigures()],
                ),
          ),
        ],
      ),
    );
  }
}
