"""Stades et salles d'au moins 1 000 places dans le monde, lus sur Wikidata (CC0). Voir README.md.

    python3 -I docs/stades/relever.py <dossier de travail>    écrit docs/stades/stades.json

Les réponses déjà reçues dans le dossier de travail ne sont pas redemandées.
"""
import json
import re
import subprocess
import sys
import threading
import time
import urllib.parse
from pathlib import Path

WORK = Path(sys.argv[1])
OUT = Path(__file__).with_name('stades.json')
TODAY = time.strftime('%Y-%m-%dT00:00:00Z')
BASE = '?i wdt:P1083 ?cap; wdt:P31/wdt:P279* wd:Q1076486. FILTER(?cap>=1000)'
LABELS = 'SERVICE wikibase:label{bd:serviceParam wikibase:language "en".}'
QUERIES = {
    'lieux': 'SELECT ?i ?c ?cap ?end ?fr ?en ?mul ?web WHERE{ %s ?i wdt:P625 ?c. OPTIONAL{?i wdt:P576|wdt:P3999 ?end} OPTIONAL{?i wdt:P856 ?web} '
             'OPTIONAL{?i rdfs:label ?fr FILTER(lang(?fr)="fr")} OPTIONAL{?i rdfs:label ?en FILTER(lang(?en)="en")} OPTIONAL{?i rdfs:label ?mul FILTER(lang(?mul)="mul")}}' % BASE,
    'sports': 'SELECT DISTINCT ?i ?s ?sLabel WHERE{ %s ?i wdt:P641 ?s. %s}' % (BASE, LABELS),
    'genres': 'SELECT DISTINCT ?i ?k ?kLabel WHERE{ %s ?i wdt:P31 ?k. %s}' % (BASE, LABELS),
    'etats': 'SELECT ?i ?stLabel WHERE{?i wdt:P1083 ?cap; wdt:P5816 ?st. FILTER(?cap>=1000) %s}' % LABELS,
    'evenements': 'SELECT DISTINCT ?i WHERE{?i wdt:P1083 ?cap; wdt:P793 ?e. FILTER(?cap>=1000) VALUES ?e {wd:Q331483 wd:Q17781833 wd:Q14905772 wd:Q1057954}}',
    'dates': 'SELECT ?i WHERE{?i wdt:P1083 ?cap. FILTER(?cap>=1000) {?i wdt:P571 ?d FILTER(?d>"%s"^^xsd:dateTime||?d<"1700-01-01T00:00:00Z"^^xsd:dateTime)}UNION{?i wdt:P1619 ?o FILTER(?o>"%s"^^xsd:dateTime)}}' % (TODAY, TODAY),
    'places': 'SELECT ?i ?v ?t WHERE{?i p:P1083 ?s. ?s ps:P1083 ?v; a wikibase:BestRank. OPTIONAL{?s pq:P585 ?t} {SELECT ?i WHERE{?i wdt:P1083 ?c} GROUP BY ?i HAVING(COUNT(DISTINCT ?c)>1)}}',
    **{f'pages-{wiki}': 'SELECT DISTINCT ?i ?t WHERE{ %s ?a schema:about ?i; schema:isPartOf <https://%s.wikipedia.org/>; schema:name ?t.}' % (BASE, wiki) for wiki in ('en', 'fr')},
}
# Démoli, en projet, d'entraînement ou antique : on n'y verra pas de match. Les arènes de corrida n'ont pas de sport dans l'app.
NOT_A_VENUE = re.compile(r'destroy|defunct|former|under construction|unfinished|propos|abandon|project|temporary|archaeolog|ruin|ancient|training|practice|^gym$|health club|bullring|sphaeristerium|water park|lido', re.I)
STANDING = re.compile(r'demolish|ruin|destroyed|abandon|construction$', re.I)
# Sport de Wikidata → sport de l'app (src/domain/sports.ts), dans l'ordre ; « football » ou « hockey » seuls ne disent pas lequel.
SPORTS = [
    (r'american football|canadian football|arena football|flag football|high school football', 'americanFootball'),
    (r'association football|soccer|futsal', 'football'), (r'rugby', 'rugby'), (r'basketball', 'basketball'), (r'handball', 'handball'),
    (r'volleyball', 'volleyball'), (r'ice hockey', 'iceHockey'), (r'table tennis', 'tableTennis'), (r'tennis', 'tennis'),
    (r'track cycling|cycle sport|^cycling|mountain biking|six-day racing', 'cycling'), (r'motorsport|auto racing|motorcycle|motocross|kart racing|stock car|nascar', 'motorsport'),
    (r'athletics|track and field|metres|jump$|vault|discus|shot put', 'athletics'), (r'boxing|wrestling|judo|karate|taekwondo|martial|muay|sambo|sumo|ōzumō|budō|kendo|combat', 'combat'),
    (r'horse|harness racing|flat racing|jump racing|equestrian|show jumping', 'horseRacing'), (r'field hockey', 'fieldHockey'), (r'water polo', 'waterPolo'),
    (r'swimming|diving', 'swimming'), (r'skiing|ski jumping|biathlon|skating|curling|bobsleigh|luge|skeleton|snowboard|nordic combined', 'winterSports'),
    (r'badminton', 'badminton'), (r'^golf', 'golf'), (r'baseball|softball', 'baseball'), (r'cricket', 'cricket'), (r'floorball', 'floorball'), (r'gymnastics', 'gymnastics'), (r'^darts', 'darts'),
]
NOT_THESE = re.compile(r'roller skating|high school football.*', re.I)
# Le genre de la fiche dit aussi le sport quand elle ne le donne pas.
KIND_SPORTS = [(r'association football', 'football'), (r'rugby', 'rugby'), (r'baseball', 'baseball'), (r'cricket', 'cricket'), (r'^indoor ice rink|ice hockey', 'iceHockey'),
               (r'^American football', 'americanFootball'), (r'velodrome', 'cycling'), (r'tennis', 'tennis'), (r'basketball', 'basketball'), (r'volleyball', 'volleyball'),
               (r'horse racing', 'horseRacing'), (r'motorsport', 'motorsport'), (r'athletics', 'athletics'), (r'swimming', 'swimming')]


def ask(name):
    file = WORK / f'{name}.json'
    if file.exists():
        return
    for attempt in range(5):
        done = subprocess.run(['curl', '-s', '-m', '100', '-A', 'catalog-builder', '-H', 'Accept: application/sparql-results+json', '--data-urlencode', 'query=' + QUERIES[name],
                               'https://query.wikidata.org/sparql'], capture_output=True)
        try:
            rows = json.loads(done.stdout)['results']['bindings']
        except (ValueError, KeyError):
            time.sleep(10 * (attempt + 1))
            continue
        file.write_text(json.dumps(rows))
        return
    sys.exit(f'{name} : pas de réponse')


# Wikidata oublie souvent de dire qu'un stade n'existe plus ; les catégories de Wikipédia le disent. « Defunct athletics venues » : on n'y
# court plus, mais le stade est toujours là. Le dossier de travail garde tout ce qui ressemble (`MAYBE`), `GONE` tranche.
MAYBE = re.compile(r'demolish|disestablish|destroyed|defunct|détruit|disparu|démoli', re.I)
GONE = re.compile(r'demolished|disestablish|destroyed (?!during)|^Defunct (?:sports venues|stadiums|(?:indoor )?arenas|buildings)|détruit|disparu|démoli', re.I)


def categories(wiki, titles):
    """Pour chaque titre, ses catégories qui disent peut-être que le lieu n'existe plus. Cinquante pages par demande, une demande à la fois."""
    found, more = {}, {}
    while True:
        query = {'action': 'query', 'format': 'json', 'formatversion': 2, 'prop': 'categories', 'clshow': '!hidden', 'cllimit': 'max', 'titles': '|'.join(titles), **more}
        for _ in range(12):
            done = subprocess.run(['curl', '-s', '-m', '60', '-A', 'catalog-builder', '-w', '\n%header{retry-after}', '--data', urllib.parse.urlencode(query), f'https://{wiki}.wikipedia.org/w/api.php'],
                                  capture_output=True, text=True)
            body, _, wait = done.stdout.rpartition('\n')
            try:
                answer = json.loads(body)
                if 'query' in answer:
                    break
            except ValueError:
                pass
            # Wikipédia dit combien de temps attendre : on lui obéit.
            time.sleep((int(wait) if wait.isdigit() else 20) + 2)
        else:
            sys.exit(f'{wiki} : pas de réponse, relancer plus tard')
        time.sleep(1.5)
        for page in answer['query']['pages']:
            for one in page.get('categories', []):
                name = one['title'].split(':', 1)[1]
                if MAYBE.search(name):
                    found.setdefault(page['title'], []).append(name)
        if 'continue' not in answer:
            return found
        more = answer['continue']


def vanished():
    """Relançable : chaque paquet reçu est gardé dans le dossier de travail."""
    file = WORK / 'disparus.json'
    done = json.loads(file.read_text()) if file.exists() else {}
    seen = set()
    # Une page par stade : l'anglaise, sinon la française.
    for wiki in ('en', 'fr'):
        pages = {row['t']: q for q, row in read(f'pages-{wiki}') if q not in seen}
        seen.update(pages.values())
        titles = sorted(pages)
        for start in range(0, len(titles), 50):
            key = f'{wiki} {start}'
            if key not in done:
                done[key] = {pages[title]: names for title, names in categories(wiki, titles[start:start + 50]).items() if title in pages}
                file.write_text(json.dumps(done))
    return {q for found in done.values() for q, names in found.items() if any(GONE.search(name) for name in names)}


def read(name):
    for row in json.loads((WORK / f'{name}.json').read_text()):
        yield row['i']['value'].rsplit('/', 1)[1], {key: cell['value'] for key, cell in row.items()}


WORK.mkdir(parents=True, exist_ok=True)
threads = [threading.Thread(target=ask, args=(name,)) for name in QUERIES]
for start in range(0, len(threads), 3):
    for one in threads[start:start + 3]:
        one.start()
    for one in threads[start:start + 3]:
        one.join()

# Relus à la main (docs/fermes/) : « q123 » est la ligne d'un stade ajouté ici.
shut = {f'Q{key[1:]}' for key in json.loads((OUT.parent.parent / 'fermes' / 'fermes.json').read_text(encoding='utf-8'))['fermes'] if key[0] in 'Qq'}
gone = {q for q, row in read('etats') if STANDING.search(row['stLabel'])} | {q for q, _ in read('evenements')} | {q for q, _ in read('dates')} | vanished() | shut
kinds, sports, seats = {}, {}, {}
for q, row in read('genres'):
    kinds.setdefault(q, []).append(row['kLabel'])
for q, row in read('sports'):
    if not NOT_THESE.search(row['sLabel']):
        sports.setdefault(q, set()).update([next((ours for theirs, ours in SPORTS if re.search(theirs, row['sLabel'], re.I)), '')])
for q, row in read('places'):
    # « Valeur inconnue » n'est pas un nombre.
    if re.fullmatch(r'\+?[\d.]+', row['v']):
        seats.setdefault(q, []).append((row.get('t', ''), -float(row['v'])))

found = {}
for q, row in read('lieux'):
    point = re.fullmatch(r'Point\((-?[\d.]+) (-?[\d.]+)\)', row['c'])
    name = row.get('fr') or row.get('mul') or row.get('en')
    if q in found or q in gone or 'end' in row or not point or not name or re.fullmatch(r'Q\d+', name) or any(NOT_A_VENUE.search(kind) for kind in kinds.get(q, [])):
        continue
    # Plusieurs nombres de places : le plus récent s'il est daté, sinon le plus petit.
    dated = max(seats[q]) if q in seats else None
    capacity = int(-dated[1] if dated else float(row['cap']) if re.fullmatch(r'\+?[\d.]+', row['cap']) else 0)
    if not 1000 <= capacity <= 300_000 or re.search(r'@|%40', name):
        continue
    plays = sorted({one for one in sports.get(q, ()) if one} or {ours for theirs, ours in KIND_SPORTS for kind in kinds.get(q, []) if re.search(theirs, kind, re.I)})
    web = row.get('web', '')
    found[q] = [q, name[0].upper() + name[1:], round(float(point[2]), 5), round(float(point[1]), 5), capacity, ';'.join(plays), web if re.fullmatch(r'https?://[^\s@%]{4,150}', web) else '']
rows = sorted(found.values(), key=lambda one: int(one[0][1:]))
OUT.write_text('[\n' + ',\n'.join(json.dumps(one, ensure_ascii=False) for one in rows) + '\n]\n')
print(len(rows), 'stades et salles,', sum(1 for one in rows if one[5]), 'avec leurs sports')
