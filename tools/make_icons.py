# -*- coding: utf-8 -*-
"""Generate the PWA icons for Qazaqsha AI (requires Pillow)."""
import os
from PIL import Image, ImageDraw, ImageFilter

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT = os.path.join(ROOT, "public", "icons")
os.makedirs(OUT, exist_ok=True)

BASE = 1024


def gradient_square():
    grad = Image.new("RGBA", (1, BASE), (0, 0, 0, 255))
    top = (47, 134, 234)
    bottom = (11, 61, 145)
    for y in range(BASE):
        k = y / (BASE - 1)
        grad.putpixel((0, y), (
            int(top[0] + (bottom[0] - top[0]) * k),
            int(top[1] + (bottom[1] - top[1]) * k),
            int(top[2] + (bottom[2] - top[2]) * k),
            255,
        ))
    return grad.resize((BASE, BASE))


def make_master(rounded=True, bubble_scale=1.0):
    bg = gradient_square()

    # soft highlight
    glow = Image.new("RGBA", (BASE, BASE), (0, 0, 0, 0))
    gd = ImageDraw.Draw(glow)
    gd.ellipse((-260, -360, 620, 380), fill=(255, 255, 255, 46))
    gd.ellipse((660, 620, 1260, 1220), fill=(255, 214, 140, 26))
    glow = glow.filter(ImageFilter.GaussianBlur(120))
    bg = Image.alpha_composite(bg, glow)

    def sx(x):
        return 512 + (x - 512) * bubble_scale

    def sy(y):
        return 512 + (y - 512) * bubble_scale

    # speech bubble shadow + body
    shadow = Image.new("RGBA", (BASE, BASE), (0, 0, 0, 0))
    sd = ImageDraw.Draw(shadow)
    sx0, sy0, sx1, sy1 = sx(212), sy(270), sx(812), sy(700)
    rad = int(170 * bubble_scale)
    sd.rounded_rectangle((sx0, sy0, sx1, sy1), radius=rad, fill=(4, 28, 80, 110))
    sd.polygon([(sx(300), sy(640)), (sx(300), sy(850)), (sx(520), sy(680))], fill=(4, 28, 80, 110))
    shadow = shadow.filter(ImageFilter.GaussianBlur(26))
    bg = Image.alpha_composite(bg, shadow)

    fg = Image.new("RGBA", (BASE, BASE), (0, 0, 0, 0))
    fd = ImageDraw.Draw(fg)
    fd.rounded_rectangle((sx0, sy0, sx1, sy1), radius=rad, fill=(255, 255, 255, 255))
    fd.polygon([(sx(300), sy(630)), (sx(300), sy(850)), (sx(540), sy(680))], fill=(255, 255, 255, 255))
    bg = Image.alpha_composite(bg, fg)

    # three dots
    dots = Image.new("RGBA", (BASE, BASE), (0, 0, 0, 0))
    dd = ImageDraw.Draw(dots)
    dr = int(38 * bubble_scale)
    for cx in (378, 512, 646):
        x, y = sx(cx), sy(487)
        dd.ellipse((x - dr, y - dr, x + dr, y + dr), fill=(26, 102, 214, 255))
    bg = Image.alpha_composite(bg, dots)

    if rounded:
        mask = Image.new("L", (BASE, BASE), 0)
        md = ImageDraw.Draw(mask)
        md.rounded_rectangle((0, 0, BASE - 1, BASE - 1), radius=int(BASE * 0.225), fill=255)
        out = Image.new("RGBA", (BASE, BASE), (0, 0, 0, 0))
        out.paste(bg, (0, 0), mask)
        bg = out

    return bg


def save(master, name, size):
    img = master.resize((size, size), Image.LANCZOS)
    path = os.path.join(OUT, name)
    img.save(path, "PNG", optimize=True)
    print("wrote", path)


def main():
    normal = make_master(rounded=True, bubble_scale=1.0)
    square = make_master(rounded=False, bubble_scale=1.0)
    maskable = make_master(rounded=False, bubble_scale=0.8)

    save(normal, "icon-192.png", 192)
    save(normal, "icon-512.png", 512)
    save(maskable, "icon-maskable-512.png", 512)
    save(square, "apple-touch-icon.png", 180)
    save(normal, "favicon-32.png", 32)
    save(normal, "favicon-64.png", 64)


if __name__ == "__main__":
    main()
