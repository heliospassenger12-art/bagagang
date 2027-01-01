#!/usr/bin/env python3
"""
Relevé des lieux connus AVEC PHOTO autour de toutes les villes (Wikidata, CC0), case d'un degré par case d'un degré.
    VILLES_CACHE=… python3 -Iu docs/villes/lieux.py france|europe|amerique|asie|afrique|oceanie|monde      → $VILLES_CACHE/lieux-<zone>.json (relançable)
Une fiche entre si sa nature est dans GENRES, si elle a un point, une photo, au moins un article, et si elle n'a pas disparu.
Rien n'est écrit de mémoire. Suite : photos.py (auteurs et licences) puis ranger.py (fichiers de l'app).
"""
import hashlib
import json
import os
import sys
import time
import urllib.error
import urllib.parse
import urllib.request
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path

CACHE = Path(os.environ.get('VILLES_CACHE', '/tmp/villes-cache'))
URL = 'https://query.wikidata.org/sparql'
# Le premier genre qui reconnaît la fiche gagne : du plus parlant au plus large.
GENRES = {
    'zoo': 'Q43501', 'aquarium': 'Q2281788', 'waterpark': 'Q740326', 'park': 'Q194195', 'ski': 'Q130003',
    'train': 'Q142031 Q420962 Q498002', 'nationalpark': 'Q46169', 'waterfall': 'Q34038', 'cave': 'Q35509', 'canyon': 'Q150784 Q2042028',
    'glacier': 'Q35666', 'volcano': 'Q8072', 'hotspring': 'Q177380', 'beach': 'Q40080', 'lake': 'Q23397', 'island': 'Q23442', 'viewpoint': 'Q6017969 Q185113',
    'mountain': 'Q8502 Q133056 Q207326', 'castle': 'Q23413 Q751876 Q16560 Q57831 Q1785071 Q91312 Q1343246 Q1365179 Q1408475', 'museum': 'Q33506 Q2087181', 'theatre': 'Q24354 Q153562 Q1060829', 'market': 'Q330284',
    'lighthouse': 'Q39715', 'garden': 'Q1107656 Q167346', 'cityPark': 'Q22698', 'sacred': 'Q16970 Q32815 Q44539 Q44613 Q160742 Q34627',
    'ruins': 'Q839954', 'spa': 'Q4946461', 'tower': 'Q12518', 'oldtown': 'Q676050 Q15243209', 'square': 'Q174782', 'bridge': 'Q12280', 'stadium': 'Q483110',
    'monument': 'Q4989906 Q82117 Q483453 Q38720 Q185187 Q62832 Q143912 Q179700',
}
# Natures trop larges ou hors sujet, avec tout ce qu'elles contiennent.
DEHORS = 'Q39614 Q575759 Q486972 Q34442 Q5503 Q41176x Q3947'.replace('Q41176x ', '')
BOITES = {'france': [(-6, 41, 10, 52)], 'europe': [(-25, 27, 45, 72)], 'amerique': [(-170, -56, -34, 83), (-34, -10, -28, 0), (-34, 62, -17, 83)],
          'asie': [(45, -11, 180, 82), (34, 12, 45, 29), (26, 29, 45, 43)],
          'afrique': [(-26, -36, 52, 27), (-18, 27, 12, 36), (-2, 36, 12, 38), (12, 27, 34, 33)],
          'oceanie': [(110, -50, 180, -10), (-180, -50, -130, 0)]}
OUTRE_MER = [(-62, 14, -60, 17), (-64, 17, -62, 19), (-55, 2, -51, 6), (55, -22, 56, -20), (45, -14, 46, -12), (-57, 46, -56, 48), (-153, -19, -148, -15), (163, -23, 169, -20)]
short = lambda u: u.rsplit('/', 1)[-1]
# Fermés pour de bon ou pour longtemps, tenus à la main (docs/fermes/) : ranger.py, insolites.py et pays.py ne les montrent pas.
FERMES = set(json.loads((Path(__file__).resolve().parent.parent / 'fermes' / 'fermes.json').read_text(encoding='utf-8'))['fermes'])


def ask(query, tries=4, timeout=75):
    saved = CACHE / 'q' / (hashlib.sha1(query.encode()).hexdigest() + '.json')
    if saved.exists():
        return json.loads(saved.read_text(encoding='utf-8'))
    for attempt in range(tries):
        try:
            request = urllib.request.Request(URL, data=urllib.parse.urlencode({'query': query}).encode(),
                                             headers={'User-Agent': 'catalog-builder/1.0', 'Accept': 'application/sparql-results+json'})
            with urllib.request.urlopen(request, timeout=timeout) as answer:
                rows = [{k: v['value'] for k, v in row.items()} for row in json.load(answer)['results']['bindings']]
            saved.parent.mkdir(parents=True, exist_ok=True)
            saved.write_text(json.dumps(rows, ensure_ascii=False), encoding='utf-8')
            time.sleep(0.4)
            return rows
        except urllib.error.HTTPError as error:
            if error.code in (500, 504):  # Trop gros : l'appelant découpe.
                return None
            time.sleep(int(error.headers.get('Retry-After') or 15 * (attempt + 1)))
        except (urllib.error.URLError, TimeoutError, json.JSONDecodeError, ConnectionError):
            time.sleep(8)
    return None


def natures():
    subclass = lambda roots: {short(r['t']) for r in ask('SELECT DISTINCT ?t WHERE { VALUES ?r { %s } ?t wdt:P279* ?r }' % ' '.join('wd:' + q for q in roots.split()))}
    out = subclass(DEHORS)
    known = {}
    for kind, roots in GENRES.items():
        for nature in subclass(roots) - (out - set(roots.split())):
            known.setdefault(nature, kind)
    return known


def rows_in(west, south, east, north):
    query = """SELECT ?i ?n ?p ?img ?t WHERE {
      SERVICE wikibase:box { ?i wdt:P625 ?p . bd:serviceParam wikibase:cornerSouthWest "Point(%s %s)"^^geo:wktLiteral ; wikibase:cornerNorthEast "Point(%s %s)"^^geo:wktLiteral . }
      ?i wikibase:sitelinks ?n ; wdt:P18 ?img ; wdt:P31 ?t . FILTER(?n > 0) FILTER NOT EXISTS { ?i wdt:P576 ?x } }""" % (west, south, east, north)
    rows = ask(query, tries=3)
    if rows is not None:
        return rows
    if east - west < 0.1:
        print('  case abandonnée', west, south, flush=True)
        return []
    x, y = (west + east) / 2, (south + north) / 2
    return [r for box in ((west, south, x, y), (x, south, east, y), (west, y, x, north), (x, y, east, north)) for r in rows_in(*box)]


def towns():
    """Cases où il y a au moins une ville : inutile de fouiller l'océan."""
    return {(int(lon // 1), int(lat // 1)) for lat, lon in json.loads((CACHE / 'points.json').read_text())}


def keep(found, rows, known):
    for r in rows:
        kind = known.get(short(r['t']))
        if not kind or not r['p'].startswith('Point('):
            continue
        q = short(r['i'])
        lon, lat = map(float, r['p'][6:-1].split())
        place = found.setdefault(q, {'n': int(r['n']), 'lat': round(lat, 4), 'lon': round(lon, 4), 'img': urllib.parse.unquote(r['img'].rsplit('/', 1)[-1]).replace('_', ' '), 'k': kind})
        if ORDER[kind] < ORDER[place['k']]:
            place['k'] = kind


ORDER = {kind: index for index, kind in enumerate(GENRES)}


def main(zone):
    known = natures()
    print(len(known), 'natures', flush=True)
    found = {}
    if zone == 'monde':
        # Hors d'Europe : par nature, à partir de trois articles.
        types = sorted(known)
        chunks = [types[i:i + 60] for i in range(0, len(types), 60)]
        def by_type(chunk):
            rows = ask("""SELECT ?i ?n ?p ?img ?t WHERE { VALUES ?t { %s } ?i wdt:P31 ?t ; wdt:P18 ?img ; wdt:P625 ?p ; wikibase:sitelinks ?n .
              FILTER(?n > 2) FILTER NOT EXISTS { ?i wdt:P576 ?x } }""" % ' '.join('wd:' + q for q in chunk), tries=3)
            if rows is None:
                if len(chunk) == 1:
                    print('  nature abandonnée', chunk, flush=True)
                    return []
                half = len(chunk) // 2
                return by_type(chunk[:half]) + by_type(chunk[half:])
            return rows
        jobs, work = chunks, by_type
    else:
        lands = towns()
        jobs = sorted({(x, y) for w, s, e, n in BOITES[zone] for x in range(w, e) for y in range(s, n) if (x, y) in lands}
                      | ({(x, y) for w, s, e, n in OUTRE_MER for x in range(w, e) for y in range(s, n)} if zone == 'france' else set()))
        work = lambda job: rows_in(job[0], job[1], job[0] + 1, job[1] + 1)
    print(len(jobs), 'demandes', flush=True)
    with ThreadPoolExecutor(3) as pool:
        for number, rows in enumerate(pool.map(work, jobs), 1):
            keep(found, rows, known)
            if number % 20 == 0 or number == len(jobs):
                print(number, '/', len(jobs), len(found), 'lieux', flush=True)
    (CACHE / f'lieux-{zone}.json').write_text(json.dumps(found, ensure_ascii=False), encoding='utf-8')


if __name__ == '__main__':
    main(sys.argv[1])
