"""Découpe les sept planches des personnages de « Qui vient ? » en images détourées.

    python3 -I docs/gang/decouper.py <debout.png> <petits.png> <saut.png> <appui.png> <betes.png> <assis.png> <bebes.png>      (demande numpy, scipy et Pillow)

Écrit `assets/images/gang/<nom>.webp` et `src/ui/gangPictures.ts`. Consignes des planches : `docs/gang/README.md`.
"""
import os
import sys

import numpy as np
from PIL import Image, ImageFilter, ImageOps
from scipy import ndimage

ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..')
OUT = os.path.join(ROOT, 'assets', 'images', 'gang')
CODE = os.path.join(ROOT, 'src', 'ui', 'gangPictures.ts')

# Dans l'ordre de lecture de chaque planche. Hauteur : celle d'un adulte vaut 1.
PEOPLE = [['adultHat', 'adultGlasses', 'adultBun', 'adultCurly', 'adultSilver', 'adultBraids', 'adultStripes'],
          ['childPuffs', 'childTeddy', 'childSun', 'childPinwheel', 'teenHoodie', 'teenSkate', 'teenVarsity']]
SMALL = [['babySun', 'babyLagoon', 'dog', 'cat'], ['rabbit', 'rodent', 'bird', 'turtle']]
TALL = {'babySun': 0.44, 'babyLagoon': 0.44, 'dog': 0.5, 'cat': 0.42, 'rabbit': 0.4, 'rodent': 0.3, 'bird': 0.28, 'turtle': 0.26}
MOVES = [['dog', 'cat', 'rabbit', 'rodent'], ['bird', 'birdAgain', 'turtle', 'parachute']]
# En pleine course, un animal est plus long que haut ; `birdAgain`, le même oiseau redessiné, ne sert pas.
MOVE_TALL = {'dog': 0.44, 'cat': 0.42, 'rabbit': 0.38, 'rodent': 0.33, 'bird': 0.36, 'turtle': 0.27}
# En fauteuil (planche « assis ») on est moins haut que debout ; la poussette adaptée d'un bébé arrive à la taille d'un adulte.
SEATED = 0.82
STROLLER = 0.66
ADULT = 440  # pixels


def cut(sheet, solid, rows, thin):
    """Chaque dessin, son contour blanc aminci de `thin` pixels."""
    want = sum(map(len, rows))
    # Deux contours blancs peuvent se toucher : on creuse jusqu'à compter juste, puis chaque point va au dessin le plus proche.
    for deep in range(0, 60, 4):
        core = ndimage.binary_erosion(solid, iterations=deep) if deep else solid
        blobs, count = ndimage.label(core)
        sizes = ndimage.sum(core, blobs, range(1, count + 1))
        kept = [i for i in range(count) if sizes[i] > solid.size / 1500]
        if len(kept) == want:
            break
    assert len(kept) == want, len(kept)
    if deep:
        seeds = np.where(np.isin(blobs, [i + 1 for i in kept]), blobs, 0)
        near = ndimage.distance_transform_edt(seeds == 0, return_distances=False, return_indices=True)
        blobs = np.where(solid, seeds[tuple(near)], 0)
    boxes = ndimage.find_objects(blobs)
    kept.sort(key=lambda i: (boxes[i][0].stop > sheet.height * 0.56, boxes[i][1].start))
    for name, i in zip(sum(rows, []), kept):
        t, b, l, r = boxes[i][0].start, boxes[i][0].stop, boxes[i][1].start, boxes[i][1].stop
        mask = np.pad(blobs[t:b, l:r] == i + 1, 2)
        mask = ndimage.binary_erosion(ndimage.binary_fill_holes(ndimage.binary_opening(mask, iterations=2)), iterations=thin)
        art = sheet.crop((l - 2, t - 2, r + 2, b + 2)).convert('RGBA')
        # Sous le bord adouci, du blanc : jamais un liseré gris.
        white = Image.new('RGBA', art.size, (255, 255, 255, 255))
        white.alpha_composite(art) if sheet.mode == 'RGBA' else white.paste(art)
        white.putalpha(Image.fromarray((mask * 255).astype('uint8')).filter(ImageFilter.GaussianBlur(1.4)))
        yield name, white.crop(white.getchannel('A').getbbox())


def axis(art):
    """Le milieu du corps (entre la taille et les épaules), écarté du milieu de l'image, en pixels : une pose ne saute pas de côté."""
    alpha = np.asarray(art.getchannel('A'), float)
    band = alpha[round(art.height * 0.45):round(art.height * 0.7)].sum(0)
    return float((band * np.arange(art.width)).sum() / band.sum() - art.width / 2)


def grey(sheet, least=22):
    """Sur fond uni : tout ce qui n'est pas le fond touchant les bords."""
    ink = np.asarray(sheet, float)
    far = np.abs(ink - np.median(ink[:30].reshape(-1, 3), 0)).max(2)
    zones, _ = ndimage.label(far < least)
    edge = np.unique(np.concatenate([zones[0], zones[-1], zones[:, 0], zones[:, -1]]))
    return ~np.isin(zones, edge[edge > 0])


def ropes(art):
    """La toile garde son contour ; entre les cordes, on voit à travers."""
    rgba = np.asarray(art, float).copy()
    low = np.arange(art.height)[:, None] > art.height * 0.4
    clear = np.clip((rgba[..., :3].min(2) - 150) / 95, 0, 1)
    pale = low & (np.ptp(rgba[..., :3], axis=2) < 34)
    rgba[..., 3] = np.where(pale, rgba[..., 3] * (1 - clear), rgba[..., 3])
    rgba[..., :3] = np.where(pale[..., None], [62, 52, 58], rgba[..., :3])
    return Image.fromarray(rgba.astype('uint8'))


def save(name, art, height):
    width = round(art.width * height / art.height)
    art.resize((width, height), Image.LANCZOS).save(os.path.join(OUT, f'{name}.webp'), quality=84, method=6)
    return round(width / height, 3)


def plain(path):
    """Une planche sur fond presque blanc : ramenée à la taille des autres, son grain effacé pour trouver le contour."""
    sheet = Image.open(path).convert('RGB')
    sheet = sheet.resize((2720, round(2720 * sheet.height / sheet.width)), Image.LANCZOS)
    return sheet, grey(sheet.filter(ImageFilter.MedianFilter(5)), 9)


def main(people, small, jumps, lands, moves, seated, strollers):
    os.makedirs(OUT, exist_ok=True)
    sheet = Image.open(people).convert('RGBA')
    arts = dict(cut(sheet, np.asarray(sheet.getchannel('A')) > 128, PEOPLE, 9))
    tallest = max(art.height for name, art in arts.items() if name.startswith('adult'))
    rows = {name: {'art': art, 'tall': art.height / tallest} for name, art in arts.items()}
    sheet = Image.open(small).convert('RGB')
    rows.update({name: {'art': ImageOps.mirror(art) if name in ('bird', 'turtle') else art, 'tall': TALL[name]} for name, art in cut(sheet, grey(sheet), SMALL, 11)})
    # Les poses des personnes : même échelle que la première planche.
    for pose, path in [('jump', jumps), ('land', lands)]:
        sheet = Image.open(path).convert('RGBA')
        for name, art in cut(sheet, np.asarray(sheet.getchannel('A')) > 128, PEOPLE, 7):
            rows[name][pose] = (art, art.height / tallest, axis(art) / tallest - axis(arts[name]) / tallest)
    sheet = Image.open(moves).convert('RGB')
    extra = []
    for name, art in cut(sheet, grey(sheet), MOVES, 9):
        if name == 'parachute':
            extra.append((name, save(name, ropes(art), 360), 1))
        elif name in MOVE_TALL:
            art = ImageOps.mirror(art) if name == 'turtle' else art
            rows[name]['jump'] = (art, MOVE_TALL[name], 0)
    # En fauteuil : les mêmes personnes, le même ordre.
    for name, art in cut(*plain(seated), PEOPLE, 7):
        rows[name]['sit'] = (art, rows[name]['tall'] * SEATED, 0)
    for name, art in cut(*plain(strollers), [['babySun', 'babyLagoon']], 7):
        rows[name]['sit'] = (art, STROLLER, 0)
    size = lambda tall: round(ADULT * max(tall, 0.44))
    lines = []
    for name, row in rows.items():
        line = f"source: require('@/assets/images/gang/{name}.webp'), ratio: {save(name, row['art'], size(row['tall']))}, tall: {round(row['tall'], 3)}"
        for pose in ('jump', 'land', 'sit'):
            if pose in row:
                art, tall, shift = row[pose]
                file = name + pose.capitalize()
                line += f", {pose}: {{ source: require('@/assets/images/gang/{file}.webp'), ratio: {save(file, art, size(tall))}, tall: {round(tall, 3)}, shift: {round(shift, 3)} }}"
        lines.append(f'  {name}: {{ {line} }},\n')
    with open(CODE, 'w') as f:
        f.write("import type { ImageSourcePropType } from 'react-native';\n\n/** GÉNÉRÉ par `docs/gang/decouper.py` : ne pas modifier à la main. */\n\n")
        f.write('export interface GangPose {\n  source: ImageSourcePropType;\n  /** Largeur divisée par hauteur. */\n  ratio: number;\n  /** Hauteur, celle du plus grand adulte valant 1. */\n  tall: number;\n  /** Écart du corps, de côté, avec la pose debout (même unité). */\n  shift?: number;\n}\n\n')
        f.write('export interface GangPicture extends GangPose {\n  /** En l’air (ou en pleine course, pour un animal). */\n  jump?: GangPose;\n  /** Genoux pliés, bras écartés : il vient de toucher le sol. */\n  land?: GangPose;\n  /** À mobilité réduite : en fauteuil roulant ; un bébé, dans sa poussette adaptée. */\n  sit?: GangPose;\n}\n\n')
        f.write('/** Des voyageurs illustrés, dans le style des pochettes : « Qui vient ? » et l’ouverture dessinée. */\nexport const GANG_PICTURES = {\n')
        f.writelines(lines)
        f.write('} as const satisfies Record<string, GangPicture>;\n\nexport type GangPictureId = keyof typeof GANG_PICTURES;\n\n')
        f.writelines(f"export const {n.upper()}_PICTURE: GangPose = {{ source: require('@/assets/images/gang/{n}.webp'), ratio: {r}, tall: {t} }};\n" for n, r, t in extra)
    print('\n'.join(l.strip()[:170] for l in lines), extra)


main(*sys.argv[1:8])
