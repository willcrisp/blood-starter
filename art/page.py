"""Cuts the renders of page.js to what is in them, and saves them for the page. The crew goes into one sheet, a column for each color."""
import sys
from pathlib import Path
from PIL import Image

out, web = Path(sys.argv[1]), Path(sys.argv[2])


def read(name):
    return Image.open(out / f"{name}.png").convert("RGBA")


def box(image):
    # Not the faintest pixels, which nobody sees.
    return image.getchannel("A").point(lambda a: 255 if a > 8 else 0).getbbox()


def save(image, name, quality=84):
    image.save(web / f"{name}.webp", quality=quality, method=6)
    print(name, image.size, (web / f"{name}.webp").stat().st_size // 1024, "KB")


for name, to in [("ship", "cinder"), ("through", "through"), ("lost", "lost"), ("title", "title")]:
    if (out / f"{name}.png").exists():
        image = read(name)
        save(image.crop(box(image)), to)

if (out / "crew-0.png").exists():
    crew = [read(f"crew-{i}") for i in range(8)]
    boxes = [box(one) for one in crew]
    all_ = (min(b[0] for b in boxes), min(b[1] for b in boxes), max(b[2] for b in boxes), max(b[3] for b in boxes))
    wide, high = all_[2] - all_[0], all_[3] - all_[1]
    sheet = Image.new("RGBA", (wide * 8, high))
    for i, one in enumerate(crew):
        sheet.paste(one.crop(all_), (i * wide, 0))
    save(sheet, "crew")

if (out / "icon.png").exists():
    # On a black plate with cut corners, because a tab can be white
    from PIL import ImageDraw

    icon, letter = Image.new("RGBA", (256, 256)), read("icon")
    ImageDraw.Draw(icon).polygon([(44, 0), (255, 0), (255, 211), (211, 255), (0, 255), (0, 44)], "#0d0e11")
    letter = letter.crop(box(letter))
    letter.thumbnail((212, 212))
    icon.alpha_composite(letter, ((256 - letter.width) // 2, (256 - letter.height) // 2))
    icon.quantize(128).save(web / "icon.png", optimize=True)
