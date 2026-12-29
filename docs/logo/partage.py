"""L'image montrée quand on reçoit le lien de BagaGang (WhatsApp, Messages, réseaux) : nom, phrase, voyageurs.

    python3 -I docs/logo/partage.py      -> public/app/partage.jpg (1200 × 630, lue par `scripts/web-app.mjs`)
"""
import math
from pathlib import Path

from PIL import Image, ImageDraw, ImageFont

ROOT = Path(__file__).resolve().parents[2]
FONT = ROOT / 'node_modules' / '@expo-google-fonts' / 'fredoka' / '700Bold' / 'Fredoka_700Bold.ttf'
CREAM, LAGOON, SUN, CORAL, INK = '#FEF3E7', '#0A7E8C', '#FFC94A', '#F2603F', '#2B2118'
SIZE, SCALE = (1200, 630), 2
W, H = SIZE[0] * SCALE, SIZE[1] * SCALE


def font(size):
    return ImageFont.truetype(str(FONT), size * SCALE)


def rays(draw, centre, colour, count=18):
    """Les rayons de nos écrans (`Rays`), depuis le milieu des voyageurs."""
    reach = 2 * W
    for index in range(count):
        a, b = (2 * math.pi * (index + shift) / count for shift in (0, 0.5))
        draw.polygon([centre, *((centre[0] + reach * math.cos(angle), centre[1] + reach * math.sin(angle)) for angle in (a, b))], fill=colour)


image = Image.new('RGB', (W, H), SUN)
draw = ImageDraw.Draw(image)
rays(draw, (round(W * 0.73), round(H * 0.5)), '#FFD873')

# Le nom reste sur du crème : une grande carte arrondie, à gauche.
draw.rounded_rectangle((44 * SCALE, 60 * SCALE, 600 * SCALE, 570 * SCALE), 44 * SCALE, fill='#E9B02F')
draw.rounded_rectangle((44 * SCALE, 52 * SCALE, 600 * SCALE, 562 * SCALE), 44 * SCALE, fill=CREAM)
middle = 322 * SCALE
big = font(150)
for y, parts in ((84, (('Bag', LAGOON), ('a', SUN))), (212, (('Gang', CORAL),))):
    left = middle - sum(draw.textlength(word, font=big) for word, _ in parts) / 2
    for word, colour in parts:
        draw.text((left, y * SCALE), word, font=big, fill=colour)
        left += draw.textlength(word, font=big)
line = font(37)
for y, words in ((400, 'Tout le voyage du gang,'), (446, 'au même endroit. Gratuit.')):
    draw.text((middle, y * SCALE), words, font=line, fill=INK, anchor='ma')

people = Image.open(ROOT / 'assets/images/start/future-gens.webp').convert('RGBA')
people = people.crop(people.getbbox())
width = 600 * SCALE
people = people.resize((width, round(people.height * width / people.width)), Image.LANCZOS)
image.paste(people, (585 * SCALE, (H - people.height) // 2), people)

out = ROOT / 'public' / 'app' / 'partage.jpg'
image.resize(SIZE, Image.LANCZOS).save(out, quality=86, optimize=True, progressive=True)
print(out.relative_to(ROOT), out.stat().st_size // 1024, 'Ko')
