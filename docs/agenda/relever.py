"""Relève ce qui se passe (concerts, spectacles, fêtes, expositions, sport…) en France et, pays par pays, en Europe, en Asie et en Amérique (ailleurs.py, europe.py, asie.py, amerique.py), et le range par case de 1° dans public/agenda/.
Lancé par GitHub à chaque mise en ligne, jamais par l'app.

  python3 -I docs/agenda/relever.py [--site https://…] [--fichier chemin.csv]

Source (docs/agenda/README.md) : DATAtourisme, la base nationale des offices de tourisme, fichier « fêtes et manifestations » refait chaque
jour (Licence Ouverte). Rien n'est inventé : sans point, sans date ou sans jour précis (« toute l'année »), une fiche n'est pas gardée.
En panne, ou soudain presque vide, le site garde ce qu'il montrait.
"""
import csv, gzip, html, json, math, re, sys, tempfile, time, unicodedata, urllib.request
from collections import Counter, defaultdict
from concurrent.futures import ThreadPoolExecutor
from datetime import date, datetime, timedelta, timezone
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
sys.dont_write_bytecode = True
from ailleurs import ELSEWHERE
from europe import EUROPE
from asie import ASIA
from amerique import AMERICA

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
GONE = re.compile(r'\b(annulee?s?|annulation|reportee?s?|complet|abgesagt|ausverkauft|cancelado|cancelada|aplazado|peruttu|annullat[oa]|cancelled|postponed|sold out|entfallt|entfallen|verschoben|afgelast|uitverkocht|installd|installt|zruseno|vyprodano|tuhistatud|jaab ara|ajornat|cancel lat|suspendido|adiado|esgotado|rinviat[oa])\b(?!\s+\w)')
ADULT = re.compile(r'libertin|echangist|erotiq|sexe')


def plain(value): return ''.join(c for c in unicodedata.normalize('NFD', value.lower()) if not unicodedata.combining(c))
def text(value, most): return re.sub(r'\s+', ' ', re.sub(r'<[^>]{0,80}>|[<>\x00-\x1f\u200b-\u200f\u2028-\u202e\ufeff]', ' ', html.unescape(value or ''))).strip()[:most].strip()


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


def elsewhere(old, now):
    """Hors de France, source par source : en panne ou presque vide, ce que le site montrait dans cette zone. Rend les lignes et l'heure de chaque lecture."""
    def one(source):
        name, reader, box, least = source
        there = lambda: old.rows(lambda r: of(r) == name and inside(box, r[5], r[6]), box)
        if at := old.read_today(name):
            found = there()
            if len(found) >= least: return name, at, found
        found = []
        try:
            for title, kind, sport, venue, town, lat, lon, spans, url in reader(FIRST, LAST):
                if title.count('"') == 1: title = title.replace('"', '')
                title, lat, lon = text(re.sub(r'\s*[.…]{4,}\s*', ' · ', title), 100).rstrip(' ·'), round(float(lat), 4), round(float(lon), 4)
                if len(title) < 3 or GONE.search(plain(title)) or ADULT.search(plain(title)) or not inside(box, lat, lon): continue
                days = days_of('|'.join(f'{a}<->{b}' for a, b in spans), kind)
                if days: found.append([title, kind, sport, text(venue, 90), text(town, 60), lat, lon, tidy(days), link(url), name])
            if len(found) < least: raise RuntimeError(f'presque vide ({len(found)})')
            return name, now, found
        except Exception as error:
            print(name, 'en panne :', type(error).__name__, str(error)[:60])
            return name, None, there()
    with ThreadPoolExecutor(4) as pool: done = list(pool.map(one, [*ELSEWHERE, *EUROPE, *ASIA, *AMERICA]))
    for name, at, found in done: print(name, len(found), at or 'repris du site')
    return [r for _, _, found in done for r in found], {name: at for name, at, _ in done if at}


def of(row):
    """La source d'une ligne ; les lignes de DATAtourisme n'en portent pas."""
    return row[9] if len(row) > 9 else ''


def once(rows):
    """La même sortie dans deux bases voisines (Luxembourg et Lorraine, Genève et l'Ain…) : la première source la garde."""
    seen, out = defaultdict(list), []
    meet = lambda a, b: any(x <= d2 and y >= d1 for x, y in a[7] for d1, d2 in b[7])
    for r in rows:
        title, spot = re.sub(r'[\W_]+', ' ', plain(r[0])).strip(), (round(r[5] / 0.02), round(r[6] / 0.03))
        near = [o for a in (-1, 0, 1) for b in (-1, 0, 1) for o in seen[spot[0] + a, spot[1] + b] if of(o[1]) != of(r)] if of(r) else []
        # « Kula Shaker » ici, « Kula Shaker at den Atelier 2027 » là : le même concert, le même jour.
        if any((t == title or min(len(t), len(title)) >= 5 and (t.startswith(title + ' ') or title.startswith(t + ' '))) and meet(o, r) for t, o in near): continue
        seen[spot].append((title, r))
        out.append(r)
    return out


def inside(box, lat, lon): return box[0] <= lat <= box[2] and box[1] <= lon <= box[3]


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


class Before:
    """Ce que le site montre aujourd'hui (pour ne jamais le vider sur une panne). Sans ancien site : rien, jamais une erreur."""
    def __init__(self):
        self.cells = {}
        try: self.index = self.load('index') if SITE else {}
        except Exception: self.index = {}

    def load(self, name):
        with urllib.request.urlopen(urllib.request.Request(f'{SITE}/agenda/{name}.json', headers={'User-Agent': 'catalog-builder'}), timeout=25) as answer: body = answer.read(30_000_000)
        return json.loads(gzip.decompress(body) if body[:2] == b'\x1f\x8b' else body)

    def rows(self, keep, box=(-90, -180, 90, 180)):
        """Les lignes que `keep` garde, avec leurs jours encore à venir."""
        found = []
        for name in self.index.get('cases', []):
            if not re.fullmatch(r'-?\d+_-?\d+', name): continue
            lat, lon = map(int, name.split('_'))
            if lat + 1 < box[0] or lat > box[2] or lon + 1 < box[1] or lon > box[3]: continue
            try:
                if name not in self.cells: self.cells[name] = self.load(name)
            except Exception: continue
            found += [[*r[:7], [d for d in r[7] if d[1] >= FIRST], *r[8:]] for r in self.cells[name] if keep(r)]
        return [r for r in found if r[7]]

    def read_today(self, name):
        """Relue il y a moins de 20 heures : ces services publics ne sont pas relus à chaque mise en ligne."""
        at = (self.index.get('ailleurs') or {}).get(name)
        try: return at if at and datetime.now(timezone.utc) - datetime.strptime(at, '%Y-%m-%dT%H:%MZ').replace(tzinfo=timezone.utc) < timedelta(hours=20) else None
        except ValueError: return None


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
        # Une commune que la source n'écrit pas : on ne la nomme que s'il n'y a rien de mieux, par la salle.
        name = Counter(r[4] for r in group).most_common(2)
        name = next((n for n, _ in name if n), '')
        there = [r for r in group if r[4] == name]
        middle = lambda n: round(sorted(r[n] for r in there)[len(there) // 2], 3)
        towns.append([name or there[0][3], middle(5), middle(6), len(group), mask([s for r in group if r[1] != 'expo' for s in r[7]])])
    grounds = defaultdict(list)
    for path in MATCHS.glob('*_*.json'):
        for m in json.loads(path.read_text()): grounds[(m[5], m[6], m[7], m[2])].append((m[0], m[10] if len(m) > 10 else m[0]))
    venues = [[v, la, lo, sport, mask([s for s in spans if s[1] >= FIRST and s[0] <= LAST])] for (v, la, lo, sport), spans in grounds.items()]
    return {'from': FIRST, 'towns': sorted(towns, key=lambda t: -t[3]), 'venues': sorted(v for v in venues if v[4] != '0')}


def main():
    old, now = Before(), datetime.now(timezone.utc).strftime('%Y-%m-%dT%H:%MZ')
    try:
        rows = read(fetch())
        if len(rows) < LEAST: raise RuntimeError(f'presque vide ({len(rows)})')
    except Exception as error:
        print('agenda en panne :', type(error).__name__, str(error)[:60])
        rows = old.rows(lambda r: not of(r))
        if not rows: raise SystemExit(1)
    more, at = elsewhere(old, now)
    rows = once(rows + more)
    tiles = defaultdict(list)
    for r in sorted(rows, key=lambda r: (r[7][0], r[0])): tiles[f'{math.floor(r[5])}_{math.floor(r[6])}'].append(r)
    OUT.mkdir(parents=True, exist_ok=True)
    for path in OUT.glob('*.json'): path.unlink()
    dump = lambda name, value: (OUT / (name + '.json')).write_text(json.dumps(value, ensure_ascii=False, separators=(',', ':')))
    for name, group in tiles.items(): dump(name, group)
    dump('index', {'at': now, 'ailleurs': at, 'cases': sorted(tiles)})
    dump('loin', far(rows))
    print(len(rows), 'événements,', len(tiles), 'cases ;', dict(Counter(r[1] for r in rows)), dict(Counter(r[2] for r in rows if r[1] == 'sport')))


main()
