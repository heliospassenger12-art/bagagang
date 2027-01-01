#!/usr/bin/env python3
"""
Un lac n'est pas un lieu de baignade (1er janvier 2027 : des bassins d'eaux de pluie sortaient sous « Baignade »).
    python3 -I docs/baignade/baignade.py     relit public/france, monde, stay et neige (sans réseau ; le refaire ne change rien)
« Baignade » reste où la carte dit qu'on nage : `permis.json`, identifiants OpenStreetMap relevés ainsi (overpass.openstreetmap.fr) :
    leisure=swimming_area, ou natural=water avec swimming=yes / designated.
Les autres plans d'eau deviennent « Lac », s'ils ont une fiche Wikidata ou un nom qui le dit ; les ouvrages techniques et le reste partent.
Mêmes mots que `src/domain/waters.ts` (lus là-bas : une seule liste). À relancer après toute réfection de ces dossiers.
"""
import json
import re
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent.parent
ALLOWED = set(json.loads((ROOT / 'docs/baignade/permis.json').read_text(encoding='utf-8')))
CODE = (ROOT / 'src/domain/waters.ts').read_text(encoding='utf-8')
pattern = lambda name: re.compile(re.search(rf'const {name} =\s*/(.+)/iu;', CODE)[1].replace(r'[^\p{L}]', r'[\W\d_]').replace(r'[\p{L}]', r'[^\W\d_]'), re.I)
TECHNICAL, LAKE = pattern('TECHNICAL'), pattern('LAKE')
dump = lambda value: json.dumps(value, ensure_ascii=False, separators=(',', ':'))


def reread(row):
    """La ligne juste, ou `None`. `w` : goût « Nautique », retiré d'un lac."""
    if row[2] != 'swimming':
        return row
    if TECHNICAL.search(row[1]):
        return None
    if row[0] in ALLOWED:
        return row
    if not (len(row) > 9 and row[9]) and not LAKE.search(row[1]):
        return None
    return [row[0], row[1], 'lake', row[3], row[4], row[5].replace('w', ''), *row[6:]]


def main():
    lakes = gone = kept = 0
    for folder in ('france/sorties', 'monde/sorties', 'stay', 'neige'):
        for path in sorted((ROOT / 'public' / folder).glob('*.json')):
            text = path.read_text(encoding='utf-8')
            if '"swimming"' not in text:
                continue
            tile = json.loads(text)
            for part in ((tile, tile.get('parts') or {}) if isinstance(tile, dict) else ({'': tile},)):
                for name, rows in part.items():
                    if not isinstance(rows, list) or not any(isinstance(row, list) and len(row) > 5 and row[2] == 'swimming' for row in rows):
                        continue
                    left = []
                    for row in rows:
                        new = reread(row)
                        if row[2] == 'swimming':
                            lakes, gone, kept = lakes + (new is not None and new[2] == 'lake'), gone + (new is None), kept + (new is row)
                        if new is not None:
                            left.append(new)
                    part[name] = left
                    if '' in part:
                        tile = left
            new = dump(tile)
            if new != text:
                path.write_text(new, encoding='utf-8')
    print(lakes, 'lacs,', gone, 'plans d’eau retirés,', kept, 'baignades gardées')


if __name__ == '__main__':
    main()
