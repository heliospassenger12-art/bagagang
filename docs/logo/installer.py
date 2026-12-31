"""Le logo : « BagaGang » écrit en Fredoka, à nos couleurs, sur fond crème. Posé partout d'un coup.

    python3 -I docs/logo/installer.py
"""
from pathlib import Path

from fontTools.pens.boundsPen import BoundsPen
from fontTools.pens.svgPathPen import SVGPathPen
from fontTools.pens.transformPen import TransformPen
from fontTools.ttLib import TTFont
from PIL import Image, ImageDraw, ImageFont

ROOT = Path(__file__).resolve().parents[2]
IMAGES = ROOT / 'assets' / 'images'
WEB = ROOT / 'public' / 'app'
FONT = ROOT / 'node_modules' / '@expo-google-fonts' / 'fredoka' / '700Bold' / 'Fredoka_700Bold.ttf'
CREAM, LAGOON, SUN, CORAL = '#FEF3E7', '#0A7E8C', '#FFC94A', '#F2603F'
BIG = 2048


def words(size, share, colours=(LAGOON, SUN, CORAL)):
    """Les deux moitiés du nom l'une sur l'autre, bien plus lisibles en petit que sur une ligne ; `share` : la part de la largeur."""
    layer = Image.new('RGBA', (BIG, BIG), (0, 0, 0, 0))
    draw = ImageDraw.Draw(layer)
    font = ImageFont.truetype(str(FONT), 700)
    boxes = [draw.textbbox((0, 0), word, font=font) for word in ('Baga', 'Gang')]
    top = 200
    first, second, third = colours
    for parts, box in zip(((('Bag', first), ('a', second)), (('Gang', third),)), boxes):
        left = (BIG - box[2] - box[0]) / 2
        for part, colour in parts:
            draw.text((left, top), part, font=font, fill=colour)
            left += draw.textlength(part, font=font)
        top += 600
    ink = layer.crop(layer.getbbox())
    width = round(size * share)
    ink = ink.resize((width, round(ink.height * width / ink.width)), Image.LANCZOS)
    out = Image.new('RGBA', (size, size), (0, 0, 0, 0))
    out.alpha_composite(ink, ((size - ink.width) // 2, (size - ink.height) // 2))
    return out


def on_cream(size, share):
    out = Image.new('RGBA', (size, size), CREAM)
    out.alpha_composite(words(size, share))
    return out.convert('RGB')


def drawing():
    """Le même logo en tracés, sans police à charger : écrit dans la page du site, il s'affiche avant tout le reste (`scripts/web-app.mjs`).

    Largeur et hauteur écrites : Safari ne montre une page que s'il y voit une image d'une certaine taille.
    """
    font = TTFont(FONT)
    glyphs, letters = font.getGlyphSet(), font.getBestCmap()
    step = round(font['head'].unitsPerEm * 600 / 700)
    lines, sides = [], []
    for row, parts in enumerate(((('Bag', LAGOON), ('a', SUN)), (('Gang', CORAL),))):
        # Chaque mot est centré sur son encre, comme dans `words`.
        whole, x = BoundsPen(glyphs), 0
        for letter in ''.join(text for text, _ in parts):
            glyphs[letters[ord(letter)]].draw(TransformPen(whole, (1, 0, 0, 1, x, 0)))
            x += glyphs[letters[ord(letter)]].width
        left, low, right, high = whole.bounds
        x = -(left + right) / 2
        sides.append((x + left, row * step - high, x + right, row * step - low))
        for text, colour in parts:
            pen = SVGPathPen(glyphs, ntos=lambda value: str(round(value)))
            for letter in text:
                glyphs[letters[ord(letter)]].draw(TransformPen(pen, (1, 0, 0, -1, x, row * step)))
                x += glyphs[letters[ord(letter)]].width
            lines.append(f'<path fill="{colour}" d="{pen.getCommands()}"/>')
    left, top = min(side[0] for side in sides), min(side[1] for side in sides)
    width, height = max(side[2] for side in sides) - left, max(side[3] for side in sides) - top
    box = f'width="640" height="{640 * height / width:.0f}" viewBox="{left:.0f} {top:.0f} {width:.0f} {height:.0f}"'
    return f'<svg xmlns="http://www.w3.org/2000/svg" {box}>{"".join(lines)}</svg>\n'


(ROOT / 'scripts' / 'web-app' / 'logo.svg').write_text(drawing(), encoding='utf-8')

icon = on_cream(1024, 0.8)
icon.save(IMAGES / 'icon.png', optimize=True)
Image.new('RGB', (1024, 1024), CREAM).save(IMAGES / 'android-icon-background.png', optimize=True)
# Android rogne en rond et agrandit : le nom tient dans le cercle du milieu.
words(1024, 0.48).save(IMAGES / 'android-icon-foreground.png', optimize=True)
words(1024, 0.48, ('white', 'white', 'white')).save(IMAGES / 'android-icon-monochrome.png', optimize=True)
words(1024, 0.96).save(IMAGES / 'splash-icon.png', optimize=True)

rounded = Image.new('L', (1024, 1024), 0)
ImageDraw.Draw(rounded).rounded_rectangle((0, 0, 1023, 1023), 200, fill=255)
tab = on_cream(1024, 0.88).convert('RGBA')
tab.putalpha(rounded)
tab.resize((96, 96), Image.LANCZOS).save(IMAGES / 'favicon.png', optimize=True)
for size in (180, 192, 512):
    icon.resize((size, size), Image.LANCZOS).save(WEB / f'icone-{size}.png', optimize=True)
on_cream(512, 0.62).save(WEB / 'icone-rond-512.png', optimize=True)
