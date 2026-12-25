#!/usr/bin/env python3
"""
Écrit src/data/catalog/tops.ts (« Les tops ») à partir des relevés déjà faits, SANS réseau :
  - docs/plages/liste.json : les 100 plages validées (picked = 1), avec les 3 échanges d'ECHANGES ;
  - docs/tops/releves/plage-*.json : toutes les plages d'un pays, avec leur région (relever.py) ;
  - docs/parcs/releve.json : les parcs célèbres d'Europe.
    python3 -I docs/tops/gen.py
"""
import json
import math
import re
import unicodedata
from pathlib import Path

HERE = Path(__file__).resolve().parent
DOCS = HERE.parent
OUT = DOCS.parent / 'src' / 'data' / 'catalog' / 'tops.ts'
MAX = 100
# Les 3 échanges validés avec la liste (25/12/2026) : accès interdit, fermée, homonyme moins connue.
ECHANGES = {'Spiaggia Rosa': 'Ses Illetes', 'Navagio': 'Plage des Lapins', 'Traigh Mhòr': 'Rhossili Bay'}

# Deux départements dont la fiche ne remonte plus jusqu'à la région.
REGIONS = {'Bouches-du-Rhône': "Provence-Alpes-Côte d'Azur", 'Pyrénées-Atlantiques': 'Nouvelle-Aquitaine'}
# Terres sans habitants ni tourisme libre (Kerguelen, Crozet…).
REGIONS_ECARTEES = {'Terres australes et antarctiques françaises'}
# Fiches relues et retirées, avec la raison.
ECARTES = {
    'Q757273': 'Utah Beach : plage du Débarquement, lieu de mémoire (comme Omaha, retirée de la liste validée)',
    'Q102282282': "nom de photo, double de l'Anse de Grande Saline",
    'Q33329935': 'nom mal écrit sur la fiche',
}
# Mots qui ne distinguent pas une plage d'une autre.
COMMON = {'plage', 'plages', 'de', 'du', 'des', 'la', 'le', 'les', 'l', 'd', 'a', 'et', 'beach', 'anse', 'the', 'at', 'on', 'of'}


def load(path):
    return json.loads(path.read_text(encoding='utf-8'))


def article(row):
    if row.get('article'):
        return row['article']
    for lang in ('fr', 'en'):
        title = row.get('article_' + lang) or row.get(lang)
        if title:
            return f'{lang}:{title}'
    return ''


def validated():
    data = load(DOCS / 'plages' / 'liste.json')
    def one(rows, name):
        found = [r for r in rows if r['nom'].lower().startswith(name.lower())]
        if len(found) != 1:
            raise SystemExit(f'échange « {name} » : {len(found)} plages trouvées')
        return found[0]
    rows = list(data['plages'])
    for old, new in ECHANGES.items():
        rows[rows.index(one(rows, old))] = one(data['reserve'], new)
    return rows


def code_of(row, codes):
    # Une plage polonaise porte aussi ses anciens pays : le premier est l'actuel. Roccapina n'en a pas sur sa fiche.
    if row['qid'] == 'Q3437442':
        return 'FR'
    return codes[row['pays'].split(',')[0]]


def words(name):
    plain = unicodedata.normalize('NFD', name.split('(')[0].lower())
    plain = re.sub(r'[^a-z0-9 ]', ' ', ''.join(c for c in plain if not unicodedata.combining(c)))
    return {w for w in plain.split() if w not in COMMON}


def km(a, b):
    lat = math.radians((a['lat'] + b['lat']) / 2)
    return 111.2 * math.hypot(a['lat'] - b['lat'], (a['lon'] - b['lon']) * math.cos(lat))


def same(a, b):
    """Deux fiches pour une même plage : à moins de 3 km, et les mots de l'une sont tous dans l'autre."""
    one, two = words(a['nom']), words(b['nom'])
    return km(a, b) < 3 and bool(one) and bool(two) and (one <= two or two <= one)


def region_near(row, located):
    """Fiche sans région : celle des 3 plages situées les plus proches, si elles sont à moins de 40 km et toutes d'accord."""
    near = sorted((km(row, other), other['region_nom']) for other in located if other['pays'] == row['pays'])[:3]
    found = {region for distance, region in near if distance < 40}
    return found.pop() if len(near) == 3 and near[2][0] < 40 and len(found) == 1 else ''


def main():
    # Code des pays : les noms de src/data/destinations.ts.
    text = (DOCS.parent / 'src' / 'data' / 'destinations.ts').read_text(encoding='utf-8')
    codes = {name: code for code, name in re.findall(r"^  ([A-Z]{2}): \{ name: '([^']+)'", text, re.M)}
    codes['îles Féroé'] = codes['Îles Féroé']

    survey, dropped = [], []
    for path in sorted((HERE / 'releves').glob('plage-*.json')):
        for row in load(path)['lieux']:
            row['region_nom'] = REGIONS.get(row['region_nom'], row['region_nom'])
            if row['qid'] in ECARTES or row['region_nom'] in REGIONS_ECARTEES:
                dropped.append(row['nom'])
                continue
            survey.append(row)
    located = [row for row in survey if row['region_nom']]
    deduced = 0
    for row in survey:
        if not row['region_nom']:
            row['region_nom'] = region_near(row, located)
            deduced += bool(row['region_nom'])

    beaches, seen, twins = [], [], 0
    for row in validated():
        row['pays'] = code_of(row, codes)
        more = next((r for r in survey if r['qid'] == row['qid']), None) or next((r for r in survey if same(r, row)), {})
        region = more.get('region_nom') or region_near(row, located)
        beaches.append([row['qid'], row['nom'], more.get('commune') or '', row['pays'], region, round(row['lat'], 4),
                        round(row['lon'], 4), row['liens'], int(bool(row.get('image'))), article(row), 1])
        seen.append(row)
    kept = {}
    for row in survey:  # déjà rangées par notoriété
        if any(row['qid'] == other['qid'] or (row['pays'] == other['pays'] and same(row, other)) for other in seen):
            twins += 1
            continue
        key = (row['pays'], row['region_nom'])
        if kept.get(key, 0) >= MAX:
            continue
        kept[key] = kept.get(key, 0) + 1
        seen.append(row)
        beaches.append([row['qid'], row['nom'], row['commune'] or '', row['pays'], row['region_nom'] or '', round(row['lat'], 4),
                        round(row['lon'], 4), row['liens'], int(bool(row['image'])), article(row), 0])
    print(len(dropped), 'écartées,', twins, 'doublons,', deduced, 'régions déduites du point GPS,',
          sum(1 for b in beaches if b[3] == 'FR' and not b[4]), 'sans région en France')
    parks = [[p['id'], p['name'], '', p['country'], '', round(p['lat'], 4), round(p['lon'], 4), p['langs'], int(bool(p.get('image'))),
              f"fr:{p['wikipedia']}" if p.get('wikipedia') else '', 0] for p in load(DOCS / 'parcs' / 'releve.json')['détail_gardés']]

    def block(name, rows):
        rows = sorted(rows, key=lambda r: (r[3], r[4], -r[7], r[1], r[0]))
        lines = ',\n'.join('  ' + json.dumps(r, ensure_ascii=False, separators=(',', ':')) for r in rows)
        return f'// prettier-ignore\nexport const {name}: readonly TopRow[] = [\n{lines},\n];\n'

    OUT.write_text('// GÉNÉRÉ par docs/tops/gen.py depuis Wikidata (CC0) — ne pas modifier à la main.\n'
                   '// Une ligne = fiche Wikidata, nom, commune, pays, région, latitude, longitude, notoriété, photo (1 = oui),\n'
                   "// article Wikipédia, choisi pour le top d'Europe. Voir src/domain/tops.ts.\n"
                   "import type { TopRow } from '@/domain/tops';\n\n"
                   + block('TOP_BEACHES', beaches) + '\n' + block('TOP_PARKS', parks), encoding='utf-8')
    print(len(beaches), 'plages,', len(parks), 'parcs,', OUT.stat().st_size // 1024, 'Ko')


if __name__ == '__main__':
    main()
