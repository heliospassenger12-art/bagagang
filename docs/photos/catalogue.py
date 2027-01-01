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
    'event-washington-fete-nationale-du-4-juillet',  # mont Rushmore
    'event-new-york-parade-de-la-saint-patrick',  # Chicago
    'event-port-au-prince-carnaval-d-haiti',  # Jacmel
    'event-salvador-de-bahia-carnaval-de-salvador',  # Rio
    'event-lafayette-festival-international-de-louisiane',  # un artiste, à Washington
    'event-aparecida-fete-de-notre-dame-d-aparecida',  # une église de Salvador
}
# Regardées une à une : l'article français n'a pas de photo, celle-ci (fiche Wikidata) ou celle de l'article anglais montre la fête.
CHOISIES = {
    'event-quebec-carnaval-de-quebec': {'image': 'Carnival 1.jpg'},
    'event-san-diego-comic-con-de-san-diego': {'image': 'San Diego Convention Center (7584114534).jpg'},
    'event-toronto-festival-international-du-film-de-toronto': {'image': 'Lightbox 2010-09-11 I.JPG'},
    'event-montreal-festival-international-de-jazz-de-montreal': {'image': 'Festival International de Jazz de Montréal 2.jpg'},
    'event-buenos-aires-bafici': {'image': 'BAFICI-2008.JPG'},
    'event-montreal-osheaga': {'image': '2012-08-03 Osheaga Festival Parc Jean-Drapeau Montreal.jpg'},
    'event-telluride-festival-du-film-de-telluride': {'image': 'Telluride Film Festival in Colorado (5614319836).jpg'},
    'event-quebec-fete-nationale-du-quebec-saint-jean': {'image': 'Fête nationale du Quebec.jpg'},
    'event-carthagene-des-indes-festival-du-film-de-carthagene': {'image': 'Statue India Catalina FICCI.JPG'},
    'event-aguascalientes-feria-de-san-marcos': {'image': 'Feria Nacional de San Marcos 2012 5.jpg'},
    'event-punxsutawney-jour-de-la-marmotte': {'image': 'Groundhog Day, Punxsutawney, 2013-1.jpg'},
    'event-stratford-festival-de-stratford': {'image': 'Festival theatre, Stratford.jpg'},
    'event-gramado-festival-du-film-de-gramado': {'image': 'Kikito Bronze e Imbuia.jpg'},
    'event-pointe-a-pitre-carnaval-de-guadeloupe': {'image': 'Carnaval de Saint-François 2013 01.JPG'},
    'event-montevideo-defile-des-llamadas': {'image': 'Desfile de Llamadas 2020 - Barrio Sur - Montevideo - Uruguay 200214-1020478-jikatu (49538047998).jpg'},
    'event-grand-bourg-terre-de-blues-marie-galante': {'image': 'Vue latérale de la scène à Terre de Blues 2014.jpg'},
    'event-mexico-fete-de-la-vierge-de-guadalupe': {'image': 'Virgen de guadalupe1.jpg'},
    'event-calgary-stampede-de-calgary': {'en': 'Calgary Stampede'},
    'event-anchorage-depart-de-l-iditarod': {'en': 'Iditarod Trail Sled Dog Race'},
    'event-indianapolis-500-miles-d-indianapolis': {'en': 'Indianapolis 500'},
    'event-miami-ultra-music-festival': {'en': 'Ultra Music Festival'},
    'event-la-havane-festival-du-nouveau-cinema-latino-americain': {'en': 'Havana Film Festival'},
    'event-montreal-francos-de-montreal': {'en': 'Les Francos de Montréal'},
    'event-saint-tite-festival-western-de-saint-tite': {'en': 'Festival Western de Saint-Tite'},
    'event-fort-de-france-tour-des-yoles-rondes': {'en': 'Le Tour de Yoles Rondes de Martinique'},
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
        wanted['event-' + event['id']] = CHOISIES.get('event-' + event['id'], {'fr': event['wikipedia']})
    for name in ('resorts.ts', 'resortsAmerica.ts'):
        for line in (DATA / 'ski' / name).read_text(encoding='utf-8').splitlines():
            if line.startswith('  ["Q'):
                row = json.loads(line.rstrip().rstrip(','))
                if row[9]:
                    wanted['ski-' + row[0]] = {'fr': row[9]}
    (CACHE / 'cat-in.json').write_text(json.dumps(wanted, ensure_ascii=False), encoding='utf-8')
    print(len(wanted), 'lieux')


def write():
    out = DATA / 'catalog' / 'photoCredits.ts'
    photos = json.loads((CACHE / 'cat-photos.json').read_text(encoding='utf-8'))
    # Un lieu retiré du catalogue perd sa photo.
    wanted = json.loads((CACHE / 'cat-in.json').read_text(encoding='utf-8'))
    places = ''.join(path.read_text(encoding='utf-8') for path in (DATA / 'catalog').glob('*.ts') if path != out and not path.name.endswith('.test.ts'))
    known = lambda k: k in wanted or re.search(rf"'{k.rsplit('-', 1)[-1]}'", places, re.I) is not None
    rows = [f'  {json.dumps(k)}: {json.dumps(v, ensure_ascii=False, separators=(",", ":"))},\n' for k, v in sorted(photos.items()) if known(k) and k not in ECARTEES]
    out.write_text('// GÉNÉRÉ par docs/photos/catalogue.py depuis Wikimedia Commons : ne pas modifier à la main.\n'
                   "import type { CommonsPhoto } from '@/domain/placePhotos';\n\n"
                   '/** Photo, auteur et licence : lieux du catalogue (leur identifiant), fêtes (« event-… »), stations (« ski-Q… »). */\n'
                   '// prettier-ignore\nexport const CATALOG_PHOTOS: Readonly<Record<string, CommonsPhoto>> = {\n' + ''.join(rows) + '};\n', encoding='utf-8')
    print(len(rows), 'photos,', out.stat().st_size // 1024, 'Ko')


if __name__ == '__main__':
    {'preparer': prepare, 'ecrire': write}[sys.argv[1]]()
