#!/usr/bin/env python3
"""Generate studio-framed Google Play Store phone screenshots (1080x1920)
and Feature Graphic (1024x500) from live ADB captures of Sell-Ox.

Usage:
    python3 app/tool/store_assets/build_store_graphics.py
"""

from __future__ import annotations

import base64
import html
import os
import shutil
import subprocess
import tempfile
from dataclasses import dataclass
from pathlib import Path
from PIL import Image

REPO_ROOT = Path(__file__).resolve().parents[3]
RAW_DIR = REPO_ROOT / "app" / "store_listing" / "raw_captures"
OUT_ROOT = REPO_ROOT / "docs" / "ops" / "play-store-listing"
OUT_SHOTS = OUT_ROOT / "screenshots"
ICON_PATH = OUT_ROOT / "icon-512.png"
CHROME_BIN = shutil.which("google-chrome") or shutil.which("chromium") or "/usr/bin/google-chrome"


@dataclass(frozen=True)
class SlideSpec:
    filename: str
    raw_file: str
    eyebrow: str
    headline: str
    subheadline: str
    gradient: str
    accent_glow: str
    status_bg: str = "#FFFFFF"
    status_fg: str = "#111827"
    crop_top_px: int = 96


SLIDES: list[SlideSpec] = [
    SlideSpec(
        filename="01_hero_explore_map.png",
        raw_file="01_raw.png",
        eyebrow="MAP-FIRST MARKETPLACE",
        headline="Find Deals Right<br>Around You",
        subheadline="Live local map pins · Smart pointer lines · 0% Commission",
        gradient="linear-gradient(155deg, #1E1B4B 0%, #4338CA 52%, #6D28D9 100%)",
        accent_glow="rgba(167, 139, 250, 0.35)",
        status_bg="#F3F4F6",
    ),
    SlideSpec(
        filename="02_marketplace_modes.png",
        raw_file="modes_raw.png",
        eyebrow="10 DEDICATED MODES",
        headline="Every Local Category.<br>One Smart Map.",
        subheadline="Real Estate, Motors, Mobiles, Appliances, Furniture & more",
        gradient="linear-gradient(155deg, #172554 0%, #3730A3 52%, #6366F1 100%)",
        accent_glow="rgba(129, 140, 248, 0.36)",
        status_bg="#0B1020",
        status_fg="#F8FAFC",
    ),
    SlideSpec(
        filename="03_property_plot_boundaries.png",
        raw_file="03_raw.png",
        eyebrow="REAL ESTATE & PLOTS",
        headline="See Exact Land &<br>Plot Boundaries",
        subheadline="Interactive plot outlines & ₹/cent pricing right on the map",
        gradient="linear-gradient(155deg, #022C22 0%, #065F46 50%, #0D9488 100%)",
        accent_glow="rgba(52, 211, 153, 0.32)",
        status_bg="#F3F4F6",
    ),
    SlideSpec(
        filename="04_ai_photo_to_ad.png",
        raw_file="02_raw.png",
        eyebrow="AI PHOTO-TO-AD",
        headline="Snap a Photo.<br>Post in Seconds.",
        subheadline="AI drafts title, category, specs & price from photos + notes",
        gradient="linear-gradient(155deg, #3B0764 0%, #6D28D9 52%, #4F46E5 100%)",
        accent_glow="rgba(196, 181, 253, 0.35)",
        status_bg="#FFFFFF",
    ),
    SlideSpec(
        filename="05_ai_assistant_search.png",
        raw_file="ai_chat_1_raw.png",
        eyebrow="SELL-OX AI ASSISTANT",
        headline="Ask AI to Find<br>Exact Local Deals",
        subheadline="Filter by distance, budget & specs in plain language",
        gradient="linear-gradient(155deg, #0F172A 0%, #312E81 52%, #4F46E5 100%)",
        accent_glow="rgba(129, 140, 248, 0.36)",
        status_bg="#0A0E1B",
        status_fg="#F8FAFC",
    ),
    SlideSpec(
        filename="06_ai_agent_approvals.png",
        raw_file="ai_chat_2_raw.png",
        eyebrow="SAFE AGENTIC AI",
        headline="AI Drafts Enquiries.<br>You Stay in Control.",
        subheadline="Review & approve every seller message with one tap",
        gradient="linear-gradient(155deg, #1E1B4B 0%, #4C1D95 52%, #6D28D9 100%)",
        accent_glow="rgba(196, 181, 253, 0.36)",
        status_bg="#0A0E1B",
        status_fg="#F8FAFC",
    ),
    SlideSpec(
        filename="07_connect_your_ai_mcp.png",
        raw_file="mcp_raw.png",
        eyebrow="MCP · OPEN AI ECOSYSTEM",
        headline="Use Sell-Ox Inside<br>Claude, Gemini & GPT",
        subheadline="1-tap MCP setup · 600 free daily AI calls · Zero lock-in",
        gradient="linear-gradient(155deg, #0F172A 0%, #1E3A8A 50%, #4F46E5 100%)",
        accent_glow="rgba(96, 165, 250, 0.34)",
        status_bg="#0A0E1B",
        status_fg="#F8FAFC",
    ),
    SlideSpec(
        filename="08_23_indian_languages.png",
        raw_file="07_raw.png",
        eyebrow="MADE FOR ALL OF INDIA",
        headline="Use Sell-Ox in<br>23 Languages",
        subheadline="English, മലയാളം, हिन्दी, தமிழ், తెలుగు & 18 more",
        gradient="linear-gradient(155deg, #2E1065 0%, #5B21B6 52%, #7C3AED 100%)",
        accent_glow="rgba(216, 180, 254, 0.35)",
        status_bg="#737373",
        status_fg="#111827",
    ),
]


def _img_to_data_uri(path: Path, crop_top_px: int = 0) -> str:
    with Image.open(path) as img:
        if crop_top_px > 0:
            img = img.crop((0, crop_top_px, img.width, img.height))
        with tempfile.NamedTemporaryFile(suffix=".png", delete=False) as tmp:
            tmp_path = Path(tmp.name)
        try:
            img.save(tmp_path, format="PNG", optimize=True)
            b64 = base64.b64encode(tmp_path.read_bytes()).decode("ascii")
        finally:
            tmp_path.unlink(missing_ok=True)
    return f"data:image/png;base64,{b64}"


def _render_html_to_png(html_doc: str, width: int, height: int, out_path: Path) -> None:
    with tempfile.NamedTemporaryFile("w", suffix=".html", delete=False, encoding="utf-8") as tmp:
        tmp.write(html_doc)
        html_path = Path(tmp.name)
    try:
        cmd = [
            CHROME_BIN,
            "--headless=new",
            "--disable-gpu",
            "--no-sandbox",
            "--hide-scrollbars",
            "--force-device-scale-factor=1",
            f"--window-size={width},{height}",
            f"--screenshot={out_path}",
            html_path.as_uri(),
        ]
        subprocess.run(cmd, check=True, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
    finally:
        html_path.unlink(missing_ok=True)


def _status_bar_svg(bg: str, fg: str) -> str:
    return f"""
    <div class="status-bar" style="background:{bg}; color:{fg};">
      <span class="sb-time">9:41</span>
      <span class="sb-camera"></span>
      <span class="sb-icons">
        <svg width="26" height="18" viewBox="0 0 24 18" fill="{fg}">
          <rect x="1" y="11" width="3.5" height="6" rx="1"/>
          <rect x="6.5" y="8" width="3.5" height="9" rx="1"/>
          <rect x="12" y="5" width="3.5" height="12" rx="1"/>
          <rect x="17.5" y="1.5" width="3.5" height="15.5" rx="1"/>
        </svg>
        <svg width="24" height="18" viewBox="0 0 24 18" fill="none" stroke="{fg}" stroke-width="2.2" stroke-linecap="round">
          <path d="M2 6.5C7.5 1.8 16.5 1.8 22 6.5"/>
          <path d="M5.8 10.5C9.3 7.4 14.7 7.4 18.2 10.5"/>
          <circle cx="12" cy="14.6" r="1.7" fill="{fg}" stroke="none"/>
        </svg>
        <svg width="32" height="18" viewBox="0 0 32 18" fill="none">
          <rect x="1.5" y="2.5" width="25" height="13" rx="3.2" stroke="{fg}" stroke-width="2"/>
          <rect x="4.5" y="5.5" width="19" height="7" rx="1.2" fill="{fg}"/>
          <rect x="28" y="6.2" width="2.5" height="5.6" rx="1" fill="{fg}"/>
        </svg>
      </span>
    </div>
    """


def build_phone_slide(slide: SlideSpec, out_path: Path) -> None:
    raw_path = RAW_DIR / slide.raw_file
    if not raw_path.exists():
        raise FileNotFoundError(f"Missing raw capture: {raw_path}")

    screen_uri = _img_to_data_uri(raw_path, crop_top_px=slide.crop_top_px)
    status_html = _status_bar_svg(slide.status_bg, slide.status_fg)

    doc = f"""<!doctype html>
<html>
<head>
<meta charset="utf-8" />
<style>
  * {{ box-sizing: border-box; margin: 0; padding: 0; }}
  html, body {{
    width: 1080px;
    height: 1920px;
    overflow: hidden;
    font-family: 'Inter', 'Noto Sans', 'Noto Sans Malayalam', 'Noto Sans Devanagari', 'Noto Sans Tamil', 'Noto Sans Telugu', system-ui, -apple-system, sans-serif;
    background: {slide.gradient};
    position: relative;
  }}
  .glow {{
    position: absolute;
    width: 920px;
    height: 920px;
    border-radius: 50%;
    background: radial-gradient(circle, {slide.accent_glow} 0%, rgba(255,255,255,0) 70%);
    top: 320px;
    left: 80px;
    pointer-events: none;
  }}
  .grid-overlay {{
    position: absolute;
    inset: 0;
    background-image:
      linear-gradient(rgba(255,255,255,0.035) 1px, transparent 1px),
      linear-gradient(90deg, rgba(255,255,255,0.035) 1px, transparent 1px);
    background-size: 64px 64px;
    mask-image: linear-gradient(to bottom, rgba(0,0,0,0.85), rgba(0,0,0,0));
    pointer-events: none;
  }}
  .header {{
    position: relative;
    z-index: 2;
    padding: 74px 68px 0 68px;
    text-align: center;
    color: #FFFFFF;
  }}
  .eyebrow {{
    display: inline-block;
    padding: 10px 26px;
    border-radius: 999px;
    background: rgba(255, 255, 255, 0.14);
    border: 1.5px solid rgba(255, 255, 255, 0.28);
    font-size: 24px;
    font-weight: 700;
    letter-spacing: 2.4px;
    text-transform: uppercase;
    color: #F5F3FF;
    margin-bottom: 28px;
    backdrop-filter: blur(8px);
  }}
  h1 {{
    font-size: 76px;
    line-height: 1.08;
    font-weight: 800;
    letter-spacing: -1.8px;
    color: #FFFFFF;
    text-shadow: 0 6px 28px rgba(0, 0, 0, 0.22);
    margin-bottom: 24px;
  }}
  .sub {{
    font-size: 31px;
    line-height: 1.35;
    font-weight: 500;
    color: rgba(241, 245, 249, 0.92);
    max-width: 920px;
    margin: 0 auto;
  }}
  .phone-stage {{
    position: absolute;
    left: 0;
    right: 0;
    bottom: -145px;
    display: flex;
    justify-content: center;
    z-index: 3;
  }}
  .phone-bezel {{
    width: 796px;
    height: 1620px;
    border-radius: 68px;
    padding: 18px;
    background: linear-gradient(145deg, #27272A 0%, #09090B 50%, #18181B 100%);
    box-shadow:
      0 42px 90px rgba(0, 0, 0, 0.55),
      0 12px 28px rgba(0, 0, 0, 0.35),
      inset 0 0 0 2px rgba(255, 255, 255, 0.18);
    position: relative;
  }}
  .phone-screen {{
    width: 100%;
    height: 100%;
    border-radius: 52px;
    overflow: hidden;
    background: #FFFFFF;
    display: flex;
    flex-direction: column;
  }}
  .status-bar {{
    height: 62px;
    padding: 0 38px;
    display: flex;
    align-items: center;
    justify-content: space-between;
    font-size: 24px;
    font-weight: 700;
    flex-shrink: 0;
    position: relative;
  }}
  .sb-camera {{
    width: 20px;
    height: 20px;
    border-radius: 50%;
    background: #09090B;
    position: absolute;
    left: 50%;
    transform: translateX(-50%);
  }}
  .sb-icons {{
    display: flex;
    align-items: center;
    gap: 10px;
  }}
  .app-img {{
    width: 100%;
    height: auto;
    display: block;
    flex: 1;
    object-fit: cover;
    object-position: top center;
  }}
</style>
</head>
<body>
  <div class="grid-overlay"></div>
  <div class="glow"></div>
  <div class="header">
    <div class="eyebrow">{html.escape(slide.eyebrow)}</div>
    <h1>{slide.headline}</h1>
    <p class="sub">{html.escape(slide.subheadline)}</p>
  </div>
  <div class="phone-stage">
    <div class="phone-bezel">
      <div class="phone-screen">
        {status_html}
        <img class="app-img" src="{screen_uri}" />
      </div>
    </div>
  </div>
</body>
</html>
"""
    _render_html_to_png(doc, 1080, 1920, out_path)


def build_feature_graphic(out_path: Path) -> None:
    icon_uri = _img_to_data_uri(ICON_PATH)
    map_uri = _img_to_data_uri(RAW_DIR / "01_raw.png", crop_top_px=96)
    plot_uri = _img_to_data_uri(RAW_DIR / "03_raw.png", crop_top_px=96)

    doc = f"""<!doctype html>
<html>
<head>
<meta charset="utf-8" />
<style>
  * {{ box-sizing: border-box; margin: 0; padding: 0; }}
  html, body {{
    width: 1024px;
    height: 500px;
    overflow: hidden;
    font-family: 'Inter', 'Noto Sans', system-ui, -apple-system, sans-serif;
    background: linear-gradient(128deg, #1E1B4B 0%, #4338CA 48%, #6D28D9 100%);
    position: relative;
  }}
  .grid-overlay {{
    position: absolute;
    inset: 0;
    background-image:
      linear-gradient(rgba(255,255,255,0.045) 1px, transparent 1px),
      linear-gradient(90deg, rgba(255,255,255,0.045) 1px, transparent 1px);
    background-size: 40px 40px;
  }}
  .glow-left {{
    position: absolute;
    width: 520px;
    height: 520px;
    border-radius: 50%;
    background: radial-gradient(circle, rgba(167, 139, 250, 0.32) 0%, rgba(0,0,0,0) 70%);
    top: -120px;
    left: -80px;
  }}
  .glow-right {{
    position: absolute;
    width: 560px;
    height: 560px;
    border-radius: 50%;
    background: radial-gradient(circle, rgba(52, 211, 153, 0.25) 0%, rgba(0,0,0,0) 70%);
    bottom: -160px;
    right: -40px;
  }}
  .left {{
    position: relative;
    z-index: 3;
    width: 585px;
    height: 100%;
    padding: 52px 24px 52px 58px;
    display: flex;
    flex-direction: column;
    justify-content: center;
    color: #FFFFFF;
  }}
  .brand-row {{
    display: flex;
    align-items: center;
    gap: 18px;
    margin-bottom: 22px;
  }}
  .app-icon {{
    width: 72px;
    height: 72px;
    border-radius: 18px;
    box-shadow: 0 10px 24px rgba(0, 0, 0, 0.35), 0 0 0 2px rgba(255,255,255,0.22);
  }}
  .brand-tag {{
    font-size: 15px;
    font-weight: 700;
    letter-spacing: 2px;
    text-transform: uppercase;
    color: #DDD6FE;
    margin-bottom: 4px;
  }}
  .brand-name {{
    font-size: 40px;
    font-weight: 800;
    letter-spacing: -1px;
    line-height: 1.05;
  }}
  .tagline {{
    font-size: 24px;
    line-height: 1.32;
    font-weight: 500;
    color: rgba(241, 245, 249, 0.94);
    margin-bottom: 28px;
  }}
  .pills {{
    display: flex;
    flex-wrap: wrap;
    gap: 10px;
  }}
  .pill {{
    padding: 9px 16px;
    border-radius: 999px;
    background: rgba(255, 255, 255, 0.14);
    border: 1px solid rgba(255, 255, 255, 0.28);
    font-size: 15px;
    font-weight: 700;
    color: #FFFFFF;
  }}
  .pill.green {{
    background: rgba(16, 185, 129, 0.26);
    border-color: rgba(110, 231, 183, 0.48);
  }}
  .phones {{
    position: absolute;
    right: 26px;
    top: 24px;
    width: 410px;
    height: 480px;
    z-index: 2;
  }}
  .mini-phone {{
    position: absolute;
    width: 224px;
    height: 460px;
    border-radius: 28px;
    padding: 7px;
    background: linear-gradient(145deg, #27272A, #09090B);
    box-shadow: 0 24px 50px rgba(0,0,0,0.5), inset 0 0 0 1px rgba(255,255,255,0.2);
  }}
  .mini-phone img {{
    width: 100%;
    height: 100%;
    object-fit: cover;
    object-position: top center;
    border-radius: 22px;
    display: block;
  }}
  .p-back {{
    right: 8px;
    top: 34px;
    transform: rotate(6deg);
    opacity: 0.96;
  }}
  .p-front {{
    left: 16px;
    top: 12px;
    transform: rotate(-5deg);
    z-index: 3;
  }}
</style>
</head>
<body>
  <div class="grid-overlay"></div>
  <div class="glow-left"></div>
  <div class="glow-right"></div>
  <div class="left">
    <div class="brand-row">
      <img class="app-icon" src="{icon_uri}" />
      <div>
        <div class="brand-tag">LOCAL · MAP-FIRST · AI</div>
        <div class="brand-name">Sell-Ox: AI Marketplace</div>
      </div>
    </div>
    <p class="tagline">Buy &amp; sell near you on a live map — plots, cars, mobiles &amp; more.</p>
    <div class="pills">
      <span class="pill green">0% Commission</span>
      <span class="pill">AI Photo-to-Ad</span>
      <span class="pill">Plot Boundaries</span>
      <span class="pill">23 Languages</span>
    </div>
  </div>
  <div class="phones">
    <div class="mini-phone p-back">
      <img src="{plot_uri}" />
    </div>
    <div class="mini-phone p-front">
      <img src="{map_uri}" />
    </div>
  </div>
</body>
</html>
"""
    _render_html_to_png(doc, 1024, 500, out_path)
    # Ensure opaque RGB PNG (Google Play rejects Feature Graphics with alpha transparency)
    with Image.open(out_path) as img:
        img.convert("RGB").save(out_path, format="PNG", optimize=True)


def main() -> None:
    OUT_SHOTS.mkdir(parents=True, exist_ok=True)
    # Remove old outdated Dec 23/24 screenshots so only the 8 fresh ordered assets remain
    for old in OUT_SHOTS.glob("*.png"):
        old.unlink()

    for slide in SLIDES:
        out_file = OUT_SHOTS / slide.filename
        build_phone_slide(slide, out_file)
        with Image.open(out_file) as im:
            size_kb = out_file.stat().st_size / 1024
            print(f"[OK] {out_file.name}: {im.size[0]}x{im.size[1]} ({im.mode}) · {size_kb:.0f} KB")

    fg_out = OUT_ROOT / "feature-graphic-1024x500.png"
    build_feature_graphic(fg_out)
    with Image.open(fg_out) as im:
        size_kb = fg_out.stat().st_size / 1024
        print(f"[OK] {fg_out.name}: {im.size[0]}x{im.size[1]} ({im.mode}) · {size_kb:.0f} KB")


if __name__ == "__main__":
    main()

