"""Pose le logo partout : icône de l'app, du site installé, d'Android, et petite icône d'onglet.

    python3 -I docs/logo/installer.py lunettes

Les quatre dessins (faits par IA à nos couleurs) sont à côté : lunettes, gang, fusee, hublot.
"""
import sys
from pathlib import Path

import numpy as np
from PIL import Image, ImageDraw, ImageFilter
from scipy import ndimage

HERE = Path(__file__).resolve().parent
ROOT = HERE.parents[1]
IMAGES = ROOT / 'assets' / 'images'
WEB = ROOT / 'public' / 'app'


def cutout(source):
    """Le personnage seul : on retire le fond lagon, ombre comprise, et tout ce qu'il entoure (le creux de la poignée)."""
    hsv = np.asarray(source.convert('HSV')).astype(int)
    # Le fond, même à l'ombre, garde du vert et du bleu ; le noir des lunettes et des roues, presque pas.
    lagoon = (hsv[..., 0] > 115) & (hsv[..., 0] < 145) & (hsv[..., 1] > 150) & (hsv[..., 2] > 70)
    labels, count = ndimage.label(lagoon)
    sizes = ndimage.sum(lagoon, labels, range(count + 1))
    subject = ~np.isin(labels, np.flatnonzero(sizes > 1500))
    labels, count = ndimage.label(subject)
    subject = labels == 1 + int(np.argmax(ndimage.sum(subject, labels, range(1, count + 1))))
    alpha = Image.fromarray((ndimage.binary_erosion(subject, iterations=2) * 255).astype('uint8')).filter(ImageFilter.GaussianBlur(1.2))
    out = source.convert('RGBA')
    out.putalpha(alpha)
    return out.crop(alpha.getbbox())


def centred(subject, size, share, back=(0, 0, 0, 0)):
    """Le personnage au milieu d'un carré ; `share` : la part du côté que prend sa diagonale."""
    canvas = Image.new('RGBA', (size, size), back)
    ratio = size * share / float(np.hypot(*subject.size))
    small = subject.resize([round(side * ratio) for side in subject.size], Image.LANCZOS)
    canvas.alpha_composite(small, ((size - small.width) // 2, (size - small.height) // 2))
    return canvas


def halo(size):
    """Le fond lagon, plus clair au milieu."""
    y, x = np.mgrid[0:size, 0:size]
    far = np.clip(np.hypot(x - size / 2, y - size * 0.42) / (size * 0.72), 0, 1)[..., None]
    return Image.fromarray((np.array([24, 160, 174]) * (1 - far) + np.array([8, 104, 117]) * far).round().astype('uint8')).convert('RGBA')


source = Image.open(HERE / f'{sys.argv[1]}.webp').convert('RGB')
subject = cutout(source)
icon = halo(1024)
icon.alpha_composite(centred(subject, 1024, 1.07))
icon = icon.convert('RGB')
icon.save(IMAGES / 'icon.png', optimize=True)
halo(1024).convert('RGB').save(IMAGES / 'android-icon-background.png', optimize=True)
centred(subject, 1024, 0.62).save(IMAGES / 'android-icon-foreground.png', optimize=True)

# Android en une couleur : la silhouette, le visage en creux (tout ce qui est sombre).
shape = centred(subject, 1024, 0.62)
light = np.asarray(shape.convert('L')).astype(int)
alpha = np.asarray(shape.getchannel('A')).astype(int)
rgb = np.asarray(shape.convert('RGB')).astype(int)
warm = rgb[..., 0] - rgb[..., 2]
mono = np.zeros((1024, 1024, 4), 'uint8')
mono[..., :3] = 255
mono[..., 3] = np.where((light < 75) | ((warm < 20) & (light < 170)), 0, alpha)
Image.fromarray(mono).save(IMAGES / 'android-icon-monochrome.png', optimize=True)

rounded = Image.new('L', (1024, 1024), 0)
ImageDraw.Draw(rounded).rounded_rectangle((0, 0, 1023, 1023), 230, fill=255)
tab = icon.convert('RGBA')
tab.putalpha(rounded)
tab.resize((96, 96), Image.LANCZOS).save(IMAGES / 'favicon.png', optimize=True)
splash = Image.new('RGBA', (1024, 1024), (0, 0, 0, 0))
splash.alpha_composite(centred(subject, 1024, 0.9))
splash.save(IMAGES / 'splash-icon.png', optimize=True)
for size in (180, 192, 512):
    icon.resize((size, size), Image.LANCZOS).save(WEB / f'icone-{size}.png', optimize=True)
# Android rogne l'icône du site en rond : le personnage doit tenir au centre.
mask = halo(512)
mask.alpha_composite(centred(subject, 512, 0.78))
mask.convert('RGB').save(WEB / 'icone-rond-512.png', optimize=True)
