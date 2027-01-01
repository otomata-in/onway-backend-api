import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:sellox/core/api/generated/models.dart';
import 'package:sellox/core/auth/auth_state_provider.dart';
import 'package:sellox/features/browse/application/browse_controller.dart';
import 'package:sellox/features/browse/data/browse_repository.dart';

/// Listings the signed-in user has saved; always empty for guests.
final browseSavedListingsProvider =
    FutureProvider.autoDispose<List<ListingCardDto>>((ref) async {
  final isAuthenticated = ref.watch(isAuthenticatedProvider);
  // Refetch when a different account signs in.
  ref.watch(currentUserProvider.select((user) => user?.id));
  if (!isAuthenticated) {
    return const <ListingCardDto>[];
  }
  try {
    return await ref.watch(browseRepositoryProvider).fetchSavedListings();
  } on Object {
    // Optional rail: hide it rather than disturb the feed.
    return const <ListingCardDto>[];
  }
});

/// Feed listings in the same categories as the user's saved listings, without
/// the saved ones themselves. Backs the `Because you saved` rail.
final savedSuggestionsProvider =
    Provider.autoDispose<List<ListingCardDto>>((ref) {
  final saved = ref.watch(browseSavedListingsProvider).valueOrNull ??
      const <ListingCardDto>[];
  if (saved.isEmpty) {
    return const <ListingCardDto>[];
  }
  final savedIds = <String>{for (final item in saved) item.id};
  final categories = <String>{for (final item in saved) item.categoryKey};
  final feed = ref.watch(
    browseFeedControllerProvider.select((state) => state.items),
  );
  return feed
      .where(
        (item) =>
            categories.contains(item.categoryKey) && !savedIds.contains(item.id),
      )
      .take(4)
      .toList(growable: false);
});
