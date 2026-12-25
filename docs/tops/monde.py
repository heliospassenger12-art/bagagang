#!/usr/bin/env python3
"""
Relevé du MONDE pour « Les tops », par le service de requêtes de Wikidata (CC0). Une demi-heure.
    python3 -I docs/tops/monde.py          → $MONDE_CACHE/monde.json (relançable : chaque réponse est gardée)
Seuls entrent les lieux qui ont au moins un article Wikipédia écrit par des humains (voir ROBOTS). Rien n'est écrit de mémoire.
"""
import hashlib
import json
import os
import re
import time
import urllib.error
import urllib.parse
import urllib.request
from concurrent.futures import ThreadPoolExecutor
from datetime import date
from pathlib import Path

HERE = Path(__file__).resolve().parent
URL = 'https://query.wikidata.org/sparql'
ROBOTS = {'ceb', 'war', 'sv', 'arz'}
# Natures cherchées, sous-genres compris, moins les branches qui n'ont rien à voir (relues le 25/12/2026).
GENRES = {
    'beach': ('wd:Q40080', ''),
    'hike': ('wd:Q2143825', 'wd:Q231685 wd:Q2293148 wd:Q134986972 wd:Q174713 wd:Q132077151 wd:Q11698842'),
    'park': ('wd:Q194195 wd:Q2416723 wd:Q3363974 wd:Q740326 wd:Q43501 wd:Q3363934 wd:Q642682 wd:Q2281788 wd:Q1443808 wd:Q491675', ''),
    # Ajoutés le 25/12/2026. Troisième valeur : nombre de sites Wikimedia à partir duquel un lieu est lu (robots compris).
    'mountain': ('wd:Q8502', '', 14), 'volcano': ('wd:Q8072', '', 5), 'lake': ('wd:Q23397', '', 9), 'waterfall': ('wd:Q34038', '', 3),
    'island': ('wd:Q23442', '', 14), 'cave': ('wd:Q35509', '', 3), 'canyon': ('wd:Q150784', '', 3), 'nationalpark': ('wd:Q46169', '', 5),
    'glacier': ('wd:Q35666', '', 5), 'hotspring': ('wd:Q177380 wd:Q83471', '', 2),
    'castle': ('wd:Q23413 wd:Q751876 wd:Q16560', '', 6), 'sacred': ('wd:Q16970 wd:Q32815 wd:Q44539', '', 8),
    'ruins': ('wd:Q839954', '', 6), 'bridge': ('wd:Q12280', '', 5), 'tower': ('wd:Q11303 wd:Q12518', '', 7), 'lighthouse': ('wd:Q39715', '', 2),
    'museum': ('wd:Q33506', '', 7), 'garden': ('wd:Q1107656', '', 4), 'theatre': ('wd:Q24354 wd:Q153562', '', 5),
    'stadium': ('wd:Q483110', '', 9), 'market': ('wd:Q330284', '', 3), 'ski': ('wd:Q130003', '', 2), 'spa': ('wd:Q4946461', '', 2),
    'train': ('wd:Q142031 wd:Q420962 wd:Q498002', '', 2), 'coaster': ('wd:Q204832', '', 2), 'city': ('wd:Q515', '', 70),
}
# Le patrimoine mondial n'est pas une nature mais une protection (P1435).
UNESCO = 'wd:Q9259'
# Villages membres d'une association de « plus beaux villages » (P463) : France, Italie, Espagne, Wallonie, Québec, Japon.
VILLAGES = 'wd:Q1010307 wd:Q127107 wd:Q5576414 wd:Q2670215 wd:Q2310710 wd:Q7752364'
# Les 11 villes d'eaux classées ensemble par l'UNESCO en 2021 (docs/spas/README.md), par leur article anglais.
VILLES_DEAUX = ('Baden_bei_Wien', 'Spa,_Belgium', 'Františkovy_Lázně', 'Karlovy_Vary', 'Mariánské_Lázně', 'Vichy', 'Bad_Ems', 'Baden-Baden',
                'Bad_Kissingen', 'Montecatini_Terme', 'Bath,_Somerset')
# Les plus connus par genre : au-delà, le relevé n'apporte plus rien aux tops.
PAR_GENRE = 7000
CACHE = Path(os.environ.get('MONDE_CACHE', '/tmp/monde-cache'))
# Codes ISO qui désignent le Royaume-Uni entier ou un groupe de nations : on garde Angleterre, Écosse, Galles, Irlande du Nord.
PAS_REGIONS = {'GB-UKM', 'GB-GBN', 'GB-EAW'}
DISPARU = re.compile(r'\b(former|defunct|abandoned|closed|demolished|proposed|planned|unbuilt|cancell?ed|fictional|ancien|ancienne|abandonné|abandonnée|fermé|disparu|fictif|fictive|projet)\b', re.I)
short = lambda u: u.rsplit('/', 1)[-1]


def ask(query):
    saved = CACHE / (hashlib.sha1(query.encode()).hexdigest() + '.json')
    if saved.exists():
        return json.loads(saved.read_text(encoding='utf-8'))
    rows = download(query)
    CACHE.mkdir(parents=True, exist_ok=True)
    saved.write_text(json.dumps(rows, ensure_ascii=False), encoding='utf-8')
    return rows


def download(query):
    for wait in (5, 20, 60, None):
        try:
            data = urllib.parse.urlencode({'query': query}).encode()
            request = urllib.request.Request(URL, data=data, headers={'User-Agent': 'catalog-builder/1.0',
                                                                       'Accept': 'application/sparql-results+json'})
            with urllib.request.urlopen(request, timeout=90) as response:
                rows = json.loads(response.read())['results']['bindings']
            time.sleep(1)
            return [{k: v['value'] for k, v in row.items()} for row in rows]
        except (urllib.error.HTTPError, TimeoutError, urllib.error.URLError, json.JSONDecodeError) as error:
            print('  attente :', error, flush=True)
            if wait is None:
                raise
            time.sleep(int((getattr(error, 'headers', None) or {}).get('Retry-After') or wait))


def batches(ids, size=400):
    ids = sorted(ids)
    for start in range(0, len(ids), size):
        yield ' '.join('wd:' + i for i in ids[start:start + size])


def main():
    places = {}
    for kind, (roots, out, *least) in GENRES.items():
        # Natures d'abord, puis fiches ayant un article, puis compte des articles : en un seul bloc, le service s'arrête.
        least = least[0] if least else 1
        bad = {q.split(':')[1] for q in out.split()}
        types = {short(r['t']) for r in ask(f'SELECT DISTINCT ?t WHERE {{ VALUES ?root {{ {roots} }} ?t wdt:P279* ?root }}')} - bad
        ids = {}
        for chunk in batches(types, 150):
            for r in ask(f'SELECT DISTINCT ?i ?n WHERE {{ VALUES ?t {{ {chunk} }} ?i wdt:P31 ?t ; wikibase:sitelinks ?n . FILTER(?n >= {least}) }}'):
                ids[short(r['i'])] = int(r['n'])
        kept = sorted(ids, key=lambda q: (-ids[q], q))[:PAR_GENRE if least > 1 else None]
        for q in kept:
            places.setdefault(q, {'genres': [], 'liens': None})['genres'].append(kind)
        print(kind, len(types), 'natures', len(ids), 'fiches,', len(kept), 'lues', flush=True)
    for r in ask(f'SELECT DISTINCT ?i WHERE {{ ?i wdt:P1435 {UNESCO} ; wikibase:sitelinks ?n . FILTER(?n > 2) }}'):
        places.setdefault(short(r['i']), {'genres': [], 'liens': None})['genres'].append('unesco')
    for r in ask(f'SELECT DISTINCT ?i WHERE {{ VALUES ?o {{ {VILLAGES} }} ?i wdt:P463 ?o }}'):
        places.setdefault(short(r['i']), {'genres': [], 'liens': None})['genres'].append('village')
    towns = ' '.join(f'<https://en.wikipedia.org/wiki/{urllib.parse.quote(t, safe=",")}>' for t in VILLES_DEAUX)
    found = ask(f'SELECT ?i WHERE {{ VALUES ?a {{ {towns} }} ?a schema:about ?i }}')
    if len(found) != len(VILLES_DEAUX):
        raise SystemExit(f'villes d\'eaux : {len(found)} fiches trouvées sur {len(VILLES_DEAUX)}')
    for r in found:
        places.setdefault(short(r['i']), {'genres': [], 'liens': None})['genres'].append('spatown')
    print(len(places), 'fiches à lire', flush=True)

    # Les plages choisies à la main peuvent avoir une autre nature (baie, cap) : lues aussi.
    for name in ('plages', 'randonnees'):
        data = json.loads((HERE.parent / name / 'liste.json').read_text(encoding='utf-8'))
        for row in data[name] + data['reserve']:
            if row.get('qid'):
                places.setdefault(row['qid'], {'genres': [], 'liens': None})
    # On compte ici, pas dans la requête : le service s'arrête quand on lui demande de trier les sites.
    def sites(chunk):
        return ask(f'SELECT ?i ?w WHERE {{ VALUES ?i {{ {chunk} }} ?a schema:about ?i ; schema:isPartOf ?w }}')
    with ThreadPoolExecutor(3) as pool:
        for rows in pool.map(sites, batches(places)):
            for row in rows:
                site = row['w'].removeprefix('https://').strip('/')
                if site.endswith('.wikipedia.org') and site.split('.')[0] not in ROBOTS:
                    places[short(row['i'])]['liens'] = (places[short(row['i'])]['liens'] or 0) + 1
    places = {q: p for q, p in places.items() if p['liens']}
    print(len(places), 'lieux avec un vrai article', flush=True)

    for place in places.values():
        place.update(pays=[], regions=[], natures=[])
    def details(chunk):
        head = f'VALUES ?i {{ {chunk} }}'
        names = {}
        for row in ask(f"""SELECT ?i ?l (LANG(?l) AS ?g) WHERE {{ {head} ?i rdfs:label ?l .
            FILTER(LANG(?l) IN ("fr","mul","en","de","es","it","pt","ca","nl")) }}"""):
            names.setdefault(short(row['i']), {})[row['g']] = row['l']
        for q, found in names.items():
            places[q]['nom'] = next((found[g] for g in ('fr', 'mul', 'en', 'it', 'es', 'pt', 'ca', 'de', 'nl') if g in found), None)
        for row in ask(f"""SELECT ?i ?k ?v WHERE {{ {head}
            {{ ?i wdt:P625 ?v . BIND("point" AS ?k) }} UNION {{ ?i wdt:P18 ?v . BIND("image" AS ?k) }}
            UNION {{ ?i wdt:P576 ?v . BIND("fini" AS ?k) }} UNION {{ ?i wdt:P3999 ?v . BIND("fini" AS ?k) }} }}"""):
            place = places[short(row['i'])]
            if row['k'] == 'image':
                place.setdefault('image', urllib.parse.unquote(row['v'].rsplit('/', 1)[-1]).replace('_', ' '))
            elif row['k'] == 'fini':
                place['fini'] = True
            elif row['v'].startswith('Point(') and 'lat' not in place:
                lon, lat = row['v'][6:-1].split()
                place['lat'], place['lon'] = round(float(lat), 4), round(float(lon), 4)
        for row in ask(f'SELECT DISTINCT ?i ?c WHERE {{ {head} ?i wdt:P17 ?p . OPTIONAL {{ ?p wdt:P297 ?iso }} BIND(IF(?p = wd:Q29999, "NL", ?iso) AS ?c) FILTER(BOUND(?c)) }}'):
            places[short(row['i'])]['pays'].append(row['c'])
        for row in ask(f'SELECT DISTINCT ?i ?t WHERE {{ {head} ?i wdt:P31 ?t }}'):
            places[short(row['i'])]['natures'].append(short(row['t']))
        for row in ask(f'''SELECT ?i ?w ?t WHERE {{ {head} ?a schema:about ?i ; schema:isPartOf ?w ; schema:name ?t .
            VALUES ?w {{ <https://fr.wikipedia.org/> <https://en.wikipedia.org/> <https://es.wikipedia.org/> <https://it.wikipedia.org/>
            <https://de.wikipedia.org/> <https://pt.wikipedia.org/> <https://ca.wikipedia.org/> <https://nl.wikipedia.org/> }} }}'''):
            places[short(row['i'])].setdefault('articles', {})[row['w'][8:10]] = row['t']
        towns = {}
        for row in ask(f"""SELECT DISTINCT ?i ?c ?l ?x WHERE {{ {head} ?i wdt:P131 ?c . ?c rdfs:label ?l . FILTER(LANG(?l) = "fr")
            OPTIONAL {{ ?c wdt:P300 ?x }} }}"""):
            towns.setdefault(short(row['i']), {})[row['c']] = '' if 'x' in row else row['l']
        for q, found in towns.items():  # une seule commune, pas une région
            if len(found) == 1:
                places[q]['commune'] = next(iter(found.values()))
        print('.', end='', flush=True)
    with ThreadPoolExecutor(3) as pool:
        list(pool.map(details, batches(places)))
    print()

    # La description dit parfois « ancien parc » sans qu'aucune date de fermeture soit notée.
    def described(chunk):
        return ask(f'SELECT ?i ?d WHERE {{ VALUES ?i {{ {chunk} }} ?i schema:description ?d . FILTER(LANG(?d) IN ("fr","en")) }}')
    with ThreadPoolExecutor(3) as pool:
        for rows in pool.map(described, batches(places)):
            for row in rows:
                if DISPARU.search(row['d']):
                    places[short(row['i'])]['ancien'] = True
    # Remonter commune → département → région, étage par étage (« wdt: » ignore déjà les valeurs remplacées).
    parents, regions = {}, {}
    def climb(chunk):
        head = f'VALUES ?x {{ {chunk} }}'
        return (ask(f'SELECT ?x ?p WHERE {{ {head} ?x wdt:P131 ?p . MINUS {{ ?p wdt:P576 ?d }} }}'),
                ask(f"""SELECT ?x ?c ?l (LANG(?l) AS ?g) WHERE {{ {head} ?x wdt:P300 ?c ; rdfs:label ?l . FILTER(LANG(?l) IN ("fr","en")) }}"""))
    todo = set(places)
    for level in range(9):
        with ThreadPoolExecutor(3) as pool:
            for up, coded in pool.map(climb, batches(todo)):
                for row in up:
                    parents.setdefault(short(row['x']), []).append(short(row['p']))
                for row in coded:
                    if row['c'] in PAS_REGIONS:
                        continue
                    region = regions.setdefault(short(row['x']), {'code': row['c'], 'nom': row['l']})
                    if row['g'] == 'fr':
                        region['nom'] = row['l']
        done = todo if not level else done | todo
        todo = {p for q in todo for p in parents.get(q, [])} - done
        print('étage', level, len(todo), flush=True)
        if not todo:
            break
    for q, place in places.items():
        # Une région par commune de départ : la plus grande division à code ISO 3166-2 rencontrée en montant.
        found = []
        for start in sorted(parents.get(q, [])):
            best, step, seen = None, [start], set()
            while step:
                coded = sorted(x for x in step if x in regions)
                best = coded[0] if coded else best
                seen.update(step)
                step = sorted({p for x in step for p in parents.get(x, [])} - seen)
            if best and best not in found:
                found.append(best)
        place['regions'] = found
    used = {r for p in places.values() for r in p['regions']}
    regions = {q: r for q, r in regions.items() if q in used}
    countries = {}
    for row in ask('''SELECT ?c ?l ?k WHERE { ?p wdt:P297 ?c ; rdfs:label ?l . FILTER(LANG(?l) = "fr")
        OPTIONAL { ?p wdt:P30 ?q . ?q rdfs:label ?k . FILTER(LANG(?k) = "fr") } }'''):
        entry = countries.setdefault(row['c'], {'nom': row['l'], 'continents': []})
        if row.get('k') and row['k'] not in entry['continents']:
            entry['continents'].append(row['k'])
    out = CACHE / 'monde.json'  # trop lourd pour le dépôt : gen.py n'en garde que les tops
    lines = ',\n'.join(json.dumps(q) + ':' + json.dumps(places[q], ensure_ascii=False, separators=(',', ':'), sort_keys=True) for q in sorted(places))
    out.write_text('{"_":"GÉNÉRÉ par monde.py le %s. Ne pas modifier à la main.",\n"pays":%s,\n"regions":%s,\n"lieux":{\n%s\n}}\n' % (
        f'{date.today():%d/%m/%Y}', json.dumps(countries, ensure_ascii=False, sort_keys=True),
        json.dumps(regions, ensure_ascii=False, sort_keys=True), lines), encoding='utf-8')
    print(len(places), 'lieux,', len(regions), 'régions,', len(countries), 'pays,', out.stat().st_size // 1024, 'Ko')


if __name__ == '__main__':
    main()
