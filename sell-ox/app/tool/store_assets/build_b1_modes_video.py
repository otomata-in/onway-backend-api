#!/usr/bin/env python3
"""Episode B1: "One app, 10 marketplace modes", from real emulator recordings.

Same pipeline as build_d1_map_video.py (see there for how clips are prepared):

    python3 app/tool/store_assets/build_b1_modes_video.py --prepare RAW_DIR
    python3 app/tool/store_assets/build_b1_modes_video.py

Raw clips: m1 picker + Real Estate on the map, m2 map to Browse, m3 Motors,
m4 car filters, m5 tour of seven modes, m6 Free & Giveaway.
"""

from __future__ import annotations

import argparse
from pathlib import Path

import build_d1_map_video as d1
import build_wave1_videos as base
from build_d1_map_video import INDIGO, TALL, WIDE, Scene

# Brand colours per mode, from lib/core/theme/sellox_mode_theme_extension.dart.
MODES = [
    ("Real Estate", "#059669"), ("Motors", "#DC2626"), ("Mobiles & Gadgets", "#7C3AED"),
    ("Home Appliances", "#0891B2"), ("Furniture & Home", "#B45309"),
    ("Fashion & Lifestyle", "#DB2777"), ("Hobbies, Books & Sports", "#0D9488"),
    ("Pets & Supplies", "#D97706"), ("Commercial & Industrial", "#475569"),
    ("Free & Giveaway", "#16A34A"),
]


def _theme(dark: str, mid: str, light: str) -> tuple[str, str]:
    return f"linear-gradient(135deg,{dark} 0%,{mid} 58%,{light} 100%)", f"{light}66"


GREEN = _theme("#022C22", "#065F46", "#047857")
RED = _theme("#450A0A", "#7F1D1D", "#B91C1C")
FREE = _theme("#052E16", "#14532D", "#15803D")

# clip, headline, sub, second of the tap on that mode in m5, theme
TOUR = [
    ("gadgets", "Mobiles & Gadgets", "Brand, storage and RAM at a glance.", 1.17,
     _theme("#2E1065", "#4C1D95", "#6D28D9")),
    ("appliances", "Home Appliances", "Capacity and star rating on the card.", 4.98,
     _theme("#083344", "#155E75", "#0E7490")),
    ("furniture", "Furniture & Home", "Material and size, before you visit.", 8.79,
     _theme("#451A03", "#78350F", "#92400E")),
    ("fashion", "Fashion & Lifestyle", "Clothes, watches and accessories.", 12.61,
     _theme("#500724", "#831843", "#BE185D")),
    ("hobbies", "Hobbies, Books & Sports", "From guitars to badminton rackets.", 17.58,
     _theme("#042F2E", "#115E59", "#0F766E")),
    ("pets", "Pets & Supplies", "Companions, tanks and carriers.", 22.57,
     _theme("#431407", "#7C2D12", "#B45309")),
    ("commercial", "Commercial & Industrial", "Generators, café gear and shop equipment.", 27.57,
     _theme("#0F172A", "#1E293B", "#475569")),
]
TOUR_SECONDS = 1.9

d1.CLIPS_DIR = base.RAW_DIR / "b1"
d1.SEGMENTS = {
    "hook": ("m5", [(tap + 1.6, tap + 2.32, 1.0) for *_, tap, _ in TOUR[:6]], 4.4),
    "picker": ("m1", [(-0.5, 5.3, 1.0)], 5.6),
    # Stops before the card swipe at 9.09 s.
    "estate": ("m1", [(5.45, 8.95, 1.0)], 5.0),
    # Starts late: the map before it shows a card that does not match its pin.
    "follows": ("m2", [(-0.1, 5.0, 1.0)], 4.8),
    "motors": ("m3", [(-0.4, 6.2, 1.0)], 5.6),
    "filters": ("m4", [(-0.4, 6.3, 1.0)], 6.8),
    **{name: ("m5", [(tap - 0.15, tap + 2.2, 1.0)], TOUR_SECONDS) for name, *_, tap, _ in TOUR},
    "free": ("m6", [(2.7, 8.2, 1.0)], 5.4),
}

SCENES = [
    Scene("01_hook", 4.4, "Sell-Ox modes", "One app. 10\u00a0marketplaces.",
          "Pick what you’re after, and the whole app changes to suit it.", INDIGO, "hook"),
    Scene("02_picker", 5.6, "1 · Switch mode", "Tap the button at the top left",
          "All 10 modes are in one list, from land and cars to pets and free stuff.",
          INDIGO, "picker", ((0, 100), (0.9, 640))),
    Scene("03_estate", 5.0, "2 · Real Estate", "Land, priced per cent",
          "See the rate on the map, then plot size, facing and road width on the card.",
          GREEN, "estate", ((0, 250), (1.1, 520), (2.9, 1610))),
    Scene("04_follows", 4.8, "3 · Map to list", "Your mode comes with you",
          "Open Browse and you’re still in Real Estate.",
          GREEN, "follows", ((0, 1840), (1.1, 100), (3.2, 700))),
    Scene("05_motors", 5.6, "4 · Motors", "What car buyers ask first",
          "Year, kilometres and fuel type are right there on every card.",
          RED, "motors", ((0, 100), (0.9, 640), (2.3, 1390), (4.9, 1150))),
    Scene("06_filters", 6.8, "5 · Filters that fit", "Choose Cars, get car filters",
          "Narrow it down by year, kilometres, body type, fuel and more.",
          RED, "filters", ((0, 210), (2.9, 540), (4.7, 520))),
    *[Scene(f"{i:02}_{name}", TOUR_SECONDS, f"Mode {i - 4} of 10",
            head, sub, theme, name, ((0, 1390),))
      for i, (name, head, sub, _, theme) in enumerate(TOUR, 7)],
    Scene("14_free", 5.4, "Mode 10 of 10 · Free & Giveaway", "Some things cost nothing",
          "Books, plant pots, a bookshelf: listed by people who just want them used.",
          FREE, "free", ((0, 1660), (1.2, 1010), (4.0, 790))),
    Scene("15_recap", 5.4, "Pick your mode", "10 ways to use Sell-Ox", "", INDIGO, in_short=False),
    Scene("16_outro", 4.4, "What are you looking for?", "Sell-Ox: AI Marketplace",
          "Choose a mode. Deal direct. 0% commission.", INDIGO),
]
d1.RECAP = [name for name, _ in MODES]

_d1_page = d1._page
_synthesize = base.synthesize_track


def _page(sc: Scene, lay: d1.Layout) -> str:
    page = _d1_page(sc, lay)
    if sc.slug.endswith("recap"):
        colours = "".join(f"li:nth-child({i}) b{{background:{c};color:#fff}}"
                          for i, (_, c) in enumerate(MODES, 1))
        page = page.replace("</style>", colours + "</style>", 1)
    return page


d1._page = _page
base.synthesize_track = lambda path, total, _variant: _synthesize(path, total, 3)


def main() -> None:
    ap = argparse.ArgumentParser()
    ap.add_argument("--prepare", type=Path, metavar="RAW_DIR")
    ap.add_argument("--clip", choices=d1.SEGMENTS, help="with --prepare: just this clip")
    ap.add_argument("--only", choices=("wide", "tall"))
    args = ap.parse_args()
    if args.prepare:
        d1.prepare(args.prepare, args.clip)
        return
    if args.only != "tall":
        d1.build(WIDE, SCENES, "B1_one_app_10_modes.mp4")
    if args.only != "wide":
        d1.build(TALL, [s for s in SCENES if s.in_short], "B1_one_app_10_modes_short.mp4")


if __name__ == "__main__":
    main()
