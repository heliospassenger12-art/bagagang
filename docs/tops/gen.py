#!/usr/bin/env python3
"""
Écrit src/data/catalog/tops.ts (« Les tops ») à partir des relevés déjà faits, SANS réseau :
  - docs/plages/liste.json : les 100 plages validées (picked = 1), avec les 3 échanges d'ECHANGES ;
  - docs/randonnees/liste.json : les 100 randonnées validées, avec les 4 échanges d'ECHANGES_RANDO ;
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
# Les 4 échanges de la page des randonnées, validée le 25/12/2026 : pays en guerre, traversées trop longues ou peu parlantes.
ECHANGES_RANDO = {'Hoverla': 'GR 34', 'Sentier européen E4': 'Sentier Blanc-Martel', 'Sentier européen E5': 'Sentiero Azzurro',
                  'Nordkalottleden': 'Chemin de Stevenson'}

# Divisions dont la fiche ne remonte plus jusqu'à la région.
REGIONS = {'Bouches-du-Rhône': "Provence-Alpes-Côte d'Azur", 'Pyrénées-Atlantiques': 'Nouvelle-Aquitaine', 'Lorraine': 'Grand Est',
           'province de Madrid': 'communauté de Madrid', 'province de Burgos': 'Castille-et-León'}
# Terres sans habitants ni tourisme libre (Kerguelen, Crozet…).
REGIONS_ECARTEES = {'Terres australes et antarctiques françaises'}
# Fiches relues et retirées, avec la raison.
ECARTES = {
    'Q1049423': 'fort, ancien aquarium (Castle Clinton)', 'Q1420895': 'circuit de course (Motegi)', 'Q787902': 'projet immobilier (Dubaïland)',
    'Q4345340': 'jamais ouvert, zone interdite (Prypiat)', 'Q5934961': 'chemin rituel, pas une randonnée (Wiricuta)', 'Q4992991': 'hôtel (Hedonism)',
    'Q757273': 'Utah Beach : plage du Débarquement, lieu de mémoire (comme Omaha, retirée de la liste validée)',
    'Q102282282': "nom de photo, double de l'Anse de Grande Saline",
    'Q33329935': 'nom mal écrit sur la fiche',
}
# Mots qui ne distinguent pas une plage d'une autre.
COMMON = {'plage', 'plages', 'de', 'du', 'des', 'la', 'le', 'les', 'l', 'd', 'a', 'et', 'beach', 'anse', 'the', 'at', 'on', 'of'}

# Mots qui trahissent une fiche qui n'est pas un lieu où l'on va.
NOMS_ECARTES = re.compile(r'naturist|nudist|^liste? |^salar |sept divinités|shichifuku', re.I)
# Libellés Wikidata maladroits.
NOMS = {'Q468540': 'Ipanema', 'Q5601': 'Presqu’île de la Vistule'}
NATURES_ECARTEES = {
    'Q847935',  # plage naturiste (la fiche seule le dit : mieux vaut ne pas surprendre une famille)
    'Q590490', 'Q935277',  # nom de code du Débarquement, désert de sel
    'Q19860854', 'Q55097243', 'Q15893266', 'Q64728694', 'Q21514702',  # détruit, dissous, disparu, jamais construit
    'Q259037', 'Q1808937', 'Q13930359', 'Q11483816',  # fêtes foraines et festivals : pas un lieu ouvert toute l'année
    'Q10354147', 'Q21483980', 'Q47008262', 'Q732577', 'Q1754598',  # procession, chapelles, monuments, publication, ski de fond
    'Q134986972', 'Q135237002',  # petits circuits de temples en ville
    'Q29441699', 'Q93465891', 'Q93465857', 'Q29428439', 'Q93469064', 'Q29441572', 'Q135236672', 'Q29430681', 'Q135236653',  # listes de temples
}
CONTINENTS = {'Europe': 'EU', 'Afrique': 'AF', 'Asie': 'AS', 'Amérique du Nord': 'NA', 'Amérique du Sud': 'SA', 'Océanie': 'OC',
              'Océanie insulaire': 'OC', 'Océanie (écozone)': 'OC'}
# Pays à cheval sur deux continents, ou sans continent sur leur fiche : un seul choix, celui des autres listes de l'app.
PAYS_CONTINENT = {'CY': 'EU', 'RU': 'EU', 'TR': 'EU', 'KZ': 'AS', 'AX': 'EU', 'CQ': 'EU'}
# Codes d'États disparus.
PAYS_ECARTES = {'SU', 'DD', 'YU', 'AN', 'PC', 'TF', 'AQ'}
# Noms trop longs, ou les deux moitiés de l'île de Saint-Martin.
NOMS_PAYS = {'CN': 'Chine', 'PS': 'Palestine', 'SX': 'Saint-Martin (Pays-Bas)', 'MF': 'Saint-Martin (France)'}
# Outre-mer noté comme un pays à part sur certaines fiches : une région de la France, comme ailleurs dans l'app.
FRANCE = {'GP': 'Guadeloupe', 'MQ': 'Martinique', 'RE': 'La Réunion', 'YT': 'Mayotte', 'GF': 'Guyane', 'NC': 'Nouvelle-Calédonie',
          'PF': 'Polynésie française', 'BL': 'Saint-Barthélemy', 'MF': 'Saint-Martin', 'PM': 'Saint-Pierre-et-Miquelon', 'WF': 'Wallis-et-Futuna'}
# Terres lointaines : elles comptent dans le top de leur pays, et dans celui de leur vrai continent.
OUTRE_MER = {
    'FR:Guadeloupe': 'NA', 'FR:Martinique': 'NA', 'FR:Saint-Barthélemy': 'NA', 'FR:Saint-Martin': 'NA', 'FR:Saint-Pierre-et-Miquelon': 'NA',
    'FR:Guyane': 'SA', 'FR:La Réunion': 'AF', 'FR:Mayotte': 'AF', 'FR:Nouvelle-Calédonie': 'OC', 'FR:Polynésie française': 'OC',
    'FR:Wallis-et-Futuna': 'OC', 'NL:Aruba': 'SA', 'NL:Curaçao': 'SA', 'NL:Bonaire': 'SA', 'NL:Saba': 'NA', 'NL:Saint-Martin': 'NA',
    'US:Hawaï': 'OC', 'US:Guam': 'OC', 'US:Samoa américaines': 'OC', 'US:Îles Mariannes du Nord': 'OC',
}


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


def validated(folder='plages', swaps=None):
    data = load(DOCS / folder / 'liste.json')
    def one(rows, name):
        found = [r for r in rows if r['nom'].lower().startswith(name.lower())]
        if len(found) != 1:
            raise SystemExit(f'échange « {name} » : {len(found)} plages trouvées')
        return found[0]
    rows = list(data[folder])
    for old, new in (swaps or ECHANGES).items():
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
    # --- Le monde ---
    monde = load(HERE / 'releves' / 'monde.json')
    cap = lambda text: text[0].upper() + text[1:]
    regions = {q: cap(REGIONS.get(r['nom'], r['nom'])) for q, r in monde['regions'].items()}
    region_code = {q: r['code'][:2] for q, r in monde['regions'].items()}
    world = monde['lieux']
    by_code = {r['code']: q for q, r in monde['regions'].items()}
    for q, found in load(HERE / 'releves' / 'regions-fr.json').items():
        if q in world and not world[q]['regions']:
            world[q]['regions'] = [by_code[c] for c in found if c in by_code]
    for q, name in NOMS.items():
        world[q]['nom'] = name
    for beach in beaches:  # même mesure pour toutes : les articles écrits par des humains
        if world.get(beach[0], {}).get('liens'):
            beach[7] = world[beach[0]]['liens']

    def where_of(place):
        """« FR:Corse|IT:Toscane » : chaque région avec SON pays ; un pays sans région connue reste seul."""
        found = [(region_code[q], regions[q]) for q in place['regions'] if regions[q] not in REGIONS_ECARTEES]
        pays = sorted(set(place['pays']) - PAYS_ECARTES) or sorted({c for c, _ in found})
        found = [('FR', FRANCE[c]) if c in FRANCE else (c, r) for c, r in found] + [('FR', FRANCE[c]) for c in pays if c in FRANCE]
        pays = sorted({'FR' if c in FRANCE else c for c in pays})
        areas = sorted({(c, r) for c, r in found if c in pays and '|' not in r})
        areas += [(c, '') for c in pays if c not in {x for x, _ in areas}]
        return '|'.join(f'{c}:{r}' if r else c for c, r in areas)

    def world_rows(kind, start):
        rows, grid, per = list(start), {}, {}
        def near(place):
            x, y = round(place['lat'] * 20), round(place['lon'] * 20)
            return [o for i in (-1, 0, 1) for j in (-1, 0, 1) for o in grid.get((x + i, y + j), [])]
        def put(place):
            if 'lat' in place:
                grid.setdefault((round(place['lat'] * 20), round(place['lon'] * 20)), []).append(place)
        for r in rows:
            put({'nom': r[1], 'lat': r[4], 'lon': r[5]} if r[4] or r[5] else {})
            for area in r[3].split('|'):
                per[area] = per.get(area, 0) + 1
        done = {r[0] for r in rows}
        order = sorted((q for q, w in world.items() if kind in w['genres']), key=lambda q: (-world[q]['liens'], not world[q].get('image'), q))
        for q in order:
            place = world[q]
            reason = ('déjà là' if q in done else 'relue' if q in ECARTES else 'sans nom' if not place.get('nom') else 'fini' if place.get('fini')
                      else 'nature' if NATURES_ECARTEES & set(place['natures']) else 'nom' if NOMS_ECARTES.search(place['nom'])
                      else 'sans point' if kind != 'hike' and 'lat' not in place else None)
            where = where_of(place)
            if not reason and not where:
                reason = 'sans pays'
            if not reason and 'lat' in place and any(same(place, other) for other in near(place)):
                reason = 'double'
            if not reason and all(per.get(area, 0) >= MAX for area in where.split('|')):
                reason = 'plus de 100 dans la région'
            stats[(kind, reason)] = stats.get((kind, reason), 0) + 1
            if reason:
                continue
            for area in where.split('|'):
                per[area] = per.get(area, 0) + 1
            put(place)
            articles = place.get('articles', {})
            lang = next((x for x in ('fr', 'en', 'es', 'it', 'de', 'pt', 'ca', 'nl') if x in articles), None)
            name = cap(place['nom'].replace('_', ' '))
            rows.append([q, name, place.get('commune') or '', where, place.get('lat', 0), place.get('lon', 0), place['liens'],
                         int(bool(place.get('image'))), f'{lang}:{articles[lang]}' if lang else '', 0])
        return rows

    # Parcs déjà relus et refusés dans docs/parcs/gen.py : même choix ici.
    ECARTES.update(dict.fromkeys(re.findall(r"^    '(Q\d+)': \"", (DOCS / 'parcs' / 'gen.py').read_text(encoding='utf-8'), re.M), 'refusé dans docs/parcs/gen.py'))
    hikes = []
    for row in validated('randonnees', ECHANGES_RANDO):
        place = world[row['qid']]
        lang = 'fr' if row.get('article_fr') else 'en'
        # 2 : montagne, gorge, lac… relevés pour l'Europe seulement, donc absents du top du monde (que des itinéraires).
        hikes.append([row['qid'], row['nom'], '' if place.get('commune') in ('Roumanie', 'Sobrarbe') else place.get('commune') or '', where_of(place),
                      place.get('lat', 0), place.get('lon', 0), place['liens'], int(bool(place.get('image'))),
                      f"{lang}:{row['article_' + lang]}", 1 if 'hike' in place['genres'] else 2])
    stats = {}
    start = [[b[0], b[1], b[2], b[3] + (':' + b[4] if b[4] else ''), *b[5:]] for b in beaches]
    tables = {'TOP_BEACHES': world_rows('beach', start), 'TOP_HIKES': world_rows('hike', hikes), 'TOP_PARKS': world_rows('park', [])}
    for (kind, reason), n in sorted(stats.items(), key=str):
        print(' ', kind, reason or 'GARDÉS', n)

    # --- Pays, continents ---
    used = {area for rows in tables.values() for r in rows for area in r[3].split('|')}
    countries, missing = {}, []
    names = {code: name for name, code in codes.items() if name != 'îles Féroé'}
    for code in sorted({area[:2] for area in used}):
        entry = monde['pays'][code]
        found = [CONTINENTS[c] for c in entry['continents'] if c in CONTINENTS]
        continent = PAYS_CONTINENT.get(code) or (found[0] if len(set(found)) == 1 else None)
        if not continent:
            missing.append((code, entry))
        label = NOMS_PAYS.get(code) or names.get(code) or entry['nom']
        countries[code] = [label[0].upper() + label[1:], continent]
    if missing:
        raise SystemExit(f'continent à choisir dans PAYS_CONTINENT : {missing}')
    outre_mer = {area: c for area, c in sorted(OUTRE_MER.items()) if area in used}

    def block(name, rows):
        rows = sorted(rows, key=lambda r: (r[3], -r[6], r[1], r[0]))
        lines = ',\n'.join('  ' + json.dumps(r, ensure_ascii=False, separators=(',', ':')) for r in rows)
        return f'// prettier-ignore\nexport const {name}: readonly TopRow[] = [\n{lines},\n];\n'

    dump = lambda value: json.dumps(value, ensure_ascii=False, separators=(',', ':'))
    OUT.write_text('// GÉNÉRÉ par docs/tops/gen.py depuis Wikidata (CC0) — ne pas modifier à la main.\n'
                   '// Une ligne = fiche Wikidata, nom, commune, « pays:région », latitude, longitude, notoriété, photo (1 = oui),\n'
                   "// article Wikipédia, choisi pour le top d'Europe. Voir src/domain/tops.ts.\n"
                   "import type { TopAtlas, TopRow } from '@/domain/tops';\n\n"
                   f'// prettier-ignore\nexport const TOP_ATLAS: TopAtlas = {{\n  countries: {dump(countries)},\n  regions: {dump(outre_mer)},\n}};\n\n'
                   + '\n'.join(block(name, rows) for name, rows in tables.items()), encoding='utf-8')
    print({name: len(rows) for name, rows in tables.items()}, len(countries), 'pays,', OUT.stat().st_size // 1024, 'Ko')


if __name__ == '__main__':
    main()
