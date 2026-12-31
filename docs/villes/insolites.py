#!/usr/bin/env python3
"""
Lieux insolites du monde entier : les fiches Wikidata (CC0) qui portent un identifiant Atlas Obscura (P7772), un point et une photo.
    VILLES_CACHE=… python3 -Iu docs/villes/insolites.py      → $VILLES_CACHE/insolites.json (relançable)
On ne prend à Atlas Obscura NI texte NI image : seul le fait que la fiche existe, qui est dans Wikidata, sert à dire « insolite ».
La petite phrase est la description française de Wikidata (CC0). Commerces, logements, lieux militaires, hôpitaux et prisons sont écartés.
"""
import importlib.util
import json
import re
import urllib.parse
from collections import Counter, defaultdict
from pathlib import Path

spec = importlib.util.spec_from_file_location('lieux', Path(__file__).resolve().parent / 'lieux.py')
lieux = importlib.util.module_from_spec(spec)
spec.loader.exec_module(lieux)
short, ask = lieux.short, lieux.ask
# Natures que « lieux.py » ne relève pas, et le genre montré dans l'app (src/domain/sights.ts).
EN_PLUS = {
    'ghosttown': 'Q74047 Q350895', 'tree': 'Q811534 Q10884', 'rock': 'Q631305 Q954501 Q1404150 Q55818 Q372934',
    'cemetery': 'Q39614 Q91312 Q381885', 'library': 'Q7075', 'mine': 'Q820477 Q188040', 'ship': 'Q11446 Q852190',
    'art': 'Q860861 Q838948 Q20437094 Q219423 Q130478367 Q14915208 Q483453', 'ruins': 'Q42195 Q42661374 Q109607 Q474 Q839954',
    'street': 'Q79007 Q12511 Q44377 Q12284', 'nature': 'Q39816 Q54050 Q39594 Q4421 Q8514 Q34763 Q179049 Q473972 Q23790 Q372363 Q124714 Q271669',
    'monument': 'Q35112127 Q5773747 Q210272 Q1329623 Q12323 Q3950 Q811979 Q41176',
}
DEHORS = ('Q1307276 Q16917 Q64578911 Q210999 Q40357 Q245016 Q18691599 Q695850 Q1248784 Q55488 Q928830 Q4830453 Q43229 Q163740 Q27686 Q11707 Q187456 Q212198 Q213441 '
          'Q1021645 Q13402009 Q11755880 Q486972 Q34442x Q83405 Q31855 Q483242 Q575759 Q133215 Q53536964 Q3914 Q16970x Q1497364 Q655686 Q35054 Q188913 Q57831x '
          'Q3199915 Q152081 Q153813').replace('Q34442x ', '').replace('Q16970x ', '').replace('Q57831x ', '')
# Un nom ou une description qui parle de cela n'a rien à faire dans une page d'idées.
SOMBRE = re.compile(r'massacre|génocide|genocide|suicide|meurtr|murder|esclav|slave|camp de concentration|concentration camp|extermination|prison|tortur|exécution|execution|crash|accident|'
                    r'attentat|fusillade|shooting|orphelinat|asylum|asile|sanatorium|maison close|brothel|sexe|erotic|érotique|penis|phall|bordel|plantation|crematori|crémato', re.I)
BRUT = ('SELECT ?i ?n ?p ?img ?t ?cc WHERE { ?i wdt:P7772 ?x ; wdt:P625 ?p ; wdt:P18 ?img ; wikibase:sitelinks ?n . OPTIONAL { ?i wdt:P31 ?t } '
        'OPTIONAL { ?i wdt:P17 ?c . ?c wdt:P297 ?cc } FILTER NOT EXISTS { ?i wdt:P576 ?g } }')


def subclasses(roots):
    return {short(r['t']) for r in ask('SELECT DISTINCT ?t WHERE { VALUES ?r { %s } ?t wdt:P279* ?r }' % ' '.join('wd:' + q for q in roots.split()))}


def main():
    COLLECTION = {short(r['i']) for r in ask('SELECT ?i WHERE { ?i wdt:P7772 ?x ; wdt:P195 ?c }')}
    known = lieux.natures()
    more = {}
    for kind, roots in EN_PLUS.items():
        for nature in subclasses(roots) if kind != 'monument' else set(roots.split()):
            more.setdefault(nature, kind)
    out = subclasses(DEHORS) - set(known)
    items, natures, lands = {}, defaultdict(set), defaultdict(set)
    for r in ask(BRUT):
        q = short(r['i'])
        if not r['p'].startswith('Point('):
            continue
        lon, lat = map(float, r['p'][6:-1].split())
        items.setdefault(q, {'n': int(r['n']), 'lat': round(lat, 4), 'lon': round(lon, 4), 'img': urllib.parse.unquote(r['img'].rsplit('/', 1)[-1]).replace('_', ' ')})
        if 't' in r:
            natures[q].add(short(r['t']))
        if 'cc' in r:
            lands[q].add(r['cc'])
    rank = {k: i for i, k in enumerate([*lieux.GENRES, *EN_PLUS])}
    kept = {}
    for q, p in items.items():
        mine = natures[q]
        if mine & out:
            continue
        kinds = {known.get(t) or more.get(t) for t in mine} - {None}
        # « monument » est très large : tout autre genre dit mieux ce que c'est.
        kinds = kinds - {'monument'} or kinds
        if kinds:
            kept[q] = {**p, 'k': min(kinds, key=rank.get), 'cc': sorted(lands[q])}
    # Une œuvre rangée dans une collection se voit dans son musée, qui a sa propre fiche ; le géant de Cerne Abbas n'est pas pour tous les âges.
    for q in [q for q in kept if q in COLLECTION or q in lieux.FERMES or q == 'Q1055469']:
        del kept[q]
    ids = sorted(kept)
    for start in range(0, len(ids), 400):
        for r in ask('SELECT ?i ?d WHERE { VALUES ?i { %s } ?i schema:description ?d . FILTER(LANG(?d) = "fr") }' % ' '.join('wd:' + q for q in ids[start:start + 400])) or []:
            kept[short(r['i'])]['d'] = r['d']
    for q in [q for q in ids if SOMBRE.search(kept[q].get('d', ''))]:
        del kept[q]
    (lieux.CACHE / 'insolites.json').write_text(json.dumps(kept, ensure_ascii=False), encoding='utf-8')
    print(len(items), 'fiches,', len(kept), 'gardées,', sum('d' in p for p in kept.values()), 'avec une phrase', Counter(p['k'] for p in kept.values()).most_common())


if __name__ == '__main__':
    main()
