"""Draws the logobrand logo (four different shapes in one wall) and renders it to PNG files in assets/.

Who calls it: nobody, it is a maintainer tool. Run it only when the logo changes.
How to run:   pip install pillow
              python scripts/make-logo.py
Font:         Inter Display Bold (OFL). Set the LOGOBRAND_FONT environment variable to the path of InterDisplay-Bold.otf
              (or any bold sans font) if the default path below does not exist on your machine.
Output:       assets/logo.png, logo-transparent.png, icon.png, icon-transparent.png, social-preview.png (1280x640),
              favicon-512.png, favicon-180.png, favicon-64.png, favicon-32.png.
All shapes are plain geometry drawn here, so nothing is copied from another brand.
"""
import math
import os
import sys
from pathlib import Path
from PIL import Image, ImageDraw, ImageFont

SS = 4  # supersampling factor for smooth edges
FONT = os.environ.get("LOGOBRAND_FONT", "/usr/share/fonts/opentype/inter/InterDisplay-Bold.otf")
# assets/ sits next to scripts/, so the script works from any folder.
OUT = str(Path(__file__).resolve().parent.parent / "assets") + os.sep
W = (255, 255, 255, 255)


def rpoly(d, pts, r, fill):
    """Polygon with rounded corners: shrink toward the centroid, then stroke with a round join."""
    cx = sum(p[0] for p in pts) / len(pts)
    cy = sum(p[1] for p in pts) / len(pts)
    ins = []
    for x, y in pts:
        dx, dy = x - cx, y - cy
        n = math.hypot(dx, dy)
        k = max(0, n - r * 1.6) / n
        ins.append((cx + dx * k, cy + dy * k))
    d.polygon(ins, fill=fill)
    d.line(ins + [ins[0], ins[1]], fill=fill, width=int(2 * r), joint="curve")
    for x, y in ins:
        d.ellipse((x - r, y - r, x + r, y + r), fill=fill)


def mark(d, x, y, s):
    """Circle, rounded square, triangle and diamond in a 2x2 wall inside an s x s box at (x, y).
    The triangle and diamond are drawn a bit larger: pointed shapes look lighter than round ones."""
    t = s * 0.44
    g = s - 2 * t
    x1, y1 = x + t + g, y + t + g
    d.ellipse((x, y, x + t, y + t), fill=W)
    d.rounded_rectangle((x1, y, x1 + t, y + t), radius=t * 0.22, fill=W)
    ex = t * 0.06  # triangle grows sideways and downward a little
    rpoly(d, [(x + t / 2, y1 - t * 0.04), (x + t + ex, y1 + t + ex * 0.4), (x - ex, y1 + t + ex * 0.4)], t * 0.07, W)
    c = t * 0.56  # diamond half-diagonal (a bit more than half the cell)
    cx, cy = x1 + t / 2, y1 + t / 2
    rpoly(d, [(cx, cy - c), (cx + c, cy), (cx, cy + c), (cx - c, cy)], t * 0.07, W)


def canvas(w, h, bg):
    return Image.new("RGBA", (w * SS, h * SS), (0, 0, 0, 255) if bg else (0, 0, 0, 0))


def save(img, path, w, h):
    img.resize((w, h), Image.LANCZOS).save(path)


def make_icon(path, side, bg=True, pad=0.5):
    img = canvas(side, side, bg)
    s = side * SS
    m = int(s * pad)
    mark(ImageDraw.Draw(img), (s - m) // 2, (s - m) // 2, m)
    save(img, path, side, side)


def make_wordmark(path, width, height, bg=True, mark_ratio=0.40):
    img = canvas(width, height, bg)
    d = ImageDraw.Draw(img)
    w, h = width * SS, height * SS
    font = ImageFont.truetype(FONT, int(h * 0.30))
    text = "logobrand"
    track = -0.02 * font.size  # tighter letters, like the docs headings
    widths = [font.getlength(ch) for ch in text]
    tw = sum(widths) + track * (len(text) - 1)
    m, gap = int(h * mark_ratio), int(h * 0.08)
    x0 = (w - (m + gap + tw)) / 2
    mark(d, x0, (h - m) / 2, m)
    bb = d.textbbox((0, 0), text, font=font)
    ty = (h - (bb[3] - bb[1])) / 2 - bb[1]
    x = x0 + m + gap
    for ch, cw in zip(text, widths):
        d.text((x, ty), ch, font=font, fill=W)
        x += cw + track
    save(img, path, width, height)


if __name__ == "__main__":
    if not os.path.exists(FONT):
        sys.exit(f"Font not found: {FONT}. Set LOGOBRAND_FONT to a bold sans font file.")
    os.makedirs(OUT, exist_ok=True)
    make_wordmark(OUT + "logo.png", 2400, 1000)
    make_wordmark(OUT + "logo-transparent.png", 2400, 1000, bg=False)
    make_icon(OUT + "icon.png", 1024)
    make_icon(OUT + "icon-transparent.png", 1024, bg=False, pad=0.8)
    # Social preview: the wordmark scaled to 72% of the width, centered, so it keeps clear margins.
    big = Image.open(OUT + "logo.png").convert("RGB")
    art = big.crop((260, 0, 2140, 1000))
    scale = 1280 * 0.72 / art.width
    art = art.resize((int(art.width * scale), int(art.height * scale)), Image.LANCZOS)
    card = Image.new("RGB", (1280, 640), (0, 0, 0))
    card.paste(art, ((1280 - art.width) // 2, (640 - art.height) // 2))
    card.save(OUT + "social-preview.png")
    for n in (512, 180, 64, 32):
        make_icon(OUT + f"favicon-{n}.png", n, pad=0.62)
    print("ok")
