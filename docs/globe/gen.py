"""
Fond de carte du globe : écrit `src/data/globe/world.ts` depuis les contours des pays de Natural Earth.

Source : paquet npm `world-atlas` 2.0.2 (fichiers `countries-110m.json`, `countries-50m.json` et
`countries-10m.json`), fabriqué depuis Natural Earth (domaine public). Rien d'autre n'est lu. Trois finesses :
  - `low`  : le monde entier, grossier (globe vu de loin) ;
  - `high` : le monde entier, plus fin (dès qu'on s'approche), un peu simplifié pour rester léger ;
  - `fine` : seulement les zones où l'app a des destinations (`FINE_ZONES`, l'Europe pour commencer), avec les
    petites îles et des côtes justes à quelques centaines de mètres près. Ailleurs, rien : l'app garde `high`.

Chaque pays reçoit une couleur (0 à 4) différente de celles de ses voisins ; 5 = glace (Antarctique, Groenland).
Les contours sont rangés en « arcs » partagés entre voisins (une frontière n'est écrite qu'une fois), encodés
en texte compact (voir `decodeArcs` dans `src/domain/globe.ts`).

    cd <dossier vide> && npm pack world-atlas@2.0.2 && tar -xzf world-atlas-2.0.2.tgz
    WORLD_ATLAS=<dossier vide>/package python3 -I docs/globe/gen.py        (depuis la racine du projet)
"""
import json
import os
import sys
from pathlib import Path

HERE = Path(__file__).resolve().parent
ROOT = HERE.parent.parent
OUT = ROOT / 'src' / 'data' / 'globe' / 'world.ts'
STEP = 0.01  # pas de la grille, en degrés (≈ 1 km)
FINE_STEP = 0.002  # pas de la couche la plus fine (≈ 200 m)
ALPHABET = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_'
ICE = {'Antarctica', 'Greenland'}
# Tolérance de simplification de la couche fine, en degrés (≈ 2 km : invisible aux zooms où elle sert).
HIGH_TOLERANCE = 0.02
# Zones dessinées finement : (ouest, sud, est, nord). Europe et Méditerranée, Canaries, Madère, Açores, Islande.
FINE_ZONES = [(-32.0, 26.0, 46.0, 72.0)]
# Dans une zone fine : ≈ 400 m. Autour (ce qu'on voit encore au bord de l'écran) : grossier. Plus loin : rien.
FINE_TOLERANCE = 0.004
FINE_MARGIN = 12.0
FINE_MARGIN_TOLERANCE = 0.08


def load(path):
    topo = json.loads(Path(path).read_text())
    sx, sy = topo['transform']['scale']
    tx, ty = topo['transform']['translate']
    arcs = []
    for arc in topo['arcs']:
        x = y = 0
        points = []
        for dx, dy in arc:
            x += dx
            y += dy
            points.append((x * sx + tx, y * sy + ty))
        arcs.append(points)
    return topo['objects']['countries']['geometries'], arcs


def polygons_of(geometry):
    if geometry['type'] == 'Polygon':
        return [geometry['arcs']]
    if geometry['type'] == 'MultiPolygon':
        return geometry['arcs']
    return []


def simplify(points, tolerance):
    """Douglas-Peucker ; les deux bouts restent (les arcs voisins s'y raccordent)."""
    if tolerance <= 0 or len(points) < 3:
        return points
    keep = [False] * len(points)
    keep[0] = keep[-1] = True
    stack = [(0, len(points) - 1)]
    while stack:
        first, last = stack.pop()
        ax, ay = points[first]
        bx, by = points[last]
        dx, dy = bx - ax, by - ay
        norm = (dx * dx + dy * dy) ** 0.5
        worst, index = 0.0, -1
        for i in range(first + 1, last):
            px, py = points[i]
            if norm == 0:
                dist = ((px - ax) ** 2 + (py - ay) ** 2) ** 0.5
            else:
                dist = abs(dy * (px - ax) - dx * (py - ay)) / norm
            if dist > worst:
                worst, index = dist, i
        if worst > tolerance and index > 0:
            keep[index] = True
            stack.append((first, index))
            stack.append((index, last))
    return [p for p, k in zip(points, keep) if k]


def crosses_antimeridian(points):
    return any(abs(points[i][0] - points[i - 1][0]) > 180 for i in range(1, len(points)))


def zigzag(value):
    return (value << 1) ^ (value >> 63)


def vlq(value):
    out = ''
    value = zigzag(value)
    while True:
        digit = value & 31
        value >>= 5
        out += ALPHABET[digit | (32 if value else 0)]
        if not value:
            return out


def encode_arc(points, step=STEP):
    grid = []
    for lon, lat in points:
        cell = (round(lon / step), round(lat / step))
        if not grid or cell != grid[-1]:
            grid.append(cell)
    if len(grid) < 2:
        grid = [grid[0], grid[0]]
    turn = round(360 / step)
    text = vlq(grid[0][0]) + vlq(grid[0][1])
    for (x0, y0), (x1, y1) in zip(grid, grid[1:]):
        dx = x1 - x0
        # Un arc qui passe l'antiméridien : on prend le petit côté (pas un saut de 360°).
        if dx > turn // 2:
            dx -= turn
        elif dx < -turn // 2:
            dx += turn
        text += vlq(dx) + vlq(y1 - y0)
    return text, len(grid)


def colouring(geometries):
    """Une couleur par pays, différente de celles des voisins (qui partagent un arc)."""
    owners = {}
    for index, geometry in enumerate(geometries):
        for polygon in polygons_of(geometry):
            for ring in polygon:
                for arc in ring:
                    owners.setdefault(arc if arc >= 0 else ~arc, set()).add(index)
    neighbours = {i: set() for i in range(len(geometries))}
    for group in owners.values():
        for a in group:
            neighbours[a] |= group - {a}
    colours = {}
    order = sorted(neighbours, key=lambda i: (-len(neighbours[i]), geometries[i]['properties']['name']))
    for i in order:
        used = {colours[n] for n in neighbours[i] if n in colours}
        # Le choix tourne avec le nom : sinon presque tout le monde aurait la couleur 0.
        start = sum(map(ord, geometries[i]['properties']['name'])) % 5
        colours[i] = next(c for c in [(start + k) % 5 for k in range(5)] + [5, 6, 7] if c not in used)
    return {geometries[i]['properties']['name']: c for i, c in colours.items()}, owners


def layer(path, tolerance, colours):
    geometries, arcs = load(path)
    _, owners = colouring(geometries)
    arcs = [points if crosses_antimeridian(points) else simplify(points, tolerance) for points in arcs]
    encoded = [encode_arc(points) for points in arcs]
    # 0 = côte (un seul pays), 1 = frontière entre deux pays.
    kinds = ''.join('1' if len(owners.get(i, ())) > 1 else '0' for i in range(len(arcs)))
    shapes = []
    for geometry in geometries:
        name = geometry['properties']['name']
        polygons = polygons_of(geometry)
        if not polygons:
            continue
        colour = 5 if name in ICE else colours.get(name, 0)
        shapes.append({'c': colour, 'polygons': polygons})
    return {'step': STEP, 'arcs': ';'.join(text for text, _ in encoded), 'kinds': kinds, 'shapes': shapes}, sum(n for _, n in encoded)


def box_of(points):
    lons = [p[0] for p in points]
    lats = [p[1] for p in points]
    return min(lons), min(lats), max(lons), max(lats)


def touches(box, zone, margin=0.0):
    west, south, east, north = zone
    return box[0] <= east + margin and box[2] >= west - margin and box[1] <= north + margin and box[3] >= south - margin


def with_missing_colours(geometries, owners, colours):
    """Couleurs de la couche fine : celles de `high` (même pays, même couleur) ; un pays au nom inconnu en reçoit
    une que ses voisins n'ont pas."""
    out = dict(colours)
    neighbours = {i: set() for i in range(len(geometries))}
    for group in owners.values():
        for a in group:
            neighbours[a] |= group - {a}
    name_of = lambda i: geometries[i]['properties'].get('name') or f'sans nom {i}'
    for i in range(len(geometries)):
        name = name_of(i)
        if name in out or name in ICE:
            continue
        used = {out[name_of(n)] for n in neighbours[i] if name_of(n) in out}
        start = sum(map(ord, name)) % 5
        out[name] = next(c for c in [(start + k) % 5 for k in range(5)] if c not in used)
    clashes = sorted({tuple(sorted((name_of(a), name_of(b)))) for a in neighbours for b in neighbours[a]
                      if out.get(name_of(a)) == out.get(name_of(b)) and name_of(a) not in ICE and name_of(b) not in ICE})
    return out, clashes


def fine_layer(path, colours):
    """Couche fine : les anneaux (îles, pays) qui touchent une zone fine ou sa marge, et rien d'autre."""
    geometries, arcs = load(path)
    _, owners = colouring_owners(geometries)
    colours, clashes = with_missing_colours(geometries, owners, colours)
    boxes = [box_of(points) for points in arcs]
    in_zone = [any(touches(box, zone) for zone in FINE_ZONES) for box in boxes]
    in_margin = [any(touches(box, zone, FINE_MARGIN) for zone in FINE_ZONES) for box in boxes]
    kept = {}  # ancien numéro d'arc -> nouveau
    encoded = []
    kinds = []
    shapes = []
    for index, geometry in enumerate(geometries):
        name = geometry['properties'].get('name') or f'sans nom {index}'
        polygons = []
        for polygon in polygons_of(geometry):
            outer = polygon[0]
            # Un anneau entièrement hors de la marge (une île lointaine) n'est pas écrit.
            if not any(in_margin[a if a >= 0 else ~a] for a in outer):
                continue
            rings = []
            for ring in polygon:
                refs = []
                for arc in ring:
                    source = arc if arc >= 0 else ~arc
                    if source not in kept:
                        points = arcs[source]
                        if not crosses_antimeridian(points):
                            points = simplify(points, FINE_TOLERANCE if in_zone[source] else FINE_MARGIN_TOLERANCE)
                        kept[source] = len(encoded)
                        encoded.append(encode_arc(points, FINE_STEP))
                        kinds.append('1' if len(owners.get(source, ())) > 1 else '0')
                    refs.append(kept[source] if arc >= 0 else ~kept[source])
                rings.append(refs)
            polygons.append(rings)
        if polygons:
            shapes.append({'c': 5 if name in ICE else colours[name], 'polygons': polygons})
    data = {'step': FINE_STEP, 'arcs': ';'.join(text for text, _ in encoded), 'kinds': ''.join(kinds), 'shapes': shapes}
    return data, sum(n for _, n in encoded), clashes


def colouring_owners(geometries):
    """Qui borde chaque arc (sans recalculer de couleurs : les noms peuvent manquer dans ce fichier)."""
    owners = {}
    for index, geometry in enumerate(geometries):
        for polygon in polygons_of(geometry):
            for ring in polygon:
                for arc in ring:
                    owners.setdefault(arc if arc >= 0 else ~arc, set()).add(index)
    return None, owners


def main():
    source = os.environ.get('WORLD_ATLAS')
    if not source:
        sys.exit('WORLD_ATLAS=<dossier du paquet world-atlas> est obligatoire')
    high_geometries, _ = load(Path(source) / 'countries-50m.json')
    colours, _ = colouring(high_geometries)
    if max(colours.values()) > 4:
        sys.exit('il faudrait plus de 5 couleurs : revoir colouring()')
    low, low_points = layer(Path(source) / 'countries-110m.json', 0, colours)
    high, high_points = layer(Path(source) / 'countries-50m.json', HIGH_TOLERANCE, colours)
    fine, fine_points, clashes = fine_layer(Path(source) / 'countries-10m.json', colours)
    if clashes:
        print('Voisins de même couleur dans la couche fine (à revoir) : ' + ' ; '.join(' / '.join(pair) for pair in clashes))
    world = {'low': low, 'high': high, 'fine': fine, 'fineZones': FINE_ZONES}
    body = json.dumps(world, ensure_ascii=False, separators=(',', ':'))
    OUT.parent.mkdir(parents=True, exist_ok=True)
    OUT.write_text(
        '/**\n * FICHIER GÉNÉRÉ par `docs/globe/gen.py` — ne pas l\'éditer à la main.\n'
        ' * Contours des pays : Natural Earth (domaine public), via le paquet `world-atlas` 2.0.2.\n */\n'
        "import type { GlobeWorldData } from '@/domain/globe';\n\n"
        '// prettier-ignore\n'
        f'export const GLOBE_WORLD: GlobeWorldData = {body};\n')
    print(f"low : {len(low['shapes'])} pays, {low_points} points ; high : {len(high['shapes'])} pays, {high_points} points ; "
          f"fine : {len(fine['shapes'])} pays, {fine_points} points")
    print(f"{OUT.relative_to(ROOT)} : {OUT.stat().st_size // 1024} ko")


if __name__ == '__main__':
    main()
