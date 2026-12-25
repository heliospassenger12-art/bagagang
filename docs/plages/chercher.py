#!/usr/bin/env python3
"""
Proposition « les 100 plus belles plages d'Europe » : vérifie candidats.json sur Wikipédia (fr, en, ou la langue du pays)
et Wikidata (CC0), puis écrit liste.json, proposition.md et releve.json.

    RANDO_CACHE=<dossier> python3 -I docs/plages/chercher.py

Réseau, cache, attentes : ceux de docs/randonnees/chercher.py (une demande à la fois, attente annoncée respectée).
RIEN N'EST ÉCRIT DE MÉMOIRE dans les fichiers produits : identifiant, pays (P17), point (P625), image (P18) et
notoriété sont lus. Le choix des plages et leur nom courant sont un CHOIX DE RÉDACTION (candidats.json).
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

TOTAL, MAX_PER_COUNTRY = 100, 14
LANGS = ('fr', 'en', 'it', 'es', 'ca', 'pt', 'de')
BEACH_WORDS = ('plage', 'beach', 'calanque', 'crique', 'cove', 'baie', 'bay', 'anse', 'playa', 'lagon', 'lagoon',
               'spiaggia', 'praia', 'platja', 'cala ')
# Écartées à la relecture (nom du candidat → raison). On écarte, on ne corrige pas une fiche.
ECARTES = {
    'Dubovica (Hvar)': 'la fiche trouvée est celle d\'un village de Slovaquie',
    'Lalaria (Skiathos)': 'la fiche trouvée est celle d\'un village d\'Inde',
    'San Fruttuoso (Ligurie)': 'la fiche trouvée est celle d\'un quartier de Monza',
    'Plage de Famara (Lanzarote)': 'la fiche trouvée est celle du massif montagneux',
    'Plage de l\'Ostriconi (Corse)': 'la fiche trouvée est celle de la rivière',
    'Omaha Beach (Normandie)': 'lieu de mémoire du Débarquement, pas une plage de vacances',
}


def resolve_elsewhere(lang, titles):
    """Autres langues : la fiche est cherchée sur Wikidata par le titre de l'article (sans suivre les renvois)."""
    found = {}
    for chunk in commun.chunks(sorted(titles)):
        data = commun.get(commun.WD, {'action': 'wbgetentities', 'format': 'json', 'sites': lang + 'wiki',
                                      'titles': '|'.join(chunk), 'props': 'sitelinks'})
        for qid, entity in data.get('entities', {}).items():
            title = entity.get('sitelinks', {}).get(lang + 'wiki', {}).get('title')
            if title in chunk:
                found[title] = (title, qid)
    return found


def main():
    candidates = json.loads((HERE / 'candidats.json').read_text(encoding='utf-8'))['candidats']
    if commun.CACHE:
        commun.CACHE.mkdir(parents=True, exist_ok=True)
    wanted = {lang: set() for lang in LANGS}
    for cand in candidates:
        for ref in cand['titres']:
            lang, title = ref.split(':', 1)
            wanted[lang].add(title)
    resolved = {lang: (commun.resolve_titles if lang in ('fr', 'en') else resolve_elsewhere)(lang, titles)
                for lang, titles in wanted.items() if titles}
    for cand in candidates:
        for ref in cand['titres']:
            lang, title = ref.split(':', 1)
            if title in resolved[lang]:
                cand['par'], cand['qid'] = ref, resolved[lang][title][1]
                break
    entities = commun.entities_of({c['qid'] for c in candidates if c.get('qid')},
                                  'labels|descriptions|claims|sitelinks')
    claims, value = commun.best_claims, commun.value_of
    cited = {value(c)['id'] for e in entities.values() for p in ('P31', 'P17') for c in claims(e, p)}
    labels = commun.entities_of(cited, 'labels')

    def label(qid):
        return commun.text_of(labels.get(qid, {}), 'labels') or qid

    verified, rejected, seen = [], [], {}
    for cand in candidates:
        def reject(reason):
            rejected.append({'nom': cand['nom'], 'qid': cand.get('qid'), 'raison': reason})
        entity = entities.get(cand.get('qid'))
        if cand['nom'] in ECARTES:
            reject(ECARTES[cand['nom']])
        elif not cand.get('qid'):
            reject('aucun article Wikipédia trouvé sous les titres essayés')
        elif not entity or 'missing' in entity:
            reject('fiche Wikidata absente')
        elif any('homonymie' in label(value(c)['id']) for c in claims(entity, 'P31')):
            reject('la fiche trouvée est une page d\'homonymie')
        elif entity['id'] in seen:
            reject(f"même fiche que « {seen[entity['id']]} »")
        elif not claims(entity, 'P625'):
            reject('pas de point sur la carte')
        else:
            seen[entity['id']] = cand['nom']
            links = entity.get('sitelinks', {})
            point = value(claims(entity, 'P625')[0])
            natures = [label(value(c)['id']) for c in claims(entity, 'P31')]
            about = ' '.join([cand['par'], commun.text_of(entity, 'descriptions') or '', *natures]).lower()
            verified.append({
                'nom': cand['nom'], 'pays': ', '.join(label(value(c)['id']) for c in claims(entity, 'P17')) or None,
                'zone': cand['zone'], 'qid': entity['id'],
                'fiche': 'plage' if any(word in about for word in BEACH_WORDS) else 'lieu',
                'lat': round(point['latitude'], 5), 'lon': round(point['longitude'], 5),
                'liens': sum(1 for s in links if s.endswith('wiki') and s not in commun.NOT_WIKIPEDIA),
                'article_fr': links.get('frwiki', {}).get('title'), 'article_en': links.get('enwiki', {}).get('title'),
                'article': next((f"{lang}:{links[lang + 'wiki']['title']}" for lang in LANGS if lang + 'wiki' in links), None),
                'image': bool(claims(entity, 'P18')), 'priorite': cand['priorite'], 'trouve_par': cand['par'],
                'nom_fiche': commun.text_of(entity, 'labels'), 'natures': natures,
                'description': commun.text_of(entity, 'descriptions'),
            })
    # Une vraie fiche de plage passe avant celle du village ou de l'île ; ensuite la rédaction, puis la notoriété.
    verified.sort(key=lambda r: (r['fiche'] != 'plage', r['priorite'], -r['liens'], r['nom']))
    kept, reserve, count = [], [], {}
    for row in verified:
        full = count.get(row['zone'], 0) >= MAX_PER_COUNTRY
        if len(kept) < TOTAL and not full:
            count[row['zone']] = count.get(row['zone'], 0) + 1
            kept.append(row)
        else:
            reserve.append(row)
    keys = ('nom', 'pays', 'qid', 'fiche', 'lat', 'lon', 'liens', 'article_fr', 'article_en', 'article', 'image')
    today = date.today().strftime('%d/%m/%Y')
    (HERE / 'releve.json').write_text(json.dumps(
        {'_': 'Relevé complet pour relecture. GÉNÉRÉ.', 'gardees': kept, 'reserve': reserve, 'ecartees': rejected},
        ensure_ascii=False, indent=1) + '\n', encoding='utf-8')
    (HERE / 'liste.json').write_text(json.dumps(
        {'_': f'PROPOSITION du {today}, à valider. Fichier GÉNÉRÉ par chercher.py : ne pas le modifier à la main.',
         'plages': [{k: r[k] for k in keys} for r in kept], 'reserve': [{k: r[k] for k in keys} for r in reserve],
         'ecartees': rejected}, ensure_ascii=False, indent=1) + '\n', encoding='utf-8')
    out = ["# Les plus belles plages d'Europe : proposition", '',
           f"Proposition du {today}, **à valider avant d'entrer dans l'app**. C'est un choix : aucun classement "
           "officiel n'existe. Pays et point sur la carte sont lus sur Wikidata. Qualité de l'eau, accès, "
           "surveillance et saison ne sont pas indiqués.", '',
           '« fiche du lieu » : la fiche trouvée est celle du village, de l\'île ou du site, pas de la plage.', '']
    for title, rows in ((f'Les {len(kept)} plages', kept), (f'Réserve ({len(reserve)})', reserve)):
        out += [f'## {title}', '']
        for zone in sorted({r['zone'] for r in rows}):
            out += [f'### {zone}', '', *(f"- {r['nom']}" + (' (fiche du lieu)' if r['fiche'] == 'lieu' else '')
                                         for r in sorted(rows, key=lambda r: r['nom']) if r['zone'] == zone), '']
    out += [f'## Écartées ({len(rejected)})', '', *(f"- {r['nom']} : {r['raison']}" for r in rejected)]
    (HERE / 'proposition.md').write_text('\n'.join(out) + '\n', encoding='utf-8')
    print(len(kept), 'gardées', len(reserve), 'réserve', len(rejected), 'écartées', count)


if __name__ == '__main__':
    try:
        main()
    except commun.Network as error:
        print(f'ARRÊT : {error}. Relancer plus tard.')
        sys.exit(2)
