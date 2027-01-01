#!/usr/bin/env python3
"""
Sur quelle distance une île s'étend : écrit `src/data/islandReach.ts`, lu par `src/features/discover/useAround.ts` et `CityIdeasScreen.tsx`.
Une personne qui dort à La Réunion ne visite pas « La Réunion » : l'île où l'on est n'est pas proposée ; vue de loin, elle l'est.
    VILLES_CACHE=… python3 -Iu docs/villes/iles.py      (après ranger.py ; relançable, les surfaces déjà lues sont gardées)
Surface : Wikidata (P2046, CC0). Rayon du cercle de même surface, une fois et demie (une île est rarement ronde), en kilomètres.
"""
import importlib.util
import json
import math
import re
from pathlib import Path

HERE = Path(__file__).resolve().parent
ROOT = HERE.parent.parent
spec = importlib.util.spec_from_file_location('lieux', HERE / 'lieux.py')
lieux = importlib.util.module_from_spec(spec)
spec.loader.exec_module(lieux)
# Plus petite que cela, une île se voit d'un coup : elle reste une visite, même si l'on y dort.
LEAST_KM = 3
SAVED = lieux.CACHE / 'iles.json'


def main():
    # Les îles des tops d'un pays (« Île Maurice », elle aussi, quand on part à Maurice).
    tops = {q for path in (ROOT / 'src' / 'data' / 'catalog' / 'tops' / 'around').glob('*.ts') for q in re.findall(r'^  \["island","(Q\d+)"', path.read_text(encoding='utf-8'), re.M)}
    shown = sorted({row[1] for path in (ROOT / 'public' / 'lieux').glob('*.json') for row in json.loads(path.read_text(encoding='utf-8')) if row[0] == 'island'} | tops,
                   key=lambda q: int(q[1:]))
    areas = json.loads(SAVED.read_text(encoding='utf-8')) if SAVED.exists() else {}
    todo = [q for q in shown if q not in areas]
    for start in range(0, len(todo), 300):
        part = todo[start:start + 300]
        rows = lieux.ask('SELECT ?q (MAX(?a) AS ?area) WHERE { VALUES ?q { %s } ?q p:P2046/psn:P2046/wikibase:quantityAmount ?a } GROUP BY ?q' % ' '.join('wd:' + q for q in part))
        if rows is None:
            raise SystemExit('Wikidata ne répond pas : relancer plus tard')
        found = {lieux.short(row['q']): float(row['area']) for row in rows}
        areas.update({q: found.get(q, 0) for q in part})
        SAVED.write_text(json.dumps(areas), encoding='utf-8')
    reach = {q: round(1.5 * math.sqrt(areas[q] / math.pi) / 1000) for q in shown}
    reach = {q: km for q, km in reach.items() if km >= LEAST_KM}
    lines, line = [], ' '
    for q, km in reach.items():
        item = f' {q}: {km},'
        if len(line) + len(item) > 150:
            lines.append(line)
            line = ' '
        line += item
    lines.append(line)
    (ROOT / 'src' / 'data' / 'islandReach.ts').write_text(
        '/** GÉNÉRÉ par docs/villes/iles.py — ne pas modifier à la main. Étendue d\'une île, en kilomètres (Wikidata, CC0) : qui dort dessus ne la « visite » pas. */\n'
        'export const ISLAND_REACH: Readonly<Record<string, number>> = {\n' + '\n'.join(lines) + '\n};\n', encoding='utf-8')
    print(len(shown), 'îles,', len(reach), 'assez grandes pour y dormir')


if __name__ == '__main__':
    main()
