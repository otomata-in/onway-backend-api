#!/usr/bin/env python3
"""Generate a Full HD (1920x1080, 16:9, 30fps) YouTube Promo Video for Google Play Store
featuring all core Sell-Ox: AI Marketplace capabilities from live ADB captures,
complete with smooth motion, xfade transitions, and a royalty-free stereo soundtrack.

Usage:
    python3 app/tool/store_assets/build_promo_video.py
"""

from __future__ import annotations

import base64
import html
import math
import shutil
import struct
import subprocess
import tempfile
import wave
from dataclasses import dataclass
from pathlib import Path
from PIL import Image

REPO_ROOT = Path(__file__).resolve().parents[3]
RAW_DIR = REPO_ROOT / "app" / "store_listing" / "raw_captures"
OUT_ROOT = REPO_ROOT / "docs" / "ops" / "play-store-listing"
ICON_PATH = OUT_ROOT / "icon-512.png"
VIDEO_OUT = OUT_ROOT / "sellox-playstore-promo-1080p.mp4"
SCENES_DIR = REPO_ROOT / "app" / "store_listing" / "video_scenes"
CHROME_BIN = shutil.which("google-chrome") or shutil.which("chromium") or "/usr/bin/google-chrome"
FFMPEG_BIN = shutil.which("ffmpeg") or "/usr/bin/ffmpeg"

FPS = 30
XFADE_SEC = 0.6


@dataclass(frozen=True)
class VideoScene:
    slug: str
    duration: float
    transition: str
    layout: str  # "hero" | "single" | "dual" | "outro"
    eyebrow: str
    headline: str
    subheadline: str
    bullets: tuple[str, ...]
    gradient: str
    glow: str
    raw_primary: str = ""
    raw_secondary: str = ""
    status_bg: str = "#FFFFFF"
    status_fg: str = "#111827"
    step_label: str = ""


SCENES: list[VideoScene] = [
    VideoScene(
        slug="01_intro",
        duration=4.6,
        transition="fade",
        layout="hero",
        eyebrow="INTRODUCING SELL-OX",
        headline="Sell-Ox:<br>AI Marketplace",
        subheadline="Buy & sell near you on a live map — powered by AI, with 0% commission.",
        bullets=("0% Commission", "Map-First", "AI Powered", "23 Languages"),
        gradient="linear-gradient(135deg, #1E1B4B 0%, #4338CA 50%, #6D28D9 100%)",
        glow="rgba(167, 139, 250, 0.36)",
        raw_primary="01_raw.png",
        raw_secondary="03_raw.png",
    ),
    VideoScene(
        slug="02_explore_map",
        duration=5.0,
        transition="smoothleft",
        layout="single",
        eyebrow="01 · MAP-FIRST DISCOVERY",
        headline="Find Deals Right<br>Around You",
        subheadline="Skip endless feeds from faraway cities. Explore verified listings right on your neighborhood map.",
        bullets=("Non-overlapping smart price pins", "Instant distance & local proximity", "Auto-search as you explore"),
        gradient="linear-gradient(135deg, #1E1B4B 0%, #3730A3 55%, #6366F1 100%)",
        glow="rgba(129, 140, 248, 0.35)",
        raw_primary="01_raw.png",
        status_bg="#F3F4F6",
    ),
    VideoScene(
        slug="03_modes",
        duration=4.8,
        transition="smoothleft",
        layout="single",
        eyebrow="02 · 10 DEDICATED MODES",
        headline="Every Category.<br>One Smart App.",
        subheadline="Switch modes instantly with tailored filters, radius defaults, and smart cards.",
        bullets=("Real Estate, Motors & Mobiles", "Appliances, Furniture & Fashion", "Hobbies, Pets, Commercial & Free"),
        gradient="linear-gradient(135deg, #0F172A 0%, #1E3A8A 55%, #4F46E5 100%)",
        glow="rgba(96, 165, 250, 0.34)",
        raw_primary="modes_raw.png",
        status_bg="#0B1020",
        status_fg="#F8FAFC",
    ),
    VideoScene(
        slug="04_plot_boundaries",
        duration=5.2,
        transition="fade",
        layout="single",
        eyebrow="03 · REAL ESTATE & PLOTS",
        headline="See Exact Land &<br>Plot Boundaries",
        subheadline="Zoom in on any property to view real plot outlines, area conversions, and per-cent pricing.",
        bullets=("Interactive plot boundary polygons", "Instant ₹/cent & ₹/sq.ft breakdown", "Direct owner & verified broker deals"),
        gradient="linear-gradient(135deg, #022C22 0%, #065F46 52%, #0D9488 100%)",
        glow="rgba(52, 211, 153, 0.34)",
        raw_primary="03_raw.png",
        status_bg="#F3F4F6",
    ),
    VideoScene(
        slug="05_ai_photo_draft",
        duration=5.0,
        transition="smoothleft",
        layout="single",
        eyebrow="04 · AI PHOTO-TO-AD",
        headline="Snap a Photo.<br>Post in Seconds.",
        subheadline="Upload photos and a short note — Sell-Ox AI fills category, title, specs, and fair price automatically.",
        bullets=("Up to 15 photos + short video", "Supports YouTube, Instagram & FB links", "Works across all 10 categories"),
        gradient="linear-gradient(135deg, #3B0764 0%, #6D28D9 52%, #4F46E5 100%)",
        glow="rgba(196, 181, 253, 0.36)",
        raw_primary="02_raw.png",
        status_bg="#FFFFFF",
    ),
    VideoScene(
        slug="06_ai_search",
        duration=5.2,
        transition="fade",
        layout="single",
        eyebrow="05 · SELL-OX AI ASSISTANT",
        headline="Ask AI to Find<br>Exact Local Deals",
        subheadline="Just type what you want in plain language — radius, budget, condition, and specs.",
        bullets=("Natural-language smart filtering", "Honest spec & condition checks", "Interactive cards ready to compare"),
        gradient="linear-gradient(135deg, #0F172A 0%, #312E81 52%, #4F46E5 100%)",
        glow="rgba(129, 140, 248, 0.36)",
        raw_primary="ai_chat_1_raw.png",
        status_bg="#0A0E1B",
        status_fg="#F8FAFC",
    ),
    VideoScene(
        slug="07_ai_agentic_approvals",
        duration=5.4,
        transition="smoothleft",
        layout="dual",
        eyebrow="06 · SAFE AGENTIC AI",
        headline="AI Drafts Enquiries.<br>You Stay in Control.",
        subheadline="Send enquiries and track replies with AI — while you approve every single seller message.",
        bullets=("Human-in-the-loop Reject / Approve", "Context-aware follow-up checks", "Zero spam, 100% user control"),
        gradient="linear-gradient(135deg, #1E1B4B 0%, #4C1D95 52%, #6D28D9 100%)",
        glow="rgba(196, 181, 253, 0.36)",
        raw_primary="ai_chat_2_raw.png",
        raw_secondary="ai_chat_3_raw.png",
        status_bg="#0A0E1B",
        status_fg="#F8FAFC",
    ),
    VideoScene(
        slug="08_mcp",
        duration=5.0,
        transition="fade",
        layout="single",
        eyebrow="07 · OPEN MCP ECOSYSTEM",
        headline="Use Sell-Ox Inside<br>Claude, Gemini & GPT",
        subheadline="Connect your favorite AI assistant to Sell-Ox in one tap with our built-in MCP server.",
        bullets=("Claude Desktop, Gemini CLI & ChatGPT", "600 free daily AI calls included", "Search, compare & draft from any AI"),
        gradient="linear-gradient(135deg, #0F172A 0%, #1E3A8A 50%, #4F46E5 100%)",
        glow="rgba(96, 165, 250, 0.35)",
        raw_primary="mcp_raw.png",
        status_bg="#0A0E1B",
        status_fg="#F8FAFC",
    ),
    VideoScene(
        slug="09_languages_trust",
        duration=4.8,
        transition="smoothleft",
        layout="single",
        eyebrow="08 · BUILT FOR ALL OF INDIA",
        headline="23 Indian Languages.<br>Privacy-First Deals.",
        subheadline="Browse comfortably in your own language with built-in privacy and safety tools.",
        bullets=("English, മലയാളം, हिन्दी, தமிழ் & 19 more", "3 km privacy shift & SafeMeetSpot", "Verified sellers & 0% commission"),
        gradient="linear-gradient(135deg, #2E1065 0%, #5B21B6 52%, #7C3AED 100%)",
        glow="rgba(216, 180, 254, 0.36)",
        raw_primary="07_raw.png",
        status_bg="#737373",
        status_fg="#111827",
    ),
    VideoScene(
        slug="10_outro",
        duration=4.6,
        transition="fade",
        layout="outro",
        eyebrow="START EXPLORING TODAY",
        headline="Sell-Ox: AI Marketplace",
        subheadline="Buy & Sell Near You on a Live Map · 0% Commission",
        bullets=("Available on Google Play", "onwaymarket.in", "10 Categories · 23 Languages · AI & MCP"),
        gradient="linear-gradient(135deg, #1E1B4B 0%, #4338CA 50%, #6D28D9 100%)",
        glow="rgba(167, 139, 250, 0.38)",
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


def _render_html_to_png(html_doc: str, out_path: Path) -> None:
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
            "--window-size=1920,1080",
            f"--screenshot={out_path}",
            html_path.as_uri(),
        ]
        subprocess.run(cmd, check=True, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
    finally:
        html_path.unlink(missing_ok=True)


def _status_bar(bg: str, fg: str) -> str:
    return f"""
    <div class="sb" style="background:{bg}; color:{fg};">
      <span>9:41</span>
      <span class="cam"></span>
      <span class="sb-r">
        <svg width="16" height="12" viewBox="0 0 24 18" fill="{fg}">
          <rect x="1" y="11" width="3.5" height="6" rx="1"/>
          <rect x="6.5" y="8" width="3.5" height="9" rx="1"/>
          <rect x="12" y="5" width="3.5" height="12" rx="1"/>
          <rect x="17.5" y="1.5" width="3.5" height="15.5" rx="1"/>
        </svg>
        <svg width="20" height="12" viewBox="0 0 32 18" fill="none">
          <rect x="1.5" y="2.5" width="25" height="13" rx="3.2" stroke="{fg}" stroke-width="2.2"/>
          <rect x="4.5" y="5.5" width="19" height="7" rx="1.2" fill="{fg}"/>
          <rect x="28" y="6.2" width="2.5" height="5.6" rx="1" fill="{fg}"/>
        </svg>
      </span>
    </div>
    """


def render_scene(scene: VideoScene, out_path: Path) -> None:
    icon_uri = _img_to_data_uri(ICON_PATH)

    if scene.layout == "hero":
        p1 = _img_to_data_uri(RAW_DIR / scene.raw_primary, crop_top_px=96)
        p2 = _img_to_data_uri(RAW_DIR / scene.raw_secondary, crop_top_px=96)
        pills = "".join(
            f'<span class="pill{" green" if i == 0 else ""}">{html.escape(b)}</span>'
            for i, b in enumerate(scene.bullets)
        )
        body = f"""
        <div class="left hero-left">
          <div class="brand-lockup">
            <img class="brand-icon" src="{icon_uri}" />
            <span class="eyebrow">{html.escape(scene.eyebrow)}</span>
          </div>
          <h1 class="hero-h1">{scene.headline}</h1>
          <p class="sub">{html.escape(scene.subheadline)}</p>
          <div class="pills">{pills}</div>
        </div>
        <div class="right dual-stage">
          <div class="phone p-back">
            <div class="screen"><img src="{p2}" /></div>
          </div>
          <div class="phone p-front">
            <div class="screen"><img src="{p1}" /></div>
          </div>
        </div>
        """
    elif scene.layout == "outro":
        pills = "".join(f'<span class="pill">{html.escape(b)}</span>' for b in scene.bullets)
        body = f"""
        <div class="outro-center">
          <img class="outro-icon" src="{icon_uri}" />
          <div class="eyebrow">{html.escape(scene.eyebrow)}</div>
          <h1 class="outro-h1">{scene.headline}</h1>
          <p class="outro-sub">{html.escape(scene.subheadline)}</p>
          <div class="play-badge">
            <svg width="34" height="34" viewBox="0 0 24 24" fill="currentColor">
              <path d="M3.6 2.3c-.4.4-.6 1-.6 1.7v16c0 .7.2 1.3.6 1.7l.1.1 9-9v-.2l-9-9-.1.1zm12 12.1l-3-3v-.2l3-3 .1.1 3.5 2c1 .6 1 1.5 0 2.1l-3.5 2-.1-.1zM15.7 14.5l-3.1-3.1-9 9c.3.4.9.4 1.6 0l10.5-5.9zm0-5L5.2 3.6c-.7-.4-1.3-.4-1.6 0l9 9 3.1-3.1z"/>
            </svg>
            <div>
              <div class="pb-small">GET IT ON</div>
              <div class="pb-big">Google Play</div>
            </div>
          </div>
          <div class="pills outro-pills">{pills}</div>
        </div>
        """
    elif scene.layout == "dual":
        p1 = _img_to_data_uri(RAW_DIR / scene.raw_primary, crop_top_px=96)
        p2 = _img_to_data_uri(RAW_DIR / scene.raw_secondary, crop_top_px=96)
        sb = _status_bar(scene.status_bg, scene.status_fg)
        bullets_html = "".join(
            f'<li><span class="chk">✓</span><span>{html.escape(b)}</span></li>'
            for b in scene.bullets
        )
        body = f"""
        <div class="left">
          <div class="eyebrow">{html.escape(scene.eyebrow)}</div>
          <h1>{scene.headline}</h1>
          <p class="sub">{html.escape(scene.subheadline)}</p>
          <ul class="bullets">{bullets_html}</ul>
        </div>
        <div class="right dual-stage">
          <div class="phone p-back-dual">
            <div class="screen">{sb}<img src="{p2}" /></div>
          </div>
          <div class="phone p-front-dual">
            <div class="screen">{sb}<img src="{p1}" /></div>
          </div>
        </div>
        """
    else:
        p1 = _img_to_data_uri(RAW_DIR / scene.raw_primary, crop_top_px=96)
        sb = _status_bar(scene.status_bg, scene.status_fg)
        bullets_html = "".join(
            f'<li><span class="chk">✓</span><span>{html.escape(b)}</span></li>'
            for b in scene.bullets
        )
        body = f"""
        <div class="left">
          <div class="eyebrow">{html.escape(scene.eyebrow)}</div>
          <h1>{scene.headline}</h1>
          <p class="sub">{html.escape(scene.subheadline)}</p>
          <ul class="bullets">{bullets_html}</ul>
        </div>
        <div class="right single-stage">
          <div class="phone p-single">
            <div class="screen">{sb}<img src="{p1}" /></div>
          </div>
        </div>
        """

    doc = f"""<!doctype html>
<html>
<head>
<meta charset="utf-8" />
<style>
  * {{ box-sizing: border-box; margin: 0; padding: 0; }}
  html, body {{
    width: 1920px;
    height: 1080px;
    overflow: hidden;
    font-family: 'Inter', 'Noto Sans', 'Noto Sans Malayalam', 'Noto Sans Devanagari', 'Noto Sans Tamil', 'Noto Sans Telugu', system-ui, -apple-system, sans-serif;
    background: {scene.gradient};
    color: #FFFFFF;
    position: relative;
    display: flex;
    align-items: center;
  }}
  .grid {{
    position: absolute;
    inset: 0;
    background-image:
      linear-gradient(rgba(255,255,255,0.035) 1px, transparent 1px),
      linear-gradient(90deg, rgba(255,255,255,0.035) 1px, transparent 1px);
    background-size: 56px 56px;
  }}
  .glow {{
    position: absolute;
    width: 980px;
    height: 980px;
    border-radius: 50%;
    background: radial-gradient(circle, {scene.glow} 0%, rgba(0,0,0,0) 70%);
    right: -80px;
    top: 40px;
  }}
  .watermark {{
    position: absolute;
    left: 96px;
    bottom: 44px;
    display: flex;
    align-items: center;
    gap: 14px;
    opacity: 0.85;
    font-size: 22px;
    font-weight: 700;
    letter-spacing: 0.4px;
    z-index: 5;
  }}
  .watermark img {{
    width: 38px;
    height: 38px;
    border-radius: 10px;
  }}
  .left {{
    position: relative;
    z-index: 4;
    width: 1020px;
    padding: 0 40px 40px 104px;
  }}
  .hero-left {{
    width: 1040px;
  }}
  .brand-lockup {{
    display: flex;
    align-items: center;
    gap: 20px;
    margin-bottom: 28px;
  }}
  .brand-icon {{
    width: 84px;
    height: 84px;
    border-radius: 22px;
    box-shadow: 0 14px 32px rgba(0,0,0,0.35), 0 0 0 2px rgba(255,255,255,0.22);
  }}
  .eyebrow {{
    display: inline-block;
    padding: 11px 26px;
    border-radius: 999px;
    background: rgba(255,255,255,0.14);
    border: 1.5px solid rgba(255,255,255,0.28);
    font-size: 22px;
    font-weight: 700;
    letter-spacing: 2.2px;
    text-transform: uppercase;
    color: #F5F3FF;
    margin-bottom: 28px;
  }}
  .brand-lockup .eyebrow {{
    margin-bottom: 0;
  }}
  h1 {{
    font-size: 86px;
    line-height: 1.06;
    font-weight: 800;
    letter-spacing: -2px;
    margin-bottom: 28px;
    text-shadow: 0 8px 30px rgba(0,0,0,0.25);
  }}
  .hero-h1 {{
    font-size: 98px;
  }}
  .sub {{
    font-size: 32px;
    line-height: 1.4;
    font-weight: 500;
    color: rgba(241,245,249,0.92);
    max-width: 820px;
    margin-bottom: 40px;
  }}
  .bullets {{
    list-style: none;
    display: flex;
    flex-direction: column;
    gap: 18px;
  }}
  .bullets li {{
    display: flex;
    align-items: center;
    gap: 16px;
    font-size: 28px;
    font-weight: 600;
    color: #F8FAFC;
  }}
  .chk {{
    width: 38px;
    height: 38px;
    border-radius: 12px;
    background: rgba(16, 185, 129, 0.25);
    border: 1.5px solid rgba(110, 231, 183, 0.55);
    color: #A7F3D0;
    display: inline-flex;
    align-items: center;
    justify-content: center;
    font-size: 22px;
    font-weight: 800;
    flex-shrink: 0;
  }}
  .pills {{
    display: flex;
    flex-wrap: wrap;
    gap: 14px;
  }}
  .pill {{
    padding: 13px 26px;
    border-radius: 999px;
    background: rgba(255,255,255,0.14);
    border: 1.5px solid rgba(255,255,255,0.28);
    font-size: 23px;
    font-weight: 700;
    color: #FFFFFF;
  }}
  .pill.green {{
    background: rgba(16, 185, 129, 0.28);
    border-color: rgba(110, 231, 183, 0.55);
  }}
  .right {{
    position: relative;
    z-index: 4;
    flex: 1;
    height: 100%;
    display: flex;
    align-items: center;
    justify-content: center;
  }}
  .phone {{
    border-radius: 52px;
    padding: 14px;
    background: linear-gradient(145deg, #27272A 0%, #09090B 50%, #18181B 100%);
    box-shadow:
      0 36px 80px rgba(0,0,0,0.55),
      0 12px 24px rgba(0,0,0,0.35),
      inset 0 0 0 2px rgba(255,255,255,0.18);
  }}
  .screen {{
    width: 100%;
    height: 100%;
    border-radius: 40px;
    overflow: hidden;
    background: #0A0E1B;
    display: flex;
    flex-direction: column;
  }}
  .screen img {{
    width: 100%;
    flex: 1;
    object-fit: cover;
    object-position: top center;
    display: block;
  }}
  .sb {{
    height: 40px;
    padding: 0 24px;
    display: flex;
    align-items: center;
    justify-content: space-between;
    font-size: 16px;
    font-weight: 700;
    flex-shrink: 0;
    position: relative;
  }}
  .cam {{
    width: 13px;
    height: 13px;
    border-radius: 50%;
    background: #09090B;
    position: absolute;
    left: 50%;
    transform: translateX(-50%);
  }}
  .sb-r {{
    display: flex;
    align-items: center;
    gap: 8px;
  }}
  .p-single {{
    width: 472px;
    height: 966px;
    transform: rotate(-1.5deg);
  }}
  .dual-stage {{
    position: relative;
  }}
  .p-front {{
    position: absolute;
    width: 430px;
    height: 890px;
    left: 48px;
    top: 86px;
    transform: rotate(-5deg);
    z-index: 3;
  }}
  .p-back {{
    position: absolute;
    width: 416px;
    height: 860px;
    right: 68px;
    top: 120px;
    transform: rotate(6deg);
    z-index: 2;
  }}
  .p-front-dual {{
    position: absolute;
    width: 422px;
    height: 874px;
    left: 40px;
    top: 96px;
    transform: rotate(-3deg);
    z-index: 3;
  }}
  .p-back-dual {{
    position: absolute;
    width: 422px;
    height: 874px;
    right: 64px;
    top: 112px;
    transform: rotate(4deg);
    z-index: 2;
  }}
  .outro-center {{
    position: relative;
    z-index: 4;
    width: 100%;
    text-align: center;
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    padding: 0 120px;
  }}
  .outro-icon {{
    width: 144px;
    height: 144px;
    border-radius: 36px;
    box-shadow: 0 20px 48px rgba(0,0,0,0.4), 0 0 0 3px rgba(255,255,255,0.24);
    margin-bottom: 32px;
  }}
  .outro-h1 {{
    font-size: 94px;
    margin-bottom: 20px;
  }}
  .outro-sub {{
    font-size: 36px;
    color: rgba(241,245,249,0.92);
    margin-bottom: 44px;
  }}
  .play-badge {{
    display: inline-flex;
    align-items: center;
    gap: 18px;
    padding: 18px 40px;
    border-radius: 20px;
    background: #09090B;
    border: 2px solid rgba(255,255,255,0.32);
    box-shadow: 0 20px 44px rgba(0,0,0,0.45);
    margin-bottom: 40px;
    text-align: left;
  }}
  .pb-small {{
    font-size: 15px;
    letter-spacing: 1.5px;
    font-weight: 600;
    color: #CBD5E1;
  }}
  .pb-big {{
    font-size: 34px;
    font-weight: 800;
    line-height: 1.05;
  }}
  .outro-pills {{
    justify-content: center;
  }}
</style>
</head>
<body>
  <div class="grid"></div>
  <div class="glow"></div>
  {body}
  {'' if scene.layout in ('hero', 'outro') else f'<div class="watermark"><img src="{icon_uri}" /><span>Sell-Ox: AI Marketplace · onwaymarket.in</span></div>'}
</body>
</html>
"""
    _render_html_to_png(doc, out_path)


def synthesize_soundtrack(wav_path: Path, total_sec: float) -> None:
    """Synthesize a clean, warm, upbeat modern tech-product stereo soundtrack
    (100% original & royalty-free for YouTube) at 48 kHz.
    """
    sr = 48000
    n_samples = int(total_sec * sr)
    bpm = 114.0
    beat_sec = 60.0 / bpm
    bar_sec = beat_sec * 4.0

    # Uplifting progression: Cmaj7 -> G6 -> Am7 -> Fmaj7 (in Hz)
    chords = [
        (130.81, (261.63, 329.63, 392.00, 493.88)),  # Cmaj7
        (98.00,  (246.94, 293.66, 392.00, 440.00)),  # G6
        (110.00, (220.00, 261.63, 329.63, 392.00)),  # Am7
        (87.31,  (220.00, 261.63, 349.23, 440.00)),  # Fmaj7
    ]
    arp_patterns = [
        (523.25, 659.25, 783.99, 987.77, 783.99, 659.25, 587.33, 659.25),
        (493.88, 587.33, 783.99, 880.00, 783.99, 587.33, 523.25, 587.33),
        (440.00, 523.25, 659.25, 783.99, 659.25, 523.25, 493.88, 523.25),
        (440.00, 523.25, 698.46, 880.00, 698.46, 523.25, 493.88, 523.25),
    ]

    two_pi = 2.0 * math.pi
    frames = bytearray()

    for i in range(n_samples):
        t = i / sr
        bar_idx = int(t / bar_sec) % len(chords)
        t_in_bar = t % bar_sec
        t_in_beat = t % beat_sec
        eighth_sec = beat_sec * 0.5
        eighth_idx = int(t_in_bar / eighth_sec) % 8
        t_in_eighth = t_in_bar % eighth_sec

        bass_f, pad_notes = chords[bar_idx]

        # 1. Warm Rhodes-like chord pad with gentle swell per bar
        pad_env = min(1.0, t_in_bar / 0.18) * (0.72 + 0.28 * math.sin(math.pi * t_in_bar / bar_sec))
        pad_l = 0.0
        pad_r = 0.0
        for idx, f in enumerate(pad_notes):
            v = (math.sin(two_pi * f * t) + 0.22 * math.sin(two_pi * f * 2.0 * t)) * 0.075
            pan = 0.35 + 0.3 * (idx / 3.0)
            pad_l += v * (1.0 - pan * 0.35)
            pad_r += v * (0.65 + pan * 0.35)
        pad_l *= pad_env
        pad_r *= pad_env

        # 2. Warm sub-bass pulse on beats 1 and 3
        bass_env = math.exp(-t_in_beat * 3.8)
        bass = (math.sin(two_pi * bass_f * t) + 0.25 * math.sin(two_pi * bass_f * 2.0 * t)) * 0.16 * bass_env

        # 3. Clean plucked marimba/bell arpeggio on eighth notes
        arp_f = arp_patterns[bar_idx][eighth_idx]
        arp_env = math.exp(-t_in_eighth * 9.5) * min(1.0, t_in_eighth / 0.008)
        arp = (math.sin(two_pi * arp_f * t) + 0.18 * math.sin(two_pi * arp_f * 2.0 * t)) * 0.11 * arp_env
        arp_pan = 0.5 + 0.28 * math.sin(eighth_idx * 0.9)

        # 4. Soft modern kick on beats 1 & 3 (after first 1.5s)
        kick = 0.0
        if t > 1.5 and t < total_sec - 2.2:
            beat_in_bar = int(t_in_bar / beat_sec)
            if beat_in_bar in (0, 2) and t_in_beat < 0.14:
                kf = 115.0 * math.exp(-t_in_beat * 26.0) + 46.0
                kick = math.sin(two_pi * kf * t_in_beat) * math.exp(-t_in_beat * 22.0) * 0.22

        # Master fade-in (1.0s) and smooth fade-out (2.5s)
        master = 1.0
        if t < 1.0:
            master = t / 1.0
        elif t > total_sec - 2.5:
            master = max(0.0, (total_sec - t) / 2.5)

        left = (pad_l + bass + arp * (1.0 - arp_pan * 0.4) + kick) * master * 0.85
        right = (pad_r + bass + arp * (0.6 + arp_pan * 0.4) + kick) * master * 0.85

        # Soft tanh limiter
        left = max(-0.98, min(0.98, math.tanh(left)))
        right = max(-0.98, min(0.98, math.tanh(right)))
        frames.extend(struct.pack("<hh", int(left * 32767), int(right * 32767)))

    with wave.open(str(wav_path), "wb") as wf:
        wf.setnchannels(2)
        wf.setsampwidth(2)
        wf.setframerate(sr)
        wf.writeframes(bytes(frames))


def build_video() -> None:
    SCENES_DIR.mkdir(parents=True, exist_ok=True)
    scene_pngs: list[Path] = []

    print(f"Rendering {len(SCENES)} Full HD (1920x1080) scenes...")
    for sc in SCENES:
        out_png = SCENES_DIR / f"{sc.slug}.png"
        render_scene(sc, out_png)
        scene_pngs.append(out_png)
        print(f"  [OK] {out_png.name} ({sc.duration:.1f}s)")

    total_duration = sum(s.duration for s in SCENES) - XFADE_SEC * (len(SCENES) - 1)
    print(f"Synthesizing {total_duration:.1f}s stereo soundtrack...")
    wav_path = SCENES_DIR / "soundtrack.wav"
    synthesize_soundtrack(wav_path, total_duration + 0.5)

    # Assemble with gentle zoompan motion + smooth xfade transitions
    # Note: zoompan generates `d` frames from a single still input; do NOT pass `-loop 1`.
    inputs: list[str] = []
    for png in scene_pngs:
        inputs.extend(["-i", str(png)])
    inputs.extend(["-i", str(wav_path)])

    filter_parts: list[str] = []
    for idx, sc in enumerate(SCENES):
        n_frames = int(round(sc.duration * FPS))
        # Subtle smooth zoom 1.00 -> 1.035 centered on each 1920x1080 scene
        zoom_step = 0.035 / max(1, n_frames)
        filter_parts.append(
            f"[{idx}:v]scale=1920:1080,setsar=1,"
            f"zoompan=z='min(1.035,1+{zoom_step:.6f}*on)':"
            f"x='iw/2-(iw/zoom/2)':y='ih/2-(ih/zoom/2)':"
            f"d={n_frames}:s=1920x1080:fps={FPS},"
            f"format=yuv420p,setpts=PTS-STARTPTS[v{idx}]"
        )

    # Chain xfade transitions
    prev_label = "v0"
    offset = SCENES[0].duration - XFADE_SEC
    for idx in range(1, len(SCENES)):
        out_label = f"xf{idx}" if idx < len(SCENES) - 1 else "vout"
        tr = SCENES[idx].transition
        filter_parts.append(
            f"[{prev_label}][v{idx}]xfade=transition={tr}:duration={XFADE_SEC:.2f}:offset={offset:.2f}[{out_label}]"
        )
        prev_label = out_label
        offset += SCENES[idx].duration - XFADE_SEC

    audio_idx = len(SCENES)
    filter_parts.append(
        f"[{audio_idx}:a]atrim=0:{total_duration:.2f},asetpts=PTS-STARTPTS[aout]"
    )

    filter_complex = ";".join(filter_parts)

    print("Encoding 1080p YouTube-ready MP4 (H.264 High + AAC 192k)...")
    cmd = [
        FFMPEG_BIN,
        "-y",
        *inputs,
        "-filter_complex", filter_complex,
        "-map", "[vout]",
        "-map", "[aout]",
        "-c:v", "libx264",
        "-profile:v", "high",
        "-level", "4.2",
        "-crf", "18",
        "-preset", "medium",
        "-pix_fmt", "yuv420p",
        "-r", str(FPS),
        "-c:a", "aac",
        "-b:a", "192k",
        "-ar", "48000",
        "-movflags", "+faststart",
        str(VIDEO_OUT),
    ]
    subprocess.run(cmd, check=True, stdout=subprocess.DEVNULL, stderr=subprocess.PIPE)

    size_mb = VIDEO_OUT.stat().st_size / (1024 * 1024)
    print(f"[DONE] {VIDEO_OUT} ({size_mb:.2f} MB, {total_duration:.1f}s, 1920x1080 @ {FPS}fps)")


if __name__ == "__main__":
    build_video()

