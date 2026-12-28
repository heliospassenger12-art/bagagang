#!/usr/bin/env python3
"""
Les plus grandes villes de chaque pays (cent au moins quand il y en a cent), et les vingt que l'on dessine : cache/grandes.json.
    VILLES_CACHE=… python3 -Iu docs/villes/grandes.py
Lit villes.json (villes.py) et demande à Wikidata (CC0) la nature et les habitants des soixante premières : un quartier (Brooklyn, Anderlecht…)
n'est pas une ville, et un nombre d'habitants très exagéré est remplacé par celui de Wikidata.
"""
import importlib.util
import json
import math
import unicodedata
from collections import defaultdict
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path

HERE = Path(__file__).resolve().parent
spec = importlib.util.spec_from_file_location('lieux', HERE / 'lieux.py')
lieux = importlib.util.module_from_spec(spec)
spec.loader.exec_module(lieux)
CACHE, ask = lieux.CACHE, lieux.ask
KEEP, LEAST, DRAWN = 120, 100, 20
# Quartiers, arrondissements, « townships » : une partie d'une autre ville quand une bien plus grande est à côté.
PARTS = {'Q123705', 'Q4286337', 'Q2983893', 'Q408804', 'Q2755753', 'Q2597772', 'Q20871353', 'Q3032114', 'Q1147395', 'Q519630', 'Q188509', 'Q149621',
         'Q104527265', 'Q2327515', 'Q42723927', 'Q15642599', 'Q3394564', 'Q26907711', 'Q21507948', 'Q738570',
         'Q705296', 'Q253019', 'Q674950', 'Q5283513', 'Q139893101'}
# Relus à la main : partie d'une autre ville, que leur fiche ne dit pas.
REJECTED = {'5110266', '13118447', '12042052', '12047416', '8057551', '12047417', '1880463', '1880586', '1880574', '3173529', '3183539'}  # Bronx ; banlieues neuves d'Abou Dabi et de Fujaïrah ; Singapour ; Mestre (Venise) ; Acilia (Rome)
OVERSEAS = {'Guadeloupe': 'GP', 'Martinique': 'MQ', 'Guyane': 'GF', 'La Réunion': 'RE', 'Mayotte': 'YT'}


def km(a, b):
    return math.hypot((a[0] - b[0]) * 111, (a[1] - b[1]) * 111 * math.cos(math.radians(a[0])))


def plain(text):
    return ''.join(c for c in unicodedata.normalize('NFD', text.lower()) if c.isalnum() and not '\u0300' <= c <= '\u036f')


def saved(name, wanted, query, spell, read, size=350):
    """Une réponse gardée par identifiant : relancer ne redemande que ce qui manque."""
    path = CACHE / name
    known = json.loads(path.read_text(encoding='utf-8')) if path.exists() else {}
    todo = sorted(set(wanted) - set(known))
    with ThreadPoolExecutor(2) as pool:
        chunks = [todo[k:k + size] for k in range(0, len(todo), size)]
        for chunk, rows in zip(chunks, pool.map(lambda c: ask(query % ' '.join(map(spell, c))), chunks)):
            if rows is not None:
                known.update({key: [] for key in chunk})  # demandé, rien trouvé
                for r in rows:
                    read(known, r)
                path.write_text(json.dumps(known), encoding='utf-8')
    return known


def main():
    by = defaultdict(list)
    for text, country, region, lat, lon, pop, code in json.loads((CACHE / 'villes.json').read_text(encoding='utf-8')):
        by[OVERSEAS.get(region, country) if country == 'FR' else country].append({'t': text, 'r': region, 'p': (lat, lon), 'n': pop, 'g': code})
    for rows in by.values():
        rows.sort(key=lambda r: -r['n'])
    first = [r['g'] for country, rows in by.items() if country != 'FR' and country not in OVERSEAS.values() for r in rows[:60]]
    # La fiche de chaque ville : celle que donne GeoNames, sinon la plus connue des fiches qui citent ce lieu de GeoNames.
    sheet = json.loads((CACHE / 'fiches.json').read_text(encoding='utf-8'))
    cited = saved('fiches-citees.json', [g for g in first if g not in sheet], 'SELECT ?g ?i ?n WHERE { VALUES ?g { %s } ?i wdt:P1566 ?g ; wikibase:sitelinks ?n }',
                  lambda key: f'"{key}"', lambda known, r: known[r['g']].append([int(r['n']), r['i'].split('/')[-1]]))
    for gid, found in cited.items():
        if found:
            sheet.setdefault(gid, max(found)[1])
    facts = saved('fiches-villes.json', {sheet[g] for g in first if g in sheet},
                  'SELECT ?i ?n ?t ?p WHERE { VALUES ?i { %s } ?i wikibase:sitelinks ?n . OPTIONAL { ?i wdt:P31 ?t } OPTIONAL { ?i wdt:P1082 ?p } }',
                  lambda key: f'wd:{key}', lambda known, r: known[r['i'].split('/')[-1]].append([int(r['n']), (r.get('t') or '').split('/')[-1], float(r.get('p') or 0)]))
    spelled = json.loads((CACHE / 'autres-noms.json').read_text(encoding='utf-8'))
    out, dropped, fixed = {}, defaultdict(list), []
    for country, rows in sorted(by.items()):
        for r in rows[:70]:
            seen = facts.get(sheet.get(r['g'], ''), [])
            r['s'] = max((x[0] for x in seen), default=0)
            r['k'] = {x[1] for x in seen}
            told = max((x[2] for x in seen), default=0)
            # Une ville que l'on nomme en vingt écritures est bien celle que l'on croit ; sinon, un nombre énorme est souvent celui du district.
            r['known'] = spelled.get(r['g'], 0) >= 20
            if country != 'FR' and r['n'] >= 100_000 and not r['known']:
                if told and r['n'] > 3 * told:
                    fixed.append((country, r['t'], r['n'], int(told)))
                    r['n'] = int(told)
                elif not told and r['s'] < 12:
                    fixed.append((country, r['t'], r['n'], 0))
                    r['n'] = 20_000
        rows.sort(key=lambda r: -r['n'])
        kept, drawn, spare = [], [], []
        for r in rows:
            if r['g'] in REJECTED:
                continue
            near = [k for k in kept if km(k['p'], r['p']) < 25]
            if any(plain(k['t']) == plain(r['t']) for k in near) and country != 'FR':
                continue
            if any(km(k['p'], r['p']) < 2 and k['n'] > 2 * r['n'] for k in near) and country != 'FR':
                spare.append(r)
                continue
            if r.get('k', set()) & PARTS and (r['s'] >= 40 or not r['known']) and any(k['n'] >= 3 * r['n'] and km(k['p'], r['p']) < 18 for k in near):
                dropped[country].append(r['t'])
                spare.append(r)
                continue
            kept.append(r)
            if len(drawn) < DRAWN and not any(k['n'] >= 3 * r['n'] and km(k['p'], r['p']) < 15 for k in near):
                drawn.append(r)
            if len(kept) >= KEEP and len(drawn) >= DRAWN:
                break
        # Petit pays : ses quartiers complètent la liste, après ses villes, plutôt que de s'arrêter avant cent.
        kept += spare[:max(0, LEAST - len(kept))]
        out[country] = {'villes': [[r['t'], r['r'], *r['p'], r['n'], r['g']] for r in kept[:KEEP]], 'dessins': [r['g'] for r in drawn]}
    (CACHE / 'grandes.json').write_text(json.dumps(out, ensure_ascii=False), encoding='utf-8')
    print(len(out), 'pays,', sum(len(v['villes']) for v in out.values()), 'villes,', sum(len(v['dessins']) for v in out.values()), 'à dessiner')
    print('habitants corrigés :', len(fixed), sorted(fixed, key=lambda f: -f[2])[:25])
    print('quartiers :', sum(map(len, dropped.values())), {c: v[:8] for c, v in dropped.items() if len(v) > 3})


if __name__ == '__main__':
    main()
