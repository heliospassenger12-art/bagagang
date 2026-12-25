#!/usr/bin/env python3
"""
Relevé des lieux d'un genre dans un pays, pour les « Tops » (région, pays, continent, monde) : Wikidata seul (CC0).

    RANDO_CACHE=<dossier> python3 -I docs/tops/relever.py plage Q142

Écrit docs/tops/releves/<genre>-<pays>.json. RIEN N'EST ÉCRIT DE MÉMOIRE : nom, point GPS (P625), photo (P18), articles
et notoriété (nombre de Wikipédia) sont lus. Région = la plus grande division du pays qui porte un code ISO 3166-2
(P300), trouvée en remontant P131. Réseau, cache et attentes : ceux de docs/randonnees/chercher.py.
"""
import importlib.util
import json
import sys
from datetime import date
from pathlib import Path

HERE = Path(__file__).resolve().parent
spec = importlib.util.spec_from_file_location('commun', HERE.parent / 'randonnees' / 'chercher.py')
commun = importlib.util.module_from_spec(spec)
spec.loader.exec_module(commun)

# Genre → (nature Wikidata, libellé français attendu, relu à chaque lancement).
GENRES = {'plage': ('Q40080', 'plage')}
# Natures (libellés) d'une fiche qui n'est pas une plage où l'on va.
SKIP = ('homonymie', 'liste', 'événement', 'bataille', 'nom de code', 'organisation', 'naturiste', 'grotte', 'rempart')
# Wikipédia remplis en masse par des robots : un article n'y dit rien de la notoriété d'une petite plage.
ROBOTS = {'cebwiki', 'warwiki', 'svwiki', 'arzwiki'}
PAGE = 500


def search(query):
    ids, offset = [], 0
    while True:
        data = commun.get(commun.WD, {'action': 'query', 'format': 'json', 'list': 'search', 'srsearch': query,
                                      'srlimit': PAGE, 'sroffset': offset, 'srinfo': 'totalhits', 'srprop': ''})
        rows = data['query']['search']
        ids += [row['title'] for row in rows if row['title'].startswith('Q')]
        if 'continue' not in data or not rows:
            return ids
        offset = data['continue']['sroffset']


def claim_ids(entity, prop):
    # Une valeur terminée (P582) n'est plus vraie : une ancienne région ne compte pas.
    return [commun.value_of(c)['id'] for c in commun.best_claims(entity, prop) if 'P582' not in c.get('qualifiers', {})]


def main(genre, country):
    nature, expected = GENRES[genre]
    if commun.CACHE:
        commun.CACHE.mkdir(parents=True, exist_ok=True)
    head = commun.entities_of({nature, country}, 'labels')
    got = commun.text_of(head[nature], 'labels')
    if got != expected:
        raise SystemExit(f'{nature} : Wikidata dit « {got} », le programme attend « {expected} »')
    code = commun.value_of(commun.best_claims(commun.entities_of({country}, 'claims')[country], 'P297')[0])
    ids = search(f'haswbstatement:P31={nature} haswbstatement:P17={country}')
    print(len(ids), 'fiches', flush=True)
    entities = commun.entities_of(set(ids), 'labels|descriptions|claims|sitelinks')

    # Remonter les divisions administratives, étage par étage.
    places, wanted = {}, {q for e in entities.values() for q in claim_ids(e, 'P131')}
    for level in range(7):
        missing = wanted - set(places) - {country}
        if not missing:
            break
        print('étage', level, len(missing), 'divisions', flush=True)
        places.update(commun.entities_of(missing, 'labels|claims'))
        wanted = {q for m in missing for q in claim_ids(places.get(m, {}), 'P131')}
    natures = commun.entities_of({q for e in entities.values() for q in claim_ids(e, 'P31')}, 'labels')

    def region_of(entity):
        """Étages en largeur ; la DERNIÈRE division à code ISO rencontrée est la plus grande."""
        best, step, seen = None, claim_ids(entity, 'P131'), set()
        while step:
            coded = [q for q in step if commun.best_claims(places.get(q, {}), 'P300')]
            best = coded[0] if coded else best
            seen.update(step)
            step = [q for s in step for q in claim_ids(places.get(s, {}), 'P131') if q not in seen and q != country]
        return best

    rows, skipped = [], {}
    for qid in ids:
        entity = entities.get(qid) or {}
        name = commun.text_of(entity, 'labels')
        kinds = [commun.text_of(natures.get(q, {}), 'labels') or q for q in claim_ids(entity, 'P31')]
        point = commun.best_claims(entity, 'P625')
        bad = next((k for k in kinds if any(word in k.lower() for word in SKIP)), None)
        reason = ('sans nom' if not name else 'sans point GPS' if not point else f'nature : {bad}' if bad
                  else 'fermée ou disparue' if commun.best_claims(entity, 'P576') else None)
        if reason:
            skipped[qid] = f'{name} : {reason}'
            continue
        links = entity.get('sitelinks', {})
        region = region_of(entity)
        images = commun.best_claims(entity, 'P18')
        rows.append({
            'pays': code, 'qid': qid, 'nom': commun.capital(name), 'region': region,
            'region_nom': commun.text_of(places.get(region, {}), 'labels') if region else None,
            'commune': next((commun.text_of(places.get(q, {}), 'labels') for q in claim_ids(entity, 'P131')
                             if not commun.best_claims(places.get(q, {}), 'P300')), None),  # une commune, pas un département
            'lat': round(commun.value_of(point[0])['latitude'], 5), 'lon': round(commun.value_of(point[0])['longitude'], 5),
            'liens': sum(1 for s in links if s.endswith('wiki') and s not in commun.NOT_WIKIPEDIA and s not in ROBOTS),
            'robots': sum(1 for s in links if s in ROBOTS), 'fr': links.get('frwiki', {}).get('title'), 'en': links.get('enwiki', {}).get('title'),
            'image': commun.value_of(images[0]) if images else None,
            'description': commun.text_of(entity, 'descriptions'), 'natures': kinds,
        })
    rows.sort(key=lambda r: (-r['liens'], not r['image'], r['nom'], r['qid']))
    (HERE / 'releves').mkdir(exist_ok=True)
    out = HERE / 'releves' / f'{genre}-{country}.json'
    out.write_text(json.dumps({'_': f'GÉNÉRÉ par relever.py le {date.today():%d/%m/%Y}. Ne pas modifier à la main.',
                               'pays': commun.text_of(head[country], 'labels'), 'lieux': rows, 'ecartes': skipped},
                              ensure_ascii=False, indent=1) + '\n', encoding='utf-8')
    count = {}
    for row in rows:
        count[row['region_nom']] = count.get(row['region_nom'], 0) + 1
    print(len(rows), 'gardés', len(skipped), 'écartés', count)


if __name__ == '__main__':
    try:
        main(sys.argv[1], sys.argv[2])
    except commun.Network as error:
        print(f'ARRÊT : {error}. Relancer plus tard.')
        sys.exit(2)
