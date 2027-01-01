#!/usr/bin/env python3
"""
Lieux célèbres que lieux.py ne voit pas, faute d'une nature dans sa liste ou parce que la fiche dit « disparu » d'une cité antique : Grand Central,
Lombard Street, la Recoleta, Machu Picchu, Teotihuacan, Piccadilly Circus, la Chaussée des Géants…
    VILLES_CACHE=… POPULARITE_CACHE=… python3 -Iu docs/villes/guides.py      → $VILLES_CACHE/lieux-guides.json (monde entier, relançable)
Trois sources : ce que citent deux éditions de Wikivoyage ; les pages les plus lues qui ont un point sur la carte (docs/popularite/vues.py points) ;
`connus.json`, tenu à la main : quartiers, promenades et sites que plusieurs guides mettent parmi les incontournables d'une ville, et que rien
d'autre ne distingue d'un quartier ordinaire ([genre, nom], et 1 quand ce nom remplace celui de la fiche). Un lieu entre si sa nature est dans REGLES, avec assez de guides ou de lectures ; jamais une ville, un
aéroport, un hôpital, une entreprise. Le point et la photo viennent de Wikidata ; sans photo, ranger.py prend celle de l'article.
"""
import importlib.util
import json
import os
import re
import urllib.parse
from collections import Counter
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path

import numpy as np

HERE = Path(__file__).resolve().parent
spec = importlib.util.spec_from_file_location('lieux', HERE / 'lieux.py')
lieux = importlib.util.module_from_spec(spec)
spec.loader.exec_module(lieux)
CACHE = Path(os.environ['POPULARITE_CACHE'])
LANGS = ('en', 'fr', 'es', 'pt', 'de', 'it')
MONTHS = ('202607', '202611')
# Moins lu que cela (pages par mois, six langues), un lieu doit être cité par deux guides.
READ = 600
# (genre de l'app, natures, [(guides, lectures par mois)] : une seule de ces portes suffit). La première règle qui reconnaît la fiche décide :
# un hôtel trop peu connu ne revient pas comme simple « bâtiment ».
REGLES = [
    ('monument', 'Q3918 Q38723', [(4, 0)]),
    ('monument', 'Q27686 Q133215', [(3, 1500), (1, 5000)]),
    ('monument', 'Q11315', [(2, 1000), (4, 0), (1, 5000)]),
    ('monument', 'Q55488', [(3, 2500), (1, 7000)]),
    ('cemetery', 'Q39614', [(2, 0), (1, 1500)]),
    ('library', 'Q7075', [(2, 0), (1, 800)]),
    ('ship', 'Q11446 Q575727', [(2, 0), (1, 1500)]),
    ('tree', 'Q811534', [(1, 0), (0, 1500)]),
    ('rock', 'Q736917 Q954501 Q107679 Q25391 Q631305 Q653208 Q1139493', [(1, 0), (0, 3000)]),
    ('ghosttown', 'Q74047', [(1, 0)]),
    ('art', 'Q860861 Q219423', [(2, 0), (1, 300)]),
    ('theatre', 'Q41253 Q1329623 Q57660343 Q8719053 Q1684522', [(2, 0), (1, 1500)]),
    ('stadium', 'Q641226 Q1076486 Q2338524', [(3, 0), (1, 6000)]),
    ('market', 'Q330284 Q18355750 Q1522620', [(1, 0)]),
    ('train', 'Q13409250', [(1, 0), (0, 300)]),
    ('viewpoint', 'Q202570 Q177305', [(1, 0), (0, 300)]),
    ('street', 'Q863454 Q787113 Q93338609', [(1, 0), (0, 1500)]),
    ('street', 'Q79007 Q54114', [(2, 0), (1, 900)]),
    ('street', 'Q123705', [(2, 0)]),
    ('island', 'Q33837 Q1402592', [(2, 0)]),
    ('mountain', 'Q54050 Q46831', [(2, 0)]),
    ('nature', 'Q83471 Q187223 Q184358 Q334743', [(1, 0)]),
    ('nature', 'Q39594', [(2, 0), (1, 700)]),
    ('nature', 'Q473972 Q39816 Q8514 Q34763 Q170321', [(2, 0)]),
    ('tower', 'Q11303', [(2, 0), (1, 2000)]),
    ('monument', 'Q1802963 Q188913', [(1, 0)]),
    ('monument', 'Q41176 Q811979 Q194188 Q570116', [(2, 700), (3, 0), (1, 3000)]),
]
# Communes, pays et régions, aéroports, hôpitaux, prisons, bourses, ports de commerce, tunnels, lignes de train, golfes, manèges d'un parc, bases militaires,
# restaurants (ceux de la carte suffisent), sièges d'entreprise, pages d'homonymes.
JAMAIS = 'Q515 Q3957 Q532 Q15284 Q1549591 Q6256 Q10864048 Q1248784 Q62447 Q16917 Q40357 Q46622 Q11691 Q44782 Q44377 Q728937 Q1322134 Q1144661 Q245016 Q11707 Q7540126 Q4167410'
# Une ville entière n'est pas un lieu à visiter, même quand sa fiche dit aussi « quartier » ou « station balnéaire » (Ipswich, Baltchik, Ascona).
VILLES = set('Q515 Q3957 Q7930989 Q1357964 Q1115575 Q1187811 Q1074523 Q1021711 Q15303838 Q15078955 Q70208 Q4224624 Q89487741 Q1269448 Q2373919'.split())
# Une « cité disparue » en l'an 900 se visite toujours ; un palais rasé en 1883, non.
RUINES, LONGTEMPS = 'Q839954', 1900
# Vus à la relecture : il n'en reste rien à voir, ou ce n'est pas un lieu où l'on va.
ECARTES = set(json.loads((HERE / 'connus.json').read_text(encoding='utf-8')).get('ecartes', {}))


def closure(roots):
    return {lieux.short(r['t']) for r in lieux.ask('SELECT DISTINCT ?t WHERE { VALUES ?r { %s } ?t wdt:P279* ?r }' % ' '.join('wd:' + q for q in roots.split()))}


def most_read(known):
    """Lectures d'un mois moyen de chaque fiche posée sur la carte que l'on n'a pas."""
    total = Counter()
    for lang in LANGS:
        pages, points = np.load(CACHE / f'fiches-{lang}.npy'), np.load(CACHE / f'points-{lang}.npy')
        item = np.zeros(int(max(pages[:, 0].max(), points[:, 0].max())) + 1, dtype=np.int64)
        item[pages[:, 0]] = pages[:, 1]
        seen = np.zeros(len(item), dtype=np.int64)
        for month in MONTHS:
            rows = np.load(CACHE / f'lectures-{month}-{lang}.npy')
            rows = rows[rows[:, 0] < len(item)]
            np.add.at(seen, rows[:, 0], rows[:, 1])
        for page in points[:, 0].astype(np.int64).tolist():
            if item[page] and seen[page]:
                total[f'Q{item[page]}'] += int(seen[page]) // len(MONTHS)
    return {q: n for q, n in total.items() if n >= READ and q not in known}


def read(group):
    return lieux.ask("""SELECT ?i ?n ?p ?img ?fin (GROUP_CONCAT(DISTINCT ?t; separator=" ") AS ?ts) WHERE { VALUES ?i { %s } ?i wikibase:sitelinks ?n ; wdt:P625 ?p ;
      wdt:P31 ?t . OPTIONAL { ?i wdt:P18 ?img } OPTIONAL { ?i wdt:P576 ?fin } } GROUP BY ?i ?n ?p ?img ?fin""" % ' '.join('wd:' + q for q in group), tries=12)


def gone(ids):
    """Fermé pour de bon, à l'état de projet ou en chantier, d'après la fiche."""
    out = set()
    for start in range(0, len(ids), 400):
        for r in lieux.ask("""SELECT DISTINCT ?i WHERE { VALUES ?i { %s } { ?i wdt:P3999 ?d . FILTER(YEAR(?d) > 1950) } UNION { ?i wdt:P5817 ?u . VALUES ?u { wd:Q811683 wd:Q12377751 wd:Q56651571 } }
                UNION { ?i wdt:P5816 ?c . VALUES ?c { wd:Q56556915 } } UNION { ?i wdt:P1619 ?o . FILTER(?o > NOW()) } UNION { ?i wdt:P31 wd:Q811683 } }""" % ' '.join('wd:' + q for q in ids[start:start + 400]), tries=12):
            out.add(lieux.short(r['i']))
    return out


def main():
    known = set()
    for path in lieux.CACHE.glob('lieux-*.json'):
        if path.name != 'lieux-guides.json':
            known |= set(json.loads(path.read_text(encoding='utf-8')))
    cited = Counter(q for path in sorted((CACHE / 'guides').glob('*.json')) for q in json.loads(path.read_text(encoding='utf-8')))
    lus = most_read(known)
    byhand = json.loads((HERE / 'connus.json').read_text(encoding='utf-8'))['lieux']
    wanted = sorted(({q for q, n in cited.items() if n >= 2} | set(lus) | set(byhand)) - known - ECARTES, key=lambda q: int(q[1:]))
    print(len(wanted), 'fiches à regarder', flush=True)
    never, ruins, usual = closure(JAMAIS), closure(RUINES), lieux.natures()
    rules = [(kind, closure(roots), doors) for kind, roots, doors in REGLES]
    # Une rue, une station de métro célèbre ou une grande roue gardent leur chance, même rangées aussi dans ce qui précède.
    tables = closure('Q11707')
    spared = closure('Q79007 Q123705 Q54114 Q202570 Q55488')
    found, dropped = {}, Counter()

    def kind_of(q, natures, end):
        guides, views = cited[q], lus.get(q, 0)
        if q in byhand:
            return byhand[q][0]
        if end is not None:
            if end >= LONGTEMPS or not (natures & ruins and guides or guides >= 2):
                return None
            return 'ruins' if natures & ruins else next((usual[t] for t in sorted(natures) if t in usual), None)
        if natures & VILLES:
            return None
        # Un nid d'aigle ou un café d'histoire servent aussi à manger : trois guides les gardent.
        if (natures & never) - spared - (tables if guides >= 3 else set()):
            return None
        common = next((usual[t] for t in sorted(natures) if t in usual), None)
        rule = next(((kind, doors) for kind, ok, doors in rules if natures & ok), None)
        if common and guides and not (rule and rule[0] == 'monument' and common == 'monument'):
            return common
        return rule[0] if rule and any(guides >= g and views >= v for g, v in rule[1]) else None

    groups = [wanted[i:i + 300] for i in range(0, len(wanted), 300)]
    with ThreadPoolExecutor(3) as pool:
        for number, rows in enumerate(pool.map(read, groups)):
            if rows is None:
                raise SystemExit('pas de réponse : relancer')
            for r in rows:
                q = lieux.short(r['i'])
                if q in found or not r['p'].startswith('Point('):
                    continue
                year = re.match(r'(-?)(\d+)', r.get('fin', ''))
                end = None if 'fin' not in r else int(year[1] + year[2]) if year else 9999
                kind = kind_of(q, {lieux.short(t) for t in r['ts'].split()}, end)
                if not kind:
                    dropped['disparu' if end is not None else 'autre nature, trop peu connu'] += 1
                    continue
                lon, lat = map(float, r['p'][6:-1].split())
                found[q] = {'n': int(r['n']), 'lat': round(lat, 4), 'lon': round(lon, 4), 'k': kind,
                            'img': re.sub('_', ' ', urllib.parse.unquote(r['img'].rsplit('/', 1)[-1])) if 'img' in r else ''}
            if number % 40 == 0:
                print(number, '/', len(groups), len(found), dict(dropped), flush=True)
    # Une route, une abbaye ou un temple « fermés » se visitent encore ; une salle, un parc ou un musée, non.
    shut = gone([q for q, p in found.items() if p['k'] in ('theatre', 'museum', 'library', 'park', 'waterpark', 'zoo', 'stadium', 'tower', 'viewpoint')])
    found = {q: p for q, p in found.items() if q not in shut or q in byhand}
    print(len(shut), 'fermés, démolis ou pas encore ouverts', ' '.join(sorted(shut)), flush=True)
    # Un lieu écrit à la main mais que les relevés connaissent déjà garde le genre écrit ici.
    for q in set(byhand) & known:
        print('déjà connu :', q, byhand[q])
    (lieux.CACHE / 'lieux-guides.json').write_text(json.dumps(found, ensure_ascii=False), encoding='utf-8')
    print('FINI', len(found), Counter(p['k'] for p in found.values()), dict(dropped), flush=True)


if __name__ == '__main__':
    main()
