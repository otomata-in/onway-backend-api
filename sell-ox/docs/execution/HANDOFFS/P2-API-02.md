# Handoff: P2-API-02 — Fair-Price Intel & Heatmap

## Summary
Implemented fair-price estimate, k-anonymous price trend, k-anonymous spatial heatmap, and per-listing price insight endpoints using `@sellox/domain` `FairPriceService` and `@sellox/db` `queryPricePeers` / `queryHeatmapGrid`.

## Files Created
- [api/src/modules/intel/priceEstimate.ts](file:///home/akhilva/onway-api/sell-ox/api/src/modules/intel/priceEstimate.ts) — `GET /v1/intel/price-estimate` returning `PriceEstimateResponseSchema` with IQR band and `suppressed: true` when comps `< 5`.
- [api/src/modules/intel/priceTrend.ts](file:///home/akhilva/onway-api/sell-ox/api/src/modules/intel/priceTrend.ts) — `GET /v1/intel/price-trend` enforcing k-anonymity (`sampleCount < MIN_HEATMAP_K_ANONYMITY` nulls `medianInr`, `p25Inr`, `p75Inr`).
- [api/src/modules/map/heatmap.ts](file:///home/akhilva/onway-api/sell-ox/api/src/modules/map/heatmap.ts) — `GET /v1/map/heatmap` enforcing k-anonymity on `queryHeatmapGrid` cells (nulls `value` and `medianInr` when suppressed).
- [api/src/modules/listings/priceInsight.ts](file:///home/akhilva/onway-api/sell-ox/api/src/modules/listings/priceInsight.ts) — `GET /v1/listings/:id/price-insight` returning `PriceInsightDtoSchema` (404 when listing missing/deleted).
- [api/test/p2_core_apis.test.ts](file:///home/akhilva/onway-api/sell-ox/api/test/p2_core_apis.test.ts) — tests verifying IQR verdict mapping and k-anonymity suppression.

## Notes
- `api/src/modules/index.ts` was intentionally NOT modified so all P2 API modules can be wired together after `P2-API-03/05/06`.
