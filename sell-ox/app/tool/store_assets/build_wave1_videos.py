#!/usr/bin/env python3
"""Generate Wave 1 Individual Feature Videos (A1, A2, A3, C1) in Full HD
(1920x1080, 16:9, 30fps, H.264 High + AAC 192k stereo) for @sell-ox-india.

Usage:
    python3 app/tool/store_assets/build_wave1_videos.py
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
ICON_PATH = REPO_ROOT / "docs" / "ops" / "play-store-listing" / "icon-512.png"
RENDERS_DIR = REPO_ROOT / "sell-ox-content-management" / "youtube" / "renders"
SCENES_ROOT = REPO_ROOT / "app" / "store_listing" / "wave1_scenes"
CHROME_BIN = shutil.which("google-chrome") or shutil.which("chromium") or "/usr/bin/google-chrome"
FFMPEG_BIN = shutil.which("ffmpeg") or "/usr/bin/ffmpeg"

FPS = 30
XFADE_SEC = 0.55


@dataclass(frozen=True)
class Scene:
    slug: str
    duration: float
    transition: str
    layout: str  # "hook" | "step" | "dual" | "outro"
    eyebrow: str
    headline: str
    subheadline: str
    bullets: tuple[str, ...]
    gradient: str
    glow: str
    raw_primary: str = ""
    raw_secondary: str = ""
    status_bg: str = "#0A0E1B"
    status_fg: str = "#F8FAFC"
    prompt_box: str = ""


@dataclass(frozen=True)
class Episode:
    code: str
    filename: str
    music_variant: int
    scenes: tuple[Scene, ...]


EPISODES: list[Episode] = [
    # ------------------------------------------------------------------
    # A1 — Bulk Result Fetching with Smart AI Prompts
    # ------------------------------------------------------------------
    Episode(
        code="A1",
        filename="A1_bulk_result_fetching_ai_prompts.mp4",
        music_variant=0,
        scenes=(
            Scene(
                slug="01_hook",
                duration=4.6,
                transition="fade",
                layout="hook",
                eyebrow="SELL-OX AI · EPISODE A1",
                headline="Bulk Result Fetching<br>with 1 Smart Prompt",
                subheadline="Skip tapping 15 manual filters. Ask Sell-Ox AI in plain language and get every matching local deal instantly.",
                bullets=("Radius + Budget + Specs", "Honest Condition Checks", "Instant Interactive Cards"),
                gradient="linear-gradient(135deg, #0F172A 0%, #312E81 52%, #4F46E5 100%)",
                glow="rgba(129, 140, 248, 0.36)",
                raw_primary="ai_chat_1_raw.png",
                raw_secondary="01_raw.png",
            ),
            Scene(
                slug="02_explore_entry",
                duration=5.4,
                transition="smoothleft",
                layout="step",
                eyebrow="STEP 1 · OPEN AI ASSISTANT",
                headline="Start Right from<br>Your Live Map",
                subheadline="Tap the AI sparkle icon on Explore. Sell-Ox AI automatically knows your location, mode, and language.",
                bullets=("Location-aware (e.g. Guruvayur, Thrissur)", "Respects your active marketplace mode", "Works in 23 Indian languages"),
                gradient="linear-gradient(135deg, #1E1B4B 0%, #4338CA 52%, #6D28D9 100%)",
                glow="rgba(167, 139, 250, 0.35)",
                raw_primary="01_raw.png",
                status_bg="#F3F4F6",
                status_fg="#111827",
            ),
            Scene(
                slug="03_prompt_results",
                duration=6.4,
                transition="fade",
                layout="step",
                eyebrow="STEP 2 · ASK IN PLAIN LANGUAGE",
                headline="Fetch Every Matching<br>Listing in Bulk",
                subheadline="Sell-Ox AI runs live search_listings, filters exact matches, and even flags missing part-replacement details honestly.",
                bullets=("✓ search_listings · Done in seconds", "Clean price, specs, distance & Ref IDs", "Interactive swipeable cards at the bottom"),
                gradient="linear-gradient(135deg, #0F172A 0%, #1E3A8A 50%, #4F46E5 100%)",
                glow="rgba(96, 165, 250, 0.36)",
                raw_primary="ai_chat_1_raw.png",
                prompt_box="“list all the iphone 13 available in 100 km within price 40000 with no replacements”",
            ),
            Scene(
                slug="04_all_categories",
                duration=5.6,
                transition="smoothleft",
                layout="step",
                eyebrow="STEP 3 · ALL 10 CATEGORIES",
                headline="Same Prompting Power<br>Across Every Mode",
                subheadline="Fetch bulk deals for Land Plots, Used Cars, Smartphones, Laptops, Appliances, Furniture & more.",
                bullets=("“5–15 cent plots near Guruvayur under ₹3L/cent”", "“Used petrol Swift under ₹5L within 30 km”", "“16 GB RAM laptops under ₹45,000 nearby”"),
                gradient="linear-gradient(135deg, #172554 0%, #3730A3 52%, #6366F1 100%)",
                glow="rgba(129, 140, 248, 0.35)",
                raw_primary="modes_raw.png",
                status_bg="#0B1020",
            ),
            Scene(
                slug="05_inspect_cards",
                duration=5.4,
                transition="fade",
                layout="dual",
                eyebrow="STEP 4 · COMPARE & VERIFY",
                headline="Tap Any Card for<br>Specs & Fair Price",
                subheadline="Jump straight from bulk AI results to full photos, Ask AI Q&A, Fair-Price badges, and verified sellers.",
                bullets=("Zero guesswork before messaging", "Direct owner & dealer listings", "0% commission on every deal"),
                gradient="linear-gradient(135deg, #0F172A 0%, #1E40AF 50%, #0F766E 100%)",
                glow="rgba(45, 212, 191, 0.32)",
                raw_primary="04_raw.png",
                raw_secondary="05_raw.png",
                status_bg="#FFFFFF",
                status_fg="#111827",
            ),
            Scene(
                slug="06_outro",
                duration=4.6,
                transition="fade",
                layout="outro",
                eyebrow="NEXT: EPISODE A2 — BULK AI ENQUIRIES",
                headline="Sell-Ox: AI Marketplace",
                subheadline="Search Smarter · Buy & Sell Near You · 0% Commission",
                bullets=("Available on Google Play", "onwaymarket.in", "Subscribe to @sell-ox-india"),
                gradient="linear-gradient(135deg, #1E1B4B 0%, #4338CA 50%, #6D28D9 100%)",
                glow="rgba(167, 139, 250, 0.38)",
            ),
        ),
    ),

    # ------------------------------------------------------------------
    # A2 — Bulk Seller Enquiries with Human-in-the-Loop Safety
    # ------------------------------------------------------------------
    Episode(
        code="A2",
        filename="A2_bulk_seller_enquiries_human_in_loop.mp4",
        music_variant=1,
        scenes=(
            Scene(
                slug="01_hook",
                duration=4.6,
                transition="fade",
                layout="hook",
                eyebrow="SELL-OX AI · EPISODE A2",
                headline="Bulk Seller Enquiries.<br>100% Under Your Control.",
                subheadline="Draft tailored enquiries for every shortlisted listing in one prompt — and approve each message in one tap.",
                bullets=("Human-in-the-Loop Safety", "Zero Unwanted Spam", "10× Faster Deal Hunting"),
                gradient="linear-gradient(135deg, #1E1B4B 0%, #4C1D95 52%, #6D28D9 100%)",
                glow="rgba(196, 181, 253, 0.36)",
                raw_primary="ai_chat_2_raw.png",
                raw_secondary="06_raw.png",
            ),
            Scene(
                slug="02_shortlist",
                duration=5.2,
                transition="smoothleft",
                layout="step",
                eyebrow="STEP 1 · START FROM AI RESULTS",
                headline="Shortlist Multiple<br>Matching Deals First",
                subheadline="Once Sell-Ox AI finds matching listings near you, you don't need to open each ad one by one.",
                bullets=("All matching listings held in chat context", "Full spec & price awareness per item", "Ready for instant bulk action"),
                gradient="linear-gradient(135deg, #0F172A 0%, #312E81 52%, #4F46E5 100%)",
                glow="rgba(129, 140, 248, 0.35)",
                raw_primary="ai_chat_1_raw.png",
            ),
            Scene(
                slug="03_bulk_prompt",
                duration=6.4,
                transition="fade",
                layout="step",
                eyebrow="STEP 2 · ONE BULK COMMAND",
                headline="Tell AI to Enquire<br>Across All Results",
                subheadline="Sell-Ox AI calls send_enquiry for every shortlisted listing and crafts a polite, context-specific message for each seller.",
                bullets=("✓ send_enquiry · Done across all matches", "Automatically asks about original parts & best price", "Remembers your earlier constraints"),
                gradient="linear-gradient(135deg, #2E1065 0%, #5B21B6 52%, #7C3AED 100%)",
                glow="rgba(216, 180, 254, 0.36)",
                raw_primary="ai_chat_2_raw.png",
                prompt_box="“send enquiry to all these listed records”",
            ),
            Scene(
                slug="04_approval_safety",
                duration=6.0,
                transition="smoothleft",
                layout="step",
                eyebrow="STEP 3 · HUMAN-IN-THE-LOOP SAFETY",
                headline="Review & Approve<br>Every Message First",
                subheadline="Sell-Ox AI NEVER messages a seller behind your back. Every action requires your explicit Reject or Approve tap.",
                bullets=("Tamper-evident SHA-256 action hash", "Clear seller name & exact message preview", "Reject any listing or Approve in 1 tap"),
                gradient="linear-gradient(135deg, #1E1B4B 0%, #4C1D95 52%, #4338CA 100%)",
                glow="rgba(251, 191, 36, 0.28)",
                raw_primary="ai_chat_2_raw.png",
            ),
            Scene(
                slug="05_deal_thread",
                duration=5.4,
                transition="fade",
                layout="step",
                eyebrow="STEP 4 · PRIVACY-FIRST CHAT",
                headline="Continue Safely Inside<br>Sell-Ox Deals",
                subheadline="Approved enquiries instantly open clean chat threads with Make Offer, Schedule Visit, and Masked Call protection.",
                bullets=("No early phone number sharing", "Structured price offers & deal stages", "SafeMeetSpot public handover suggestions"),
                gradient="linear-gradient(135deg, #0F172A 0%, #1E3A8A 52%, #4F46E5 100%)",
                glow="rgba(96, 165, 250, 0.34)",
                raw_primary="06_raw.png",
                status_bg="#FFFFFF",
                status_fg="#111827",
            ),
            Scene(
                slug="06_outro",
                duration=4.6,
                transition="fade",
                layout="outro",
                eyebrow="NEXT: EPISODE A3 — BULK REPLY ANALYSIS",
                headline="Sell-Ox: AI Marketplace",
                subheadline="Safe Agentic AI · Direct Local Deals · 0% Commission",
                bullets=("Available on Google Play", "onwaymarket.in", "Subscribe to @sell-ox-india"),
                gradient="linear-gradient(135deg, #1E1B4B 0%, #4338CA 50%, #6D28D9 100%)",
                glow="rgba(167, 139, 250, 0.38)",
            ),
        ),
    ),

    # ------------------------------------------------------------------
    # A3 — Bulk Reply Analysis & Conditional Auto-Follow-Up
    # ------------------------------------------------------------------
    Episode(
        code="A3",
        filename="A3_bulk_reply_analysis_and_followup.mp4",
        music_variant=2,
        scenes=(
            Scene(
                slug="01_hook",
                duration=4.6,
                transition="fade",
                layout="hook",
                eyebrow="SELL-OX AI · EPISODE A3",
                headline="Bulk Reply Analysis<br>& Smart Follow-Ups",
                subheadline="Ask Sell-Ox AI to inspect every active seller conversation, summarize who replied, and obey your exact follow-up rules.",
                bullets=("Bulk Conversation Audit", "Conditional Rule Following", "Zero Accidental Spam"),
                gradient="linear-gradient(135deg, #0F172A 0%, #1E3A8A 50%, #0F766E 100%)",
                glow="rgba(45, 212, 191, 0.34)",
                raw_primary="ai_chat_3_raw.png",
                raw_secondary="ai_chat_2_raw.png",
            ),
            Scene(
                slug="02_approved_sent",
                duration=5.2,
                transition="smoothleft",
                layout="step",
                eyebrow="STEP 1 · TRACK MULTIPLE DEALS",
                headline="Managing Multiple<br>Seller Chats Made Easy",
                subheadline="When you've sent enquiries to several sellers, opening each thread manually wastes time.",
                bullets=("Both approved enquiries tracked automatically", "Full conversation history accessible to AI", "Works across all active Buying & Selling deals"),
                gradient="linear-gradient(135deg, #1E1B4B 0%, #4C1D95 52%, #6D28D9 100%)",
                glow="rgba(196, 181, 253, 0.35)",
                raw_primary="ai_chat_2_raw.png",
            ),
            Scene(
                slug="03_conditional_prompt",
                duration=6.4,
                transition="fade",
                layout="step",
                eyebrow="STEP 2 · SET YOUR EXACT RULE",
                headline="Give Conditional<br>Follow-Up Instructions",
                subheadline="Tell Sell-Ox AI to check replies across all conversations and only follow up when a seller has actually responded.",
                bullets=("✓ list_deals · Done across every open thread", "Reads real conversation history accurately", "Understands strict conditional logic"),
                gradient="linear-gradient(135deg, #0F172A 0%, #1E3A8A 52%, #0D9488 100%)",
                glow="rgba(52, 211, 153, 0.34)",
                raw_primary="ai_chat_3_raw.png",
                prompt_box="“Check if we received any replies and send follow-up messages ONLY if there is a response from their side.”",
            ),
            Scene(
                slug="04_smart_verdict",
                duration=5.8,
                transition="smoothleft",
                layout="step",
                eyebrow="STEP 3 · HONEST AI EXECUTION",
                headline="Zero Hallucinations.<br>Strictly Obeys Rules.",
                subheadline="AI confirms neither seller has replied yet — so it queues zero unwanted follow-ups and keeps your account respectful.",
                bullets=("Reports exact reply status per listing", "Never spams sellers who haven't replied", "Ready to draft instant replies the moment they respond"),
                gradient="linear-gradient(135deg, #172554 0%, #312E81 52%, #4F46E5 100%)",
                glow="rgba(129, 140, 248, 0.36)",
                raw_primary="ai_chat_3_raw.png",
            ),
            Scene(
                slug="05_deals_and_mcp",
                duration=5.4,
                transition="fade",
                layout="dual",
                eyebrow="STEP 4 · APP + MCP CONTINUITY",
                headline="Manage Deals in App<br>or via Claude & Gemini",
                subheadline="Review live threads inside Sell-Ox Deals — or connect Claude, Gemini & ChatGPT with our free built-in MCP server.",
                bullets=("Live Deal Stage & Offer controls", "600 free daily MCP calls included", "Same account synced across mobile & web"),
                gradient="linear-gradient(135deg, #0F172A 0%, #1E3A8A 50%, #4F46E5 100%)",
                glow="rgba(96, 165, 250, 0.34)",
                raw_primary="06_raw.png",
                raw_secondary="mcp_raw.png",
                status_bg="#FFFFFF",
                status_fg="#111827",
            ),
            Scene(
                slug="06_outro",
                duration=4.6,
                transition="fade",
                layout="outro",
                eyebrow="NEXT: EPISODE C1 — POST ANY AD IN 15 SECONDS",
                headline="Sell-Ox: AI Marketplace",
                subheadline="Context-Aware AI · Smarter Local Deals · 0% Commission",
                bullets=("Available on Google Play", "onwaymarket.in", "Subscribe to @sell-ox-india"),
                gradient="linear-gradient(135deg, #1E1B4B 0%, #4338CA 50%, #6D28D9 100%)",
                glow="rgba(167, 139, 250, 0.38)",
            ),
        ),
    ),

    # ------------------------------------------------------------------
    # C1 — Post Any Ad in 15 Seconds with AI Photo + Prompt Draft
    # ------------------------------------------------------------------
    Episode(
        code="C1",
        filename="C1_ai_photo_prompt_ad_posting.mp4",
        music_variant=3,
        scenes=(
            Scene(
                slug="01_hook",
                duration=4.6,
                transition="fade",
                layout="hook",
                eyebrow="SELL-OX AI · EPISODE C1",
                headline="Post Any Ad in 15s<br>with AI Photo Draft",
                subheadline="Snap photos, add a 1-line note, and watch Sell-Ox AI auto-fill category, title, specs, and pricing.",
                bullets=("All 10 Categories", "Photo + Custom Note", "0% Commission"),
                gradient="linear-gradient(135deg, #3B0764 0%, #6D28D9 52%, #4F46E5 100%)",
                glow="rgba(196, 181, 253, 0.36)",
                raw_primary="c1_step1_photos_raw.png",
                raw_secondary="03_raw.png",
            ),
            Scene(
                slug="02_step1_photos",
                duration=5.8,
                transition="smoothleft",
                layout="step",
                eyebrow="STEP 1 · PHOTOS, VIDEO & AI NOTE",
                headline="Upload Photos +<br>1-Line Prompt for AI",
                subheadline="Add up to 15 photos, attach a short video or YouTube/Instagram link, type a quick note, and tap Auto-fill with AI.",
                bullets=("Drag tiles to set your Cover photo", "Works for Plots, Cars, iPhones, Laptops & more", "Supports YouTube, Instagram & Facebook video links"),
                gradient="linear-gradient(135deg, #2E1065 0%, #5B21B6 52%, #4F46E5 100%)",
                glow="rgba(216, 180, 254, 0.36)",
                raw_primary="c1_step1_photos_raw.png",
                prompt_box="“10 cent commercial plot with open auditorium hall, ₹3 lakhs per cent, Guruvayur”",
            ),
            Scene(
                slug="03_step2_specs",
                duration=5.6,
                transition="fade",
                layout="step",
                eyebrow="STEP 2 · AUTO-FILLED SPECS",
                headline="Category, Title & Specs<br>Filled Automatically",
                subheadline="Sell-Ox AI picks the exact category mode, writes a clean searchable title & description, and populates key attributes.",
                bullets=("Real Estate → Commercial & Office Space → Sale", "Clean English title & detailed description", "Smart mode-conflict protection if category differs"),
                gradient="linear-gradient(135deg, #1E1B4B 0%, #3730A3 52%, #6366F1 100%)",
                glow="rgba(129, 140, 248, 0.35)",
                raw_primary="c1_step2_specs_raw.png",
            ),
            Scene(
                slug="04_step3_location",
                duration=5.8,
                transition="smoothleft",
                layout="step",
                eyebrow="STEP 3 · LOCATION & PLOT BOUNDARY",
                headline="Draw Plot Boundaries<br>or Enable Privacy Shift",
                subheadline="Trace exact land corners right on the map for Real Estate — or enable Approximate privacy for personal items.",
                bullets=("Interactive Plot Boundary Drawer (tap corners)", "Approximate privacy fuzzes home address automatically", "One-tap GPS detection"),
                gradient="linear-gradient(135deg, #022C22 0%, #065F46 52%, #0D9488 100%)",
                glow="rgba(52, 211, 153, 0.34)",
                raw_primary="c1_step3_location_raw.png",
            ),
            Scene(
                slug="05_step4_price",
                duration=5.4,
                transition="fade",
                layout="step",
                eyebrow="STEP 4 · SMART PRICING",
                headline="Total Price or Per-Cent<br>Pricing in 1 Tap",
                subheadline="Enter ₹3,00,000 per cent and Sell-Ox auto-calculates Total Price (₹30 L), plus Negotiable & Exchange toggles.",
                bullets=("Instant Total Price ↔ Per Cent calculation", "Price negotiable & Open to exchange switches", "Keep 100% — 0% platform commission"),
                gradient="linear-gradient(135deg, #0F172A 0%, #1E3A8A 52%, #4F46E5 100%)",
                glow="rgba(96, 165, 250, 0.34)",
                raw_primary="c1_step4_price_raw.png",
            ),
            Scene(
                slug="06_live_on_map",
                duration=5.6,
                transition="smoothleft",
                layout="dual",
                eyebrow="STEP 5 · LIVE ON THE MAP",
                headline="Published Live with<br>Plot Outline & Ask AI",
                subheadline="Your listing goes live instantly on the Explore Map with its emerald plot polygon, ₹/cent pin, and buyer Ask AI card.",
                bullets=("Visible immediately to nearby buyers", "Full Area & Unit Rate table (Cents / Sq.ft / Acres)", "Direct verified chats — 0% commission"),
                gradient="linear-gradient(135deg, #022C22 0%, #047857 50%, #0F766E 100%)",
                glow="rgba(52, 211, 153, 0.36)",
                raw_primary="03_raw.png",
                raw_secondary="05_raw.png",
                status_bg="#F3F4F6",
                status_fg="#111827",
            ),
            Scene(
                slug="07_outro",
                duration=4.6,
                transition="fade",
                layout="outro",
                eyebrow="POST YOUR FIRST AD TODAY",
                headline="Sell-Ox: AI Marketplace",
                subheadline="Snap a Photo · Post in Seconds · 0% Commission",
                bullets=("Available on Google Play", "onwaymarket.in", "Subscribe to @sell-ox-india"),
                gradient="linear-gradient(135deg, #1E1B4B 0%, #4338CA 50%, #6D28D9 100%)",
                glow="rgba(167, 139, 250, 0.38)",
            ),
        ),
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
        subprocess.run(
            [
                CHROME_BIN,
                "--headless=new",
                "--disable-gpu",
                "--no-sandbox",
                "--hide-scrollbars",
                "--force-device-scale-factor=1",
                "--window-size=1920,1080",
                f"--screenshot={out_path}",
                html_path.as_uri(),
            ],
            check=True,
            stdout=subprocess.DEVNULL,
            stderr=subprocess.DEVNULL,
        )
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


def render_scene(scene: Scene, out_path: Path) -> None:
    icon_uri = _img_to_data_uri(ICON_PATH)
    prompt_html = (
        f'<div class="prompt-card"><div class="pc-label">LIVE PROMPT</div><div class="pc-text">{html.escape(scene.prompt_box)}</div></div>'
        if scene.prompt_box
        else ""
    )

    if scene.layout == "hook":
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
          <div class="phone p-back"><div class="screen"><img src="{p2}" /></div></div>
          <div class="phone p-front"><div class="screen"><img src="{p1}" /></div></div>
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
          {prompt_html}
          <ul class="bullets">{bullets_html}</ul>
        </div>
        <div class="right dual-stage">
          <div class="phone p-back-dual"><div class="screen">{sb}<img src="{p2}" /></div></div>
          <div class="phone p-front-dual"><div class="screen">{sb}<img src="{p1}" /></div></div>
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
          {prompt_html}
          <ul class="bullets">{bullets_html}</ul>
        </div>
        <div class="right single-stage">
          <div class="phone p-single"><div class="screen">{sb}<img src="{p1}" /></div></div>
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
    font-family: 'Inter', 'Noto Sans', 'Noto Sans Malayalam', system-ui, -apple-system, sans-serif;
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
    bottom: 40px;
    display: flex;
    align-items: center;
    gap: 14px;
    opacity: 0.85;
    font-size: 21px;
    font-weight: 700;
    z-index: 5;
  }}
  .watermark img {{ width: 36px; height: 36px; border-radius: 10px; }}
  .left {{
    position: relative;
    z-index: 4;
    width: 1030px;
    padding: 0 36px 46px 100px;
  }}
  .brand-lockup {{
    display: flex;
    align-items: center;
    gap: 20px;
    margin-bottom: 26px;
  }}
  .brand-icon {{
    width: 82px;
    height: 82px;
    border-radius: 22px;
    box-shadow: 0 14px 32px rgba(0,0,0,0.35), 0 0 0 2px rgba(255,255,255,0.22);
  }}
  .eyebrow {{
    display: inline-block;
    padding: 10px 24px;
    border-radius: 999px;
    background: rgba(255,255,255,0.14);
    border: 1.5px solid rgba(255,255,255,0.28);
    font-size: 21px;
    font-weight: 700;
    letter-spacing: 2.2px;
    text-transform: uppercase;
    color: #F5F3FF;
    margin-bottom: 24px;
  }}
  .brand-lockup .eyebrow {{ margin-bottom: 0; }}
  h1 {{
    font-size: 80px;
    line-height: 1.06;
    font-weight: 800;
    letter-spacing: -1.8px;
    margin-bottom: 22px;
    text-shadow: 0 8px 30px rgba(0,0,0,0.25);
  }}
  .hero-h1 {{ font-size: 88px; }}
  .sub {{
    font-size: 29px;
    line-height: 1.38;
    font-weight: 500;
    color: rgba(241,245,249,0.92);
    max-width: 840px;
    margin-bottom: 28px;
  }}
  .prompt-card {{
    background: rgba(15, 23, 42, 0.55);
    border: 1.5px solid rgba(167, 139, 250, 0.55);
    border-radius: 20px;
    padding: 18px 24px;
    margin-bottom: 28px;
    max-width: 840px;
    box-shadow: 0 12px 30px rgba(0,0,0,0.25);
  }}
  .pc-label {{
    font-size: 15px;
    font-weight: 800;
    letter-spacing: 2px;
    color: #C4B5FD;
    margin-bottom: 6px;
  }}
  .pc-text {{
    font-size: 25px;
    line-height: 1.35;
    font-weight: 600;
    color: #FFFFFF;
  }}
  .bullets {{
    list-style: none;
    display: flex;
    flex-direction: column;
    gap: 15px;
  }}
  .bullets li {{
    display: flex;
    align-items: center;
    gap: 15px;
    font-size: 26px;
    font-weight: 600;
    color: #F8FAFC;
  }}
  .chk {{
    width: 36px;
    height: 36px;
    border-radius: 11px;
    background: rgba(16, 185, 129, 0.25);
    border: 1.5px solid rgba(110, 231, 183, 0.55);
    color: #A7F3D0;
    display: inline-flex;
    align-items: center;
    justify-content: center;
    font-size: 20px;
    font-weight: 800;
    flex-shrink: 0;
  }}
  .pills {{ display: flex; flex-wrap: wrap; gap: 14px; }}
  .pill {{
    padding: 12px 24px;
    border-radius: 999px;
    background: rgba(255,255,255,0.14);
    border: 1.5px solid rgba(255,255,255,0.28);
    font-size: 22px;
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
    box-shadow: 0 36px 80px rgba(0,0,0,0.55), 0 12px 24px rgba(0,0,0,0.35), inset 0 0 0 2px rgba(255,255,255,0.18);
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
  .sb-r {{ display: flex; align-items: center; gap: 8px; }}
  .p-single {{ width: 472px; height: 966px; transform: rotate(-1.5deg); }}
  .dual-stage {{ position: relative; }}
  .p-front {{ position: absolute; width: 428px; height: 886px; left: 44px; top: 88px; transform: rotate(-5deg); z-index: 3; }}
  .p-back {{ position: absolute; width: 414px; height: 856px; right: 68px; top: 120px; transform: rotate(6deg); z-index: 2; }}
  .p-front-dual {{ position: absolute; width: 422px; height: 874px; left: 36px; top: 96px; transform: rotate(-3deg); z-index: 3; }}
  .p-back-dual {{ position: absolute; width: 422px; height: 874px; right: 64px; top: 112px; transform: rotate(4deg); z-index: 2; }}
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
    width: 140px;
    height: 140px;
    border-radius: 34px;
    box-shadow: 0 20px 48px rgba(0,0,0,0.4), 0 0 0 3px rgba(255,255,255,0.24);
    margin-bottom: 28px;
  }}
  .outro-h1 {{ font-size: 92px; margin-bottom: 18px; }}
  .outro-sub {{ font-size: 34px; color: rgba(241,245,249,0.92); margin-bottom: 40px; }}
  .play-badge {{
    display: inline-flex;
    align-items: center;
    gap: 18px;
    padding: 18px 40px;
    border-radius: 20px;
    background: #09090B;
    border: 2px solid rgba(255,255,255,0.32);
    box-shadow: 0 20px 44px rgba(0,0,0,0.45);
    margin-bottom: 36px;
    text-align: left;
  }}
  .pb-small {{ font-size: 15px; letter-spacing: 1.5px; font-weight: 600; color: #CBD5E1; }}
  .pb-big {{ font-size: 34px; font-weight: 800; line-height: 1.05; }}
  .outro-pills {{ justify-content: center; }}
</style>
</head>
<body>
  <div class="grid"></div>
  <div class="glow"></div>
  {body}
  {'' if scene.layout in ('hook', 'outro') else f'<div class="watermark"><img src="{icon_uri}" /><span>Sell-Ox: AI Marketplace · onwaymarket.in</span></div>'}
</body>
</html>
"""
    _render_html_to_png(doc, out_path)


def synthesize_track(wav_path: Path, total_sec: float, variant: int) -> None:
    sr = 48000
    n_samples = int(total_sec * sr)
    bpms = (116.0, 112.0, 110.0, 118.0)
    bpm = bpms[variant % len(bpms)]
    beat_sec = 60.0 / bpm
    bar_sec = beat_sec * 4.0

    # Transpose slightly per episode so each video has its own fresh musical key
    ratios = (1.0, 1.12246, 0.8909, 1.05946)  # C, D, Bb, C#
    r = ratios[variant % len(ratios)]

    chords = [
        (130.81 * r, (261.63 * r, 329.63 * r, 392.00 * r, 493.88 * r)),
        (98.00 * r,  (246.94 * r, 293.66 * r, 392.00 * r, 440.00 * r)),
        (110.00 * r, (220.00 * r, 261.63 * r, 329.63 * r, 392.00 * r)),
        (87.31 * r,  (220.00 * r, 261.63 * r, 349.23 * r, 440.00 * r)),
    ]
    arps = [
        tuple(x * r for x in (523.25, 659.25, 783.99, 987.77, 783.99, 659.25, 587.33, 659.25)),
        tuple(x * r for x in (493.88, 587.33, 783.99, 880.00, 783.99, 587.33, 523.25, 587.33)),
        tuple(x * r for x in (440.00, 523.25, 659.25, 783.99, 659.25, 523.25, 493.88, 523.25)),
        tuple(x * r for x in (440.00, 523.25, 698.46, 880.00, 698.46, 523.25, 493.88, 523.25)),
    ]

    two_pi = 2.0 * math.pi
    frames = bytearray()
    for i in range(n_samples):
        t = i / sr
        bar_idx = int(t / bar_sec) % 4
        t_in_bar = t % bar_sec
        t_in_beat = t % beat_sec
        eighth_sec = beat_sec * 0.5
        eighth_idx = int(t_in_bar / eighth_sec) % 8
        t_in_eighth = t_in_bar % eighth_sec

        bass_f, pad_notes = chords[bar_idx]
        pad_env = min(1.0, t_in_bar / 0.16) * (0.72 + 0.28 * math.sin(math.pi * t_in_bar / bar_sec))
        pad_l = pad_r = 0.0
        for idx, f in enumerate(pad_notes):
            v = (math.sin(two_pi * f * t) + 0.2 * math.sin(two_pi * f * 2.0 * t)) * 0.072
            pan = 0.35 + 0.3 * (idx / 3.0)
            pad_l += v * (1.0 - pan * 0.35)
            pad_r += v * (0.65 + pan * 0.35)
        pad_l *= pad_env
        pad_r *= pad_env

        bass = (math.sin(two_pi * bass_f * t) + 0.22 * math.sin(two_pi * bass_f * 2.0 * t)) * 0.15 * math.exp(-t_in_beat * 3.8)
        arp_f = arps[bar_idx][eighth_idx]
        arp = (math.sin(two_pi * arp_f * t) + 0.16 * math.sin(two_pi * arp_f * 2.0 * t)) * 0.105 * math.exp(-t_in_eighth * 9.5) * min(1.0, t_in_eighth / 0.008)
        arp_pan = 0.5 + 0.28 * math.sin(eighth_idx * 0.9)

        kick = 0.0
        if 1.2 < t < total_sec - 2.0:
            if int(t_in_bar / beat_sec) in (0, 2) and t_in_beat < 0.14:
                kf = 115.0 * math.exp(-t_in_beat * 26.0) + 46.0
                kick = math.sin(two_pi * kf * t_in_beat) * math.exp(-t_in_beat * 22.0) * 0.21

        master = 1.0
        if t < 0.9:
            master = t / 0.9
        elif t > total_sec - 2.2:
            master = max(0.0, (total_sec - t) / 2.2)

        left = max(-0.98, min(0.98, math.tanh((pad_l + bass + arp * (1.0 - arp_pan * 0.4) + kick) * master * 0.85)))
        right = max(-0.98, min(0.98, math.tanh((pad_r + bass + arp * (0.6 + arp_pan * 0.4) + kick) * master * 0.85)))
        frames.extend(struct.pack("<hh", int(left * 32767), int(right * 32767)))

    with wave.open(str(wav_path), "wb") as wf:
        wf.setnchannels(2)
        wf.setsampwidth(2)
        wf.setframerate(sr)
        wf.writeframes(bytes(frames))


def build_episode(ep: Episode) -> None:
    ep_dir = SCENES_ROOT / ep.code
    ep_dir.mkdir(parents=True, exist_ok=True)
    RENDERS_DIR.mkdir(parents=True, exist_ok=True)

    pngs: list[Path] = []
    print(f"=== Rendering Episode {ep.code}: {ep.filename} ===")
    for sc in ep.scenes:
        p = ep_dir / f"{sc.slug}.png"
        render_scene(sc, p)
        pngs.append(p)
        print(f"  [OK] {p.name} ({sc.duration:.1f}s)")

    total_sec = sum(s.duration for s in ep.scenes) - XFADE_SEC * (len(ep.scenes) - 1)
    wav_path = ep_dir / "track.wav"
    synthesize_track(wav_path, total_sec + 0.4, ep.music_variant)

    inputs: list[str] = []
    for p in pngs:
        inputs.extend(["-i", str(p)])
    inputs.extend(["-i", str(wav_path)])

    filters: list[str] = []
    for idx, sc in enumerate(ep.scenes):
        n_frames = int(round(sc.duration * FPS))
        z_step = 0.032 / max(1, n_frames)
        filters.append(
            f"[{idx}:v]scale=1920:1080,setsar=1,"
            f"zoompan=z='min(1.032,1+{z_step:.6f}*on)':"
            f"x='iw/2-(iw/zoom/2)':y='ih/2-(ih/zoom/2)':"
            f"d={n_frames}:s=1920x1080:fps={FPS},"
            f"format=yuv420p,setpts=PTS-STARTPTS[v{idx}]"
        )

    prev = "v0"
    offset = ep.scenes[0].duration - XFADE_SEC
    for idx in range(1, len(ep.scenes)):
        out_lbl = f"xf{idx}" if idx < len(ep.scenes) - 1 else "vout"
        filters.append(
            f"[{prev}][v{idx}]xfade=transition={ep.scenes[idx].transition}:duration={XFADE_SEC:.2f}:offset={offset:.2f}[{out_lbl}]"
        )
        prev = out_lbl
        offset += ep.scenes[idx].duration - XFADE_SEC

    filters.append(f"[{len(ep.scenes)}:a]atrim=0:{total_sec:.2f},asetpts=PTS-STARTPTS[aout]")

    out_mp4 = RENDERS_DIR / ep.filename
    subprocess.run(
        [
            FFMPEG_BIN, "-y",
            *inputs,
            "-filter_complex", ";".join(filters),
            "-map", "[vout]",
            "-map", "[aout]",
            "-c:v", "libx264", "-profile:v", "high", "-level", "4.2",
            "-crf", "18", "-preset", "medium", "-pix_fmt", "yuv420p", "-r", str(FPS),
            "-c:a", "aac", "-b:a", "192k", "-ar", "48000",
            "-movflags", "+faststart",
            str(out_mp4),
        ],
        check=True,
        stdout=subprocess.DEVNULL,
        stderr=subprocess.PIPE,
    )
    mb = out_mp4.stat().st_size / (1024 * 1024)
    print(f"  [DONE] {out_mp4.name} ({mb:.2f} MB, {total_sec:.1f}s)")


def main() -> None:
    for ep in EPISODES:
        build_episode(ep)


if __name__ == "__main__":
    main()

