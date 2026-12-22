import 'package:flutter_test/flutter_test.dart';
import 'package:sellox/features/listing/domain/listing_models.dart';

void main() {
  test('reads the GeoJSON polygon boundary sent by the API', () {
    final model = ListingDetailModel.fromJson(<String, Object?>{
      'id': 'a',
      'boundary': <String, Object?>{
        'type': 'Polygon',
        'coordinates': <Object?>[
          <Object?>[
            <Object?>[76.1, 10.1],
            <Object?>[76.2, 10.1],
            <Object?>[76.2, 10.2],
            <Object?>[76.1, 10.1],
          ],
        ],
      },
    });

    expect(model.boundary, hasLength(4));
    expect(model.boundary.first.lat, 10.1);
    expect(model.boundary.first.lng, 76.1);
  });
}
