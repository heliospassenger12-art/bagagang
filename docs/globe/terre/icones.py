"""Icônes des épingles : la police Ionicons réduite aux icônes dont l'app se sert (licence MIT).

  python3 -I docs/globe/terre/icones.py   → public/earth/fonts/icones.woff2 et src/earth/icons.ts

À relancer quand une épingle demande une icône qui n'y est pas encore (un test le vérifie).
"""
import json
import os
import re

from fontTools import subset
from fontTools.ttLib import TTFont

root = os.path.normpath(os.path.join(os.path.dirname(__file__), '../../..'))
vendor = os.path.join(root, 'node_modules/@expo/vector-icons/build/vendor/react-native-vector-icons')
glyphs = json.load(open(os.path.join(vendor, 'glyphmaps/Ionicons.json')))
used = set()
for folder, _, names in os.walk(os.path.join(root, 'src')):
    if '/earth' in folder:
        continue
    for name in names:
        if name.endswith(('.ts', '.tsx')) and os.path.getsize(os.path.join(folder, name)) < 400_000:
            text = open(os.path.join(folder, name), encoding='utf8').read()
            used |= {word for word in re.findall(r"'([a-z][a-z0-9-]+)'", text) if word in glyphs}
used |= {word.removesuffix('-outline') for word in used if word.removesuffix('-outline') in glyphs}
options = subset.Options()
options.flavor = 'woff2'
options.layout_features = []
font = TTFont(os.path.join(vendor, 'Fonts/Ionicons.ttf'))
cutter = subset.Subsetter(options)
cutter.populate(unicodes=[glyphs[name] for name in used])
cutter.subset(font)
target = os.path.join(root, 'public/earth/fonts/icones.woff2')
os.makedirs(os.path.dirname(target), exist_ok=True)
subset.save_font(font, target, options)
with open(os.path.join(root, 'src/earth/icons.ts'), 'w') as out:
    out.write('// Fabriqué par docs/globe/terre/icones.py (Ionicons, licence MIT) : ne pas modifier à la main.\n')
    out.write('/** Nom de l\'icône → numéro de son dessin dans la police (en hexadécimal). */\n')
    pairs = ' '.join(f'{name}:{int(glyphs[name]):x}' for name in sorted(used))
    out.write(f'const PACKED =\n  \'{pairs}\';\n\n')
    out.write('/** Nom de l\'icône → caractère à écrire avec la police `BagaIcons`. */\n')
    out.write("export const ICONS: ReadonlyMap<string, string> = new Map(\n  PACKED.split(' ').map((pair) => {\n    const [name, code] = pair.split(':') as [string, string];\n    return [name, String.fromCodePoint(parseInt(code, 16))];\n  }),\n);\n")
print(len(used), 'icônes', os.path.getsize(target) // 1024, 'Ko')
