"""Relève ce qui se passe en France (concerts, spectacles, fêtes, expositions, sport…) et le range par case de 1° dans public/agenda/.
Lancé par GitHub à chaque mise en ligne, jamais par l'app.

  python3 -I docs/agenda/relever.py [--site https://…] [--fichier chemin.csv]

Source (docs/agenda/README.md) : DATAtourisme, la base nationale des offices de tourisme, fichier « fêtes et manifestations » refait chaque
jour (Licence Ouverte). Rien n'est inventé : sans point, sans date ou sans jour précis (« toute l'année »), une fiche n'est pas gardée.
En panne, ou soudain presque vide, le site garde ce qu'il montrait.
"""
import csv, gzip, json, math, re, sys, tempfile, time, unicodedata, urllib.request
from collections import Counter, defaultdict
from datetime import date, datetime, timedelta, timezone
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent.parent
OUT = ROOT / 'public' / 'agenda'
MATCHS = ROOT / 'public' / 'matchs'
LINK = 'https://www.data.gouv.fr/api/1/datasets/r/2c6023f2-ffce-4c1a-9728-bdc020e463b5'
arg = lambda name: sys.argv[sys.argv.index(name) + 1] if name in sys.argv else ''
SITE, GIVEN = arg('--site').rstrip('/'), arg('--fichier')
TODAY = date.today()
FIRST, LAST = (TODAY - timedelta(1)).isoformat(), (TODAY + timedelta(330)).isoformat()
# Au-delà, la fiche ne dit plus quel jour il se passe quelque chose ; une exposition, elle, se visite tous les jours.
LONGEST = {'expo': 1500}
LONG = 45
MOST_DATES, LEAST = 40, 3000
csv.field_size_limit(10 ** 8)

# Du plus précis au plus vague : le premier genre présent gagne.
KINDS = [('sport', {'SportsCompetition'}), ('festival', {'Festival'}), ('concert', {'Concert', 'Opera'}), ('visit', {'Rambling'}),
         ('show', {'TheaterEvent', 'ShowEvent', 'CircusEvent'}), ('expo', {'Exhibition', 'VisualArtsEvent'}), ('market', {'Market', 'FairOrShow', 'BricABrac', 'GarageSale', 'SaleEvent'}),
         ('party', {'TraditionalCelebration', 'Carnival', 'Parade', 'LocalAnimation'}), ('sport', {'SportsEvent'}), ('visit', {'Visit'})]
NOT_EVENTS = {'Traineeship', 'Practice', 'BusinessEvent', 'Congress', 'IntroductionCourse'}
# Le sport, d'après les mots du titre (ou du texte, pour une compétition et un sport sans équivoque) : jamais deviné autrement.
SURE = {'rugby', 'basketball', 'handball', 'volleyball', 'iceHockey', 'football', 'badminton', 'tableTennis', 'combat', 'horseRacing'}
SPORTS = [('rugby', r'rugby'), ('basketball', r'basket\w*|betclic elite|euroleague|euroligue|asvel'), ('handball', r'hand-?ball|starligue'), ('volleyball', r'volley\w*'),
          ('iceHockey', r'hockey sur glace|ligue magnus'), ('football', r'foot(ball)?|futsal|ligue 1'), ('tennis', r'tennis(?! de table)|padel'), ('tableTennis', r'tennis de table|ping-pong'),
          ('badminton', r'badminton'), ('cycling', r'cyclis\w*|cyclo\w*|vtt|velo|bmx|gravel'), ('motorsport', r'moto|motos|motocross|moto-cross|supercross|automobiles?|rallye|karting|formule 1'),
          ('horseRacing', r'hippi\w*|hippodrome|courses? de chevaux'), ('swimming', r'natation|nage|triathlon|aquathlon'), ('combat', r'boxe|judo|karate|mma|catch'), ('golf', r'golf'),
          ('winterSports', r'ski|biathlon|snowboard|patinage|luge'), ('gymnastics', r'gymnastique|gym'), ('athletics', r'marathon|trail|foulees|course|courir|cross|athletisme|10 ?km|semi')]
# Organisé par un club ou dans une salle de sport, mais pas un match.
NOT_SPORT = re.compile(r'\b(loto|lotos|super loto|soiree|diner|repas|raclette|crepes|stages?|cours|baby|eveil|initiations?|salon|cancer|chalet|bourse|mini-? ?golf|galettes|afterwork|concours de belote|belote|seances?|ateliers?|seniors?|concert)\b')
GONE = re.compile(r'\b(annulee?s?|annulation|reportee?s?|complet)\b(?!\s+\w)')
ADULT = re.compile(r'libertin|echangist|erotiq|sexe')


def plain(value): return ''.join(c for c in unicodedata.normalize('NFD', value.lower()) if not unicodedata.combining(c))
def text(value, most): return re.sub(r'\s+', ' ', re.sub(r'[<>\x00-\x1f\u200b-\u200f\u2028-\u202e\ufeff]', ' ', value or '')).strip()[:most].strip()


def link(value):
    """La première adresse de la fiche, sans ce qui suit un « # » ni les marques de suivi."""
    for url in re.findall(r'https?://[^\s#|"<>]+', value or ''):
        url = re.sub(r'[?&](utm_\w+|fbclid|gclid)=[^&]*', '', url).rstrip('/?&')
        if len(url) <= 220 and re.match(r'https?://[\w.-]+\.[a-z]{2,}(/|$|\?|:443)', url, re.I) and '@' not in url: return url
    return ''


def days_of(value, kind):
    found = set()
    for a, b in re.findall(r'(\d{4}-\d\d-\d\d)\s*<->\s*(\d{4}-\d\d-\d\d)', value or ''):
        try: length = (date.fromisoformat(b) - date.fromisoformat(a)).days
        except ValueError: continue
        if 0 <= length <= LONGEST.get(kind, LONG) and b >= FIRST and a <= LAST: found.add((a, b))
    return found


def kind_of(categories):
    names = {c.split('#')[-1] for c in categories.split('|')}
    if names & NOT_EVENTS: return None
    return next((kind for kind, wanted in KINDS if names & wanted), 'other')


def venue_of(address, town):
    """« Place Charles de Gaulle 149 rue Garibaldi Auditorium de Lyon » : ce qui suit la rue est souvent le nom de la salle ; on garde tel quel, abrégé."""
    return text(address, 90) if address else town


def read(path):
    events = {}
    with open(path, encoding='utf-8', newline='') as source:
        for r in csv.DictReader(source):
            kind, name = kind_of(r['Categories_de_POI'] or ''), text(r['Nom_du_POI'], 100)
            if not kind or len(name) < 3: continue
            try: lat, lon = round(float(r['Latitude']), 4), round(float(r['Longitude']), 4)
            except (TypeError, ValueError): continue
            if not (-90 <= lat <= 90 and -180 <= lon <= 180) or (abs(lat) < 0.01 and abs(lon) < 0.01): continue
            words = plain(name + ' ' + (r['Description'] or ''))
            if GONE.search(plain(name)) or ADULT.search(words): continue
            if kind == 'other' and re.search(r'\b(randonnees?|rando|balades?|visites?)\b', plain(name)): kind = 'visit'
            days = days_of(r['Periodes_regroupees'], kind)
            if not days: continue
            sport = ''
            if kind == 'sport':
                match = 'SportsCompetition' in r['Categories_de_POI']
                sport = next((s for s, pattern in SPORTS if re.search(r'\b(' + pattern + r')\b', plain(name))), '')
                sport = sport or next((s for s, pattern in SPORTS if match and s in SURE and re.search(r'\b(' + pattern + r')\b', words)), '')
                # « Jeux », « balade », « séance de yoga » : rangé dans les sports par la base, mais pas un match.
                if NOT_SPORT.search(plain(name)): kind, sport = 'other', ''
                elif not sport and not match: kind = 'other'
            town = text((r['Code_postal_et_commune'] or '').split('#')[-1], 60)
            town = re.sub(r' \d+e[r]? Arrondissement$', '', town)
            one = events.setdefault((plain(name), town), [name, kind, sport, venue_of(r['Adresse_postale'], town), town, lat, lon, set(), ''])
            one[7] |= days
            one[8] = one[8] or link(r['Contacts_du_POI'])
    return [[*e[:7], tidy(e[7]), e[8]] for e in events.values()]


def tidy(days):
    """Les jours qui se suivent ou se recouvrent deviennent une seule période."""
    out = []
    for a, b in sorted(days):
        if out and a <= (date.fromisoformat(out[-1][1]) + timedelta(1)).isoformat(): out[-1][1] = max(out[-1][1], b)
        else: out.append([a, b])
    return out[:MOST_DATES]


def fetch():
    if GIVEN: return GIVEN
    path = Path(tempfile.mkdtemp()) / 'fma.csv'
    for left in (2, 1, 0):
        try:
            with urllib.request.urlopen(urllib.request.Request(LINK, headers={'User-Agent': 'catalog-builder'}), timeout=60) as answer, open(path, 'wb') as out:
                size = 0
                while chunk := answer.read(1 << 20):
                    size += len(chunk)
                    if size > 600_000_000: raise RuntimeError('trop gros')
                    out.write(chunk)
            return path
        except Exception:
            if not left: raise
            time.sleep(8)


def before():
    """Ce que le site montre aujourd'hui (pour ne jamais le vider sur une panne)."""
    def load(name):
        with urllib.request.urlopen(urllib.request.Request(f'{SITE}/agenda/{name}.json', headers={'User-Agent': 'catalog-builder'}), timeout=25) as answer: body = answer.read(30_000_000)
        return json.loads(gzip.decompress(body) if body[:2] == b'\x1f\x8b' else body)
    cases = [c for c in load('index')['cases'] if re.fullmatch(r'-?\d+_-?\d+', c)]
    return [r for c in cases for r in load(c)]


def mask(spans):
    """Un bit par jour depuis FIRST : dit si quelque chose tombe dans des dates, sans lire la case."""
    bits = 0
    for a, b in spans:
        start, end = (max(0, (date.fromisoformat(a) - date.fromisoformat(FIRST)).days), min(330, (date.fromisoformat(b) - date.fromisoformat(FIRST)).days))
        for n in range(start, end + 1): bits |= 1 << n
    return format(bits, 'x')


def far(rows):
    """Vu de loin : une ville par quart de degré, et les stades de public/matchs."""
    cells = defaultdict(list)
    for r in rows: cells[(math.floor(r[5] * 4), math.floor(r[6] * 4))].append(r)
    towns = []
    for group in cells.values():
        name, _ = Counter(r[4] for r in group).most_common(1)[0]
        there = [r for r in group if r[4] == name]
        middle = lambda n: round(sorted(r[n] for r in there)[len(there) // 2], 3)
        towns.append([name, middle(5), middle(6), len(group), mask([s for r in group if r[1] != 'expo' for s in r[7]])])
    grounds = defaultdict(list)
    for path in MATCHS.glob('*_*.json'):
        for m in json.loads(path.read_text()): grounds[(m[5], m[6], m[7], m[2])].append((m[0], m[10] if len(m) > 10 else m[0]))
    venues = [[v, la, lo, sport, mask([s for s in spans if s[1] >= FIRST and s[0] <= LAST])] for (v, la, lo, sport), spans in grounds.items()]
    return {'from': FIRST, 'towns': sorted(towns, key=lambda t: -t[3]), 'venues': sorted(v for v in venues if v[4] != '0')}


def main():
    try:
        rows = read(fetch())
        if len(rows) < LEAST: raise RuntimeError(f'presque vide ({len(rows)})')
    except Exception as error:
        print('agenda en panne :', type(error).__name__, str(error)[:60])
        if not SITE: raise SystemExit(1)
        rows = [[*r[:7], [d for d in r[7] if d[1] >= FIRST], r[8]] for r in before()]
        rows = [r for r in rows if r[7]]
    tiles = defaultdict(list)
    for r in sorted(rows, key=lambda r: (r[7][0], r[0])): tiles[f'{math.floor(r[5])}_{math.floor(r[6])}'].append(r)
    OUT.mkdir(parents=True, exist_ok=True)
    for path in OUT.glob('*.json'): path.unlink()
    dump = lambda name, value: (OUT / (name + '.json')).write_text(json.dumps(value, ensure_ascii=False, separators=(',', ':')))
    for name, group in tiles.items(): dump(name, group)
    dump('index', {'at': datetime.now(timezone.utc).strftime('%Y-%m-%dT%H:%MZ'), 'cases': sorted(tiles)})
    dump('loin', far(rows))
    print(len(rows), 'événements,', len(tiles), 'cases ;', dict(Counter(r[1] for r in rows)), dict(Counter(r[2] for r in rows if r[1] == 'sport')))


main()
