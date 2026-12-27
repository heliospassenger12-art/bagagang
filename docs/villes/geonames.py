#!/usr/bin/env python3
"""
Villes du monde depuis les fichiers publics de GeoNames (CC BY 4.0) : au moins les cent plus grandes de chaque pays, quand il y en a cent.
    GEONAMES=<dossier des téléchargements> VILLES_CACHE=… python3 -Iu docs/villes/geonames.py
Télécharge ce qui manque, puis écrit geonames.json, etats.json, fuseaux.json et francais.json (lus par villes.py), fiches.json (fiche Wikidata de
chaque ville) et autres-noms.json (en combien d'écritures on la nomme : une ville connue en a beaucoup). Population, point et fuseau : ceux du fichier.
"""
import json
import os
import subprocess
import zipfile
from collections import defaultdict
from pathlib import Path

CACHE = Path(os.environ.get('VILLES_CACHE', '/tmp/villes-cache'))
FILES = Path(os.environ.get('GEONAMES', '/tmp/geonames'))
SITE = 'https://download.geonames.org/export/dump/'
WANTED = 100
MARGIN = 12  # villes.py en écarte quelques-unes (doublons, points hors du pays).
# Ni quartier (PPLX), ni lieu détruit, abandonné ou historique, ni ferme, ni campement.
TOWN = {'PPL', 'PPLA', 'PPLA2', 'PPLA3', 'PPLA4', 'PPLA5', 'PPLC', 'PPLG', 'PPLS', 'PPLL', 'STLMT'}
SEAT = {'PPLC': 0, 'PPLA': 1, 'PPLA2': 2, 'PPLA3': 3, 'PPLA4': 4}


def fetch(name):
    path = FILES / name
    if not path.exists():
        FILES.mkdir(parents=True, exist_ok=True)
        subprocess.run(['curl', '-sSf', '-m', '600', '-o', str(path), SITE + name], check=True)
    return path


def lines(name):
    path = fetch(name)
    if name.endswith('.zip'):
        with zipfile.ZipFile(path) as archive, archive.open(name.replace('.zip', '.txt')) as file:
            for line in file:
                yield line.decode('utf-8').rstrip('\n').split('\t')
    else:
        for line in path.read_text(encoding='utf-8').splitlines():
            yield line.split('\t')


def main():
    towns, small = defaultdict(list), defaultdict(list)
    zone, spelled = {}, {}
    def row(f):
        zone[f[0]] = f[17]
        spelled[f[0]] = len(f[3].split(','))
        return [int(f[0]), f[1], f[8], f[10], int(f[14] or 0), float(f[4]), float(f[5]), f[7]]
    for f in lines('cities500.zip'):
        if f[7] in TOWN:
            (towns if int(f[14] or 0) >= 1000 or f[7] == 'PPLC' else small)[f[8]].append(row(f))
    for country in sorted(set(towns) | set(small)):
        if len(towns[country]) < WANTED + MARGIN:
            towns[country] += small[country]
        if len(towns[country]) < WANTED + MARGIN:
            # Le fichier complet du pays : les plus peuplées, puis les chefs-lieux, puis celles que l'on nomme en plus de langues.
            seen = {r[0] for r in towns[country]}
            more = [f for f in lines(f'{country}.zip') if f[6] == 'P' and f[7] in TOWN and int(f[0]) not in seen]
            more.sort(key=lambda f: (-int(f[14] or 0), SEAT.get(f[7], 9), -len(f[3].split(',')), f[1]))
            towns[country] += [row(f) for f in more[:WANTED + MARGIN - len(towns[country])]]
    rows = [r for group in towns.values() for r in group]
    states = {f[3]: f[0] for f in lines('admin1CodesASCII.txt')}
    state_name = {f[0]: f[1] for f in lines('admin1CodesASCII.txt')}
    ids = {str(r[0]) for r in rows} | set(states)
    french, sheets = {}, {}
    for f in lines('alternateNamesV2.zip'):
        # identifiant, lieu, langue, nom, préféré, court, familier, ancien
        if f[2] == 'wkdt' and f[1] in ids and f[3].startswith('Q'):
            sheets[f[1]] = f[3]
        if f[2] == 'fr' and f[1] in ids and not (f[6:7] == ['1'] or f[7:8] == ['1']):
            rank = (f[4:5] == ['1'], f[5:6] != ['1'])
            if f[1] not in french or rank > french[f[1]][0]:
                french[f[1]] = (rank, f[3])
    for gid, code in states.items():
        if gid in french:
            state_name[code] = french[gid][1]
    write = lambda name, value: (CACHE / name).write_text(json.dumps(value, ensure_ascii=False), encoding='utf-8')
    write('geonames.json', rows)
    write('fuseaux.json', {str(r[0]): zone[str(r[0])] for r in rows})
    write('autres-noms.json', spelled)
    write('fiches.json', {gid: item for gid, item in sheets.items() if gid not in states})
    write('etats.json', {code.replace('.', '-', 1): name for code, name in state_name.items()})
    write('francais.json', {gid: name for gid, (_, name) in french.items() if gid not in states})
    print(len(rows), 'villes,', len(towns), 'pays,', sum(1 for g in towns.values() if len(g) >= WANTED), 'avec au moins', WANTED, flush=True)
    print('moins :', ' '.join(f'{c}{len(g)}' for c, g in sorted(towns.items(), key=lambda i: len(i[1])) if len(g) < WANTED), flush=True)


if __name__ == '__main__':
    main()
