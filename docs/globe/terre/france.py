"""Contour simplifié de la France, pour savoir où demander les immeubles de l'IGN.

  python3 -I docs/globe/terre/france.py <ne_50m_admin_0_countries.geojson>

Source : Natural Earth (domaine public). Écrit `src/earth/city/france.ts` (ne pas modifier à la main).
"""
import json, math, os, sys

TOLERANCE = 0.03  # degrés, environ 3 km


def simplify(points):
    if len(points) < 3:
        return points
    (ax, ay), (bx, by) = points[0], points[-1]
    dx, dy = bx - ax, by - ay
    size = math.hypot(dx, dy)
    best, at = 0, 0
    for i, (x, y) in enumerate(points[1:-1], 1):
        away = abs((x - ax) * dy - (y - ay) * dx) / size if size > 1e-9 else math.hypot(x - ax, y - ay)
        if away > best:
            best, at = away, i
    if best < TOLERANCE:
        return [points[0], points[-1]]
    return simplify(points[: at + 1])[:-1] + simplify(points[at:])


countries = json.load(open(sys.argv[1]))['features']
france = next(f for f in countries if f['properties']['ADM0_A3'] == 'FRA')['geometry']['coordinates']
outlines, boxes = [], []
for polygon in france:
    ring = [(round(x, 3), round(y, 3)) for x, y in polygon[0]]
    xs, ys = [p[0] for p in ring], [p[1] for p in ring]
    if len(ring) > 50 and min(ys) > 40:
        half = max(range(len(ring)), key=lambda i: math.hypot(ring[i][0] - ring[0][0], ring[i][1] - ring[0][1]))
        outlines.append(simplify(ring[: half + 1])[:-1] + simplify(ring[half:])[:-1])
    else:
        boxes.append([round(min(xs) - 0.05, 2), round(min(ys) - 0.05, 2), round(max(xs) + 0.05, 2), round(max(ys) + 0.05, 2)])
out = os.path.join(os.path.dirname(__file__), '../../../src/earth/city/france.ts')
with open(out, 'w') as f:
    f.write('// Fabriqué par docs/globe/terre/france.py (Natural Earth, domaine public) : ne pas modifier à la main.\n')
    f.write('import { contains } from \'./shapes\';\n\n')
    f.write('/** Métropole et Corse, simplifiées (longitude, latitude…). */\n')
    f.write('const OUTLINES: readonly number[][] = [\n')
    for ring in outlines:
        f.write('  [' + ', '.join(f'{x:g}, {y:g}' for x, y in ring) + '],\n')
    f.write('];\n/** Îles et outre-mer : [ouest, sud, est, nord]. */\nconst BOXES: readonly (readonly [number, number, number, number])[] = [\n')
    for box in boxes:
        f.write('  [' + ', '.join(f'{v:g}' for v in box) + '],\n')
    f.write('];\n\nexport function inFrance(lon: number, lat: number): boolean {\n')
    f.write('  return OUTLINES.some((ring) => contains(ring, lon, lat)) || BOXES.some(([w, s, e, n]) => lon >= w && lon <= e && lat >= s && lat <= n);\n}\n')
print('contours', [len(o) for o in outlines], 'boîtes', len(boxes))
