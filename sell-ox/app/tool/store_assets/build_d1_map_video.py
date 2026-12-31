#!/usr/bin/env python3
"""Episode D1: "Search the map like a pro", from real screen recordings.

Outputs a 16:9 episode (1920x1080) and a 9:16 Short (1080x1920).

    # once, from raw `screenrecord` clips + tap logs (<clip>.mp4 / <clip>.log):
    python3 app/tool/store_assets/build_d1_map_video.py --prepare RAW_DIR
    # any time afterwards:
    python3 app/tool/store_assets/build_d1_map_video.py

`--prepare` draws the tap markers and permanently covers the keyboard suggestion
strip (it can show the phone owner's number) and their older searches, so only cleaned clips are stored.
"""

from __future__ import annotations

import argparse
import html
import subprocess
import tempfile
from concurrent.futures import ThreadPoolExecutor
from dataclasses import dataclass
from pathlib import Path

from PIL import Image, ImageChops, ImageDraw, ImageStat

import build_wave1_videos as base

CLIPS_DIR = base.RAW_DIR / "d1"
FPS = 30
XFADE = 0.2
SRC_W, SRC_H, CROP_TOP = 1080, 2400, 96
CONTENT_H = SRC_H - CROP_TOP
LENS_SRC_H = 560


# --------------------------------------------------------------------------
# Step 1: clean the raw recordings
# --------------------------------------------------------------------------
# name -> (raw clip, [(start, end, speed)], total seconds). Times are seconds
# from the first logged tap of that clip; the last frame is held to fill.
SEGMENTS = {
    "pan": ("A", [(-0.5, 4.1, 1.0)], 5.2),
    "mode": ("B", [(-0.6, 9.0, 1.0)], 5.2),
    "distance": ("C", [(-0.5, 9.0, 1.0)], 6.0),
    "search": ("D", [(-0.4, 0.8, 1.0), (1.75, 3.2, 0.6), (3.2, 6.8, 1.0)], 7.2),
    "on_map": ("D", [(6.3, 12.0, 1.0)], 5.2),
    "pins": ("E", [(-0.6, 9.0, 1.0)], 6.0),
    "zoom": ("G", [(-0.9, 9.0, 1.0)], 7.2),
    "list": ("H", [(0.0, 9.0, 1.0)], 5.0),
}


def _read_log(path: Path) -> list[tuple[float, list[str]]]:
    rows = [line.split() for line in path.read_text().splitlines() if line.strip()]
    t0 = int(rows[0][0])
    return [((int(r[0]) - t0) / 1000, r[1:]) for r in rows]


def _first_change(raw: Path) -> float:
    """Time of the first visible reaction, used to line taps up with the video."""
    w, h = 108, 240
    data = subprocess.run(
        [base.FFMPEG_BIN, "-v", "error", "-i", str(raw), "-vf",
         f"fps={FPS},scale={w}:{h},format=gray", "-f", "rawvideo", "-"],
        check=True, stdout=subprocess.PIPE,
    ).stdout
    n = w * h
    prev = None
    for i in range(len(data) // n):
        cur = Image.frombytes("L", (w, h), data[i * n:(i + 1) * n]).crop((0, 12, w, h))
        if prev and ImageStat.Stat(ImageChops.difference(cur, prev)).mean[0] > 0.25:
            return i / FPS
        prev = cur
    return 0.0


def _draw_touch(img: Image.Image, t: float, events) -> None:
    draw = ImageDraw.Draw(img, "RGBA")
    for at, ev in events:
        if ev[0] == "t" and -0.25 <= t - at <= 0.45:
            x, y, p = int(ev[1]), int(ev[2]), (t - at + 0.25) / 0.70
            r = 34 + 62 * p
            a = int(255 * (1 - p) ** 0.7)
            draw.ellipse((x - r, y - r, x + r, y + r), fill=(251, 191, 36, a // 3),
                         outline=(251, 191, 36, a), width=9)
            draw.ellipse((x - 24, y - 24, x + 24, y + 24), fill=(255, 255, 255, a))
        elif ev[0] == "s":
            dur = int(ev[5]) / 1000
            if -0.15 <= t - at <= dur + 0.15:
                p = min(1.0, max(0.0, (t - at) / dur))
                x = int(ev[1]) + (int(ev[3]) - int(ev[1])) * p
                y = int(ev[2]) + (int(ev[4]) - int(ev[2])) * p
                draw.ellipse((x - 46, y - 46, x + 46, y + 46), fill=(251, 191, 36, 95),
                             outline=(251, 191, 36, 255), width=8)
                draw.ellipse((x - 22, y - 22, x + 22, y + 22), fill=(255, 255, 255, 235))


def prepare(raw_dir: Path, only: str | None = None) -> None:
    CLIPS_DIR.mkdir(parents=True, exist_ok=True)

    def one(item) -> str:
        name, (raw_name, segs, total) = item
        raw = raw_dir / f"{raw_name}.mp4"
        events = _read_log(raw_dir / f"{raw_name}.log")
        # The app reacts roughly 0.1 s after a tap is sent.
        offset = _first_change(raw) - 0.1
        dec = subprocess.Popen(
            [base.FFMPEG_BIN, "-v", "error", "-i", str(raw), "-vf",
             f"fps={FPS},scale={SRC_W}:{SRC_H}", "-pix_fmt", "rgb24", "-f", "rawvideo", "-"],
            stdout=subprocess.PIPE,
        )
        times: list[float] = []
        for start, end, speed in segs:
            n = int((end - start) / speed * FPS)
            times += [start + i * speed / FPS for i in range(n)]
        times = times[: int(total * FPS)]
        enc = subprocess.Popen(
            [base.FFMPEG_BIN, "-v", "error", "-y", "-f", "rawvideo", "-pix_fmt", "rgb24",
             "-s", f"{SRC_W}x{CONTENT_H}", "-r", str(FPS), "-i", "-", "-c:v", "libx264",
             "-crf", "17", "-preset", "veryfast", "-pix_fmt", "yuv420p",
             str(CLIPS_DIR / f"{name}.mp4")],
            stdin=subprocess.PIPE,
        )
        # Optional screenshot of the settled screen: screenrecord stops at the last
        # change, so late-loading pins can be missing from the final frame.
        tail_png = raw_dir / f"{raw_name}_tail.png"
        tail = Image.open(tail_png).convert("RGB") if tail_png.exists() else None
        tail_at = events[-1][0] + 0.9
        size, idx, buf, safe = SRC_W * SRC_H * 3, -1, b"", None
        for i in range(int(total * FPS)):
            t = times[min(i, len(times) - 1)]
            want = max(0, int(round((t + offset) * FPS)))
            while idx < want:
                nxt = dec.stdout.read(size)
                if len(nxt) < size:
                    idx = 10**9
                    break
                buf, idx = nxt, idx + 1
            img = Image.frombytes("RGB", (SRC_W, SRC_H), buf)
            if raw_name == "D":
                img = safe = _hide_suggestions(img, safe)
                img = _hide_recent_searches(img.copy())
            if tail and segs[0][0] + i / FPS > tail_at:
                img = tail.copy()
            if raw_name == "G":
                _hide_demo_area_label(img)
            _draw_touch(img, t, events)
            enc.stdin.write(img.crop((0, CROP_TOP, SRC_W, SRC_H)).tobytes())
        enc.stdin.close()
        dec.stdout.close()
        dec.kill()
        if enc.wait() != 0:
            raise RuntimeError(f"encode failed: {name}")
        return f"{name}: offset {offset:.2f}s"

    with ThreadPoolExecutor(4) as pool:
        for line in pool.map(one, [i for i in SEGMENTS.items() if only in (None, i[0])]):
            print("  [clip]", line)


KEYBOARD_BG, APP_BG = (27, 31, 35), (16, 22, 39)


def _near(img: Image.Image, xy: tuple[int, int], rgb: tuple[int, int, int]) -> bool:
    return all(abs(a - b) <= 6 for a, b in zip(img.getpixel(xy), rgb))


def _hide_suggestions(img: Image.Image, last_safe: Image.Image | None) -> Image.Image:
    """Cover the keyboard suggestion strip; skip frames where the keyboard slides."""
    if _near(img, (20, 1640), KEYBOARD_BG):
        ImageDraw.Draw(img).rectangle((0, 1602, SRC_W, 1726), fill=KEYBOARD_BG)
        return img
    if _near(img, (540, 2390), APP_BG) or last_safe is None:
        return img
    return last_safe


def _hide_demo_area_label(img: Image.Image) -> None:
    """The demo plot's outline is drawn too large, so its "27.1 ct" label is wrong."""
    r, g, b = img.getpixel((496, 1072))
    if r < 60 and 70 < g < 130 and b < 110:
        ImageDraw.Draw(img).rectangle((484, 1053, 597, 1090), fill=img.getpixel((478, 1072)))
        # The label overlapped the outline's top edge: draw that line again.
        ImageDraw.Draw(img).rectangle((500, 1085, 580, 1091), fill=img.getpixel((502, 1110)))


def _hide_recent_searches(img: Image.Image) -> Image.Image:
    """Cover the owner's older searches (rows 2 and 3), also while the list slides."""
    # The green "Clear all" text marks the list and how far it has moved.
    if any(sum(img.getpixel((x, 440))) > 150 for x in (8, 540, 1072)):
        return img  # the light map, not the dark search screen
    x0, y0 = 868, 440
    box = img.crop((x0, y0, 1030, 800))
    rows = [i // box.width for i, (r, g, b) in enumerate(box.getdata())
            if g > 50 and g - r > 25 and g - b > 8]
    if rows:
        shift = y0 + rows[0] - 476
        ImageDraw.Draw(img).rectangle((0, 690 + shift, SRC_W, 966 + shift),
                                      fill=img.getpixel((6, 690 + shift)))
    return img


# --------------------------------------------------------------------------
# Step 2: scenes
# --------------------------------------------------------------------------
INDIGO = ("linear-gradient(135deg,#0F172A 0%,#312E81 55%,#4F46E5 100%)", "rgba(129,140,248,.36)")
EMERALD = ("linear-gradient(135deg,#022C22 0%,#065F46 55%,#0D9488 100%)", "rgba(52,211,153,.32)")


@dataclass(frozen=True)
class Scene:
    slug: str
    seconds: float
    eyebrow: str
    headline: str
    sub: str
    theme: tuple[str, str]
    clip: str = ""
    # (time from which it applies, top edge in recording pixels)
    lens: tuple[tuple[float, int], ...] = ()
    in_short: bool = True


SCENES = [
    Scene("01_hook", 4.6, "Sell-Ox map guide", "Find local deals on the map like a pro",
          "Seven quick moves, shown on the real app.", INDIGO, "on_map"),
    Scene("02_pan", 5.2, "1 · Move the map", "Drag. Stop. It searches for you.",
          "Pause for a moment and listings for the new area load by themselves.",
          INDIGO, "pan", ((0, 420),)),
    Scene("03_mode", 5.2, "2 · Pick a mode", "See only what you came for",
          "Tap the top-left button and choose from 10 modes, like Real Estate or Motors.",
          INDIGO, "mode", ((0, 110), (0.75, 330), (2.7, 420))),
    Scene("04_distance", 6.0, "3 · Set your distance", "Choose how far to look",
          "Tap Distance, pick 10 km, then Apply. The map zooms to fit your circle.",
          EMERALD, "distance", ((0, 300), (0.7, 1450), (3.4, 780))),
    Scene("05_search", 7.2, "4 · Search in plain words", "Type it the way you’d say it",
          "“plot under 60L” becomes a category and a price limit automatically.",
          EMERALD, "search", ((0, 110),)),
    Scene("06_on_map", 5.2, "5 · View on Map", "Only the matches stay",
          "One tap takes your results back to the map: here, 6 pins become 4.",
          EMERALD, "on_map", ((0, 110), (0.75, 780))),
    Scene("07_pins", 6.0, "6 · Tap pins, swipe cards", "Map and cards move together",
          "Tap a price pin to select it, or swipe the cards and watch the map follow.",
          EMERALD, "pins", ((0, 800), (2.3, 1720))),
    Scene("08_zoom", 7.2, "7 · Zoom to Plot", "Street level, and back again",
          "Tap the button above the card to jump in. Zoom Back returns to your view.",
          EMERALD, "zoom", ((0, 1330), (1.35, 860), (4.0, 1330), (4.95, 860))),
    Scene("09_list", 5.0, "Bonus · List View", "Same search, side by side",
          "Prefer a list? Your search and filters come with you.",
          EMERALD, "list", ((0, 480),), in_short=False),
    Scene("10_recap", 5.4, "Save this", "Map search in 7 moves", "", INDIGO, in_short=False),
    Scene("11_outro", 4.6, "Try it near you", "Sell-Ox: AI Marketplace",
          "Search the map. Deal direct. 0% commission.", INDIGO),
]
RECAP = ["Move the map", "Pick a mode", "Set your distance", "Search in plain words",
         "View on Map", "Tap pins, swipe cards", "Zoom to Plot"]


@dataclass(frozen=True)
class Layout:
    key: str
    w: int
    h: int
    phone: tuple[int, int, int, int]  # screen x, y, w, h
    lens: tuple[int, int, int, int] | None


def _phone(x: int, y: int, w: int) -> tuple[int, int, int, int]:
    return x, y, w, round(w * CONTENT_H / SRC_W / 2) * 2


WIDE = Layout("wide", 1920, 1080, _phone(1372, 62, 448), (112, 472, 1080, 560))
TALL = Layout("tall", 1080, 1920, _phone(208, 470, 664), None)
RADIUS = 38


def _page(sc: Scene, lay: Layout) -> str:
    grad, glow = sc.theme
    tall = lay.key == "tall"
    icon = base._img_to_data_uri(base.ICON_PATH)
    frames = ""
    if sc.clip:
        x, y, w, h = lay.phone
        frames += (f'<div class="phone" style="left:{x-13}px;top:{y-13}px;'
                   f'width:{w+26}px;height:{h+26}px"></div>')
    if sc.lens and lay.lens:
        x, y, w, h = lay.lens
        frames += (f'<div class="lens" style="left:{x-5}px;top:{y-5}px;'
                   f'width:{w+10}px;height:{h+10}px"></div>')
    e = html.escape
    if not sc.clip:
        extra = ""
        if sc.slug.endswith("recap"):
            items = "".join(f"<li><b>{i}</b>{e(t)}</li>" for i, t in enumerate(RECAP, 1))
            extra = f"<ol>{items}</ol>"
        else:
            extra = ('<div class="cta"><span>Get it on Google Play</span>'
                     '<span>onwaymarket.in</span></div>')
        logo = f'<img class="logo" src="{icon}">' if sc.slug.endswith("outro") else ""
        body = (f'<div class="center">{logo}<div class="eye">{e(sc.eyebrow)}</div>'
                f'<h1>{e(sc.headline)}</h1>' + (f"<p>{e(sc.sub)}</p>" if sc.sub else "")
                + extra + "</div>")
    else:
        hook = " hook" if not sc.lens else ""
        logo = f'<img class="logo" src="{icon}">' if hook and not tall else ""
        body = (f'<div class="copy{hook}">{logo}<div class="eye">{e(sc.eyebrow)}</div>'
                f'<h1>{e(sc.headline)}</h1><p>{e(sc.sub)}</p></div>')
    if tall:
        css = """
        .copy{left:64px;right:64px;top:84px;text-align:center}
        h1{font-size:74px} p{font-size:34px} .eye{font-size:30px}
        .center{padding:0 80px} .center h1{font-size:92px} .center p{font-size:42px}
        .cta{flex-direction:column} .cta span{font-size:40px}"""
    else:
        css = """
        .copy{left:112px;width:1120px;top:84px} .copy.hook{top:270px}
        h1{font-size:78px} .hook h1{font-size:108px} p{font-size:34px;max-width:960px}
        .eye{font-size:28px} .center{padding:0 200px} .center h1{font-size:96px}
        .center p{font-size:40px;max-width:none}"""
    return f"""<!doctype html><meta charset=utf-8><style>
    *{{box-sizing:border-box;margin:0;padding:0}}
    body{{width:{lay.w}px;height:{lay.h}px;overflow:hidden;position:relative;color:#fff;
      background:{grad};font-family:Inter,'Noto Sans',system-ui,sans-serif}}
    .glow{{position:absolute;width:1100px;height:1100px;border-radius:50%;right:-160px;top:0;
      background:radial-gradient(circle,{glow},transparent 70%)}}
    .copy{{position:absolute}} .eye{{font-weight:700;color:#FCD34D;margin-bottom:18px}}
    h1{{font-weight:800;line-height:1.07;letter-spacing:-1.6px;margin-bottom:20px;text-wrap:balance}}
    p{{font-weight:500;line-height:1.38;color:#E2E8F0;text-wrap:balance}}
    .logo{{width:112px;height:112px;border-radius:28px;margin-bottom:32px;display:block}}
    .phone{{position:absolute;border-radius:51px;background:#09090B;
      box-shadow:0 34px 80px rgba(0,0,0,.5),0 0 0 2px rgba(255,255,255,.25)}}
    .lens{{position:absolute;border-radius:33px;background:#FCD34D;box-shadow:0 24px 56px rgba(0,0,0,.42)}}
    .center{{position:absolute;inset:0;display:flex;flex-direction:column;align-items:center;
      justify-content:center;text-align:center}}
    .cta{{display:flex;gap:24px;margin-top:48px}}
    .cta span{{background:#fff;color:#1E1B4B;font-weight:800;font-size:36px;padding:22px 42px;border-radius:20px}}
    ol{{list-style:none;display:grid;grid-template-columns:auto auto;gap:26px 90px;margin-top:36px;text-align:left}}
    li{{font-size:42px;font-weight:600;display:flex;align-items:center;gap:22px}}
    li b{{width:64px;height:64px;border-radius:18px;background:#FCD34D;color:#1E1B4B;display:grid;place-items:center}}
    {css}</style><div class=glow></div>{frames}{body}"""


def _render_page(doc: str, lay: Layout, out: Path) -> None:
    src = out.with_suffix(".html")
    src.write_text(doc, encoding="utf-8")
    with tempfile.TemporaryDirectory() as profile:
        subprocess.run(
            [base.CHROME_BIN, "--headless=new", "--disable-gpu", "--no-sandbox",
             "--hide-scrollbars", f"--user-data-dir={profile}",
             f"--window-size={lay.w},{lay.h}", f"--screenshot={out}", src.as_uri()],
            check=True, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL,
        )


def _mask(w: int, h: int, radius: int, out: Path) -> Path:
    big = Image.new("L", (w * 2, h * 2), 0)
    ImageDraw.Draw(big).rounded_rectangle((0, 0, w * 2 - 1, h * 2 - 1), radius * 2, fill=255)
    big.resize((w, h), Image.LANCZOS).save(out)
    return out


def _render_scene(sc: Scene, lay: Layout, work: Path) -> Path:
    page = work / f"{lay.key}_{sc.slug}.png"
    _render_page(_page(sc, lay), lay, page)
    out = work / f"{lay.key}_{sc.slug}.mp4"
    cmd = [base.FFMPEG_BIN, "-v", "error", "-y", "-loop", "1", "-r", str(FPS), "-i", str(page)]
    if sc.clip:
        x, y, w, h = lay.phone
        cmd += ["-i", str(CLIPS_DIR / f"{sc.clip}.mp4"), "-loop", "1", "-r", str(FPS),
                "-i", str(_mask(w, h, RADIUS, work / f"{lay.key}_{sc.slug}_m.png"))]
        lens = lay.lens if sc.lens else None
        fc = "[1:v]split[a][b];" if lens else "[1:v]null[a];"
        fc += (f"[a]scale={w}:{h}:flags=lanczos,format=yuva420p[p];[2:v]format=gray[pm];"
               f"[p][pm]alphamerge[pp];[0:v][pp]overlay={x}:{y}:eof_action=repeat[base]")
        last = "base"
        if lens:
            lx, ly, lw, lh = lens
            cmd += ["-loop", "1", "-r", str(FPS), "-i",
                    str(_mask(lw, lh, 28, work / f"{lay.key}_{sc.slug}_l.png"))]
            expr = str(sc.lens[0][1] - CROP_TOP)
            for at, top in sc.lens[1:]:
                expr = f"if(lt(t,{at}),{expr},{top - CROP_TOP})"
            fc += (f";[b]crop={SRC_W}:{LENS_SRC_H}:0:'{expr}',scale={lw}:{lh}:flags=lanczos,"
                   f"format=yuva420p[l];[3:v]format=gray[lm];[l][lm]alphamerge[ll];"
                   f"[base][ll]overlay={lx}:{ly}:eof_action=repeat[v]")
            last = "v"
        cmd += ["-filter_complex", fc, "-map", f"[{last}]"]
    cmd += ["-t", str(sc.seconds), "-r", str(FPS), "-c:v", "libx264", "-crf", "12",
            "-preset", "ultrafast", "-pix_fmt", "yuv420p", str(out)]
    subprocess.run(cmd, check=True)
    return out


def _join(scenes: list[Scene], parts: list[Path], track: Path, out: Path) -> None:
    fc, prev, at = [], "0:v", 0.0
    for i in range(1, len(parts)):
        at += scenes[i - 1].seconds - XFADE
        fc.append(f"[{prev}][{i}:v]xfade=transition=fade:duration={XFADE}:offset={at:.3f}[x{i}]")
        prev = f"x{i}"
    cmd = [base.FFMPEG_BIN, "-v", "error", "-y"]
    for p in parts:
        cmd += ["-i", str(p)]
    cmd += ["-i", str(track), "-filter_complex", ";".join(fc), "-map", f"[{prev}]",
            "-map", f"{len(parts)}:a", "-shortest", "-c:v", "libx264", "-profile:v", "high",
            "-crf", "18", "-preset", "medium", "-pix_fmt", "yuv420p", "-r", str(FPS),
            "-c:a", "aac", "-b:a", "192k", "-ar", "48000", "-movflags", "+faststart", str(out)]
    subprocess.run(cmd, check=True)


def build(lay: Layout, scenes: list[Scene], filename: str) -> None:
    base.RENDERS_DIR.mkdir(parents=True, exist_ok=True)
    total = sum(s.seconds for s in scenes) - XFADE * (len(scenes) - 1)
    with tempfile.TemporaryDirectory() as tmp:
        work = Path(tmp)
        track = work / "track.wav"
        with ThreadPoolExecutor(3) as pool:
            music = pool.submit(base.synthesize_track, track, total, 1)
            parts = list(pool.map(lambda s: _render_scene(s, lay, work), scenes))
            music.result()
        _join(scenes, parts, track, base.RENDERS_DIR / filename)
    print(f"  [DONE] {filename} ({total:.1f}s)")


def main() -> None:
    ap = argparse.ArgumentParser()
    ap.add_argument("--prepare", type=Path, metavar="RAW_DIR")
    ap.add_argument("--clip", choices=SEGMENTS, help="with --prepare: just this clip")
    ap.add_argument("--only", choices=("wide", "tall"))
    args = ap.parse_args()
    if args.prepare:
        prepare(args.prepare, args.clip)
        return
    if args.only != "tall":
        build(WIDE, SCENES, "D1_map_search_like_a_pro.mp4")
    if args.only != "wide":
        build(TALL, [s for s in SCENES if s.in_short], "D1_map_search_like_a_pro_short.mp4")


if __name__ == "__main__":
    main()
