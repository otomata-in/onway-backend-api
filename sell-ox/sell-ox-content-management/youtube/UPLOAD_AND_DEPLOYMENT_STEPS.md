# YouTube Production, Upload & Deployment Steps

Standard Operating Procedure (SOP) for producing, verifying, and publishing Sell-Ox videos to **`@sell-ox-india`** via `YouTubeMCP`.

---

## Step 1 — Capture Fresh Live App Screens (ADB)

1. Connect the Android test device via ADB (`adb devices -l`).
2. Verify Sell-Ox is running the latest production build (`app.sellox.android`) with zero personal phone numbers or private PII on screen.
3. Capture raw PNGs into `app/store_listing/raw_captures/`:
   ```bash
   adb exec-out screencap -p > app/store_listing/raw_captures/<name>_raw.png
   ```
4. Visually inspect every raw capture to ensure real listing photos are loaded and there are zero spinners or layout overlaps.

---

## Step 2 — Render Video & Royalty-Free Audio

- **For 16:9 Landscape Play Store / YouTube Promo Videos (`1920×1080`, 30 fps):**
  ```bash
  python3 app/tool/store_assets/build_promo_video.py
  ```
  Outputs: `docs/ops/play-store-listing/sellox-playstore-promo-1080p.mp4`
- **For 9:16 Vertical YouTube Shorts (`1080×1920`, 30 fps, 20–45s):**
  - Reuse the same Headless Chrome + `ffmpeg` `zoompan`/`xfade` + synthesized stereo audio pipeline at `1080×1920` (no `-loop 1` before `-i` when using `zoompan`!).
- **Verify encoding with `ffprobe`:**
  ```bash
  ffprobe -v error -show_entries format=duration,size,bit_rate \
    -show_entries stream=codec_name,width,height,r_frame_rate,channels,sample_rate \
    -of default=noprint_wrappers=1 docs/ops/play-store-listing/sellox-playstore-promo-1080p.mp4
  ```
  Confirm: `h264`, `yuv420p`, `aac 48000 Hz stereo`, `+faststart`.

---

## Step 3 — Upload Directly via `YouTubeMCP`

In any Antigravity chat session, call `YouTubeMCP`:

1. **Verify channel auth:** `youtube_get_channel` → confirms `sell-ox` (`@sell-ox-india`, `UClvpaQPAqOn5BPqgjZt1w6w`).
2. **Upload video:** `youtube_upload_video` with:
   - `filePath`: absolute path to `.mp4`
   - `title`: ≤ 100 chars, keyword-rich
   - `description`: includes feature bullets + `https://onwaymarket.in` + Google Play CTA
   - `tags`: relevant local & AI marketplace keywords
   - `privacyStatus`: `"public"` (or `"unlisted"` for pre-review)
   - `categoryId`: `"28"` (Science & Technology)
   - `madeForKids`: `false`
3. **Set custom thumbnail (optional, requires phone-verified channel):** `youtube_set_thumbnail` with `videoId` and `imagePath` (`1920×1080` or `1280×720` PNG/JPG < 2 MB).
4. **Update metadata later if needed:** `youtube_update_video`.

---

## Step 4 — Link Video in Google Play Console

1. Copy the returned YouTube URL (`https://www.youtube.com/watch?v=<videoId>`).
2. In **Google Play Console → Grow users → Store presence → Store listings → Edit default listing**:
   - Paste the URL into the **Video** field under **`English (United States) – en-US`** → click **Save**.
   - Switch to **`English – en-IN`**, paste the same YouTube URL → click **Save**.
3. Go to **Publishing overview → Send changes for review**.

---

## Published Videos Registry

| # | Published Date | Video ID | Live URL | Format | Privacy | Used In |
|---|---|---|---|---|---|---|
| **01** | 2026-12-31 | `d6epo9xLrQ4` | https://www.youtube.com/watch?v=d6epo9xLrQ4 | `1920×1080` (44.2s) | Public | Google Play Store Promo (`en-US` & `en-IN`) |
| **02 (A1)** | 2026-12-31 | `wsQ1UtKmMS4` | https://www.youtube.com/watch?v=wsQ1UtKmMS4 | `1920×1080` (29.2s) | Public | Series A — Bulk Result Fetching with 1 Smart AI Prompt |
| **03 (A2)** | 2026-12-31 | `0rRr0n-KCW8` | https://www.youtube.com/watch?v=0rRr0n-KCW8 | `1920×1080` (29.5s) | Public | Series A — One-Prompt Bulk Seller Enquiries (Human-in-the-Loop) |
| **04 (A3)** | 2026-12-31 | `vt72TymI8jM` | https://www.youtube.com/watch?v=vt72TymI8jM | `1920×1080` (29.2s) | Public | Series A — Bulk Reply Analysis & Conditional AI Follow-Ups |
| **05 (C1)** | 2026-12-31 | `DKUbxmM6uys` | https://www.youtube.com/watch?v=DKUbxmM6uys | `1920×1080` (34.1s) | Public | Series C — Post Any Ad in 15s with AI Photo + Prompt Draft |
| **06 (D1)** | 2026-12-31 | `-ztvur0pLeI` | https://www.youtube.com/watch?v=-ztvur0pLeI | `1920×1080` (59.6s) | Public | Series D — Search the Map Like a Pro |
| **07 (D1 Short)** | 2026-12-31 | `qQ0S9xuz458` | https://www.youtube.com/watch?v=qQ0S9xuz458 | `1080×1920` (49.6s) | Public | Series D — Search the Map Like a Pro (Short) |
