"""Le stade de chaque club, d'après Wikidata (CC0) : écrit docs/matchs/clubs.json. Usage : python3 -I docs/matchs/clubs.py <dossier de travail>

Les calendriers libres (openfootball, OpenLigaDB) donnent les équipes, pas le lieu. Un club que l'on ne reconnaît pas à coup sûr est écrit
à l'écran et reste SANS stade : ses matchs à domicile ne sont pas montrés.
"""
import json, re, sys, time, unicodedata, urllib.parse, urllib.request
from collections import defaultdict
from pathlib import Path

WORK = Path(sys.argv[1]); WORK.mkdir(parents=True, exist_ok=True)
HERE = Path(__file__).resolve().parent
SOURCES = json.loads((HERE / 'sources.json').read_text())
VENUES = {r[0]: r for r in json.loads((HERE.parent / 'stades' / 'stades.json').read_text())}
# Mots qui ne distinguent pas deux clubs.
NOISE = set('fc afc cf ac as sc sv vfb vfl tsg ssc ss us cd cs ca rc rcd sbv gd og ogc sco osc fsv spvgg tsv bsc club de the of calcio futbol futebol football clube and ev do da la'.split())


def ask(url, data=None):
    for wait in (5, 20, 40, 0):
        try:
            request = urllib.request.Request(url, data=data, headers={'User-Agent': 'catalog-builder', 'Accept': 'application/json'})
            return json.load(urllib.request.urlopen(request, timeout=65))
        except Exception as error:
            if not wait: raise
            print('…', str(error)[:60], file=sys.stderr); time.sleep(wait)


def kept(name, make):
    path = WORK / name
    if not path.exists(): path.write_text(json.dumps(make(), ensure_ascii=False))
    return json.loads(path.read_text())


def plain(text):
    text = unicodedata.normalize('NFD', text.replace('ß', 'ss').replace('ø', 'o')).encode('ascii', 'ignore').decode().lower()
    return re.sub(r"[^a-z0-9]+", ' ', text).strip()


def words(text): return frozenset(w for w in plain(text).split() if w not in NOISE and not re.fullmatch(r'(18|19|20)\d\d|\d\d?', w))


def sparql(query):
    return ask('https://query.wikidata.org/sparql', urllib.parse.urlencode({'query': query, 'format': 'json'}).encode())['results']['bindings']


def clubs_of(country):
    # Un club a parfois plusieurs stades : ceux qu'il a quittés portent une date de fin.
    rows = sparql('''SELECT DISTINCT ?c ?v ?p ?s ?links WHERE { ?c wdt:P17 wd:%s; p:P115 ?st; wikibase:sitelinks ?links. FILTER(?links > 7)
      ?st ps:P115 ?v; wikibase:rank ?rank. FILTER(?rank != wikibase:DeprecatedRank) FILTER NOT EXISTS { ?st pq:P582 ?end } ?v wdt:P625 ?p. ?c wdt:P641 ?s }''' % country)
    ids = sorted({r[k]['value'].rsplit('/', 1)[-1] for r in rows for k in 'cv'}); names, title = defaultdict(set), {}
    for start in range(0, len(ids), 250):
        for r in sparql('SELECT ?c ?n ?l WHERE { VALUES ?c { %s } { ?c rdfs:label ?n BIND("l" AS ?l) } UNION { ?c skos:altLabel ?n } FILTER(lang(?n) IN ("en","fr","de","es","it","nl","pt")) }' % ' '.join('wd:' + q for q in ids[start:start + 250])):
            q, n = r['c']['value'].rsplit('/', 1)[-1], r['n']; names[q].add(n['value'])
            if 'l' in r and (q not in title or n['xml:lang'] == 'fr'): title[q] = n['value']
    for r in rows:
        r['names'] = {'value': '|'.join(sorted(names[r['c']['value'].rsplit('/', 1)[-1]]))}; r['fame'] = r['links']; r['sport'] = r['s']
        v = r['v']['value'].rsplit('/', 1)[-1]
        if v in title: r['vl'] = {'value': title[v]}
    return rows


def teams_of(source):
    if source['from'] == 'openfootball':
        rows = kept(source['id'] + '.json', lambda: ask(f"https://raw.githubusercontent.com/openfootball/football.json/master/{SOURCES['saison']}/{source['id']}.json"))['matches']
        return {r['team1'] for r in rows}
    rows = kept(source['id'] + '.json', lambda: ask(f"https://api.openligadb.de/getmatchdata/{source['id']}/{SOURCES['saison'][:4]}"))
    return {r['team1']['teamName'] for r in rows}


SPORTS = {'football': 'Q2736', 'iceHockey': 'Q41466'}
found, missing = {}, []
for source in SOURCES['libres']:
    clubs = defaultdict(list)
    for row in kept('clubs-' + source['pays'] + '.json', lambda: clubs_of(source['pays'])):
        sport = row.get('sport', {}).get('value', '').rsplit('/', 1)[-1]
        if sport and sport != SPORTS[source['sport']] or 'vl' not in row: continue
        clubs[row['c']['value'].rsplit('/', 1)[-1]].append(row)
    index = defaultdict(set)
    for q, rows in clubs.items():
        for name in rows[0]['names']['value'].split('|'):
            index['=' + plain(name)].add(q)
            if words(name): index[words(name)].add(q)
    fame = lambda q: int(clubs[q][0]['fame']['value'])
    for team in sorted(teams_of(source)):
        key = source['sport'] + ':' + team
        if key in SOURCES['stades']:
            # Corrigé à la main (`sources.json`) : Wikidata a un vieux stade, ou aucun. `null` = le bon n'y est pas, on ne montre rien.
            q = SOURCES['stades'][key]
            if q: found[key] = [q, *VENUES[q][1:4]]
            else: missing.append(key)
            continue
        options = index['=' + plain(team)] or index[words(team)]
        best = max(options, key=fame) if options else None
        rows = clubs.get(best, [])
        if not rows: missing.append(key); continue
        # Deux stades sans date de fin : on ne devine pas, sauf s'ils sont au même endroit.
        point = lambda r: [round(float(x), 5) for x in re.findall(r'-?[\d.]+', r['p']['value'])][::-1]
        far = max(abs(point(a)[i] - point(b)[i]) for a in rows for b in rows for i in (0, 1))
        if far > 0.02: missing.append(key + '  ' + ' / '.join(r['vl']['value'] + ' ' + r['v']['value'].rsplit('/', 1)[-1] for r in rows)); continue
        q = rows[0]['v']['value'].rsplit('/', 1)[-1]
        # Le même nom que dans « Stades et salles » quand le stade y est.
        found[key] = [q, *VENUES[q][1:4]] if q in VENUES else [q, rows[0]['vl']['value'], *point(rows[0])]
(HERE / 'clubs.json').write_text('{\n' + ',\n'.join(json.dumps(k, ensure_ascii=False) + ': ' + json.dumps(v, ensure_ascii=False) for k, v in sorted(found.items())) + '\n}\n')
print(len(found), 'clubs avec leur stade ;', len(missing), 'sans :'); print('\n'.join(missing))
