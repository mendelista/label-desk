"""Draws the app icon (a label with a barcode on kraft card) at the sizes the PWA needs.
Run: python3 scripts/make-icons.py   (needs Pillow)"""
from pathlib import Path
from PIL import Image, ImageDraw

out = Path(__file__).resolve().parent.parent / "icons"
out.mkdir(exist_ok=True)

def draw(size, maskable=False):
    s = size / 256
    im = Image.new("RGBA", (size, size), (0, 0, 0, 0))
    d = ImageDraw.Draw(im)
    if maskable:
        d.rectangle([0, 0, size, size], fill="#d9c7a2")
        k, o = 0.78, size * 0.11  # keep the drawing inside the safe zone
    else:
        d.rounded_rectangle([8 * s, 8 * s, 248 * s, 248 * s], radius=52 * s, fill="#d9c7a2")
        k, o = 1, 0
    f = lambda v: o + v * s * k
    d.rectangle([f(64), f(40), f(192), f(216)], fill="#ffffff")
    for i in range(14):
        w = 3 if i % 3 else 5
        d.rectangle([f(80 + i * 7), f(132), f(80 + i * 7 + w), f(180)], fill="#17140f")
    d.rectangle([f(80), f(64), f(176), f(74)], fill="#17140f")
    d.rectangle([f(80), f(84), f(144), f(92)], fill="#17140f")
    d.rectangle([f(40), f(196), f(216), f(218)], fill="#e2361d")
    return im

for n in (192, 512):
    draw(n).save(out / f"icon-{n}.png")
draw(512, maskable=True).save(out / "icon-maskable-512.png")
print("icons written to", out)
