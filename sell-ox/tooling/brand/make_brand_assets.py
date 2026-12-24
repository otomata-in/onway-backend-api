#!/usr/bin/env python3
"""Generates Sell-Ox logo, launcher icon and splash assets from the logo concept.

Usage: python3 tooling/brand/make_brand_assets.py [source.png [left top right bottom]]
The box is the square around the three-handshake mark on a flat dark background.
"""
import sys
from pathlib import Path

from PIL import Image, ImageChops, ImageDraw, ImageFilter, ImageFont

ROOT = Path(__file__).resolve().parents[2]
APP = ROOT / 'app'
RES = APP / 'android/app/src/main/res'
src = Path(sys.argv[1]) if len(sys.argv) > 1 else ROOT / 'tooling/brand/logo-concept.png'
box = tuple(map(int, sys.argv[2:6])) if len(sys.argv) > 5 else (40, 90, 260, 310)

concept = Image.open(src).convert('RGB').crop(box)
BG = concept.getpixel((2, 2))
big = concept.resize((2048, 2048), Image.LANCZOS)


def mask(rgb, low, high):
    """Soft threshold on the distance from the background colour."""
    diff = ImageChops.difference(rgb, Image.new('RGB', rgb.size, BG))
    r, g, b = diff.split()
    dist = ImageChops.lighter(ImageChops.lighter(r, g), b).filter(ImageFilter.GaussianBlur(4))
    return dist.point(lambda v: max(0, min(255, (v - low) * 255 // (high - low))))


def trimmed(colour, alpha):
    im = colour.convert('RGBA')
    im.putalpha(alpha)
    im = im.crop(alpha.getbbox())
    side = max(im.size)
    out = Image.new('RGBA', (side, side))
    out.paste(im, ((side - im.width) // 2, (side - im.height) // 2))
    return out


# Palette "Full Lavender": white and pale lavender hands on lavender violet. Source
# brightness picks the shade, so the original shading and finger lines survive.
OUT_BG = (116, 89, 217)  # #7459D9, also ic_launcher_background in colors.xml
STOPS = (  # (source luminance, colour)
    (0, (82, 54, 180)),
    (34, (95, 67, 196)),
    (55, (185, 166, 247)),
    (90, (203, 187, 251)),
    (125, (230, 221, 255)),
    (180, (247, 243, 255)),
    (255, (255, 255, 255)),
)

# Splash, in light and dark mode: lavender violet hands on white.
SPLASH_STOPS = (
    (0, (58, 35, 144)),
    (34, (71, 44, 166)),
    (55, (94, 64, 198)),
    (90, (116, 89, 217)),
    (125, (147, 121, 236)),
    (180, (173, 150, 247)),
    (255, (198, 181, 255)),
)
SPLASH_INK = (42, 23, 96)
SPLASH_ACCENT = (116, 89, 217)


def recolour(image, stops=STOPS):
    """Gradient-maps the mark onto the lavender ramp."""
    tables = [[], [], []]
    for value in range(256):
        for (x0, c0), (x1, c1) in zip(stops, stops[1:]):
            if x0 <= value <= x1:
                t = (value - x0) / (x1 - x0)
                for i in range(3):
                    tables[i].append(round(c0[i] + (c1[i] - c0[i]) * t))
                break
    grey = image.convert('L')
    return Image.merge('RGB', [grey.point(table) for table in tables])


mark = trimmed(recolour(big), mask(big, 30, 55))
splash_mark = trimmed(recolour(big, SPLASH_STOPS), mask(big, 30, 55))
# Single colour for Android themed icons: the silhouette with the finger lines cut out,
# found as pixels clearly darker than their surroundings.
grey = big.convert('L')
lines = ImageChops.subtract(grey.filter(ImageFilter.GaussianBlur(22)), grey.filter(ImageFilter.GaussianBlur(3)))
cut = lines.point(lambda v: max(0, min(255, (v - 14) * 255 // 10)))
mono = trimmed(Image.new('RGB', big.size, 'white'), ImageChops.subtract(mask(big, 30, 55), cut))


def on_canvas(art, size, scale, fill=(0, 0, 0, 0), radius=0.0, circle=False):
    """Centres `art` at `scale` of a square canvas, optionally on a shaped background."""
    s = 4 if (radius or circle) else 1
    base = Image.new('RGBA', (size * s, size * s), fill if not (radius or circle) else (0, 0, 0, 0))
    if circle:
        ImageDraw.Draw(base).ellipse((0, 0, size * s - 1, size * s - 1), fill=fill)
    elif radius:
        ImageDraw.Draw(base).rounded_rectangle((0, 0, size * s - 1, size * s - 1), size * s * radius, fill=fill)
    base = base.resize((size, size), Image.LANCZOS)
    w = round(size * scale)
    base.alpha_composite(art.resize((w, w), Image.LANCZOS), ((size - w) // 2,) * 2)
    return base


def save(im, path):
    path.parent.mkdir(parents=True, exist_ok=True)
    im.save(path, optimize=True)


def font(weight, size):
    return ImageFont.truetype(str(APP / f'assets/fonts/PlusJakartaSans-{weight}.ttf'), size)


ACCENT = (233, 225, 255)


def wordmark(width, height, ink='white', accent=ACCENT):
    """'SELL-OX' over 'SINCE 2026' between two rules, as in the concept."""
    w, h = width * 4, height * 4
    im = Image.new('RGBA', (w, h))
    d = ImageDraw.Draw(im)
    d.text((w / 2, h * 0.36), 'SELL-OX', font=font('Bold', int(h * 0.55)), fill=ink, anchor='mm')
    small = font('SemiBold', int(h * 0.19))
    text, gap = 'SINCE 2026', h * 0.06
    widths = [d.textlength(c, font=small) for c in text]
    total = sum(widths) + gap * (len(text) - 1)
    x, y = (w - total) / 2, h * 0.82
    for c, cw in zip(text, widths):
        d.text((x, y), c, font=small, fill=accent, anchor='lm')
        x += cw + gap
    for a, b in (((w - total) / 2 - h * 0.45, (w - total) / 2 - h * 0.15),
                 ((w + total) / 2 + h * 0.15, (w + total) / 2 + h * 0.45)):
        d.line((a, y, b, y), fill=accent, width=max(2, int(h * 0.018)))
    return im.resize((width, height), Image.LANCZOS)


# In-app logo (login screen), splash mark and the full lockup for marketing.
save(on_canvas(mark, 512, 0.78, OUT_BG, radius=0.22), APP / 'assets/images/sellox_logo.png')
save(on_canvas(splash_mark, 512, 1.0), APP / 'assets/images/sellox_mark.png')
lockup = Image.new('RGBA', (1024, 1024), OUT_BG)
lockup.alpha_composite(on_canvas(mark, 620, 1.0), (202, 90))
lockup.alpha_composite(wordmark(760, 250), (132, 735))
save(lockup, ROOT / 'tooling/brand/sellox-lockup.png')
save(on_canvas(mark, 1024, 1.0), ROOT / 'tooling/brand/sellox-mark.png')

# Android adaptive icon (mark stays inside the 66/108 safe zone) and native splash.
save(on_canvas(mark, 432, 0.60), RES / 'drawable-nodpi/ic_launcher_foreground.png')
save(on_canvas(mono, 432, 0.60), RES / 'drawable-nodpi/ic_launcher_monochrome.png')
save(on_canvas(splash_mark, 432, 0.60), RES / 'drawable-nodpi/splash_icon.png')
for density, factor in {'mdpi': 1, 'hdpi': 1.5, 'xhdpi': 2, 'xxhdpi': 3, 'xxxhdpi': 4}.items():
    px = int(48 * factor)
    save(on_canvas(mark, px, 0.80, OUT_BG, radius=0.2), RES / f'mipmap-{density}/ic_launcher.png')
    save(on_canvas(mark, px, 0.78, OUT_BG, circle=True), RES / f'mipmap-{density}/ic_launcher_round.png')
    branding = int(200 * factor), int(80 * factor)
    save(wordmark(*branding, SPLASH_INK, SPLASH_ACCENT), RES / f'drawable-{density}/splash_branding.png')

# iOS icons (opaque) and launch image.
for path in (APP / 'ios/Runner/Assets.xcassets/AppIcon.appiconset').glob('*.png'):
    px = Image.open(path).width
    save(on_canvas(mark, px, 0.80, OUT_BG).convert('RGB'), path)
for scale, suffix in ((1, ''), (2, '@2x'), (3, '@3x')):
    launch = APP / 'ios/Runner/Assets.xcassets/LaunchImage.imageset'
    save(on_canvas(splash_mark, 168 * scale, 1.0), launch / f'LaunchImage{suffix}.png')

# Play Store listing.
store = ROOT / 'docs/ops/play-store-listing'
save(on_canvas(mark, 512, 0.76, OUT_BG).convert('RGB'), store / 'icon-512.png')
feature = Image.new('RGBA', (1024, 500), OUT_BG)
feature.alpha_composite(on_canvas(mark, 320, 1.0), (110, 90))
feature.alpha_composite(wordmark(500, 190), (470, 155))
save(feature.convert('RGB'), store / 'feature-graphic-1024x500.png')
# Website, violet on white like the splash: tab icons (transparent, so they suit light and
# dark tabs), header logo, iPhone home screen icon and link share image.
web = ROOT / 'web/src/app'
save(on_canvas(splash_mark, 192, 1.0), web / 'icon.png')
on_canvas(splash_mark, 256, 1.0).save(web / 'favicon.ico', sizes=[(16, 16), (32, 32), (48, 48)])
save(on_canvas(splash_mark, 120, 1.0), ROOT / 'web/public/sellox-mark.png')
save(on_canvas(splash_mark, 180, 0.80, (255, 255, 255)).convert('RGB'), web / 'apple-icon.png')
share = Image.new('RGBA', (1200, 630), 'white')
share.alpha_composite(on_canvas(splash_mark, 400, 1.0), (90, 115))
d = ImageDraw.Draw(share)
d.text((560, 235), 'Sell-Ox', font=font('Bold', 124), fill=SPLASH_INK, anchor='lm')
d.text((564, 345), 'Buy and sell near you, on the map', font=font('SemiBold', 34), fill=SPLASH_INK, anchor='lm')
d.text((564, 405), 'Kerala and South India', font=font('SemiBold', 30), fill=SPLASH_ACCENT, anchor='lm')
save(share.convert('RGB'), web / 'opengraph-image.png')
print('background', '#%02X%02X%02X' % OUT_BG)
