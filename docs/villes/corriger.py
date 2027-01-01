#!/usr/bin/env python3
"""
Repasse nos corrections écrites à la main sur les listes DÉJÀ fabriquées (sans réseau ; le refaire ne change rien) :
    python3 -I docs/villes/corriger.py
1. les noms de `connus.json` (« noms ») : un nom vandalisé sur Wikidata était corrigé autour des villes, pas dans « Les tops » ni par pays ;
2. les lieux écartés (« ecartes ») ;
3. les territoires lointains rangés sous le pays d'Europe dont ils dépendent : Montserrat n'est pas une île d'Europe ;
4. `src/data/catalog/twinFame.ts` : la notoriété relevée des lieux écrits à la main (Colisée, Prado…), pour qu'un stade ne passe pas devant.
"""
import json
import re
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent.parent
TOPS = ROOT / 'src/data/catalog/tops'
KNOWN = json.loads((ROOT / 'docs/villes/connus.json').read_text(encoding='utf-8'))
NAMES, OUT = KNOWN['noms'], set(KNOWN['ecartes'])
ATLAS = json.loads(re.search(r'countries: (\{.*?\}),\n', (TOPS / 'atlas.ts').read_text(encoding='utf-8'))[1])
dump = lambda value: json.dumps(value, ensure_ascii=False, separators=(',', ':'))

# Territoire : (pays qui l'administre, sud, nord, ouest, est). Le premier qui contient le point gagne.
FAR = [
    ('MS', 'GB', 16.6, 16.9, -62.3, -62.1), ('AI', 'GB', 18.1, 18.7, -63.6, -62.8), ('VG', 'GB', 18.2, 18.8, -64.9, -64.2), ('TC', 'GB', 21, 22.1, -72.6, -71),
    ('KY', 'GB', 19.1, 19.9, -81.6, -79.6), ('BM', 'GB', 32.1, 32.5, -65, -64.5), ('FK', 'GB', -53, -50.5, -62, -57), ('GS', 'GB', -60.5, -53.1, -43, -25),
    ('SH', 'GB', -41, -7, -15, -5), ('PN', 'GB', -26, -23, -131, -124), ('IO', 'GB', -8, -5, 71, 73), ('CW', 'NL', 11.9, 12.5, -69.3, -68.6),
    ('AW', 'NL', 12.3, 12.7, -70.2, -69.8), ('SX', 'NL', 18, 18.07, -63.15, -63), ('GL', 'DK', 59, 84, -74, -10), ('BV', 'NO', -55, -54, 3, 4),
    ('FR:La Réunion', 'FR', -21.5, -20.8, 55.1, 55.9), ('FR:Guyane', 'FR', 2, 6, -54.7, -51.5), ('FR:Guadeloupe', 'FR', 15.8, 16.6, -61.9, -61),
]


def area(code, lat, lon):
    for new, owner, south, north, west, east in FAR:
        if code[:2] == owner and not (owner == 'FR' and code != 'FR') and south <= lat <= north and west <= lon <= east:
            return new if new[:2] in ATLAS else ''
    return code


def tops():
    named = gone = moved = 0
    for path in (TOPS / 'rows').glob('*.ts'):
        lines = []
        text = path.read_text(encoding='utf-8')
        for line in text.split('\n'):
            if line.startswith('  ["Q'):
                row = json.loads(line.strip().rstrip(','))
                if row[0] in OUT:
                    gone += 1
                    continue
                if NAMES.get(row[0], row[1]) != row[1]:
                    row[1], named = NAMES[row[0]], named + 1
                where = '|'.join(dict.fromkeys(area(one, row[4], row[5]) for one in row[3].split('|')))
                if where != row[3]:
                    row[3], moved = where, moved + 1
                    row[2] = '' if row[2] in ("territoire britannique d'outre-mer", 'Royaume des Pays-Bas', 'France') else row[2]
                line = f'  {dump(row)},'
            lines.append(line)
        new = '\n'.join(lines)
        if new != text:
            path.write_text(new, encoding='utf-8')
    for path in (TOPS / 'around').glob('*.ts'):
        text = path.read_text(encoding='utf-8')
        lines = []
        for line in text.split('\n'):
            if re.match(r'  \["\w+","Q', line):
                row = json.loads(line.strip().rstrip(','))
                if row[1] in OUT:
                    continue
                row[2] = NAMES.get(row[1], row[2])
                line = f'  {dump(row)},'
            lines.append(line)
        new = '\n'.join(lines)
        if new != text:
            path.write_text(new, encoding='utf-8')
    return f'{named} noms, {gone} écartés, {moved} territoires dans les tops'


def sheets():
    """public/lieux (lignes) et public/pays (« lieux », « insolites »)."""
    named = gone = 0
    for path in [*(ROOT / 'public/lieux').glob('*.json'), *(ROOT / 'public/pays').glob('??.json')]:
        page = json.loads(path.read_text(encoding='utf-8'))
        lists = {'': page} if isinstance(page, list) else {key: page[key] for key in ('lieux', 'insolites')}
        changed = False
        for key, rows in lists.items():
            left = [row for row in rows if row[1] not in OUT]
            gone += len(rows) - len(left)
            changed |= len(rows) != len(left)
            for row in left:
                if NAMES.get(row[1], row[2]) != row[2]:
                    row[2], named, changed = NAMES[row[1]], named + 1, True
            if key:
                page[key] = left
            else:
                page = left
        if changed:
            path.write_text(dump(page), encoding='utf-8')
    return f'{named} noms, {gone} écartés autour des villes et par pays'


def floors():
    """Planchers de `docs/popularite/planchers.json` : dans les guides des villes et autour des villes."""
    least = {q: value[0] for q, value in json.loads((ROOT / 'docs/popularite/planchers.json').read_text(encoding='utf-8'))['planchers'].items()}
    path, raised = ROOT / 'src/data/catalog/generated.ts', 0
    lines = path.read_text(encoding='utf-8').split('\n')
    for index, line in enumerate(lines):
        found = re.match(r"\s*p\('(Q\d+)'.*?, (\d+)\),$", line)
        if found and int(found[2]) < least.get(found[1], 0):
            lines[index], raised = f'{line[:found.start(2)]}{least[found[1]]}),', raised + 1
    path.write_text('\n'.join(lines), encoding='utf-8')
    for path in (ROOT / 'public/lieux').glob('*.json'):
        rows = json.loads(path.read_text(encoding='utf-8'))
        low = [row for row in rows if row[5] < least.get(row[1], 0)]
        for row in low:
            row[5] = least[row[1]]
        if low:
            rows.sort(key=lambda row: -row[5])
            path.write_text(dump(rows), encoding='utf-8')
            raised += len(low)
    return f'{raised} notoriétés relevées'


def fame():
    twins = dict(re.findall(r"^\s*'?([\w-]+)'?: '(Q\d+)',", (ROOT / 'src/data/catalog/twins.ts').read_text(encoding='utf-8'), re.M))
    wanted, found = set(twins.values()), {}
    for path in (ROOT / 'public/lieux').glob('*.json'):
        for row in json.loads(path.read_text(encoding='utf-8')):
            if row[1] in wanted:
                found[row[1]] = max(found.get(row[1], 0), row[5])
    rows = [f"  '{key}': {found[q]}," for key, q in twins.items() if q in found]
    (ROOT / 'src/data/catalog/twinFame.ts').write_text(
        '/** GÉNÉRÉ par docs/villes/corriger.py : notoriété relevée (Wikipédia) des lieux écrits à la main. Ne pas modifier. */\n'
        'export const TWIN_FAME: Readonly<Record<string, number>> = {\n' + '\n'.join(rows) + '\n};\n', encoding='utf-8')
    return f'{len(rows)} notoriétés sur {len(twins)}'


if __name__ == '__main__':
    print(tops(), sheets(), floors(), fame(), sep='\n')
