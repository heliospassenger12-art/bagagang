"""Les points des salles de Berlin, UNE fois pour toutes (à relancer si trop de salles manquent) : python3 -I docs/agenda/berlin.py

Kulturdaten.Berlin (CC0) donne l'adresse, OpenStreetMap (© contributeurs, ODbL) le point de CETTE adresse : même rue, même numéro, même
code postal. Sans correspondance exacte, pas de point, et la salle ne s'affiche pas. Écrit berlin.json {identifiant: [lat, lon]}.
"""
import json, re, sys, time, urllib.parse, urllib.request
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
sys.dont_write_bytecode = True
from ailleurs import API, HERE, get, pages


def street(value): return re.sub(r'str\.?$', 'straße', re.sub(r'\bStr\.', 'Straße', value.strip()).replace('strasse', 'straße').replace('Strasse', 'Straße')).strip()


def overpass(query):
    for left in (3, 2, 1, 0):
        try:
            with urllib.request.urlopen(urllib.request.Request('https://overpass.openstreetmap.fr/api/interpreter', data=urllib.parse.urlencode({'data': query}).encode(), headers={'User-Agent': 'catalog-builder'}), timeout=180) as answer: return json.loads(answer.read())['elements']
        except Exception as error:
            print('  encore', type(error).__name__, flush=True)
            if not left: raise
            time.sleep(15)


make = lambda n: f'{API}locations?page={n}&pageSize=500'
asked = {}
for page in pages(make, -(-get(make(1))['data']['totalCount'] // 500)):
    for place in page['data']['locations']:
        a = place.get('address') or {}
        m = re.match(r'(.+?)\s+(\d+\s?[a-zA-Z]?)\b', a.get('streetAddress') or '')
        if not place.get('isVirtual') and m and a.get('postalCode'): asked[place['identifier']] = (street(m[1]), m[2].replace(' ', '').lower(), a['postalCode'].strip())
print(len(asked), 'adresses', flush=True)
found, streets = {}, sorted({a[0] for a in asked.values()})
for n in range(0, len(streets), 40):
    clauses = ''.join(f'nwr["addr:street"="{s}"]["addr:housenumber"](52.3,13.0,52.7,13.8);' for s in streets[n:n + 40] if '"' not in s and '\\' not in s)
    for e in overpass(f'[out:json][timeout:150];({clauses});out tags center;'):
        t, at = e['tags'], e.get('center') or e
        found.setdefault((t['addr:street'], t['addr:housenumber'].replace(' ', '').lower(), t.get('addr:postcode')), [round(at['lat'], 5), round(at['lon'], 5)])
    print(n, len(found), flush=True)
points = {i: found[a] for i, a in sorted(asked.items()) if a in found}
(HERE / 'berlin.json').write_text(json.dumps(points, separators=(',', ':')) + '\n')
print(len(points), 'points')
