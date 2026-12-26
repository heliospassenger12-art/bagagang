#!/usr/bin/env python3
"""
Prépare le plan d'un réseau pour « En direct » : lignes, couleurs, tracés et arrêts.

    python3 -I docs/transports/direct/gen.py bordeaux chemin/vers/gtfs.zip

Source : le fichier d'horaires officiel du réseau (GTFS), publié en données ouvertes ; l'adresse de chaque réseau est
dans README.md. Rien n'est inventé : noms, couleurs, tracés et arrêts sont ceux du fichier. Le résultat,
public/transit/<réseau>.json, est FABRIQUÉ : ne pas le modifier à la main. À refaire quand le réseau change ses lignes
(la date de fin est dans le fichier).
"""
import collections
import csv
import datetime
import io
import json
import math
import os
import re
import sys
import zipfile

HERE = os.path.dirname(os.path.abspath(__file__))
OUT = os.path.join(HERE, '..', '..', '..', 'public', 'transit')
# Un tracé est allégé tant qu'il ne s'écarte pas de plus de 3 mètres du vrai.
TOLERANCE = 3.0
KINDS = {'0': 'tram', '1': 'metro', '2': 'train', '3': 'bus', '4': 'boat', '5': 'tram', '6': 'cable', '7': 'funicular', '11': 'bus', '12': 'metro'}
ORDER = ['metro', 'tram', 'train', 'funicular', 'cable', 'boat', 'bus']
# Un réseau qui ne réunit pas ses quais : ceux du même nom, si proches, sont un seul arrêt.
SAME_STOP = 200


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
    if name not in archive.namelist():
        return
    with archive.open(name) as raw:
        yield from csv.DictReader(io.TextIOWrapper(raw, 'utf-8-sig', newline=''))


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


def main():
    network, path = sys.argv[1], sys.argv[2]
    archive = zipfile.ZipFile(path)
    info = next(iter(rows(archive, 'feed_info.txt') or []), {})
    today = datetime.date.today()
    active = services_in_use(archive, today - datetime.timedelta(days=1), today + datetime.timedelta(days=120))
    routes = {r['route_id']: r for r in rows(archive, 'routes.txt')}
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

    stops = {s['stop_id']: s for s in rows(archive, 'stops.txt')}
    # Un arrêt = son nom et ses quais (un par sens) ; « parent_station » les réunit quand le réseau le donne, sinon leur nom.
    areas, area_of = [], {}
    alone = not any(stop.get('parent_station') for stop in stops.values())
    namesakes = collections.defaultdict(list)

    def area(stop_id):
        if stop_id in area_of:
            return area_of[stop_id]
        stop = stops[stop_id]
        parent = stop.get('parent_station') or ''
        home = parent if parent in stops else stop_id
        if home not in area_of or home == stop_id:
            base = stops[home]
            name, place = ' '.join(base['stop_name'].split()), (float(base['stop_lat']), float(base['stop_lon']))
            twin = next((at for at in namesakes[name] if metres((areas[at]['lat'], areas[at]['lon']), place) <= SAME_STOP), None) if alone else None
            if twin is None:
                twin = len(areas)
                areas.append({'name': name, 'lat': place[0], 'lon': place[1], 'quays': []})
                namesakes[name].append(twin)
            area_of[home] = twin
        area_of[stop_id] = area_of[home]
        areas[area_of[stop_id]]['quays'].append(stop_id)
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
            points = [(lat, lon) for _, lat, lon in sorted(shapes.get(shape_id, []))]
            if len(points) < 2:
                points = [(float(stops[s]['stop_lat']), float(stops[s]['stop_lon'])) for s in order]
            if len(points) < 2:
                continue
            to = collections.Counter(t.get('trip_headsign') or '' for t in list_).most_common(1)[0][0]
            out.append({'dir': int(direction), 'to': ' '.join(to.split()), 'shape': encode(simplify(points, TOLERANCE)), 'stops': [area(s) for s in order]})
        if not out:
            dropped.append(route['route_short_name'])
            continue
        lines.append({
            'id': route_id,
            'name': name_of(route, kind_of(route['route_type'])),
            'title': ' '.join((route.get('route_long_name') or '').split()),
            'kind': kind_of(route['route_type']),
            'color': color(route.get('route_color')),
            'text': color(route.get('route_text_color')),
            'trips': total,
            'ways': out,
        })
    lines.sort(key=lambda line: (ORDER.index(line['kind']), -line['trips']))
    result = {
        'version': 1,
        'network': network,
        'date': today.isoformat(),
        'until': info.get('feed_end_date', ''),
        'stops': [[a['name'], round(a['lat'] * 1e5), round(a['lon'] * 1e5), a['quays']] for a in areas],
        'lines': lines,
    }
    os.makedirs(OUT, exist_ok=True)
    target = os.path.join(OUT, f'{network}.json')
    with open(target, 'w', encoding='utf-8') as f:
        json.dump(result, f, ensure_ascii=False, separators=(',', ':'))
        f.write('\n')
    kinds = collections.Counter(line['kind'] for line in lines)
    print(f"{network} : {len(lines)} lignes {dict(kinds)}, {sum(len(line['ways']) for line in lines)} tracés, {len(areas)} arrêts, {os.path.getsize(target) // 1024} Ko ; sans course prévue : {', '.join(dropped) or 'aucune'}")


if __name__ == '__main__':
    main()
