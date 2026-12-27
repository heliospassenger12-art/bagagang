#!/usr/bin/env python3
"""
Des relevés de lieux.py aux fichiers de l'app : public/lieux/<latitude>_<longitude>.json (une case d'un degré par fichier).
    VILLES_CACHE=… python3 -Iu docs/villes/ranger.py            écrit avec les photos déjà créditées
    VILLES_CACHE=… python3 -Iu docs/villes/ranger.py photos     lit les crédits qui manquent (long : Wikimedia limite le rythme), puis écrit
1. choisit, par quart de degré, les lieux qui ont le plus d'articles, sans qu'un genre prenne toute la place ;
2. lit leur nom (français d'abord) sur Wikidata ; 3. lit l'auteur et la licence de chaque photo sur Wikimedia Commons : sans crédit, pas de photo,
et un lieu sans photo n'entre pas. Les plus connus d'abord. Relançable : chaque réponse est gardée.
"""
import importlib.util
import json
import os
import re
import shutil
import sys
from collections import defaultdict
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path

HERE = Path(__file__).resolve().parent
ROOT = HERE.parent.parent


def load(name, path):
    spec = importlib.util.spec_from_file_location(name, path)
    module = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(module)
    return module


lieux = load('lieux', HERE / 'lieux.py')
CACHE = lieux.CACHE
os.environ['MONDE_CACHE'] = str(CACHE / 'photos')
photos = load('photos', ROOT / 'docs' / 'tops' / 'photos.py')
LANGS = ('fr', 'mul', 'en', 'it', 'es', 'de', 'pt', 'ca', 'nl', 'pl', 'cs', 'sv', 'da', 'nb', 'fi', 'tr', 'ro', 'hr', 'hu')
# Zone : combien de lieux par quart de degré, et à partir de combien d'articles.
ZONES = {'france': (45, 1), 'europe': (22, 2), 'monde': (14, 3)}
PER_KIND = {'sacred': 6, 'mountain': 5, 'bridge': 3, 'stadium': 2, 'square': 4, 'museum': 9, 'castle': 9}


def choose():
    chosen = {}
    for zone, (cap, least) in ZONES.items():
        path = CACHE / f'lieux-{zone}.json'
        if not path.exists():
            continue
        cells = defaultdict(list)
        for q, p in json.loads(path.read_text(encoding='utf-8')).items():
            if q not in chosen and p['n'] >= least:
                cells[(int(p['lat'] * 4 // 1), int(p['lon'] * 4 // 1))].append((q, p))
        busy = {(int(p['lat'] * 4 // 1), int(p['lon'] * 4 // 1)) for p in chosen.values()}
        for cell, places in cells.items():
            if cell in busy:
                continue
            places.sort(key=lambda item: (-item[1]['n'], item[0]))
            count, taken = defaultdict(int), 0
            for q, p in places:
                if taken < cap and count[p['k']] < PER_KIND.get(p['k'], 7):
                    count[p['k']] += 1
                    taken += 1
                    chosen[q] = p
        print(zone, len(chosen), 'lieux choisis', flush=True)
    return chosen


def names(chosen):
    found = {}
    ids = sorted(chosen)
    groups = [ids[i:i + 400] for i in range(0, len(ids), 400)]
    def one(group):
        return lieux.ask('SELECT ?i ?l (LANG(?l) AS ?g) WHERE { VALUES ?i { %s } ?i rdfs:label ?l . FILTER(LANG(?l) IN (%s)) }'
                         % (' '.join('wd:' + q for q in group), ','.join(f'"{g}"' for g in LANGS))) or []
    with ThreadPoolExecutor(3) as pool:
        for number, rows in enumerate(pool.map(one, groups), 1):
            for r in rows:
                found.setdefault(lieux.short(r['i']), {})[r['g']] = r['l']
            if number % 50 == 0:
                print(number, '/', len(groups), 'noms', flush=True)
    out = {}
    for q, by in found.items():
        name = next((by[g] for g in LANGS if g in by), '')
        # Un nom que l'on ne saurait pas lire, ou un numéro d'inventaire, ne sert à personne.
        if name and re.search('[A-Za-zÀ-ÿ]{3}', name) and len(name) <= 90:
            out[q] = name[0].upper() + name[1:]
    return out


def credits(files, ask):
    """Crédits déjà lus ({nom: ligne, ou 0 si la photo n'est pas montrable}), complétés dans l'ordre reçu si `ask`."""
    path = CACHE / 'credits.json'
    known = json.loads(path.read_text(encoding='utf-8')) if path.exists() else {}
    todo = [f for f in files if f not in known]
    print(len(files) - len(todo), 'photos créditées,', len(todo), 'à lire', flush=True)
    for start in range(0, len(todo) if ask else 0, 50):
        group = todo[start:start + 50]
        got = photos.credits(set(group))
        known.update({f: got.get(f, 0) for f in group})
        if start % 1000 == 0 or start + 50 >= len(todo):
            print(start, '/', len(todo), flush=True)
            fresh = path.with_suffix('.tmp')
            fresh.write_text(json.dumps(known, ensure_ascii=False), encoding='utf-8')
            fresh.replace(path)
    return known


def main(ask):
    chosen = choose()
    named = names(chosen)
    (CACHE / 'photos').mkdir(exist_ok=True)
    order = sorted(chosen.items(), key=lambda item: (-item[1]['n'], item[0]))
    credited = credits(list(dict.fromkeys(p['img'] for q, p in order if q in named and not photos.NOT_PHOTO.search(p['img']))), ask)
    tiles, total = defaultdict(list), 0
    for q, p in order:
        photo = credited.get(p['img'])
        if q in named and photo:
            tiles[f"{int(p['lat'] // 1)}_{int(p['lon'] // 1)}"].append([p['k'], q, named[q], p['lat'], p['lon'], p['n'], photo])
            total += 1
    out = ROOT / 'public' / 'lieux'
    shutil.rmtree(out, ignore_errors=True)
    out.mkdir(parents=True)
    size = 0
    for key, rows in tiles.items():
        text = json.dumps(rows, ensure_ascii=False, separators=(',', ':'))
        size += len(text.encode())
        (out / f'{key}.json').write_text(text, encoding='utf-8')
    (ROOT / 'src/data/sightTiles.ts').write_text(
        '// GÉNÉRÉ par docs/villes/ranger.py : ne pas modifier à la main. Cases d\'un degré qui ont un fichier dans public/lieux/ (« 45_6 »).\n'
        f"export const SIGHT_TILES: ReadonlySet<string> = new Set('{' '.join(sorted(tiles))}'.split(' '));\n", encoding='utf-8')
    print(total, 'lieux,', len(tiles), 'fichiers,', size // 1_000_000, 'Mo', flush=True)


if __name__ == '__main__':
    main('photos' in sys.argv[1:])
