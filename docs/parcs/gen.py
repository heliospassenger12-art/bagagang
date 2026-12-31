#!/usr/bin/env python3
"""
Grands parcs de loisirs d'Europe (parcs d'attractions, parcs aquatiques, zoos, aquariums), relevés sur
Wikidata (licence CC0) et Wikipédia fr (CC BY-SA 4.0) → src/data/catalog/farParks.ts (GÉNÉRÉ).

RIEN N'EST ÉCRIT DE MÉMOIRE. Wikidata donne le nom, le pays, le point GPS, la photo (fichier Commons, P18)
et le nombre de Wikipédia qui ont un article ; Wikipédia fr donne les premières phrases du texte.
Ni prix, ni horaires, ni adresse, ni durée : ces sources ne les donnent pas.

    DEST_CACHE=<dossier> python3 -I docs/parcs/gen.py

Ce qui est gardé : nature (P31) = une des CLASSES ci-dessous, au moins MIN_LANGS langues de Wikipédia ET un
article en français, un pays (P17) d'Europe, un point GPS (P625) dans le cadre PARK_BOX, aucun signe de
fermeture. Le relevé, avec ce qui est écarté et pourquoi, est écrit dans docs/parcs/releve.json.

Limite connue, à dire : c'est « ce que Wikidata range parmi les parcs et que beaucoup de Wikipédia décrivent »,
pas « tous les parcs d'Europe ». Un parc sans point GPS ou sans article français manque.
"""
import json
import re
import sys
from datetime import date
from pathlib import Path

HERE = Path(__file__).resolve().parent
sys.path.insert(0, str(HERE.parent / 'destinations'))
# Mêmes pauses, même cache (DEST_CACHE), même reprise sur 429, même nom d'outil générique que les autres relevés.
from gen import FERMES, THEMES, first_sentences, get, norm, stars_of, ts_string, wikidata  # noqa: E402

# Les deux autres programmes s'appellent gen.py : celui du ski est chargé sous un autre nom (il réutilise le premier).
import importlib.util  # noqa: E402

_spec = importlib.util.spec_from_file_location('ski_gen', HERE.parent / 'ski' / 'gen.py')
ski = importlib.util.module_from_spec(_spec)
_spec.loader.exec_module(ski)

ROOT = HERE.parent.parent
OUT = ROOT / 'src' / 'data' / 'catalog' / 'farParks.ts'
REPORT = HERE / 'releve.json'
WD = 'https://www.wikidata.org/w/api.php'
EUROPE = ski.EUROPE

# Natures d'élément gardées → (libellé relu sur Wikidata par check_classes, genre de l'app).
# Numéros TROUVÉS par la recherche de Wikidata (wbsearchentities) le 22/12/2026, jamais écrits de mémoire.
CLASSES = {
    'Q194195': ("parc d'attractions", 'themePark'),
    'Q2416723': ('parc à thèmes', 'themePark'),
    'Q3363974': ("parc d'attractions et animalier", 'themePark'),
    'Q740326': ('parc aquatique', 'waterPark'),
    'Q43501': ('parc zoologique', 'zoo'),
    'Q3363934': ('parc animalier', 'zoo'),
    'Q642682': ('parc safari', 'zoo'),
    'Q2281788': ('aquarium public', 'aquarium'),
    'Q1443808': ('oceanarium', 'aquarium'),
    'Q491675': ('delphinarium', 'aquarium'),
}
KINDS = ('themePark', 'waterPark', 'zoo', 'aquarium')
# « Célèbre » : au moins tant de Wikipédia ont un article sur le parc (et il y en a un en français, pour le texte).
# Le seuil de 12 langues (celui des destinations) ne laissait que 199 fiches dans le MONDE avant le tri par pays,
# soit moins de 100 parcs en Europe : il est descendu à 8 pour viser entre 100 et 300 parcs (relevé du 23/12/2026).
MIN_LANGS = 8
# Les presque gardés (de NEAR_LANGS à MIN_LANGS - 1 langues) sont nommés dans le relevé ; en dessous, seulement comptés.
NEAR_LANGS = 6
# Cadre (ouest, sud, est, nord). Plus large au sud que celui du ski : les Canaries, Madère et les Açores sont des
# destinations de vacances d'Europe avec leurs parcs. Le pays (P17) doit de toute façon être un pays d'Europe.
PARK_BOX = (-32.0, 27.0, 45.0, 72.0)
# Deux fiches à moins de 300 m : le même lieu (un zoo et son aquarium, un parc et son ancien nom). La plus connue reste.
SAME_PLACE_KM = 0.3
# Mots (description française ou anglaise de la fiche, libellés de ses natures) qui disent un parc fermé.
CLOSED_WORDS = ('ancien', 'ancienne', 'former', 'defunct', 'fermé', 'fermée', 'closed', 'disparu', 'disparue', 'abandonné',
                'abandonnée', 'abandoned', 'démoli', 'demolished', 'désaffecté')
# État d'usage (P5817) dont le libellé contient un de ces mots : le parc ne sert plus.
CLOSED_STATES = ('fermé', 'abandonn', 'désaffect', 'démoli', 'détruit', 'hors service', 'disparu', 'closed')
# Autres natures (libellés fr / en lus sur Wikidata, MOTS ENTIERS) qui disent que la fiche n'est pas un lieu à visiter.
# Volontairement courte : « entreprise », « attraction » ou « film » écartaient à tort Bakken, le zoo de Varsovie
# (« attraction touristique ») et Mini Hollywood (« plateau de cinéma », un parc western ouvert au public).
TYPE_SKIP = ('chaîne', 'chain', 'franchise', 'série', 'series', 'jeu vidéo', 'video game', 'liste', 'list', 'homonymie',
             'disambiguation', 'événement', 'event', 'festival', 'fête foraine', 'funfair', 'montagnes russes',
             'roller coaster', 'projet', 'proposed', 'être humain', 'human')
# « Le plus ancien zoo de Géorgie » ne veut pas dire « ancien zoo » : ces tournures sont retirées avant de chercher.
NOT_CLOSED = re.compile(r"plus anciens?|plus anciennes?|oldest|formerly|anciennement", re.IGNORECASE)
# Écartés à la relecture de la liste finale (fiche Wikidata → raison) : jamais corrigé dans le fichier généré.
REJECTED = {
    **FERMES,
    'Q126877': "jardin public d'une ville plutôt que parc de loisirs (Parc Gorki)",
    'Q181016': "nom et état incertains (fiche « Mystery Park », article « Jungfrau Park »)",
    # Relecture de la liste du 23/12/2026 : ce que l'article Wikipédia fr dit lui-même.
    'Q1585312': "domaine et château classé (« Harewood House est un domaine… monument classé »), pas un parc de loisirs",
    'Q220221': "institut de recherche en biologie marine (Stazione zoologica Anton Dohrn), pas un parc de loisirs",
    'Q2330240': "île artificielle (« Neeltje Jans est une île artificielle… »), l'article ne décrit pas un parc de loisirs",
    'Q725108': "musée de plein air d'abord (Skansen : même choix que KIND_FIXES de docs/destinations/gen.py)",
}
# Genre relu à la main (fiche → genre), quand la première nature de la fiche trompe.
KIND_FIXES = {
    'Q910282': 'zoo',  # Palmitos Park : « jardin botanique et parc zoologique » (Wikipédia fr), rangé par son delphinarium
}


def check_classes():
    """Relit sur Wikidata le libellé de chaque nature gardée et celui du continent : rien de mémoire."""
    entities = wikidata(list(CLASSES) + [EUROPE], 'labels', 'fr|en')
    for qid, (expected, kind) in CLASSES.items():
        got = entities[qid]['labels'].get('fr', {}).get('value') or entities[qid]['labels'].get('en', {}).get('value')
        if got != expected:
            raise SystemExit(f'{qid} : Wikidata dit « {got} », le programme attend « {expected} »')
        if kind not in KINDS:
            raise SystemExit(f'{qid} : genre inconnu « {kind} »')
    if entities[EUROPE]['labels']['fr']['value'] != 'Europe':
        raise SystemExit('Q46 n\'est pas « Europe »')


def fame_of(entity):
    """Nombre de Wikipédia qui ont un article (notoriété), et le titre français."""
    return ski.wikipedias(entity)


def kind_of(entity):
    """Le genre : la première nature de la fiche (rang et ordre de Wikidata) qui est une de nos classes."""
    for claim in ski.best_claims(entity, 'P31'):
        qid = ski.value_of(claim).get('id')
        if qid in CLASSES and not ski.ended(claim):
            return CLASSES[qid][1]
    return None


def commons_file(entity):
    for claim in ski.best_claims(entity, 'P18'):
        value = ski.value_of(claim)
        if isinstance(value, str) and value.strip():
            return value.strip()
    return None


def closed_word(texts):
    """Premier mot de CLOSED_WORDS trouvé (en mot entier) dans ces textes, sinon None."""
    return next((word for text in texts for word in CLOSED_WORDS if ski.word_in(word, NOT_CLOSED.sub(' ', text).lower())), None)


def read_extracts(titles):
    """Début (texte brut) de chaque article de Wikipédia fr : {titre demandé: texte}."""
    extracts = {}
    for start in range(0, len(titles), 20):
        data = get('https://fr.wikipedia.org/w/api.php', {
            'action': 'query', 'format': 'json', 'formatversion': 2, 'titles': '|'.join(titles[start:start + 20]),
            'prop': 'extracts', 'exintro': 1, 'explaintext': 1, 'exlimit': 20, 'redirects': 1})
        query = data.get('query', {})
        for page in query.get('pages', []):
            extracts[page['title']] = page.get('extract', '')
        for item in query.get('normalized', []) + query.get('redirects', []):
            extracts[item['from']] = extracts.get(item['to'], '')
        print(f'  textes lus {min(start + 20, len(titles))}/{len(titles)}', flush=True)
    return extracts


def main():
    check_classes()
    ids, totals, found_in = [], {}, {}
    for qid in CLASSES:
        found, total = ski.search_all(f'haswbstatement:P31={qid}')
        totals[qid] = {'nom': CLASSES[qid][0], 'annoncées': total, 'lues': len(found)}
        for item in found:
            found_in.setdefault(item, qid)
        ids += [item for item in found if item not in ids]
        print(f'{CLASSES[qid][0]} : {len(found)} fiches', flush=True)
    ids = sorted(set(ids), key=lambda q: int(q[1:]))  # même ordre d'une fois sur l'autre : relu dans le cache
    if any(counts['annoncées'] != counts['lues'] for counts in totals.values()):
        print('ATTENTION : toutes les fiches annoncées n\'ont pas été lues', totals, flush=True)

    # 1er passage, léger : seulement les liens vers les Wikipédia, pour ne lire en entier que les parcs connus.
    rejected, unknown, candidates = [], 0, []
    links = ski.read_entities(ids, 'sitelinks|labels', 'fr|en')
    for qid in ids:
        fame, frwiki = fame_of(links[qid])
        label = links[qid].get('labels', {}).get('fr', {}).get('value') or links[qid].get('labels', {}).get('en', {}).get('value', '')
        if fame >= MIN_LANGS and frwiki:
            candidates.append(qid)
        elif fame >= MIN_LANGS:
            rejected.append({'id': qid, 'name': label, 'langs': fame, 'reason': 'sans article Wikipédia en français (pas de texte)'})
        elif fame >= NEAR_LANGS:
            rejected.append({'id': qid, 'name': label, 'langs': fame, 'reason': f'pas assez connu (moins de {MIN_LANGS} langues)'})
        else:
            unknown += 1
    print(f'{len(ids)} fiches, {len(candidates)} assez connues avec un article français', flush=True)

    # 2e passage : les fiches entières des parcs connus.
    entities = ski.read_entities(candidates, 'labels|descriptions|claims|sitelinks', 'fr|en')
    country_ids = sorted({ski.value_of(c)['id'] for e in entities.values() for c in ski.best_claims(e, 'P17')})
    # Pays d'Europe = continent (P30) « Europe » sur la fiche du pays, comme pour les stations de ski.
    country_entities = ski.read_entities(country_ids, 'labels|claims', 'fr|en', size=4)

    def iso_of(entity):
        return next((ski.value_of(c) for c in ski.best_claims(entity, 'P297')), '')

    # Les Pays-Bas n'ont plus de code de pays sur leur fiche (il est sur celle du Royaume des Pays-Bas, leur « pays »
    # P17) : pour un pays sans code, on lit celui de la fiche dont il dépend.
    parent_of = {qid: next((ski.value_of(c)['id'] for c in ski.best_claims(entity, 'P17') if ski.value_of(c)['id'] != qid), None)
                 for qid, entity in country_entities.items() if not iso_of(entity)}
    parent_ids = sorted({q for q in parent_of.values() if q})
    parents = ski.read_entities(parent_ids, 'labels|claims', 'fr|en', size=4) if parent_ids else {}
    countries = {qid: {'iso': iso_of(entity) or iso_of(parents.get(parent_of.get(qid), {})),
                       'europe': EUROPE in {ski.value_of(c)['id'] for c in ski.best_claims(entity, 'P30')},
                       'name': entity.get('labels', {}).get('fr', {}).get('value', qid)}
                 for qid, entity in country_entities.items()}
    side_ids = sorted({ski.value_of(c)['id'] for e in entities.values() for prop in ('P31', 'P5817') for c in ski.best_claims(e, prop)})
    side_labels = {qid: ' / '.join(entity.get('labels', {}).get(lang, {}).get('value', '') for lang in ('fr', 'en')).lower()
                   for qid, entity in ski.read_entities(side_ids, 'labels', 'fr|en').items()}

    kept = []
    west, south, east, north = PARK_BOX
    for qid in candidates:
        entity = entities[qid]
        fame, frwiki = fame_of(entity)
        name = entity.get('labels', {}).get('fr', {}).get('value', '').strip() or re.sub(r'\s*\([^)]*\)$', '', frwiki)
        name = name[:1].upper() + name[1:]

        def reject(reason):
            rejected.append({'id': qid, 'name': name, 'langs': fame, 'reason': reason})

        if qid in REJECTED:
            reject(REJECTED[qid])
            continue
        places = [ski.value_of(c)['id'] for c in ski.best_claims(entity, 'P17') if not ski.ended(c)]
        country = next((countries[q] for q in places if countries.get(q, {}).get('europe') and countries[q]['iso']), None)
        if not country:
            reject('hors d\'Europe : ' + ', '.join(countries.get(q, {}).get('name', q) for q in places) if places else 'sans pays')
            continue
        kind = KIND_FIXES.get(qid) or kind_of(entity)
        if not kind:
            reject('n\'est plus rangé parmi les parcs (nature obsolète ou terminée sur Wikidata)')
            continue
        if ski.best_claims(entity, 'P576') or ski.best_claims(entity, 'P3999'):
            reject('fermé (date de fermeture sur Wikidata)')
            continue
        usage = [side_labels.get(ski.value_of(c)['id'], '') for c in ski.best_claims(entity, 'P5817')]
        if any(word in state for state in usage for word in CLOSED_STATES):
            reject(f"ne sert plus ({', '.join(usage)})")
            continue
        natures = [side_labels.get(ski.value_of(c)['id'], '') for c in ski.best_claims(entity, 'P31')]
        descriptions = [entity.get('descriptions', {}).get(lang, {}).get('value', '') for lang in ('fr', 'en')]
        old = closed_word(natures + descriptions)
        if old:
            reject(f"fermé d'après Wikidata (« {old} » : {' ; '.join(d for d in descriptions if d) or ' | '.join(natures)})")
            continue
        bad = next(((word, label) for label in natures for word in TYPE_SKIP if ski.word_in(word, label)), None)
        if bad:
            reject(f"pas un lieu à visiter ({bad[0]} : {bad[1]})")
            continue
        points = ski.best_claims(entity, 'P625')
        if not points:
            reject(f"sans point GPS ({country['name']})")
            continue
        point = ski.value_of(points[0])
        if point.get('globe', '').rsplit('/', 1)[-1] != 'Q2':
            reject('point hors de la Terre')
            continue
        lat, lon = round(point['latitude'], 5), round(point['longitude'], 5)
        if not (west <= lon <= east and south <= lat <= north):
            reject(f"hors du cadre de l'Europe ({country['name']} : outre-mer, Asie)")
            continue
        kept.append({'id': qid, 'name': name, 'kind': kind, 'country': country['iso'], 'countryName': country['name'], 'lat': lat,
                     'lon': lon, 'langs': fame, 'stars': stars_of(fame), 'image': commons_file(entity), 'frwiki': frwiki,
                     'types': natures, 'partOf': [ski.value_of(c)['id'] for c in ski.best_claims(entity, 'P361')]})

    # Une partie (P361) d'un ensemble déjà gardé : le parc Disneyland dans Disneyland Paris. L'ensemble reste.
    names = {row['id']: row['name'] for row in kept}
    for row in list(kept):
        whole = next((q for q in row['partOf'] if q in names and q != row['id']), None)
        if whole:
            kept.remove(row)
            rejected.append({'id': row['id'], 'name': row['name'], 'langs': row['langs'],
                             'reason': f"partie de {whole} ({names[whole]}), déjà dans la liste"})

    # Le texte : premières phrases de l'article Wikipédia fr. Sans texte, pas de fiche.
    extracts = read_extracts(sorted({row['frwiki'] for row in kept}))
    with_text = []
    for row in kept:
        row['description'] = first_sentences(extracts.get(row['frwiki'], ''), '')
        if row['description']:
            with_text.append(row)
        else:
            rejected.append({'id': row['id'], 'name': row['name'], 'langs': row['langs'], 'reason': 'article Wikipédia fr sans texte lisible'})

    # Doublons : même lieu (à moins de 300 m) ou même nom. Le plus connu reste.
    with_text.sort(key=lambda r: (-r['langs'], int(r['id'][1:])))
    unique = []
    for row in with_text:
        twin = next((u for u in unique if norm(u['name']) == norm(row['name'])
                     or ski.distance_km((u['lat'], u['lon']), (row['lat'], row['lon'])) < SAME_PLACE_KM), None)
        if twin:
            rejected.append({'id': row['id'], 'name': row['name'], 'langs': row['langs'],
                             'reason': f"doublon de {twin['id']} ({twin['name']} : même lieu ou même nom)"})
        else:
            unique.append(row)
    unique.sort(key=lambda r: (r['country'], norm(r['name']), r['id']))

    reasons = {}
    for row in rejected:
        key = row['reason'].split(' : ')[0].split(' (')[0].split(' de Q')[0].split(' « ')[0]
        reasons[key] = reasons.get(key, 0) + 1
    reasons[f'peu connu (moins de {NEAR_LANGS} langues, non nommés)'] = unknown
    by_kind = {kind: sum(1 for r in unique if r['kind'] == kind) for kind in KINDS}
    by_country = {}
    for row in unique:
        by_country.setdefault(f"{row['country']} {row['countryName']}", []).append(row['name'])
    REPORT.write_text(json.dumps({
        'date': date.today().isoformat(), 'seuil_langues': MIN_LANGS, 'cadre': PARK_BOX,
        'classes': {qid: {'genre': CLASSES[qid][1], **totals[qid]} for qid in CLASSES},
        'fiches_lues': len(ids), 'gardés': len(unique), 'par_genre': by_kind, 'écartés': reasons,
        'par_pays': {k: {'nombre': len(v), 'noms': v} for k, v in sorted(by_country.items())},
        'détail_gardés': [{'id': r['id'], 'name': r['name'], 'kind': r['kind'], 'country': r['country'], 'langs': r['langs'],
                           'stars': r['stars'], 'lat': r['lat'], 'lon': r['lon'], 'image': r['image'], 'wikipedia': r['frwiki'],
                           'types': r['types']} for r in unique],
        'détail_écartés': sorted(rejected, key=lambda r: (-r['langs'], r['id'])),
    }, ensure_ascii=False, indent=1) + '\n', encoding='utf-8')

    lines = [
        '/**',
        ' * FICHIER GÉNÉRÉ par docs/parcs/gen.py : ne pas le modifier à la main.',
        f" * Grands parcs de loisirs d’Europe (parcs d’attractions, parcs aquatiques, zoos, aquariums) connus d’au moins {MIN_LANGS}",
        ' * Wikipédia, lus sur Wikidata (CC0). Ils servent à proposer un parc LOIN d’une ville (plus de 25 km).',
        ' * Étoiles = notoriété (nombre de langues de Wikipédia). Texte = début de l’article Wikipédia fr (CC BY-SA 4.0).',
        ' * Photo = fichier Commons de la fiche Wikidata. Ni prix, ni horaires, ni adresse, ni durée : ces sources ne les donnent pas.',
        ' */',
        "import type { Place } from '@/domain/places';",
        '',
        "import { wikiPlaceFactory } from './build';",
        '',
        '/** Jour du relevé sur Wikidata. */',
        f"export const FAR_PARKS_DATE = '{date.today().isoformat()}';",
        '',
        "const p = wikiPlaceFactory('parcs');",
        '',
        'export const FAR_PARKS: readonly Place[] = [',
    ]
    for row in unique:
        themes = ', '.join(ts_string(t) for t in THEMES[row['kind']])
        lines.append('  // prettier-ignore')
        lines.append(
            f"  p({ts_string(row['id'])}, {ts_string(row['name'])}, {ts_string(row['kind'])}, [{themes}], {row['lat']}, {row['lon']}, "
            f"{row['stars']}, {ts_string(row['description'])}, "
            f"{ts_string(row['image']) if row['image'] else 'null'}, {ts_string(row['frwiki'])}),")
    lines.append('];')
    OUT.write_text('\n'.join(lines) + '\n', encoding='utf-8')
    print(f'{len(unique)} parcs dans {len(by_country)} pays → {OUT.relative_to(ROOT)} ; {by_kind} ; écartés : {reasons}')


if __name__ == '__main__':
    main()
