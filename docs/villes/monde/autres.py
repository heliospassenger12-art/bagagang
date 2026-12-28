#!/usr/bin/env python3
"""
Les villes et villages d'au moins 1 000 habitants que GeoNames n'a pas : autres.json, lu par villes.py.
    VILLES_CACHE=… MONDE=<dossier de travail> COUNTRY_CODER=<dossier npm> python3 -Iu docs/villes/monde/autres.py
Sources : OpenStreetMap (places.jsonl, tiré de la planète ; ODbL) et Wikidata (wd/*.json, habites.py ; CC0). Entre un lieu avec un nom lisible en
lettres latines, un point, et au moins 1 000 habitants écrits dans la source, ou que la carte range parmi les « villes » (city, town).
N'entrent pas : quartiers, districts, agglomérations, circonscriptions, lieux disparus, ni ce qui est déjà là (même nom à moins de 25 km, ou nom proche tout à côté).
"""
import difflib
import glob
import json
import math
import os
import re
import subprocess
import unicodedata
from collections import Counter, defaultdict
from pathlib import Path

HERE = Path(__file__).resolve().parent
CACHE, WORK = Path(os.environ['VILLES_CACHE']), Path(os.environ['MONDE'])
read = lambda path: json.loads(Path(path).read_text(encoding='utf-8'))
LATIN = re.compile(r'^[^\u0370-\u1dff\u2100-\uffff]+$')
# Chine : « township » ; Égypte et Biélorussie : villages rangés à part.
MORE = {'Q1500350', 'Q125366925', 'Q56436498', 'Q582525', 'Q28122896', 'Q98433835'}
NOT = re.compile(r'neighbo|suburb|district|elector|former|quarter|municipal part|cadastral|count(y|ies)|province|entity|partido|section|upazila|thana|abandon|ghost|destroyed|ancient|historic|housing estate|fictional|region|archaeolog|subdivision|refugee|military|prison|hamlet of|uzlah|hromada|zone of|locality of Berlin|first-level unit|administrative division|okrug|area of London|dong of|village of Taiwan|tea garden|regency|abolished|selsoviet|kingdom|autonomous|borough|barangay|ward of|census division|prefecture|island|conurbation|built-up|urban zone|urban area|metropolitan|agglomeration|big city$|border city', re.I)
SOFT = re.compile(r'big city$|border city|historic|region', re.I)
AREA = re.compile(r'^(la ville|ville|village|hameau|commune|département|zone urbaine|ancien établissement|région|district|sous-district|municipalité|arrondissement|aire|canton|province|agglomération|comté|paroisse|union|gmina|powiat|raïon|quartier|kabupaten|kota|préfecture|municipio|greater|stolitchna|barangay|brgy|poblacion|royaume|zone|secteur|ward|sud de|nord de|centre historique|communauté territoriale|regional|rural|urban|municipality|township|county|city of|town of) |\b(district|county|township|subdistrict|union council|municipality|rural municipality|upazila|division|taluk|tehsil|canton|borough|census|constituency|ward|province|region|selsoviet|poselenie|settlement|hromada|okrug|council|ku|built-up area|urban area|metropolitan area|micropolitan area|parish|prefecture|new area|obchtina|dong|village)$', re.I)
PREFIX = re.compile(r"^(bourg|ville|village|commune) (de |d['’])", re.I)


def norm(text):
    text = ''.join(c for c in unicodedata.normalize('NFD', text) if not '\u0300' <= c <= '\u036f').lower()
    return re.sub(r'\s+', ' ', re.sub(r"[’'`\-_.()]", ' ', text)).strip()


def km(a, b):
    return math.hypot((a[0] - b[0]) * 111, (a[1] - b[1]) * 111 * math.cos(math.radians(a[0])))


clean = lambda text: PREFIX.sub('', re.sub(r'\s*[,(].*$', '', text or '').strip())
# Au-delà, GeoNames les a toutes : ce qui reste est une région, une agglomération ou un arrondissement.
MOST = 300_000
good = lambda text: bool(text) and 2 <= len(text) <= 40 and bool(LATIN.match(text)) and bool(re.search('[A-Za-z]', text)) and not re.search(r'\d{2}|[@/;:=<>"]', text) and not AREA.search(text)


def number(text):
    found = re.match(r'\s*(\d[\d .,\u00a0\u202f]*)', text or '')
    if not found:
        return 0
    text = found[1].strip(' .,')
    text = re.sub(r'[.,](\d{1,2})$', '', text)  # une virgule de décimale
    value = int(re.sub(r'\D', '', text) or 0)
    return value if value < 40_000_000 else 0


def from_map():
    for line in open(WORK / 'places.jsonl', encoding='utf-8'):
        _, gid, lat, lon, tags = line.split('\t', 4)
        tags = json.loads(tags)
        names = [tags.get(k) for k in ('name:fr', 'name', 'name:en', 'int_name', 'name:latin', 'name:ja_rm', 'name:ja-Latn', 'name:ko-Latn', 'name:zh-Latn-pinyin', 'name:zh_pinyin')]
        names = [n for n in dict.fromkeys(clean(n) for n in names) if good(n)]
        people = number(tags.get('population'))
        if names and (people >= 1000 or (tags['place'] in ('city', 'town') and people == 0)):
            yield {'code': f'osm{gid}', 'names': names[:4], 'lat': float(lat), 'lon': float(lon), 'pop': people, 'q': tags.get('wikidata', '')}


def from_wikidata():
    classes = set(read(WORK / 'wd/classes.json')) | set(read(WORK / 'wd/communes.json')) | MORE
    labels = read(WORK / 'wd/noms-classes.json')
    bad = {c for c, label in labels.items() if NOT.search(label) and not SOFT.search(label) and c not in MORE}
    soft = {c for c, label in labels.items() if SOFT.search(label)}
    for path in sorted(glob.glob(str(WORK / 'wd/??.json'))):
        for q, one in read(path).items():
            kinds = set(one['t'])
            if not (kinds & classes) - soft or kinds & bad or not one['c'].startswith('Point('):
                continue
            names = [n for n in dict.fromkeys(clean(n) for n in (one['fr'], one['en'])) if good(n)]
            if names:
                lon, lat = map(float, one['c'][6:-1].split())
                yield {'code': q, 'names': names, 'lat': lat, 'lon': lon, 'pop': one['p'], 'q': q}


# Autour d'une grande ville, un « village » est en fait un de ses quartiers : (habitants, kilomètres).
AROUND = ((2_000_000, 12), (500_000, 7), (100_000, 4))


def main():
    grid, count, out = defaultdict(list), Counter(), []
    cell = lambda lat, lon: (math.floor(lat * 4), math.floor(lon * 4))
    known = set(read(CACHE / 'fiches.json').values()) if (CACHE / 'fiches.json').exists() else set()
    for path in glob.glob(str(HERE.parents[2] / 'public/villes/*.json')):
        for name, country, region, lat, lon, pop, zone, *alias in read(path):
            if (name, lat, lon) not in known:
                known.add((name, lat, lon))
                grid[cell(lat, lon)].append((lat, lon, {norm(re.sub(r' \(.*\)$', '', n)) for n in (name, *alias)}, region, country, zone, pop))
    # Une ville tirée des deux sources garde ses habitants : Wikidata d'abord, puis la carte.
    cities = defaultdict(list)
    for group in list(grid.values()):
        for lat, lon, _, _, _, _, people in group:
            if people >= 100_000:
                cities[cell(lat, lon)].append((lat, lon, next(km_ for least, km_ in AROUND if people >= least)))
    for source, rows in (('wikidata', from_wikidata()), ('carte', from_map())):
        for one in sorted((r for r in rows if r['pop'] <= MOST), key=lambda r: (-r['pop'], r['code'])):
            count[source, 'lus'] += 1
            here, names = (one['lat'], one['lon']), {norm(n) for n in one['names']}
            if one['q'] and one['q'] in known:
                count[source, 'déjà là (même fiche)'] += 1
                continue
            y, x = cell(*here)
            wide = min(4, max(1, math.ceil(1 / max(0.1, math.cos(math.radians(here[0]))))))
            if any(km(here, (lat, lon)) < reach for dy in (-1, 0, 1) for dx in range(-wide, wide + 1) for lat, lon, reach in cities.get((y + dy, x + dx), ())):
                count[source, 'quartier d’une grande ville'] += 1
                continue
            same = False
            for dy in (-1, 0, 1):
                for dx in range(-wide, wide + 1):
                    for lat, lon, others, *_ in grid.get((y + dy, x + dx), ()):
                        far = km(here, (lat, lon))
                        if far < 0.7 or (far < 25 and names & others) or (far < 4 and any(difflib.SequenceMatcher(None, a, b).ratio() > 0.72 for a in names for b in others)):
                            same = True
                            break
                    if same:
                        break
                if same:
                    break
            if same:
                count[source, 'déjà là'] += 1
                continue
            if one['q']:
                known.add(one['q'])
            grid[y, x].append((*here, names, None, None, '', 0))
            count[source, 'nouveaux'] += 1
            out.append(one)
    run = subprocess.run(['node', str(HERE / 'pays.mjs')], input='\n'.join(f"{r['lat']}\t{r['lon']}" for r in out), capture_output=True, text=True, check=True, env=os.environ)
    for one, country in zip(out, run.stdout.split('\n'), strict=True):
        one['c'] = country
        # La région n'est écrite que si toutes les villes voisines disent la même.
        y, x = cell(one['lat'], one['lon'])
        near = sorted((km((one['lat'], one['lon']), t[:2]), t[3], t[4], t[5]) for dy in (-1, 0, 1) for dx in (-1, 0, 1) for t in grid.get((y + dy, x + dx), ()) if t[3] is not None)[:10]
        regions = {t[1:3] for t in near}
        one['zone'] = next((t[3] for t in near if t[2] == country), '')
        one['r'] = near[0][1] if len(near) >= 8 and len(regions) == 1 and near[0][2] == country else ''
    out = [o for o in out if o['c'] and o['c'] != 'FR']
    (CACHE / 'autres.json').write_text(json.dumps([[o['code'], o['names'], o['c'], o['r'], o['pop'], round(o['lat'], 4), round(o['lon'], 4), o['zone']] for o in out], ensure_ascii=False), encoding='utf-8')
    print(dict(count), len(out), 'villes de plus', Counter(o['c'] for o in out).most_common(40), flush=True)


if __name__ == '__main__':
    main()
