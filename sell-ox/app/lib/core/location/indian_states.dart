import 'package:flutter/foundation.dart';
import 'package:latlong2/latlong.dart';
import 'package:sellox/core/api/generated/models.dart';

/// Geographic bounds and default camera center for an Indian State or Union Territory.
@immutable
class IndianStateArea {
  const IndianStateArea({
    required this.name,
    required this.minLat,
    required this.minLng,
    required this.maxLat,
    required this.maxLng,
  });

  final String name;
  final double minLat;
  final double minLng;
  final double maxLat;
  final double maxLng;

  LatLng get center => LatLng((minLat + maxLat) / 2, (minLng + maxLng) / 2);

  GeoBoundsDto get bbox => GeoBoundsDto(
        minLat: minLat,
        minLng: minLng,
        maxLat: maxLat,
        maxLng: maxLng,
      );
}

/// Canonical bounding box for pan-India discovery (`All India`).
const IndianStateArea kAllIndiaArea = IndianStateArea(
  name: 'All India',
  minLat: 6.5,
  minLng: 68.1,
  maxLat: 35.7,
  maxLng: 97.4,
);

/// Searchable list of Indian States & Union Territories for state-level filtering.
const List<IndianStateArea> kIndianStates = <IndianStateArea>[
  IndianStateArea(name: 'Kerala', minLat: 8.18, minLng: 74.85, maxLat: 12.79, maxLng: 77.42),
  IndianStateArea(name: 'Tamil Nadu', minLat: 8.07, minLng: 76.23, maxLat: 13.56, maxLng: 80.35),
  IndianStateArea(name: 'Karnataka', minLat: 11.59, minLng: 74.05, maxLat: 18.45, maxLng: 78.59),
  IndianStateArea(name: 'Andhra Pradesh', minLat: 12.62, minLng: 76.76, maxLat: 19.16, maxLng: 84.78),
  IndianStateArea(name: 'Telangana', minLat: 15.83, minLng: 77.23, maxLat: 19.92, maxLng: 81.32),
  IndianStateArea(name: 'Maharashtra', minLat: 15.60, minLng: 72.66, maxLat: 22.03, maxLng: 80.90),
  IndianStateArea(name: 'Goa', minLat: 14.90, minLng: 73.68, maxLat: 15.80, maxLng: 74.34),
  IndianStateArea(name: 'Gujarat', minLat: 20.12, minLng: 68.18, maxLat: 24.71, maxLng: 74.47),
  IndianStateArea(name: 'Rajasthan', minLat: 23.06, minLng: 69.48, maxLat: 30.20, maxLng: 78.26),
  IndianStateArea(name: 'Madhya Pradesh', minLat: 21.08, minLng: 74.03, maxLat: 26.87, maxLng: 82.81),
  IndianStateArea(name: 'Uttar Pradesh', minLat: 23.87, minLng: 77.08, maxLat: 30.41, maxLng: 84.63),
  IndianStateArea(name: 'Delhi (NCT)', minLat: 28.40, minLng: 76.84, maxLat: 28.88, maxLng: 77.35),
  IndianStateArea(name: 'Haryana', minLat: 27.65, minLng: 74.46, maxLat: 30.93, maxLng: 77.60),
  IndianStateArea(name: 'Punjab', minLat: 29.53, minLng: 73.88, maxLat: 32.51, maxLng: 76.94),
  IndianStateArea(name: 'Himachal Pradesh', minLat: 30.38, minLng: 75.59, maxLat: 33.25, maxLng: 79.01),
  IndianStateArea(name: 'Uttarakhand', minLat: 28.71, minLng: 77.57, maxLat: 31.46, maxLng: 81.04),
  IndianStateArea(name: 'Jammu & Kashmir', minLat: 32.27, minLng: 73.76, maxLat: 35.10, maxLng: 76.80),
  IndianStateArea(name: 'West Bengal', minLat: 21.52, minLng: 85.82, maxLat: 27.22, maxLng: 89.88),
  IndianStateArea(name: 'Odisha', minLat: 17.81, minLng: 81.39, maxLat: 22.57, maxLng: 87.48),
  IndianStateArea(name: 'Bihar', minLat: 24.29, minLng: 83.32, maxLat: 27.52, maxLng: 88.29),
  IndianStateArea(name: 'Jharkhand', minLat: 21.97, minLng: 83.32, maxLat: 25.33, maxLng: 87.95),
  IndianStateArea(name: 'Chhattisgarh', minLat: 17.78, minLng: 80.24, maxLat: 24.10, maxLng: 84.40),
  IndianStateArea(name: 'Assam', minLat: 24.13, minLng: 89.70, maxLat: 27.97, maxLng: 96.01),
  IndianStateArea(name: 'Meghalaya', minLat: 25.03, minLng: 89.82, maxLat: 26.12, maxLng: 92.80),
  IndianStateArea(name: 'Tripura', minLat: 22.94, minLng: 91.15, maxLat: 24.54, maxLng: 92.34),
  IndianStateArea(name: 'Manipur', minLat: 23.83, minLng: 92.98, maxLat: 25.68, maxLng: 94.75),
  IndianStateArea(name: 'Nagaland', minLat: 25.20, minLng: 93.33, maxLat: 27.04, maxLng: 95.24),
  IndianStateArea(name: 'Mizoram', minLat: 21.94, minLng: 92.26, maxLat: 24.52, maxLng: 93.44),
  IndianStateArea(name: 'Arunachal Pradesh', minLat: 26.65, minLng: 91.59, maxLat: 29.46, maxLng: 97.41),
  IndianStateArea(name: 'Sikkim', minLat: 27.08, minLng: 88.01, maxLat: 28.13, maxLng: 88.92),
  IndianStateArea(name: 'Puducherry', minLat: 11.75, minLng: 79.60, maxLat: 12.05, maxLng: 79.88),
  IndianStateArea(name: 'Chandigarh', minLat: 30.67, minLng: 76.71, maxLat: 30.80, maxLng: 76.85),
  IndianStateArea(name: 'Ladakh', minLat: 32.25, minLng: 75.50, maxLat: 35.80, maxLng: 79.80),
  IndianStateArea(name: 'Andaman & Nicobar', minLat: 6.75, minLng: 92.20, maxLat: 13.68, maxLng: 93.95),
  IndianStateArea(name: 'Lakshadweep', minLat: 8.25, minLng: 72.10, maxLat: 11.80, maxLng: 73.70),
];

/// Looks up an [IndianStateArea] by name (case-insensitive).
IndianStateArea? findIndianStateByName(String? name) {
  if (name == null || name.trim().isEmpty) return null;
  final target = name.trim().toLowerCase();
  for (final state in kIndianStates) {
    if (state.name.toLowerCase() == target) {
      return state;
    }
  }
  return null;
}

