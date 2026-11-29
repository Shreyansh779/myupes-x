"""Generate the "Today" app icon, splash and Android variants.

Design matches the app: flat butter ground, a white tile with a thick ink
outline and a hard offset shadow, and a bold ink "T". No gradients.
Run:  python scripts/make-icon.py
"""
from pathlib import Path

from PIL import Image, ImageDraw, ImageFont

OUT = Path(__file__).resolve().parent.parent / "assets" / "images"
BUTTER = (255, 230, 143)   # #FFE68F
INK = (17, 17, 17)         # #111111
WHITE = (255, 255, 255)
FONT = "C:/Windows/Fonts/seguibl.ttf"  # Segoe UI Black


def mark(size: int, bg=None) -> Image.Image:
    """The tile-with-T mark, centred on a `size` square (transparent unless bg)."""
    img = Image.new("RGBA", (size, size), bg + (255,) if bg else (0, 0, 0, 0))
    d = ImageDraw.Draw(img)
    s = size / 1024
    tile, shadow, border, radius = 600 * s, 34 * s, 30 * s, 120 * s
    x0 = (size - tile) / 2 - shadow / 2
    y0 = (size - tile) / 2 - shadow / 2
    # hard offset shadow, then the tile with an ink outline
    d.rounded_rectangle([x0 + shadow, y0 + shadow, x0 + shadow + tile, y0 + shadow + tile], radius, fill=INK)
    d.rounded_rectangle([x0, y0, x0 + tile, y0 + tile], radius, fill=WHITE, outline=INK, width=round(border))
    # the T, optically centred in the tile
    font = ImageFont.truetype(FONT, round(470 * s))
    l, t, r, b = d.textbbox((0, 0), "T", font=font)
    tx = x0 + (tile - (r - l)) / 2 - l
    ty = y0 + (tile - (b - t)) / 2 - t + 6 * s
    d.text((tx, ty), "T", font=font, fill=INK)
    return img


def main() -> None:
    OUT.mkdir(parents=True, exist_ok=True)
    # iOS icon: opaque 1024 (iOS masks the corners itself)
    mark(1024, BUTTER).convert("RGB").save(OUT / "icon.png")
    # splash: the mark alone; the splash background colour comes from app.json
    mark(600).save(OUT / "splash-icon.png")
    # Android adaptive: foreground inside the safe zone, solid background, monochrome T
    fg = Image.new("RGBA", (432, 432), (0, 0, 0, 0))
    fg.paste(mark(300), (66, 66), mark(300))
    fg.save(OUT / "android-icon-foreground.png")
    Image.new("RGB", (432, 432), BUTTER).save(OUT / "android-icon-background.png")
    mono = Image.new("RGBA", (432, 432), (0, 0, 0, 0))
    md = ImageDraw.Draw(mono)
    font = ImageFont.truetype(FONT, 200)
    l, t, r, b = md.textbbox((0, 0), "T", font=font)
    md.text(((432 - (r - l)) / 2 - l, (432 - (b - t)) / 2 - t), "T", font=font, fill=(255, 255, 255, 255))
    mono.save(OUT / "android-icon-monochrome.png")
    mark(196, BUTTER).convert("RGB").resize((48, 48), Image.LANCZOS).save(OUT / "favicon.png")
    print("icons written to", OUT)


if __name__ == "__main__":
    main()
