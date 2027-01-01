#!/usr/bin/env python3
"""
Pages « pays » de « Je cherche des idées » : public/pays/<code>.json, un résumé pays.json, et les listes du monde et des continents.
    VILLES_CACHE=… GEONAMES=… python3 -Iu docs/villes/pays.py choisir   écrit pays-photos.json (les photos à créditer d'abord)
    VILLES_CACHE=… python3 -Iu docs/villes/ranger.py photos             lit leurs auteurs et licences
    VILLES_CACHE=… GEONAMES=… python3 -Iu docs/villes/pays.py           écrit les fichiers
Incontournables : les lieux les plus courus (docs/popularite ; relevés des « tops », lieux.py et guides.py), en variant les genres. Insolites : insolites.py.
Villes et dessins : grandes.py et planches.py. « Connu » n'est jamais une note. Sans photo créditée, un lieu n'entre pas.
"""
import importlib.util
import json
import math
import os
import re
import shutil
import sys
from collections import defaultdict
from pathlib import Path

import numpy as np
from scipy.spatial import cKDTree

HERE = Path(__file__).resolve().parent
ROOT = HERE.parent.parent


def load(name):
    spec = importlib.util.spec_from_file_location(name, HERE / f'{name}.py')
    module = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(module)
    return module


ranger, grandes, insolites = load('ranger'), load('grandes'), load('insolites')
lieux, CACHE = ranger.lieux, ranger.CACHE
GEONAMES = Path(os.environ.get('GEONAMES', '/tmp/geonames'))
SHOWN = 60
# « Ville », « randonnée », « montagne russe »… ont leur top : ici, seulement ce que l'on va voir.
SKIPPED = {'city', 'hike', 'coaster', 'spatown', 'spa', 'village'}
CAP = {'sacred': 9, 'museum': 9, 'castle': 9, 'unesco': 12, 'mountain': 7, 'island': 6, 'lake': 3, 'bridge': 4, 'stadium': 2, 'square': 4, 'theatre': 4, 'ski': 3, 'cemetery': 5, 'monument': 9, 'tower': 4}
# Insolites : ce qui surprend d'abord ; un château ou une église n'y sont qu'en petit nombre.
ODD_CAP = {'rock': 9, 'art': 8, 'ghosttown': 8, 'tree': 6, 'cave': 7, 'ship': 5, 'mine': 5, 'ruins': 8, 'street': 6, 'museum': 8, 'cemetery': 4, 'hotspring': 5, 'nature': 8, 'library': 4, 'park': 4}
# Ce qui surprend passe devant ce que tous les pays ont.
ODD_FIRST = {**dict.fromkeys(('rock', 'tree', 'ghosttown', 'art', 'ship', 'mine', 'cave', 'hotspring', 'street'), 3), **dict.fromkeys(('ruins', 'cemetery', 'museum', 'library', 'tower', 'nature', 'park', 'zoo', 'train', 'canyon', 'volcano'), 1.5)}
# Pays où le ministère français des Affaires étrangères déconseille tout voyage, ou presque (à revoir) : ils gardent leur page, avec ses
# conseils officiels, mais le monde et les continents ne les mettent pas en avant.
NOT_PUSHED = set('AF BF BY CF HT IL IQ IR KP LY ML NE PS RU SD SO SS SY UA VE YE'.split())
# Articles traduits en série : leur nombre ne dit pas leur renommée (Montsoreau ×2, Cocoon Tower, lac de Laach, Mirante do Vale, Bazardüzü).
INFLATED = {'Q1143049', 'Q36698440', 'Q1030463', 'Q549267', 'Q42258', 'Q725591'}
# L'État qui a demandé le classement à l'UNESCO n'est pas celui où l'on se trouve : Jérusalem, proposée par la Jordanie.
ELSEWHERE = {('Q213274', 'JO')}
# À cheval sur deux pays : celui par où l'on y va d'habitude passe devant.
SECOND = {'CN', 'LA'}
# Lieux de recueillement, disparus ou dangereux : pas dans une liste d'envies.
# Territoires dont la fiche d'un lieu donne le pays souverain : ils ont leur propre page.
TERRITORIES = set('GP MQ GF RE YT PF NC MF BL PM WF TF AW CW SX BQ GL FO GI JE GG IM BM KY VG TC AI MS FK SH IO PN GS PR VI GU MP AS HK MO SJ AX NF CX CC NU CK TK EH'.split())
GRAVE = re.compile(insolites.SOMBRE.pattern + r'|auschwitz|birkenau|dachau|buchenwald|mauthausen|treblinka|tchernobyl|chernobyl|pripiat|tuol sleng|killing|anıtkabir|mausolée de (lénine|mao|kim)|sealand|navasse|utøya|bois du cazier|lac tchad|heard-et-macdonald|grasberg|nous sommes nos montagnes|colosse de rhodes|temple de jérusalem|navires de nemi|forêts primaires de hêtres|virunga|diavik|colline verdoyante', re.I)


def tops():
    """Les relevés des « tops » : {identifiant: (genre, nom, [pays], lat, lon, articles, photo)}, et combien il y en a par pays et par genre."""
    order = {k: i for i, k in enumerate([*lieux.GENRES, 'village', 'unesco'])}
    found, count = {}, defaultdict(lambda: defaultdict(int))
    for path in sorted((ROOT / 'src/data/catalog/tops/rows').glob('*.ts'), key=lambda p: order.get(p.stem, 50)):
        for line in path.read_text(encoding='utf-8').splitlines():
            if not line.startswith('  ["Q'):
                continue
            q, name, town, where, lat, lon, fame, photo, *_ = json.loads(line.strip().rstrip(','))
            lands = sorted({grandes.OVERSEAS.get(area[3:], area[:2]) if area.startswith('FR:') else area[:2] for area in where.split('|')})
            for land in lands:
                count[land][path.stem] += 1
            if path.stem not in SKIPPED and (lat or lon):
                found.setdefault(q, (path.stem, name, lands, lat, lon, fame, photo))
    return found, count


TOWNS = json.loads((CACHE / 'villes.json').read_text(encoding='utf-8'))
FAR = {**grandes.OVERSEAS, 'Polynésie française': 'PF', 'Nouvelle-Calédonie': 'NC', 'Terres australes et antarctiques françaises': 'TF', 'Wallis et Futuna': 'WF',
       'Saint-Pierre-et-Miquelon': 'PM', 'Saint-Martin': 'MF', 'Saint-Barthélemy': 'BL', 'Île de Clipperton': 'PF'}
LAND = [FAR.get(t[2], t[1]) if t[1] == 'FR' else t[1] for t in TOWNS]
on_globe = lambda lat, lon: np.c_[np.cos(np.radians(lat)) * np.cos(np.radians(lon)), np.cos(np.radians(lat)) * np.sin(np.radians(lon)), np.sin(np.radians(lat))]
TREE = cKDTree(on_globe(np.array([t[3] for t in TOWNS]), np.array([t[4] for t in TOWNS])))


def nearest(places):
    """Le pays de la ville la plus proche de chaque lieu : une première idée, que Wikidata confirme ensuite."""
    ids = list(places)
    _, index = TREE.query(on_globe(np.array([places[q]['lat'] for q in ids]), np.array([places[q]['lon'] for q in ids])))
    return {q: LAND[i] for q, i in zip(ids, index)}


def base_town(land, lat, lon):
    """La ville où poser son voyage : proche, et la plus grande possible. '' : aucune à moins de soixante kilomètres."""
    far, index = TREE.query(on_globe(np.array([lat]), np.array([lon]))[0], k=60, distance_upper_bound=60 / 6371)
    near = [(d * 6371 + 1) / max(TOWNS[i][5], 200) ** 0.3 for d, i in zip(far, index) if i < len(TOWNS)]
    ranked = sorted((score, i) for score, i in zip(near, index) if LAND[i] == land)
    return TOWNS[ranked[0][1]][0] if ranked else ''


def official(ids):
    """Pays écrits sur la fiche Wikidata (P17)."""
    def read(known, r):
        known[lieux.short(r['i'])].append(r['cc'])
    return grandes.saved('pays-lieux.json', ids, 'SELECT ?i ?cc WHERE { VALUES ?i { %s } ?i wdt:P17 ?c . ?c wdt:P297 ?cc }', lambda q: 'wd:' + q, read)


def measured(ids):
    """Superficie en km² (P2046), et les œuvres d'une collection (P195) : ni une île grande comme un pays, ni une statue de musée ne se « visitent »."""
    def read(known, r):
        known[lieux.short(r['i'])].append(float(r['a']) if 'a' in r else 'collection')
    return grandes.saved('pays-mesures.json', ids, 'SELECT ?i ?a WHERE { VALUES ?i { %s } { ?i p:P2046/psn:P2046/wikibase:quantityAmount ?m . BIND(?m / 1000000 AS ?a) } UNION { ?i wdt:P195 ?c } }', lambda q: 'wd:' + q, read)


plain = grandes.plain
surprise = lambda row: math.log2(1 + row[5]) + ODD_FIRST.get(row[0], 0) + (0.5 if row[7] else 0)


def varied(rows, cap, count):
    """Les premiers, sans qu'un genre prenne tout ; un même nom ou une même photo ne sort qu'une fois."""
    used, seen, out = defaultdict(int), set(), []
    for row in rows:
        kind, name, photo = row[0], re.sub(r'\W+', ' ', row[2].lower()).strip(), row[6] and row[6][0]
        # « Taj Mahal » et « Mausolée du Taj Mahal » : le même endroit.
        same = any(k[2] == row[2] or (abs(k[3] - row[3]) < 0.004 and abs(k[4] - row[4]) < 0.004 and (kind == 'unesco' or k[0] == 'unesco')) or (abs(k[3] - row[3]) < 0.0003 and abs(k[4] - row[4]) < 0.0003) for k in out)
        if used[kind] >= cap.get(kind, 6) or name in seen or (photo and photo in seen) or same:
            continue
        used[kind] += 1
        seen |= {name, photo or name}
        out.append(row)
        if len(out) == count:
            break
    return out


def main(only_choose):
    known, count = tops()
    all_places = {}
    for zone in (*ranger.ZONES, 'guides'):
        if not (CACHE / f'lieux-{zone}.json').exists():
            continue
        for q, p in json.loads((CACHE / f'lieux-{zone}.json').read_text(encoding='utf-8')).items():
            p = {**p, 'n': ranger.popular(q, p['n'])}
            if p['n'] >= 2 and q not in known and q not in lieux.FERMES and q not in ranger.DROPPED:
                all_places.setdefault(q, p)
    near = nearest(all_places)
    by = defaultdict(list)
    for q, p in all_places.items():
        by[near[q]].append(q)
    odd = {q: p for q, p in json.loads((CACHE / 'insolites.json').read_text(encoding='utf-8')).items() if q not in lieux.FERMES}
    candidates = {q for ids in by.values() for q in sorted(ids, key=lambda q: (-all_places[q]['n'], q))[:110]}
    candidates |= {q for q in all_places if near[q] in TERRITORIES}
    lands = official(candidates)
    where_known = nearest({q: {'lat': row[3], 'lon': row[4]} for q, row in known.items()})
    sizes = measured({q for q, row in known.items() if row[5] >= 15} | {q for q in candidates if all_places[q]['n'] >= 15})
    countries = {plain(name) for name in re.findall(r'^  [A-Z]{2}: \["([^"]+)"', (ROOT / 'src/data/townCountries.ts').read_text(encoding='utf-8'), re.M)}
    towns_named = defaultdict(list)
    for t in TOWNS:
        towns_named[plain(t[0])].append(t)

    def visited(q, kind, name, lat, lon):
        """Un lieu que l'on va voir : ni un pays, ni une ville, ni une île grande comme un pays, ni une œuvre de musée."""
        size = sizes.get(q) or []
        if plain(name) in countries or 'collection' in size or max([s for s in size if s != 'collection'], default=0) > (15_000 if kind == 'island' else 90_000):
            return False
        if kind in SKIPPED or re.match(r'(aéroport|préfecture|province|comté|région|département|district|municipalité|ville|commune)\b', name, re.I):
            return False
        # Une île déserte loin de tout ne se visite pas.
        if kind in ('island', 'volcano') and not any(d * 6371 < 80 and TOWNS[i][5] >= 300 for d, i in zip(*TREE.query(on_globe(np.array([lat]), np.array([lon]))[0], k=12))):
            return False
        return kind not in ('unesco', 'ruins', 'island', 'sacred', 'castle') or not any(abs(t[3] - lat) < 0.2 and abs(t[4] - lon) < 0.3 and t[5] > (3_000 if kind == 'unesco' else 15_000) for t in towns_named[plain(name)])
    named = ranger.names({**{q: 0 for q in candidates}, **odd})
    credited = json.loads((CACHE / 'credits.json').read_text(encoding='utf-8'))
    others = json.loads((CACHE / 'autres-photos.json').read_text(encoding='utf-8')) if (CACHE / 'autres-photos.json').exists() else {}

    def photo(q, file):
        """La photo de la fiche, sinon celle de l'article (ranger.other_pictures) ; 0 : aucune de montrable, None : pas encore demandé."""
        mine = 0 if not file or ranger.photos.NOT_PHOTO.search(file) else credited.get(file, None if only_choose else 0)
        return ranger.without_mail(mine if mine is None else mine or credited.get(others.get(q)) or 0)

    famous, strange = defaultdict(list), defaultdict(list)
    for q, (kind, name, where, lat, lon, fame, shot) in known.items():
        if not visited(q, kind, name, lat, lon):
            continue
        for land in [where_known[q]] if where_known[q] in TERRITORIES else where:
            if (q, land) in ELSEWHERE:
                continue
            famous[land].append([kind, q, name, lat, lon, fame, shot])
    for q in candidates:
        p = all_places[q]
        if q in named and visited(q, p['k'], named[q], p['lat'], p['lon']):
            for land in {near[q]} if near[q] in TERRITORIES else set(lands.get(q) or [near[q]]):
                famous[land].append([p['k'], q, named[q], p['lat'], p['lon'], p['n'], photo(q, p['img'])])
    for rows in famous.values():
        for row in rows:
            row[5] = min(row[5], 30) if row[1] in INFLATED else row[5]
    away = nearest(odd)
    for q, p in odd.items():
        if q in named and p['n'] <= (45 if p['k'] in ODD_FIRST else 18):
            for land in [away[q]] if away[q] in TERRITORIES else p['cc'] or [away[q]]:
                strange[land].append([p['k'], q, named[q], p['lat'], p['lon'], p['n'], photo(q, p['img']), re.sub(r'\b(?:du|de) dème de ', 'de ', p.get('d', ''))])

    big = json.loads((CACHE / 'grandes.json').read_text(encoding='utf-8'))
    info = {r[0]: r[8] for r in (line.split('\t') for line in (GEONAMES / 'countryInfo.txt').read_text(encoding='utf-8').splitlines() if not line.startswith('#'))}
    planches = load('planches')
    drawn = {path.stem for path in (ROOT / 'public/villes-dessins').glob('*.webp')}
    pages, wanted = {}, []
    for land in sorted(big):
        clean = lambda rows: sorted((r for r in rows if r[6] != 0 and not GRAVE.search(r[2])), key=lambda r: (-r[5], r[1]))
        surprising = lambda rows: sorted(clean(rows), key=lambda r: -surprise(r))
        best = varied(clean(famous[land]), CAP, 90 if only_choose else SHOWN)
        mine = {r[1] for r in best[:SHOWN]}
        rare = varied([r for r in surprising(strange[land]) if r[1] not in mine], ODD_CAP, 90 if only_choose else SHOWN)
        wanted += [r[1] for r in best + rare if r[6] is None]
        best, rare = ([[*r[:7], r[7] if len(r) > 7 else 0, land, base_town(land, r[3], r[4])] for r in rows] for rows in (best, rare))
        pages[land] = {
            'villes': [[t, region, round(lat, 4), round(lon, 4), pop, *([1] if planches.slug(land, t) in drawn else [])] for t, region, lat, lon, pop, _ in big[land]['villes']],
            'lieux': best, 'insolites': rare,
            'tops': sorted(([k, n] for k, n in count[land].items() if n >= 3), key=lambda x: -x[1]),
        }
    print(len(pages), 'pays,', sum(len(p['lieux']) for p in pages.values()), 'incontournables,', sum(len(p['insolites']) for p in pages.values()), 'insolites')
    if only_choose:
        (CACHE / 'pays-photos.json').write_text(json.dumps({q: (all_places.get(q) or odd[q])['img'] for q in wanted}, ensure_ascii=False), encoding='utf-8')
        print(len(set(wanted)), 'photos à créditer')
        return
    out = ROOT / 'public/pays'
    shutil.rmtree(out, ignore_errors=True)
    out.mkdir(parents=True)
    write = lambda name, data: (out / f'{name}.json').write_text(json.dumps(data, ensure_ascii=False, separators=(',', ':')), encoding='utf-8')
    for land, page in pages.items():
        write(land, page)
    # Renommée d'un pays : les articles de ses vingt premiers lieux. Sa photo : le deuxième, le premier est déjà sur l'écran.
    write('pays', [[land, info[land], len(p['villes']), sum(r[5] for r in p['lieux'][:20]), next((r[6] for r in p['lieux'][1:2] + p['lieux'][:1]), 0)] for land, p in pages.items()])

    def together(key, cap, places, most):
        """Une liste du monde ou d'un continent : les premiers de chaque pays, sans qu'un pays prenne tout."""
        rows, taken, used = [], defaultdict(int), set()
        pool = sorted(((r, land) for land in places for r in pages[land][key]), key=lambda x: (-(surprise(x[0]) if key == 'insolites' else x[0][5]), x[0][1], x[1] in SECOND, x[1]))
        for r, land in pool:
            if r[1] not in used and taken[land] < most:
                used.add(r[1])
                taken[land] += 1
                rows.append(r)
        return varied(rows, {k: v * 2 for k, v in cap.items()} | {'default': 12}, 100)
    for zone in ('monde', 'EU', 'AF', 'AS', 'NA', 'SA', 'OC'):
        places = [land for land in pages if land not in NOT_PUSHED and zone in ('monde', info[land])]
        most = 5 if zone == 'monde' else 100 if zone in ('OC', 'SA') else 10
        write(f'monde-{zone}' if zone != 'monde' else zone, {'lieux': together('lieux', CAP, places, most), 'insolites': together('insolites', ODD_CAP, places, most)})
    print(sum(f.stat().st_size for f in out.glob('*.json')) // 1000, 'ko')


if __name__ == '__main__':
    main('choisir' in sys.argv[1:])
