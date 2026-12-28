"""Relève les matchs à venir et les range par case de 5° dans public/matchs/. Lancé par GitHub, jamais par l'app.

  python3 -I docs/matchs/relever.py [--site https://…]             écrit les fichiers
  python3 -I docs/matchs/relever.py --site https://… --comparer    n'écrit rien : dit « change » ou « pareil »

Sources (docs/matchs/README.md) : openfootball (CC0), OpenLigaDB (ODbL), Wikipédia (CC BY-SA, lue par wikipedia.py), et TheSportsDB si le secret SPORTS_KEY existe. Une source en panne,
ou soudain presque vide, garde ce que le site montrait. Rien n'est inventé : un match sans lieu connu n'est pas gardé, une date encore
provisoire est marquée. La clé ne s'écrit jamais, ni à l'écran ni dans un fichier : aucune adresse n'est affichée.
"""
import importlib.util, json, math, os, re, sys, time, urllib.parse, urllib.request
from collections import Counter, defaultdict
from datetime import date, datetime, timedelta, timezone
from pathlib import Path

HERE = Path(__file__).resolve().parent
OUT = HERE.parent.parent / 'public' / 'matchs'
SITE = sys.argv[sys.argv.index('--site') + 1].rstrip('/') if '--site' in sys.argv else ''
KEY = os.environ.get('SPORTS_KEY', '').strip()
CLUBS = json.loads((HERE / 'clubs.json').read_text()) | json.loads((HERE / 'rugby.json').read_text())
SOURCES = json.loads((HERE / 'sources.json').read_text())
TODAY = date.today()
FIRST, LAST = (TODAY - timedelta(1)).isoformat(), (TODAY + timedelta(330)).isoformat()
YEAR = TODAY.year if TODAY.month >= 7 else TODAY.year - 1
SEASON = f'{YEAR}-{(YEAR + 1) % 100:02d}'
DAYS_PAID = 120
MOST = 60_000
SPORTS = {'Soccer': 'football', 'Rugby': 'rugby', 'Basketball': 'basketball', 'Handball': 'handball', 'Volleyball': 'volleyball', 'Ice Hockey': 'iceHockey',
          'Tennis': 'tennis', 'Cycling': 'cycling', 'Motorsport': 'motorsport', 'Athletics': 'athletics', 'Fighting': 'combat', 'Field Hockey': 'fieldHockey',
          'Skiing': 'winterSports', 'Table Tennis': 'tableTennis', 'Badminton': 'badminton', 'Golf': 'golf', 'American Football': 'americanFootball',
          'Baseball': 'baseball', 'Cricket': 'cricket', 'Gymnastics': 'gymnastics', 'Darts': 'darts'}


def ask(url, tries=3):
    for left in range(tries - 1, -1, -1):
        try:
            with urllib.request.urlopen(urllib.request.Request(url, headers={'User-Agent': 'catalog-builder'}), timeout=25) as answer:
                return json.loads(answer.read(30_000_000))
        except Exception as error:
            # Le genre d'erreur seulement : l'adresse peut contenir la clé.
            if not left: raise RuntimeError(type(error).__name__ + ' ' + str(getattr(error, 'code', ''))) from None
            time.sleep(6)


def text(value, most=90): return re.sub(r'\s+', ' ', re.sub(r'[<>\x00-\x1f]', ' ', str(value or ''))).strip()[:most]
def hour(value): return value[:5] if re.match(r'([01]\d|2[0-3]):[0-5]\d', value or '') else ''


def row(source, day, at, sport, league, title, venue, lat, lon, sure):
    """[jour, heure du lieu ou '', sport, compétition, affiche, lieu, latitude, longitude, date sûre 1/0, source] puis, s'il dure, son dernier jour"""
    return [day, at, sport, text(league, 60), text(title), text(venue), round(lat, 4), round(lon, 4), int(bool(sure)), source]


def at_home(source, sport, home, away, day, at, sure, league):
    club = CLUBS.get(f'{sport}:{home}')
    return row(source, day, at, sport, league, f'{home} – {away}', club[1], club[2], club[3], sure) if club else None


def openfootball(source):
    # Sans heure écrite, la journée n'est pas encore répartie sur le week-end : la date est provisoire.
    for m in ask(f"https://raw.githubusercontent.com/openfootball/football.json/master/{SEASON}/{source['id']}.json")['matches']:
        if 'score' not in m: yield at_home(source['id'], source['sport'], m['team1'], m['team2'], m['date'], hour(m.get('time')), 'time' in m, source['nom'])


def openligadb(source):
    rounds = defaultdict(list)
    for m in ask(f"https://api.openligadb.de/getmatchdata/{source['id']}/{YEAR}"): rounds[m['group']['groupOrderID']].append(m)
    for games in rounds.values():
        # Toute une journée à la même minute : une date d'attente, pas encore le vrai programme.
        waiting = len(games) > 2 and len({m['matchDateTime'] for m in games}) == 1
        for m in games:
            if not m['matchIsFinished']:
                yield at_home(source['id'], source['sport'], m['team1']['teamName'], m['team2']['teamName'], m['matchDateTime'][:10], '' if waiting else hour(m['matchDateTime'][11:]), not waiting, source['nom'])


def thesportsdb(venues):
    base = f'https://www.thesportsdb.com/api/v1/json/{urllib.parse.quote(KEY, safe="")}/'
    pace = lambda: time.sleep(0.7)
    for n in range(DAYS_PAID):
        day = (TODAY + timedelta(n)).isoformat()
        for e in ask(f'{base}eventsday.php?d={day}').get('events') or []:
            sport = SPORTS.get(e.get('strSport'))
            if not sport or e.get('strPostponed') == 'yes' or e.get('strStatus') in ('FT', 'CANC', 'PST', 'ABD'): continue
            place = str(e.get('idVenue') or '')
            if not place.isdigit() or place == '0': continue
            if place not in venues:
                pace(); found = (ask(f'{base}lookupvenue.php?id={place}').get('venues') or [{}])[0]
                point = re.fullmatch(r'\s*(-?\d{1,2}\.\d+)\s*,\s*(-?\d{1,3}\.\d+)\s*', found.get('strMap') or '')
                venues[place] = [float(point[1]), float(point[2])] if point else None
            if not venues[place]: continue
            # Seule l'heure DU LIEU est montrée ; sans elle, pas d'heure.
            local = hour(e.get('strTimeLocal')); local = '' if local == '00:00' else local
            title = f"{e['strHomeTeam']} – {e['strAwayTeam']}" if e.get('strHomeTeam') and e.get('strAwayTeam') else e.get('strEvent')
            yield row('tsdb', e.get('dateEventLocal') or e['dateEvent'], local, sport, e.get('strLeague'), title, e.get('strVenue'), *venues[place], local)
        pace()


def wikipedia(venues):
    spec = importlib.util.spec_from_file_location('wikipedia', HERE / 'wikipedia.py')
    reader = importlib.util.module_from_spec(spec); spec.loader.exec_module(reader)
    # Des noms écrits par le public : une ligne qui déborde ou un nom anormal est écarté par `row` et par l'app.
    return reader.read(json.loads((HERE / 'pages.json').read_text()), venues, CLUBS, row)


def tile(r): return f'{math.floor(r[6] / 5) * 5}_{math.floor(r[7] / 5) * 5}'
def coming(rows): return {tuple(r) for r in rows if r and FIRST <= r[-1 if len(r) > 10 else 0] and r[0] <= LAST and r[4] and -90 <= r[6] <= 90 and -180 <= r[7] <= 180}


def before():
    """Ce que le site montre aujourd'hui, sinon ce qui est dans le dossier."""
    def load(name):
        if SITE:
            try: return ask(f'{SITE}/matchs/{name}.json', 2)
            except Exception: return None
        path = OUT / (name + '.json')
        return json.loads(path.read_text()) if path.exists() else None
    index = load('index') or {'cases': []}
    return coming(r for name in index['cases'] if re.fullmatch(r'-?\d+_-?\d+', name) for r in (load(name) or [])), load('lieux') or {}


def main():
    old, venues = before()
    known, result = len(venues), set()
    jobs = [(s['id'], lambda s=s: {'openfootball': openfootball, 'openligadb': openligadb}[s['from']](s)) for s in SOURCES['libres']]
    jobs.append(('wiki', lambda: wikipedia(venues)))
    if KEY: jobs.append(('tsdb', lambda: thesportsdb(venues)))
    for name, read in jobs:
        kept = {r for r in old if r[9] == name}
        try: new, problem = coming(read()), ''
        except Exception as error: new, problem = kept, f'en panne ({type(error).__name__} {error})'
        if not problem and len(kept) > 30 and len(new) < len(kept) / 2: new, problem = kept, f'presque vide ({len(new)})'
        print(f'{name} : {len(new)} matchs', f'— {problem}, on garde les anciens' if problem else ''); result |= new
    # Le même match par deux sources : même sport, même jour, même endroit. La source payante, plus fraîche, passe devant ; un championnat
    # qu'elle suit déjà remplace en entier le calendrier libre, dont les dates provisoires feraient des doublons.
    paid = Counter(r[3] for r in result if r[9] == 'tsdb')
    covered = {s['id'] for s in SOURCES['libres'] if paid[s.get('tsdb')] > 20}
    end = max((r[0] for r in result if r[9] == 'tsdb'), default='')
    result = sorted(r for r in result if not (r[9] in covered and r[0] <= end))[:MOST]
    if '--comparer' in sys.argv: print('change' if set(result) != old or len(venues) != known else 'pareil'); return
    tiles = defaultdict(list)
    for r in result: tiles[tile(r)].append(r)
    OUT.mkdir(parents=True, exist_ok=True)
    for path in OUT.glob('*.json'): path.unlink()
    dump = lambda name, value: (OUT / (name + '.json')).write_text(json.dumps(value, ensure_ascii=False, separators=(',', ':')))
    for name, rows in tiles.items(): dump(name, rows)
    dump('index', {'at': datetime.now(timezone.utc).strftime('%Y-%m-%dT%H:%MZ'), 'cases': sorted(tiles)})
    if venues: dump('lieux', venues)
    print(len(result), 'matchs,', len(tiles), 'cases ;', dict(Counter(r[2] for r in result)))


main()
