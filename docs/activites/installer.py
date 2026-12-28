"""Range les dessins des genres d'activité dans l'app et écrit `src/data/kindArt.ts`.

    python3 -I docs/activites/installer.py [dossier des png]      (demande Pillow)

Une image par clé de `scenes.json` : `<genre>.png`, ou `<genre>-2.png`… pour les genres très fréquents (plusieurs dessins).
Sans dossier, le fichier TypeScript est seulement réécrit depuis les images présentes.
"""
import json
import pathlib
import sys

ROOT = pathlib.Path(__file__).resolve().parents[2]
OUT = ROOT / 'assets/images/activites'
KEYS = list(json.loads((ROOT / 'docs/activites/scenes.json').read_text())['scenes'])
OUT.mkdir(parents=True, exist_ok=True)

if len(sys.argv) > 1:
    from PIL import Image

    for key in KEYS:
        source = pathlib.Path(sys.argv[1]) / f'{key}.png'
        if not source.exists():
            continue
        image = Image.open(source).convert('RGB')
        if key.startswith('sport'):
            # Les sports restent en largeur : leurs athlètes ne tiennent pas dans un carré.
            image.resize((720, round(720 * image.height / image.width)), Image.LANCZOS).save(OUT / f'{key}.webp', quality=74, method=6)
            side, left = image.height, (image.width - image.height) // 2
            image.crop((left, 0, left + side, side)).resize((252, 252), Image.LANCZOS).save(OUT / f'{key}-mini.webp', quality=74, method=6)
            continue
        # Un léger recadrage : le bord du dessin est parfois irrégulier.
        cut = round(image.width * 0.02)
        image = image.crop((cut, cut, image.width - cut, image.height - cut))
        image.resize((1000, 1000), Image.LANCZOS).save(OUT / f'{key}.webp', quality=72, method=6)
        image.resize((252, 252), Image.LANCZOS).save(OUT / f'{key}-mini.webp', quality=74, method=6)

art: dict[str, list[str]] = {}
for key in KEYS:
    if (OUT / f'{key}.webp').exists():
        art.setdefault(key.split('-')[0], []).append(key)
lines = [
    '/**',
    " * FICHIER GÉNÉRÉ par `docs/activites/installer.py` depuis `docs/activites/scenes.json` : ne pas l'éditer à la main.",
    " * Dessins BagaGang (faits par IA) des genres d'activité, pour les lieux sans photo. Toujours marqués « Illustration ».",
    ' */',
    "import type { ImageSourcePropType } from 'react-native';",
    '',
    'export interface KindDrawing {',
    '  full: ImageSourcePropType;',
    '  mini: ImageSourcePropType;',
    '}',
    '',
    '/** Genre de lieu (`PlaceKind`, ou `iceFishing`) → un ou plusieurs dessins. */',
    'export const KIND_ART: Readonly<Partial<Record<string, readonly KindDrawing[]>>> = {',
]
for kind, keys in art.items():
    lines.append(f'  {kind}: [')
    lines += [f"    {{ full: require('@/assets/images/activites/{key}.webp') as ImageSourcePropType, mini: require('@/assets/images/activites/{key}-mini.webp') as ImageSourcePropType }}," for key in keys]
    lines.append('  ],')
lines += ['};', '']
(ROOT / 'src/data/kindArt.ts').write_text('\n'.join(lines))
print(sum(map(len, art.values())), 'dessins,', len(art), 'genres')
