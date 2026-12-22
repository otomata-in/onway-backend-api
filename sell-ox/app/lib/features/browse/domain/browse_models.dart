import 'package:flutter/foundation.dart';

/// Display layout mode persisted for `/browse` (`08 §6.4`).
enum BrowseLayoutMode {
  grid,
  list,
}

/// Paginated search result returned by [BrowseRepository].
@immutable
class BrowsePageResult<T> {
  const BrowsePageResult({
    required this.items,
    this.nextCursor,
    required this.hasMore,
    this.totalApprox,
  });

  final List<T> items;
  final String? nextCursor;
  final bool hasMore;
  final int? totalApprox;
}
