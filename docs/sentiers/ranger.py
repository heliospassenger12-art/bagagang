"""Range les relevés dans public/sentiers/ : cases d'un demi-degré (lignes courtes), tracés à part, les plus réputés, les grandes traversées."""
import collections, glob, json, os, re, shutil, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from commun import *
from balades import NATURE
from traversees import Cases, lis, point, plat

RACINE = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..')
SORTIE = RACINE + '/public/sentiers'
JOUR = os.environ.get('SENTIERS_JOUR', '2027-01-01')
CASE = 0.5
VELO = re.compile(r'\bvtt|toutrail|\bvélo|cyclo|équestre|cavalier|à cheval|handbike|raquette|\bski\b|nordic|trail\b|course|running|canoë|kayak|circuit auto|\bbus\b|visite|parcours (santé|sportif)|rallye|patrimoine urbain', re.I)
SAC = {'mountain_hiking': 1, 'demanding_mountain_hiking': 2, 'alpine_hiking': 3, 'demanding_alpine_hiking': 3, 'difficult_alpine_hiking': 3}


# Une région entière n'est pas « ce que le sentier longe ».
REGION = re.compile(r"(Cévennes|Parc (naturel|national)|Réserve |Monts d|Massif|Chaîne d|Vallée|Forêt|Vexin|Vosges|Jura|Alpes|Pyrénées|Vercors|Morvan)")
PAYSAGE = NATURE - {'cave', 'mine', 'tree', 'hotspring'}


def cran(v):
    return ('%g' % (v // CASE * CASE))


def case(p):
    return cran(p[1]) + '_' + cran(p[0])


def note(seen):
    """La notoriété d'une balade est celle de ce qu'elle longe : les paysages d'abord, ce qui se visite ensuite."""
    best = [(r[5] * (0.1 if REGION.match(r[2]) else 1 if r[0] in PAYSAGE else 0.35), r) for r, _ in seen]
    best.sort(key=lambda v: -v[0])
    return round(best[0][0] + sum(v[0] for v in best[1:3]) * 0.1, 1) if best else 0, [r for _, r in best]


def court(line, n=26):
    """Silhouette du tracé, pour la tuile : au plus `n` points, sur 100 × 100."""
    xs, ys = [p[0] for p in line], [p[1] for p in line]
    k = math.cos(math.radians(line[0][1]))
    size = max((max(xs) - min(xs)) * k, max(ys) - min(ys)) or 1e-9
    pts = jalons(line, 1, n)
    dx, dy = (1 - (max(xs) - min(xs)) * k / size) / 2, (1 - (max(ys) - min(ys)) / size) / 2
    return ' '.join('%d,%d' % (round(((x - min(xs)) * k / size + dx) * 100), round((1 - (y - min(ys)) / size - dy) * 100)) for x, y in pts)


def ecrire(path, data):
    os.makedirs(os.path.dirname(path), exist_ok=True)
    json.dump(data, open(path, 'w'), ensure_ascii=False, separators=(',', ':'))


def main():
    bourgs = Cases([(point(e), e['tags']['name'], e['tags']['place']) for e in lis('bourgs') if e['tags']['place'] != 'hamlet'])
    def commune(p):
        near = bourgs.near(p, 9000)
        # Une ville un peu plus loin parle mieux qu'un village tout près, mais le départ reste là où il est.
        return min(near, key=lambda v: v[0] * (0.6 if v[1][2] in ('town', 'city') else 1))[1][1] if near else None
    walks = json.load(open(CACHE + 'balades.json'))
    for key, w in json.load(open(CACHE + 'officiels.json')).items():
        walks[key] = w
    ski = json.load(open(CACHE + 'ski.json'))
    # Les mêmes balades données deux fois : celle du parc ou du département l'emporte.
    official = collections.defaultdict(list)
    for w in walks.values():
        if 'lvl' in w:
            official[plat(w['name'])].append(w)
    gone = collections.Counter()
    lots = []
    for w in walks.values():
        name = w['name']
        if VELO.search(name):
            gone['autre pratique'] += 1; continue
        if 'lvl' not in w and any(metres(o['line'][0], w['line'][0]) < 3000 for o in official.get(plat(name), ())):
            gone['double'] += 1; continue
        town = commune(w['line'][0])
        if not town:
            gone['hors de France'] += 1; continue
        name = re.sub(r'^(PR|N°|n°)\s*\d*\s*[-–:]?\s*', '', name).strip() or name
        lots.append(('w', w, re.sub(r'\s*<-+>\s*', ' – ', name[0].upper() + name[1:]), town))
    for s in ski:
        lots.append(('s', s, s['name'], commune(s['line'][-1]) or commune(s['line'][0])))
    # Altitudes d'un coup : 4 000 points par demande.
    pts, cuts = [], []
    for kind, w, _, _ in lots:
        line = jalons(w['line'], 60 if kind == 's' else 75, 300)
        cuts.append(len(line)); pts += line
    print(len(lots), 'itinéraires', dict(gone), len(pts), 'points')
    z = altitudes(pts)
    tiles, traces, best, at = collections.defaultdict(list), collections.defaultdict(dict), {'w': [], 's': []}, 0
    from balades import lieux
    grid = lieux()
    for (kind, w, name, town), n in zip(lots, cuts):
        alt = z[at:at + n]; at += n
        trous = sum(a < -100 for a in alt)
        if trous > len(alt) * 0.2:
            gone['altitude'] += 1; continue
        if trous:  # Un point sans altitude (bord de mer, frontière) prend celle du voisin.
            bon = next(a for a in alt if a >= -100)
            alt = [bon := a if a >= -100 else bon for a in alt]
        line = w['line']
        if kind == 's' and alt[0] > alt[-1]:
            line, alt = line[::-1], alt[::-1]
        haut, alt = max(alt), calme(alt)
        up, down = montee(alt)
        if kind == 's':
            # Le sommet, s'il est connu : la notoriété et la photo viennent de lui.
            end = line[-1]
            seen = []
            ci, cj = int(end[1] * 100 // 1), int(end[0] * 100 // 1)
            for i in (-1, 0, 1):
                for j in (-1, 0, 1):
                    for r in grid.get((ci + i, cj + j), ()):
                        if r[0] in ('mountain', 'glacier') and metres(end, (r[4], r[3])) < 500: seen.append([r, round(w['km'] * 1000)])
            if up < 150: gone['ski plat'] += 1; continue
        else:
            seen = w['seen']
        fame, rank = note(seen)
        photo = next((r for r in rank if r[6]), None)
        key = str(w.get('id') or '%s%05d' % (kind, at % 99991)) if kind == 'w' else 's%x' % (int(hashlib.sha1(name.encode()).hexdigest()[:10], 16))
        level = w.get('lvl', 0)
        warn = SAC.get(w.get('sac', ''), 0) if kind == 'w' else (2 if w.get('hard') else 0)
        row = [key, kind, name, town or '', round(w['km'], 1), up, down, round(haut), round(line[0][1], 4), round(line[0][0], 4), int(bool(w.get('loop'))), fame,
               level, w.get('min', 0), warn, court(line), photo[6] if photo else 0, photo[2] if photo else '']
        light = simplifie(line, 9 if w['km'] < 20 else 15)
        sights = [[r[2], r[0], round(m / 1000, 1), round(r[3], 4), round(r[4], 4)] for r, m in seen if r[5] >= 3][:14]
        cell = case(line[0])
        tiles[cell].append(row)
        traces[cell][key] = [code(light), profil(alt, 48), sights, w.get('by', ''), w.get('site', ''), w.get('say', ''), w.get('park', '')]
        if fame >= 6: best[kind].append((fame, photo[1] if photo else '', bool(photo), row))
    def premiers(rows, most):
        out, used = [], collections.Counter()
        for fame, q, ok, row in sorted(rows, key=lambda v: (-v[0], abs(v[3][4] - 10))):
            if not ok or used[q] >= 1 or re.search(r'[_|]|\bS\d\d', row[2]) or (row[1] == 'w' and row[5] < 100): continue
            used[q] += 1; out.append(row)
            if len(out) >= most: break
        return out
    for name in ('cases', 'traces', 'grands', 'fond'):
        shutil.rmtree(SORTIE + '/' + name, ignore_errors=True)
    for cell, rows in tiles.items():
        rows.sort(key=lambda r: -r[11])
        ecrire('%s/cases/%s.json' % (SORTIE, cell), rows)
        ecrire('%s/traces/%s.json' % (SORTIE, cell), traces[cell])
    # Grandes traversées.
    grands = []
    tenu = json.load(open(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'grands.json')))
    lus = json.load(open(CACHE + 'grands.json'))
    for g in lus:
        for s in g['stops']:
            s[0] = tenu['haltes'].get('%s,%s' % (s[2], s[3]), s[0])
    vues = {d['id']: d['vue'] for d in tenu['grands'] if d.get('vue')}
    for g in lus:
        fame, rank = note(g['seen'])
        photo = next((r for r in rank if r[6] and r[0] in NATURE), None) or next((r for r in rank if r[6]), None)
        if g['id'] in vues:
            photo = max((r for rows in grid.values() for r in rows if r[2] == vues[g['id']] and r[6] and min(metres((r[4], r[3]), (s[3], s[2])) for s in g['stops']) < 15000), key=lambda r: r[5], default=photo)
        sights = [[r[2], r[0], round(m / 1000, 1), round(r[3], 4), round(r[4], 4), r[6]] for r, m in sorted(sorted(g['seen'], key=lambda v: -v[0][5])[:24], key=lambda v: v[1])]
        light = [g['id'], g['nom'], g['sous'], g['km'], g['up'], g['max'], int(g['loop']), g['stops'][0][0], g['stops'][-1][0], photo[6] if photo else 0, photo[2] if photo else '', int(g['ffr']), g['stops'][0][2], g['stops'][0][3], court([(s[3], s[2]) for s in g['stops']])]
        grands.append(light)
        full = {'row': light, 'down': g['down'], 'profil': g['profil'], 'cols': g['cols'], 'vus': sights, 'haltes': g['stops']}
        if not g['ffr']: full['trace'] = code(simplifie(g['line'], 25))
        ecrire('%s/grands/%s.json' % (SORTIE, g['id']), full)
    # Ski de fond : un domaine porte le nom du village le plus proche de ses pistes.
    fond, names = [], collections.Counter()
    for n, a in enumerate(json.load(open(CACHE + 'fond.json'))):
        every = [p for w, _ in a['ways'] for p in w]
        mid = (sorted(p[0] for p in every)[len(every) // 2], sorted(p[1] for p in every)[len(every) // 2])
        mid = min(every, key=lambda p: metres(p, mid))
        town = commune(mid)
        if not town: continue
        names[town] += 1
        if names[town] > 1: continue
        key = re.sub(' ', '-', plat(town))
        loops = [l for l in a['loops'] if l[2] >= 0.5 and not re.search(r'^liaison$|^piste$', l[0], re.I)][:40]
        fond.append([key, town, round(mid[1], 4), round(mid[0], 4), [sum(1 for l in loops if l[1] == c) for c in range(4)], len(loops), a['km'], court(max((w for w, _ in a['ways']), key=longueur))])
        ecrire('%s/fond/%s.json' % (SORTIE, key), {'loops': loops, 'ways': [[code(simplifie([tuple(p) for p in w], 8)), c] for w, c in a['ways']]})
    ecrire(SORTIE + '/index.json', {'at': JOUR, 'case': CASE, 'cases': sorted(tiles), 'balades': premiers(best['w'], 100), 'ski': premiers(best['s'], 60), 'grands': grands, 'fond': fond})
    print({k: len(v) for k, v in best.items()}, sum(len(r) for r in tiles.values()), 'gardés', len(tiles), 'cases', dict(gone), len(fond), 'domaines de fond', len(grands), 'traversées')


if __name__ == '__main__':
    main()
