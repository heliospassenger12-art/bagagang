#!/usr/bin/env python3
"""
Fabrique le réseau ferré léger de l'app : de quoi poser un train SNCF sur ses vraies voies, entre deux gares.

    python3 -I docs/radar/rails.py relever   <dossier GTFS> <dossier des voies>    # télécharge les voies (~30 min)
    python3 -I docs/radar/rails.py fabriquer <dossier GTFS> <dossier des voies>    # écrit public/radar/rails.json
    python3 -I docs/radar/rails.py dessiner  <image.png> [ouest sud est nord]      # regarde le résultat (Pillow)

Sources :
  les voies     OpenStreetMap (© ses contributeurs, licence ODbL), par un serveur Overpass public ;
  les gares     le fichier d'horaires de SNCF Voyageurs (GTFS, licence ODbL) : nom, code à 8 chiffres, position, et
                surtout quelles gares se suivent dans les horaires.
Rien n'est écrit de mémoire : positions, noms et vitesses viennent de ces deux fichiers. Là où OpenStreetMap ne dit pas
la vitesse, on prend la médiane des voies de la même sorte (calculée sur place) : c'est un repère, pas un fait.

Règles :
  1. Les voies de service (garage, triage, embranchements) sont laissées de côté ; ne restent que voies principales,
     voies à quai et liaisons. Les voies de la RATP sont écartées, celles du tram ne servent qu'aux tram-trains.
  2. Un train arrive par un côté d'une bifurcation et repart par l'autre : il ne fait pas demi-tour sur un aiguillage.
     Chaque nœud a donc deux côtés, et chaque arête dit par quel côté elle y entre. C'est ce qui évite les faux
     raccourcis en épingle.
  3. Les voies parallèles et voisines (double voie, voies d'une gare) ne font qu'une seule ligne.
  4. On ne garde que ce qui sert à relier deux gares qui se suivent dans les horaires, par le chemin le plus rapide.
     Un train ordinaire (TER, Intercités, nuit) évite les lignes à grande vitesse : il a son propre chemin. Les horaires
     disent les exceptions : des TER qui les prennent (« quick » : à Lille Europe), des TGV qui restent sur la ligne
     ordinaire (« slow » : de Turin à Milan).
  5. Les tracés sont ensuite lissés et allégés (SMOOTH, TOLERANCE), et les vitesses résumées par arête sans changer sa
     durée.

Résultat, FABRIQUÉ (ne pas le modifier à la main) : public/radar/rails.json, sous licence ODbL. Sa forme est décrite
dans README.md et lue par src/domain/rails.ts.
"""
import collections
import csv
import datetime
import glob
import gzip
import heapq
import json
import math
import os
import re
import sys
import time
import unicodedata
import urllib.error
import urllib.parse
import urllib.request

HERE = os.path.dirname(os.path.abspath(__file__))
OUT = os.path.join(HERE, '..', '..', 'public', 'radar', 'rails.json')

# --- Relevé ---------------------------------------------------------------------------------------------------------
SERVER = 'https://overpass.openstreetmap.fr/api/interpreter'
# Serveur gratuit et partagé : une demande à la fois, une pause entre deux.
PAUSE = 20
# Côté d'un carreau, en degrés.
STEP = 1.5

# --- Horaires -------------------------------------------------------------------------------------------------------
# « StopPoint:OCETGV INOUI-87547000 » : la famille du train, puis le code de la gare.
STOP = re.compile(r'^StopPoint:OCE(.+)-(\d{8})$')
# Trains à grande vitesse : les seuls à prendre les lignes à grande vitesse.
FAST_TRAINS = {'TGV INOUI', 'OUIGO', 'Lyria', 'ICE'}

# --- Voies ----------------------------------------------------------------------------------------------------------
# Usages sans voyageurs.
NOT_FOR_US = {'industrial', 'military', 'test', 'science', 'scientific', 'crane'}
# Réseaux où ne passe aucun train de ces horaires : sans cela, un TGV traverserait Paris par le tunnel du RER.
OTHER_NETWORKS = {'RATP'}
# Deux voies de même sorte, parallèles (à PARALLEL degrés près) et à moins de BESIDE mètres : la même ligne.
BESIDE = 16
PARALLEL = 10
# On compare les voies tous les SAMPLE mètres, et à chaque aiguillage.
SAMPLE = 400
# Une gare : la voie la plus proche, et toutes celles qui la longent, tant qu'il n'y a pas PLATFORMS mètres de vide. D'autres
# quais sont parfois à l'écart (à Lyon Perrache, ceux de la ligne de Givors) : on regarde jusqu'à STATION_MORE mètres plus loin.
# Des voies en impasse vont avec les autres si elles finissent à la hauteur de la gare, à BUFFERS mètres près (les butoirs ne
# sont pas alignés) ; plus loin, ce sont d'autres quais (à Avignon TGV, ceux du train qui vient du centre).
STATION_REACH = 600
STATION_MORE = 300
PLATFORMS = 35
BUFFERS = 80
# Deux chemins entre les deux mêmes points qui ne s'écartent pas de plus de CORRIDOR mètres : la même ligne.
CORRIDOR = 150
# Trois repères pour choisir le chemin, les mêmes dans src/domain/rails.ts (ce ne sont pas des vitesses de trains) :
#   un train ordinaire évite les lignes à grande vitesse : elles lui coûtent AVOID fois leur durée ;
#   ailleurs, une voie plus rapide que ORDINARY km/h ne lui sert pas davantage (sans cela, le train de nuit de Montauban à
#   Paris passerait par Bordeaux) ;
#   chaque kilomètre coûte PER_KM secondes de plus que sa durée : à une minute près, le plus court l'emporte (sans cela,
#   Mulhouse – Paris-Gare-de-Lyon passerait par Strasbourg). De 1 à 10 secondes, le résultat est le même.
AVOID = 6
ORDINARY = 160
PER_KM = 3
# Entre la ligne à grande vitesse et l'ordinaire, l'horaire tranche :
#   un chemin qui demande, à pleine vitesse, plus de TIGHT fois la durée prévue n'est pas le bon : un vrai train garde de la marge ;
#   un TGV met d'ordinaire PACE fois la durée à pleine vitesse, plus START secondes. C'est MESURÉ sur les 149 couples de gares où
#   son chemin ne fait pas de doute : neuf fois sur dix, l'horaire est entre 0,90 et 1,18 fois cette prévision (de Turin à Milan, 1,96
#   par la ligne à grande vitesse). Il quitte cette ligne quand l'autre explique mieux l'horaire, d'au moins CLEARLY (dix pour cent).
TIGHT = 0.95
PACE = 1.2
START = 240
CLEARLY = 0.1
# Un chemin plus long que MOST_DETOUR fois le vol d'oiseau, plus MOST_EXTRA mètres, est un faux : l'app ne le montre pas.
MOST_DETOUR = 2.2
MOST_EXTRA = 25000
# Une voie qui sert déjà coûte un peu moins : deux trains prennent la même plutôt que sa voisine.
REUSE = 0.97

# --- Résultat -------------------------------------------------------------------------------------------------------
# Deux aiguillages plus proches que ça ne font qu'une bifurcation.
KNOT = 120
# Un tracé est d'abord lissé (un point tous les STRIDE mètres, moyenne à SMOOTH mètres autour), puis allégé tant qu'il ne
# s'écarte pas de plus de TOLERANCE mètres.
STRIDE = 25
SMOOTH = 100
TOLERANCE = 60


# ---------------------------------------------------------------------------
# Géométrie. Projection de Mercator : elle garde les angles ; `scale` rend les vrais mètres.
# ---------------------------------------------------------------------------

EARTH = 6371008.8


def project(lat, lon):
    return EARTH * math.radians(lon), EARTH * math.log(math.tan(math.pi / 4 + math.radians(lat) / 2))


def unproject(point):
    return math.degrees(2 * math.atan(math.exp(point[1] / EARTH)) - math.pi / 2), math.degrees(point[0] / EARTH)


def scale(y):
    """Vrais mètres dans un mètre de la projection, à cette hauteur."""
    return 1 / math.cosh(y / EARTH)


def gap(a, b):
    """Distance réelle, en mètres."""
    return math.hypot(b[0] - a[0], b[1] - a[1]) * scale((a[1] + b[1]) / 2)


def size_of(points):
    return sum(gap(a, b) for a, b in zip(points, points[1:]))


def foot(p, a, b):
    """Le point de [a, b] le plus proche de p : (distance projetée, part du chemin de a à b)."""
    dx, dy = b[0] - a[0], b[1] - a[1]
    size = dx * dx + dy * dy
    t = max(0.0, min(1.0, ((p[0] - a[0]) * dx + (p[1] - a[1]) * dy) / size)) if size else 0.0
    return math.hypot(a[0] + dx * t - p[0], a[1] + dy * t - p[1]), t


def away(p, points):
    """Distance réelle d'un point à un tracé."""
    return min(foot(p, a, b)[0] for a, b in zip(points, points[1:])) * scale(p[1])


def simplify(points, tolerance):
    """Douglas-Peucker ; tolérance en vrais mètres."""
    if len(points) < 3:
        return points
    limit = tolerance / scale(points[0][1])
    keep = [False] * len(points)
    keep[0] = keep[-1] = True
    stack = [(0, len(points) - 1)]
    while stack:
        i, j = stack.pop()
        worst, at = limit, -1
        a, b = points[i], points[j]
        for k in range(i + 1, j):
            off = foot(points[k], a, b)[0]
            if off > worst:
                worst, at = off, k
        if at >= 0:
            keep[at] = True
            stack += [(i, at), (at, j)]
    return [p for p, k in zip(points, keep) if k]


def evenly(points, step):
    """Le même tracé, avec un point tous les `step` mètres environ, à distances égales."""
    sizes = [gap(a, b) for a, b in zip(points, points[1:])]
    total = sum(sizes)
    count = max(1, round(total / step))
    out, k, done = [points[0]], 0, 0.0
    for i in range(1, count):
        want = total * i / count
        while done + sizes[k] < want:
            done += sizes[k]
            k += 1
        (ax, ay), (bx, by), t = points[k], points[k + 1], (want - done) / sizes[k]
        out.append((ax + (bx - ax) * t, ay + (by - ay) * t))
    return out + [points[-1]]


class Grid:
    """Retrouve vite les segments proches d'un point."""

    CELL = 60.0

    def __init__(self):
        self.cells = collections.defaultdict(list)

    def add(self, owner, points):
        cell = self.CELL
        for k, (a, b) in enumerate(zip(points, points[1:])):
            steps = int(max(abs(b[0] - a[0]), abs(b[1] - a[1])) / (cell / 2)) + 1
            seen = None
            for i in range(steps + 1):
                t = i / steps
                key = (int((a[0] + (b[0] - a[0]) * t) // cell), int((a[1] + (b[1] - a[1]) * t) // cell))
                if key != seen:
                    self.cells[key].append((owner, k))
                    seen = key

    def near(self, p, reach):
        """`reach` en mètres de la projection."""
        cell, cells = self.CELL, self.cells
        found = set()
        for cx in range(int((p[0] - reach) // cell), int((p[0] + reach) // cell) + 1):
            for cy in range(int((p[1] - reach) // cell), int((p[1] + reach) // cell) + 1):
                here = cells.get((cx, cy))
                if here:
                    found.update(here)
        return found


# ---------------------------------------------------------------------------
# Horaires
# ---------------------------------------------------------------------------

Station = collections.namedtuple('Station', 'name lat lon')


class Leg:
    """Deux gares qui se suivent dans les horaires, sans le sens. Pour chaque sorte (0 : train ordinaire, 1 : à grande vitesse),
    le nombre de trains, jour après jour sur la période du fichier, et la durée de chaque course : [(secondes, nombre de trains)]."""

    def __init__(self):
        self.trains = [0, 0]
        self.times = ([], [])
        self.tram = False  # un tram-train


def middle(values):
    """La médiane de [(valeur, poids)]."""
    values, total = sorted(values), 0
    half = sum(weight for _, weight in values) / 2
    for value, weight in values:
        total += weight
        if total >= half:
            return value


def rows(folder, name):
    with open(os.path.join(folder, name), encoding='utf-8-sig', newline='') as f:
        yield from csv.DictReader(f)


def seconds(text):
    hours, minutes, rest = text.split(':')
    return int(hours) * 3600 + int(minutes) * 60 + int(rest)


def read_timetable(folder):
    """Les gares desservies par un train, et les couples de gares qui se suivent. Les cars sont écartés, même rangés parmi les trains."""
    kind_of_route = {row['route_id']: row['route_type'] for row in rows(folder, 'routes.txt')}
    days = collections.Counter(row['service_id'] for row in rows(folder, 'calendar_dates.txt') if row['exception_type'] == '1')
    trips = {row['trip_id']: (kind_of_route[row['route_id']], days[row['service_id']]) for row in rows(folder, 'trips.txt')}
    calls = collections.defaultdict(list)
    for row in rows(folder, 'stop_times.txt'):
        calls[row['trip_id']].append((int(row['stop_sequence']), row['stop_id'], row['arrival_time'], row['departure_time']))
    places = {}
    for row in rows(folder, 'stops.txt'):
        if row['location_type'] == '1':
            places[row['stop_id'][-8:]] = Station(' '.join(row['stop_name'].split()), float(row['stop_lat']), float(row['stop_lon']))
    legs = collections.defaultdict(Leg)
    for trip, stops in calls.items():
        route_type, running = trips[trip]
        stops = [(STOP.match(stop), arrival, departure) for _, stop, arrival, departure in sorted(stops)]
        # 3 = car. Un car de remplacement est rangé parmi les trains, mais son arrêt dit « Car ».
        if route_type == '3' or any(not stop or stop[1].startswith('Car ') for stop, *_ in stops):
            continue
        for (one, _, leaves), (two, arrives, _) in zip(stops, stops[1:]):
            if one[2] != two[2]:
                leg, fast = legs[min(one[2], two[2]), max(one[2], two[2])], int(one[1] in FAST_TRAINS)
                leg.trains[fast] += running
                leg.tram |= one[1] == 'TramTrain'
                leg.times[fast].append((seconds(arrives) - seconds(leaves), running))
    used = {code for pair in legs for code in pair}
    return {code: places[code] for code in sorted(used)}, dict(legs)


# ---------------------------------------------------------------------------
# Relevé des voies
# ---------------------------------------------------------------------------

def tiles(stations, legs):
    """Les carreaux à demander : ceux que traversent les trains. Là où ne passent que des trains à grande vitesse (loin en
    Allemagne, en Italie, en Espagne), les lignes principales suffisent."""
    full, light = set(), set()
    for (one, two), leg in legs.items():
        a, b = stations[one], stations[two]
        km = math.hypot((a.lat - b.lat) * 110.6, (a.lon - b.lon) * 111.3 * math.cos(math.radians((a.lat + b.lat) / 2)))
        steps, margin = max(1, int(km / 8)), 0.06 + min(0.25, km / 1330)
        for i in range(steps + 1):
            lat, lon = a.lat + (b.lat - a.lat) * i / steps, a.lon + (b.lon - a.lon) * i / steps
            for up in (-margin, 0, margin):
                for right in (-margin * 1.4, 0, margin * 1.4):
                    (full if leg.trains[0] else light).add((math.floor((lat + up) / STEP), math.floor((lon + right) / STEP)))
    return [(tile, False) for tile in sorted(full)] + [(tile, True) for tile in sorted(light - full)]


def question(tile, main_only):
    row, column = tile
    box = f'{row * STEP:g},{column * STEP:g},{(row + 1) * STEP:g},{(column + 1) * STEP:g}'
    what = '["railway"="rail"]["usage"="main"]' if main_only else '["railway"~"^(rail|narrow_gauge|light_rail)$"]'
    return f'[out:json][timeout:180][bbox:{box}];way{what}["service"!~"^(yard|siding|spur)$"]->.w;.w out body qt;node(w.w);out skel qt;'


def tram_question(stations, legs):
    """Un tram-train finit en ville sur les voies du tram (Mulhouse) : celles qui longent ses arrêts, et elles seules."""
    ways = ''.join(f'way["railway"="tram"]["service"!~"^(yard|siding|spur)$"](around:400,{stations[one].lat},{stations[one].lon},{stations[two].lat},{stations[two].lon});'
                   for (one, two), leg in sorted(legs.items()) if leg.tram)
    return f'[out:json][timeout:180];({ways})->.w;.w out body qt;node(w.w);out skel qt;'


def tile_path(folder, tile, main_only):
    return os.path.join(folder, f"{'g' if main_only else 't'}_{tile[0] * STEP:g}_{tile[1] * STEP:g}.json.gz")


def ask(path, text):
    """Une demande au serveur, gardée sur le disque. Attend longtemps quand il refuse."""
    for turn in range(1, 6):
        request = urllib.request.Request(SERVER, urllib.parse.urlencode({'data': text}).encode(), {'User-Agent': 'catalog-builder/1.0'})
        try:
            with urllib.request.urlopen(request, timeout=240) as response:
                raw = response.read()
            data = json.loads(raw)
            if data.get('remark'):
                raise ValueError('réponse coupée')
            with gzip.open(path + '.tmp', 'wb') as f:
                f.write(raw)
            os.replace(path + '.tmp', path)
            print(os.path.basename(path), len(raw) // 1024, 'Ko', flush=True)
            return
        except (urllib.error.URLError, ValueError, OSError) as error:
            print(os.path.basename(path), 'refusé :', error, flush=True)
            time.sleep(turn * 60)


def lacking(stations, legs, folder):
    """Ce qu'il reste à demander : [(fichier où garder la réponse, question)]."""
    asks = [(tile_path(folder, tile, main_only), question(tile, main_only)) for tile, main_only in tiles(stations, legs)]
    asks.append((os.path.join(folder, 'trams.json.gz'), tram_question(stations, legs)))
    return [(path, text) for path, text in asks if not os.path.exists(path)]


def stop_if_lacking(stations, legs, folder):
    """Une réponse absente ferait un trou dans le réseau : mieux vaut s'arrêter et le dire."""
    names = [os.path.basename(path) for path, _ in lacking(stations, legs, folder)]
    if names:
        sys.exit(f"Il manque {len(names)} réponse(s) du serveur des voies : {', '.join(names)}. Relancer « relever » : il ne redemande que cela.")


def fetch(timetable, folder):
    """Une demande à la fois ; reprend où l'on s'était arrêté."""
    os.makedirs(folder, exist_ok=True)
    stations, legs = read_timetable(timetable)
    for path, text in lacking(stations, legs, folder):
        ask(path, text)
        time.sleep(PAUSE)
    stop_if_lacking(stations, legs, folder)


# ---------------------------------------------------------------------------
# Lecture des voies
# ---------------------------------------------------------------------------

def speed_of(tags):
    """« 160 », « 160;200 », « 60 mph » : la plus grande vitesse écrite, en km/h. Rien d'écrit : None."""
    best = None
    for key in ('maxspeed', 'maxspeed:forward', 'maxspeed:backward'):
        for number, miles in re.findall(r'(\d+(?:\.\d+)?)\s*(mph)?', tags.get(key) or ''):
            value = float(number) * (1.609344 if miles else 1)
            if 5 <= value <= 350:
                best = max(best or 0, value)
    return best


class Track:
    """Un bout de voie entre deux nœuds partagés, aux étiquettes uniformes."""

    __slots__ = ('way', 'kind', 'fast', 'level', 'speed', 'sort', 'points', 'along', 'ends')

    def __init__(self, way, tags, points, ends):
        self.way = way
        self.kind = tags['railway']
        self.fast = tags.get('highspeed') == 'yes'
        # Une voie sur un pont n'est pas voisine de celle qui passe dessous.
        level = re.match(r'-?\d+', tags.get('layer') or '')
        self.level = int(level[0]) if level else 1 if tags.get('bridge', 'no') != 'no' else -1 if tags.get('tunnel', 'no') != 'no' else 0
        self.speed = speed_of(tags)
        usage = tags.get('usage') or ''
        self.sort = (self.kind, self.fast, usage if usage in ('main', 'branch', 'tourism') else '', tags.get('service') or '')
        self.points = points
        self.ends = ends
        self.along = [0.0]
        for a, b in zip(points, points[1:]):
            self.along.append(self.along[-1] + math.hypot(b[0] - a[0], b[1] - a[1]))

    def heading(self, k):
        a, b = self.points[k], self.points[k + 1]
        size = math.hypot(b[0] - a[0], b[1] - a[1]) or 1.0
        return (b[0] - a[0]) / size, (b[1] - a[1]) / size


def read_tracks(folder):
    nodes, ways = {}, {}
    for path in sorted(glob.glob(os.path.join(folder, '*.json.gz'))):
        with gzip.open(path) as f:
            elements = json.load(f)['elements']
        for element in elements:
            if element['type'] == 'node':
                nodes[element['id']] = project(element['lat'], element['lon'])
            elif element['id'] not in ways:
                tags = element.get('tags') or {}
                if tags.get('usage') not in NOT_FOR_US and tags.get('operator') not in OTHER_NETWORKS:
                    ways[element['id']] = (element['nodes'], tags)
    # Un nœud partagé par deux voies, ou au bout d'une voie : on coupe là.
    uses = collections.Counter()
    for refs, _ in ways.values():
        uses.update(refs)
        uses[refs[0]] += 1
        uses[refs[-1]] += 1
    tracks = []
    for way, (refs, tags) in ways.items():
        start = 0
        for i in range(1, len(refs)):
            if uses[refs[i]] > 1:
                points = [nodes[ref] for ref in refs[start:i + 1]]
                if refs[start] != refs[i] and size_of(points) > 0:
                    tracks.append(Track(way, tags, simplify(points, 1.5), (refs[start], refs[i])))
                start = i
    return tracks


def usual_speeds(tracks):
    """Vitesse médiane (pondérée par la longueur) des voies de chaque sorte : le repère là où rien n'est écrit."""
    said = collections.defaultdict(list)
    for track in tracks:
        if track.speed:
            for sort in (track.sort, track.sort[:3], track.sort[:2]):
                said[sort].append((track.speed, track.along[-1]))
    return {sort: middle(values) for sort, values in said.items()}


# ---------------------------------------------------------------------------
# Coupes : là où des voies parallèles sont côte à côte, elles ne font qu'un point
# ---------------------------------------------------------------------------

class Cuts:
    """Des points posés sur les voies, réunis quand ils sont à la même hauteur de la même ligne. Celui de la voie la plus
    rapide donne sa place et sa direction à l'ensemble."""

    def __init__(self):
        self.parent, self.place, self.axis, self.rank = [], [], [], []

    def new(self, place, axis, rank):
        self.parent.append(len(self.parent))
        self.place.append(place)
        self.axis.append(axis)
        self.rank.append(rank)
        return len(self.parent) - 1

    def find(self, i):
        parent = self.parent
        while parent[i] != i:
            parent[i] = parent[parent[i]]
            i = parent[i]
        return i

    def join(self, i, j):
        i, j = self.find(i), self.find(j)
        if i != j:
            if (self.rank[i], -i) < (self.rank[j], -j):
                i, j = j, i
            self.parent[j] = i


def rank_of(track):
    """La voie qui représente les autres : connue, rapide, et pas une liaison."""
    return (track.sort[3] == '', track.speed or 0)


class Layout:
    """Toutes les voies, et les points où elles se touchent ou se côtoient."""

    def __init__(self, tracks):
        self.tracks, self.cuts, self.grid = tracks, Cuts(), Grid()
        self.marks = [[] for _ in tracks]  # par voie : (distance depuis son début, coupe)
        self.at_end = [[None, None] for _ in tracks]
        self.lonely = set()  # coupes au bout d'une voie qui ne continue pas
        for i, track in enumerate(tracks):
            self.grid.add(i, track.points)
        self._join_ends()
        self._join_neighbours()

    def _join_ends(self):
        """Les voies qui partagent un nœud d'OpenStreetMap se touchent. Deux voies qui se croisent à niveau, non."""
        ends = collections.defaultdict(list)
        for i, track in enumerate(self.tracks):
            ends[track.ends[0]].append((i, 0, track.heading(0)))
            ends[track.ends[1]].append((i, 1, track.heading(len(track.points) - 2)))
        for here in ends.values():
            groups = [here]
            if len(here) >= 4:
                groups = []
                for one in here:
                    group = next((g for g in groups if abs(g[0][2][0] * one[2][0] + g[0][2][1] * one[2][1]) > math.cos(math.radians(35))), None)
                    if group:
                        group.append(one)
                    else:
                        groups.append([one])
                if any(len(group) < 2 for group in groups):
                    groups = [here]
            for group in groups:
                i, end, heading = max(group, key=lambda one: (rank_of(self.tracks[one[0]]), -one[0]))
                cut = self.cuts.new(self.tracks[i].points[-end], heading, rank_of(self.tracks[i]))
                if len(here) == 1:
                    self.lonely.add(cut)
                for i, end, _ in group:
                    self.at_end[i][end] = cut

    def mark(self, i, k, t):
        """Pose une coupe sur la voie i, dans son segment k."""
        track = self.tracks[i]
        along = track.along[k] + t * (track.along[k + 1] - track.along[k])
        if along < 0.5:
            return self.at_end[i][0]
        if along > track.along[-1] - 0.5:
            return self.at_end[i][1]
        a, b = track.points[k], track.points[k + 1]
        cut = self.cuts.new((a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t), track.heading(k), rank_of(track))
        self.marks[i].append((along, cut))
        return cut

    def beside(self, p, axis, i):
        """Les voies de même sorte, parallèles à celle-ci et à sa hauteur : (voie, segment, part)."""
        me, tracks = self.tracks[i], self.tracks
        reach, found = BESIDE / scale(p[1]), {}
        parallel, shift = math.cos(math.radians(PARALLEL)), 4 / scale(p[1])
        for j, k in self.grid.near(p, reach):
            other = tracks[j]
            if j == i or other.kind != me.kind or other.fast != me.fast or other.level != me.level:
                continue
            a, b = other.points[k], other.points[k + 1]
            off, t = foot(p, a, b)
            if off > reach or (j in found and found[j][0] <= off):
                continue
            ux, uy = other.heading(k)
            if abs(ux * axis[0] + uy * axis[1]) < parallel:
                continue
            if abs((a[0] + (b[0] - a[0]) * t - p[0]) * axis[0] + (a[1] + (b[1] - a[1]) * t - p[1]) * axis[1]) > shift:
                continue
            found[j] = (off, k, t)
        return [(j, k, t) for j, (_, k, t) in sorted(found.items())]

    def _join_neighbours(self):
        done = set()
        for i, track in enumerate(self.tracks):
            last = len(track.points) - 2
            for end, k, p in ((0, 0, track.points[0]), (1, last, track.points[-1])):
                cut = self.at_end[i][end]
                if cut not in done:
                    done.add(cut)
                    for j, m, t in self.beside(p, track.heading(k), i):
                        self.cuts.join(cut, self.mark(j, m, t))
            total = track.along[-1]
            count = math.ceil(total * scale(track.points[0][1]) / SAMPLE)
            k = 0
            for step in range(1, count):
                along = total * step / count
                while track.along[k + 1] < along:
                    k += 1
                t = (along - track.along[k]) / (track.along[k + 1] - track.along[k])
                a, b = track.points[k], track.points[k + 1]
                near = self.beside((a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t), track.heading(k), i)
                if near:
                    cut = self.mark(i, k, t)
                    for j, m, u in near:
                        self.cuts.join(cut, self.mark(j, m, u))

    def anchor(self, station, trams):
        """Où une gare touche les voies : [(coupe, mètres)]. Les voies à quai parallèles ne font qu'un point ; une autre
        ligne qui passe là (une gare de correspondance à deux étages) en fait un second. Les voies du tram ne comptent que
        pour un arrêt où ne passent que des tram-trains."""
        p = project(station.lat, station.lon)
        real = scale(p[1])
        for reach in (150, 300, STATION_REACH):
            near = {}
            for j, k in self.grid.near(p, (reach + STATION_MORE) / real):
                track = self.tracks[j]
                if track.kind == 'tram' and not trams:
                    continue
                off, t = foot(p, track.points[k], track.points[k + 1])
                if j not in near or off < near[j][0]:
                    near[j] = (off, k, t)
            feet = []
            for j, (off, k, t) in near.items():
                track = self.tracks[j]
                a, b = track.points[k], track.points[k + 1]
                ux, uy = track.heading(k)
                dx, dy = a[0] + (b[0] - a[0]) * t - p[0], a[1] + (b[1] - a[1]) * t - p[1]
                end = 0 if k == 0 and t == 0 else 1 if k == len(track.points) - 2 and t == 1 else None
                # Le bout d'une voie qui continue : son vrai point le plus proche est sur la suivante.
                if end is not None and self.at_end[j][end] not in self.lonely and abs(dx * ux + dy * uy) * real > 8:
                    continue
                feet.append((off * real, j, k, t, (ux, uy), (dx, dy)))
            feet.sort()
            if feet and feet[0][0] <= reach:
                break
        else:
            return []
        feet = [one for one in feet if one[0] <= feet[0][0] + STATION_MORE]
        anchors = []
        while feet:
            off, j, k, t, axis, (dx, dy) = feet[0]
            me = self.tracks[j]
            same, others = [], []
            for one in feet:
                other, (x, y) = self.tracks[one[1]], one[5]
                parallel = abs(one[4][0] * axis[0] + one[4][1] * axis[1]) > math.cos(math.radians(20))
                level = abs((x - dx) * axis[0] + (y - dy) * axis[1]) * real <= BUFFERS
                (same if parallel and level and other.kind == me.kind and other.fast == me.fast else others).append(one)
            # De proche en proche, sur la largeur de la gare.
            side = sorted((x * -axis[1] + y * axis[0], one) for one in same for x, y in [one[5]])
            at = next(i for i, (_, one) in enumerate(side) if one[1] == j)
            low = high = at
            while low > 0 and (side[low][0] - side[low - 1][0]) * real <= PLATFORMS:
                low -= 1
            while high < len(side) - 1 and (side[high + 1][0] - side[high][0]) * real <= PLATFORMS:
                high += 1
            group = [one for _, one in side[low:high + 1]]
            # Le nœud se place devant la gare, quoi qu'on lui réunisse ensuite.
            cut = self.cuts.new((p[0] + dx, p[1] + dy), axis, (2, 0))
            for _, i, m, u, _, _ in group:
                self.cuts.join(cut, self.mark(i, m, u))
            anchors.append((cut, off))
            feet = sorted([one for _, one in side[:low]] + [one for _, one in side[high + 1:]] + others)
        return anchors


# ---------------------------------------------------------------------------
# Réseau : des sommets à deux côtés, des arêtes qui savent par quel côté elles y entrent
# ---------------------------------------------------------------------------

class Edge:
    __slots__ = ('ends', 'points', 'size', 'known', 'known_time', 'guess_time', 'fast', 'ways')

    def __init__(self, ends, points, size, known, known_time, guess_time, fast, ways):
        self.ends = ends  # [(sommet, côté), (sommet, côté)]
        self.points = points
        self.size = size  # mètres
        self.known = known  # mètres dont la vitesse est écrite
        self.known_time = known_time  # secondes sur ces mètres
        self.guess_time = guess_time  # secondes sur le reste, aux vitesses repères
        self.fast = fast  # mètres de ligne à grande vitesse
        self.ways = ways

    @property
    def time(self):
        """Durée à pleine vitesse. Un petit bout sans vitesse écrite va au train du reste."""
        if self.known >= 0.3 * self.size:
            return self.known_time * self.size / self.known
        return self.known_time + self.guess_time

    def turned(self):
        return Edge(self.ends[::-1], self.points[::-1], self.size, self.known, self.known_time, self.guess_time, self.fast, self.ways[::-1])

    def then(self, other):
        """Mis bout à bout ; le second commence où le premier finit."""
        return Edge([self.ends[0], other.ends[1]], self.points + other.points[1 if self.points[-1] == other.points[0] else 0:], self.size + other.size,
                    self.known + other.known, self.known_time + other.known_time, self.guess_time + other.guess_time, self.fast + other.fast, self.ways + other.ways)


def same_corridor(one, two, width):
    """Deux arêtes entre les mêmes points suivent-elles la même ligne ?"""
    if max(one.size, two.size) <= width:
        return True
    if abs(one.size - two.size) > max(2 * width, 0.05 * min(one.size, two.size)):
        return False
    a, b = simplify(one.points, 10), simplify(two.points, 10)
    if len(a) < 2 or len(b) < 2:
        return False
    for first, second in ((a, b), (b, a)):
        for p, q in zip(first, first[1:]):
            steps = max(1, math.ceil(gap(p, q) / 300))
            for i in range(steps):
                t = i / steps
                if away((p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t), second) > width:
                    return False
    return True


class Network:
    def __init__(self):
        self.place, self.sides, self.edges, self.held, self.count = {}, {}, {}, set(), 0

    def add(self, edge):
        self.count += 1
        self.edges[self.count] = edge
        for end, (vertex, side) in enumerate(edge.ends):
            self.sides.setdefault(vertex, (set(), set()))[side].add((self.count, end))
        return self.count

    def drop(self, number):
        edge = self.edges.pop(number)
        for end, (vertex, side) in enumerate(edge.ends):
            self.sides[vertex][side].discard((number, end))
        return edge

    def tidy(self, width):
        """Retire les impasses et les doublons, réunit les arêtes qui se suivent sans bifurcation. Jusqu'à ce que plus rien ne bouge."""
        queue = collections.deque(self.sides)
        waiting = set(queue)

        def again(vertices):
            for vertex in vertices:
                if vertex not in waiting:
                    waiting.add(vertex)
                    queue.append(vertex)

        while queue:
            vertex = queue.popleft()
            waiting.discard(vertex)
            if vertex not in self.sides:
                continue
            left, right = self.sides[vertex]
            if vertex not in self.held and not (left and right):
                for number, _ in list(left | right):
                    if number in self.edges:
                        again(end[0] for end in self.drop(number).ends if end[0] != vertex)
                del self.sides[vertex]
                continue
            # Doublons : mêmes bouts, même couloir. On garde la vitesse écrite, puis la plus rapide.
            for side in (0, 1):
                seen = collections.defaultdict(list)
                for number, end in sorted(self.sides[vertex][side]):
                    if number not in self.edges:
                        continue
                    edge = self.edges[number]
                    if edge.ends[0][0] == edge.ends[1][0]:
                        self.drop(number)
                        again([vertex])
                        continue
                    seen[edge.ends[1 - end]].append(number)
                for other, numbers in seen.items():
                    if len(numbers) < 2:
                        continue
                    numbers.sort(key=lambda n: (self.edges[n].known < 0.5 * self.edges[n].size, self.edges[n].time, n))
                    kept = []
                    for number in numbers:
                        if any(same_corridor(self.edges[k], self.edges[number], width) for k in kept):
                            self.drop(number)
                            again([vertex, other[0]])
                        else:
                            kept.append(number)
            left, right = self.sides[vertex]
            if vertex not in self.held and len(left) == 1 and len(right) == 1:
                (one, end_one), (two, end_two) = next(iter(left)), next(iter(right))
                if one == two:
                    self.drop(one)
                    again([vertex])
                    continue
                before, after = self.drop(one), self.drop(two)
                if end_one == 0:
                    before = before.turned()
                if end_two == 1:
                    after = after.turned()
                joined = before.then(after)
                del self.sides[vertex]
                self.add(joined)
                again(end[0] for end in joined.ends)


def build_network(layout, usual):
    """Des coupes et des voies aux sommets et aux arêtes."""
    net, cuts = Network(), layout.cuts
    # Deux coupes au même endroit d'une voie n'en font qu'une.
    for i, track in enumerate(layout.tracks):
        marks = layout.marks[i]
        marks.append((0.0, layout.at_end[i][0]))
        marks.append((track.along[-1], layout.at_end[i][1]))
        marks.sort()
        for (s, one), (t, two) in zip(marks, marks[1:]):
            if t - s < 1:
                cuts.join(one, two)
    first = {}
    for i, track in enumerate(layout.tracks):
        marks, along, points = layout.marks[i], track.along, track.points
        speed = track.speed or usual.get(track.sort) or usual.get(track.sort[:3]) or usual.get(track.sort[:2]) or 40
        k = 0
        for (s, one), (t, two) in zip(marks, marks[1:]):
            a, b = cuts.find(one), cuts.find(two)
            while k < len(points) - 2 and along[k + 1] <= s:
                k += 1
            if a == b:
                continue
            m, middle = k, []
            while m < len(points) - 2 and along[m + 1] < t:
                m += 1
                middle.append(points[m])
            path = [cuts.place[one], *middle, cuts.place[two]]
            out, back = track.heading(k), track.heading(m)
            ends = [(a, int(out[0] * cuts.axis[a][0] + out[1] * cuts.axis[a][1] >= 0)), (b, int(back[0] * cuts.axis[b][0] + back[1] * cuts.axis[b][1] < 0))]
            size = size_of(path)
            if size <= 0:
                continue
            edge = Edge(ends, path, size, size if track.speed else 0.0, size * 3.6 / speed if track.speed else 0.0, 0.0 if track.speed else size * 3.6 / speed,
                        size if track.fast else 0.0, (track.way,))
            key = (min(ends), max(ends))
            rival = first.get(key)
            # Voies côte à côte entre deux coupes : une seule reste.
            if rival and abs(net.edges[rival].size - size) <= 30 + 0.1 * size:
                old = net.edges[rival]
                if (old.known > 0, -old.time) >= (edge.known > 0, -edge.time):
                    continue
                net.drop(rival)
            first[key] = net.add(edge)
    for vertex in net.sides:
        net.place[vertex] = cuts.place[vertex]
    return net


def join_knots(net, limit):
    """Les aiguillages tout proches (l'entrée d'une gare) ne font qu'une bifurcation. Une gare absorbe ses voisins."""
    spread = collections.defaultdict(float)
    heap = [(edge.size, number) for number, edge in net.edges.items() if edge.size <= limit]
    heapq.heapify(heap)
    joined = 0
    while heap:
        size, number = heapq.heappop(heap)
        edge = net.edges.get(number)
        if edge is None or edge.size != size:
            continue
        (a, side_a), (b, side_b) = edge.ends
        if a == b or (a in net.held and b in net.held):
            continue
        if b in net.held:
            (a, side_a), (b, side_b) = (b, side_b), (a, side_a)
        if gap(net.place[a], net.place[b]) + spread[b] > limit or spread[a] > limit:
            continue
        spread[a] = max(spread[a], gap(net.place[a], net.place[b]) + spread[b])
        net.drop(number)
        flip = side_a == side_b
        moved = [(side, one) for side in (0, 1) for one in sorted(net.sides[b][side])]
        for side, (other, end) in moved:
            if other not in net.edges:
                continue
            one = net.edges[other]
            net.sides[b][side].discard((other, end))
            one.ends[end] = (a, 1 - side if flip else side)
            net.sides[a][one.ends[end][1]].add((other, end))
        del net.sides[b]
        joined += 1
    return joined


# ---------------------------------------------------------------------------
# Chemins
# ---------------------------------------------------------------------------

class Router:
    """Le chemin le plus rapide entre deux gares (A*). Un état : un sommet, et le côté par où le train va en repartir."""

    def __init__(self, net):
        self.net = net
        self.vertices = list(net.sides)
        self.index = {vertex: i for i, vertex in enumerate(self.vertices)}
        self.spots = [net.place[vertex] for vertex in self.vertices]
        self.out = [[] for _ in range(2 * len(self.vertices))]
        self.cost = ({}, {})  # train ordinaire, train à grande vitesse
        self.top = [1.0, 1.0]
        for number, edge in net.edges.items():
            (a, side_a), (b, side_b) = edge.ends
            i, j = self.index[a], self.index[b]
            self.out[2 * i + side_a].append((2 * j + 1 - side_b, number))
            self.out[2 * j + side_b].append((2 * i + 1 - side_a, number))
            self.cost[1][number] = edge.time + edge.size / 1000 * PER_KM
            self.cost[0][number] = max(edge.time, edge.size * 3.6 / ORDINARY) * (AVOID if edge.fast > 0.5 * edge.size else 1) + edge.size / 1000 * PER_KM
            for kind in (0, 1):
                self.top[kind] = max(self.top[kind], edge.size / self.cost[kind][number])

    def favour(self, number):
        for cost in self.cost:
            cost[number] *= REUSE

    def search(self, starts, goals, fast):
        """`starts`, `goals` : [(sommet, secondes d'accès)]. Rend (secondes, [arêtes], sommet de départ, sommet d'arrivée)."""
        out, cost, spots = self.out, self.cost[fast], self.spots
        ends = {self.index[vertex]: access for vertex, access in goals if vertex in self.index}
        if not ends or not starts:
            return None
        gx = sum(spots[i][0] for i in ends) / len(ends)
        gy = sum(spots[i][1] for i in ends) / len(ends)
        spread = max(math.hypot(spots[i][0] - gx, spots[i][1] - gy) for i in ends)
        # Borne basse de ce qui reste : à vol d'oiseau, à la plus grande vitesse du réseau. Le facteur 0.6 couvre l'échelle au nord.
        slow = 0.98 * REUSE / self.top[fast]
        shrink = [scale(gy) * slow]

        def left(state):
            x, y = spots[state >> 1]
            bird = math.hypot(x - gx, y - gy) - spread
            return bird * min(shrink[0], scale(y) * slow) if bird > 0 else 0.0

        best, came, heap = {}, {}, []
        for vertex, access in starts:
            if vertex in self.index:
                for side in (0, 1):
                    state = 2 * self.index[vertex] + side
                    best[state] = access
                    heap.append((access + left(state), access, state))
        heapq.heapify(heap)
        total, found = math.inf, None
        while heap:
            guess, spent, state = heapq.heappop(heap)
            if guess >= total:
                break
            if spent > best[state]:
                continue
            access = ends.get(state >> 1)
            if access is not None and spent + access < total:
                total, found = spent + access, state
            for after, number in out[state]:
                now = spent + cost[number]
                if now < best.get(after, math.inf):
                    best[after] = now
                    came[after] = (state, number)
                    heapq.heappush(heap, (now + left(after), now, after))
        if found is None:
            return None
        path, state = [], found
        while state in came:
            state, number = came[state]
            path.append(number)
        return total, path[::-1], self.vertices[state >> 1], self.vertices[found >> 1]


def journeys(legs):
    """Ce qu'il faut relier, du plus fréquent au plus rare : (gare, gare, sorte de train, nombre de trains, durée médiane)."""
    asked = [(one, two, fast, leg.trains[fast], middle(leg.times[fast])) for (one, two), leg in legs.items() for fast in (0, 1) if leg.times[fast]]
    return sorted(asked, key=lambda ask: (-ask[3], ask[:3]))


def access_cost(anchors):
    """Un quai plus loin que le plus proche coûte une seconde par mètre : on n'y va que si le train ne peut pas partir du premier."""
    nearest = min((off for _, off in anchors), default=0)
    return [(cut, off - nearest) for cut, off in anchors]


# ---------------------------------------------------------------------------
# Fabrication
# ---------------------------------------------------------------------------

def keep_used(net, used, held):
    """Ne garde que les arêtes utiles, et les sommets qui en ont encore."""
    for number in list(net.edges):
        if number not in used:
            net.drop(number)
    for vertex in [vertex for vertex, (left, right) in net.sides.items() if not left and not right]:
        del net.sides[vertex]
    net.held = {vertex for vertex in held if vertex in net.sides}


def takes_other(net, path, other, usual, fast):
    """L'horaire (durée médiane `usual`) prouve-t-il que ces trains prennent l'autre chemin ? `path` est le leur d'habitude : par la
    ligne à grande vitesse pour un TGV, par la ligne ordinaire pour les autres."""
    time, rival = (sum(net.edges[number].time for number in some) for some in (path, other))
    if path == other or rival > TIGHT * usual or not any(net.edges[number].fast for number in (path if fast else other)):
        return False
    if not fast:
        return time > TIGHT * usual
    miss, rival_miss = (abs(math.log(usual / (PACE * some + START))) for some in (time, rival))
    return miss - rival_miss > CLEARLY


def travel(net, anchors, asked, odd=None):
    """Relie toutes les gares qui se suivent. Rend les arêtes et les quais qui ont servi, les couples sans chemin, et les exceptions :
    {(gare, gare, sorte de train)} qui prend l'autre ligne que d'habitude. La première fois (`odd` absent), l'horaire décide de ces
    exceptions, et deux trains prennent la même voie plutôt que sa voisine."""
    router, used, held, missing = Router(net), set(), collections.defaultdict(collections.Counter), []
    first, odd = odd is None, odd or set()
    for one, two, fast, trains, usual in asked:
        starts, goals = access_cost(anchors[one]), access_cost(anchors[two])
        found = router.search(starts, goals, 1 - fast if (one, two, fast) in odd else fast)
        if first and found:
            other = router.search(starts, goals, 1 - fast)
            if takes_other(net, found[1], other[1], usual, fast):
                found = other
                odd.add((one, two, fast))
        if not found or sum(net.edges[number].size for number in found[1]) > MOST_DETOUR * gap(net.place[found[2]], net.place[found[3]]) + MOST_EXTRA:
            missing.append((trains, one, two, fast))
            continue
        _, path, start, goal = found
        held[one][start] += trains
        held[two][goal] += trains
        for number in path:
            if number not in used:
                used.add(number)
                if first:
                    router.favour(number)
    return used, held, missing, odd


def reduce(net):
    """Le plus petit réseau qui dit la même chose."""
    net.tidy(CORRIDOR)
    while join_knots(net, KNOT):
        net.tidy(CORRIDOR)


def settle(points, start, end):
    """Le tracé d'une arête, d'un nœud à l'autre, sans crochet. Dans une gare ou sur une double voie, les bouts mis à la suite
    viennent de voies voisines : le tracé saute de l'une à l'autre, dépasse un nœud ou commence à côté. On le fait partir de son
    nœud en douceur, puis on remplace chaque point par la moyenne de ses voisins à SMOOTH mètres : un vrai virage n'y perd que
    quelques mètres."""
    points = evenly(points, STRIDE)
    for place in (start, end):
        # Là où il passe au plus près du nœud ; puis deux fois et demie l'écart entre les voies, pour y venir de biais.
        closest = min(range(max(1, min(len(points) - 1, 500 // STRIDE))), key=lambda i: gap(points[i], place))
        (ax, ay), (bx, by) = points[closest], points[closest + 1]
        aside = abs((place[0] - ax) * (by - ay) - (place[1] - ay) * (bx - ax)) / (math.hypot(bx - ax, by - ay) or 1) * scale(ay)
        skip = closest + math.ceil(2.5 * aside / STRIDE)
        points = [place, *points[min(max(1, skip), len(points) - 1):]][::-1]
    if size_of(points) == 0:
        return [start, end]
    points = evenly(points, STRIDE)
    last, sums = len(points) - 1, [(0.0, 0.0)]
    for x, y in points:
        sums.append((sums[-1][0] + x, sums[-1][1] + y))
    for i in range(1, last):
        width = min(SMOOTH // STRIDE, i, last - i)
        (ax, ay), (bx, by), count = sums[i - width], sums[i + width + 1], 2 * width + 1
        points[i] = ((bx - ax) / count, (by - ay) / count)
    return points


def encode(points):
    """Tracé compact (« encoded polyline ») en 1e-4 degré : chaque point par rapport au précédent, le premier étant déjà connu."""
    out, last = [], points[0]
    for point in points[1:]:
        for value in (point[0] - last[0], point[1] - last[1]):
            value = ~(value << 1) if value < 0 else value << 1
            while value >= 0x20:
                out.append(chr((0x20 | (value & 0x1F)) + 63))
                value >>= 5
            out.append(chr(value + 63))
        last = point
    return ''.join(out)


def grid_point(point):
    lat, lon = unproject(point)
    return round(lat * 1e4), round(lon * 1e4)


def pack(net, stations, held, quick, slow):
    """La forme du fichier (voir README.md)."""
    # Des voisins à la suite : les différences restent petites.
    def order(vertex):
        lat, lon = grid_point(net.place[vertex])
        row = lat // 2000
        return row, lon if row % 2 else -lon, lat

    vertices = sorted(net.sides, key=order)
    index = {vertex: i for i, vertex in enumerate(vertices)}
    nodes, last = [], (0, 0)
    for vertex in vertices:
        now = grid_point(net.place[vertex])
        nodes += [now[0] - last[0], now[1] - last[1]]
        last = now
    edges = []
    for edge in net.edges.values():
        if index[edge.ends[0][0]] > index[edge.ends[1][0]]:
            edge = edge.turned()
        (a, side_a), (b, side_b) = edge.ends
        line = [grid_point(point) for point in simplify(settle(edge.points, net.place[a], net.place[b]), TOLERANCE)]
        line = [point for i, point in enumerate(line) if i == 0 or point != line[i - 1]]
        # La vitesse qui redonne la durée du vrai tracé sur le tracé allégé.
        size = size_of([project(lat / 1e4, lon / 1e4) for lat, lon in line])
        row = [2 * index[a] + side_a, 2 * index[b] + side_b, max(5, round(size / edge.time * 3.6)), encode(line[:-1])]
        if edge.fast > 0.5 * edge.size:
            row.append(1)
        edges.append(row)
    edges.sort(key=lambda row: (row[0], row[1], row[2], row[3]))
    # Les quais d'une gare, du plus au moins fréquenté.
    named = {code: [stations[code].name, *(index[vertex] for vertex, _ in spots.most_common())] for code, spots in sorted(held.items())}
    return {
        'v': 1,
        'date': datetime.date.today().isoformat(),
        'source': 'Voies : OpenStreetMap, © ses contributeurs, ODbL. Gares : SNCF Voyageurs, ODbL.',
        'nodes': nodes,
        'edges': edges,
        'stations': named,
        'quick': [f'{one}-{two}' for one, two in quick],
        'slow': [f'{one}-{two}' for one, two in slow],
    }


def make(timetable, folder):
    """Des deux dossiers au réseau réduit."""
    stations, legs = read_timetable(timetable)
    stop_if_lacking(stations, legs, folder)
    asked = journeys(legs)
    print(f'{len(stations)} gares, {len(legs)} couples de gares qui se suivent')
    tracks = read_tracks(folder)
    print(f'{len(tracks)} bouts de voie, {sum(size_of(track.points) for track in tracks) / 1000:.0f} km de voies')
    layout = Layout(tracks)
    on_rails = {code for pair, leg in legs.items() if not leg.tram for code in pair}
    anchors = {code: layout.anchor(station, code not in on_rails) for code, station in stations.items()}
    net = build_network(layout, usual_speeds(tracks))
    anchors = {code: sorted((layout.cuts.find(cut), off) for cut, off in found) for code, found in anchors.items()}
    net.held = {cut for found in anchors.values() for cut, _ in found}
    net.tidy(60)
    print(f'{len(net.edges)} arêtes avant le tri')
    used, held, _, odd = travel(net, anchors, asked)
    keep_used(net, used, {vertex for some in held.values() for vertex in some})
    reduce(net)
    # Une seconde fois sur le réseau réduit, comme le fera l'app : ce qui ne sert plus s'en va.
    anchors = {code: [one for one in found if one[0] in held[code]] for code, found in anchors.items()}
    used, held, missing, _ = travel(net, anchors, asked, odd)
    keep_used(net, used, {vertex for some in held.values() for vertex in some})
    reduce(net)
    quick, slow = (sorted((one, two) for one, two, sort in odd if sort == fast) for fast in (0, 1))
    return stations, asked, net, held, quick, slow, missing


def build(timetable, folder):
    stations, asked, net, held, quick, slow, missing = make(timetable, folder)
    result = pack(net, stations, held, quick, slow)
    raw = json.dumps(result, ensure_ascii=False, separators=(',', ':')).encode()
    os.makedirs(os.path.dirname(OUT), exist_ok=True)
    with open(OUT, 'wb') as f:
        f.write(raw + b'\n')
    print(f"{len(result['nodes']) // 2} nœuds, {len(result['edges'])} arêtes, {len(result['stations'])} gares, "
          f'{len(raw) / 1024:.0f} Ko, {len(gzip.compress(raw, 9)) / 1024:.0f} Ko une fois comprimé')
    for title, pairs in (('trains ordinaires sur la ligne à grande vitesse', quick), ('TGV sur la ligne ordinaire', slow)):
        print(f'{title} :', ', '.join(f'{stations[one].name} – {stations[two].name}' for one, two in pairs) or 'aucun')
    print(f'reliés : {100 * (1 - sum(trains for trains, *_ in missing) / sum(ask[3] for ask in asked)):.2f} % des trains')
    for trains, one, two, fast in missing[:15]:
        print(f"   sans chemin : {stations[one].name} – {stations[two].name} ({trains} trains{', grande vitesse' if fast else ''})")


# ---------------------------------------------------------------------------
# Relecture : une image, pour voir les trous et les traits aberrants
# ---------------------------------------------------------------------------

def decode(text, start):
    points, at, i = [start], start, 0
    while i < len(text):
        move = []
        for _ in (0, 1):
            value = shift = 0
            while True:
                byte = ord(text[i]) - 63
                i += 1
                value |= (byte & 0x1F) << shift
                shift += 5
                if byte < 0x20:
                    break
            move.append(~(value >> 1) if value & 1 else value >> 1)
        at = (at[0] + move[0], at[1] + move[1])
        points.append(at)
    return points


def plain(text):
    """Sans accents : la police livrée avec Pillow ne les dessine pas."""
    return unicodedata.normalize('NFKD', text).encode('ascii', 'ignore').decode()


def draw(target, box):
    from PIL import Image, ImageDraw, ImageFont
    with open(OUT, encoding='utf-8') as f:
        rails = json.load(f)
    west, south, east, north = box
    (left, bottom), (right, top) = project(south, west), project(north, east)
    width = 2000
    zoom = width / (right - left)
    image = Image.new('RGB', (width, round((top - bottom) * zoom)), 'white')
    pen, font = ImageDraw.Draw(image), ImageFont.load_default(14)

    def spot(point):
        x, y = project(point[0] / 1e4, point[1] / 1e4)
        return (x - left) * zoom, (top - y) * zoom

    nodes, at = [], (0, 0)
    for i in range(0, len(rails['nodes']), 2):
        at = (at[0] + rails['nodes'][i], at[1] + rails['nodes'][i + 1])
        nodes.append(at)
    for a, b, speed, line, *_ in rails['edges']:
        points = [spot(point) for point in decode(line, nodes[a // 2]) + [nodes[b // 2]]]
        color = '#b0179a' if speed >= 230 else '#d62828' if speed >= 170 else '#e8850c' if speed >= 120 else '#2a8c3c' if speed >= 80 else '#2f64c8'
        pen.line(points, fill=color, width=2)
    close = east - west < 2
    for name, *spots in rails['stations'].values():
        for i in spots:
            x, y = spot(nodes[i])
            if 0 <= x <= image.width and 0 <= y <= image.height:
                pen.ellipse([x - 3, y - 3, x + 3, y + 3], fill='black')
                if close:
                    pen.text((x + 5, y - 7), plain(name), fill='black', font=font)
    image.save(target)


if __name__ == '__main__':
    if len(sys.argv) == 4 and sys.argv[1] == 'relever':
        fetch(sys.argv[2], sys.argv[3])
    elif len(sys.argv) == 4 and sys.argv[1] == 'fabriquer':
        build(sys.argv[2], sys.argv[3])
    elif len(sys.argv) in (3, 7) and sys.argv[1] == 'dessiner':
        draw(sys.argv[2], [float(value) for value in sys.argv[3:]] or [-5, 41, 14, 53])
    else:
        print(__doc__)
