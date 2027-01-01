"""Ski de randonnée (traces de randonnée hivernale de l'IGN, licence ouverte) et ski de fond (OpenStreetMap, ODbL)."""
import collections, glob, heapq, json, math, os, re, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from commun import *


def noeud(p):
    return (round(p[0], 5), round(p[1], 5))


def graphe(lines):
    g = collections.defaultdict(list)
    for line in lines:
        a, b, d = noeud(line[0]), noeud(line[-1]), longueur(line)
        g[a].append((b, d, line))
        g[b].append((a, d, line[::-1]))
    return g


def court(g, start):
    """Le plus court chemin depuis un point : distances, et d'où l'on vient."""
    dist, back, heap = {start: 0}, {}, [(0, start)]
    while heap:
        d, n = heapq.heappop(heap)
        if d > dist[n]:
            continue
        for m, w, line in g[n]:
            if d + w < dist.get(m, 9e9):
                dist[m] = d + w
                back[m] = (n, line)
                heapq.heappush(heap, (d + w, m))
    return dist, back


def chemin(back, end):
    parts = []
    while end in back:
        end, line = back[end]
        parts.append(line)
    line = []
    for part in reversed(parts):
        line += part if not line else part[1:]
    return line


def simple(text):
    return re.sub(r'\s+', ' ', (text or '').replace('’', "'")).strip()


def ski():
    rows = {}
    for file in glob.glob(CACHE + 'ign/*.json'):
        for f in json.load(open(file))['features']:
            p = f['properties']
            rows[(p['cleabs'], p['nom_de_la_trace'])] = (simple(p['nom_de_la_trace']), simple(p['toponyme_de_depart']), simple(p['toponyme_d_arrivee']), bool(p['passage_delicat']),
                                 [tuple(c[:2]) for c in f['geometry']['coordinates']])
    print(len(rows), 'tronçons')
    nodes = sorted({noeud(r[4][i]) for r in rows.values() for i in (0, -1)})
    high = dict(zip(nodes, altitudes(nodes)))
    starts, names = collections.defaultdict(list), collections.defaultdict(list)
    for r in rows.values():
        starts[r[1]].append(r)
        names[(r[0], r[1], r[2])].append(r)
    out, stats = [], collections.Counter()
    for (name, start, goal), mine in names.items():
        if not name or not start or not goal:
            stats['sans nom'] += 1; continue
        own = graphe([r[4] for r in mine])
        # Une trace en plusieurs morceaux : ce qui part du même endroit fait la jonction.
        g = own if len(court(own, next(iter(own)))[0]) == len(own) else graphe([r[4] for r in starts[start]])
        dist, _ = court(g, next(iter(own)))
        zone = {n for n in dist if high[n] > -100}
        if not zone:
            stats['sans altitude'] += 1; continue
        low = min(zone, key=lambda n: high[n])
        dist, back = court(g, low)
        ends = [n for n in own if n in dist]
        top = max(ends, key=lambda n: (high[n], dist[n]))
        line = chemin(back, top)
        km = longueur(line) / 1000 if line else 0
        climb = high[top] - high[low]
        if not 0.8 <= km <= 25 or climb < 150:
            stats['courte' if km < 0.8 or climb < 150 else 'longue'] += 1; continue
        out.append({'name': name, 'from': start, 'to': goal, 'km': round(km, 2), 'line': line,
                    'hard': any(r[3] for r in mine), 'more': [r[4] for r in mine]})
    print(len(out), dict(stats))
    return out


COULEURS = {'novice': 0, 'easy': 1, 'intermediate': 2, 'advanced': 3, 'expert': 3}


def partage(a, most):
    """Des pistes reliées sur tout un pays (Norvège, Suède) : coupées en deux, encore et encore, jusqu'à la taille d'un domaine."""
    if sum(longueur(w[0]) for w in a['ways']) < most * 1000 or len(a['ways']) < 2:
        return [a]
    mid = [w[0][len(w[0]) // 2] for w in a['ways']]
    k = math.cos(math.radians(mid[0][1]))
    axe = 0 if (max(p[0] for p in mid) - min(p[0] for p in mid)) * k > max(p[1] for p in mid) - min(p[1] for p in mid) else 1
    seuil = sorted(p[axe] for p in mid)[len(mid) // 2]
    b = [{'ways': [w for w, p in zip(a['ways'], mid) if (p[axe] < seuil) == bas], 'loops': [l for l in a['loops'] if (l[3][axe] < seuil) == bas]} for bas in (True, False)]
    return [c for part in b for c in partage(part, most)] if all(c['ways'] for c in b) else [a]


def fond(file=CACHE + 'geo/neige.json', most=9e9):
    """Les pistes de ski de fond, rangées par domaine : ce qui se touche à moins de 700 m."""
    E = json.load(open(file))['elements']
    E = [e for e in E if 'nordic' in e['tags'].get('piste:type', '') and not any(e['tags'].get(k) in ('yes', 'abandoned', 'disused') for k in ('piste:abandoned', 'abandoned', 'disused'))]
    ways, loops = {}, []
    for e in E:
        t = e['tags']
        nom = simple(t.get('piste:name') or t.get('name') or '')
        rang = COULEURS.get(t.get('piste:difficulty', ''), -1)
        if e['type'] == 'way':
            if len(e.get('geometry', [])) > 1:
                ways.setdefault(e['id'], [[(p['lon'], p['lat']) for p in e['geometry']], nom, rang])
        else:
            mine = [m for m in e['members'] if m['type'] == 'way' and m.get('geometry')]
            lines = [[(p['lon'], p['lat']) for p in m['geometry'] if p] for m in mine]
            for m, line in zip(mine, lines):
                old = ways.setdefault(m['ref'], [line, '', rang])
                old[2] = max(old[2], rang)
            if nom and lines:
                loops.append([nom, rang, round(sum(map(longueur, lines)) / 1000, 1), lines[0][0]])
    # Voisinage par cases de 0,008° (~ 700 m) : on relie les cases qui se touchent.
    parent = {}
    def find(a):
        while parent.setdefault(a, a) != a:
            parent[a] = parent[parent[a]]
            a = parent[a]
        return a
    cell = lambda p: (int(p[0] / 0.008 // 1), int(p[1] / 0.006 // 1))
    for line, _, _ in ways.values():
        cells = {cell(p) for p in jalons(line, 200)}
        root = find(next(iter(cells)))
        for c in cells:
            parent[find(c)] = find(root)
    for a in list(parent):
        for dx in (-1, 0, 1):
            for dy in (-1, 0, 1):
                b = (a[0] + dx, a[1] + dy)
                if b in parent:
                    parent[find(b)] = find(a)
    areas = collections.defaultdict(lambda: {'ways': [], 'loops': []})
    for line, nom, rang in ways.values():
        areas[find(cell(line[0]))]['ways'].append([line, rang, nom])
    for loop in loops:
        areas[find(cell(loop[3]))]['loops'].append(loop)
    out = []
    for a in [b for a in areas.values() for b in partage(a, most)]:
        km = sum(longueur(w[0]) for w in a['ways']) / 1000
        if km < 3:
            continue
        # Une piste nommée en plusieurs morceaux, sans relation : on les additionne.
        named = collections.defaultdict(lambda: [0, -1])
        for line, rang, nom in a['ways']:
            if nom:
                named[nom][0] += longueur(line) / 1000
                named[nom][1] = max(named[nom][1], rang)
        have = {l[0].lower() for l in a['loops']}
        rows = [l[:3] for l in a['loops']] + [[n, v[1], round(v[0], 1)] for n, v in named.items() if n.lower() not in have and v[0] >= 0.8]
        out.append({'km': round(km, 1), 'ways': [w[:2] for w in a['ways']], 'loops': sorted(rows, key=lambda r: (r[1] < 0, r[1], r[2]))})
    out.sort(key=lambda a: -a['km'])
    print(len(out), 'domaines de fond', [(a['km'], len(a['loops']), a['loops'][0][:1] if a['loops'] else '') for a in out[:15]])
    return out


def main():
    json.dump(fond(), open(CACHE + 'fond.json', 'w'), ensure_ascii=False)
    out = ski()
    json.dump(out, open(CACHE + 'ski.json', 'w'), ensure_ascii=False)


if __name__ == '__main__':
    main()
