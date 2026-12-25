#!/usr/bin/env python3
"""
Écrit src/data/catalog/tops/around/ à partir de src/data/catalog/tops/rows/ (sans réseau) : pour chaque pays, les lieux les
plus connus de chacune de ses régions, tous genres mélangés. Sert aux idées d'un voyage dont la destination n'est pas dans le
catalogue (Laponie, Islande, Kiruna…) : le téléphone ne lit alors qu'UN petit fichier, celui du pays.
Écrit aussi around/centers.ts : la ville la plus connue de chaque région et de chaque pays (« Laponie » → Rovaniemi).
À relancer après gen.py :  python3 -I docs/tops/autour.py
"""
import json
import shutil
from collections import defaultdict
from pathlib import Path

TOPS = Path(__file__).resolve().parent.parent.parent / 'src' / 'data' / 'catalog' / 'tops'
OUT = TOPS / 'around'
HEAD = '// GÉNÉRÉ par docs/tops/autour.py depuis les fichiers rows/ (Wikidata CC0, Wikimedia Commons) : ne pas modifier à la main.\n'
# Le premier genre qui contient un lieu décide de ce qu'on dit de lui (un parc national classé reste un parc national).
# Écartés : ponts, stades, sentiers (pas une visite), montagnes russes (déjà dans leur parc), villes thermales.
KINDS = ['nationalpark', 'waterfall', 'volcano', 'canyon', 'cave', 'glacier', 'hotspring', 'beach', 'park', 'garden', 'lake', 'island', 'mountain',
         'museum', 'castle', 'ruins', 'village', 'market', 'train', 'ski', 'spa', 'theatre', 'lighthouse', 'tower', 'unesco', 'sacred', 'city']
PER_REGION = 30
# Un genre ne prend pas toute la place (la Finlande a mille lacs, l'Italie mille églises).
PER_KIND = 5


def rows_of(kind):
    text = (TOPS / 'rows' / f'{kind}.ts').read_text()
    body = text.split('= [\n', 1)[1].rsplit('\n];', 1)[0]
    return [json.loads(line.strip().rstrip(',')) for line in body.split('\n')]


def main():
    seen, regions, cities = set(), defaultdict(list), defaultdict(list)
    for kind in KINDS:
        for row in rows_of(kind):
            # Sans point, ou étalé sur plus de trois régions (arc de Struve, muraille…) : pas une idée de sortie « près d'ici ».
            if (row[4] == 0 and row[5] == 0) or row[3].count('|') > 2:
                continue
            if kind == 'city':
                for area in row[3].split('|'):
                    cities[area].append(row)
                    cities[area[:2]].append(row)
            if row[0] in seen:
                continue
            seen.add(row[0])
            # Un lieu à cheval sur deux régions est rangé dans chacune.
            for area in row[3].split('|'):
                regions[area].append((kind, row))
    countries = defaultdict(dict)
    for area, places in sorted(regions.items()):
        # Une carte se regarde : les lieux avec photo d'abord, puis les plus connus.
        places.sort(key=lambda item: (item[1][7] == 0, -item[1][6], item[1][1]))
        taken, count = [], defaultdict(int)
        for kind, row in places:
            if count[kind] < PER_KIND and len(taken) < PER_REGION:
                count[kind] += 1
                taken.append((kind, row))
        for kind, row in taken:
            countries[area[:2]][row[0]] = [kind, *row]
    shutil.rmtree(OUT, ignore_errors=True)
    OUT.mkdir()
    dump = lambda value: json.dumps(value, ensure_ascii=False, separators=(',', ':'))
    total = 0
    for code, places in sorted(countries.items()):
        total += len(places)
        (OUT / f'{code}.ts').write_text(HEAD + "import type { AroundRow } from '@/domain/aroundPlaces';\n\n// prettier-ignore\nexport const ROWS: readonly AroundRow[] = [\n"
                                        + ''.join(f'  {dump(row)},\n' for row in places.values()) + '];\n')
    centers = {}
    for area, rows in sorted(cities.items()):
        best = max(rows, key=lambda row: row[6])
        centers[area] = [best[1], best[4], best[5]]
    (OUT / 'centers.ts').write_text(HEAD + "import type { AreaCenter } from '@/domain/aroundPlaces';\n\n"
                                    "/** « FI:Laponie » ou « FI » → sa ville la plus connue et son point. */\n// prettier-ignore\n"
                                    f'export const AREA_CENTERS: Readonly<Record<string, AreaCenter>> = {dump(centers)};\n')
    (OUT / 'load.ts').write_text(HEAD + "import type { AroundRow } from '@/domain/aroundPlaces';\n\n"
                                 "/** Un fichier par pays, lu seulement quand un voyage y va. */\n"
                                 'const FILES: Readonly<Record<string, () => Promise<{ ROWS: readonly AroundRow[] }>>> = {\n'
                                 + ''.join(f"  {code}: () => import('./{code}'),\n" for code in sorted(countries))
                                 + '};\n\nexport async function loadAroundRows(country: string): Promise<readonly AroundRow[]> {\n'
                                 "  return (await FILES[country]?.())?.ROWS ?? [];\n}\n")
    print(total, 'lieux,', len(countries), 'pays,', len(centers), 'centres')


if __name__ == '__main__':
    main()
