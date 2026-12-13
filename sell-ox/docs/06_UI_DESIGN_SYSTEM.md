# 06 — UI Design System & Spatial Component Specification

> **Status:** Draft v1.0 — ready for engineering implementation (`app/lib/core/theme/` & `app/lib/core/widgets/`)
> **Date:** December 13, 2026
> **Contract Authority:** Strictly conforms to [00_FOUNDATION_DECISIONS.md](./00_FOUNDATION_DECISIONS.md) (`§4.1`, `§5`, `§12`, `D-21`, `D-23`, `D-24`), [INITIAL_PLAN.md](./INITIAL_PLAN.md) (`§6–§8`), [01_PRODUCT_REQUIREMENTS.md](./01_PRODUCT_REQUIREMENTS.md) (`§7–§8`), and [04_BACKEND_API_SPEC.md](./04_BACKEND_API_SPEC.md) (DTO alignment).

---

## Table of Contents

1. [Design Philosophy & Brand Identity](#1-design-philosophy--brand-identity)
2. [Color & Per-Mode Theme Tokens (`SxColors` & `SxModeTheme`)](#2-color--per-mode-theme-tokens-sxcolors--sxmodetheme)
3. [Typography, Indian Numbering & Dual-Script (`en` + `ml`) Scale (`SxTypography`)](#3-typography-indian-numbering--dual-script-en--ml-scale-sxtypography)
4. [Spacing, Radius, Elevation, Grid & Motion (`SxSpacing`, `SxRadius`, `SxElevation`, `SxDurations`, `SxCurves`)](#4-spacing-radius-elevation-grid--motion-sxspacing-sxradius-sxelevation-sxdurations-sxcurves)
5. [Spatial & Map Visual System](#5-spatial--map-visual-system)
6. [Core Component Library Catalog (`Sx*`)](#6-core-component-library-catalog-sx)
7. [Screen Layout Wireframes & Responsive Rules](#7-screen-layout-wireframes--responsive-rules)
8. [Accessibility (`WCAG 2.1 AA`), Localization (`en`/`ml`) & Dark Mode Rules](#8-accessibility-wcag-21-aa-localization-enml--dark-mode-rules)
9. [Proposed Contract Changes](#9-proposed-contract-changes)

---

## 1. Design Philosophy & Brand Identity

### 1.1 "Crisp Spatial Commerce"

Sell-Ox is a map-first, AI-native classifieds marketplace designed first for outdoor daylight use across Kerala (Thiruvananthapuram, Kochi, and highway/semi-urban corridors) and rapid one-handed mode switching. Its visual language is **Crisp Spatial Commerce**, built on four non-negotiable principles:

1. **Daylight Legibility First:** Outdoor mobile glare washes out low-contrast grays and pastel fills. Sell-Ox pairs a bright cool-slate canvas (`#F8FAFC`) and crisp `#FFFFFF` elevated surfaces with deep slate-navy ink (`#0F172A`, `17.85:1` contrast on surface) and high-saturation, crisp-bordered map pills.
2. **Mode Tinting Without Rainbow Fatigue (90 / 8 / 2 Rule):**
   - **90% Neutral Structural Canvas:** Backgrounds, cards, body typography, and map base tiles remain calm slate/white (or midnight slate in dark mode) so user-uploaded listing photos stay the focal point.
   - **8% Mode Identity Accent:** Switching modes via the top bar (`all`, `real_estate`, `motors`, `gadgets`, `appliances`, `furniture`, and Phase 3 modes) re-tints only high-signal anchors — top mode pill, active bottom nav disc, primary CTAs, active filter chips, map pin accents, and plot boundary polygons.
   - **2% Semantic Signal:** Reserved exclusively for `PriceVerdict` badges, verification shields, scam/risk warnings, and understated `PROMOTED` markers.
3. **Zero Promotional Clutter:** No banner ads, no blinking ribbons, no full-screen promo popups. Boosted listings (`TOP_7D`, `BOOST_7D`, `BOOST_3D`) obey strict caps (`<= 15%` / max 30 pins per map viewport, max 2 per 20-item Browse page; `04 §2.4`) and wear an understated warm-amber `Promoted` / `പ്രൊമോട്ട് ചെയ്തത്` tag.
4. **Spatial Continuity & Thumb-Zone Ergonomics:** Switching between `/explore` (Map) and `/browse` (List) preserves active filters, radius, drawn polygon, and selected item context. Primary browsing actions (bottom nav, map peek carousel, filter/action sheets) anchor inside the lower `45%` thumb-reach zone.

### 1.2 Brand Identity Marks

- **Wordmark:** **Sell-Ox** (`sellox` in code/packages, `sellox://` deep links). Never write `SELLOX` in all-caps inside Malayalam UI; pair the compact geometric **Ox-horn monogram** (`24×24 dp`) with the active mode pill in `SxModeSwitcherBar`.
- **Voice & Microcopy:** Direct, transparent, non-pushy. Show real facts (`"Based on 23 similar bikes within 20 km"`, `"Photo taken in Sell-Ox"`, `"Approximate area (~400 m)"`).

---

## 2. Color & Per-Mode Theme Tokens (`SxColors` & `SxModeTheme`)

All contrast ratios below are verified via WCAG 2.1 relative luminance math (`>= 4.5:1` for normal body/UI text, `>= 3.0:1` for large text `>= 18sp` / bold `>= 14sp` and graphical UI components/borders).

### 2.1 Neutral Surface & Ink Palette (`SxColors`)

| Token | Light Hex | Light Usage & Verified Contrast | Dark Hex | Dark Usage & Verified Contrast |
|---|---|---|---|---|
| `canvas` | `#F8FAFC` | App scaffold background, Browse grid backdrop | `#0B1120` | Deep midnight scaffold (reduces OLED halation outdoors/night) |
| `surface` | `#FFFFFF` | Cards, bottom nav, top bar, sheets, input fills | `#111827` | Primary card/sheet/bar fill (`+1` luminance step) |
| `surfaceMuted` | `#F1F5F9` | Recessed chip wells, spec table alternating rows, skeleton base | `#1E293B` | Recessed wells, secondary input backgrounds, chat incoming bubbles |
| `surfaceElevated` | `#FFFFFF` | Floating overlays, peek cards, menus (+ elevation shadow) | `#1F2937` | Floating overlays, modal sheets, peek cards (`+2` step + `1dp` rim) |
| `inkPrimary` | `#0F172A` | Headlines, prices, primary labels (**17.85:1** on `surface`, **17.06:1** on `canvas`) | `#F8FAFC` | Primary text/prices (**18.00:1** on `canvas`, **16.96:1** on `surface`) |
| `inkSecondary` | `#475569` | Subtitles, spec values, secondary metadata (**7.58:1** on `surface`, **6.92:1** on `surfaceMuted`) | `#CBD5E1` | Subtitles, spec values (**12.68:1** on `canvas`, **9.85:1** on `surfaceMuted`) |
| `inkMuted` | `#64748B` | Captions, timestamps on `surface`/`canvas` (**4.76:1** on `surface`, **4.55:1** on `canvas`). *Rule: use `inkSecondary` on `surfaceMuted` (`#64748B` on `#F1F5F9` is 4.34:1).* | `#94A3B8` | Captions, timestamps (**7.34:1** on `canvas`, **5.71:1** on `surfaceMuted`) |
| `borderSubtle` | `#E2E8F0` | Hairline dividers (`1dp`), decorative card outlines | `#1E293B` | Hairline dividers (`1dp`), dark-mode card rim |
| `borderStrong` | `#7A889B` | Interactive input outlines, checkboxes, chip borders (**3.61:1** on `surface`, **3.45:1** on `canvas`, **3.29:1** on `surfaceMuted`) | `#64748B` | Interactive input borders, focus edges (**3.73:1** on `surface`, **3.07:1** on `surfaceMuted`) |
| `scrim` | `#0F172A` @ 48% (`#7A0F172A`) | Modal bottom sheet backdrop, gallery dimmer | `#020617` @ 68% (`#AD020617`) | Modal backdrop |

### 2.2 Per-Mode Theme Tokens (`SxModeTheme` — All 6 MVP + 5 Phase 3 Modes)

Canonical `primary` hexes come verbatim from [00_FOUNDATION_DECISIONS.md §4.1](./00_FOUNDATION_DECISIONS.md#41-modes).

> [!IMPORTANT]
> **WCAG AA Normal-Text Guarantee on Solid Fills:** Five canonical brand primaries (`real_estate` `#059669`, `appliances` `#0891B2`, `hobbies` `#0D9488`, `pets` `#D97706`, `free` `#16A34A`) achieve `3.19:1–3.77:1` against pure `#FFFFFF`, which passes WCAG AA for UI icons/borders and large bold headings (`>= 18sp` or `>= 14sp Bold`), **but falls below `4.5:1` for small `12–15sp` button/pin labels**. Therefore:
> - `primary` holds the exact canonical `00 §4.1` hex for brand accents, active borders (`pinBorder`), icons, polygon strokes, and gradient starts.
> - `ctaBg` automatically selects `primary` when `#FFFFFF` contrast is `>= 4.5:1`, and steps down one shade to `primaryDark` (`>= 5.02:1` with `#FFFFFF`) for filled buttons and selected pins containing small white text!
> - `onPrimary` defines the highest-contrast text color when text sits directly on unshifted `primary` (`#0F172A` for `pets`, `#FFFFFF` for modes paired with `ctaBg`/`primaryDark`).
> - In **Dark Mode**, surfaces swap to luminous `darkPrimary` (`5.95:1–10.63:1` on `#111827`) with `darkOnPrimary = #0B1120` (`6.31:1–11.28:1`), preventing halation glare.

#### Light Mode Tokens (MVP Modes)

| Mode Key (`00 §4.1`) | `primary` (Canonical) | `primarySoft` (Tint) | `primaryDark` (Pressed / `ctaBg`*) | `onPrimary` (on `ctaBg`) | `pinBg` / `pinBorder` | `badgeBg` / `badgeText` | `gradientStart` -> `gradientEnd` | Verified Contrast (`badgeText`/`badgeBg`, `#FFF`/`ctaBg`, `pinBorder`/`#FFF`) |
|---|---|---|---|---|---|---|---|---|
| `all` (MVP) | `#4F46E5` | `#EEF2FF` | `#3730A3` | `#FFFFFF` | `#FFFFFF` / `#4F46E5` | `#EEF2FF` / `#3730A3` | `#4F46E5` -> `#6366F1` | **8.88:1** · **6.29:1** (`primary`) · **6.29:1** |
| `real_estate` (MVP) | `#059669` | `#ECFDF5` | `#047857`\* | `#FFFFFF` | `#FFFFFF` / `#059669` | `#ECFDF5` / `#065F46` | `#059669` -> `#10B981` | **7.29:1** · **5.48:1** (`ctaBg`) · **3.77:1** (UI) |
| `motors` (MVP) | `#DC2626` | `#FEF2F2` | `#B91C1C` | `#FFFFFF` | `#FFFFFF` / `#DC2626` | `#FEF2F2` / `#991B1B` | `#DC2626` -> `#EF4444` | **7.60:1** · **4.83:1** (`primary`) · **4.83:1** |
| `gadgets` (MVP) | `#7C3AED` | `#F5F3FF` | `#6D28D9` | `#FFFFFF` | `#FFFFFF` / `#7C3AED` | `#F5F3FF` / `#5B21B6` | `#7C3AED` -> `#8B5CF6` | **8.19:1** · **5.70:1** (`primary`) · **5.70:1** |
| `appliances` (MVP) | `#0891B2` | `#ECFEFF` | `#0E7490`\* | `#FFFFFF` | `#FFFFFF` / `#0891B2` | `#ECFEFF` / `#155E75` | `#0891B2` -> `#06B6D4` | **6.99:1** · **5.36:1** (`ctaBg`) · **3.68:1** (UI) |
| `furniture` (MVP) | `#B45309` | `#FFFBEB` | `#92400E` | `#FFFFFF` | `#FFFFFF` / `#B45309` | `#FFFBEB` / `#78350F` | `#B45309` -> `#D97706` | **8.75:1** · **5.02:1** (`primary`) · **5.02:1** |

#### Light Mode Tokens (Phase 3 Modes)

| Mode Key (`00 §4.1`) | `primary` (Canonical) | `primarySoft` (Tint) | `primaryDark` (Pressed / `ctaBg`*) | `onPrimary` (on `ctaBg`) | `pinBg` / `pinBorder` | `badgeBg` / `badgeText` | `gradientStart` -> `gradientEnd` | Verified Contrast (`badgeText`/`badgeBg`, `#FFF`/`ctaBg`, `pinBorder`/`#FFF`) |
|---|---|---|---|---|---|---|---|---|
| `fashion` (P3) | `#DB2777` | `#FDF2F8` | `#BE185D` | `#FFFFFF` | `#FFFFFF` / `#DB2777` | `#FDF2F8` / `#9D174D` | `#DB2777` -> `#EC4899` | **7.22:1** · **4.60:1** (`primary`) · **4.60:1** |
| `hobbies` (P3) | `#0D9488` | `#F0FDFA` | `#0F766E`\* | `#FFFFFF` | `#FFFFFF` / `#0D9488` | `#F0FDFA` / `#115E59` | `#0D9488` -> `#14B8A6` | **7.27:1** · **5.47:1** (`ctaBg`) · **3.74:1** (UI) |
| `pets` (P3) | `#D97706` | `#FFFBEB` | `#B45309`\* | `#FFFFFF` (on `ctaBg`) / `#0F172A` (on `#D97706`) | `#FFFFFF` / `#D97706` | `#FFFBEB` / `#92400E` | `#D97706` -> `#F59E0B` | **6.84:1** · **5.02:1** (`ctaBg`, **5.60:1** `#0F172A`/`#D97706`) · **3.19:1** (UI) |
| `commercial` (P3) | `#475569` | `#F1F5F9` | `#334155` | `#FFFFFF` | `#FFFFFF` / `#475569` | `#F1F5F9` / `#1E293B` | `#475569` -> `#64748B` | **13.35:1** · **7.58:1** (`primary`) · **7.58:1** |
| `free` (P3) | `#16A34A` | `#F0FDF4` | `#15803D`\* | `#FFFFFF` | `#FFFFFF` / `#16A34A` | `#F0FDF4` / `#166534` | `#16A34A` -> `#22C55E` | **6.81:1** · **5.02:1** (`ctaBg`) · **3.30:1** (UI) |

*\*`ctaBg` uses `primaryDark` on `real_estate`, `appliances`, `hobbies`, `pets`, `free`, and `primary` on the remaining 6 modes.*

#### Dark Mode Overrides & Canonical Mode Icons (All 11 Modes)

| Mode Key | `darkPrimary` (Accent & `ctaBg`) | `darkOnPrimary` | `darkPrimarySoft` (`badgeBg`) | `darkBadgeText` | `darkPinBg` / `darkPinBorder` | Canonical `iconKey` / Flutter `IconData` | Verified Dark Contrast (`darkPrimary`/`#111827`, `#0B1120`/`darkPrimary`, `darkBadgeText`/`darkPrimarySoft`) |
|---|---|---|---|---|---|---|---|
| `all` | `#818CF8` | `#0B1120` | `#1E1B4B` | `#C7D2FE` | `#1F2937` / `#818CF8` | `ox_all` (`Icons.grid_view_rounded` fallback) | **5.95:1** · **6.31:1** · **10.72:1** |
| `real_estate` | `#34D399` | `#0B1120` | `#064E3B` | `#A7F3D0` | `#1F2937` / `#34D399` | `home_work` (`Icons.home_work_rounded`) | **9.23:1** · **9.79:1** · **7.58:1** |
| `motors` | `#F87171` | `#0B1120` | `#450A0A` | `#FECACA` | `#1F2937` / `#F87171` | `directions_car` (`Icons.directions_car_rounded`) | **6.41:1** · **6.81:1** · **11.16:1** |
| `gadgets` | `#A78BFA` | `#0B1120` | `#2E1065` | `#DDD6FE` | `#1F2937` / `#A78BFA` | `smartphone` (`Icons.smartphone_rounded`) | **6.52:1** · **6.92:1** · **10.97:1** |
| `appliances` | `#22D3EE` | `#0B1120` | `#083344` | `#A5F3FC` | `#1F2937` / `#22D3EE` | `kitchen` (`Icons.kitchen_rounded`) | **9.82:1** · **10.42:1** · **10.74:1** |
| `furniture` | `#FBBF24` | `#0B1120` | `#451A03` | `#FDE68A` | `#1F2937` / `#FBBF24` | `chair` (`Icons.chair_rounded`) | **10.63:1** · **11.28:1** · **12.03:1** |
| `fashion` | `#F472B6` | `#0B1120` | `#500724` | `#FBCFE8` | `#1F2937` / `#F472B6` | `checkroom` (`Icons.checkroom_rounded`) | **6.70:1** · **7.11:1** · **10.88:1** |
| `hobbies` | `#2DD4BF` | `#0B1120` | `#042F2E` | `#99F6E4` | `#1F2937` / `#2DD4BF` | `sports_esports` (`Icons.sports_esports_rounded`) | **9.53:1** · **10.12:1** · **11.48:1** |
| `pets` | `#FBBF24` | `#0B1120` | `#451A03` | `#FDE68A` | `#1F2937` / `#FBBF24` | `pets` (`Icons.pets_rounded`) | **10.63:1** · **11.28:1** · **12.03:1** |
| `commercial` | `#94A3B8` | `#0B1120` | `#1E293B` | `#E2E8F0` | `#1F2937` / `#94A3B8` | `factory` (`Icons.factory_rounded`) | **6.92:1** · **7.34:1** · **11.87:1** |
| `free` | `#4ADE80` | `#0B1120` | `#052E16` | `#BBF7D0` | `#1F2937` / `#4ADE80` | `card_giftcard` (`Icons.card_giftcard_rounded`) | **10.18:1** · **10.81:1** · **12.30:1** |

### 2.3 Semantic Status, Fair-Price & Trust Colors

#### Fair-Price Verdict Visual Tokens (Mapped to `00 §5` `PriceVerdict`)

Because `00 §5` defines canonical `PriceVerdict = GOOD | FAIR | HIGH | UNKNOWN` (`04 §2.4` `FairPriceBandSchema`), Sell-Ox defines **5 semantic visual roles** and maps `HIGH` across `SLIGHTLY_HIGH` vs `OVERPRICED` using `FairPriceBandDto.deltaPct` (see §9 for optional contract promotion):

| UI Token | Maps to `00 §5` `PriceVerdict` | Primary Accent (Dot/Border/Bar) | Soft Pill Bg (`light`) | Pill Text (`light` — `>= 4.5:1`) | Dark Bg / Dark Text | Paired Icon (Color-Blind Safety) | Localized Label (`en` / `ml`) |
|---|---|---|---|---|---|---|---|
| `GREAT_DEAL` (`greatDeal`) | `GOOD` (`<= P25`) | `#15803D` (`5.02:1` on `#FFF`) | `#DCFCE7` | `#166534` (**6.49:1** on `#DCFCE7`; `#15803D` is **4.57:1**) | `#052E16` / `#86EFAC` (**10.62:1**) | `Icons.trending_down_rounded` | `Great Deal` / `മികച്ച വില` |
| `FAIR` (`fair`) | `FAIR` (`P25..P75`) | `#0F766E` (`5.47:1` on `#FFF`) | `#CCFBF1` | `#115E59` (**6.73:1** on `#CCFBF1`; `#0F766E` is **4.86:1**) | `#042F2E` / `#5EEAD4` (**9.78:1**) | `Icons.check_circle_outline_rounded` | `Fair Price` / `ന്യായമായ വില` |
| `SLIGHTLY_HIGH` (`slightlyHigh`) | `HIGH` (`0 < deltaPct <= 25%`) | `#D97706` (`3.19:1` UI dot/border) | `#FEF3C7` | `#92400E` (**6.37:1** on `#FEF3C7`) | `#451A03` / `#FBBF24` (**8.97:1**) | `Icons.trending_up_rounded` | `Above Market` / `വിപണിയേക്കാൾ കൂടുതൽ` |
| `OVERPRICED` (`overpriced`) | `HIGH` (`deltaPct > 25%` or `PRICE_ANOMALY`) | `#DC2626` (`4.83:1` on `#FFF`) | `#FEE2E2` | `#991B1B` (**6.80:1** on `#FEE2E2`) | `#450A0A` / `#FCA5A5` (**8.51:1**) | `Icons.warning_amber_rounded` | `Overpriced` / `വളരെ ഉയർന്ന വില` |
| `UNKNOWN` (`unknown`) | `UNKNOWN` (`< 5` comps or `priceInr == 0`) | `#64748B` (`4.76:1` on `#FFF`) | `#F1F5F9` | `#334155` (**9.45:1** on `#F1F5F9`) | `#1E293B` / `#CBD5E1` (**9.85:1**) | `Icons.help_outline_rounded` | `No Estimate` / `വില കണക്കാക്കാനായില്ല` |

#### Trust, Safety, Danger & Promoted Semantic Tokens

| Semantic Token | Accent Hex (Light) | Soft Bg (Light) | Accessible Text (Light) | Dark Bg / Dark Text | Usage |
|---|---|---|---|---|---|
| `verifiedGreen` | `#15803D` | `#DCFCE7` | `#166534` (**6.49:1**) | `#052E16` / `#86EFAC` (**10.62:1**) | Phone/Email/Govt ID verification badges, `Taken in Sell-Ox` camera seal, Safe-Meet spot shield |
| `cautionAmber` | `#D97706` | `#FEF3C7` | `#92400E` (**6.37:1**) | `#451A03` / `#FBBF24` (**8.97:1**) | `CHAT_OFF_PLATFORM_LINK`, expiring listing warning, `PENDING` Agent Action countdown |
| `dangerRed` | `#DC2626` | `#FEE2E2` | `#991B1B` (**6.80:1**) | `#450A0A` / `#FCA5A5` (**8.51:1**) | `CHAT_ADVANCE_PAYMENT` / `CHAT_PAYMENT_QR` / `CHAT_OTP_REQUEST` scam banners, destructive confirm buttons, `DUPLICATE_PHOTO` risk |
| `goldAmber` (`PROMOTED`) | `#B45309` | `#FEF3C7` | `#78350F` (**8.15:1**) | `#451A03` / `#FCD34D` (**10.39:1**) | Subtle `Promoted` micro-pill and `1.5dp` promoted map pin outline (`#F59E0B` subtle rim) — zero neon or animated shimmer |

### 2.4 Complete Dart `ThemeExtension<SxModeTheme>` + `ColorScheme` Blueprint

Location: `app/lib/core/theme/sx_colors.dart`, `app/lib/core/theme/sx_mode_theme.dart`, `app/lib/core/theme/sx_theme.dart`.

```dart
import 'package:flutter/material.dart';

/// Canonical neutral & semantic surface palette for Sell-Ox.
abstract final class SxColors {
  // Light neutrals
  static const Color canvasLight = Color(0xFFF8FAFC);
  static const Color surfaceLight = Color(0xFFFFFFFF);
  static const Color surfaceMutedLight = Color(0xFFF1F5F9);
  static const Color surfaceElevatedLight = Color(0xFFFFFFFF);
  static const Color inkPrimaryLight = Color(0xFF0F172A);
  static const Color inkSecondaryLight = Color(0xFF475569);
  static const Color inkMutedLight = Color(0xFF64748B);
  static const Color borderSubtleLight = Color(0xFFE2E8F0);
  static const Color borderStrongLight = Color(0xFF7A889B);
  static const Color scrimLight = Color(0x7A0F172A);

  // Dark neutrals
  static const Color canvasDark = Color(0xFF0B1120);
  static const Color surfaceDark = Color(0xFF111827);
  static const Color surfaceMutedDark = Color(0xFF1E293B);
  static const Color surfaceElevatedDark = Color(0xFF1F2937);
  static const Color inkPrimaryDark = Color(0xFFF8FAFC);
  static const Color inkSecondaryDark = Color(0xFFCBD5E1);
  static const Color inkMutedDark = Color(0xFF94A3B8);
  static const Color borderSubtleDark = Color(0xFF1E293B);
  static const Color borderStrongDark = Color(0xFF64748B);
  static const Color scrimDark = Color(0xAD020617);

  // Semantic accents (Light base / Soft / Accessible Text)
  static const Color greatDeal = Color(0xFF15803D);
  static const Color greatDealSoft = Color(0xFFDCFCE7);
  static const Color greatDealText = Color(0xFF166534);

  static const Color fairPrice = Color(0xFF0F766E);
  static const Color fairPriceSoft = Color(0xFFCCFBF1);
  static const Color fairPriceText = Color(0xFF115E59);

  static const Color slightlyHigh = Color(0xFFD97706);
  static const Color slightlyHighSoft = Color(0xFFFEF3C7);
  static const Color slightlyHighText = Color(0xFF92400E);

  static const Color overpriced = Color(0xFFDC2626);
  static const Color overpricedSoft = Color(0xFFFEE2E2);
  static const Color overpricedText = Color(0xFF991B1B);

  static const Color unknownPrice = Color(0xFF64748B);
  static const Color unknownPriceSoft = Color(0xFFF1F5F9);
  static const Color unknownPriceText = Color(0xFF334155);

  static const Color verifiedGreen = Color(0xFF15803D);
  static const Color cautionAmber = Color(0xFFD97706);
  static const Color dangerRed = Color(0xFFDC2626);
  static const Color goldAmber = Color(0xFFB45309);
  static const Color goldAmberRim = Color(0xFFF59E0B);
  static const Color goldAmberText = Color(0xFF78350F);
}

@immutable
class SxModeTheme extends ThemeExtension<SxModeTheme> {
  final String modeKey;
  final Color primary;        // Canonical 00 §4.1 brand accent
  final Color primarySoft;    // Tinted surface
  final Color primaryDark;    // Pressed / dark accent
  final Color ctaBg;          // WCAG >= 4.5:1 solid fill for white small text
  final Color onPrimary;      // Text/icon on ctaBg
  final Color pinBg;          // Unselected pin fill
  final Color pinBorder;      // Unselected pin outline
  final Color badgeBg;
  final Color badgeText;
  final Color gradientStart;
  final Color gradientEnd;
  final IconData icon;

  // Neutral surface aliases resolved for active Brightness
  final Color canvas;
  final Color surface;
  final Color surfaceMuted;
  final Color surfaceElevated;
  final Color inkPrimary;
  final Color inkSecondary;
  final Color inkMuted;
  final Color borderSubtle;
  final Color borderStrong;

  const SxModeTheme({
    required this.modeKey,
    required this.primary,
    required this.primarySoft,
    required this.primaryDark,
    required this.ctaBg,
    required this.onPrimary,
    required this.pinBg,
    required this.pinBorder,
    required this.badgeBg,
    required this.badgeText,
    required this.gradientStart,
    required this.gradientEnd,
    required this.icon,
    required this.canvas,
    required this.surface,
    required this.surfaceMuted,
    required this.surfaceElevated,
    required this.inkPrimary,
    required this.inkSecondary,
    required this.inkMuted,
    required this.borderSubtle,
    required this.borderStrong,
  });

  static SxModeTheme of(BuildContext context) =>
      Theme.of(context).extension<SxModeTheme>()!;

  @override
  SxModeTheme copyWith({
    String? modeKey,
    Color? primary,
    Color? primarySoft,
    Color? primaryDark,
    Color? ctaBg,
    Color? onPrimary,
    Color? pinBg,
    Color? pinBorder,
    Color? badgeBg,
    Color? badgeText,
    Color? gradientStart,
    Color? gradientEnd,
    IconData? icon,
    Color? canvas,
    Color? surface,
    Color? surfaceMuted,
    Color? surfaceElevated,
    Color? inkPrimary,
    Color? inkSecondary,
    Color? inkMuted,
    Color? borderSubtle,
    Color? borderStrong,
  }) =>
      SxModeTheme(
        modeKey: modeKey ?? this.modeKey,
        primary: primary ?? this.primary,
        primarySoft: primarySoft ?? this.primarySoft,
        primaryDark: primaryDark ?? this.primaryDark,
        ctaBg: ctaBg ?? this.ctaBg,
        onPrimary: onPrimary ?? this.onPrimary,
        pinBg: pinBg ?? this.pinBg,
        pinBorder: pinBorder ?? this.pinBorder,
        badgeBg: badgeBg ?? this.badgeBg,
        badgeText: badgeText ?? this.badgeText,
        gradientStart: gradientStart ?? this.gradientStart,
        gradientEnd: gradientEnd ?? this.gradientEnd,
        icon: icon ?? this.icon,
        canvas: canvas ?? this.canvas,
        surface: surface ?? this.surface,
        surfaceMuted: surfaceMuted ?? this.surfaceMuted,
        surfaceElevated: surfaceElevated ?? this.surfaceElevated,
        inkPrimary: inkPrimary ?? this.inkPrimary,
        inkSecondary: inkSecondary ?? this.inkSecondary,
        inkMuted: inkMuted ?? this.inkMuted,
        borderSubtle: borderSubtle ?? this.borderSubtle,
        borderStrong: borderStrong ?? this.borderStrong,
      );

  @override
  SxModeTheme lerp(covariant ThemeExtension<SxModeTheme>? other, double t) {
    if (other is! SxModeTheme) return this;
    return SxModeTheme(
      modeKey: t < 0.5 ? modeKey : other.modeKey,
      primary: Color.lerp(primary, other.primary, t)!,
      primarySoft: Color.lerp(primarySoft, other.primarySoft, t)!,
      primaryDark: Color.lerp(primaryDark, other.primaryDark, t)!,
      ctaBg: Color.lerp(ctaBg, other.ctaBg, t)!,
      onPrimary: Color.lerp(onPrimary, other.onPrimary, t)!,
      pinBg: Color.lerp(pinBg, other.pinBg, t)!,
      pinBorder: Color.lerp(pinBorder, other.pinBorder, t)!,
      badgeBg: Color.lerp(badgeBg, other.badgeBg, t)!,
      badgeText: Color.lerp(badgeText, other.badgeText, t)!,
      gradientStart: Color.lerp(gradientStart, other.gradientStart, t)!,
      gradientEnd: Color.lerp(gradientEnd, other.gradientEnd, t)!,
      icon: t < 0.5 ? icon : other.icon,
      canvas: Color.lerp(canvas, other.canvas, t)!,
      surface: Color.lerp(surface, other.surface, t)!,
      surfaceMuted: Color.lerp(surfaceMuted, other.surfaceMuted, t)!,
      surfaceElevated: Color.lerp(surfaceElevated, other.surfaceElevated, t)!,
      inkPrimary: Color.lerp(inkPrimary, other.inkPrimary, t)!,
      inkSecondary: Color.lerp(inkSecondary, other.inkSecondary, t)!,
      inkMuted: Color.lerp(inkMuted, other.inkMuted, t)!,
      borderSubtle: Color.lerp(borderSubtle, other.borderSubtle, t)!,
      borderStrong: Color.lerp(borderStrong, other.borderStrong, t)!,
    );
  }
}

class SxTheme {
  static ThemeData build({
    required SxModeTheme modeTheme,
    required Brightness brightness,
  }) {
    final isDark = brightness == Brightness.dark;
    final colorScheme = ColorScheme(
      brightness: brightness,
      primary: modeTheme.ctaBg,
      onPrimary: modeTheme.onPrimary,
      primaryContainer: modeTheme.primarySoft,
      onPrimaryContainer: modeTheme.badgeText,
      secondary: modeTheme.primary,
      onSecondary: modeTheme.onPrimary,
      secondaryContainer: modeTheme.surfaceMuted,
      onSecondaryContainer: modeTheme.inkPrimary,
      error: isDark ? const Color(0xFFFCA5A5) : SxColors.dangerRed,
      onError: isDark ? SxColors.canvasDark : Colors.white,
      surface: modeTheme.surface,
      onSurface: modeTheme.inkPrimary,
      surfaceContainerLowest: modeTheme.canvas,
      surfaceContainerLow: modeTheme.surface,
      surfaceContainer: modeTheme.surfaceMuted,
      surfaceContainerHigh: modeTheme.surfaceElevated,
      outline: modeTheme.borderStrong,
      outlineVariant: modeTheme.borderSubtle,
      scrim: isDark ? SxColors.scrimDark : SxColors.scrimLight,
    );

    return ThemeData(
      useMaterial3: true,
      brightness: brightness,
      colorScheme: colorScheme,
      scaffoldBackgroundColor: modeTheme.canvas,
      dividerColor: modeTheme.borderSubtle,
      extensions: [modeTheme],
      appBarTheme: AppBarTheme(
        backgroundColor: modeTheme.surface,
        foregroundColor: modeTheme.inkPrimary,
        elevation: 0,
        scrolledUnderElevation: 0.5,
      ),
      chipTheme: ChipThemeData(
        backgroundColor: modeTheme.surface,
        selectedColor: modeTheme.primarySoft,
        side: BorderSide(color: modeTheme.borderSubtle),
        shape: const StadiumBorder(),
      ),
    );
  }
}
```

> **Server-Driven Unknown Mode Fallback:** If `/v1/modes` ships a future mode key not yet compiled into `SxModeTheme.byKey`, `SxThemeFactory.fromServerMode(ModeSummaryDto mode, Brightness brightness)` computes `HSLColor.fromColor(mode.themePrimary)` to derive `primarySoft` (`L = 0.96`), `primaryDark` (`L = max(0.28, L - 0.14)`), and enforces `ThemeData.estimateBrightnessForColor` + luminance check `>= 4.5:1` for `ctaBg`/`badgeText`.

---

## 3. Typography, Indian Numbering & Dual-Script (`en` + `ml`) Scale (`SxTypography`)

### 3.1 Font Families & Script Fallback Rules

| Role | Primary Family | Fallback Stack | Usage |
|---|---|---|---|
| **Display & Headings** | `Plus Jakarta Sans` | `['Noto Sans Malayalam', 'sans-serif']` | Hero display, screen titles, `priceHero`, `pricePin`, mode headers |
| **UI & Body** | `Inter` | `['Noto Sans Malayalam', 'sans-serif']` | Body copy, form labels, spec rows, chips, chat bubbles, navigation labels |
| **Monospace / Codes** | `JetBrains Mono` | `['Noto Sans Malayalam', 'monospace']` | `publicCode` (`SX-7K3P9Q`), PAT prefixes (`sx_pat_9f4a...`), OTP slots, RERA IDs, JSON payload diffs |
| **Malayalam (`ml`) Primary** | `Noto Sans Malayalam` | Bundled/GoogleFonts | Activated automatically via `locale == 'ml'` or glyph-fallback inside mixed English/Malayalam strings (e.g. `"Honda Activa • കഴക്കൂട്ടം"`) |

#### Malayalam (`ml`) Typographic & Clipping Safeguards

Malayalam script features tall stacked conjuncts, sub-base *chandrakkala* / vowel signs (`ു`, `ൂ`, `ൃ`), and above-base loops (`ി`, `ീ`, `െ`, `േ`, `ൊ`, `ോ`) plus *chillu* characters (`ൺ`, `ൻ`, `ർ`, `ൽ`, `ൾ`). Tight English line-heights (`1.15–1.25`) clip descenders inside pills and buttons.

1. **Line-height boost:** When `locale == 'ml'` (or text contains Malayalam Unicode block `\u0D00–\u0D7F`), apply `SxTypography.mlHeightMultiplier` yielding **line-heights `1.38–1.55`** across all body, badge, and heading tokens.
2. **Zero uppercase transforms:** Never apply `.toUpperCase()` or exaggerated `letterSpacing > 0.2` to localized strings; Malayalam is unicameral and positive tracking separates ligated glyphs.
3. **Intrinsic pill heights:** Chips, badges, and buttons use `minHeight` + vertical padding (`padding: EdgeInsets.symmetric(vertical: 6, horizontal: 12)`), never rigid `height: 28` containers around text.
4. **Font bundling:** Bundle `NotoSansMalayalam-Regular.ttf`, `Medium.ttf`, `SemiBold.ttf`, `Bold.ttf` in `app/assets/fonts/` for zero offline flash-of-tofu on Phase 1 Kerala devices.

### 3.2 Full Type Ramp (`SxTypography`)

| Token | Font Family | Size (`sp`) | Weight | `en` Line Height | `ml` Line Height | Tracking | Font Features / Notes |
|---|---|---|---|---|---|---|---|
| `displayLg` | `Plus Jakarta Sans` | `28` | `700` (Bold) | `1.20` (`34dp`) | `1.38` (`39dp`) | `-0.4` | Onboarding headlines, empty-state heroes |
| `h1` | `Plus Jakarta Sans` | `22` | `700` (Bold) | `1.25` (`28dp`) | `1.40` (`31dp`) | `-0.3` | Listing detail title, modal sheet titles |
| `h2` | `Plus Jakarta Sans` | `18` | `700` (Bold) | `1.28` (`23dp`) | `1.42` (`26dp`) | `-0.2` | Section headers (`Key Specs`, `Fair Price`), mode title |
| `h3` | `Plus Jakarta Sans` | `16` | `600` (SemiBold) | `1.30` (`21dp`) | `1.44` (`23dp`) | `-0.1` | Card titles, conversation listing title |
| `title` | `Inter` | `15` | `600` (SemiBold) | `1.33` (`20dp`) | `1.45` (`22dp`) | `0.0` | List tile titles, button labels (`15sp` SemiBold) |
| `bodyLg` | `Inter` | `16` | `400` (Regular) | `1.45` (`23dp`) | `1.55` (`25dp`) | `0.0` | Listing description long-form reading |
| `body` | `Inter` | `14` | `400` (Regular) | `1.43` (`20dp`) | `1.50` (`21dp`) | `0.0` | Standard UI copy, chat bubbles, form inputs |
| `bodySm` | `Inter` | `13` | `400` / `500` | `1.38` (`18dp`) | `1.48` (`19dp`) | `0.0` | Card spec rows, distance/ETA, secondary list copy |
| `caption` | `Inter` | `12` | `500` (Medium) | `1.33` (`16dp`) | `1.45` (`17dp`) | `0.1` (`0.0` ml) | Timestamps (`IST`), photo counts, helper hints |
| `priceHero` | `Plus Jakarta Sans` | `24` | `800` (ExtraBold) | `1.15` (`28dp`) | `1.38` (`33dp`) | `-0.4` (`0.0` ml) | `FontFeature.tabularFigures()` — Listing Detail hero price |
| `pricePin` | `Plus Jakarta Sans` | `12` | `700` (Bold) | `1.15` (`14dp`) | `1.38` (`17dp`) | `-0.1` (`0.0` ml) | `FontFeature.tabularFigures()` — Map pins & compact price pills |
| `badge` | `Inter` | `11` | `600` (SemiBold) | `1.20` (`13dp`) | `1.42` (`16dp`) | `0.2` (`0.0` ml) | Fair-price verdict pills, `PROMOTED`, `VERIFIED`, deal stages |
| `mono` | `JetBrains Mono` | `12.5` | `500` (Medium) | `1.40` (`18dp`) | `1.48` (`19dp`) | `0.0` | `FontFeature.tabularFigures()`, `SX-7K3P9Q`, PAT tokens, MCP code blocks |

### 3.3 Indian Numbering, Currency & Unit Formatter (`SxInrFormatter`)

Per `00 D-21`, all monetary values are integer whole rupees (`int priceInr`, zero paise). Digits always use Western Arabic numerals (`0–9`) with `FontFeature.tabularFigures()` in both `en` and `ml` for crisp vertical alignment across comparison tables, price bars, and pins.

| Context | Input (`priceInr` / metadata) | Output (`en`) | Output (`ml`) | Rules |
|---|---|---|---|---|
| **Giveaway / Zero** | `0` (`listingType == GIVEAWAY`) | `Free` | `സൗജന്യം` | Always use semantic word, never `₹0` |
| **Exact Full Format** | `120000` | `₹1,20,000` | `₹1,20,000` | Indian `2,2,3` digit grouping (`intl` `en_IN` pattern `##,##,##0`) |
| **Exact Lakh+ (Detail)** | `4250000` | `₹42,50,000` (sub: `₹42.5 L`) | `₹42,50,000` (`₹42.5 ലക്ഷം` in voice/TTS) | Listing detail hero shows exact `₹42,50,000` + optional compact sub-label |
| **Compact Card / Carousel** | `4250000` | `₹42.5 L` | `₹42.5 L` | `< 1L`: exact `₹45,000`; `1L..99.99L`: `₹42.5 L` (strip `.0`); `>= 1Cr`: `₹1.35 Cr` |
| **Map Pin (`shortPrice`)** | `55000` / `420000` / `13500000` | `₹55K` / `₹4.2 L` / `₹1.35 Cr` | `₹55K` / `₹4.2 L` / `₹1.35 Cr` | `< 1K`: exact `₹850`; `1K..99.9K`: `₹55K` (1 decimal if `<10K` e.g. `₹8.5K`); `>=1L`: `L`/`Cr` |
| **Rent Suffix** | `18000` (`RENT`) | `₹18,000/mo` (pin: `₹18K/m`) | `₹18,000/മാസം` (pin: `₹18K/m`) | Appends `/mo` or `/മാസം` automatically when `listingType == RENT` |
| **Land Unit Rate** | `650000` per `cent` | `₹6.5 L/cent` | `₹6.5 L/സെന്റ്` | Supports `/cent`, `/sqft`, `/acre` |
| **Distance** | `450 m` / `1240 m` / `14200 m` | `450 m` / `1.2 km` / `14 km` | `450 മീ` / `1.2 കി.മീ` / `14 കി.മീ` | `< 1000m` integer `m`; `1–9.9km` 1 decimal; `>= 10km` rounded integer |
| **ETA** | `12 min` (`two_wheeler`) | `12 min` | `12 മിനിറ്റ്` | Paired with `walk` / `two_wheeler` / `car` micro-icon |

---

## 4. Spacing, Radius, Elevation, Grid & Motion (`SxSpacing`, `SxRadius`, `SxElevation`, `SxDurations`, `SxCurves`)

### 4.1 Spacing Scale (`SxSpacing`, 4pt Base Grid)

| Token | Value (`dp`) | Primary Usage |
|---|---|---|
| `xs` | `4` | Micro gap between icon & label inside badge, spec grid inner tight gap |
| `sm` | `8` | Gap between adjacent chips, inline card vertical spacing, avatar-to-name gap |
| `md` | `12` | Grid column gutter (`12dp`), compact card padding, icon-to-text gap in list tiles |
| `lg` | `16` | **Canonical screen horizontal margin** (`16dp` mobile), standard card padding, section gaps |
| `xl` | `20` | Bottom sheet horizontal padding, modal header vertical spacing |
| `2xl` (`xxl`) | `24` | Screen vertical section dividers, tablet page horizontal padding (`24dp`) |
| `3xl` (`xxxl`) | `32` | Major onboarding/auth vertical rhythm, empty-state top spacing |
| `4xl` (`xxxxl`) | `48` | **Minimum interactive touch target (`48×48dp`)**, standard primary button height |

### 4.2 Radius Scale (`SxRadius`)

| Token | Value (`dp`) | Usage |
|---|---|---|
| `xs` | `6` | Micro badges (`PROMOTED`, `Verified`, `2021`), keyboard/code tags |
| `sm` | `8` | Real-estate polygon centroid pin tag, input field corners (compact), thumbnail inside list tile |
| `md` | `12` | Standard text fields, grid listing cards, offer cards, safety banners, spec grid cells |
| `lg` | `16` | Peek carousel cards, feature cards, modal dialogs, media hero corners |
| `xl` | `20` | Floating search bar, tablet map split container |
| `sheet` | `24` | Top corners of all bottom sheets (`SxModePickerSheet`, `SxFacetFilterSheet`, `SxConfirmationSheet`) |
| `pill` | `999` | Standard map price pins, quick filter chips, primary CTA pills, search-this-area pill |

### 4.3 Elevation & Shadow Tokens (`SxElevation`)

Light mode uses crisp tinted shadows (`#0F172A` low-alpha) paired with `1dp` `borderSubtle`; Dark mode drops outer blur shadows and relies on surface luminance stepping (`#0B1120 -> #111827 -> #1F2937`) + `1dp` `borderSubtleDark` (`#1E293B`) or `borderStrongDark` (`#64748B`).

| Level | Light Mode Shadow | Dark Mode Border / Fill | Components |
|---|---|---|---|
| `level0` (Flat) | `none` + optional `1dp` `borderSubtle` | `surface` + `1dp` `borderSubtleDark` | Spec cells, inline form inputs, recessed filter wells |
| `level1` (`card`) | `BoxShadow(color: #0F172A @ 6%, blur: 10, offset: (0, 2))` + `1dp` `borderSubtle` | `surface` + `1dp` `borderSubtleDark` | `SxListingGridCard`, `SxListingListTile`, `SxAgentActionCard` |
| `level2` (`pin`) | `BoxShadow(color: #0F172A @ 16%, blur: 8, offset: (0, 3))` | `surfaceElevated` + `1dp` `borderStrongDark` | Unselected `SxPricePin`, `SxClusterMarker`, `SxFloatingActionChip` |
| `level3` (`floating`) | `BoxShadow(color: #0F172A @ 14%, blur: 16, offset: (0, 6))` | `surfaceElevated` + `1dp` `#FFFFFF @ 12%` rim | `SxTopSearchBar`, `SxMapPeekCard`, selected `SxPricePin` (+ primary glow) |
| `level4` (`sheet`) | `BoxShadow(color: #0F172A @ 20%, blur: 24, offset: (0, -4))` | `surfaceElevated` + top `1dp` `#FFFFFF @ 14%` rim | Bottom sheets, `SxBottomNav`, sticky bottom detail CTA bar |

### 4.4 Thumb-Zone & Shell Geometry

| Region / Shell Element | Height / Dimensions (`dp`) | Positioning & Safe Area Rules |
|---|---|---|
| **Top Mode & Search Bar (`SxModeSwitcherBar` + `SxTopSearchBar`)** | `56dp` (`52–56dp`) | `SafeArea(top: true)` + `8dp` top/bottom margin when floating on Map; pinned with `0dp` top gap on Browse |
| **Quick Filter Chip Strip** | `40dp` container (`34–36dp` visual chip + `48dp` vertical hit area) | Directly beneath top bar (`8dp` gap); horizontal `ListView` with `16dp` start/end inset |
| **Bottom Navigation (`SxBottomNav`)** | `64dp` + `MediaQuery.padding.bottom` | Fixed bottom bar across the 5 `StatefulShellRoute` branches (`explore`, `browse`, `sell`, `deals`, `me`) |
| **Map Peek Carousel (`SxMapPeekCarousel`)** | `132dp` card height (`148dp` total lane w/ shadow padding) | Sits `12dp` above `SxBottomNav`; card width `82%` of viewport (`max 340dp`) so next card peeks cleanly on the right |
| **Touch Target Minimum** | `>= 48 × 48 dp` | Enforced on every tappable pin, heart icon, chip, clear `×`, and back button via `ConstrainedBox` / `MaterialTapTargetSize.padded` |

### 4.5 Motion Choreography (`SxDurations`, `SxCurves`)

| Interaction | Duration (`SxDurations`) | Curve (`SxCurves`) | Visual Behavior | Reduced-Motion Fallback (`disableAnimations`) |
|---|---|---|---|---|
| **Mode Switch Color Morph** | `280ms` (`modeSwitch`) | `Curves.easeOutCubic` | `AnimatedTheme` lerps `SxModeTheme` colors across nav disc, top pill, pins, buttons | `0ms` instant swap (or `80ms` crossfade) |
| **Mode Sheet / Filter Sheet Open** | `320ms` (`sheetOpen`) | `Curves.easeOutCubic` | Slides from bottom with `scrim` fade; dismiss in `240ms` (`Curves.easeInCubic`) | `100ms` opacity fade |
| **Pin Selection** | `180ms` (`pinSelect`) | `Curves.easeOutBack` | Scale `1.0 -> 1.18`, fill inverts to `ctaBg`, halo fades in, `zIndex` lifts | `0ms` instant fill & border change (no bounce) |
| **Pin Deselection** | `140ms` (`pinDeselect`) | `Curves.easeOut` | Scale `1.18 -> 1.0`, restores `pinBg` + `pinBorder` | `0ms` instant restore |
| **Carousel <-> Map Pan Sync** | `350ms` (`mapPan`) | `Curves.easeInOutCubic` | Smooth `MapController` camera move; skips pan if pin already inside center `60%` safe frame | Instant `move()` without animation |
| **Hero Photo Gallery Transition** | `300ms` (`hero`) | `Curves.fastOutSlowIn` | Flutter `Hero` tag `sx_listing_media_{id}_{index}` to `/listing/:id/gallery` | Simple fade transition |
| **Heart Save / Optimistic Tap** | `160ms` (`microTap`) | `Curves.easeOutBack` | Heart icon scale `1.0 -> 1.25 -> 1.0` + immediate fill toggle | `0ms` icon fill swap |
| **New-Since Pin Pulse** | `1800ms` loop (max 3 cycles) | `Curves.easeInOut` | Soft radial pulse on top-right `isNewSince` dot; stops after 3 pulses to save battery | Static `6dp` indicator dot, zero animation |

---

## 5. Spatial & Map Visual System

### 5.1 Pin Morphology Matrix

Map layers render strictly using `publicPoint` (never private `location`, `00 D-26`). All map elements respect the server hard viewport budget (`<= 200` items total, `<= 15%` / max 30 promoted pins; `04 §2.4`).

| Visual Entity | Shape & Geometry | Anatomy & Visual Tokens | Tap / Zoom Behavior |
|---|---|---|---|
| **1. Standard Price Pin (`SxPricePin`)** | Horizontal stadium pill (`radius: 999`), visual height `30dp`, min width `52dp`, hit-box `>= 48×48dp` | `[●]` (P2 `PriceVerdict` dot `8dp` + `1.5dp` white ring, OR micro-arrow glyph for color-blind safety) + `[Mode/Category Icon 14dp]` + `[shortPrice e.g. ₹4.2 L]` in `pricePin` (`inkPrimary`). Fill: `pinBg` (`#FFFFFF`), Border: `2dp` `pinBorder` (`mode.primary`), Shadow: `level2`. If `isNewSince`: `6dp` mode-accent dot on top-right corner with `1.5dp` white ring. | Tap selects pin -> scales `1.18x`, scrolls `SxMapPeekCarousel` to matching item. |
| **2. Real-Estate Boundary + Area Pill (`hasBoundary = true`)** | **Polygon + Rounded Rect Tag** (`radius: 8dp` — visually distinct from circular/pill non-property pins per `04 §2.4` Rule 4) | **At `zoom >= 15`** (`pins[].boundary != null`): renders GeoJSON polygon fill `real_estate.primary` (`#059669`) @ `18%` opacity + `2dp` crisp stroke `#059669` (`#34D399` dark). **Centroid Badge:** `[🏠 10c · ₹6.5L/c]` (when area & unit price available) or `[🏠 ₹42 L]`; Fill `#FFFFFF`, Border `2dp` `#059669`. **Approximate Listing (`locationPrecision = APPROXIMATE` on `/listing/:id`):** renders `250–600m` dashed circle (`1.5dp` dashed `#059669` @ `50%`, fill `10%`). | Tap polygon or badge -> selects property, lifts polygon fill to `28%` + `3dp` stroke, shows `SxMapPeekCard`. |
| **3. Selected Pin** | Enlarged pill (`scale: 1.18x`) or enlarged `8dp`-radius property tag | Inverted fill -> `mode.ctaBg` (light) / `mode.darkPrimary` (dark); text & icon -> `mode.onPrimary` (`#FFFFFF` light / `#0B1120` dark); `3dp` crisp `#FFFFFF` outer stroke + `10dp` soft halo (`mode.primary` @ `24%`); promoted to top `zIndex`. | Tap again -> navigates straight to `/listing/:id`. |
| **4. Promoted Pin (`isPromoted = true`)** | Standard pill / property tag with warm-amber badge accent | Subtle `1.5dp` `goldAmberRim` (`#F59E0B`) outer ring + `12dp` micro-star/crown icon in `goldAmber` (`#B45309`) beside price. Never flashes or uses neon fills. Hard cap `<= 15%` of pins. | Same selection behavior; peek card shows crisp `Promoted` / `പ്രൊമോട്ട് ചെയ്തത്` micro-pill. |
| **5. Cluster Bubble (`SxClusterMarker`)** | Concentric 2-ring circle (`44dp` outer translucent ring @ `22%` `mode.primary`, `32dp` solid inner circle in `mode.ctaBg` + `2dp` `#FFFFFF` border) | Centered tabular count (`24` or `120+`) in `pricePin` bold `#FFFFFF` (`#0B1120` dark). At `zoom < 12` optional micro-subpill below showing `"from ₹4.5 L"`. | Tap animates camera `fitBounds(cluster.bounds)` + zooms toward `cluster.expandZoom`. |
| **6. User Location Puck** | `16dp` core circle + `36dp` accuracy halo | Core `#2563EB` (`#60A5FA` dark) with `2.5dp` `#FFFFFF` border + subtle directional heading cone (`24%` opacity `#2563EB`) + `12%` accuracy radius circle. | Re-centers map when user taps `My Location` FAB. |
| **7. Search Radius Circle** | Geographic circle centered on anchor point | `2dp` dashed stroke (`dash: 6, gap: 4`, `mode.primary` @ `70%`) + `6%` `mode.primary` fill. Label pill at northern arc edge (`"5 km radius"`). | Updates live when dragging/selecting presets in `SxRadiusSelectorSheet`. |
| **8. Draw-to-Search Tool (`SxDrawAreaToolbar`)** | Freehand lasso -> auto-simplified polygon (`max 64 vertices` per `04 §2.1` `GeoPolygonSchema`) | **Drawing:** live `3dp` solid `mode.primary` stroke following finger + translucent `12%` fill. **Closed:** `2.5dp` stroke + draggable `12dp` white vertex handles (`2dp` `mode.primary` ring). **Toolbar:** floating `"Search inside shape (N)"` + `"Save Alert"` + `"Clear"`. | Only results inside polygon render; filters sync to `/browse`. |
| **9. Heatmap Hex / Grid Layer (`GET /v1/map/heatmap`, Phase 2)** | Geo-grid polygons (`cells[]`), hidden if `sampleCount < 3` | 5-stop sequential choropleth at `42%` opacity + `1dp` `#FFFFFF @ 60%` cell hairline: `intensity 0.0–0.2` `#10B981` (Low) -> `0.2–0.4` `#84CC16` -> `0.4–0.6` `#F59E0B` -> `0.6–0.8` `#EA580C` -> `0.8–1.0` `#DC2626` (High). Paired with compact bottom-left `SxHeatmapLegend`. | Tap cell shows tooltip `"Kazhakkoottam · Median ₹8.5 L/cent (19 listings)"`. |
| **10. Safe-Meet Spots Layer (Phase 3)** | Rounded square `28×28dp` badge (`radius: 8dp`) | `#0F766E` fill + `#FFFFFF` `2dp` border + `Icons.verified_user_rounded` (`16dp`). Distinct teal-shield morphology never confused with price pins. | Tap shows mini sheet with spot name, category (`MALL`/`POLICE_STATION`), hours, directions. |

#### Pin Anatomy Diagrams

```text
Standard Price Pin (Unselected)          Real-Estate Boundary Pin (zoom >= 15)
┌───────────────────────────┐            ┌───────────────────────────┐
│  ●   🚗  ₹5.4 L        •  │            │  🏠  10c · ₹6.5 L/c       │
└───────────────────────────┘            └─────────────┬─────────────┘
 ▲     ▲     ▲           ▲                             │ (Centroid anchor)
 │     │     │           └─ isNewSince dot (6dp)  .─ ─ ▼ ─ ─ ─ ─ ─.
 │     │     └─ shortPrice (tabular 12sp Bold)   /  18% Emerald    \
 │     └─ mode/category icon (14dp)             │   Plot Polygon   │
 └─ P2 PriceVerdict dot (8dp + white ring)       \  2dp #059669   /
                                                  `─ ─ ─ ─ ─ ─ ─ ─'
Selected Pin (Scale 1.18x, Inverted)     Cluster Bubble
╭───────────────────────────╮                 ╭─────────╮
│  ↓   🚗  ₹5.4 L           │  ← ctaBg fill  ╭┤  (24)   ├╮ ← 44dp soft ring
╰───────────────────────────╯    + 3dp #FFF   ╰┤         ├╯   32dp solid core
                                 + soft halo  ╰─────────╯
```

### 5.2 Map Tile Light & Dark Contrast Guidelines

- **Light Map Base Styling:** Desaturated warm/cool slate cartography (`landmass #F1F5F9`, `parks #E6F4EA`, `water #DBEAFE`, `major roads #FFFFFF` with `#CBD5E1` casing, `local roads #E2E8F0`, `labels #64748B` at 85% opacity). High-saturation reds/greens/purples/yellows belong **only** to Sell-Ox pins, boundaries, and search radii — never competing POIs or bright yellow highways.
- **Dark Map Base Styling:** Midnight slate cartography (`landmass #0F172A`, `parks #0F291E`, `water #082F49`, `major roads #1E293B`, `local roads #172033`, `labels #94A3B8`). Unselected pins switch to `#1F2937` fill with bright `darkPinBorder` (`#34D399`, `#818CF8`, etc.) so pins never blast pure white glare at night.
- **Attribution Placement (`00 D-16`, `00 §13`):** Render `MAP_TILE_ATTRIBUTION` (`© OpenStreetMap contributors` / tile vendor string from `/v1/meta/version`) in `10sp` `inkMuted` tucked cleanly `4dp` above the peek carousel (or bottom edge when carousel collapsed), ensuring `100%` visibility without obstructing buttons.

---

## 6. Core Component Library Catalog (`Sx*`)

Every component below maps directly to canonical DTOs in `04_BACKEND_API_SPEC.md`, enforces `>= 48×48dp` interactive targets, scales gracefully to `2.0x` font size, and adapts line-heights/widths for Malayalam (`ml`).

### 6.1 App Shell & Navigation (`5` Components)

#### 1. `SxModeSwitcherBar`
- **Anatomy:** Leading `28×28dp` Ox-horn mark (`mode.gradientStart -> gradientEnd` circle) + active mode title (`Real Estate` / `റിയൽ എസ്റ്റേറ്റ്`) + trailing `Icons.keyboard_arrow_down_rounded` chevron inside a `40dp` tinted `primarySoft` pill (`minHeight: 48dp` hit area), flanked by trailing utility icons (`Search`, `AI Assistant`, `Notifications` with unread dot).
- **Props / Variants:** `activeMode: ModeSummaryDto`, `unreadNotifications: int`, `onModeTap: VoidCallback`, `onSearchTap`, `onAssistantTap`, `onNotificationsTap`. Variants: `floatingOverlay` (on `/explore` with `level3` shadow) and `pinnedAppBar` (on `/browse`, `/deals`).
- **States:** `default`, `pressed` (pill scales `0.97`, tint deepens to `primary` @ `16%`), `loading` (shimmer placeholder `140×32dp` on initial `/v1/modes` boot).
- **Malayalam (`ml`) Rule:** Mode label uses `Flexible` inside the top bar so long Malayalam names (`മൊബൈൽ & ഗാഡ്ജറ്റുകൾ`) smoothly shrink/ellipsize at `maxLines: 1` without pushing trailing action icons off-screen.
- **Accessibility:** `Semantics(button: true, label: "Current mode: Real Estate. Tap to switch category mode")`. Trailing icon buttons have distinct `"Search"`, `"Sell-Ox Assistant"`, `"Notifications, N unread"` labels.

#### 2. `SxModePickerSheet`
- **Anatomy:** `24dp` top-radius modal bottom sheet with drag handle (`36×4dp`), header `"Choose Marketplace Mode"`, scrollable `2-column` grid of mode tiles (`12dp` gutter) showing icon circle, `en`/`ml` title, default radius (`10 km`), and live count badge (when cached), plus bottom info footer for Phase 3 coming-soon modes if disabled.
- **Props / Variants:** `modes: List<ModeSummaryDto>`, `selectedModeKey: String`, `countsByMode: Map<String, int>?`, `onSelect(String modeKey)`.
- **States:** `default`, `selected` (`2dp` `mode.primary` border + `mode.primarySoft` fill + trailing check badge), `disabled` (Phase 3 future preview greyed @ `55%` opacity with `"Coming soon"` tag), `pressed`.
- **Malayalam (`ml`) Rule:** Grid tiles use `IntrinsicHeight` rows (never fixed `childAspectRatio` that clips 2-line Malayalam titles like `വ്യാവസായികം` / `മൊബൈൽ & ഗാഡ്ജറ്റുകൾ`) with `minHeight: 84dp`.
- **Accessibility:** `Semantics(selected: isSelected, label: "${mode.name}, default radius ${mode.defaultRadiusKm} kilometres")`.

#### 3. `SxBottomNav`
- **Anatomy:** `64dp + safeArea.bottom` persistent surface bar with `1dp` top `borderSubtle` and `level4` elevation. 5 equal-width `StatefulShellRoute` branches (`00 §12`): `Explore` (`explore`), `Browse` (`browse`), `Sell` (`sell` — center elevated `mode.ctaBg` circular/squircle `+` button), `Deals` (`deals`, unread badge), `Me` (`me`, pending `AgentAction` badge dot). Active tab shows an animated `56×32dp` `mode.primarySoft` indicator disc behind the icon + bold `mode.badgeText` label.
- **Props / Variants:** `currentIndex: int`, `dealsUnreadCount: int`, `pendingAgentActionsCount: int`, `onTap(int index)`.
- **States:** `default`, `active`, `pressed`, `badgeAlert` (numeric badge `1–99+` in `dangerRed` for unread chats/pending approvals).
- **Malayalam (`ml`) Rule:** Labels (`മാപ്പ്`, `ലിസ്റ്റ്`, `വിൽക്കുക`, `ഡീലുകൾ`, `ഞാൻ`) stay concise 1-word Malayalam nouns at `11sp` (`lineHeight: 1.42`, `maxLines: 1`, `overflow: TextOverflow.ellipsis`). At `textScale >= 1.5`, hide text labels or dynamically allow compact icon+tooltip mode while keeping `48dp+` tap targets.
- **Accessibility:** `NavigationBar` semantics with `selected` state and unread announcement (`"Deals tab, 3 unread messages"`).

#### 4. `SxTopSearchBar`
- **Anatomy:** `48dp` rounded pill (`radius: pill`, `surface`, `1dp` `borderStrong` or `level3` shadow on map) containing leading search icon (`inkSecondary`), placeholder/query text (`Search cars, plots, phones...`), and trailing quick triggers: `Voice Search` (`SxVoiceSearchButton`) and `Visual/Image Search` (`Icons.center_focus_weak_rounded`, P2).
- **Props / Variants:** `query: String?`, `modeKey: String`, `isMapOverlay: bool`, `onTap()`, `onVoiceTap()`, `onCameraSearchTap()`, `onClearTap()`.
- **States:** `idle` (shows mode-aware prompt + Manglish hint), `populated` (shows query + clear `×` `48×48dp` button), `parsing` (subtle linear progress indicator along bottom edge during `POST /v1/search/parse`), `disabled`.
- **Malayalam (`ml`) Rule:** Placeholder `"തിരയുക (ഉദാ. ആക്ടിവ, വീട്...)"` uses `maxLines: 1` + `ellipsis`; expanded `/search` input supports multi-line wrap and Malayalam/Manglish IME seamlessly.
- **Accessibility:** `Semantics(textField: false, button: true, label: "Search listings in ${modeName}")` on tap-to-open bar; separate `48×48dp` semantic buttons for voice and camera search.

#### 5. `SxFloatingActionChip`
- **Anatomy:** `40dp` visual height (`48dp` vertical touch wrapper) stadium pill (`surfaceElevated`, `level2` shadow, `1dp` `borderSubtle`) with optional leading `16dp` icon + concise label + optional trailing count or dismiss `×`. Used on Map for `"Search this area"`, `"Draw area"`, `"5 km ▾"`, `"List"`, `"Layers"`, and on Browse for `"Compare (3)"`.
- **Props / Variants:** `label: String`, `icon: IconData?`, `isActive: bool` (switches to `mode.primarySoft` + `mode.badgeText` + `1.5dp` `mode.primary` border, or `mode.ctaBg` solid for primary map action `"Search this area"`), `isLoading: bool`, `onTap: VoidCallback`.
- **States:** `default`, `active`, `pressed`, `loading` (`14dp` `CircularProgressIndicator`), `disabled`.
- **Malayalam (`ml`) Rule:** Width expands intrinsically (`ConstrainedBox(maxWidth: 220)`), `maxLines: 1` on short map controls or wraps cleanly inside scroll strips.
- **Accessibility:** Explicit action label (`"Search listings in current map area"`).

### 6.2 Map & Spatial (`9` Components)

#### 6. `SxPricePin`
- **Anatomy:** See §5.1 diagram. Padded inside an invisible `48×48dp` GestureDetector wrapper so closely spaced pins remain reliably tappable.
- **Props / Variants:** `pin: MapPinDto`, `modeTheme: SxModeTheme`, `isSelected: bool`, `showFairPriceDot: bool` (Phase 2), `onTap: VoidCallback`. Variants: `standardPill`, `propertyTag` (`hasBoundary == true`), `promotedPin` (`isPromoted == true`), `freePin` (`listingType == GIVEAWAY`).
- **States:** `default`, `selected` (`1.18x` scale, inverted `ctaBg` fill, `3dp` white border), `visited` (slightly muted `92%` opacity / soft check tint after user opened `/listing/:id`), `newSince` (6dp pulsing top-right dot).
- **Malayalam (`ml`) Rule:** `freePin` renders `"സൗജന്യം"` (`11sp` SemiBold, `1.42` line-height) with dynamic pill horizontal padding (`10dp`) so no glyph edges touch the border.
- **Accessibility:** Individual pins participate in the map's accessible overlay list (see §8.1): `"₹55,000, Motors, 1.2 km away, Great Deal"` or `"₹42 Lakhs, Real Estate with plot boundary, Kazhakkoottam"`.

#### 7. `SxRealEstateBoundaryLayer`
- **Anatomy:** `flutter_map` `PolygonLayer` rendering simplified GeoJSON rings (`pins[].boundary` at `zoom >= 15` on `/explore`, full `ListingDetailDto.boundary` on `/listing/:id`, or `approxRadiusMeters` dashed circle when `EXACT` is off).
- **Props / Variants:** `polygons: List<BoundaryOverlayItem>`, `selectedListingId: String?`, `onPolygonTap(String listingId)`. Variants: `explorePreview` (fill 18%, stroke 2dp `#059669`), `selected` (fill 28%, stroke 3dp `#047857`), `approximatePrivacyCircle` (fill 10%, dashed 1.5dp).
- **States:** `hidden` (`zoom < 15`), `visible`, `selected`, `privacyMasked`.
- **Malayalam (`ml`) Rule:** Approximate privacy caption renders below mini-map (`"കൃത്യമായ സ്ഥാനം മറച്ചിരിക്കുന്നു (~400 മീ ചുറ്റളവ്)"`) without wrapping collisions.
- **Accessibility:** Mini-map wrapper exposes `"Plot boundary shown on map, 10 cents"` or `"Approximate location within 500 metres for seller privacy"`.

#### 8. `SxClusterMarker`
- **Anatomy:** Concentric circle (`44dp` translucent outer ring + `32dp` solid inner circle, `2dp` `#FFFFFF` border) displaying `cluster.count` (`2–999+`) in `pricePin` tabular bold, plus optional bottom mini-pill `"from ₹4.2L"` when `minPriceInr != null` and `zoom < 13`.
- **Props / Variants:** `cluster: MapClusterDto`, `modeTheme: SxModeTheme`, `showMinPriceTag: bool`, `onTap: VoidCallback`.
- **States:** `default`, `pressed` (scales `0.94`), `expanding` (fade-out during zoom transition).
- **Malayalam (`ml`) Rule:** Sub-tag `"₹4.2L മുതൽ"` adapts cleanly in width.
- **Accessibility:** `Semantics(button: true, label: "${cluster.count} listings clustered here, starting from ${formattedMinPrice}. Double tap to zoom in")`.

#### 9. `SxMapPeekCarousel`
- **Anatomy:** Horizontal `PageView.builder` (`viewportFraction: 0.84`, `height: 148dp`) docked `12dp` above `SxBottomNav`. Synchronizes bidirectionally with `selectedListingId` in Explore Map state: swiping card `i` moves map camera cleanly if pin is outside central `60%` viewport; tapping a pin animates `PageController` to that card (`350ms`).
- **Props / Variants:** `items: List<ListingCardDto>`, `selectedListingId: String?`, `isCollapsed: bool`, `onCardSelected(ListingCardDto)`, `onOpenDetail(String listingId)`, `onToggleWatch(String listingId)`.
- **States:** `visible`, `collapsed` (slid off-screen leaving `"Show N results"` floating pill), `loading` (horizontal row of 2 `SxSkeletonCard` peek cards), `empty` (single action card `"No listings here — Widen radius to 15 km"`).
- **Malayalam (`ml`) Rule:** Height uses `148dp` (or `164dp` automatically when `textScale > 1.3` or `ml` wraps title onto 2 lines) so bottom carousel never overflows vertically!
- **Accessibility:** Screen-reader focusable horizontal pager with `"Item 2 of 18"` index announcements.

#### 10. `SxMapPeekCard`
- **Anatomy:** Compact horizontal card (`radius: 16dp`, `surfaceElevated`, `level3` shadow, `12dp` internal padding): Left `108×108dp` rounded (`12dp`) cover thumbnail (`card720` WebP) with top-left `PROMOTED` or `Taken in Sell-Ox` micro-pill + top-right `48×48dp` hit-target Heart button; Right column: `[shortPrice + PriceVerdict dot/pill]` -> `[title 1-2 lines]` -> `[2–3 compact schema cardSpecs]` -> `[distance/ETA + seller verified shield]`.
- **Props / Variants:** `listing: ListingCardDto`, `isSelected: bool`, `onTap`, `onWatchToggle`.
- **States:** `default`, `selected` (`1.5dp` `mode.primary` rim), `watched` (filled heart in `dangerRed` / `mode.primary`), `loading`, `error` (broken image fallback shows mode-tinted icon placeholder).
- **Malayalam (`ml`) Rule:** Right column uses `Expanded` + `maxLines: 1` for spec summary (`"2021 · 24,000 കി.മീ · പെട്രോൾ"`) and `Flexible` on price + verdict row so long Malayalam verdict labels wrap onto next line or fall back to compact icon+short label cleanly.
- **Accessibility:** Single merged semantic card with separate semantic action for `"Save to watchlist"` / `"Remove from watchlist"`.

#### 11. `SxRadiusSelectorSheet`
- **Anatomy:** Bottom sheet (`24dp` top radius) allowing choice between **Radius Presets** (`1 km`, `3 km`, `5 km`, `10 km`, `25 km`, `50 km`) via interactive chips + smooth slider, **Locality Quick Search** (`GET /v1/localities/search`), and **Travel-Time Mode** segmented control (`Walk` / `2-Wheeler` / `Car`).
- **Props / Variants:** `currentRadiusKm: double`, `travelMode: TravelMode`, `localityName: String`, `onApply(radiusKm, travelMode, locality?)`.
- **States:** `default`, `customSlider`, `applying`.
- **Malayalam (`ml`) Rule:** Segmented travel mode buttons use icon + short localized label (`നടത്തം`, `ടു-വീലർ`, `കാർ`) inside `Expanded` columns with `minHeight: 48dp`.
- **Accessibility:** Slider exposes `semanticFormatterCallback` (`"10 kilometres"`).

#### 12. `SxDrawAreaToolbar`
- **Anatomy:** Floating top control pill (`surfaceElevated`, `level3`, `radius: pill`) rendered when user taps `"Draw"` on Explore Map. Shows instruction hint (`"Draw around the area you want"`), live vertex/area status, `"Undo"`, `"Clear"`, and primary `"Apply Area"` / `"Save Alert"` CTA once closed.
- **Props / Variants:** `drawState: DrawToolState` (`idle | drawing | closed | editing`), `matchingCount: int?`, `onUndo`, `onClear`, `onApply`, `onSaveAsSearch`.
- **States:** `drawing` (disables map pan while `Listener` captures pointer), `closed` (re-enables map pan + displays draggable vertex handles), `invalidSelfIntersecting` (`cautionAmber` inline hint `"Shape cannot cross itself — try again"`).
- **Malayalam (`ml`) Rule:** Multi-action bar stacks secondary `"മായ്ക്കുക"` + primary `"തിരയുക"` evenly in a `Wrap` or bottom pill bar if width narrows.
- **Accessibility:** Includes accessible fallback button `"Use radius instead of drawing"` because freehand canvas drawing requires fine motor control (`WCAG 2.5.1 Pointer Gestures`).

#### 13. `SxLocationPickerMap`
- **Anatomy:** Used in Sell Wizard Step 4 & Saved Search setup. Interactive map with centered fixed pin crosshair (`"Move map to place pin"`), locality autocomplete search box at top, `"Use GPS"` FAB, and segmented **Location Privacy** toggle (`APPROXIMATE ~400m [Recommended]` vs `EXACT` with clear explanation banner).
- **Props / Variants:** `initialPoint: GeoPoint?`, `precision: LocationPrecision`, `onChanged(point, locality, precision)`.
- **States:** `locatingGps`, `ready`, `outsideServiceArea` (`dangerRed` inline banner for Phase 1 service-boundary guard per `04 §2.5`: `"Sell-Ox is not yet available in this area"`), `permissionDenied` (manual locality search prompt).
- **Malayalam (`ml`) Rule:** Privacy toggle descriptions allow unlimited height (`Wrap`/multi-line) so Malayalam privacy explanation never truncates.
- **Accessibility:** Autocomplete search input provides full non-visual locality selection alternative to map panning.

#### 14. `SxBoundaryDrawerCanvas`
- **Anatomy:** Specialized Sell Wizard overlay (`real_estate.*` modes, adapted from Teritory `ListPropertySheet` boundary drawer). Interactive map supporting tap-to-add vertices or freehand trace, automatic ring closure (`>= 4` points, `<= 64` vertices matching `GeoPolygonSchema`), snap-to-close feedback (`16dp` green target ring around first vertex), live geodesic area readout badge (`"5.42 cents · 2,361 sq.ft"`), `"Undo Point"`, `"Clear"`, and `"Confirm Boundary"`.
- **Props / Variants:** `initialBoundary: GeoPolygon?`, `centerPoint: GeoPoint`, `onConfirm(GeoPolygon, double computedSqft)`.
- **States:** `empty` (guided coachmark `"Tap corners of your plot on satellite/street map"`), `tracing` (< 3 points), `closable` (`>= 3` points, first node pulses subtly), `closedEditable` (area computed + vertices draggable), `errorMaxVertices` (> 64 points auto-simplifies via Douglas-Peucker).
- **Malayalam (`ml`) Rule:** Area readout displays `"5.42 സെന്റ് · 2,361 ച.അടി"` with tabular numbers.
- **Accessibility:** Users unable to tap polygon corners can skip boundary drawing cleanly (`"Skip boundary — use pin only"`).

### 6.3 Cards & Feeds (`7` Components)

#### 15. `SxListingGridCard`
- **Anatomy:** Vertical 2-column Browse grid card (`radius: 12dp`, `surface`, `level1` shadow + `1dp` `borderSubtle`). Top `4:3` image (`card720`) with rounded top corners, top-left badge slot (`PROMOTED` or `NEW`), top-right `48×48dp` hit-target Heart overlay (`scrim` circular `32dp` backing for contrast on bright photos), bottom-left `PriceVerdict` pill (P2); Body (`12dp` padding): `[price + negotiable dot]` -> `[title, maxLines: 2]` -> `[2×2 or compact 3-slot schema specs]` -> `[locality · distance]` -> compact `SxSellerBadgeRow` footer.
- **Props / Variants:** `listing: ListingCardDto`, `showModeBadge: bool` (`true` when `mode == 'all'`), `onTap`, `onWatchToggle`, `onCompareToggle?`.
- **States:** `default`, `pressed`, `watched`, `comparedSelected` (`2dp` `mode.primary` border + check badge), `soldOrReserved` (`40%` dimmed thumbnail + dark pill `"RESERVED"` / `"SOLD"`).
- **Malayalam (`ml`) Rule:** Cards inside `MasonryGridView` / `IntrinsicHeight` rows never force fixed pixel height (`260dp` hardcoded overflows at `2.0x` scale or Malayalam 2-line titles); spec pills wrap gracefully.
- **Accessibility:** Consolidated semantic node (`"Royal Enfield Classic 350, ₹1,45,000, Great Deal, 2021, 18,000 km, Kazhakkoottam, 2.3 km away"`) with custom semantic actions `"Save"` and `"Add to compare"`.

#### 16. `SxListingListTile`
- **Anatomy:** Full-width horizontal feed card (`minHeight: 118dp`, `radius: 12dp`, `surface`, `level1`) used in Browse list view, Saved Watchlist, Seller Dashboard, and Search Results. Left `112×112dp` square media (`10dp` radius); Right flexible details: `[Title + Watch Heart]` -> `[Price + FairPricePill + PriceDropDelta (on Watchlist)]` -> `[3 schema cardSpecs]` -> `[Location · Time · Seller Verified]`.
- **Props / Variants:** `listing: ListingCardDto`, `watchlistPriceDropInr: int?`, `sellerStatsRow: ListingStatsDto?`, `onTap`, `onWatchToggle`.
- **States:** `default`, `pressed`, `priceDropped` (shows strikethrough `priceAtWatch` + green `"-₹8,000"` pill), `expired` (amber action `"Renew"` in `/me/listings`).
- **Malayalam (`ml`) Rule:** Uses `Row(crossAxisAlignment: CrossAxisAlignment.start)` with `Expanded` right column so text grows vertically without clipping.
- **Accessibility:** Announced cleanly in reading order (`Title -> Price -> Verdict -> Specs -> Location`).

#### 17. `SxSellerBadgeRow`
- **Anatomy:** Compact trust summary row: `24–36dp` avatar (or initials circle in `mode.primarySoft`) + `displayName` + verified tick (`Icons.verified_rounded` in `verifiedGreen` when `PHONE`/`GOVT_ID` present) + rating (`★ 4.8 (12)`) + response time pill (`"Replies in ~20m"`) + `PRO` tag if `isProSeller`.
- **Props / Variants:** `seller: SellerPublicDto`, `compact: bool` (card footer: avatar + name + verified tick + rating) vs `expanded: bool` (Listing Detail trust card: adds `soldCount`, `memberSince`, `lastActiveAt`).
- **States:** `unverified`, `phoneVerified`, `idVerified` (`verifiedGreen` badge + `"Govt ID Verified"`), `proDealer`.
- **Malayalam (`ml`) Rule:** Uses `Wrap` for secondary trust chips (`"12 വിറ്റു"`, `"സാധാരണ 20 മിനിറ്റിൽ മറുപടി"`) so long Malayalam trust labels wrap cleanly onto line 2.
- **Accessibility:** `"Seller Arun K, verified phone and ID, rated 4.8 out of 5 from 12 reviews, typically replies in 20 minutes"`.

#### 18. `SxFairPriceGauge`
- **Anatomy:** Signature market-intelligence widget on `/listing/:id` and Sell Step 5 (`POST /v1/intel/price-estimate`). Top row: Verdict pill (`Great Deal` / `Fair Price` / `Above Market` / `Overpriced` / `No Estimate` with icon + accessible color) + `"Why?"` `48dp` info button; Middle: horizontal P10–P90 range track (`8dp` height, `pill` radius) highlighting the **P25–P75 Fair Band** in `fairPrice` (`#0F766E` @ `25%`), median tick mark, and an elevated asking-price marker pin (`"You: ₹52K"` or `"Asking: ₹52K"`); Bottom: tabular P25 (`₹50,000`), Median (`₹56,000`), P75 (`₹62,000`) labels + explanation (`"Based on 23 similar bikes within 20 km over 90 days"`).
- **Props / Variants:** `band: FairPriceBandDto`, `askingPriceInr: int`, `onWhyTap: VoidCallback`. Variants: `buyerDetail` (read-only + `"Why?"` drawer), `sellerGuidance` (interactive quick-tap chips: `Sell faster ₹51K`, `Balanced ₹56K`, `Maximise ₹61K`).
- **States:** `greatDeal`, `fair`, `slightlyHigh`, `overpriced`, `unknown` (shows muted neutral bar + `"Need at least 5 comparable listings nearby to estimate fair price"`), `loading` (skeleton bar).
- **Malayalam (`ml`) Rule:** Bottom P25/Median/P75 labels stack cleanly in a 3-column `Row` with numeric values on line 1 (`tabularFigures`) and short captions (`കുറഞ്ഞത്`, `ശരാശരി`, `കൂടിയത്`) on line 2 (`maxLines: 2`, centered).
- **Accessibility:** `Semantics(label: "Fair price verdict: Great Deal, 7 percent below median. Market range 50,000 to 62,000 rupees based on 23 similar listings. Double tap Why for breakdown.")`.

#### 19. `SxAttributeSpecGrid`
- **Anatomy:** Schema-driven 2-column (or 3-column on tablet) grid of specification tiles grouped by `CategorySchemaDto.detailSections[]`. Each tile (`surfaceMuted`, `radius: 10dp`, `12dp` padding) displays a small leading `iconKey` icon (`16dp` `inkSecondary`), muted `label` (`caption`), and bold `value` (`title` with unit suffix, localized enum label, or checkmark/dash for booleans).
- **Props / Variants:** `sections: List<DetailSectionDto>`, `fields: List<CategoryFieldDefDto>`, `attributes: Map<String, dynamic>`, `locale: String`.
- **States:** `populated`, `missingOptionalHidden` (omits null optional keys), `allMissingFallback`, `loading`.
- **Malayalam (`ml`) Rule:** Tile height is **never** fixed (`GridView` replaced with responsive `Wrap` or intrinsic-height `Table` / paired `IntrinsicHeight` rows) so multi-word Malayalam keys like `"ഉടമസ്ഥാവകാശം"` (`Ownership`) and `"രജിസ്ട്രേഷൻ സംസ്ഥാനം"` never clip.
- **Accessibility:** Reads each pair sequentially as `"Fuel: Petrol"`, `"KM Driven: 28,000 kilometres"`.

#### 20. `SxCompareMatrixTable`
- **Anatomy:** Side-by-side comparison matrix (`/compare?ids=...`, up to 4 listings, `01 §7.3`). Sticky top header row (`88dp` + dynamic title) shows listing thumbnail, short title, price, `PriceVerdict` badge, and remove `×`; Left pinned attribute column (`112dp` wide) + horizontally scrollable item columns (`136dp` each) synced via `LinkedScrollController`. Includes a `"Highlight differences"` toggle that tints differing rows in `mode.primarySoft` (`8%` subtle highlight) and marks best price/lowest km/highest battery health with a subtle `greatDeal` check badge.
- **Props / Variants:** `items: List<ListingDetailDto>`, `highlightDiffsOnly: bool`, `onRemove(String id)`, `onOpenListing(String id)`.
- **States:** `2_items`, `3_items`, `4_items`, `emptyOrSingle` (CTA `"Add at least 2 listings from Browse to compare"`), `loading`.
- **Malayalam (`ml`) Rule:** Left attribute label column widens to `128dp` when `locale == 'ml'` and wraps cleanly up to 3 lines.
- **Accessibility:** Announces row header with every column cell (`"KM Driven — Listing 1: 18,000 km; Listing 2: 32,000 km"`).

#### 21. `SxSkeletonCard` (& Shimmer Rules)
- **Anatomy:** Structural placeholder matching exact dimensions of `SxListingGridCard`, `SxListingListTile`, `SxMapPeekCard`, or `SxFairPriceGauge` using `surfaceMuted` (`#F1F5F9` light / `#1E293B` dark) blocks with subtle left-to-right gradient sweep (`1400ms` loop).
- **Shimmer Rules:**
  - Always constrain skeleton count (`4` cards on Browse, `2` on Peek Carousel) — never render empty white screens during fetches.
  - Respect `MediaQuery.disableAnimationsOf(context)`: replace sweep animation with static `surfaceMuted` fill.
  - Never combine shimmer with spinning `CircularProgressIndicator` inside the same card.
- **Accessibility:** `ExcludeSemantics` on repeated skeleton placeholders with a single container announcement `"Loading listings..."`.

### 6.4 Forms & Schema-Driven Controls (`5` Components)

#### 22. `SxSchemaFormField`
- **Anatomy:** Universal schema-to-widget adapter reading `CategoryFieldDefDto` (`04 §1.3`) and dispatching strictly by `(type, uiHint.widget)`:
  - `enum` + `chips` -> `Wrap` of selectable `ChoiceChip`s (`minHeight: 40dp`, `48dp` tap envelope).
  - `enum` + `dropdown` -> Searchable bottom-sheet picker (required when options > 6).
  - `integer` / `number` + `number` -> Numeric `TextFormField` with localized `unit` suffix badge (`km`, `cc`, `cents`, `sq.ft`) and min/max validation.
  - `integer` (`year`) -> Dedicated year wheel / quick-decade chips (`2024`, `2023`, ..., `Older`).
  - `range` (facet) -> Dual-thumb slider + synchronized min/max inputs.
  - `boolean` + `toggle` -> `SwitchListTile` (`minHeight: 56dp`, full-row tap) with `label` + optional helper subtitle.
  - `date` -> Native adaptive date picker (`Asia/Kolkata`) with quick presets (`Available Immediately` / `Today`).
  - `string` + `text` -> Standard outlined text field with `uiHint.placeholder` and AI-prefilled sparkle badge when auto-populated by `ai.listing_draft`.
- **Props / Variants:** `field: CategoryFieldDefDto`, `value: dynamic`, `errorText: String?`, `isAiPrefilled: bool`, `onChanged(dynamic)`.
- **States:** `empty`, `focused` (`2dp` `mode.primary` border), `aiPrefilled` (subtle `mode.primarySoft` tint + `"AI suggested"` chip until user edits), `error` (`2dp` `dangerRed` border + explicit error text below), `disabled` (for `serverComputed: true` like `area_sqft_normalized`).
- **Malayalam (`ml`) Rule:** Label sits **above** the input field (`Column` label -> field, never floating hint-only labels inside tight inputs that clip tall Malayalam ascenders).
- **Accessibility:** Required fields announce `"Required"` and bind `errorText` via `Semantics(liveRegion: true)`.

#### 23. `SxFacetFilterSheet`
- **Anatomy:** Draggable full-height modal sheet (`24dp` top radius) dynamically generated from `CategorySchemaDto.facets[]` (sorted by `priority` and adaptive area usage, `01 §8`). Sticky header (`"Filters"` + `"Reset all"`), scrollable facet sections (Price range, Listing Type, Condition, Category-specific dynamic facets), sticky bottom bar showing live preview count CTA (`"Show 47 Listings"`).
- **Props / Variants:** `schema: CategorySchemaDto?`, `draftFilters: SearchFilterState`, `liveCount: int?`, `onApply(SearchFilterState)`, `onReset()`.
- **States:** `editing`, `counting` (debounce `250ms` count refresh shows subtle spinner in bottom button), `zeroResults` (bottom button warns `"0 matches — Clear 1 filter"`).
- **Malayalam (`ml`) Rule:** Facet filter chips always use `Wrap` (`spacing: 8, runSpacing: 8`) rather than fixed-width columns.
- **Accessibility:** Sticky top Close (`48×48dp`) and bottom Apply buttons remain fixed during scroll.

#### 24. `SxPriceInputInr`
- **Anatomy:** Dedicated currency input field (`radius: 12dp`, `minHeight: 56dp`) with pinned non-editable `₹` prefix container, live Indian comma formatting as user types (`120000 -> 1,20,000`), live human-readable helper badge underneath (`"= ₹1.20 Lakhs"` / `"= ₹1.20 ലക്ഷം"` — prevents missing-zero typos!), plus inline `"Negotiable"` toggle pill and `GIVEAWAY` `"Free"` shortcut when category permits.
- **Props / Variants:** `amountInr: int?`, `negotiable: bool`, `allowFree: bool`, `suggestedBand: FairPriceBandDto?`, `onChanged(amountInr, negotiable)`.
- **States:** `empty`, `valid`, `belowRecommendedAlert` (`cautionAmber` hint if `< 30%` of median to catch missing-zero mistakes like entering `45000` instead of `450000`!), `error`.
- **Malayalam (`ml`) Rule:** Helper line (`"= ₹4.50 ലക്ഷം"`) uses `bodySm` with `1.48` line-height.
- **Accessibility:** Announces typed amount in full words/numbers and validates missing-zero warning politely.

#### 25. `SxMediaPickerGrid`
- **Anatomy:** 3-column reorderable photo/video grid (`00 §14`: `1–15` photos, optional `1` video P2) inside Sell Wizard Step 1. Slot 0 shows `"Cover"` pill; first tile or prominent top banner offers `"Snap with Sell-Ox Camera"` (earns `takenInApp = true` trust badge) alongside `"Choose from Gallery"`. Each tile (`1:1` square, `12dp` radius) shows upload progress ring, status badge (`Processing`, `Failed -> Retry`), drag handle, and top-right `48×48dp` hit-target remove `×`.
- **Props / Variants:** `items: List<UploadMediaItem>`, `maxPhotos: int` (`15`), `allowVideo: bool`, `onCaptureCamera()`, `onPickGallery()`, `onReorder(oldIdx, newIdx)`, `onRemove(id)`, `onRetry(id)`.
- **States:** `empty` (dashed `2dp` `mode.primary` dropzone), `uploading` (determinate progress arc), `processing` (`MediaStatus.PROCESSING` spinner), `ready`, `rejectedOrFailed` (`dangerRed` outline + retry/remove), `qualityWarning` (`cautionAmber` chip `"Blurry photo — retake for faster sale"`).
- **Malayalam (`ml`) Rule:** Button labels stack icon above concise 2-line Malayalam label inside the empty capture cards.
- **Accessibility:** Explicit `"Move photo 2 left"`, `"Move photo 2 right"`, `"Remove photo 2"` custom semantic actions (since drag-and-drop isn't usable in TalkBack/VoiceOver!).

#### 26. `SxVoiceSearchButton`
- **Anatomy:** `48×48dp` circular/icon trigger embedded in `SxTopSearchBar` and Search screen. Tapping opens an inline compact listening sheet/overlay featuring animated soundwave bars in `mode.primary`, active language pill switcher (`English` / `മലയാളം` / `Auto`), live interim transcript preview, and `"Cancel"` / `"Search"` controls.
- **Props / Variants:** `locale: String`, `isListening: bool`, `onTranscriptReady(String query)`.
- **States:** `idle`, `listening` (animated bars; static mic ring under reduced-motion), `processing`, `micPermissionDenied` (graceful prompt to open OS settings), `errorNoSpeech`.
- **Malayalam (`ml`) Rule:** Displays `"കേൾക്കുന്നു... സംസാരിക്കുക"` and natively passes `ml-IN` / `en-IN` recognizer hint.
- **Accessibility:** Announces `"Voice search, tap to speak in Malayalam or English"`.

### 6.5 Chat, Deals, Agent & Feedback (`11` Components)

#### 27. `SxChatBubble`
- **Anatomy:** Message container (`maxWidth: 78%` of viewport, `radius: 16dp` with `4dp` sharp tail corner on sender's bottom edge). **Outgoing (self):** `mode.ctaBg` fill (light) / `mode.primarySoft` (`#1E1B4B` etc.) or `#1E293B` surface + `#F8FAFC` text (dark — avoids eye-burning neon chat bubbles; we recommend `mode.primarySoft` / `surfaceElevated` or `mode.ctaBg` with `onPrimary` white text for crisp contrast!). Let's standardize: **Outgoing** uses `mode.ctaBg` with `mode.onPrimary` (`>= 4.60:1`) in Light Mode and `mode.darkPrimarySoft` with `mode.inkPrimary` (`#F8FAFC`, `>= 10:1`) in Dark Mode. **Incoming:** `surfaceMuted` (`#F1F5F9` light / `#1E293B` dark) with `inkPrimary`. Includes optional media thumbnail, timestamp (`Asia/Kolkata`, `hh:mm a`), and delivery ticks (`Sending`, `Sent`, `Read` in `mode.primary`).
- **Props / Variants:** `message: MessageDto`, `isMine: bool`, `isGroupedWithPrevious: bool`, `onImageTap`, `onRetry`.
- **States:** `sending` (`70%` opacity + clock icon), `sent`, `read`, `failed` (`dangerRed` `"Tap to retry"`), `systemMessage` (centered muted pill `"Offer accepted · Visit scheduled"`).
- **Malayalam (`ml`) Rule:** Uses `body` (`14sp`, `ml` line-height `1.50`) so wrapped Malayalam chat lines never collide vertically with timestamp footer.
- **Accessibility:** `"You said: Is the bike still available? Sent 4:15 PM, Read."`

#### 28. `SxOfferCard`
- **Anatomy:** Rich structured card (`maxWidth: 86%`, `radius: 16dp`, `surface`, `1.5dp` status border, `level1` shadow) embedded inline inside chat (`MessageType.OFFER` / `OfferDto`). Header strip: tag `"OFFER"` / `"COUNTER OFFER"` + status badge (`PENDING`, `COUNTERED`, `ACCEPTED`, `DECLINED`, `WITHDRAWN`, `EXPIRED`); Body: bold `priceHero`-scale rupee amount (`₹48,000`) + delta vs asking price (`"-8% below ₹52,000"` in `inkSecondary`), optional buyer/seller note, and live `48h` expiry countdown (`"Expires in 46h 12m"`); Action bar (only when actionable by current user & status `PENDING`): `[Decline]` + `[Counter]` + `[Accept Offer]` (`ctaBg`), or `[Withdraw]` for sender.
- **Props / Variants:** `offer: OfferDto`, `askingPriceInr: int`, `viewerIsRecipient: bool`, `onAccept`, `onDecline`, `onCounter`, `onWithdraw`.
- **States:** `pending`, `countered` (muted historical strikethrough + `"Countered with ₹50,000"`), `accepted` (`greatDealSoft` banner + `"Offer Accepted — Schedule Visit"` CTA), `declined`, `withdrawn`, `expired` (`65%` muted).
- **Malayalam (`ml`) Rule:** Action buttons stack vertically (`Accept` full-width top, `Counter` + `Decline` split row below) whenever localized strings exceed narrow width (`<= 340dp` bubble width).
- **Accessibility:** Announces full offer state, rupee figure, expiry time, and distinct action buttons.

#### 29. `SxVisitCard`
- **Anatomy:** Structured meetup/inspection card (`VisitDto`, Phase 3) embedded in `/deals/:conversationId`. Header: calendar icon + `"Scheduled Visit"` + `VisitStatus` pill (`PROPOSED`, `CONFIRMED`, `RESCHEDULED`, `CANCELLED`, `COMPLETED`, `NO_SHOW`); Body: IST date & time (`"Sun, 20 Dec · 4:30 PM IST"`), location chip showing `SafeMeetSpot` verified shield (`"Technopark Phase 1 Main Gate · Verified Safe-Meet Spot"`) or custom point + mini static map preview + `"Directions"` / `"Share Live Trip"` links; Footer actions (`Confirm` / `Reschedule` / `Cancel` / `Mark Completed`).
- **Props / Variants:** `visit: VisitDto`, `viewerIsProposer: bool`, `onConfirm`, `onReschedule`, `onCancel`, `onComplete`, `onDirections`.
- **States:** `proposed`, `confirmed` (`verifiedGreen` header tint), `rescheduled`, `cancelled`, `completed` (triggers `"Leave a Review"` CTA!).
- **Malayalam (`ml`) Rule:** Date/time row wraps gracefully across 2 lines if weekday + Malayalam month string expands.
- **Accessibility:** Announces status, date/time in full, Safe-Meet status, and button actions.

#### 30. `SxSafetyNudgeBanner`
- **Anatomy:** High-visibility protective alert strip (`radius: 12dp`, `1.5dp` border, `12dp` padding) triggered automatically by `MessageDto.riskWarnings[]` (`CHAT_ADVANCE_PAYMENT`, `CHAT_PAYMENT_QR`, `CHAT_OFF_PLATFORM_LINK`, `CHAT_OTP_REQUEST`, `00 §5`) or `ListingDetailDto.riskNotice`. Left `20dp` warning/shield icon + localized warning copy (`"Never pay an advance or scan a QR code to 'receive' money before inspecting the item in person."`) + trailing `"Report"` / `"Learn more"` action button (`48dp` target).
- **Props / Variants:** `severity: RiskLevel` (`HIGH`/`MEDIUM` -> `dangerRed` `#FEE2E2`/`#991B1B`; `LOW` -> `cautionAmber` `#FEF3C7`/`#92400E`), `title: String`, `body: String`, `onReportTap?`, `onDismiss?` (non-dismissible for `HIGH` scam patterns!).
- **States:** `caution`, `highRiskDanger` (persistent, cannot be closed for `CHAT_ADVANCE_PAYMENT` / `CHAT_PAYMENT_QR` / `CHAT_OTP_REQUEST`).
- **Malayalam (`ml`) Rule:** Unlimited vertical growth; never truncates legal/safety text (`maxLines: null`).
- **Accessibility:** `Semantics(liveRegion: true, label: "Safety warning: ...")` immediately alerts screen-reader users when triggered in live Socket.IO chat.

#### 31. `SxAgentActionCard`
- **Anatomy:** Human-in-the-loop approval card (`AgentActionDto`, `04 §1.5`, `01 §5.5`) on `/inbox/agent-actions`. Header: tool category icon (`send_offer`, `publish_listing`, `mark_sold`, `ask_seller_question`, etc.) + client badge (`"Claude Desktop"` / `"Gemini"` in `surfaceMuted` pill with `mono` dot) + status badge + `24h` expiration timer (`"Expires in 22h 15m"` in `cautionAmber`); Body: human-readable `summary` + expandable structured parameter diff/preview box (`surfaceMuted`, `JetBrains Mono` / tabular key-value rows: e.g. `Listing: Honda Activa 6G (SX-7K3P9Q)`, `Offer Amount: ₹48,000`, `Note: Ready to inspect today`); Footer: `[Reject]` (`SxSecondaryButton`) + optional `[Edit]` + `[Approve & Execute]` (`SxPrimaryButton`).
- **Props / Variants:** `action: AgentActionDto`, `onApprove(editedPayload?)`, `onReject(reason?)`, `onInspectListing(String? listingId)`.
- **States:** `pending`, `approving` (`EXECUTING` spinner), `executed` (`verifiedGreen` confirmation `"Action completed"`), `rejected`, `failed` (`dangerRed` showing `failureReason`), `expired` (muted `"Expired after 24h"`).
- **Malayalam (`ml`) Rule:** Parameter keys and action labels wrap cleanly in `Table` rows; primary Approve and Reject sit side-by-side in equal `Expanded` containers (or stack if `textScale > 1.5`).
- **Accessibility:** Announces `"AI approval request from Claude Desktop: Send offer of 48,000 rupees on Honda Activa 6G, expires in 22 hours"`.

#### 32. `SxToast` & `SxErrorBanner`
- **`SxToast`:** Floating rounded pill (`radius: 12dp`, `#0F172A` light / `#F8FAFC` dark inverted high-contrast toast with `level3` shadow) anchored above `SxBottomNav` (`16dp` clearance). Variants: `info`, `success` (`verifiedGreen` check), `warning` (`cautionAmber`), `error` (`dangerRed`), optional `"Undo"` button (`48dp` target). Auto-dismiss `3.5s` (or `6s` if `"Undo"` present).
- **`SxErrorBanner`:** Inline persistent state banner (`radius: 12dp`, `overpricedSoft` / `dangerRed` border) shown at top of feeds/forms when network fails, rate limit hits (`429`), or validation fails, with `"Retry"` / `"Dismiss"` action (`48dp` hit target).
- **Accessibility:** Uses `SemanticsService.announce` / `liveRegion: true` so transient errors/toasts are spoken without stealing focus.

#### 33. `SxEmptyState`
- **Anatomy:** Centered vertical illustration/icon container (`72×72dp` `mode.primarySoft` circle with `36dp` `mode.primary` icon) + `h2` title + `body` 1–2 line helpful explanation + up to 2 actionable recovery buttons (e.g., `"No listings within 5 km"` -> `[Widen to 15 km]` + `[Create Alert for This Area]`).
- **Props / Variants:** `icon: IconData`, `title: String`, `subtitle: String`, `primaryActionLabel: String?`, `onPrimaryAction?`, `secondaryActionLabel: String?`, `onSecondaryAction?`.
- **States:** `noSearchResults`, `noSavedItems`, `noChats`, `noAgentActions`, `offlineNoCache`.
- **Malayalam (`ml`) Rule:** Bounded max text width (`320dp`) centered with generous vertical padding so long Malayalam explanations stay balanced.
- **Accessibility:** Ordered heading -> description -> actionable button.

#### 34. `SxPrimaryButton` & `SxSecondaryButton`
- **`SxPrimaryButton`:** Full-width or intrinsic pill/rounded (`radius: 12dp` inside forms/sheets, `pill` on floating CTAs), `minHeight: 48dp`, `mode.ctaBg` fill (light) / `mode.darkPrimary` (dark), `mode.onPrimary` `title` (`15sp` SemiBold) + optional `18dp` leading icon. States: `default`, `pressed` (`mode.primaryDark` / scale `0.98`), `loading` (centered `20dp` spinner replacing text while maintaining width), `disabled` (`surfaceMuted` + `inkMuted` text).
- **`SxSecondaryButton`:** `minHeight: 48dp`, transparent or `surface` fill, `1.5dp` `borderStrong` (or `mode.primary` when `tinted: true`), `inkPrimary` (or `mode.badgeText`) label. Also includes `destructive` variant (`dangerRed` text & outline).
- **Malayalam (`ml`) Rule:** Uses `padding: EdgeInsets.symmetric(horizontal: 16, vertical: 12)` and `maxLines: 2, textAlign: TextAlign.center` inside `ConstrainedBox(minHeight: 48)` so multi-word Malayalam actions (`"വില നിർദ്ദേശം അയയ്ക്കുക"`) never truncate at `2.0x` font scale!
- **Accessibility:** `Semantics(button: true, enabled: !disabled)` with automatic loading state description (`"Submitting..."`).

#### 35. `SxConfirmationSheet`
- **Anatomy:** Standard non-blocking bottom sheet (`24dp` top radius) replacing legacy center AlertDialogs for irreversible or high-stakes actions (Mark as Sold, Delete Listing, Revoke MCP Token, Block User, Cancel Visit). Icon badge + `h2` title + clear consequence description + optional reason selector/note field + vertical or side-by-side `[Cancel]` (`SxSecondaryButton`) and `[Confirm]` (`SxPrimaryButton` or `dangerRed` destructive primary).
- **Props / Variants:** `title: String`, `message: String`, `confirmLabel: String`, `isDestructive: bool`, `requireTypedOrReason: bool`, `onConfirm(String? reason)`.
- **States:** `idle`, `confirming` (disables barrier dismiss while API call in flight), `error` (inline `SxErrorBanner` inside sheet).
- **Malayalam (`ml`) Rule:** Buttons stack vertically (Confirm top, Cancel bottom) whenever `locale == 'ml'` or text scales `> 1.3x`.
- **Accessibility:** Automatically focuses sheet header on open; barrier tap dismisses unless `isSubmitting`.

---

## 7. Screen Layout Wireframes & Responsive Rules

All mobile portrait wireframes target a canonical **`390×844 dp`** phone viewport (`16dp` outer horizontal gutters, `SafeArea` top/bottom respected).

### 7.1 Explore Map (`/explore`) — Portrait `390×844`

```text
┌──────────────────────────────────────────────────────────┐ 0dp (SafeArea Top)
│ ┌──────────────────────────────────────────────────────┐ │
│ │ [🐂 Real Estate ▾]        [🔍]    [🤖]    [🔔•]      │ │ 56dp SxModeSwitcherBar
│ └──────────────────────────────────────────────────────┘ │
│ [Land] [House] [Flat] [For Rent] [Under ₹50L] [⚙️ More]  │ 40dp Quick Chip Strip
├──────────────────────────────────────────────────────────┤
│ [🎯 10 km ▾]                              [✏️ Draw Area] │ 12dp inset overlays
│                                           [🗂️ Layers   ] │
│            ╭────────╮                                    │
│            │  (14)  │     ┌───────────────────────┐      │
│            ╰────────╯     │ 🏠 10c · ₹6.5 L/c     │      │
│                           └───────────┬───────────┘      │
│    ┌─────────────────┐         .─ ─ ─ ▼ ─ ─ ─.           │
│    │ ● 🏠 ₹42 L   •  │        /  18% #059669  \          │
│    └─────────────────┘       │   Plot Polygon  │         │
│                               `─ ─ ─ ─ ─ ─ ─ ─'          │
│           ╭──────────────────────────╮                   │
│           │ ● 🏠 ₹68 L  (Selected)   │  [📍 My Location] │
│           ╰──────────────────────────╯  [☰ List View   ] │
│ [↻ Search this area]                                     │
│ © OpenStreetMap contributors                             │
│ ┌───────────────────────────────────────┐ ┌────────────┐ │
│ │ ┌─────────┐ ₹68 L  ● Fair Price   [♡] │ │ ┌────────┐ │ │ 132dp SxMapPeekCarousel
│ │ │  Photo  │ 3 BHK House, Kazhakkoottam│ │ │ Photo  │ │ │ (Next card peeks right)
│ │ │ (720w)  │ 1650 sqft · Semi · 4.5 c  │ │ │        │ │ │
│ │ └─────────┘ ✓ Arun K · 1.4 km · 6 min │ │ └────────┘ │ │
│ └───────────────────────────────────────┘ └────────────┘ │
├──────────────────────────────────────────────────────────┤
│ [🗺 Explore]  [☰ Browse]   [ ＋ ]   [💬 Deals•]  [👤 Me] │ 64dp SxBottomNav + SafeArea
└──────────────────────────────────────────────────────────┘
```

### 7.2 Mode Switcher Bottom Sheet (`SxModePickerSheet`)

```text
┌──────────────────────────────────────────────────────────┐
│                         ━━━━━━                           │ Drag handle (24dp radius)
│  Switch Marketplace Mode                             [✕] │
│  Changes map pins, filters, specs & AI assistant context │
├──────────────────────────────────────────────────────────┤
│ ┌─────────────────────────┐ ┌──────────────────────────┐ │
│ │ [🐂]  All Items         │ │ [🏠]  Real Estate     ✓  │ │ Selected: 2dp #059669
│ │       എല്ലാം            │ │       റിയൽ എസ്റ്റേറ്റ്     │ │ + #ECFDF5 soft fill
│ │       5 km · 412 active │ │       10 km · 86 active  │ │
│ └─────────────────────────┘ └──────────────────────────┘ │
│ ┌─────────────────────────┐ ┌──────────────────────────┐ │
│ │ [🚗]  Motors            │ │ [📱]  Mobiles & Gadgets  │ │
│ │       വാഹനങ്ങൾ          │ │       മൊബൈൽ & ഗാഡ്ജറ്റുകൾ│ │
│ │       15 km · 124 active│ │       5 km · 98 active   │ │
│ └─────────────────────────┘ └──────────────────────────┘ │
│ ┌─────────────────────────┐ ┌──────────────────────────┐ │
│ │ [🧊]  Home Appliances   │ │ [🛋️]  Furniture & Home   │ │
│ │       ഗൃഹോപകരണങ്ങൾ     │ │       ഫർണിച്ചർ          │ │
│ │       5 km · 61 active  │ │       5 km · 43 active   │ │
│ └─────────────────────────┘ └──────────────────────────┘ │
│ ── Phase 3 (Config-Enabled) ──────────────────────────── │
│ [👗 Fashion] [🎸 Hobbies] [🐾 Pets] [🏭 Comm.] [🎁 Free] │ (Hidden until server enables)
└──────────────────────────────────────────────────────────┘
```

### 7.3 Browse + Schema Facets (`/browse` & `SxFacetFilterSheet`)

```text
┌──────────────────────────────────────────────────────────┐
│ [🚗 Motors ▾]   [🔍 Search Swift, Activa...   🎙️  📷]   │
├──────────────────────────────────────────────────────────┤
│ [⚙️ Filters (3)] [Sort: Best Value ▾] [⊞ Grid/List]     │
│ [2020+ ✕] [Petrol ✕] [Under ₹1L ✕]       84 results      │ Active removable chips
├──────────────────────────────────────────────────────────┤
│ ┌────────────────────────┐ ┌───────────────────────────┐ │
│ │ ┌────────────────────┐ │ │ ┌───────────────────────┐ │ │ 12dp gutter 2-col Grid
│ │ │ [PROMOTED]     [♡] │ │ │ │ [NEW]             [♡] │ │ │
│ │ │      Photo         │ │ │ │        Photo          │ │ │
│ │ │ [↓ Great Deal]     │ │ │ │ [✓ Fair Price]        │ │ │
│ │ └────────────────────┘ │ │ └───────────────────────┘ │ │
│ │ ₹64,000                │ │ ₹1,42,000                 │ │
│ │ Honda Activa 6G DLX    │ │ Royal Enfield Classic 350 │ │
│ │ 2022 · 11k km · 1st    │ │ 2021 · 18k km · Petrol    │ │ 3 schema cardSlots
│ │ Kazhakkoottam · 1.2 km │ │ Technopark · 2.4 km       │ │
│ │ ✓ Rahul M · ★ 4.9      │ │ ✓ Deepa S · ★ 4.7         │ │
│ └────────────────────────┘ └───────────────────────────┘ │
│                     [ ⚖️ Compare (2) ]                   │ Floating pill above BottomNav
├──────────────────────────────────────────────────────────┤
│ [🗺 Explore]  [☰ Browse]   [ ＋ ]   [💬 Deals]   [👤 Me] │
└──────────────────────────────────────────────────────────┘

Overlay: SxFacetFilterSheet (Bottom Sheet)
┌──────────────────────────────────────────────────────────┐
│ Filters (Motors · Bikes)                     [Reset All] │
├──────────────────────────────────────────────────────────┤
│ Price Range (₹)          [₹20,000]  ──  [₹1,50,000]      │
│ ───●━━━━━━━━━━━━━━━━━━━━━━●───────                       │
│ Manufacture Year (schema facet: range)                   │
│ [2022+] [2020+] [2018+] [Custom: 2018 – 2026]            │
│ Fuel Type (schema facet: multi_enum)                     │
│ [✓ Petrol] [ Electric] [ Diesel]                         │
│ KM Driven (schema facet: range)   [0] — [30,000 km]      │
├──────────────────────────────────────────────────────────┤
│ [         Show 84 Matching Listings (Motors)           ] │ Sticky CTA (48dp+)
└──────────────────────────────────────────────────────────┘
```

### 7.4 Listing Detail (`/listing/:id`)

```text
┌──────────────────────────────────────────────────────────┐
│ ←  [SX-7K3P9Q]                      [⚖️] [🔗] [♡] [⋮]    │ Transparent -> solid on scroll
│ ┌──────────────────────────────────────────────────────┐ │
│ │                                                      │ │
│ │              16:10 Media Gallery                     │ │
│ │   [📷 Taken in Sell-Ox]                    [1 / 6]   │ │
│ └──────────────────────────────────────────────────────┘ │
│                                                          │
│ ₹52,000   Negotiable · Open to Exchange                  │ priceHero (24sp ExtraBold)
│ Honda Activa 6G STD — Single Owner, Showroom Serviced    │ h1 (22sp Bold)
│ Kazhakkoottam · 1.2 km (6 min by 2-wheeler) · 2h ago     │
│                                                          │
│ ┌─ Fair Price Insight (Phase 2) ───────────────────────┐ │ SxFairPriceGauge
│ │ [↓ Great Deal · -7%]                 [Why? ⓘ]        │ │
│ │  P25 ────●━━━━━━━━[Asking ₹52K]━━━━━━●──── P75       │ │
│ │  ₹50,000          ₹56,000 (Med)      ₹62,000         │ │
│ │  Based on 23 similar scooters within 20 km (90d)     │ │
│ └──────────────────────────────────────────────────────┘ │
│                                                          │
│ Key Specs (Schema Sections)                              │ SxAttributeSpecGrid
│ ┌──────────────────────┐ ┌─────────────────────────────┐ │
│ │ 📅 Year       2022   │ │ 🛣️ KM Driven   11,400 km    │ │
│ │ ⛽ Fuel      Petrol  │ │ 👤 Owners      1st Owner    │ │
│ └──────────────────────┘ └─────────────────────────────┘ │
│                                                          │
│ Location (Approximate Area ~400 m)                       │ Mini-map (approx circle
│ ┌──────────────────────────────────────────────────────┐ │ or real_estate boundary)
│ │           (  📍 ~400m privacy circle  )              │ │
│ └──────────────────────────────────────────────────────┘ │
│                                                          │
│ Seller Trust Card (Arun Nair · ✓ Phone · ✓ Govt ID)      │ SxSellerBadgeRow
│ ★ 4.9 (14 deals) · Sold 9 · Replies in ~15 min           │
│                                                          │
│ [🤖 Ask AI about this listing]  ·  Public Q&A (3)        │
├──────────────────────────────────────────────────────────┤
│ ┌─────────────────────────┐ ┌──────────────────────────┐ │ Sticky Bottom CTA Bar
│ │   💬 Chat with Seller   │ │     💰 Make Offer        │ │ 48dp buttons + SafeArea
│ └─────────────────────────┘ └──────────────────────────┘ │
└──────────────────────────────────────────────────────────┘
```

### 7.5 Sell Wizard (`/sell`) & Boundary Drawer (`SxBoundaryDrawerCanvas`)

```text
Sell Wizard Step Flow (Progress Stepper 1–5)
┌──────────────────────────────────────────────────────────┐
│ ← Sell in Real Estate                     [Save Draft]   │
│ ●━━━●━━━○━━━○━━━○  Step 2 of 5: Property Details         │
├──────────────────────────────────────────────────────────┤
│ ┌─ ✨ AI Draft Ready ──────────────────────────────────┐ │
│ │ Detected: Residential Land · Prefilled 4 fields [Why]│ │
│ └──────────────────────────────────────────────────────┘ │
│ Area * (required)                                        │ SxSchemaFormField
│ ┌─────────────────────────────┐ ┌──────────────────────┐ │
│ │ 5.5                         │ │ cents              ▾ │ │
│ └─────────────────────────────┘ └──────────────────────┘ │
│ Normalized: 2,395.8 sq.ft (auto-computed)                │
│                                                          │
│ Vehicle Road Access *   [ Yes, Road Access  [●] ]        │
│ Facing (Optional)       [N] [E] [✓ NE] [S] [W] ...       │
│ Asking Price (INR) *                                     │ SxPriceInputInr
│ ┌──────────────────────────────────────────────────────┐ │
│ │ ₹  42,00,000                                         │ │
│ └──────────────────────────────────────────────────────┘ │
│ = ₹42.00 Lakhs · Market range ₹38L – ₹47L   [Negotiable] │
├──────────────────────────────────────────────────────────┤
│ [ Back ]                         [ Next: Draw Boundary ] │
└──────────────────────────────────────────────────────────┘

Step 4: SxBoundaryDrawerCanvas (Real Estate Polygon Mode)
┌──────────────────────────────────────────────────────────┐
│ ← Draw Plot Boundary (Optional)           [Skip Step]    │
├──────────────────────────────────────────────────────────┤
│ [🔍 Search locality...]                 [🛰️ Satellite]   │
│                                                          │
│         [●]───────────[●]                                │ Draggable 12dp vertices
│         │   5.48 cents  │                                │ 18% #059669 fill + 2dp stroke
│         │  2,387 sq.ft  │                                │
│         [●]───────────(◎)  ← Tap first node to close     │
│                                                          │
│ [↩ Undo]  [🗑 Clear]           [ 📍 Use Current GPS ]    │
├──────────────────────────────────────────────────────────┤
│ Privacy: (●) Exact Plot Boundary   ( ) ~400m Approx      │
│ [              Confirm Boundary (5.48 cents)           ] │
└──────────────────────────────────────────────────────────┘
```

### 7.6 Chat Thread (`/deals/:conversationId`) with Inline Offers & Safety Nudge

```text
┌──────────────────────────────────────────────────────────┐
│ ←  [Arun Nair ✓] · Active 5m ago           [📞] [⋮]      │ Masked Call + Report/Block
│ ┌──────────────────────────────────────────────────────┐ │
│ │ [Thumb] Honda Activa 6G · ₹52,000   [NEGOTIATING ▾]  │ │ Sticky Listing Context Bar
│ └──────────────────────────────────────────────────────┘ │
├──────────────────────────────────────────────────────────┤
│ ┌─ ⚠️ Safety Alert (Danger) ───────────────────────────┐ │ SxSafetyNudgeBanner
│ │ Never scan a QR code or pay an advance before seeing │ │
│ │ the item in person.                      [Report ↗]  │ │
│ └──────────────────────────────────────────────────────┘ │
│                                                          │
│ ┌─ Buyer (Me) ─────────────────────────────────────────┐ │ SxChatBubble (Outgoing)
│ │ Hi, is the bike available to inspect near Technopark?│ │
│ └──────────────────────────────────────────── 4:10 PM ✓✓ ┘ │
│                                                          │
│ ┌─ OFFER · PENDING ────────────── Expires in 47h 18m ──┐ │ SxOfferCard (Inline)
│ │ ₹48,000   (-7.7% vs ₹52,000 asking)                  │ │
│ │ "Can pick up today evening with cash/UPI on spot."   │ │
│ │ [   Decline   ]  [  Counter  ]  [  ✓ Accept ₹48K  ]  │ │
│ └──────────────────────────────────────────────────────┘ │
│                                                          │
│ ┌─ SCHEDULED VISIT · CONFIRMED ────────────────────────┐ │ SxVisitCard (Phase 3)
│ │ 📅 Sun, 20 Dec · 5:00 PM IST                         │ │
│ │ 🛡️ Technopark Phase 1 Gate (Verified Safe-Meet Spot) │ │
│ │ [ Directions ]               [ Share Live Trip ]     │ │
│ └──────────────────────────────────────────────────────┘ │
├──────────────────────────────────────────────────────────┤
│ [💰 Offer] [📅 Visit] [📷 Photo]                         │ Quick Deal Chips
│ ┌──────────────────────────────────────────────┐ ┌─────┐ │
│ │ Type message or tap quick reply...           │ │  ➤  │ │
│ └──────────────────────────────────────────────┘ └─────┘ │
└──────────────────────────────────────────────────────────┘
```

### 7.7 Agent Action Inbox (`/inbox/agent-actions`) & Connect Your AI (`/me/ai`)

```text
/inbox/agent-actions (Human-in-the-Loop Approvals)
┌──────────────────────────────────────────────────────────┐
│ ← Agent Action Inbox                [Pending (2)] [Past] │
├──────────────────────────────────────────────────────────┤
│ ┌─ SxAgentActionCard ──────────────────────────────────┐ │
│ │ [💰 Send Offer]   [Claude Desktop]    ⏳ 23h 41m left │ │
│ │                                                      │ │
│ │ Send ₹48,000 offer on Honda Activa 6G (SX-7K3P9Q)    │ │
│ │ ┌──────────────────────────────────────────────────┐ │ │
│ │ │ listingId : SX-7K3P9Q (₹52,000)                  │ │ │ JetBrains Mono diff box
│ │ │ amountInr : ₹48,000  (-7.7% · Great Deal)        │ │ │
│ │ │ note      : "Ready to inspect near Kazhakkoottam"│ │ │
│ │ └──────────────────────────────────────────────────┘ │ │
│ │ [   Reject   ]  [ Edit ]  [  ✓ Approve & Send Offer ]│ │ 48dp actions
│ └──────────────────────────────────────────────────────┘ │
│ ┌─ SxAgentActionCard ──────────────────────────────────┐ │
│ │ [🚀 Publish Listing]  [Gemini CLI]    ⏳ 19h 10m left │ │
│ │ Publish draft "LG 260L Double Door Fridge" at ₹14,500│ │
│ │ [   Reject   ]  [ Preview ]  [ ✓ Approve & Publish ] │ │
│ └──────────────────────────────────────────────────────┘ │
└──────────────────────────────────────────────────────────┘

/me/ai (Connect Your AI — MCP Platform)
┌──────────────────────────────────────────────────────────┐
│ ← Connect Your AI (MCP)                        [Activity]│
├──────────────────────────────────────────────────────────┤
│ ┌─ MCP Endpoint · ONLINE ──────────────────────────────┐ │
│ │ https://mcp.sellox.app/mcp               [📋 Copy]   │ │
│ │ Quota: 48 / 600 calls today (Free Tier)              │ │
│ │ ██████░░░░░░░░░░░░░░░░░░░░░░░░░░░  8% used           │ │
│ └──────────────────────────────────────────────────────┘ │
│ One-Tap Setup Guides                                     │
│ [Claude Desktop] [Gemini CLI] [ChatGPT] [Cursor] [VSCode]│
│                                                          │
│ Personal Access Tokens (PAT)           [+ Generate PAT]  │
│ ┌──────────────────────────────────────────────────────┐ │
│ │ 🔑 Claude Desktop Home      sx_pat_9f4a...  [Revoke] │ │
│ │    Scopes: listings:read · market:read · Exp Mar 13  │ │
│ └──────────────────────────────────────────────────────┘ │
│ Try Asking Your AI:                                      │
│ "Find the 5 best-value Activas under ₹55k within 8 km"   │
└──────────────────────────────────────────────────────────┘
```

### 7.8 Tablet & Foldable Responsive Rules (`>= 600dp` Wide)

| Breakpoint | Layout Pattern | Navigation Chrome | Map + List Split Behavior |
|---|---|---|---|
| **Compact (`< 600dp`)** | Single-column portrait; Explore & Browse are distinct tabs sharing filter state | `SxBottomNav` (`64dp`) | Map full-bleed + `SxMapPeekCarousel` |
| **Medium Tablet / Unfolded Foldable (`600–839dp`)** | **Side-by-Side Split View** on `/explore` & `/browse` | `SxBottomNav` (or compact `NavigationRail` `72dp`) | **Left Rail (`42%`, `320–360dp`)**: scrollable `SxListingListTile` results + quick facet header; **Right Canvas (`58%`)**: live interactive `flutter_map` (carousel hidden). Hovering/tapping list item highlights/pans pin; tapping pin scrolls list rail to card! |
| **Expanded Tablet / Desktop (`>= 840dp`)** | Wide **Split View** + 2-column detail sheets | Persistent `NavigationRail` (`80dp`, mode-tinted active pill) on far left; top bar spans content pane | **Left List Rail (`38%`, `380–440dp`)** + **Right Map (`62%`)**; `/listing/:id` opens in a `2-column` layout (`Gallery + Map` left `55%`, `Price + FairPriceGauge + Specs + Seller + Actions` right `45%`). |

---

## 8. Accessibility (`WCAG 2.1 AA`), Localization (`en`/`ml`) & Dark Mode Rules

### 8.1 Screen-Reader `Semantics` & Map Accessibility Fallback

1. **Map Accessibility Parity:** Visual spatial pins cannot be explored efficiently by TalkBack/VoiceOver users on a canvas widget. Every `/explore` screen MUST provide:
   - A prominent `48×48dp` **`List View`** (`SxFloatingActionChip` / header toggle) switching to `/browse` with the exact same viewport `bbox`, mode, and filters.
   - An accessible header action **`"Read N listings in view"`** (or ordered `Semantics` list overlay ordered nearest-first) announcing the summary count (`"18 listings in view, starting from ₹42,000"`).
   - Every visible `SxPricePin` wraps in `Semantics(button: true, label: ...)` formatted cleanly per active locale:
     - `en`: `"₹45,000, iPhone 15 Pro, 1.2 km away, fair price"`
     - `ml`: `"₹45,000, iPhone 15 Pro, 1.2 കി.മീ അകലെ, ന്യായമായ വില"`
2. **Color-Blind Safety (`WCAG 1.4.1` Use of Color):**
   - Never communicate state by hue alone. `PriceVerdict` ALWAYS pairs color with a distinct geometric icon + text (`↓ Great Deal`, `✓ Fair Price`, `↑ Above Market`, `! Overpriced`, `? No Estimate`).
   - Map pins in Phase 2 pair the colored fair-price dot with directional glyphs when selected/focused and on cards.
   - `Real Estate` boundaries differentiate structurally from items via rounded-rectangle plot tags (`radius: 8dp`) + polygons (`hasBoundary == true`) vs circular/stadium item pills.
3. **`2.0×` Dynamic Text Scaling (`WCAG 1.4.4`):**
   - Test every screen at `MediaQuery.textScalerOf(context)` = `2.0x`.
   - **Forbidden:** Fixed pixel heights around text (`SizedBox(height: 20, child: Text(...))`), `Row` without `Flexible`/`Expanded`, or non-scrollable bottom sheets.
   - **Required:** `Wrap` for badge clusters and chip rows; `SingleChildScrollView` inside all modal sheets and wizard steps; `maxLines: 2` + `TextOverflow.ellipsis` on card titles; button rows automatically switch from horizontal `Row` to stacked `Column` when `textScale > 1.45`.
4. **Touch Targets (`WCAG 2.5.5`):** All interactive targets (`SxPricePin`, heart button, `×` chip clear, back button, pagination controls) have `>= 48×48dp` hit targets (`MaterialTapTargetSize.padded` or explicit outer `SizedBox`/`Padding` around visual pills).

### 8.2 Malayalam (`ml`) Layout Resilience

1. **Text Expansion Budget:** Malayalam UI translations typically run **25–45% wider** and **15–25% taller** than English equivalents (e.g., `"Home Appliances"` -> `"ഗൃഹോപകരണങ്ങൾ"`, `"Negotiable"` -> `"വിലയിൽ ചർച്ചയ്ക്ക് തയ്യാറാണ്"`).
2. **Typography Rules:** Use `1.38–1.55` line-heights on all `ml` text tokens (§3.2), zero uppercase transforms, and `fontFamilyFallback: ['Noto Sans Malayalam']` everywhere.
3. **Bilingual Manglish Search Affordances:** Search bars in both `en` and `ml` show localized helper examples demonstrating Manglish/Malayalam tolerance (`"Search 'activa kazhakootam' or 'വീട് കഴക്കൂട്ടം'"`).
4. **Shortened UI Labels (`l10n` ARB discipline):** Keep `SxBottomNav` and `SxPrimaryButton` ARB strings crisp and natural in Kerala Malayalam (`മാപ്പ്`, `ലിസ്റ്റ്`, `വിൽക്കുക`, `ഡീലുകൾ`, `ഞാൻ`) rather than literal wordy translations.

### 8.3 Dark Mode & Night Map Rules

1. **Theme Selection:** `/me/settings` supports `System Default` (recommended), `Always Light`, and `Always Dark`, plus an independent **`Dark Map at Night`** toggle (`Auto (6 PM – 6 AM IST)` / `Always Dark Map` / `Match App Theme`) for riders/drivers browsing maps outdoors at dusk (`INITIAL_PLAN §8`).
2. **Surface Hierarchy:** Never use pure `#000000` (causes OLED black smear on scroll) or pure `#FFFFFF` fills for dark cards. Follow `#0B1120` canvas -> `#111827` surface -> `#1E293B` muted -> `#1F2937` elevated + `1dp` `#1E293B` / `#64748B` rim.
3. **Photo & Map Contrast:** Listing media thumbnails retain dark `1dp` `#1E293B` frames so white-background product photos don't bleed harsh borders; dark map tiles keep road labels at `#94A3B8` while `darkPrimary` pins glow cleanly without harsh white halos.

---

## 9. Proposed Contract Changes

Per [00_FOUNDATION_DECISIONS.md §15](./00_FOUNDATION_DECISIONS.md#15-amendment-process), this design system stays strictly compatible with `00_FOUNDATION_DECISIONS.md` v1.0. The items below are **non-breaking proposals** for review:

| Topic | Current `00_FOUNDATION_DECISIONS.md` Contract | Design System Handling & Proposed Addition |
|---|---|---|
| **1. `PriceVerdict` 4-tier vs 5-tier Fair-Price Tokens (`00 §5`)** | Canonical `PriceVerdict` values: `GOOD`, `FAIR`, `HIGH`, `UNKNOWN` (`00 §5`). | **Keep `00 §5` unchanged for Phase 1/2 API stability.** In the Flutter UI, map `GOOD` -> `GREAT_DEAL` (`#15803D`), `FAIR` -> `FAIR` (`#0F766E`), `HIGH` with `0 < deltaPct <= 25%` -> `SLIGHTLY_HIGH` (`#D97706`), `HIGH` with `deltaPct > 25%` (or `PRICE_ANOMALY` risk signal) -> `OVERPRICED` (`#DC2626`), and `UNKNOWN` -> `UNKNOWN` (`#64748B`). *(Optional future amendment: add `OVERPRICED` to `PriceVerdict` enum in `00 §5` if server-side threshold consistency across MCP and app is desired in Phase 2.)* |
| **2. Derived Dark & Companion Mode Tokens (`00 §4.1` / `04 §2.3`)** | `GET /v1/modes` (`ModeSummarySchema`) returns single `themePrimary` hex + `iconKey`. | **Keep `ModeSummarySchema` unchanged.** Client compiles exact verified light/dark tokens (`primarySoft`, `primaryDark`, `ctaBg`, `badgeText`, `gradientStart/End`, dark accents) for all 11 canonical modes in `SxModeTheme`, with an HSL luminance fallback generator for any server-added future mode key. |
| **3. No Route, Language, or Currency Changes** | Routes (`00 §12`), `en`/`ml` (`D-24`), whole-rupee `INR` (`D-21`), and `Asia/Kolkata` (`D-23`) are canonical. | **None** — 100% aligned as written. |
