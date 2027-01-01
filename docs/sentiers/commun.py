"""Outils communs aux relevés des sentiers : distances, tracé d'une relation OpenStreetMap, altitudes IGN, écriture courte."""
import hashlib, json, math, os, subprocess, sys, time

CACHE = os.environ['SENTIERS_CACHE'].rstrip('/') + '/'
ALTI = 'https://data.geopf.fr/altimetrie/1.0/calcul/alti/rest/elevation.json'


def metres(a, b):
    """Distance en mètres entre deux points (lon, lat), à plat : juste pour quelques kilomètres."""
    k = math.cos(math.radians((a[1] + b[1]) / 2))
    return math.hypot((a[0] - b[0]) * k, a[1] - b[1]) * 111195


def longueur(line):
    return sum(metres(a, b) for a, b in zip(line, line[1:]))


def chaine(ways, trou=60):
    """Les morceaux d'un itinéraire, mis bout à bout dans leur ordre. Rend les tronçons continus, le plus long d'abord."""
    parts, size = [], 0
    for way in ways:
        if len(way) < 2:
            continue
        if parts:
            last = parts[-1]
            if min(metres(last[-1], way[0]), metres(last[-1], way[-1])) > 15 and size == 1 and min(metres(last[0], way[0]), metres(last[0], way[-1])) <= 15:
                last.reverse()
            if metres(last[-1], way[0]) <= 15 or metres(last[-1], way[-1]) <= 15:
                last.extend(way[1:] if metres(last[-1], way[0]) <= metres(last[-1], way[-1]) else way[::-1][1:])
                size += 1
                continue
        parts.append(list(way))
        size = 1
    # Recoller ce qui se touche presque.
    merged = True
    while merged and len(parts) > 1 and len(parts) < 120:
        merged = False
        best = None
        for i in range(len(parts)):
            for j in range(i + 1, len(parts)):
                a, b = parts[i], parts[j]
                for d, how in ((metres(a[-1], b[0]), 0), (metres(a[-1], b[-1]), 1), (metres(a[0], b[0]), 2), (metres(a[0], b[-1]), 3)):
                    if d <= trou and (best is None or d < best[0]):
                        best = (d, i, j, how)
        if best:
            _, i, j, how = best
            a, b = parts[i], parts.pop(j)
            parts[i] = a + b if how == 0 else a + b[::-1] if how == 1 else a[::-1] + b if how == 2 else b + a
            merged = True
    return sorted(parts, key=longueur, reverse=True)


def simplifie(line, ecart):
    """Douglas-Peucker, `ecart` en mètres."""
    if len(line) < 3:
        return list(line)
    keep = {0, len(line) - 1}
    stack = [(0, len(line) - 1)]
    k = math.cos(math.radians(line[0][1]))
    while stack:
        i, j = stack.pop()
        ax, ay, bx, by = line[i][0] * k, line[i][1], line[j][0] * k, line[j][1]
        dx, dy = bx - ax, by - ay
        size = dx * dx + dy * dy
        far, at = 0, None
        for n in range(i + 1, j):
            px, py = line[n][0] * k, line[n][1]
            t = 0 if size == 0 else max(0, min(1, ((px - ax) * dx + (py - ay) * dy) / size))
            d = math.hypot(px - ax - t * dx, py - ay - t * dy) * 111195
            if d > far:
                far, at = d, n
        if far > ecart:
            keep.add(at)
            stack += [(i, at), (at, j)]
    return [line[n] for n in sorted(keep)]


def code(line):
    """Ligne écrite court (méthode « polyline », 5 décimales, latitude d'abord)."""
    out, last = [], [0, 0]
    for lon, lat in line:
        for n, value in enumerate((round(lat * 1e5), round(lon * 1e5))):
            d = value - last[n]
            last[n] = value
            d = ~(d << 1) if d < 0 else d << 1
            while d >= 0x20:
                out.append(chr((0x20 | (d & 0x1F)) + 63))
                d >>= 5
            out.append(chr(d + 63))
    return ''.join(out)


def jalons(line, pas, most=400):
    """Points réguliers le long du tracé (tous les `pas` mètres, `most` au plus), bouts compris."""
    total = longueur(line)
    n = max(2, min(most, int(total / pas) + 1))
    step, out, run, goal = total / (n - 1), [line[0]], 0, 0
    goal = step
    for a, b in zip(line, line[1:]):
        d = metres(a, b)
        while d and run + d >= goal and len(out) < n - 1:
            t = (goal - run) / d
            out.append((a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t))
            goal += step
        run += d
    out.append(line[-1])
    return out


def altitudes(points):
    """Altitudes IGN (RGE ALTI, licence ouverte), 4 000 points par demande, gardées dans le cache."""
    os.makedirs(CACHE + 'alti', exist_ok=True)
    out = []
    for i in range(0, len(points), 4000):
        part = points[i:i + 4000]
        body = json.dumps({'lon': '|'.join('%.5f' % p[0] for p in part), 'lat': '|'.join('%.5f' % p[1] for p in part),
                           'resource': 'ign_rge_alti_wld', 'delimiter': '|', 'zonly': 'true'})
        file = CACHE + 'alti/' + hashlib.sha1(body.encode()).hexdigest() + '.json'
        if not os.path.exists(file):
            for wait in (2, 10, 30, 60, 0):
                answer = subprocess.run(['curl', '-s', '-m', '90', '-A', 'catalog-builder/1.0', '-X', 'POST', '-H', 'Content-Type: application/json', '--data-binary', '@-', ALTI],
                                        input=body, capture_output=True, text=True).stdout
                try:
                    z = json.loads(answer)['elevations']
                    assert len(z) == len(part)
                    break
                except Exception:
                    if not wait:
                        sys.exit('altitudes : pas de réponse, à relancer plus tard')
                    time.sleep(wait)
            json.dump(z, open(file, 'w'))
            time.sleep(0.25)
        out += json.load(open(file))
    return out


def calme(z):
    """Altitudes sans les sauts de mesure : au bord d'une falaise, un point décalé de dix mètres tombe en haut ou en bas de la paroi.
    Chaque point prend la médiane de ses voisins (trois, cinq près d'un saut de plus de 80 m) ; les deux bouts ne changent pas."""
    saut = [abs(a - b) > 80 for a, b in zip(z, z[1:])]
    out = list(z)
    for i in range(1, len(z) - 1):
        large = 2 <= i < len(z) - 2 and any(saut[i - 2:i + 2])
        out[i] = sorted(z[i - 2:i + 3])[2] if large else sorted(z[i - 1:i + 2])[1]
    return out


def montee(z, seuil=5):
    """Montée et descente totales ; un écart de moins de `seuil` mètres est un défaut de mesure, pas une côte."""
    up = down = 0
    base = z[0]
    for v in z[1:]:
        if v - base >= seuil:
            up += v - base
            base = v
        elif base - v >= seuil:
            down += base - v
            base = v
    return round(up), round(down)


def profil(z, n=60):
    """Le profil, résumé en `n` altitudes au plus."""
    if len(z) <= n:
        return [round(v) for v in z]
    return [round(z[round(i * (len(z) - 1) / (n - 1))]) for i in range(n)]
