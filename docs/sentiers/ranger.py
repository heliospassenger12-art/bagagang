"""Range les relevés dans public/sentiers/ : cases d'un demi-degré (lignes courtes), tracés à part, les plus réputés de chaque pays, les grandes traversées.

La France vient de `balades.py`, `officiels.py`, `neige.py`, `traversees.py` (altitudes IGN) ; le reste du monde de `monde.py` (altitudes Copernicus), un dossier pour l'Europe, un pour le reste : ZONES."""
import collections, glob, json, os, re, shutil, sys, unicodedata
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from commun import *
from balades import NATURE
import copernicus
import monde
from traversees import Cases, lis, point, plat

RACINE = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..')
SORTIE = RACINE + '/public/sentiers'
JOUR = os.environ.get('SENTIERS_JOUR', '2027-01-01')
CASE = 0.5
ZONES = ['EU', 'MO']
# Une case d'Allemagne compte jusqu'à 700 boucles de village : on garde les plus parlantes, réparties sur toute la case.
PAR_CASE = {'EU': 150, 'MO': 60}
# Les plus réputées d'un continent : pas plus de tant par pays, pour qu'on le voie tout entier dès les premières images.
PAR_PAYS = {'europe': 12, 'asie': 12, 'afrique': 12, 'amerique': 20, 'oceanie': 40}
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


def mots(s):
    return {w for w in re.split(r'[^a-z0-9]+', ''.join(c for c in unicodedata.normalize('NFD', s.lower()) if unicodedata.category(c) != 'Mn')) if len(w) > 4}


def attrait(name, rank, fame):
    """Pour choisir les plus belles d'un pays : une balade qui porte le nom de ce qu'elle longe y mène vraiment."""
    mine = mots(name)
    return max([0] + [r[5] * ((1.5 if r[0] in PAYSAGE else 0.7) if mine & mots(r[2]) else 1 if r[0] in PAYSAGE else 0.1) for r in rank[:6] if not REGION.match(r[2])])


# Un numéro ou un code n'est pas un nom de balade : gardée dans les cases, jamais parmi les plus réputées.
CODE = re.compile(r'\d{2}|[_|<>!:(]|route \d|skimo|^(touren|rundweg|wanderweg)$', re.I)


# Hors d'Europe, une voie d'alpinisme porte souvent un nom de sentier : signalée « terrain alpin », jamais parmi les plus réputées.
ALPINISME = re.compile(r"glacier route|mountaineer|couloir|icefall|icefield|\bridge route|\bface route|pinnacle|(ruta|v[ií]a|normal) (normal|route)|cara (sur|norte|este|oeste)|escalada|^(mount|mt\.?) [\w ]+ route$", re.I)


# Volcans actifs aux zones interdites, permanentes ou fréquentes : jamais mis en avant (dans le nom du sentier ou du lieu longé).
VOLCANS = re.compile(r"\b(mayon|merapi|marapi|semeru|kanlaon|bulusan|taal|sinabung|popocat[eé]petl|fuego|santiaguito|whakaari|nyiragongo|dukono|ibu)\b", re.I)


def plus_haut(alt):
    return max(range(len(alt)), key=lambda n: alt[n])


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
        lots.append(('w', w, re.sub(r'\s*<-+>\s*', ' – ', name[0].upper() + name[1:]), town, 'FR'))
    for s in ski:
        lots.append(('s', s, s['name'], commune(s['line'][-1]) or commune(s['line'][0]), 'FR'))
    france = len(lots)
    villes = monde.Communes()
    bourgs_monde = monde.Bourgs(villes)
    for z in ZONES:
        pays = monde.zone(z)
        loin = [('w', w) for w in json.load(open(CACHE + z + '/balades.json')).values()] + [('s', w) for w in json.load(open(CACHE + z + '/ski.json'))]
        cells = collections.defaultdict(list)
        for (kind, w), (town, cc) in zip(loin, bourgs_monde.near([w['line'][0] for _, w in loin])):
            if cc not in pays or str(w.get('id')) in walks:
                gone['ailleurs'] += 1; continue
            name = monde.propre(w['name']) if kind == 'w' else w['name']
            if len(name) < 3 or monde.vide(name):
                gone['sans vrai nom'] += 1; continue
            if kind == 's':
                lots.append((kind, w, name, town, cc)); continue
            x, y = w['line'][0]
            fame = note(w['seen'])[0]
            cells[case((x, y))].append((fame + 3 * w['loop'] + 2 * bool(w['site']) + 2 * (w['net'] == 'rwn') + 2 * (4 <= w['km'] <= 18), (int(x * 10 // 1), int(y * 10 // 1)), (kind, w, name, town, cc)))
        for rows in cells.values():
            rows.sort(key=lambda v: -v[0])
            rang, seen = collections.Counter(), set()
            order = []
            for score, coin, lot in rows:
                k = (lot[2].lower(), round(lot[1]['km']))
                if k in seen: gone['double'] += 1; continue
                seen.add(k); rang[coin] += 1
                order.append((rang[coin] - (100 if score >= 15 else 0), -score, len(order), lot))
            order.sort(key=lambda v: v[:3])
            gone['case pleine'] += max(0, len(order) - PAR_CASE[z])
            lots += [v[3] for v in order[:PAR_CASE[z]]]
    # Altitudes d'un coup.
    def points(part):
        pts, cuts = [], []
        for lot in part:
            line = jalons(lot[1]['line'], 60 if lot[0] == 's' else 75, 300)
            cuts.append(len(line)); pts += line
        return pts, cuts
    pts, cuts = points(lots[:france])
    print(france, 'itinéraires en France,', len(lots) - france, 'ailleurs', dict(gone), flush=True)
    z = altitudes(pts)
    pts, ailleurs = points(lots[france:])
    print(len(pts), 'points hors de France', flush=True)
    z += copernicus.altitudes(pts) if pts else []
    cuts += ailleurs
    del pts
    tiles, traces, best, compte, at = collections.defaultdict(list), collections.defaultdict(dict), collections.defaultdict(lambda: {'w': [], 's': []}), collections.defaultdict(lambda: [0, 0, 0, 0]), 0
    from balades import lieux
    grid = lieux(True)
    loins = monde.zone('MO')
    traversees = {plat(g['nom']) for g in json.load(open(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'grands-monde.json')))['grands']}
    base = villes.bases([(l[3], l[4], *l[1]['line'][0]) for l in lots])
    for (kind, w, name, town, cc), n, appui in zip(lots, cuts, base):
        alt = z[at:at + n]; at += n
        trous = sum(a < -100 for a in alt)
        if trous > len(alt) * 0.2:
            gone['altitude'] += 1; continue
        if trous:  # Un point sans altitude (bord de mer, frontière) prend celle du voisin.
            bon = next(a for a in alt if a >= -100)
            alt = [bon := a if a >= -100 else bon for a in alt]
        line = w['line']
        # Une traversée, une boucle : le sommet n'est pas au bout, on le garde tel quel.
        if kind == 's' and alt[0] > alt[-1]:
            line, alt = line[::-1], alt[::-1]
        haut, alt = max(alt), calme(alt)
        up, down = montee(alt)
        if kind == 's':
            # Le sommet, s'il est connu : la notoriété et la photo viennent de lui.
            end = line[-1] if cc == 'FR' else jalons(line, 60, 300)[plus_haut(alt)]
            seen = []
            ci, cj = int(end[1] * 100 // 1), int(end[0] * 100 // 1)
            for i in (-1, 0, 1):
                for j in (-1, 0, 1):
                    for r in grid.get((ci + i, cj + j), ()):
                        if r[0] in ('mountain', 'glacier') and metres(end, (r[4], r[3])) < 500: seen.append([r, round(w['km'] * 1000)])
            if up < (150 if cc == 'FR' else 250): gone['ski plat'] += 1; continue
        else:
            seen = w['seen']
        fame, rank = note(seen)
        photo = next((r for r in rank if r[6]), None)
        key = str(w.get('id') or '%s%05d' % (kind, at % 99991)) if kind == 'w' else 's%x' % (int(hashlib.sha1((name if cc == 'FR' else '%s %.2f %.2f' % (name, *line[0])).encode()).hexdigest()[:10], 16))
        level = w.get('lvl', 0)
        warn = SAC.get(w.get('sac', ''), 0) if kind == 'w' else (2 if w.get('hard') else 0)
        if kind == 'w' and cc in loins and (ALPINISME.search(name) or haut > 5000): warn = 3
        row = [key, kind, name, town or '', round(w['km'], 1), up, down, round(haut), round(line[0][1], 4), round(line[0][0], 4), int(bool(w.get('loop'))), fame,
               level, w.get('min', 0), warn, court(line), photo[6] if photo else 0, photo[2] if photo else ''] + ([cc, appui] if appui else [] if cc == 'FR' else [cc])
        compte[cc][kind == 's'] += 1
        light = simplifie(line, 9 if w['km'] < 20 else 15)
        sights = [[r[2], r[0], round(m / 1000, 1), round(r[3], 4), round(r[4], 4)] for r, m in seen if r[5] >= 3][:14]
        cell = case(line[0])
        tiles[cell].append(row)
        traces[cell][key] = [code(light), profil(alt, 48), sights, w.get('by', ''), w.get('site', ''), w.get('say', ''), w.get('park', '')]
        if cc != 'FR': fame = attrait(name, rank, fame)
        if kind == 'w' and cc in loins and (warn == 3 or VOLCANS.search(name) or plat(name) in traversees): continue
        if fame >= (6 if cc == 'FR' else 0 if cc in loins else 2): best[cc][kind].append((fame, photo[1] if photo else '', bool(photo), row))
    def premiers(rows, most, seuil=100):
        out, used, reste = [], collections.Counter(), []
        for fame, q, ok, row in sorted(rows, key=lambda v: (-v[0], abs(v[3][4] - 10))):
            if row[18:19] and row[18] in loins and VOLCANS.search(str(row[17])): continue
            if row[18:19] and row[18] in loins and (not ok or used[q] or fame < 2):
                reste.append(row); continue
            if not ok or used[q] >= 1 or (row[18:19] not in ([], ['FR']) and CODE.search(row[2])) or re.search(r'[_|]|\bS\d\d', row[2]) or (row[1] == 'w' and row[5] < seuil): continue
            used[q] += 1; out.append(row)
            if len(out) >= most: break
        # Loin d'Europe, peu de lieux ont une photo : la liste d'un pays se complète avec les sentiers sans image (leur silhouette est dessinée).
        noms = {plat(r[2]) for r in out}
        for row in sorted(reste, key=lambda r: (-r[11], not r[10], abs(r[4] - 10))):
            if len(out) >= min(most, 30): break
            if plat(row[2]) in noms or CODE.search(row[2]) or (row[1] == 'w' and row[5] < seuil): continue
            noms.add(plat(row[2])); out.append(row[:16] + [0, ''] + row[18:] if row[17] in {r[17] for r in out} else row)
        return out
    for name in ('cases', 'traces', 'grands', 'fond', 'pays'):
        shutil.rmtree(SORTIE + '/' + name, ignore_errors=True)
    for cell, rows in tiles.items():
        rows.sort(key=lambda r: -r[11])
        ecrire('%s/cases/%s.json' % (SORTIE, cell), rows)
        ecrire('%s/traces/%s.json' % (SORTIE, cell), traces[cell])
    # Grandes traversées.
    def simple(s):
        # Refuge des Dolomites écrit en trois langues : le nom italien, celui du panneau et du site.
        return next((p for p in s.split(' - ') if p.startswith('Rifugio ')), s) if ' - ' in s else s
    grands = []
    lus, vues, dans = [], {}, {}
    for file, dossier in [('grands', '')] + [({'EU': 'grands-europe'}.get(z, 'grands-monde'), z + '/') for z in ZONES]:
        tenu = json.load(open(os.path.join(os.path.dirname(os.path.abspath(__file__)), file + '.json')))
        rows = {g['id']: g for g in json.load(open(CACHE + dossier + 'grands.json'))}
        for d in tenu['grands']:
            if d['id'] not in rows: print('!! sans tracé :', d['id']); continue
            lus.append(rows[d['id']])
            dans[d['id']] = d.get('pays', ['FR'])
            if d.get('vue'): vues[d['id']] = d['vue']
            if dossier:  # Le premier pays est celui du départ.
                s = rows[d['id']]['stops'][0]
                loin, rang = (v[0] for v in villes.near([(s[3], s[2])]))
                depart = villes.rows[rang][1]
                if loin < 30000 and depart != dans[d['id']][0]: dans[d['id']] = [depart] + [c for c in dans[d['id']] if c != depart]
            for s in rows[d['id']]['stops']:
                s[0] = tenu['haltes'].get('%s,%s' % (s[2], s[3]), s[0] if not dossier else simple(s[0]))
    for g in lus:
        for c in dans[g['id']]: compte[c][2] += 1
        fame, rank = note(g['seen'])
        photo = next((r for r in rank if r[6] and r[0] in NATURE), None) or next((r for r in rank if r[6]), None)
        if g['id'] in vues:
            photo = max((r for rows in grid.values() for r in rows if r[2].lower() == vues[g['id']].lower() and r[6] and min(metres((r[4], r[3]), (s[3], s[2])) for s in g['stops']) < 15000), key=lambda r: r[5], default=None) or print('  vue introuvable', g['id'], vues[g['id']]) or photo
        sights = [[r[2], r[0], round(m / 1000, 1), round(r[3], 4), round(r[4], 4), r[6]] for r, m in sorted(sorted(g['seen'], key=lambda v: -v[0][5])[:24], key=lambda v: v[1])]
        light = [g['id'], g['nom'], g['sous'], g['km'], g['up'], g['max'], 2 if g.get('retour') else int(g['loop']), g['stops'][0][0], g['stops'][-1][0], photo[6] if photo else 0, photo[2] if photo else '', int(g['ffr']), g['stops'][0][2], g['stops'][0][3], court([(s[3], s[2]) for s in g['stops']]), dans[g['id']]] + [villes.bases([(g['stops'][0][0], dans[g['id']][0], g['stops'][0][3], g['stops'][0][2])])[0]]
        grands.append(light)
        full = {'row': light, 'down': g['down'], 'profil': g['profil'], 'cols': g['cols'], 'vus': sights, 'haltes': g['stops']}
        if g['ffr'] in (0, 3): full['trace'] = code(simplifie(g['line'], 25))
        ecrire('%s/grands/%s.json' % (SORTIE, g['id']), full)
    # Ski de fond : un domaine porte le nom du village le plus proche de ses pistes.
    fond, names = [], collections.Counter()
    domaines = [((a, None), None) for a in json.load(open(CACHE + 'fond.json'))]
    def milieu(a):
        every = [p for w, _ in a['ways'] for p in w]
        mid = (sorted(p[0] for p in every)[len(every) // 2], sorted(p[1] for p in every)[len(every) // 2])
        return min(every, key=lambda p: metres(p, mid))
    for zone in ZONES:
        rows = [(a, zone) for a in json.load(open(CACHE + zone + '/fond.json'))]
        domaines += list(zip(rows, bourgs_monde.near([milieu(a) for a, _ in rows])))
    for (a, z), loin in domaines:
        mid = milieu(a)
        town, cc = loin or (commune(mid), 'FR')
        if not town or (loin and cc not in monde.zone(z)): continue
        names[cc, town] += 1
        key = re.sub(' ', '-', plat(town))
        if loin:
            key = cc.lower() + '-' + key
            names[key] += 1
            if names[key] > 1: key += '-%d' % names[key]
        elif names[cc, town] > 1: continue
        loops = [l for l in a['loops'] if l[2] >= 0.5 and not re.search(r'^liaison$|^piste$|verbindung|^anschluss|^(nordic |ski ?)?(loipe|trail|track|piste|route)$', l[0], re.I)][:40]
        loops = [[monde.latin(l[0]), *l[1:]] for l in loops if monde.latin(l[0])]
        fond.append([key, town, round(mid[1], 4), round(mid[0], 4), [sum(1 for l in loops if l[1] == c) for c in range(4)], len(loops), a['km'], court(max((w for w, _ in a['ways']), key=longueur), 26 if cc == 'FR' else 14)] + [cc, villes.bases([(town, cc, *mid)])[0]])
        compte[cc][3] += 1
        ecrire('%s/fond/%s.json' % (SORTIE, key), {'loops': loops, 'ways': [[code(simplifie([tuple(p) for p in w], 8 if cc == 'FR' else 15)), c] for w, c in a['ways']]})
    fond.sort(key=lambda f: -f[6])
    ecrire(SORTIE + '/fond.json', fond)
    for cc, b in best.items():
        ecrire('%s/pays/%s.json' % (SORTIE, cc), {'balades': premiers(b['w'], 100, 100 if cc == 'FR' else 30), 'ski': premiers(b['s'], 60)})
    terres = {**monde.continent(), 'FR': 'europe'}
    for zone, most_pays in PAR_PAYS.items():
        every = [b for cc, b in best.items() if terres.get(cc) == zone]
        def melange(k, most):
            vus = collections.Counter()
            rows = []
            for v in sorted((v for b in every for v in b[k]), key=lambda v: -v[0]):
                cc = v[3][18] if len(v[3]) > 18 else 'FR'
                if vus[cc] < max(30, 2 * most_pays): vus[cc] += 1; rows.append(v)
            out, par = [], collections.Counter()
            for row in premiers(rows, 400):
                cc = row[18] if len(row) > 18 else 'FR'
                if par[cc] < most_pays: par[cc] += 1; out.append(row)
            return out[:most]
        ecrire('%s/pays/%s.json' % (SORTIE, zone), {'balades': melange('w', 100), 'ski': melange('s', 60)})
    ecrire(SORTIE + '/index.json', {'at': JOUR, 'case': CASE, 'cases': sorted(tiles), 'pays': {c: compte[c] for c in sorted(compte)},
           'zones': {z: sorted(c for c in compte if terres.get(c) == z) for z in PAR_PAYS}, 'grands': grands})
    print(dict(compte), sum(len(r) for r in tiles.values()), 'gardés', len(tiles), 'cases', dict(gone), len(fond), 'domaines de fond', len(grands), 'traversées')


if __name__ == '__main__':
    main()
