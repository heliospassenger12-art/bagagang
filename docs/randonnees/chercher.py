#!/usr/bin/env python3
"""
Proposition « les 100 plus belles randonnées d'Europe » : vérifie les candidats de candidats.json sur
Wikipédia (fr, en) et Wikidata (licence CC0), puis écrit liste.json, proposition.md et releve.json.

    RANDO_CACHE=<dossier> python3 -I docs/randonnees/chercher.py

RIEN N'EST ÉCRIT DE MÉMOIRE dans les fichiers produits. Le choix des candidats, leur type (« plusieurs jours » /
« à la journée ») et leur priorité sont un CHOIX DE RÉDACTION, écrit dans candidats.json. Tout le reste est lu :
identifiant Wikidata (par le titre de l'article Wikipédia), libellé français, pays (P17), coordonnées (P625),
longueur (P2043), présence d'une image (P18), nombre de Wikipédia qui ont un article (notoriété).
Ni durée, ni difficulté, ni dénivelé, ni saison : ces sources ne les donnent pas de façon sûre.

Réseau : une demande à la fois, pause entre deux demandes, réponses gardées sur le disque (RANDO_CACHE) : après un
arrêt, on relance et le programme reprend où il en était. Sur un refus (429, 503), il attend 30 s, 60 s, 120 s,
300 s puis s'arrête proprement (« à relancer plus tard ») : jamais de rafale.
Le programme s'annonce sous un nom générique, sans nom ni adresse.
"""
import hashlib
import json
import os
import sys
import time
import urllib.error
import urllib.parse
import urllib.request
from datetime import date
from pathlib import Path

HERE = Path(__file__).resolve().parent
CACHE = Path(os.environ['RANDO_CACHE']) if os.environ.get('RANDO_CACHE') else None
UA = 'catalog-builder/1.0'
WD = 'https://www.wikidata.org/w/api.php'
PAUSE = 3.0
# L'adresse d'où part la recherche est partagée : le quota de Wikimedia se vide et se remplit sans cesse.
# On attend EXACTEMENT ce que le serveur annonce (« Retry-After »), sinon ces délais-ci.
WAITS = (10, 20, 30, 45, 60, 60, 60, 90, 120, 120, 180, 300)

MAX_PER_COUNTRY = 12  # équilibre : pas plus de 12 randonnées d'un même pays dans les 100
TOTAL = 100
# Mots (libellés fr / en de la nature P31, lus sur Wikidata) qui disent que la fiche est celle d'un SENTIER.
# Sinon c'est la fiche du site naturel (sommet, gorge, lac…) où l'on marche : fiche = « site ».
TRAIL_WORDS = ('sentier', 'chemin', 'randonnée', 'itinéraire', 'trail', 'footpath', 'path', 'hiking', 'pèlerinage',
               'pilgrim', 'via ferrata', 'promenade', 'walkway', 'passerelle', 'long-distance', 'route', 'gr (')
# Longueurs manifestement fausses sur la fiche, relues à la main : laissées vides, jamais corrigées.
FAUSSES_LONGUEURS = {'Chemin de saint Olaf', 'Sentier européen E5'}
# Natures qui disent que la fiche n'est PAS un lieu où marcher (homonyme) : le candidat est écarté.
BAD_WORDS = ('homonymie', 'disambiguation', 'être humain', 'human', 'film', 'album', 'rue', 'street', 'entreprise',
             'nom de famille', 'family name', 'course', 'race', 'compétition')
# Écartés à la relecture (nom du candidat → raison). On écarte, on ne corrige pas une fiche.
ECARTES = {
}
# Sites de Wikimedia qui ne sont pas une Wikipédia (ne comptent pas dans la notoriété).
NOT_WIKIPEDIA = {'commonswiki', 'specieswiki', 'metawiki', 'wikidatawiki', 'mediawikiwiki', 'sourceswiki',
                 'foundationwiki', 'outreachwiki', 'incubatorwiki'}
MILE_KM = 1.609344


class Network(Exception):
    """Le réseau refuse encore après toutes les attentes : on s'arrête, on relancera."""


def get(url, params):
    full = url + '?' + urllib.parse.urlencode(sorted(params.items()))
    cache_file = CACHE / (hashlib.sha1(full.encode()).hexdigest() + '.json') if CACHE else None
    if cache_file and cache_file.exists():
        return json.loads(cache_file.read_text())
    if os.environ.get('RANDO_OFFLINE'):
        raise Network('pas en mémoire (RANDO_OFFLINE)')
    last = ''
    for wait in WAITS + (None,):
        told = 0
        try:
            request = urllib.request.Request(full, headers={'User-Agent': UA})
            with urllib.request.urlopen(request, timeout=60) as response:
                data = json.loads(response.read().decode())
            time.sleep(PAUSE)
            if 'error' not in data:
                if cache_file:
                    cache_file.write_text(json.dumps(data))
                return data
            last = 'erreur ' + str(data['error'].get('code'))
        except urllib.error.HTTPError as error:
            last = f'HTTP {error.code}'
            if error.code not in (429, 500, 502, 503, 504):
                raise Network(f'{last} ({full[:110]})')
            asked = error.headers.get('Retry-After') or ''
            told = int(asked) + 2 if asked.isdigit() else 0
        except (urllib.error.URLError, TimeoutError, OSError) as error:
            last = f'réseau ({error})'
        if wait is None:
            break
        wait = told or wait
        print(f'  {last} : attente {wait} s', flush=True)
        time.sleep(wait)
    raise Network(f'{last} après {len(WAITS)} attentes ({full[:110]})')


def chunks(items, size=50):
    for start in range(0, len(items), size):
        yield items[start:start + size]


def resolve_titles(lang, titles):
    """Titre d'article → (titre final, identifiant Wikidata), lus sur Wikipédia. Homonymies et absents : rien."""
    found = {}
    for chunk in chunks(sorted(titles)):
        data = get(f'https://{lang}.wikipedia.org/w/api.php', {
            'action': 'query', 'format': 'json', 'formatversion': 2, 'redirects': 1, 'prop': 'pageprops',
            'ppprop': 'wikibase_item|disambiguation', 'titles': '|'.join(chunk)})
        query = data.get('query', {})
        step = {}
        for key in ('normalized', 'redirects'):
            for move in query.get(key, []):
                step[move['from']] = move['to']
        pages = {page['title']: page for page in query.get('pages', [])}
        for title in chunk:
            final = title
            for _ in range(5):
                if final in step:
                    final = step[final]
            page = pages.get(final)
            props = (page or {}).get('pageprops', {})
            if not page or page.get('missing') or 'disambiguation' in props or not props.get('wikibase_item'):
                continue
            found[title] = (final, props['wikibase_item'])
    return found


def entities_of(ids, props):
    out = {}
    for chunk in chunks(sorted(ids)):
        data = get(WD, {'action': 'wbgetentities', 'format': 'json', 'ids': '|'.join(chunk), 'props': props,
                        'languages': 'fr|en'})
        out.update(data.get('entities', {}))
    return out


def best_claims(entity, prop):
    claims = [c for c in entity.get('claims', {}).get(prop, []) if c.get('rank') != 'deprecated'
              and c.get('mainsnak', {}).get('snaktype') == 'value']
    preferred = [c for c in claims if c.get('rank') == 'preferred']
    return preferred or claims


def value_of(claim):
    return claim['mainsnak']['datavalue']['value']


def text_of(entity, field):
    values = entity.get(field, {})
    return (values.get('fr') or values.get('en') or {}).get('value')


def capital(text):
    return text[:1].upper() + text[1:] if text else text


def main():
    doc = json.loads((HERE / 'candidats.json').read_text(encoding='utf-8'))
    candidates = doc['candidats']
    if CACHE:
        CACHE.mkdir(parents=True, exist_ok=True)

    # 1. Wikipédia : le titre donne l'identifiant Wikidata (jamais écrit à la main).
    wanted = {'fr': set(), 'en': set()}
    for cand in candidates:
        for ref in cand['titres']:
            lang, title = ref.split(':', 1)
            wanted[lang].add(title)
    resolved = {lang: resolve_titles(lang, titles) for lang, titles in wanted.items()}
    for cand in candidates:
        cand['qid'] = None
        for ref in cand['titres']:
            lang, title = ref.split(':', 1)
            if title in resolved[lang]:
                cand['trouve_par'] = ref
                cand['qid'] = resolved[lang][title][1]
                break

    # 2. Wikidata : la fiche de chaque candidat trouvé, puis les libellés des pays, natures et unités cités.
    entities = entities_of({c['qid'] for c in candidates if c['qid']}, 'labels|descriptions|claims|sitelinks')
    cited = set()
    for entity in entities.values():
        for prop in ('P31', 'P17'):
            cited.update(value_of(c)['id'] for c in best_claims(entity, prop))
        for claim in best_claims(entity, 'P2043'):
            cited.add(value_of(claim)['unit'].rsplit('/', 1)[-1])
    labels = entities_of({q for q in cited if q.startswith('Q')}, 'labels')

    def label(qid, lang=None):
        values = labels.get(qid, {}).get('labels', {})
        if lang:
            return values.get(lang, {}).get('value', '')
        return (values.get('fr') or values.get('en') or {}).get('value') or qid

    verified, rejected = [], []
    seen = {}
    for cand in candidates:
        base = {'nom_candidat': cand['nom'], 'type': cand['type'], 'priorite': cand['priorite']}
        if cand['nom'] in ECARTES:
            rejected.append({**base, 'qid': cand['qid'], 'raison': ECARTES[cand['nom']]})
            continue
        if not cand['qid']:
            rejected.append({**base, 'qid': None,
                             'raison': 'aucun article Wikipédia fr ou en trouvé sous les titres essayés : '
                                       + ', '.join(cand['titres'])})
            continue
        entity = entities.get(cand['qid'])
        if not entity or 'missing' in entity:
            rejected.append({**base, 'qid': cand['qid'], 'raison': 'fiche Wikidata absente'})
            continue
        qid = entity['id']  # une fiche redirigée répond sous son identifiant final
        natures = [value_of(c)['id'] for c in best_claims(entity, 'P31')]
        nature_text = ' | '.join(f"{label(n, 'fr')} / {label(n, 'en')}" for n in natures).lower()
        links = entity.get('sitelinks', {})
        row = {
            **base,
            'nom': capital(text_of(entity, 'labels')) or cand['nom'],
            'libelle_fr': 'fr' in entity.get('labels', {}),
            'description': text_of(entity, 'descriptions'),
            'natures': [label(n) for n in natures],
            'qid': qid,
            'trouve_par': cand['trouve_par'],
            'fiche': 'sentier' if any(word in nature_text for word in TRAIL_WORDS) else 'site',
            'pays_liste': [label(value_of(c)['id']) for c in best_claims(entity, 'P17')],
            'lat': None, 'lon': None, 'longueur_km': None,
            'liens': sum(1 for site in links if site.endswith('wiki') and site not in NOT_WIKIPEDIA),
            'article_fr': links.get('frwiki', {}).get('title'),
            'article_en': links.get('enwiki', {}).get('title'),
            'image': bool(best_claims(entity, 'P18')),
        }
        row['pays'] = ', '.join(row['pays_liste']) or None
        for claim in best_claims(entity, 'P625'):
            row['lat'], row['lon'] = round(value_of(claim)['latitude'], 5), round(value_of(claim)['longitude'], 5)
            break
        for claim in best_claims(entity, 'P2043'):
            value = value_of(claim)
            unit = label(value['unit'].rsplit('/', 1)[-1], 'en').lower()
            factor = {'kilometre': 1, 'metre': 0.001, 'mile': MILE_KM}.get(unit)
            if factor:
                row['longueur_km'] = round(float(value['amount']) * factor, 1)
                break
        bad = next((word for word in BAD_WORDS if any(word == part.strip() for part in
                                                      nature_text.replace('|', '/').split('/'))), None)
        if bad:
            rejected.append({**base, 'qid': qid, 'raison': f'la fiche trouvée n\'est pas un lieu où marcher '
                                                           f'(nature : {", ".join(row["natures"])})'})
        elif not row['article_fr'] and not row['article_en']:
            rejected.append({**base, 'qid': qid, 'raison': 'ni article français ni article anglais'})
        elif qid in seen:
            rejected.append({**base, 'qid': qid, 'raison': f'même fiche que « {seen[qid]} »'})
        else:
            seen[qid] = cand['nom']
            verified.append(row)

    # 3. Les 100 : priorité de la rédaction, puis notoriété, avec un plafond par pays (les randonnées sur
    #    plusieurs pays ne comptent pour aucun).
    for row in verified:
        # Le nom courant de la randonnée : la fiche dit parfois autre chose (« Reine » = le port, « Europa Hut » = le refuge).
        row['nom_fiche'], row['nom'] = row['nom'], row['nom_candidat']
        # Sur la fiche d'un lac ou d'un glacier, la longueur est celle du lac : pas celle de la marche.
        if row['fiche'] == 'site' or row['nom'] in FAUSSES_LONGUEURS:
            row['longueur_km'] = None
    verified.sort(key=lambda r: (r['priorite'], -r['liens'], r['nom']))
    kept, reserve, per_country = [], [], {}
    for row in verified:
        country = row['pays_liste'][0] if len(row['pays_liste']) == 1 else None
        if len(kept) < TOTAL and (not country or per_country.get(country, 0) < MAX_PER_COUNTRY):
            if country:
                per_country[country] = per_country.get(country, 0) + 1
            kept.append(row)
        else:
            row['raison_reserve'] = ('au-delà des 100' if len(kept) >= TOTAL
                                     else f'déjà {MAX_PER_COUNTRY} randonnées pour ce pays')
            reserve.append(row)
    kept.sort(key=lambda r: (-r['liens'], r['nom']))

    def public(row, rank=None):
        out = {}
        if rank:
            out.update(rang=rank, lot=(rank - 1) // 10 + 1)
        out.update({k: row[k] for k in ('nom', 'pays', 'qid', 'fiche', 'type', 'lat', 'lon', 'longueur_km', 'liens',
                                        'article_fr', 'article_en', 'image')})
        out['nom_candidat'] = row['nom_candidat']
        if 'raison_reserve' in row:
            out['raison'] = row['raison_reserve']
        return out

    def lines(rows):
        return ',\n'.join('    ' + json.dumps(row, ensure_ascii=False) for row in rows)

    today = date.today().strftime('%d/%m/%Y')
    note = (f"PROPOSITION du {today}, à valider : les 100 plus belles randonnées d'Europe, par lots de 10. "
            "Aucun classement officiel n'existe : le choix des candidats et le type (plusieurs jours / à la journée) "
            "sont un choix de rédaction. Vérifié sur Wikidata et Wikipédia : qid, nom (libellé français), pays (P17), "
            "lat/lon (P625), longueur_km (P2043), image (P18 présente), liens (nombre de Wikipédia qui ont un article), "
            "article_fr, article_en. fiche = « sentier » (fiche du sentier) ou « site » (fiche du lieu naturel où l'on "
            "marche). rang = notoriété (liens) : pour une fiche « site », c'est la notoriété du lieu, pas de la marche. "
            "null = la fiche ne le dit pas. Fichier GÉNÉRÉ par chercher.py : ne pas le modifier à la main.")
    (HERE / 'liste.json').write_text(
        '{\n  "_": ' + json.dumps(note, ensure_ascii=False) + ',\n  "randonnees": [\n'
        + lines([public(row, i + 1) for i, row in enumerate(kept)]) + '\n  ],\n  "reserve": [\n'
        + lines([public(row) for row in reserve]) + '\n  ],\n  "ecartees": [\n' + lines(rejected) + '\n  ]\n}\n',
        encoding='utf-8')
    (HERE / 'releve.json').write_text(json.dumps(
        {'_': 'Relevé complet pour relecture (description et natures lues sur Wikidata). GÉNÉRÉ.',
         'gardees': kept, 'reserve': reserve, 'ecartees': rejected}, ensure_ascii=False, indent=1) + '\n',
        encoding='utf-8')
    write_markdown(kept, reserve, rejected, today)

    # 4. Contrôles.
    ids = [row['qid'] for row in kept]
    assert len(ids) == len(set(ids)), 'doublon de fiche'
    cached = set()
    if CACHE:
        for file in CACHE.glob('*.json'):
            cached.update(json.loads(file.read_text()).get('entities', {}))
    missing = [q for q in ids if q not in cached]
    print(f'{len(candidates)} candidats, {len(verified)} vérifiés, {len(rejected)} écartés ; '
          f'{len(kept)} gardés, {len(reserve)} en réserve')
    print('fiches absentes du cache :', missing or 'aucune')
    print('sans coordonnées :', sum(r['lat'] is None for r in kept), '| sans article fr :',
          sum(not r['article_fr'] for r in kept), '| sans image :', sum(not r['image'] for r in kept),
          '| sans longueur :', sum(r['longueur_km'] is None for r in kept), '| fiches « site » :',
          sum(r['fiche'] == 'site' for r in kept), '| sans pays :', sum(not r['pays'] for r in kept))
    print('par pays :', ', '.join(f'{c} {n}' for c, n in sorted(per_country.items(), key=lambda x: -x[1])),
          '| plusieurs pays ou sans pays :', sum(len(r['pays_liste']) != 1 for r in kept))
    if len(kept) != TOTAL:
        print(f'ATTENTION : {len(kept)} randonnées au lieu de {TOTAL}')


def write_markdown(kept, reserve, rejected, today):
    def entry(row):
        extra = [row['type']]
        if row['fiche'] == 'site':
            extra.append('fiche du site')
        return f"- {row['nom']} ({', '.join(extra)})"

    groups = {}
    for row in kept:
        key = row['pays'] if len(row['pays_liste']) == 1 else ('Sur plusieurs pays' if row['pays_liste']
                                                               else 'Pays non indiqué sur la fiche')
        groups.setdefault(key, []).append(row)
    order = sorted(groups, key=lambda k: (k.startswith('Sur plusieurs'), k.startswith('Pays non'), -len(groups[k]), k))
    out = [
        "# Les 100 plus belles randonnées d'Europe — proposition",
        '',
        f"Proposition du {today}, **à valider avant d'entrer dans l'app**.",
        '',
        '## Comment la liste est faite',
        '',
        "- **C'est un choix.** Aucun classement officiel des randonnées d'Europe n'existe. La rédaction a réuni "
        f"{len(kept) + len(reserve) + len(rejected)} randonnées connues : grands itinéraires de plusieurs jours et "
        f"marches à la journée, montagne, côtes et îles, pas plus de {MAX_PER_COUNTRY} par pays.",
        "- **Ce qui est vérifié.** Chaque randonnée gardée a une fiche Wikidata et un article Wikipédia en français "
        "ou en anglais. Le pays, le point sur la carte et la longueur (quand la fiche la donne) sont lus "
        "sur ces fiches, jamais écrits de mémoire.",
        "- **Ce qui est un choix de rédaction.** La présence dans la liste, et la mention « plusieurs jours » ou "
        "« à la journée ».",
        "- **Ce qui manque exprès.** Durée, difficulté, dénivelé, saison : aucune source libre et sûre ne les donne.",
        "- **« fiche du site »** : Wikidata n'a pas de fiche pour le sentier lui-même, seulement pour le lieu "
        "(sommet, gorge, lac, falaise) où l'on marche.",
        "- Les noms sont les noms courants, choisis par la rédaction.",
        '',
        f'## Les {len(kept)} randonnées, par pays',
        '',
    ]
    for key in order:
        out.append(f'### {key} ({len(groups[key])})')
        out.append('')
        for row in sorted(groups[key], key=lambda r: r['nom']):
            line = entry(row)
            if len(row['pays_liste']) > 1:
                line += f" — {row['pays']}"
            out.append(line)
        out.append('')
    out += [f'## Réserve ({len(reserve)})', '',
            "Vérifiées elles aussi, prêtes à remplacer une randonnée que vous retirez.", '']
    for row in sorted(reserve, key=lambda r: (r['pays'] or 'zz', r['nom'])):
        out.append(f"{entry(row)} — {row['pays'] or 'pays non indiqué'}")
    out += ['', f'## Écartées ({len(rejected)})', '']
    for row in rejected:
        out.append(f"- {row['nom_candidat']} : {row['raison']}")
    (HERE / 'proposition.md').write_text('\n'.join(out) + '\n', encoding='utf-8')


if __name__ == '__main__':
    try:
        main()
    except Network as error:
        print(f'ARRÊT : {error}. Ce qui est déjà reçu reste dans le cache : relancer plus tard.')
        sys.exit(2)
