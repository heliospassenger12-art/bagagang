"""Icônes du site installé sur l'écran d'accueil, tirées de l'icône de l'app.

    python3 -I scripts/web-app/icones.py

Les valises tiennent dans le rond central (80 %) : la même image sert d'icône « à découper » sur Android.
"""
from pathlib import Path

from PIL import Image

ROOT = Path(__file__).resolve().parents[2]
OUT = ROOT / 'public' / 'app'

source = Image.open(ROOT / 'assets' / 'images' / 'icon.png').convert('RGB')
OUT.mkdir(parents=True, exist_ok=True)
for size in (180, 192, 512):
    source.resize((size, size), Image.LANCZOS).save(OUT / f'icone-{size}.png', optimize=True)
