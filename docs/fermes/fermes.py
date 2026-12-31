#!/usr/bin/env python3
"""
Les lieux que l'on ne peut plus visiter (fermés pour de bon ou pour longtemps, détruits, pas encore construits) : `fermes.json`, tenu à la main.
    python3 -I docs/fermes/fermes.py                      les retire de tous les fichiers fabriqués (sans réseau ; le refaire ne change rien)
    python3 -I docs/fermes/fermes.py relever <dossier>    demande à Wikidata les fermetures connues : ce qui est à juger, ce qui est à revoir
`fermes` : fiche Wikidata (« Q… ») ou ligne d'OpenStreetMap (« n… », « w… », « r… ») → [nom, raison, « AAAA-MM » à revoir ou « », source].
`gardes` : relus et gardés, pour ne pas les rejuger chaque fois. Les générateurs lisent la même liste : un lieu fermé ne revient pas au prochain relevé.
"""
import ast
import json
import re
import subprocess
import sys
import time
import urllib.error
import urllib.parse
import urllib.request
from collections import defaultdict
from datetime import date
from pathlib import Path

HERE = Path(__file__).resolve().parent
ROOT = HERE.parent.parent
LISTE = json.loads((HERE / 'fermes.json').read_text(encoding='utf-8'))
CLOSED, KEPT = LISTE['fermes'], LISTE['gardes']
DATA, PUBLIC = ROOT / 'src' / 'data', ROOT / 'public'
ROWS = DATA / 'catalog' / 'tops' / 'rows'

dump = lambda value: json.dumps(value, ensure_ascii=False, separators=(',', ':'))
read = lambda path: json.loads(path.read_text(encoding='utf-8'))
sheet = lambda key: key if key[0] == 'Q' else f'Q{key[1:]}' if key[0] == 'q' else None


def sights():
    """public/lieux : une case d'un degré par fichier ; une case vidée disparaît, et l'app cesse de la demander."""
    gone = 0
    for path in sorted((PUBLIC / 'lieux').glob('*.json')):
        rows = read(path)
        left = [row for row in rows if row[1] not in CLOSED]
        gone += len(rows) - len(left)
        if left and len(left) < len(rows):
            path.write_text(dump(left), encoding='utf-8')
        elif not left:
            path.unlink()
    tiles = DATA / 'sightTiles.ts'
    text = tiles.read_text(encoding='utf-8')
    names = re.search(r"new Set\('([^']*)'", text)[1]
    kept = ' '.join(name for name in names.split(' ') if (PUBLIC / 'lieux' / f'{name}.json').exists())
    tiles.write_text(text.replace(names, kept), encoding='utf-8')
    return gone


def tops():
    """Les « tops », et combien chaque pays en perd par genre."""
    lost = defaultdict(int)
    overseas = ast.literal_eval(re.search(r'^OVERSEAS = (\{.*\})$', (ROOT / 'docs/villes/grandes.py').read_text(encoding='utf-8'), re.M)[1])
    gone = 0
    for path in sorted(ROWS.glob('*.ts')):
        lines = path.read_text(encoding='utf-8').split('\n')
        left = []
        for line in lines:
            row = json.loads(line.strip().rstrip(',')) if line.startswith('  ["Q') else None
            if row and row[0] in CLOSED:
                gone += 1
                for land in {overseas.get(area[3:], area[:2]) if area.startswith('FR:') else area[:2] for area in row[3].split('|')}:
                    lost[(land, path.stem)] += 1
            else:
                left.append(line)
        if len(left) < len(lines):
            path.write_text('\n'.join(left), encoding='utf-8')
    if gone:
        subprocess.run([sys.executable, '-I', str(ROOT / 'docs/tops/autour.py')], check=True)
    return gone, lost


def countries(lost):
    """« Je cherche des idées » : les listes des pays, des continents et du monde, puis la renommée et la photo de chaque pays."""
    gone, pages = 0, {}
    for path in sorted((PUBLIC / 'pays').glob('*.json')):
        page = read(path)
        if path.stem == 'pays':
            continue
        before = dump(page)
        for key in ('lieux', 'insolites'):
            left = [row for row in page[key] if row[1] not in CLOSED]
            gone += len(page[key]) - len(left)
            page[key] = left
        if 'tops' in page:
            page['tops'] = sorted(([kind, count - lost[(path.stem, kind)]] for kind, count in page['tops'] if count - lost[(path.stem, kind)] >= 3), key=lambda top: -top[1])
            pages[path.stem] = page
        if dump(page) != before:
            path.write_text(dump(page), encoding='utf-8')
    summary = PUBLIC / 'pays' / 'pays.json'
    rows = [[land, zone, towns, sum(row[5] for row in pages[land]['lieux'][:20]), next((row[6] for row in pages[land]['lieux'][1:2] + pages[land]['lieux'][:1]), 0)]
            for land, zone, towns, *_ in read(summary)]
    summary.write_text(dump(rows), encoding='utf-8')
    return gone


def cities():
    """Guides des grandes villes, stations de ski, grands parcs, et le crédit de leurs photos."""
    gone = 0
    for name in ('catalog/generated.ts', 'catalog/farParks.ts', 'catalog/photoCredits.ts', 'ski/resorts.ts'):
        path = DATA / name
        lines = path.read_text(encoding='utf-8').split('\n')
        left = [line for line in lines if not ((found := re.match(r"""\s*(?:p\(|\[)?['"](?:[\w-]+-)?([qQ]\d+)['"]""", line)) and found[1].upper() in CLOSED)]
        gone += len(lines) - len(left)
        if len(left) < len(lines):
            path.write_text('\n'.join(left), encoding='utf-8')
    return gone


def tiles_around():
    """Les fichiers « autour des villes »."""
    return [*(PUBLIC / 'france').glob('*/*.json'), *(PUBLIC / 'monde').glob('*/*.json'), *(PUBLIC / 'stay').glob('*.json')]


def lists_of(tile):
    """[(partie, nom)] de chaque liste d'un de ces fichiers : à la racine, ou sous « parts » pour une destination préparée."""
    return [(part, name) for part in (tile, tile.get('parts') or {}) for name, rows in part.items() if isinstance(rows, list)]


def around():
    """Restos, loisirs, visites et stades livrés avec le site (public/france, monde, stay), et la liste des stades."""
    gone = 0
    ids = [f'["{key}"' for key in CLOSED if key[0] != 'Q']
    for path in tiles_around():
        text = path.read_text(encoding='utf-8')
        if not any(key in text for key in ids):
            continue
        tile = json.loads(text)
        for part, name in lists_of(tile):
            left = [row for row in part[name] if row[0] not in CLOSED]
            gone += len(part[name]) - len(left)
            part[name] = left
        path.write_text(dump(tile), encoding='utf-8')
    path = ROOT / 'docs/stades/stades.json'
    venues, shut = read(path), {sheet(key) for key in CLOSED}
    left = [row for row in venues if row[0] not in shut]
    if len(left) < len(venues):
        path.write_text('[\n' + ',\n'.join(json.dumps(row, ensure_ascii=False) for row in left) + '\n]\n', encoding='utf-8')
    return gone, len(venues) - len(left)


def ask(query, tries=5):
    for attempt in range(tries):
        try:
            request = urllib.request.Request('https://query.wikidata.org/sparql', data=urllib.parse.urlencode({'query': query}).encode(),
                                             headers={'User-Agent': 'catalog-builder/1.0', 'Accept': 'application/sparql-results+json'})
            with urllib.request.urlopen(request, timeout=75) as answer:
                return [{key: cell['value'].rsplit('/', 1)[-1] for key, cell in row.items()} for row in json.load(answer)['results']['bindings']]
        except (urllib.error.URLError, TimeoutError, ConnectionError, json.JSONDecodeError) as error:
            wait = int((getattr(error, 'headers', None) or {}).get('Retry-After') or 20 * (attempt + 1))
            print('  Wikidata fait patienter', wait, 's', flush=True)
            time.sleep(wait)
    raise SystemExit('Wikidata ne répond pas : relancer plus tard.')


# États d'une fiche (P5817) qui veulent dire « on n'y entre pas ».
STATES = {'Q104664889': 'fermé pour toujours', 'Q55570340': 'fermé au public', 'Q56556915': 'démoli', 'Q811683': 'projet', 'Q12377751': 'en construction', 'Q55653430': 'fermé pour un temps',
          'Q63065035': 'abandonné', 'Q30108381': 'annulé', 'Q11639308': 'désaffecté', 'Q56651571': 'hors service', 'Q97317113': 'suspendu', 'Q110713763': 'pas encore ouvert', 'Q63187954': 'en travaux'}
# Et ceux qui disent le contraire : en service, ouvert au public…
OPEN = ('Q55654238', 'Q55570821', 'Q29415466', 'Q33506', 'Q109551035')
# Se regarde du dehors, même fermé : seul un état sans appel compte (une église où l'on ne dit plus la messe reste une église).
OUTSIDE = set('sacred church castle bridge monument ruins cemetery tower island cave street lighthouse lake viewpoint nature mine neighborhood beach harbor'.split())
GONE = {'fermé pour toujours', 'fermé au public', 'démoli', 'projet', 'en construction', 'annulé', 'pas encore ouvert'}


def served():
    """Tout ce que l'app propose : {fiche: (nom, genre)} pour les visites, {ligne: (nom, genre, fiche)} pour OpenStreetMap."""
    places, rows_of = {}, {}
    for path in ROWS.glob('*.ts'):
        places.update({row[0]: (row[1], path.stem) for row in (json.loads(line.strip().rstrip(',')) for line in path.read_text(encoding='utf-8').splitlines() if line.startswith('  ["Q'))})
    for path in (PUBLIC / 'lieux').glob('*.json'):
        places.update({row[1]: (row[2], row[0]) for row in read(path)})
    for path in tiles_around():
        tile = read(path)
        rows_of.update({row[0]: (row[1], row[2], row[9]) for part, name in lists_of(tile) for row in part[name] if len(row) > 9 and row[9]})
    return places, rows_of


def survey(folder):
    folder.mkdir(parents=True, exist_ok=True)
    shut = defaultdict(list)
    for row in ask('SELECT ?i ?d WHERE { ?i wdt:P3999 ?d ; wdt:P625 ?p ; wikibase:sitelinks ?n . FILTER(?n > 0) }'):
        shut[row['i']].append(f"fermé {row['d'][:10]}")
    working = set()
    for row in ask('SELECT ?i ?e WHERE { VALUES ?e { %s } ?i wdt:P5817 ?e ; wdt:P625 ?p ; wikibase:sitelinks ?n . FILTER(?n > 0) }' % ' '.join('wd:' + state for state in (*STATES, *OPEN))):
        if row['e'] in STATES:
            shut[row['i']].append(STATES[row['e']])
        else:
            working.add(row['i'])
    places, rows_of = served()

    def doubtful(q, kind):
        if q not in shut or (q in working and max(shut[q]) < 'fermé 2015'):
            return False
        return kind not in OUTSIDE or bool(GONE & set(shut[q]))
    known = {*CLOSED, *KEPT}
    judge = [[q, name, kind, *sorted(set(shut[q]))] for q, (name, kind) in sorted(places.items()) if q not in known and doubtful(q, kind)]
    judge += [[key, name, kind, q, *sorted(set(shut[q]))] for key, (name, kind, q) in sorted(rows_of.items()) if not {key, q} & known and doubtful(q, kind)]
    today = date.today().isoformat()[:7]
    again = [[key, *entry] for part in (CLOSED, KEPT) for key, entry in part.items() if len(entry) > 2 and entry[2] and entry[2] <= today]
    (folder / 'a-juger.json').write_text('[\n' + ',\n'.join(dump(row) for row in judge) + '\n]\n', encoding='utf-8')
    (folder / 'a-revoir.json').write_text('[\n' + ',\n'.join(dump(row) for row in again) + '\n]\n', encoding='utf-8')
    print(len(judge), 'à juger,', len(again), 'à revoir :', folder)


def main():
    if sys.argv[1:2] == ['relever']:
        return survey(Path(sys.argv[2]))
    seen = sights()
    listed, lost = tops()
    print(seen, 'visites,', listed, 'dans les tops,', countries(lost), 'dans les pays,', cities(), 'lignes des guides,', '%d autour des villes, %d stades' % around())


if __name__ == '__main__':
    main()
