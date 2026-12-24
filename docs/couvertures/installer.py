"""Prépare les illustrations des destinations et écrit `src/data/destinationArt.ts`.

Usage : python3 -I docs/couvertures/installer.py [dossier des images d'origine]
Sans dossier, le fichier TypeScript est seulement réécrit depuis `liste.json` et les images présentes.
Une illustration absente du dossier `assets/images/destinations/` n'est jamais proposée par l'app.
"""
import json
import pathlib
import sys

ROOT = pathlib.Path(__file__).resolve().parents[2]
OUT = ROOT / 'assets/images/destinations'
LIST = json.loads((ROOT / 'docs/couvertures/liste.json').read_text())

if len(sys.argv) > 1:
    from PIL import Image

    for art in [*LIST['villes'], *LIST['generiques']]:
        source = pathlib.Path(sys.argv[1]) / f'{art}.png'
        if not source.exists():
            continue
        image = Image.open(source).convert('RGB')
        image = image.resize((800, round(image.height * 800 / image.width)), Image.LANCZOS)
        image.save(OUT / f'{art}.jpg', quality=76, optimize=True, progressive=True)

present = {file.stem for file in OUT.glob('*.jpg')}
lines = [
    '/**',
    " * FICHIER GÉNÉRÉ par `docs/couvertures/installer.py` depuis `docs/couvertures/liste.json` — ne pas l'éditer à la main.",
    ' * Illustrations des destinations (dessins faits par IA, à la charte BagaGang) : clé de ville → image.',
    ' */',
    "import type { ImageSourcePropType } from 'react-native';",
    '',
    'const ART = {',
]
used = [art for art in [*LIST['villes'], *LIST['generiques']] if art in present]
lines += [f"  '{art}': require('@/assets/images/destinations/{art}.jpg') as ImageSourcePropType," for art in used]
lines += ['};', '', 'type ArtKey = keyof typeof ART;', '', '/** Clé de `DESTINATIONS` → illustration. */', 'const BY_DESTINATION: Readonly<Record<string, ArtKey>> = {']
for art, cities in LIST['villes'].items():
    if art in present:
        lines += [f"  '{city}': '{art}'," for city in cities]
lines += [
    '};',
    '',
    "/** L'illustration d'une ville connue, sinon `null`. */",
    'export function destinationArt(key: string): ImageSourcePropType | null {',
    '  const art = BY_DESTINATION[key];',
    '  return art ? ART[art] : null;',
    '}',
    '',
    "/** Illustrations d'ambiance, sans lieu précis. */",
    'export const AMBIENCE_ART = {',
]
lines += [f"  {name}: ART['{art}']," for art, name in LIST['generiques'].items() if art in present]
lines += ['} as const;', '']
(ROOT / 'src/data/destinationArt.ts').write_text('\n'.join(lines))
print(len(used), 'illustrations')
