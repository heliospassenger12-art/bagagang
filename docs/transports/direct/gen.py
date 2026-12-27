#!/usr/bin/env python3
"""
Prépare le plan d'un réseau pour « En direct » : lignes, couleurs, tracés et arrêts.

    python3 -I docs/transports/direct/gen.py bordeaux chemin/vers/gtfs.zip
    … un.zip deux.zip       plusieurs fichiers officiels pour une même ville (Kuala Lumpur : bus, navettes du métro, métro) ; le
                            premier commande la date de fin avec les suivants, sauf un fichier sans aucun bus
    … --traces autre.zip    un second fichier officiel du même réseau, pour ce qui manque au premier (Amiens) : tracés,
                            couleurs et noms des lignes, retrouvés par leur numéro
    … --licence "ODbL 1.0"  écrite dans le plan, quand la source l'impose (Rennes)
    … --vers dossier        où ranger le plan, au lieu de public/transit (`renouveler.py` le vérifie avant de s'en servir)

Source : le fichier d'horaires officiel du réseau (GTFS), publié en données ouvertes ; l'adresse de chaque réseau est
dans README.md. Rien n'est inventé : noms, couleurs, tracés et arrêts sont ceux du fichier. Le résultat,
public/transit/<réseau>.json, est FABRIQUÉ : ne pas le modifier à la main. À refaire quand le réseau change ses lignes
(la date de fin est dans le fichier).
"""
import argparse
import collections
import csv
import datetime
import html
import io
import itertools
import json
import math
import os
import re
import unicodedata
import zipfile

HERE = os.path.dirname(os.path.abspath(__file__))
OUT = os.path.join(HERE, '..', '..', '..', 'public', 'transit')
# Un tracé est allégé tant qu'il ne s'écarte pas de plus de 3 mètres du vrai.
TOLERANCE = 3.0
KINDS = {'0': 'tram', '1': 'metro', '2': 'train', '3': 'bus', '4': 'boat', '5': 'tram', '6': 'cable', '7': 'funicular', '11': 'bus', '12': 'metro'}
ORDER = ['metro', 'tram', 'train', 'funicular', 'cable', 'boat', 'bus']
# Un réseau qui ne réunit pas ses quais : ceux du même nom, si proches, sont un seul arrêt.
SAME_STOP = 200
# Au-delà de cette distance (médiane, en mètres) entre un tracé et ses arrêts, le tracé est faux.
ASTRAY = 400
# Des réseaux dont le direct ne parle pas la langue du plan. `line`, `quay` : le nom que le direct donne à une ligne, à un quai.
WORDS = {
    # Carcassonne : ligne « 7 » (son numéro), quai « 0:PN02 » (son code).
    'carcassonne': {'line': lambda route: route['route_short_name'].strip(), 'quay': lambda stop: f"0:{stop['stop_code']}"},
    # Barentin : quai « 30035 », écrit « FR:76057:ZE:30035:ATOUMOD041 » dans le plan.
    'barentin': {'line': lambda route: route['route_short_name'].strip(), 'quay': lambda stop: stop['stop_id'].split(':')[3]},
    # Kuala Lumpur : les navettes du métro s'appellent « T810 » dans le direct, « 30000009 » dans le plan ; les autres bus, pareil des deux côtés.
    'kuala-lumpur': {'line': lambda route: route['route_short_name'] if route['route_id'].isdigit() else route['route_id'], 'quay': lambda stop: stop['stop_id']},
    # Penang : ligne « 101 » (son numéro).
    'penang': {'line': lambda route: route['route_short_name'].strip(), 'quay': lambda stop: stop['stop_id']},
}
# Le direct n'y dit que la course, pas la ligne : le plan garde la liste des courses de chaque ligne.
TRIPS_ONLY = {'bourg-en-bresse'}
# Seuls les pôles y réunissent leurs quais : les autres arrêts se réunissent par leur nom.
HALF_GROUPED = {'prague', 'sofia'}
# Un fichier pour toute une région : les lignes de la ville seulement. Prague : les trains « S » de la banlieue proche restent.
# Norvège : pas les cars scolaires (type 712), qu'un voyageur ne prend pas.
NORWAY = ('tromso', 'trondheim', 'stavanger', 'kristiansand', 'alesund')
CITY_ONLY = {
    'prague': lambda route: route['is_regional'] == '0' or re.fullmatch(r'S[1-9]', route['route_short_name']),
    **{city: lambda route: route['route_type'] != '712' for city in NORWAY},
}
MALAYSIA = ('kuala-lumpur', 'penang')
# Kuala Lumpur cite deux fois sa ligne « BRT » (des bus sur voie réservée) : dans le fichier des bus et dans celui du métro.
CITY_ONLY_TWICE = {'kuala-lumpur': {'BRT'}}
# Et pas les bus qui s'en éloignent plus que ça (centre, kilomètres) : le fichier compte aussi ceux des villes voisines.
CITY_BUSES = {'prague': ((50.0875, 14.4213), 20)}
# Pareil pour toutes les lignes, bateaux compris : un fichier norvégien couvre tout un comté.
CITY_LINES = {
    'tromso': ((69.6489, 18.95508), 30),
    'trondheim': ((63.43049, 10.39506), 25),
    'stavanger': ((58.97005, 5.73332), 30),
    'kristiansand': ((58.14671, 7.9956), 25),
    'alesund': ((62.47225, 6.15492), 25),
}
# Tracés moins fins (mètres) pour un réseau immense : le plan se télécharge sur un téléphone.
COARSER = {'prague': 6}
# Chaque arrêt y est suivi de sa commune en capitales : « Campus (LONGUENESSE) ».
WITH_TOWN = {'saint-omer'}
# Destination qui n'est qu'un numéro de service : « 107-A », « 303-R - Mercredi », « 2050 », « TAD18 ».
CODE = re.compile(r'(TAD)?\d+[A-Z]?(-[AR]( - .*)?)?')


def kind_of(route_type):
    """Type du GTFS, y compris les types détaillés (« 900 » = tram, « 700 » = bus…)."""
    if route_type in KINDS:
        return KINDS[route_type]
    family = int(route_type or 3) // 100
    return {1: 'train', 2: 'bus', 4: 'metro', 7: 'bus', 8: 'bus', 9: 'tram', 10: 'boat', 12: 'boat', 13: 'cable', 14: 'funicular'}.get(family, 'bus')


def name_of(route, kind):
    """Le numéro écrit sur le véhicule. Un bateau « 952 » que le réseau appelle « LE BATO 2 » devient « Bato 2 »."""
    name = (route.get('route_short_name') or route['route_id']).strip()
    title = ' '.join((route.get('route_long_name') or '').split())
    if kind == 'boat' and name.isdigit() and title and len(title) <= 14:
        return re.sub(r'^le ', '', title, flags=re.I).capitalize()
    return name


def metres(a, b):
    """Distance entre deux points (latitude, longitude)."""
    return math.hypot((a[1] - b[1]) * 111320 * math.cos(math.radians(a[0])), (a[0] - b[0]) * 110574)


def rows(archive, name):
    # Plusieurs fichiers pour une ville : l'un après l'autre.
    if isinstance(archive, list):
        for one in archive:
            yield from rows(one, name) or []
        return
    if name not in archive.namelist():
        return
    with archive.open(name) as raw:
        for row in csv.DictReader(io.TextIOWrapper(raw, 'utf-8-sig', newline='')):
            # Bourg-en-Bresse écrit « d&apos;O » pour « d'O ».
            yield {key: html.unescape(value) if isinstance(value, str) and '&' in value else value for key, value in row.items()}


# Ces lettres-là sont les mêmes à l'œil, mais pas pour un ordinateur : Sofia les mélange (« Bаkston »).
LOOKALIKES = str.maketrans('АВЕКМНОРСТХаеорсух', 'ABEKMHOPCTXaeopcyx')


def in_latin(archive):
    """Les noms en lettres latines, quand le réseau les donne lui-même (Sofia) : `traduire(champ, texte)`."""
    said = {(row['field_name'], row.get('field_value')): row['translation'] for row in rows(archive, 'translations.txt') or [] if row['language'] == 'en' and row.get('field_value')}
    return lambda field, text: said.get((field, text), text).translate(LOOKALIKES)


def away(place, points):
    """À combien de mètres d'un tracé se trouve cet endroit."""
    k, best = math.cos(math.radians(place[0])), math.inf
    for a, b in zip(points, points[1:]):
        dx, dy = (b[1] - a[1]) * k, b[0] - a[0]
        size = dx * dx + dy * dy
        t = max(0, min(1, ((place[1] - a[1]) * k * dx + (place[0] - a[0]) * dy) / size)) if size else 0
        best = min(best, metres(place, (a[0] + dy * t, a[1] + (b[1] - a[1]) * t)))
    return best


def simplify(points, tolerance):
    """Douglas-Peucker, en mètres."""
    if len(points) < 3:
        return points
    kx = 111320 * math.cos(math.radians(points[0][0]))
    ky = 110574
    flat = [(lon * kx, lat * ky) for lat, lon in points]
    keep = [False] * len(points)
    keep[0] = keep[-1] = True
    stack = [(0, len(points) - 1)]
    while stack:
        a, b = stack.pop()
        ax, ay = flat[a]
        dx, dy = flat[b][0] - ax, flat[b][1] - ay
        size = dx * dx + dy * dy
        worst, at = tolerance * tolerance, -1
        for i in range(a + 1, b):
            px, py = flat[i][0] - ax, flat[i][1] - ay
            t = max(0, min(1, (px * dx + py * dy) / size)) if size else 0
            away = (px - t * dx) ** 2 + (py - t * dy) ** 2
            if away > worst:
                worst, at = away, i
        if at >= 0:
            keep[at] = True
            stack += [(a, at), (at, b)]
    return [p for p, k in zip(points, keep) if k]


def encode(points):
    """Tracé compact (« encoded polyline », 5 décimales ≈ 1 m)."""
    out, last = [], (0, 0)
    for lat, lon in points:
        now = (round(lat * 1e5), round(lon * 1e5))
        for value in (now[0] - last[0], now[1] - last[1]):
            value = ~(value << 1) if value < 0 else value << 1
            while value >= 0x20:
                out.append(chr((0x20 | (value & 0x1F)) + 63))
                value >>= 5
            out.append(chr(value + 63))
        last = now
    return ''.join(out)


def flat(text):
    """Sans accents ni majuscules, lettre pour lettre."""
    return ''.join(unicodedata.normalize('NFD', letter)[0] for letter in text).lower()


def untangle(text):
    """Bourg-en-Bresse colle commune, arrêt, et arrêt raccourci : « Cormoz-CORMOZ - ECOLE PRIMAIRE-COR-ECOLE PRIMAIRE »."""
    text = ' '.join(text.split())
    # « COLLeGE » : une majuscule accentuée perdue en route.
    text = ' '.join(word.upper() if re.search(r'[A-Z]{2}', word) and re.fullmatch(r"[^a-z]*([aeiou][^a-z]+|[aeiou])+", word) else word for word in text.split(' '))
    # La commune en minuscules, puis la même (ou la nouvelle) en capitales : c'est là que commence le vrai nom.
    text = re.sub(r"^.*?[a-zà-ÿ]-(?=[A-ZÀ-Þ'-]{2})", '', text)
    village, _, place = text.partition(' - ')
    if place and village.isupper():
        for cut in re.finditer('-', place):
            rest = place[cut.end():]
            if re.match(r'[A-Z]{3}-', rest) or village.startswith(rest[:5]):
                return f'{village.strip()} - {place[:cut.start()].strip()}'
        return text
    plain = flat(text)
    town = re.fullmatch(r'(.+?)-(.+)-(.+)', plain)
    while town:
        if town[2].startswith(town[3]):
            return text[town.start(2):town.end(2)]
        town = re.compile(r'(.{%d,}?)-(.+)-(.+)' % (len(town[1]) + 1)).fullmatch(plain)
    return text


def stop_name(text, network=''):
    """« Gare du Nord quai C » (Amiens), « Gares - Quai I » (Saint-Malo), « .PRIVAS Lycée (Quai 4) » (Montélimar) : le quai n'est
    pas le nom de l'arrêt, et les quais d'un même nom sont réunis."""
    if network == 'bourg-en-bresse':
        text = untangle(text)
    # Sofia nomme chaque quai de métro : « Business Park metro station (4) (B) ».
    if network == 'sofia':
        text = re.sub(r'( \([0-9A-D]\))+$', '', text)
    # Chaque arrêt de l'Alpe d'Huez commence par le nom de la station : « ALPE D'HUEZ- LES BERGERS ».
    if network == 'alpe-dhuez':
        text = re.sub(r"^ALPE D'HUEZ- *", '', text)
    # Malaisie : code du poteau devant (« (M1) KL2254 MINDEF SQUARE (OPP) »), quai ou côté de la rue derrière (« en face », « ouest »…).
    if network in MALAYSIA:
        text = re.sub(r'( ?\((PLATFORM [^)]*|OPP|BARAT|TIMUR|UTARA|SELATAN)\))+$', '', re.sub(r'^(\(M\d?\) )?((?!SS)[A-Z]{2,3}\d+ )?(?=\S)', '', ' '.join(text.split())))
    name = re.sub(r' quai( [A-Z0-9])?$', '', ' '.join(text.split()).lstrip('.'))
    name = re.sub(r'( -)? (Quai [A-Z0-9]{1,3}|\((?i:quai) [A-Z0-9]{1,3}\))$', '', name)
    return re.sub(r" \([A-ZÀ-Þ' -]+\)$", '', name) if network in WITH_TOWN else name


def heading(text, line, last):
    """Où va une course : ce qu'écrit le réseau, sinon le nom de son dernier arrêt."""
    # Tignes, Val d'Isère, Valmorel écrivent le départ et l'arrivée : « Daille n°1 > Téléphériques du Fornet n°12 ».
    said = re.sub(rf'^{re.escape(line)}[A-Z]? (?=\D)', '', text).split(' > ')[-1]
    # Avignon écrit parfois « Aller » ou « Retour » : ce n'est pas un endroit.
    return last if not said or said in ('Aller', 'Retour') or CODE.fullmatch(said) else said


def route_title(trips):
    """Une ligne sans titre, mais dont la course dit les deux bouts : « MRT SEMANTAN - MONT KIARA »."""
    text = ' '.join((trips[0].get('trip_headsign') or '').split())
    return text if ' - ' in text else ''


def malay_heading(text, loop):
    """La Malaisie écrit « JETI - TELUK BAHANG » ou « From Ampang to Sentul Timur » : l'arrivée seule. Une boucle garde les deux bouts."""
    text = re.sub(r' \(EKS\)$', '', ' '.join(text.split()))
    return text if loop else re.split(r'\s+-\s*|\s*-\s+', re.sub(r'^From .+ to ', '', text))[-1]


def is_list(names):
    """Des dizaines d'arrêts rangés par ordre alphabétique : la liste d'un minibus à la demande, pas son chemin (Pays de l'Or, 156 arrêts)."""
    names = [flat(name) for name in names]
    return len(names) >= 30 and sum(a <= b for a, b in zip(names, names[1:])) >= 0.85 * (len(names) - 1)


def title_of(text, line):
    """« Ligne 1 : Gare <> Campus », « 1- Gare <> Campus » : le numéro est déjà sur la pastille."""
    number = rf'(ligne )?({re.escape(line)}|{re.escape(line.lstrip("L") or line)})'
    title = re.sub(rf'^{number}\s*[-:]\s*', '', ' '.join(text.split()).replace(' ~ ', ' - '), flags=re.I)
    # « Vitosha - Sofia Airport - Vitosha » : l'aller et le retour.
    there = re.fullmatch(r'(.+?) - (.+) - \1', title)
    title = f'{there[1]} - {there[2]}' if there else title
    return '' if re.fullmatch(rf'(.* )?{number}', title, flags=re.I) and len(title) < 14 else title


def color(value):
    value = (value or '').strip().lstrip('#').upper()
    return f'#{value}' if len(value) == 6 and all(c in '0123456789ABCDEF' for c in value) else None


def services_in_use(archive, first, last):
    """Services qui roulent au moins un jour entre les deux dates."""
    days = ['monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday', 'sunday']
    used = set()
    span = [first + datetime.timedelta(days=i) for i in range((last - first).days + 1)]
    for row in rows(archive, 'calendar.txt') or []:
        if any(row['start_date'] <= d.strftime('%Y%m%d') <= row['end_date'] and row[days[d.weekday()]] == '1' for d in span):
            used.add(row['service_id'])
    for row in rows(archive, 'calendar_dates.txt') or []:
        if row['exception_type'] == '1' and first.strftime('%Y%m%d') <= row['date'] <= last.strftime('%Y%m%d'):
            used.add(row['service_id'])
    return used


def last_day(archive):
    """Dernier jour où roule au moins une course : certains fichiers annoncent une fin bien plus lointaine (ou aucune)."""
    trips = collections.Counter(t['service_id'] for t in rows(archive, 'trips.txt'))
    names = ['monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday', 'sunday']
    count = collections.Counter()
    for row in rows(archive, 'calendar.txt') or []:
        day, end = (datetime.datetime.strptime(row[k], '%Y%m%d').date() for k in ('start_date', 'end_date'))
        while day <= end:
            if row[names[day.weekday()]] == '1':
                count[day.strftime('%Y%m%d')] += trips[row['service_id']]
            day += datetime.timedelta(days=1)
    for row in rows(archive, 'calendar_dates.txt') or []:
        count[row['date']] += trips[row['service_id']] * (1 if row['exception_type'] == '1' else -1)
    return max((day for day, many in count.items() if many > 0), default='')


class Spare:
    """Le second fichier : les lignes par numéro, et leurs tracés."""
    # Un tracé convient s'il passe à moins de 60 m de chaque arrêt, dans l'ordre.
    NEAR = 60

    def __init__(self, path, names):
        self.routes, self.stops, self.shapes = {}, {}, collections.defaultdict(list)
        if not path:
            return
        archive = zipfile.ZipFile(path)
        self.routes = {r['route_short_name'].strip(): r for r in rows(archive, 'routes.txt')}
        if names:
            self.stops = {stop['stop_id']: stop for stop in rows(archive, 'stops.txt')}
        number = {r['route_id']: name for name, r in self.routes.items()}
        points = collections.defaultdict(list)
        for row in rows(archive, 'shapes.txt') or []:
            points[row['shape_id']].append((int(row['shape_pt_sequence']), float(row['shape_pt_lat']), float(row['shape_pt_lon'])))
        for name, shape in sorted({(number[t['route_id']], t['shape_id']) for t in rows(archive, 'trips.txt') if t['route_id'] in number and t.get('shape_id') in points}):
            self.shapes[name].append([(lat, lon) for _, lat, lon in sorted(points[shape])])

    def trace(self, name, stops):
        """Le tracé de cette ligne qui passe le mieux par ces arrêts, coupé à ses deux bouts ; `None` s'il n'y en a pas."""
        found = []
        for shape in self.shapes.get(name, []):
            at, worst, places = 0.0, 0.0, []
            for stop in stops:
                best = None
                # Le premier passage près de l'arrêt, en avançant : une boucle repasse plus loin au même endroit.
                for i in range(int(at), len(shape) - 1):
                    a, b = shape[i], shape[i + 1]
                    k = math.cos(math.radians(a[0]))
                    dx, dy = (b[1] - a[1]) * k, b[0] - a[0]
                    size = dx * dx + dy * dy
                    t = max(0, min(1, (((stop[1] - a[1]) * k) * dx + (stop[0] - a[0]) * dy) / size)) if size else 0
                    if i + t < at:
                        t = at - i
                    away = metres(stop, (a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t))
                    if best is None or away < best[0]:
                        best = (away, i + t)
                    elif best[0] < 25 and away > 250:
                        break
                if best is None or best[0] > self.NEAR:
                    break
                worst, at = max(worst, best[0]), best[1]
                places.append(at)
            else:
                found.append((worst, len(found), shape, places[0], places[-1]))
        if not found:
            return None
        _, _, shape, first, last = min(found)
        spot = lambda p: tuple(shape[int(p)][j] + (shape[min(int(p) + 1, len(shape) - 1)][j] - shape[int(p)][j]) * (p - int(p)) for j in (0, 1))
        return [spot(first), *shape[int(first) + 1:int(last) + 1], spot(last)]


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument('network')
    parser.add_argument('gtfs', nargs='+')
    parser.add_argument('--traces')
    parser.add_argument('--licence')
    parser.add_argument('--vers', default=OUT)
    options = parser.parse_args()
    network = options.network
    words = WORDS.get(network, {})
    archives = [zipfile.ZipFile(path) for path in options.gtfs]
    archive = archives if len(archives) > 1 else archives[0]
    spare = Spare(options.traces, network in TRIPS_ONLY)
    straight = []
    info = next(iter(rows(archive, 'feed_info.txt') or []), {})
    today = datetime.date.today()
    active = services_in_use(archive, today - datetime.timedelta(days=1), today + datetime.timedelta(days=120))
    latin = in_latin(archive) if network == 'sofia' else lambda field, text: text
    kept = CITY_ONLY.get(network, lambda route: True)
    routes = {r['route_id']: {**r, 'route_long_name': latin('route_long_name', r.get('route_long_name') or '')} for r in rows(archive, 'routes.txt') if kept(r) and r['route_id'] not in CITY_ONLY_TWICE.get(network, ())}
    if network == 'kuala-lumpur':
        for route in routes.values():
            # Les navettes du métro n'ont qu'un nom, qui est leur numéro ; et « SUNWAY LINE » s'écrit « BRT » dans l'autre fichier.
            if not route['route_short_name'].strip():
                route.update(route_short_name=route['route_long_name'], route_long_name='')
            elif route['route_short_name'] == 'SUNWAY LINE':
                route.update(route_short_name='BRT')
            # Une navette appelée « PAVILION BUKIT JALIL (PAVBJ) » : son sigle, sinon son code, tient sur la pastille.
            elif len(route['route_short_name']) > 8:
                sigle = re.search(r'\((\w+)\)$', route['route_short_name'])
                route.update(route_short_name=sigle[1] if sigle else route['route_id'])
    trips = [t for t in rows(archive, 'trips.txt') if t['service_id'] in active and t['route_id'] in routes]

    # Chaque « chemin » d'une ligne : un sens et un tracé, avec sa course la plus fréquente.
    ways = collections.defaultdict(list)
    for trip in trips:
        ways[(trip['route_id'], trip.get('direction_id') or '0', trip.get('shape_id') or '')].append(trip)

    # Les arrêts de quelques courses par chemin, pour garder la plus complète.
    sample = {}
    for key, list_ in ways.items():
        for trip in list_[:: max(1, len(list_) // 6)][:6]:
            sample[trip['trip_id']] = key
    calls = collections.defaultdict(list)
    for row in rows(archive, 'stop_times.txt'):
        # Ni montée ni descente : un repère du conducteur (aiguillage, demi-tour), pas un arrêt.
        if row['trip_id'] in sample and not (row.get('pickup_type') == '1' and row.get('drop_off_type') == '1'):
            calls[row['trip_id']].append((int(row['stop_sequence']), row['stop_id']))

    shapes = collections.defaultdict(list)
    wanted = {key[2] for key in ways}
    for row in rows(archive, 'shapes.txt') or []:
        if row['shape_id'] in wanted:
            shapes[row['shape_id']].append((int(row['shape_pt_sequence']), float(row['shape_pt_lat']), float(row['shape_pt_lon'])))

    stops = {s['stop_id']: {**s, 'stop_name': latin('stop_name', s['stop_name'])} for s in rows(archive, 'stops.txt')}
    # Un arrêt = son nom et ses quais (un par sens) ; « parent_station » les réunit quand le réseau le donne, sinon leur nom.
    areas, area_of = [], {}
    alone = network in HALF_GROUPED or not any(stop.get('parent_station') for stop in stops.values())
    namesakes = collections.defaultdict(list)

    def area(stop_id):
        if stop_id in area_of:
            return area_of[stop_id]
        stop = stops[stop_id]
        # Bourg-en-Bresse : noms illisibles dans ce fichier, bien écrits dans l'autre, sous le même code.
        known = spare.stops.get(stop.get('stop_code') or '')
        parent = stop.get('parent_station') or ''
        home = parent if parent in stops else stop_id
        if home not in area_of or home == stop_id:
            base = stops[home]
            name, place = stop_name((known or base)['stop_name'], network), (float(base['stop_lat']), float(base['stop_lon']))
            twin = next((at for at in namesakes[name] if metres((areas[at]['lat'], areas[at]['lon']), place) <= SAME_STOP), None) if alone else None
            if twin is None:
                twin = len(areas)
                areas.append({'name': name, 'lat': place[0], 'lon': place[1], 'quays': []})
                namesakes[name].append(twin)
            area_of[home] = twin
        area_of[stop_id] = area_of[home]
        areas[area_of[stop_id]]['quays'].append(words['quay'](stop) if words else stop_id)
        return area_of[stop_id]

    lines = []
    dropped = []
    for route_id, route in routes.items():
        mine = sorted(((k, v) for k, v in ways.items() if k[0] == route_id), key=lambda kv: -len(kv[1]))
        if not mine:
            dropped.append(route['route_short_name'])
            continue
        total = sum(len(v) for _, v in mine)
        out = []
        for (_, direction, shape_id), list_ in mine:
            best = max((calls[t['trip_id']] for t in list_ if t['trip_id'] in calls), key=len, default=[])
            order = [stop_id for _, stop_id in sorted(best) if stop_id in stops]
            if is_list([stops[s]['stop_name'] for s in order]):
                continue
            points = [(lat, lon) for _, lat, lon in sorted(shapes.get(shape_id, []))]
            places = [(float(stops[s]['stop_lat']), float(stops[s]['stop_lon'])) for s in order]
            # Un tracé qui ne passe pas par ses propres arrêts est faux (Longwy : un sur deux est dessiné dans le Sahara).
            some = places[:: max(1, len(places) // 6)]
            if len(points) > 1 and some and sorted(away(place, points) for place in some)[len(some) // 2] > ASTRAY:
                points = []
            # Un tracé qui ne fait que relier les arrêts : on ne sait pas par quelles rues passe le bus, et le plan le dit.
            rough = bool(places) and all(min(metres(point, place) for place in places) < 30 for point in points)
            if rough or len(points) < 2:
                better = spare.trace(route['route_short_name'].strip(), places)
                points, rough = better or places, not better
            if rough:
                straight.append(route['route_short_name'].strip())
            if len(points) < 2:
                continue
            zone = CITY_LINES.get(network) or (CITY_BUSES.get(network) if kind_of(route['route_type']) == 'bus' else None)
            if zone and any(metres(place, zone[0]) > zone[1] * 1000 for place in places):
                out = []
                break
            to = latin('trip_headsign', collections.Counter(t.get('trip_headsign') or '' for t in list_).most_common(1)[0][0])
            calls_at = [at for at, _ in itertools.groupby(area(s) for s in order)]
            last = areas[calls_at[-1]]['name'] if calls_at else ''
            if network in MALAYSIA:
                to = malay_heading(to, len(calls_at) > 2 and calls_at[0] == calls_at[-1])
            to = last if order and stops[order[-1]].get('stop_code') in spare.stops else heading(stop_name(to, network), route['route_short_name'].strip(), last)
            way = {'dir': int(direction), 'to': to, 'shape': encode(simplify(points, COARSER.get(network, TOLERANCE))), 'stops': calls_at, **({'straight': 1} if rough else {})}
            # Saint-Omer redonne un tracé par course, toujours le même : une seule fois suffit.
            if way not in out:
                out.append(way)
        if not out:
            dropped.append(route['route_short_name'])
            continue
        look = route if (route.get('route_color') or '').strip() else spare.routes.get(route['route_short_name'].strip(), route)
        # Kristiansand : noir partout où aucune couleur n'a été choisie.
        plain = network in NORWAY and look.get('route_color') == '000000'
        lines.append({
            'id': words['line'](route) if words else route_id,
            'name': name_of(route, kind_of(route['route_type'])),
            'title': title_of(look.get('route_long_name') or (route_title(mine[0][1]) if network in MALAYSIA else ''), route['route_short_name'].strip()),
            'kind': kind_of(route['route_type']),
            'color': None if plain else color(look.get('route_color')),
            'text': None if plain else color(look.get('route_text_color')),
            'trips': total,
            'ways': out,
            **({'runs': sorted(t['trip_id'] for t in rows(archive, 'trips.txt') if t['route_id'] == route_id)} if network in TRIPS_ONLY else {}),
        })
    # Le métro de Kuala Lumpur se dit valable jusqu'à la fin de l'année, chaque année : les bus, eux, changent vraiment.
    timed = [one for one in archives if len(archives) == 1 or any(kind_of(r['route_type']) == 'bus' for r in rows(one, 'routes.txt'))]
    lines.sort(key=lambda line: (ORDER.index(line['kind']), -line['trips']))
    result = {
        'version': 1,
        'network': network,
        'date': today.isoformat(),
        'until': min(day for day in (info.get('feed_end_date'), *(last_day(one) for one in timed)) if day),
        **({'licence': options.licence} if options.licence else {}),
        **({'partial': 1} if network in CITY_ONLY else {}),
        'stops': [[a['name'], round(a['lat'] * 1e5), round(a['lon'] * 1e5), a['quays']] for a in areas],
        'lines': lines,
    }
    os.makedirs(options.vers, exist_ok=True)
    target = os.path.join(options.vers, f'{network}.json')
    with open(target, 'w', encoding='utf-8') as f:
        json.dump(result, f, ensure_ascii=False, separators=(',', ':'))
        f.write('\n')
    kinds = collections.Counter(line['kind'] for line in lines)
    print(f"{network} : {len(lines)} lignes {dict(kinds)}, {sum(len(line['ways']) for line in lines)} tracés, {len(areas)} arrêts, {os.path.getsize(target) // 1024} Ko ; sans course prévue : {', '.join(dropped) or 'aucune'} ; jusqu'au {result['until']}"
          + (f" ; en ligne droite d'arrêt en arrêt : {', '.join(sorted(set(straight)))}" if straight else ''))


if __name__ == '__main__':
    main()
