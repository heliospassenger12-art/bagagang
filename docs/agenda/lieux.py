"""Les points des salles dont la source n'écrit que l'adresse ou le nom, UNE fois pour toutes (à relancer si trop de salles manquent) :
  python3 -I docs/agenda/lieux.py [source…]

OpenStreetMap (© contributeurs, ODbL) donne le point de CETTE adresse (même rue, même numéro, même ville ou code postal) ou de la salle de ce
nom EXACT, dans cette ville (à moins de 12 km de son centre), et seulement s'il n'y en a qu'une. Sinon pas de point : la salle ne s'affiche pas.
Écrit lieux.json {source: {lieu tel que la source l'écrit: [lat, lon]}}.
"""
import json, math, re, sys, time, urllib.parse, urllib.request
from collections import defaultdict
from datetime import date
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
sys.dont_write_bytecode = True
import amerique
import asie
import europe
from ailleurs import get, raw
from europe import clean, plain, split_street

FILE, TODAY = Path(__file__).resolve().parent / 'lieux.json', date.today().isoformat()


def overpass(query):
    for left in (4, 3, 2, 1, 0):
        try:
            with urllib.request.urlopen(urllib.request.Request('https://overpass.openstreetmap.fr/api/interpreter', data=urllib.parse.urlencode({'data': query}).encode(), headers={'User-Agent': 'catalog-builder'}), timeout=180) as answer: return json.loads(answer.read())['elements']
        except Exception as error:
            print('  encore', type(error).__name__, flush=True)
            if not left: raise
            time.sleep(15)


quoted = lambda value: '"' + value.replace('\\', '').replace('"', '\\"') + '"'
def far(a, b): return 111.19 * math.hypot(a[0] - b[0], (a[1] - b[1]) * math.cos(math.radians(a[0])))


def ask(box, clauses, size=40):
    found = []
    for n in range(0, len(clauses), size):
        found += overpass(f'[out:json][timeout:150][bbox:{",".join(map(str, box))}];(' + ''.join(clauses[n:n + size]) + ');out tags center;')
        print('   ', min(n + size, len(clauses)), '/', len(clauses), len(found), flush=True)
    return [(e['tags'], ((e.get('center') or e)['lat'], (e.get('center') or e)['lon'])) for e in found]


def one_spot(points, most=0.4):
    """Un seul endroit : tous les objets trouvés se touchent presque (le bâtiment, son entrée, sa salle)."""
    return points and all(far(points[0], p) <= most for p in points)


VENUES = ('["amenity"~"^(theatre|arts_centre|nightclub|events_venue|concert_hall|music_venue|community_centre|conference_centre|exhibition_centre|cinema|townhall|place_of_worship|bar|pub|cafe)$"]', '["tourism"~"^(museum|gallery|attraction)$"]',
          '["leisure"~"^(stadium|sports_centre|sports_hall|ice_rink|park|dance|track)$"]', '["historic"~"^(castle|monastery|building|church|manor)$"]', '["building"~"^(church|cathedral|chapel|stadium|sports_hall|civic)$"]')
bare = lambda name: re.sub(r'[^\w]+', ' ', plain(name)).strip()


def halls_of(box, names):
    """{nom sans accents ni ponctuation: [points]} : les lieux de sortie de la zone, et tout ce qui porte exactement un des noms cherchés."""
    halls, half = defaultdict(list), (box[0] + box[2]) / 2
    # Un pays entier ferait trop d'un coup : on n'y cherche que les noms exacts.
    whole = (box[2] - box[0]) * (box[3] - box[1]) > 16
    for part in () if whole else ((box[0], box[1], half, box[3]), (half, box[1], box[2], box[3])):
        for kind in VENUES:
            for t, at in ask(part, [f'nwr{kind}["name"];']):
                for k in ('name', 'alt_name', 'short_name', 'official_name'):
                    if t.get(k): halls[bare(t[k])].append(at)
    for t, at in ask(box, [f'nwr["name"={quoted(n)}];' for n in sorted(names) if len(n) > 3 and bare(n) not in halls]):
        if not any(k in t for k in ('highway', 'place', 'railway', 'public_transport', 'waterway')) or t.get('highway') == 'pedestrian' or t.get('place') == 'square': halls[bare(t['name'])].append(at)
    return halls


def pick(halls, name, near, alone=False):
    """Le nom exact ; sinon « Rockhal Main Hall » → « Rockhal », si un seul lieu de la commune commence ainsi."""
    name = bare(name)
    good = lambda points: [p for p in points if near(p)] if near else points if alone and (' ' in name or len(name) >= 5 and not name.isascii()) else []
    there = good(halls.get(name, []))
    if one_spot(there): return there
    if near and len(name) >= 7:
        starts = [p for n, points in halls.items() if len(n) >= 7 and (name.startswith(n + ' ') or n.startswith(name + ' ')) for p in good(points)]
        if one_spot(starts): return starts
    return []


def locate(box, asked):
    """asked : {lieu: {'names': [...], 'street', 'number', 'postcode', 'town', 'alone' (pays où le nom suffit)}} → {lieu: point}"""
    towns = sorted({a['town'] for a in asked.values() if a.get('town')} | {n for a in asked.values() if a.get('commune') for n in a['names']})
    centres = defaultdict(list)
    for t, at in ask(box, [f'nwr["place"~"^(city|town|village|suburb|municipality|hamlet)$"][{k}={quoted(v)}];' for v in towns for k in ('"name"', '"name:en"', '"name:es"')]):
        for k in ('name', 'name:en', 'name:es'):
            if t.get(k): centres[t[k]].append(at)
    # « rue » ou « Rue » : les deux s'écrivent.
    near = lambda a, p: any(far(c, p) <= 12 for c in centres.get(a.get('town'), []))
    found, streets = {}, sorted({(a['street'], a['number']) for a in asked.values() if a.get('street') and a.get('number')})
    homes = defaultdict(list)
    for t, at in ask(box, [f'nwr["addr:street"={quoted(v)}]["addr:housenumber"={quoted(n)}];' for s, n in streets for v in {s, s[0].upper() + s[1:]}]): homes[(t['addr:street'].lower(), t['addr:housenumber'])].append((t, at))
    halls = halls_of(box, {n for a in asked.values() for n in a['names']})
    for key, a in asked.items():
        there = [at for t, at in homes.get(((a.get('street') or '').lower(), a.get('number')), []) if (a.get('postcode') and t.get('addr:postcode', '').replace(' ', '') == a['postcode']) or (a.get('town') and (t.get('addr:city') == a['town'] or near(a, at)))]
        if not one_spot(there):
            for name in a['names']:
                there = pick(halls, name, (lambda p: near(a, p)) if a.get('town') else None, a.get('alone'))
                if there: break
            else:
                # « Trier, Germany » : la source ne dit que la commune ; son centre, si elle n'a pas d'homonyme.
                there = next((centres[n] for n in a['names'] if a.get('commune') and one_spot(centres.get(n, []), 6)), [])
                if not there: continue
        found[key] = [round(there[0][0], 5), round(there[0][1], 5)]
    return found


# ------------------------------------------------------------------  ce que chaque source écrit
def from_luxembourg():
    out = {}
    for e in get('https://sitraka.lu/events-open.json')['events']:
        if e['category'] not in ('Culture', 'Sport'): continue
        names, street, number, town = europe.read_place(e['location'])
        for n, key in enumerate(keys := europe.keys_of(names, street, number, town)):
            here = street and n == len(keys) - 1
            out[key] = {'names': [] if here else [names[n]], 'street': street if here or n == 0 else '', 'number': number if here or n == 0 else '', 'town': town, 'commune': not here and names[n] == town}
    return (48.6, 4.6, 50.8, 7.6), out


def from_linz():
    body, out = raw('https://www.linztermine.at/schnittstelle/downloads/locations_xml.php').decode('utf-8', 'replace'), {}
    for number, place in re.findall(r'<location id="(\d+)">(.*?)</location>', body, re.S):
        cut = lambda tag: clean((re.search(rf'<{tag}>\s*(?:<!\[CDATA\[)?(.*?)(?:\]\]>)?\s*</{tag}>', place, re.S) or ['', ''])[1])
        street, house = split_street(re.sub(r'str\.', 'straße', cut('street')))
        out[number] = {'names': [cut('name')], 'street': street, 'number': house, 'postcode': cut('postcode'), 'town': cut('city')}
    used = set(re.findall(r'<location id="(\d+)"', raw('https://www.linztermine.at/schnittstelle/downloads/events_xml.php').decode('utf-8', 'replace')))
    return (48.1, 14.1, 48.5, 14.6), {k: v for k, v in out.items() if k in used}


def from_neuss():
    out = {}
    for e in get('https://opendata.rhein-kreis-neuss.de/api/explore/v2.1/catalog/datasets/stadt-neuss-veranstaltungskalender/exports/json?' + urllib.parse.urlencode({'where': f"datetimeend>='{TODAY}'", 'select': 'ort,kategorie'})):
        if not e['ort'] or e['kategorie'] not in europe.NEUSS: continue
        bits = [b.strip() for b in e['ort'].split(',')]
        street, number = next((s for s in map(split_street, reversed(bits[1:])) if s[0]), ('', ''))
        out[e['ort']] = {'names': [bits[0], re.sub(r' Neuss$', '', bits[0])], 'street': street, 'number': number, 'town': 'Neuss'}
    return (51.1, 6.55, 51.3, 6.85), out


def from_euskadi():
    out = {}
    for page in europe.euskadi_pages():
        for e in page['items']:
            hall, town = e.get('establishmentEs'), e.get('municipalityEs')
            if hall and town and e.get('typeEs') in europe.EUSKADI:
                out[f'{hall}|{town}'] = {'names': [*dict.fromkeys([hall, e.get('establishmentEu') or hall, re.sub(r'\s*\([^)]*\)', '', hall), re.sub(r' de ' + re.escape(town.split('/')[0].strip()) + '$', '', hall)])], 'towns': [town, *(t.strip() for t in town.split('/')), e.get('municipalityEu') or town], 'centre': (float(e['municipalityLatitude']), float(e['municipalityLongitude'])) if e.get('municipalityLatitude') else None}
    return (41.9, -3.5, 43.5, -0.7), out


def from_estonie():
    out = {}
    for e in europe.estonia_shows():
        hall, town = e.get('location_venue_name') or '', e.get('location_address_city') or ''
        bits = [b.strip(' .') for b in hall.split(',')]
        names = [*dict.fromkeys([hall.strip(' .'), *bits, *(re.sub(r' (saal|suur saal|v[aä]ike saal|auditoorium)$', '', b) for b in bits)])]
        if hall: out[f'{hall}|{town}'] = {'names': [n for n in names if n not in ('Tallinn', 'Tartu')], 'town': town or next((b for b in bits if b in ('Tallinn', 'Tartu')), ''), 'alone': True}
    return (57.5, 21.7, 59.8, 28.3), out


def from_italie():
    out = {}
    for e in europe.ministry_events():
        if e['type'] not in europe.MINISTRY or not e['city']: continue
        street, number = split_street(re.split(r' - |, \d{5}', e['address'])[0])
        bits = [e['site'], *re.split(r' - | – ', e['site'])]
        out[f"{e['site']}|{e['city']}"] = {'names': [*dict.fromkeys(b.strip() for b in bits if len(b) > 8)], 'street': street.replace(',', ''), 'number': number, 'postcode': e['postcode'], 'town': e['city']}
    return (35.4, 6.6, 47.1, 18.6), out


def from_basel():
    return (47.5, 7.5, 47.6, 7.7), {n: {'names': [n, *other], 'town': 'Basel'} for n, other in (('St. Jakobshalle', ['St. Jakobshalle Basel']), ('St. Jakob-Park', []), ('St. Jakob-Arena', ['St. Jakob Arena']), ('Sportanlage St. Jakob', ['Sportanlagen St. Jakob']))}


def from_heraklion():
    return (35.2, 24.9, 35.4, 25.3), {clean(w): {'names': [clean(w), *(b.strip() for b in re.split(r' [-–] ', clean(w)))], 'alone': True} for w in re.findall(r'<mec:location>([^<]+)', raw('https://www.heraklion.gr/events/feed/').decode('utf-8', 'replace'))}


def from_taiwan():
    # Ce que la base du ministère ne place nulle part. Un nom chinois d'au moins cinq signes, unique dans tout le pays, suffit.
    placed, out = set(), {}
    events = list(asie.culture_events())
    for _, _, e in events: placed |= {clean(s['locationName']) for s in e['showInfo'] if s.get('latitude')}
    for _, _, e in events:
        for s in e['showInfo']:
            hall = clean(s['locationName'])
            if hall and hall not in placed: out[hall] = {'names': [*dict.fromkeys([hall, re.split(r'[ （(－-]', hall)[0]])], 'alone': True}
    return asie.TAIWAN_BOX, out


def from_hongkong():
    # OpenStreetMap y écrit les deux langues à la suite : « 香港體育館 Hong Kong Coliseum ».
    return (22.1, 113.8, 22.6, 114.5), {asie.bare_hall(n): {'names': [f'{asie.bare_hall(zh)} {asie.bare_hall(n)}', asie.bare_hall(n)], 'alone': True} for n, lat, _, zh in asie.hong_kong_venues().values() if not lat and not n.startswith('Venues in')}


def from_bigsight():
    return (35.6, 139.75, 35.66, 139.85), {'東京ビッグサイト': {'names': ['東京ビッグサイト'], 'alone': True}}


def from_reddeer():
    return (52.2, -113.95, 52.35, -113.7), {clean(e['venue']): {'names': [*dict.fromkeys([clean(e['venue']), *clean(e['venue']).split('/'), clean(e['venue']).replace(' Arts Centre', '').replace('&', 'and')])], 'alone': True} for e in amerique.reddeer_events() if e['venue'] and (e['startTime'] or '')[:10] >= TODAY}


def from_austin():
    return (30.1, -98.0, 30.55, -97.5), {n: {'names': [n], 'alone': True} for n in ('Palmer Events Center', 'Austin Convention Center')}


if __name__ == '__main__':
    stored = json.loads(FILE.read_text()) if FILE.exists() else {}
    for source in sys.argv[1:] or ['luxembourg', 'linz', 'neuss', 'euskadi', 'estonie', 'italie', 'basel', 'heraklion', 'taiwan', 'hongkong', 'bigsight', 'reddeer', 'austin']:
        box, asked = globals()['from_' + source]()
        print(source, len(asked), 'lieux', flush=True)
        for a in asked.values():
            if a.get('centre'): a['town'] = a['towns'][0]
        if source == 'euskadi':  # la base donne déjà le centre de la commune
            halls = halls_of(box, {n for a in asked.values() for n in a['names']})
            found = {}
            for key, a in asked.items():
                for name in a['names']:
                    there = pick(halls, name, lambda p: a['centre'] and far(a['centre'], p) <= (8 if ' ' in bare(name) else 2))  # « Arenal » : il y en a d'autres un peu plus loin
                    if there:
                        found[key] = [round(there[0][0], 5), round(there[0][1], 5)]
                        break
        else: found = locate(box, asked)
        # Ce qui était déjà placé le reste : une salle absente aujourd'hui peut revenir demain.
        stored[source] = dict(sorted({**stored.get(source, {}), **found}.items()))
        print(source, len(found), '/', len(asked), 'placés', flush=True)
        FILE.write_text(json.dumps(stored, ensure_ascii=False, separators=(',', ':')) + '\n')
