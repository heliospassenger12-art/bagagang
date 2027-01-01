"""Grandes traversées (grands.json) : chemin recollé d'OpenStreetMap, lieux où dormir et se ravitailler, montées calculées. Écrit CACHE/grands.json.

Hors de France : ZONE=EU lit grands-europe.json et CACHE/EU/geo (voir `monde.py corridors`), altitudes Copernicus, écrit CACHE/EU/grands.json."""
import collections, functools, glob, heapq, json, os, re, subprocess, sys, time, unicodedata
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from commun import *
from balades import lieux, croises

ICI = os.path.dirname(os.path.abspath(__file__))
ZONE = os.environ.get('ZONE', '')
DOSSIER = CACHE + (ZONE + '/' if ZONE else '')
TENU = ICI + ('/grands-%s.json' % {'EU': 'europe'}.get(ZONE, 'monde') if ZONE else '/grands.json')
if ZONE:
    from copernicus import altitudes  # noqa: F811


def plat(s):
    s = unicodedata.normalize('NFD', s.lower().replace('œ', 'oe').replace('’', "'"))
    return re.sub(r'[^a-z0-9]+', ' ', ''.join(c for c in s if unicodedata.category(c) != 'Mn')).strip()


def point(e):
    c = e.get('center') or e
    return (c['lon'], c['lat'])


class Cases:
    """Points rangés par cases d'un centième de degré."""
    def __init__(self, rows):
        self.grid = collections.defaultdict(list)
        for row in rows:
            self.grid[(int(row[0][1] * 100 // 1), int(row[0][0] * 100 // 1))].append(row)

    def near(self, p, rayon):
        r = int(rayon / 700) + 1
        ci, cj = int(p[1] * 100 // 1), int(p[0] * 100 // 1)
        return [(d, row) for i in range(ci - r, ci + r + 1) for j in range(cj - r, cj + r + 1) for row in self.grid.get((i, j), ()) if (d := metres(p, row[0])) <= rayon]


def lis(nom):
    out = []
    for file in glob.glob(DOSSIER + 'geo/' + nom + '*.json'):
        out += json.load(open(file))['elements']
    return out


def relations():
    out = {}
    for file in glob.glob(DOSSIER + 'geo/h*.json'):
        for e in json.load(open(file))['elements']:
            out[e['id']] = e
    return out


def reseau(rels, saut=2500):
    """Graphe des chemins ; les bouts qui ne se touchent pas sont reliés (au plus 2,5 km, ou « saut » ; coûte cinq fois plus cher)."""
    g = collections.defaultdict(dict)
    for r in rels:
        for m in r['members']:
            if m['type'] != 'way' or not m.get('geometry'):
                continue
            line = [(p['lon'], p['lat']) for p in m['geometry'] if p]
            for a, b in zip(line, line[1:]):
                if a != b:
                    g[a][b] = g[b][a] = metres(a, b)
    ends = [n for n in g if len(g[n]) == 1]
    nodes = Cases([(n,) for n in g])
    for n in ends:
        mine = next(iter(g[n]))
        # Le plus proche dans chaque direction : on garde quatre voisins qui ne sont pas sur mon propre bout.
        seen, stack = {n}, [n]
        while stack and len(seen) < 400:
            for v in g[stack.pop()]:
                if v not in seen:
                    seen.add(v); stack.append(v)
        for rayon in (60, 400, saut):
            close = sorted((d, r[0]) for d, r in nodes.near(n, rayon) if r[0] not in seen)[:4]
            if close:
                for d, v in close:
                    g[n].setdefault(v, d * 5); g[v].setdefault(n, d * 5)
                break
    return g, nodes


def chemin(g, a, b, used):
    """Le plus court chemin de a à b ; repasser par où l'on est déjà passé coûte cher (une boucle ne revient pas sur ses pas)."""
    dist, prev, queue = {a: 0}, {}, [(0, a)]
    while queue:
        d, n = heapq.heappop(queue)
        if n == b:
            path = [b]
            while path[-1] != a:
                path.append(prev[path[-1]])
            return path[::-1]
        if d > dist[n]:
            continue
        for v, w in g[n].items():
            w = w * (6 if (n, v) in used or (v, n) in used else 1)
            if d + w < dist.get(v, 9e12):
                dist[v] = d + w; prev[v] = n
                heapq.heappush(queue, (d + w, v))
    return None


def a_pied(a, b):
    """Le chemin à pied le plus court entre deux haltes, calculé par le service libre de l'IGN (gardé en cache) ; None hors de France."""
    os.makedirs(CACHE + 'pied', exist_ok=True)
    file = CACHE + 'pied/%.4f_%.4f_%.4f_%.4f.json' % (*a, *b)
    if not os.path.exists(file):
        url = ('https://data.geopf.fr/navigation/itineraire?resource=bdtopo-osrm&profile=pedestrian&optimization=shortest&geometryFormat=geojson&getSteps=false'
               '&start=%.6f,%.6f&end=%.6f,%.6f' % (*a, *b))
        out = subprocess.run(['curl', '-sS', '-m', '60', '--retry', '3', '-A', 'catalog-builder/1.0', url], capture_output=True, text=True).stdout
        if '"geometry"' not in out:
            print('   à pied :', out[:120]); return None
        open(file, 'w').write(out)
        time.sleep(0.3)
    return [tuple(p[:2]) for p in json.load(open(file))['geometry']['coordinates']]


@functools.lru_cache(None)
def _villes():
    out = collections.defaultdict(list)
    for file in glob.glob(ICI + '/../../public/villes/*.json'):
        for r in json.load(open(file)):
            for n in {plat(x) for x in (r[0], *r[7:]) if isinstance(x, str)}:
                out[n].append((r[1], (r[4], r[3])))
    return out


def villes(pays):
    """Le livre des villes de l'app, pour un nom que la carte libre n'écrit pas pareil."""
    class Livre:
        def get(self, n, autre):
            return [p for c, p in _villes().get(n, ()) if c in pays] or autre
    return Livre()


LITS = {'alpine_hut': 'r', 'wilderness_hut': 'b', 'hostel': 'g', 'guest_house': 'g', 'chalet': 'g', 'camp_site': 'c', 'hotel': 'h'}

# « Campsite #3 », « Wild camping » : un emplacement, pas un nom de halte.
BANAL = re.compile(r'^\W*[a-z]{0,2}[ -]?#?\d+\b|#\s*\d|wild ?camp|^(camp|camping|campsite|campamento|campground|campo|hotel|hostel|lodge|guest ?house)s?$|dispersed|salvaje|hamaca|^(site|campsite|camping area|group camp|punto)\b.*\d|\bgroup\b|volunteer|possible camp|one tent|space for|\bfree camp|sleep here|ruined|stealth|\bfree\b|abandoned|illegal|not official|unofficial', re.I)


def main(seuls=()):
    defs = json.load(open(TENU))['grands']
    rels = relations()
    print(len(rels), 'relations')
    bourgs = [(point(e), e['tags']['name'], e['tags']['place']) for e in lis('bourgs')]
    refuges = [(point(e), e['tags'].get('name', ''), LITS.get(e['tags'].get('tourism'), 'b'), e['tags'].get('website') or e['tags'].get('contact:website') or '') for e in lis('refuges')]
    lits = [(point(e), e['tags']['name'], LITS[e['tags']['tourism']], e['tags'].get('website') or '') for e in lis('lits') if e['tags'].get('access') != 'private']
    if ZONE == 'MO': lits = [r for r in lits if not BANAL.search(r[1])]
    gB, gR, gL = Cases(bourgs), Cases([r for r in refuges if r[1]]), Cases(lits)
    gV = Cases([(point(e),) for e in lis('vivres')])
    gO = Cases([(point(e),) for e in lis('eau')])
    cols = Cases([(point(e), e['tags']['name'], e['tags'].get('ele', '')) for e in lis('reperes') if e['tags'].get('natural') in ('peak', 'saddle') or e['tags'].get('mountain_pass')])
    named = collections.defaultdict(list)
    # Loin de l'Europe, les haltes sont souvent des camps.
    for r in bourgs + [(r[0], r[1], 'refuge') for r in refuges + (lits if ZONE == 'MO' else []) if r[1]]:
        named[plat(r[1])].append(r[0])
    grid = lieux(bool(ZONE))
    out = []
    for d in defs:
        if seuls and d['id'] not in seuls:
            continue
        refs = {re.sub(r'[\s®]', '', r).upper() for r in d.get('refs', [])}
        noms = re.compile(d['noms'], re.I) if d.get('noms') else None
        texte = lambda r: ' | '.join(r['tags'].get(k, '') for k in ('name', 'description', 'osmc:symbol'))
        mine = [r for r in rels.values() if re.sub(r'[\s®]', '', r['tags'].get('ref', '')).upper() in refs or (noms and noms.search(texte(r)))]
        if ZONE:
            mine = [rels[d['id']]] if rels[d['id']]['members'] else []
        if d.get('large'):
            # Beaucoup de tronçons n'ont ni nom ni numéro : tous les grands itinéraires du coin servent, les haltes (serrées) tracent la route.
            at = [p for name in d['par'] for p in named.get(plat(name.split('@')[0]), [])[:1] if len(named[plat(name)]) == 1]
            at = at or [p for name in d['par'] for p in named.get(plat(name.split('@')[0]), [])[:1]]
            lo, la = [p[0] for p in at], [p[1] for p in at]
            box = (min(lo) - 0.15, min(la) - 0.15, max(lo) + 0.15, max(la) + 0.15)
            def dedans(r):
                p = next((m['geometry'][0] for m in r['members'] if m.get('geometry') and m['geometry'][0]), None)
                b = r.get('bounds')
                return (b and b['minlon'] < box[2] and b['maxlon'] > box[0] and b['minlat'] < box[3] and b['maxlat'] > box[1]) if b else p and box[0] < p['lon'] < box[2] and box[1] < p['lat'] < box[3]
            mine = [r for r in rels.values() if r in mine or (r['tags'].get('network') in ('nwn', 'iwn') and dedans(r))]
        if not mine:
            print('!!', d['id'], 'aucune relation'); continue
        g, nodes = reseau(mine, d.get('saut', 2500))
        stops = []
        for name in d['par']:
            # « Mont Whitney!36.57,-118.29 » : un départ sans village, son point est donné.
            name, _, donne = name.partition('!')
            # « La Bastide@44.59,3.90 » : plusieurs lieux portent ce nom, le bon est près de ce point.
            name, _, ici = name.partition('@')
            # « Kornelimünster=Krauthausen » : le nom montré, puis celui de la carte libre ; « Wiesbaden= » : un peu plus loin du chemin.
            name, loin, carte = name.partition('=')
            cle = plat(carte or name)
            if ici:
                la, lo = map(float, ici.split(','))
                named[cle] = [p for p in named[cle] if metres(p, (lo, la)) < 4000]
            places = named.get(cle) or villes(d.get('pays', [])).get(cle, [])
            if donne: places = [tuple(float(v) for v in donne.split(',')[::-1])]
            close = [(dd, p[0], at) for at in places for dd, p in nodes.near(at, 7000 if loin else 3500)]
            if close:
                # Deux villages du même nom : celui qui suit la halte d'avant.
                last = stops[-1][1] if stops else None
                stops.append((name, min(close, key=lambda c: metres(c[2], last) + c[0] if last else c[0])[1]))
            elif d.get('large') and named.get(plat(name)):
                last = stops[-1][1] if stops else None
                stops.append((name, min(named[plat(name)], key=lambda p: metres(p, last)) if last else named[plat(name)][0]))
            else:
                print('  ?', d['id'], name, 'loin du tracé')
        if len(stops) < 2:
            print('!!', d['id'], 'pas assez de lieux'); continue
        path, used, ok, calcul = [stops[0][1]], set(), True, 0
        for (na, a), (nb, b) in zip(stops, stops[1:]):
            if a == b:  # une boucle sans autre passage : le plus loin possible d'abord
                joint, stack = {a}, [a]
                while stack:
                    for v in g[stack.pop()]:
                        if v not in joint: joint.add(v); stack.append(v)
                far = max(joint, key=lambda n: metres(a, n))
                leg = chemin(g, a, far, used)
                used |= set(zip(leg, leg[1:]))
                leg = leg + chemin(g, far, b, used)[1:]
            else:
                leg = chemin(g, a, b, used) if a in g and b in g else None
            if d.get('large') == 1 and a != b:
                # Un tronçon absent fait un grand détour : le chemin à pied calculé entre les deux haltes le remplace.
                mien = longueur(leg) if leg else 9e9
                if mien > 1.45 * metres(a, b):
                    autre = a_pied(a, b)
                    if autre and mien > 1.6 * longueur(autre):
                        leg = [a] + autre + [b]; calcul += longueur(autre)
            if not leg:
                print('!!', d['id'], na, '→', nb, 'coupé'); ok = False; break
            used |= set(zip(leg, leg[1:]))
            path += leg[1:]
            if os.environ.get('DETAIL'): print('     %-26s %-26s %6.1f km  (%.1f à vol d’oiseau)' % (na, nb, longueur(leg) / 1000, metres(a, b) / 1000))
        if not ok:
            continue
        sauts = sum(metres(a, b) for a, b in zip(path, path[1:]) if g.get(a, {}).get(b, 0) > metres(a, b) * 3)
        km = longueur(path) / 1000
        line = jalons(path, 100, 30000)
        z = altitudes(line)
        z = [v if v > -500 else 0 for v in z]
        # Au bord de la mer, les petits vallons sont vrais : on n'adoucit qu'à moitié (le GR® 34 retombe alors sur ce que mesurent les marcheurs).
        haut, z = max(z), [(a + b) / 2 for a, b in zip(z, calme(z))] if d.get('cote') else calme(z)
        pas = km / (len(line) - 1)
        # Montée cumulée à chaque point.
        up, down, base, ups, downs = 0, 0, z[0], [], []
        for v in z:
            if v - base >= 5: up += v - base; base = v
            elif base - v >= 5: down += base - v; base = v
            ups.append(round(up)); downs.append(round(down))
        # Ce qu'il y a au bord du chemin, au plus près.
        best = {}
        for i, p in enumerate(line):
            for src, kind, rayon in ((gB, 'v', 1500), (gR, 'r', 700), (gL, 'l', 1200)):
                for dd, row in src.near(p, rayon):
                    key = (kind, row[0])
                    if dd < best.get(key, (9e9,))[0]:
                        best[key] = (dd, i, kind, row)
        rows = []
        limit = {'city': 1500, 'town': 1500, 'village': 1100, 'hamlet': 600}
        for dd, i, kind, row in best.values():
            if kind == 'v' and dd <= limit.get(row[2], 0):
                beds = {r[2] for _, r in gL.near(row[0], 1300)} | {r[2] for _, r in gR.near(row[0], 1000)}
                food = bool(gV.near(row[0], 1000))
                if beds or food:
                    rows.append({'n': row[1], 'k': 'v', 'i': i, 'p': row[0], 'b': ''.join(sorted(beds)), 'f': food, 'w': {'city': 4, 'town': 3, 'village': 2, 'hamlet': 1}[row[2]] + len(beds) + 2 * food, 'u': ''})
            elif kind == 'r':
                rows.append({'n': row[1], 'k': 'r', 'i': i, 'p': row[0], 'b': row[2], 'f': False, 'w': 4 if row[2] == 'r' else 1.5, 'u': row[3] if row[3].startswith('https://') else ''})
        rows.sort(key=lambda r: -r['w'])
        kept = []
        def libre(r):
            return all(abs(r['i'] - k['i']) * pas > 1.2 or (r['k'] == 'r' and r['b'] == 'r' and metres(r['p'], k['p']) > 900) for k in kept)
        for r in rows:
            if libre(r): kept.append(r)
        # Un gîte ou un camping loin de tout village compte aussi.
        for dd, i, kind, row in sorted((v for v in best.values() if v[2] == 'l' and v[0] <= 800), key=lambda v: 'gchr'.index(v[3][2]) if v[3][2] in 'gchr' else 9):
            r = {'n': row[1], 'k': 'l', 'i': i, 'p': row[0], 'b': row[2], 'f': False, 'w': 1, 'u': row[3] if row[3].startswith('https://') else ''}
            if all(abs(i - k['i']) * pas > 2 and metres(r['p'], k['p']) > 1500 for k in kept): kept.append(r)
        for at, (name, n) in ((0, stops[0]), (len(line) - 1, stops[-1])):
            kept = [k for k in kept if abs(k['i'] - at) * pas > 1.5]
            beds = {r[2] for _, r in gL.near(line[at], 1800)} | {r[2] for _, r in gR.near(line[at], 1000)}
            kept.append({'n': name, 'k': 'v', 'i': at, 'p': line[at], 'b': ''.join(sorted(beds)), 'f': bool(gV.near(line[at], 1800)), 'u': ''})
        kept.sort(key=lambda r: r['i'])
        if ZONE == 'MO':
            # Rien pour dormir pendant des jours : des points de bivouac tous les 12 km environ, à l'eau ou à un repère s'il y en a un. L'app dit « à vérifier ».
            nuits = [k for k in kept if k['b']]
            bords = [0] + [k['i'] for k in nuits] + [len(line) - 1]
            for a, b in zip(bords, bords[1:]):
                parts = round((b - a) * pas / 12) if (b - a) * pas > 17 else 1
                for n in range(1, parts):
                    mid = a + (b - a) * n / parts
                    def choix(i):
                        eau, rep = bool(gO.near(line[i], 400)), cols.near(line[i], 400)
                        return abs(i - mid) * pas - 3 * eau - 2 * bool(rep)
                    i = min(range(max(a + 1, round(mid - 3 / pas)), min(b, round(mid + 3 / pas) + 1)), key=choix)
                    rep = min(cols.near(line[i], 400), key=lambda v: v[0], default=None)
                    kept.append({'n': rep[1][1] if rep else 'Km %d' % round(i * pas), 'k': 'l', 'i': i, 'p': line[i], 'b': 'x', 'f': False, 'u': ''})
            kept.sort(key=lambda r: r['i'])
        high = []
        for i, p in enumerate(line):
            for dd, c in cols.near(p, 120):
                high.append((dd, i, c[1]))
        passes = {}
        for dd, i, name in high:
            if dd < passes.get(name, (9e9,))[0]: passes[name] = (dd, i)
        tops = sorted(((round(z[i]), name, round(i * pas, 1)) for name, (dd, i) in passes.items()), reverse=True)[:12]
        row = {'id': d['id'], 'nom': d['nom'], 'sous': d['sous'], 'ffr': d.get('ffr', 0), 'km': round(km, 1), 'up': ups[-1], 'down': downs[-1], 'max': round(haut), 'loop': stops[0][0] == stops[-1][0], 'calcul': round(calcul / 1000),
               'profil': profil(z, 120), 'cols': tops, 'line': path, 'seen': croises(path, grid),
               'stops': [[r['n'], r['k'], round(r['p'][1], 4), round(r['p'][0], 4), round(r['i'] * pas, 1), ups[r['i']], downs[r['i']], round(z[r['i']]), r['b'], int(r['f']), int(bool(gO.near(line[r['i']], 600))), r['u']] for r in kept]}
        if d.get('retour'):
            # Un camp de base, un sommet sans autre descente : on revient par le même chemin, avec les mêmes haltes.
            u, v = row['up'], row['down']
            row['stops'] += [[*s[:4], round(2 * km - s[4], 1), u + v - s[6], u + v - s[5], *s[7:]] for s in row['stops'][-2::-1]]
            row.update(km=round(2 * km, 1), up=u + v, down=u + v, retour=1, profil=profil(z + z[::-1], 120))
        out.append(row)
        if os.environ.get('SORTIE'): json.dump(out, open(DOSSIER + os.environ['SORTIE'], 'w'), ensure_ascii=False)
        gaps = max((b[4] - a[4] for a, b in zip([s for s in row['stops'] if s[8]], [s for s in row['stops'] if s[8]][1:])), default=0)
        print('%-13s %6.1f km  D+ %6d  max %4d  %3d haltes  trou max %.0f km  sauts %.1f km  rel %d  calculé %d' % (d['id'], km, ups[-1], max(z), len(kept), gaps, sauts / 1000, len(mine), calcul / 1000))
    old = {r['id']: r for r in json.load(open(DOSSIER + 'grands.json'))} if seuls and os.path.exists(DOSSIER + 'grands.json') and not os.environ.get('SORTIE') else {}
    old.update({r['id']: r for r in out})
    json.dump(list(old.values()), open(DOSSIER + os.environ.get('SORTIE', 'grands.json'), 'w'), ensure_ascii=False)


if __name__ == '__main__':
    main(sys.argv[1:])
