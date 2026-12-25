#!/usr/bin/env python3
"""
Photos relevées à l'avance (auteur et licence compris) pour les lieux générés du catalogue, les grands parcs, les
rendez-vous de l'année et les stations de ski : l'app les montre tout de suite, sans interroger Wikimedia.
    export MONDE_CACHE=…
    python3 -I docs/photos/catalogue.py preparer                                  → $MONDE_CACHE/cat-in.json
    python3 -Iu docs/tops/photos.py cat-in.json cat-photos.json                   → lit Wikipédia et Commons
    python3 -I docs/photos/catalogue.py ecrire                                    → src/data/catalog/photoCredits.ts (GÉNÉRÉ)
Photo d'un lieu : celle de sa fiche Wikidata, sinon l'image libre en tête de son article. Jamais de recherche au nom.
"""
import json
import os
import re
import sys
from pathlib import Path

DATA = Path(__file__).resolve().parents[2] / 'src' / 'data'
CACHE = Path(os.environ.get('MONDE_CACHE', '/tmp/monde-cache'))
TEXT = r"(?:'((?:[^'\\]|\\.)*)'|null)"
# Relu à la main : l'image de l'article ne montre pas le lieu ou la fête.
ECARTEES = {
    'event-dublin-fete-de-la-saint-patrick',  # Chicago
    'event-lyon-mois-des-fiertes',  # San Francisco
    'event-strasbourg-nuit-europeenne-des-musees',  # musée Rodin, à Paris
    'event-toulouse-fete-de-la-musique',  # logo
    'event-strasbourg-soldes-d-hiver',  # ville inconnue
}


def prepare():
    wanted = {}
    for name in ('generated.ts', 'farParks.ts'):
        city = None
        for line in (DATA / 'catalog' / name).read_text(encoding='utf-8').splitlines():
            city = (re.search(r"wikiPlaceFactory\('([^']+)'\)", line) or [None, city])[1]
            row = re.match(r"\s+p\('(Q\d+)'.*, " + TEXT + ', ' + TEXT + r'\),$', line)
            if row:
                file, article = ((v or '').replace("\\'", "'") or None for v in row.group(2, 3))
                wanted[f'{city}-{row[1].lower()}'] = {'image': file, 'fr': article}
    events = (DATA / 'catalog' / 'seasonalEvents.ts').read_text(encoding='utf-8')
    for event in json.loads(events[events.index('= [') + 2:events.rindex(']') + 1]):
        wanted['event-' + event['id']] = {'fr': event['wikipedia']}
    for line in (DATA / 'ski' / 'resorts.ts').read_text(encoding='utf-8').splitlines():
        if line.startswith('  ["Q'):
            row = json.loads(line.rstrip().rstrip(','))
            if row[9]:
                wanted['ski-' + row[0]] = {'fr': row[9]}
    (CACHE / 'cat-in.json').write_text(json.dumps(wanted, ensure_ascii=False), encoding='utf-8')
    print(len(wanted), 'lieux')


def write():
    photos = json.loads((CACHE / 'cat-photos.json').read_text(encoding='utf-8'))
    rows = [f'  {json.dumps(k)}: {json.dumps(v, ensure_ascii=False, separators=(",", ":"))},\n' for k, v in sorted(photos.items()) if k not in ECARTEES]
    out = DATA / 'catalog' / 'photoCredits.ts'
    out.write_text('// GÉNÉRÉ par docs/photos/catalogue.py depuis Wikimedia Commons : ne pas modifier à la main.\n'
                   "import type { CommonsPhoto } from '@/domain/placePhotos';\n\n"
                   '/** Photo, auteur et licence : lieux du catalogue (leur identifiant), fêtes (« event-… »), stations (« ski-Q… »). */\n'
                   '// prettier-ignore\nexport const CATALOG_PHOTOS: Readonly<Record<string, CommonsPhoto>> = {\n' + ''.join(rows) + '};\n', encoding='utf-8')
    print(len(rows), 'photos,', out.stat().st_size // 1024, 'Ko')


if __name__ == '__main__':
    {'preparer': prepare, 'ecrire': write}[sys.argv[1]]()
