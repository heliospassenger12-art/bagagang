#!/usr/bin/env python3
"""
Prépare les « plans des lignes » des villes sans direct : métros, trams, funiculaires, téléphériques, bateaux.

    python3 -I docs/transports/direct/osm.py relever <dossier>        # télécharge, une ville à la fois (long)
    python3 -I docs/transports/direct/osm.py fabriquer <dossier> [ville…]

Source : OpenStreetMap (© ses contributeurs, licence ODbL), relations « route » de chaque ville de villes.json.
Rien n'est inventé : noms, couleurs, tracés et arrêts sont ceux qu'OpenStreetMap contient ; ce qui n'y est pas reste
vide. Les bus n'y sont pas : il y en a trop pour un plan lisible, et leurs lignes sont dans l'écran « Transports ».

Résultats, FABRIQUÉS (ne pas les modifier à la main) :
  public/transit/<ville>.json          le plan, dans la même forme que ceux de gen.py ; à garder sous ODbL
  src/data/transport/linePlans.ts      la liste des villes qui en ont un
Une ligne douteuse s'écarte dans REJECTED, avec sa raison.
"""
import collections
import datetime
import gzip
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
sys.path.insert(0, HERE)
from gen import OUT, encode, simplify  # noqa: E402  (même dossier, même forme de fichier)

INDEX = os.path.join(HERE, '..', '..', '..', 'src', 'data', 'transport', 'linePlans.ts')
SERVER = 'https://overpass.openstreetmap.fr/api/interpreter'
MODES = 'subway|light_rail|tram|funicular|monorail|ferry|aerialway'
# Serveur gratuit et partagé : une demande à la fois, une longue pause entre deux.
PAUSE = 38

TOLERANCE = 3.0
# Deux morceaux d'un tracé plus proches que ça se touchent ; au-delà, c'est un trou et on ne le remplit pas.
JOIN = 60
# Le même nom si près : un seul arrêt (les deux quais, ou deux lignes au même endroit).
SAME_STOP = 60
SAME_STOP_ON_LINE = 300
# Un chemin de plus n'est gardé que s'il passe ailleurs sur au moins cette longueur, ou s'il dessert un arrêt de plus
# (à plus de NEW_STOP mètres de tous les arrêts déjà connus de la ligne : sinon, c'est le quai d'en face).
BESIDE = 45
FRESH = 250
NEW_STOP = 120
# Un bateau de ville : tout son trajet reste près du centre.
BOAT_KM = 25
# Le numéro d'une ligne est parfois un nom : « Hammersmith & City ».
LONGEST = 18
KINDS = ['metro', 'tram', 'train', 'funicular', 'cable', 'boat']

# Relations écartées après les avoir regardées : numéro OpenStreetMap → raison.
REJECTED = {
    23144729: 'ancienne ligne Strasbourg – Ottrott, disparue',
    6794367: 'navette de Lyon, les soirs de match seulement',
    6794369: 'navette de Lyon, les soirs de match seulement',
}


def metres(a, b):
    return math.hypot((a[1] - b[1]) * 111320 * math.cos(math.radians((a[0] + b[0]) / 2)), (a[0] - b[0]) * 110574)


def plain(text):
    """« Saint-Denis – Université » et « Saint-Denis Université » : le même nom."""
    text = unicodedata.normalize('NFD', text).lower()
    return ' '.join(re.sub(r'[^\w]+', ' ', ''.join(c for c in text if not unicodedata.combining(c))).split())


# ---------------------------------------------------------------------------
# Lecture d'une relation
# ---------------------------------------------------------------------------

def chain(pieces):
    """Met bout à bout les voies d'une ligne, dans l'ordre et dans le bon sens. Rend un ou plusieurs morceaux."""
    parts, current, alone = [], [], False
    for piece in pieces:
        if len(piece) < 2:
            continue
        if not current:
            current, alone = list(piece), True
            continue
        ends = [(metres(current[-1], piece[0]), False, False), (metres(current[-1], piece[-1]), False, True)]
        if alone:
            ends += [(metres(current[0], piece[0]), True, False), (metres(current[0], piece[-1]), True, True)]
        away, turn_first, turn = min(ends)
        if away > JOIN:
            parts.append(current)
            current, alone = list(piece), True
            continue
        if turn_first:
            current.reverse()
        current += list(reversed(piece)) if turn else list(piece)
        alone = False
    if current:
        parts.append(current)
    # Points répétés à chaque raccord.
    return [[p for i, p in enumerate(part) if i == 0 or p != part[i - 1]] for part in parts]


LATIN = re.compile(r'[A-Za-zÀ-ɏ0-9]')
NAMES = ('name:fr', 'int_name', 'name:en', 'name:latin', 'name:ja-Latn', 'name:ja_rm', 'name:el-Latn', 'name:ar-Latn', 'name:zgh-Latn')


# « Lewisham Platform 6 », « Zattere "B" » : le quai n'est pas le nom de l'arrêt.
QUAY = re.compile(r'\s*[,(-]?\s*\b(?:platforms?|gleis|spoor|perron|quai|voie|nástupiště|peron)\s*\d+\w?(?:\s*(?:&|and|/|,)\s*\d+)?\)?$|\s*"[A-Z]\d?"$|\s*\([A-Z]\)$', re.I)


def name_of(tags, french):
    """Le nom écrit sur place ; en lettres latines s'il existe aussi ainsi (« Σύνταγμα » → « Syntagma »)."""
    name = ' '.join((tags.get('name') or '').split())
    if french and tags.get('name:fr'):
        name = ' '.join(tags['name:fr'].split())
    elif not (name and LATIN.search(name)):
        name = next((' '.join(tags[key].split()) for key in NAMES if tags.get(key)), name)
    return QUAY.sub('', name) or name


CSS = {
    'red': 'FF0000', 'green': '008000', 'blue': '0000FF', 'yellow': 'FFD400', 'orange': 'FFA500', 'purple': '800080', 'violet': '8F3FAF', 'brown': '8B4513',
    'black': '1F1F1F', 'grey': '808080', 'gray': '808080', 'pink': 'FF8FB0', 'lightblue': '7FC4E8', 'darkblue': '00008B', 'lightgreen': '7ED67E', 'darkgreen': '006400',
    'cyan': '00BCD4', 'magenta': 'D5007F', 'turquoise': '40C4C4', 'maroon': '800000', 'navy': '000080', 'olive': '808000', 'teal': '008080', 'lime': '7AC943',
    'silver': 'A0A0A0', 'gold': 'E0B000', 'white': None, 'darkorange': 'FF8C00', 'skyblue': '6CBFEA', 'beige': 'CDB891', 'salmon': 'FA8072', 'darkred': '8B0000',
    'limegreen': '32CD32', 'crimson': 'DC143C', 'chocolate': 'D2691E', 'royalblue': '4169E1', 'darkcyan': '008B8B', 'indigo': '4B0082', 'aqua': '00BCD4',
}


def color_of(tags):
    value = (tags.get('colour') or tags.get('color') or '').split(';')[0].strip().lower()
    if re.fullmatch(r'#[0-9a-f]{3}', value):
        value = '#' + ''.join(c * 2 for c in value[1:])
    if re.fullmatch(r'#?[0-9a-f]{6}', value):
        value = '#' + value.lstrip('#').upper()
        return None if value == '#FFFFFF' else value
    known = CSS.get(value.replace(' ', '').replace('_', '').replace('-', ''))
    return f'#{known}' if known else None


# « Trains légers » et trams que tout le monde appelle métro (Londres, Francfort, Porto, Rouen…), ou train de banlieue.
METRO_LIKE = re.compile(r'docklands|u-bahn|metropolitano do porto|\bm[ée]tro\b(?! ligero)')
TRAIN_LIKE = re.compile(r's-bahn|s-tog|hév|circumvesuviana|cumana')


def kind_of(tags):
    """Le mot que les gens emploient. Un « train léger » est un tram, sauf les trains de banlieue (S-Bahn…)."""
    route, ref, network = tags.get('route'), tags.get('ref') or '', f"{tags.get('network') or ''} {tags.get('name') or ''}".lower()
    if route == 'light_rail' and (TRAIN_LIKE.search(network) or tags.get('service') == 'commuter' or re.fullmatch(r'S ?\d+[A-Z]?', ref)):
        return 'train'
    if route in ('light_rail', 'tram') and METRO_LIKE.search(network):
        return 'metro'
    return {'subway': 'metro', 'tram': 'tram', 'light_rail': 'tram', 'monorail': 'metro', 'funicular': 'funicular', 'aerialway': 'cable', 'ferry': 'boat', 'train': 'train'}[route]


GONE = ('disused', 'abandoned', 'razed', 'demolished', 'historic', 'construction', 'proposed')


class Route:
    """Une relation : une ligne, dans un sens (ou une de ses variantes)."""

    def __init__(self, relation, nodes, french):
        tags = relation['tags']
        self.id, self.tags, self.kind = relation['id'], tags, kind_of(tags)
        self.network = ' '.join((tags.get('network') or tags.get('operator') or '').split())
        self.ref = ' '.join((tags.get('ref') or '').split())
        # Le numéro n'est parfois écrit que dans le nom : « Tramway T1 : … ».
        if not self.ref:
            said = re.match(r'(?:tramway|tram|m[ée]tro|ligne|linie|line|linea|linha) ([a-z]{0,2}\d{1,3}[a-z]?|[a-z])(?= *(?:[:：(–-]|$))', tags.get('name') or '', re.I)
            self.ref = said.group(1) if said else ''
        # Le métro léger de Londres : cinq services, un seul nom sur les plans.
        if 'docklands' in self.network.lower():
            self.ref = 'DLR'
        self.color = color_of(tags)
        self.parts = chain([[(p['lat'], p['lon']) for p in m.get('geometry') or [] if p] for m in relation['members'] if m['type'] == 'way' and not (m.get('role') or '').startswith('platform')])
        for role in ('stop', 'platform', ''):
            self.visits = []
            for member in relation['members']:
                mine = member.get('role') or ''
                if member['type'] != 'node' or 'lat' not in member or not (mine.startswith(role) if role else mine == ''):
                    continue
                name = name_of((nodes.get(member['ref']) or {}).get('tags') or {}, french)
                self.visits.append([name, member['lat'], member['lon']])
            if len(self.visits) >= 2:
                break

    @property
    def unknown_stops(self):
        return sum(1 for name, _, _ in self.visits if name) < 2

    @property
    def length(self):
        return sum(metres(a, b) for part in self.parts for a, b in zip(part, part[1:]))

    def title(self):
        """« Rhônexpress : Part-Dieu => Aéroport » → « Rhônexpress »."""
        name = re.split(r'\s*[:：]\s|\s*[:：]$|\s(?:=>|⇒|→|->|–>|<->|↔|⇄)\s', self.tags.get('name') or '')[0]
        name = ' '.join(name.split()).strip(' -–:')
        # « Marne Bois Bateau-Bus – Desserte semaine » : les variantes d'un même service.
        if len(self.network) > 5 and name.lower().startswith(self.network.lower()):
            return self.network
        # « Petřín – Újezd » : ce n'est pas un nom, ce sont ses arrêts (l'app les écrit déjà).
        words, stops = set(plain(name).split()), [set(plain(visit[0]).split()) for visit in self.visits]
        return '' if words <= set().union(*stops) and not any(words <= stop for stop in stops) else name


# ---------------------------------------------------------------------------
# Une ville
# ---------------------------------------------------------------------------

class Near:
    """Les points déjà dessinés d'une ligne, rangés par cases : « passe-t-on déjà par là ? »"""

    def __init__(self, lat):
        self.kx = 111320 * math.cos(math.radians(lat))
        self.cells = collections.defaultdict(list)

    def flat(self, point):
        return point[1] * self.kx, point[0] * 110574

    def steps(self, part, every):
        for a, b in zip(part, part[1:]):
            (ax, ay), (bx, by) = self.flat(a), self.flat(b)
            count = max(1, int(math.hypot(bx - ax, by - ay) // every))
            for i in range(count):
                yield ax + (bx - ax) * i / count, ay + (by - ay) * i / count

    def add(self, parts):
        for part in parts:
            for x, y in self.steps(part, 15):
                self.cells[(int(x // BESIDE), int(y // BESIDE))].append((x, y))

    def fresh(self, parts):
        """Mètres de tracé où l'on n'est pas encore passé."""
        total = 0
        for part in parts:
            for x, y in self.steps(part, 25):
                cx, cy = int(x // BESIDE), int(y // BESIDE)
                if not any(math.hypot(x - px, y - py) <= BESIDE for i in (-1, 0, 1) for j in (-1, 0, 1) for px, py in self.cells.get((cx + i, cy + j), ())):
                    total += 25
        return total


def usable(route, city, notes):
    """Garde les lignes qui roulent, avec des arrêts nommés et un tracé ; dit pourquoi les autres partent."""
    tags = route.tags
    label = f"{tags.get('route')} {route.ref or '-'} « {tags.get('name') or ''} » ({route.id})"
    if route.id in REJECTED:
        reason = REJECTED[route.id]
    elif any(tags.get(key) not in (None, 'no') or tags.get(f'{key}:route') for key in GONE) or tags.get('state') in ('proposed', 'temporary'):
        reason = 'ne roule pas (ou plus)'
    elif not route.parts or route.length < 60:
        reason = 'sans tracé'
    elif route.kind == 'boat' and max(metres((city['lat'], city['lon']), p) for part in route.parts for p in part) > city.get('boatKm', BOAT_KM) * 1000:
        reason = 'bateau qui part au loin'
    elif route.unknown_stops:
        # Les bateaux numérotés de Venise : le trajet est dessiné, pas ses arrêts. On montre l'un et on dit l'autre.
        if route.kind == 'boat' and route.ref:
            return True
        reason = f'{len(route.visits)} arrêts, sans nom'
    else:
        return True
    notes.append(f'{label} : {reason}')
    return False


def name_missing(routes):
    """Un quai sans nom prend celui de l'arrêt nommé posé au même endroit, sinon il est retiré."""
    named = [visit for route in routes for visit in route.visits if visit[0]]
    for route in routes:
        for visit in route.visits:
            if visit[0]:
                continue
            close = min(((metres(visit[1:], other[1:]), other[0]) for other in named if abs(other[1] - visit[1]) < 0.001 and abs(other[2] - visit[2]) < 0.002), default=(999, ''))
            if close[0] <= 50:
                visit[0] = close[1]
        route.visits = [visit for visit in route.visits if visit[0]]


class Union:
    def __init__(self, count):
        self.up = list(range(count))

    def root(self, i):
        while self.up[i] != i:
            self.up[i] = self.up[self.up[i]]
            i = self.up[i]
        return i

    def join(self, a, b):
        a, b = self.root(a), self.root(b)
        self.up[max(a, b)] = min(a, b)


def grouped(routes):
    """
    Une ligne = un genre et un numéro. Sans numéro : le même nom, ou les mêmes terminus (l'aller et le retour d'un
    funiculaire). Le même numéro dans deux réseaux qui ne se touchent pas (deux villes voisines) : deux lignes.
    """
    union = Union(len(routes))
    seen = {}
    for i, route in enumerate(routes):
        if route.ref:
            keys = [(route.kind, 'ref', plain(route.ref))]
        else:
            keys = [(route.kind, 'nom', plain(route.title())), (route.kind, 'bouts', *sorted(plain(route.visits[j][0]) for j in (0, -1)))]
        for key in keys:
            union.join(i, seen.setdefault(key, i))
    groups = collections.defaultdict(list)
    for i, route in enumerate(routes):
        groups[union.root(i)].append(route)
    out = {}
    for mine in groups.values():
        apart = Union(len(mine))
        for i, a in enumerate(mine):
            for j in range(i):
                b = mine[j]
                # Une ligne coupée par des travaux reste une seule ligne : même réseau, même exploitant.
                same = a.network and a.network == b.network and a.tags.get('operator') == b.tags.get('operator')
                if apart.root(i) != apart.root(j) and (same or any(metres(p[1:], q[1:]) <= SAME_STOP_ON_LINE for p in a.visits for q in b.visits)):
                    apart.join(i, j)
        parts = collections.defaultdict(list)
        for i, route in enumerate(mine):
            parts[apart.root(i)].append(route)
        for number, part in enumerate(sorted(parts.values(), key=len, reverse=True)):
            out[(mine[0].kind, plain(mine[0].ref or mine[0].title()) or str(mine[0].id), number)] = part
    return out


def in_order(route):
    """Les arrêts sont-ils rangés le long du tracé ? (Quelques fiches les donnent en vrac.)"""
    hops = sum(metres(a[1:], b[1:]) for a, b in zip(route.visits, route.visits[1:]))
    return hops <= route.length * 1.15 + 400


def put_in_order(route):
    """Des arrêts en vrac sur une voie d'un seul tenant : l'ordre se lit sur la voie. Faux si un arrêt n'y est pas."""
    if len(route.parts) != 1:
        return False
    track, before, spots = route.parts[0], route.visits, []
    for visit in before:
        kx, ky = 111320 * math.cos(math.radians(visit[1])), 110540
        best, run = (math.inf, 0), 0
        for a, b in zip(track, track[1:]):
            ax, ay, bx, by = (a[1] - visit[2]) * kx, (a[0] - visit[1]) * ky, (b[1] - visit[2]) * kx, (b[0] - visit[1]) * ky
            length = math.hypot(bx - ax, by - ay)
            t = max(0, min(1, -(ax * (bx - ax) + ay * (by - ay)) / length ** 2)) if length else 0
            best = min(best, (math.hypot(ax + t * (bx - ax), ay + t * (by - ay)), run + t * length))
            run += length
        if best[0] > 60:
            return False
        spots.append(best[1])
    route.visits = [visit for _, _, visit in sorted(zip(spots, range(len(before)), before))]
    return in_order(route)


def make(city, data, today):
    """Le plan d'une ville, et ce qui en a été écarté."""
    nodes = {e['id']: e for e in data['elements'] if e['type'] == 'node'}
    notes = []
    routes = [Route(e, nodes, city.get('french', False)) for e in data['elements'] if e['type'] == 'relation' and (e['tags'].get('route') or '') in MODES.split('|') + ['train']]
    routes = [route for route in routes if usable(route, city, notes)]
    name_missing(routes)
    routes = [route for route in routes if len(route.visits) >= 2 or route.unknown_stops and route.kind == 'boat']
    for route in [route for route in routes if not in_order(route) and not put_in_order(route)]:
        notes.append(f"{route.tags.get('route')} {route.ref or '-'} « {route.tags.get('name') or ''} » ({route.id}) : arrêts en désordre")
        routes.remove(route)

    groups = grouped(routes)

    # Les arrêts : réunis par nom et par endroit.
    visits, owner = [], []
    for line, mine in groups.items():
        for route in mine:
            for visit in route.visits:
                owner.append(line)
                visits.append(visit)
    # « Jean Jaurès 1 » et « Jean Jaurès 2 », de part et d'autre de la voie : le numéro est celui du quai.
    numbered = collections.defaultdict(list)
    for i, (name, _, _) in enumerate(visits):
        # « Lubicz 02 » (Cracovie) : le numéro du poteau.
        if said := re.fullmatch(r'(.*\D) 0\d', name):
            visits[i] = (said.group(1), *visits[i][1:])
        elif said := re.fullmatch(r'(.+\D) ([12])', name):
            numbered[said.group(1)].append((said.group(2), i))
    for name, quays in numbered.items():
        for number, i in quays:
            if any(other != number and metres(visits[i][1:], visits[j][1:]) <= 150 for other, j in quays):
                visits[i] = (name, *visits[i][1:])
    union, by_name = Union(len(visits)), collections.defaultdict(list)
    for i, (name, _, _) in enumerate(visits):
        by_name[plain(name) or name].append(i)
    for same in by_name.values():
        for x, i in enumerate(same):
            for j in same[x + 1:]:
                if metres(visits[i][1:], visits[j][1:]) <= (SAME_STOP_ON_LINE if owner[i] == owner[j] else SAME_STOP):
                    union.join(i, j)
    by_line = collections.defaultdict(list)
    for i, line in enumerate(owner):
        by_line[line].append(i)
    for same in by_line.values():
        for x, i in enumerate(same):
            for j in same[x + 1:]:
                if union.root(i) != union.root(j) and metres(visits[i][1:], visits[j][1:]) <= 35:
                    union.join(i, j)
    spelled = collections.defaultdict(collections.Counter)
    for i, visit in enumerate(visits):
        spelled[union.root(i)][visit[0]] += 1

    lines, places, place_of = [], [], {}
    at = 0
    first_visit = {}
    for line, mine in groups.items():
        for route in mine:
            first_visit[route.id] = at
            at += len(route.visits)

    def place(i):
        root = union.root(i)
        if root not in place_of:
            place_of[root] = len(places)
            places.append([spelled[root].most_common(1)[0][0], round(visits[i][1] * 1e5), round(visits[i][2] * 1e5), []])
        return place_of[root]

    order = sorted(groups.items(), key=lambda kv: (KINDS.index(kv[0][0]), *rank(kv[1][0])))
    for (kind, key, _), mine in order:
        # Le chemin le plus complet d'abord, puis ceux qui apportent une branche ou un arrêt.
        mine.sort(key=lambda route: (-len(route.visits), len(route.parts), -route.length, route.id))
        near, known, ways, main = Near(city['lat']), {}, [], None
        for route in mine:
            start = first_visit[route.id]
            roots = [union.root(start + i) for i in range(len(route.visits))]
            if main is not None and near.fresh(route.parts) < FRESH and not any(
                    root not in known and all(metres(visits[start + i][1:], at) > NEW_STOP for at in known.values()) for i, root in enumerate(roots)):
                continue
            stops = [place(start + i) for i in range(len(route.visits))]
            stops = [s for i, s in enumerate(stops) if i == 0 or s != stops[i - 1]]
            if len(stops) < 2:
                stops = []
            parts = turned(route.parts, places, stops)
            # Dans l'autre sens que le chemin principal ?
            common = [s for s in stops if main and s in main]
            back = len(common) > 1 and main.index(common[0]) > main.index(common[-1])
            main = main or stops
            way = {'dir': 1 if back else 0, 'to': places[stops[-1]][0] if stops else '', 'shape': encode(simplify(parts[0], TOLERANCE)), 'stops': stops}
            if len(parts) > 1:
                way['more'] = [encode(simplify(part, TOLERANCE)) for part in parts[1:]]
            ways.append(way)
            near.add(route.parts)
            known.update((root, visits[start + i][1:]) for i, root in enumerate(roots))
        if not ways:
            continue
        colors = collections.Counter(route.color for route in mine if route.color)
        ref = mine[0].ref
        networks = collections.Counter(route.network for route in mine if route.network)
        lines.append({
            'id': f"{kind[0]}-{re.sub(r'[^a-z0-9]+', '-', plain(key)) or mine[0].id}".strip('-'),
            # Sans numéro (ou trop long pour une pastille) : la pastille montre le dessin du véhicule, le nom est à côté.
            'name': ref if len(ref) <= LONGEST else '',
            'title': '' if 0 < len(ref) <= LONGEST else (ref or mine[0].title()),
            'kind': kind,
            'color': colors.most_common(1)[0][0] if colors else None,
            'text': None,
            'trips': 0,
            'ways': ways,
            '_networks': networks,
            '_routes': mine,
        })
    seen = collections.Counter()
    for line in lines:
        seen[line['id']] += 1
        if seen[line['id']] > 1:
            line['id'] += f"-{seen[line['id']]}"
    plan = {
        'version': 1,
        'network': city['id'],
        'date': today,
        'until': '',
        # Base de données dérivée d'OpenStreetMap : à garder sous la même licence.
        'source': '© OpenStreetMap contributors',
        'licence': 'ODbL 1.0',
        'stops': places,
        'lines': [{key: value for key, value in line.items() if not key.startswith('_')} for line in lines],
    }
    return plan, lines, notes


def natural(text):
    """« 2 » avant « 10 », « T3a » avant « T3b »."""
    return [(0, int(part), '') if part.isdigit() else (1, 0, part.lower()) for part in re.findall(r'\d+|\D+', text)]


def rank(route):
    """Les lignes numérotées d'abord, puis celles qui ont un nom, puis les autres."""
    named = route.ref or route.title()
    return (0 if route.ref and (re.search(r'\d', route.ref) or len(route.ref) <= 3) else 1 if named else 2), natural(named)


def opening(plan, city):
    """Où ouvrir la carte : l'arrêt où se croisent le plus de lignes, près du centre (un kilomètre coûte deux lignes)."""
    lines = collections.defaultdict(set)
    for line in plan['lines']:
        for way in line['ways']:
            for stop in way['stops']:
                lines[stop].add(line['id'])
    same = collections.defaultdict(list)
    for i, (name, *_) in enumerate(plan['stops']):
        same[plain(name)].append(i)
    best = None
    wanted = plain(city.get('open', ''))
    for i, (name, lat, lon, _) in enumerate(plan['stops']):
        if wanted and plain(name) != wanted:
            continue
        point = (lat / 1e5, lon / 1e5)
        away = metres(point, (city['lat'], city['lon'])) / 1000
        here = set().union(*(lines[j] for j in same[plain(name)] if metres(point, (plan['stops'][j][1] / 1e5, plan['stops'][j][2] / 1e5)) <= 300))
        score = min(len(here), 6) - 2 * away
        if away <= 3 and (best is None or score > best[0]):
            best = (score, point, name)
    return (best[1], best[2]) if best else ((city['lat'], city['lon']), '')


def turned(parts, places, stops):
    """Le tracé dans le sens des arrêts, le morceau le plus long d'abord s'il y en a plusieurs."""
    parts = sorted(parts, key=lambda part: -sum(metres(a, b) for a, b in zip(part, part[1:])))
    main = parts[0]
    if not stops:
        return parts
    first, last = ((places[s][1] / 1e5, places[s][2] / 1e5) for s in (stops[0], stops[-1]))
    if metres(main[0], last) + metres(main[-1], first) < metres(main[0], first) + metres(main[-1], last):
        main = main[::-1]
    return [main] + parts[1:]


# ---------------------------------------------------------------------------
# Commandes
# ---------------------------------------------------------------------------

def cities():
    with open(os.path.join(HERE, 'villes.json'), encoding='utf-8') as f:
        return json.load(f)


def answer_path(folder, city):
    return os.path.join(folder, f"{city['id']}.json.gz")


def query(city):
    around = f"(around:{city['r']},{city['lat']},{city['lon']})"
    more = ''.join(f'relation["type"="route"]{extra}{around};' for extra in city.get('more', []))
    return f'[out:json][timeout:120];(relation["type"="route"]["route"~"^({MODES})$"]{around};{more})->.r;.r out geom;node(r.r);out body;'


def fetch(folder):
    """Une demande à la fois ; reprend où l'on s'était arrêté ; attend longtemps quand le serveur dit « trop »."""
    os.makedirs(folder, exist_ok=True)
    for city in cities():
        if os.path.exists(answer_path(folder, city)):
            continue
        for turn in range(1, 5):
            request = urllib.request.Request(SERVER, urllib.parse.urlencode({'data': query(city)}).encode(), {'User-Agent': 'catalog-builder/1.0'})
            try:
                with urllib.request.urlopen(request, timeout=170) as response:
                    raw = response.read()
                if json.loads(raw).get('remark'):
                    raise ValueError('réponse coupée')
                with gzip.open(answer_path(folder, city), 'wb') as f:
                    f.write(raw)
                print(city['id'], len(raw), flush=True)
                break
            except (urllib.error.URLError, ValueError, TimeoutError) as error:
                print(city['id'], 'refusé :', error, flush=True)
                time.sleep(turn * 150)
        time.sleep(PAUSE)


def build(folder, only):
    today = datetime.date.today().isoformat()
    os.makedirs(OUT, exist_ok=True)
    index = []
    for city in cities():
        source = answer_path(folder, city)
        if not os.path.exists(source):
            print(f"{city['id']} : pas encore relevé")
            continue
        with gzip.open(source) as f:
            data = json.load(f)
        plan, lines, notes = make(city, data, today)
        target = os.path.join(OUT, f"{city['id']}.json")
        if not lines:
            print(f"{city['id']} : aucune ligne")
            continue
        kinds = collections.Counter(line['kind'] for line in lines)
        at, crossing = opening(plan, city)
        index.append((city, kinds, at))
        if only and city['id'] not in only:
            continue
        with open(target, 'w', encoding='utf-8') as f:
            json.dump(plan, f, ensure_ascii=False, separators=(',', ':'))
            f.write('\n')
        gaps = [line['name'] or line['title'] for line in lines if any('more' in way for way in line['ways'])]
        grey = [line['name'] or line['title'] for line in lines if not line['color']]
        print(f"{city['id']} : {len(lines)} lignes {dict(kinds)}, {len(plan['stops'])} arrêts, {os.path.getsize(target) // 1024} Ko, s'ouvre sur « {crossing} »"
              + (f" ; tracé en morceaux : {', '.join(gaps)}" if gaps else '') + (f" ; sans couleur : {', '.join(grey)}" if grey else ''))
        for note in notes:
            print('    écarté :', note)
    if not only:
        write_index(index, today)


def write_index(index, today):
    rows = []
    for city, kinds, at in index:
        lines = ', '.join(f'{kind}: {kinds[kind]}' for kind in KINDS if kinds[kind])
        key = f"'{city['key']}'" if city.get('key') else 'null'
        name = city['name'].replace("'", "\\'")
        rows.append(f"  {{ id: '{city['id']}', cityKey: {key}, city: '{name}', at: [{at[0]:.4f}, {at[1]:.4f}], radiusKm: {round(city['r'] / 1000) + 8}, lines: {{ {lines} }} }},\n")
    with open(INDEX, 'w', encoding='utf-8') as f:
        f.write('/** FABRIQUÉ par docs/transports/direct/osm.py depuis OpenStreetMap (ODbL). Ne pas modifier à la main. */\n'
                "import type { LiveKind } from '@/domain/liveTransit';\n\n"
                'export interface LinePlan {\n'
                '  /** Nom du plan (`public/transit/<id>.json`) et de l’adresse (`/live/<id>`). */\n  id: string;\n'
                '  /** Clé dans `DESTINATIONS`, si la ville y est. */\n  cityKey: string | null;\n  city: string;\n'
                '  /** Où s’ouvre la carte (latitude, longitude) : là où les lignes se croisent, près du centre. */\n  at: readonly [number, number];\n  radiusKm: number;\n'
                '  /** Nombre de lignes de chaque genre. */\n  lines: Partial<Record<LiveKind, number>>;\n}\n\n'
                f"export const LINE_PLANS_DATE = '{today}';\n\n"
                'export const LINE_PLANS: readonly LinePlan[] = [\n' + ''.join(rows) + '];\n')
    print(f'{len(rows)} villes')


if __name__ == '__main__':
    if len(sys.argv) > 2 and sys.argv[1] == 'relever':
        fetch(sys.argv[2])
    elif len(sys.argv) > 2 and sys.argv[1] == 'fabriquer':
        build(sys.argv[2], set(sys.argv[3:]))
    else:
        print(__doc__)
