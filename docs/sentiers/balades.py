"""Balades et randonnées à la journée : relations OpenStreetMap nommées (ODbL), altitudes IGN. Écrit CACHE/balades.json."""
import glob, json, os, re, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from commun import *

RACINE = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..')
# Les itinéraires de la fédération (GR®, GR® de Pays, sentiers de ses comités) : ses droits, jamais leur tracé ici.
FEDE = re.compile(r'\bG\.?R\.?[PT]?®?\s?\d|\bGRP?\b|grande randonn|FFRP|FFRando|F[ée]d[ée]ration fran[çc]aise de (la )?randonn|CDRP|comit[ée] d[ée]partemental de (la )?rand', re.I)
HORS = re.compile(r'ramassage|p[ée]dibus|[ée]tape \d|\bpart \d|section \d|tron[çc]on|variante|liaison|raccourci|acc[èe]s\b|compostelle|jacques|via alpina|hexatrek|parcours permanent|marathon|\btrail\b|en construction|projet|weg\b|fixme|^(pr|boucle|circuit|sentier|promenade|petite promenade|chemin|rando\w*)\s*(n?°?\s*\d+)?$', re.I)
NATURE = {'mountain', 'lake', 'waterfall', 'canyon', 'cave', 'glacier', 'volcano', 'beach', 'island', 'viewpoint', 'nature', 'rock', 'lighthouse', 'tree', 'hotspring', 'mine'}
BATI = {'castle', 'ruins', 'monument', 'sacred', 'bridge', 'oldtown', 'tower', 'garden', 'ghosttown', 'art', 'ship'}
LOIN = {'lake': 450, 'mountain': 220, 'glacier': 500, 'island': 250, 'beach': 350, 'canyon': 500, 'volcano': 300}


def lieux(monde=False):
    """Les lieux connus de l'app, rangés par cases d'un centième de degré : autour de la France, ou partout."""
    grid = {}
    for file in glob.glob(RACINE + '/public/lieux/*.json'):
        try:
            la, lo = (int(v) for v in os.path.basename(file)[:-5].split('_'))
        except ValueError:
            continue
        if not monde and not any(a <= la <= c and b <= lo <= d for a, b, c, d in ((41, -6, 51, 10), (14, -64, 18, -60), (2, -55, 6, -51), (-22, 55, -21, 55), (-13, 44, -13, 45), (46, -57, 47, -56))):
            continue
        for row in json.load(open(file)):
            if row[0] in NATURE or row[0] in BATI:
                grid.setdefault((int(row[3] * 100 // 1), int(row[4] * 100 // 1)), []).append(row)
    return grid


def croises(line, grid):
    """Les lieux connus au bord du tracé : [ligne du catalogue, mètres depuis le départ]."""
    seen, run, last = {}, 0, line[0]
    for p in jalons(line, 80, 1200):
        run += metres(last, p)
        last = p
        ci, cj = int(p[1] * 100 // 1), int(p[0] * 100 // 1)
        for i in (-1, 0, 1):
            for j in (-1, 0, 1):
                for row in grid.get((ci + i, cj + j), ()):
                    d = metres(p, (row[4], row[3]))
                    if d <= LOIN.get(row[0], 150) and d < seen.get(row[1], (9e9,))[0]:
                        seen[row[1]] = (d, run, row)
    return [[row, round(run)] for _, run, row in sorted(seen.values(), key=lambda v: v[1])]


def heures(text):
    m = re.match(r'^(\d{1,2}):(\d\d)(:00)?$', text or '') or re.match(r'^PT(\d+)H(?:(\d+)M)?$', text or '')
    return int(m[1]) * 60 + int(m[2] or 0) if m else 0


def main():
    grid = lieux()
    out, stats = {}, {}
    def no(why):
        stats[why] = stats.get(why, 0) + 1
    for file in sorted(glob.glob(CACHE + 'geo/h*.json')):
        for e in json.load(open(file))['elements']:
            t = e['tags']
            name = re.sub(r'\s+', ' ', t.get('name', '')).strip()
            if not name or len(name) > 90:
                no('sans nom'); continue
            # Son nom, son numéro, son gestionnaire : un seul suffit à reconnaître la fédération.
            if FEDE.search(' '.join([name, t.get('ref', ''), t.get('operator', ''), t.get('website', ''), t.get('source', '')])):
                no('fédération'); continue
            if HORS.search(name) or t.get('network:type') == 'node_network' or t.get('network') in ('iwn', 'nwn') or t.get('state') in ('proposed', 'disused') or '@' in name:
                no('hors sujet'); continue
            ways = [[(p['lon'], p['lat']) for p in m['geometry'] if p] for m in e.get('members', []) if m['type'] == 'way' and m.get('geometry')
                    and not re.search('alternat|excursion|approach|connection|link', m.get('role', ''))]
            parts = chaine(ways)
            if not parts:
                no('vide'); continue
            line, total = parts[0], sum(map(longueur, parts))
            km = longueur(line) / 1000
            if km * 1000 < 0.9 * total:
                no('tracé troué'); continue
            if not 1.5 <= km <= 45:
                no('longueur'); continue
            loop = metres(line[0], line[-1]) < 250
            # « Le Bourg - La Croix » : un bout de sentier entre deux poteaux, pas une balade.
            if not loop and (km < 3 or re.search(r'\s[-–—>]\s|^(de|du) .+ (à|au) ', name, re.I)):
                no('liaison'); continue
            seen = croises(line, grid)
            out[e['id']] = {'id': e['id'], 'name': name, 'km': round(km, 2), 'loop': loop, 'line': [[round(x, 6), round(y, 6)] for x, y in line], 'seen': seen,
                            'min': heures(t.get('duration')), 'sac': t.get('sac_scale', ''), 'by': t.get('operator', '') if len(t.get('operator', '')) < 70 else '',
                            'site': t.get('website', '') if t.get('website', '').startswith('https://') and 'web.archive' not in t.get('website', '') else '',
                            'q': t.get('wikidata', ''), 'ref': t.get('ref', ''), 'color': t.get('osmc:symbol', '')}
    print(len(out), stats)
    json.dump(out, open(CACHE + 'balades.json', 'w'), ensure_ascii=False)


if __name__ == '__main__':
    main()
