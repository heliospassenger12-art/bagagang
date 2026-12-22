#!/usr/bin/env python3
"""
Remplit le catalogue BagaGang des destinations de docs/destinations/top100.json (lots « faits »).
Écrit src/data/catalog/generated.ts (fichier GÉNÉRÉ) et docs/destinations/releves/<ville>.json (pour relecture).

Rien n'est inventé. Pour chaque ville :
  1. Wikipédia (fr puis en) donne les articles situés autour du centre, les plus cités d'abord.
  2. Wikidata dit ce qu'est chaque lieu (musée, église, parc…), où il est, et dans combien de langues
     Wikipédia en parle : c'est la mesure de NOTORIÉTÉ qui sert au tri et aux étoiles.
  3. Le texte est le début de l'article Wikipédia en français (CC BY-SA 4.0, crédité dans l'app).
  4. La photo est celle de la fiche Wikidata (Wikimedia Commons) ; auteur et licence sont lus par l'app.
Ni prix, ni horaires, ni adresse, ni durée : ces informations ne sont pas dans ces sources, elles restent vides.

Usage : python3 -I docs/destinations/gen.py [lot …]      (depuis la racine ; demande Internet)
DEST_CACHE=<dossier> garde les réponses pour reprendre après un arrêt.
"""
import hashlib
import json
import math
import os
import re
import sys
import time
import unicodedata
import urllib.error
import urllib.parse
import urllib.request
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
HERE = Path(__file__).resolve().parent
OUT_TS = ROOT / 'src/data/catalog/generated.ts'
RELEVES = HERE / 'releves'
HAND = [ROOT / 'src/data/catalog/rome.ts', ROOT / 'src/data/catalog/cities.ts']
UA = 'BagaGang-catalog-places/1.0 (offline build script)'
CACHE = Path(os.environ['DEST_CACHE']) if os.environ.get('DEST_CACHE') else None

PER_CITY = 30  # lieux gardés par ville (les plus connus)
MIN_LANGS = 12  # au moins 12 langues de Wikipédia : un lieu vraiment connu
CAPS = {'museum': 9, 'church': 6, 'park': 5, 'monument': 14, 'market': 3, 'viewpoint': 3, 'beach': 4,
        'neighborhood': 3, 'experience': 3, 'shopping': 2, 'themePark': 3, 'waterPark': 2, 'zoo': 2, 'aquarium': 2}

# Mots du TYPE Wikidata (« nature de l'élément », libellé français, sinon anglais) -> genre de lieu de l'app.
# Mots ENTIERS seulement (« tour » ne doit pas reconnaître « tournoi »).
KINDS = [
    # Parcs de loisirs : avant « parc », sinon un parc aquatique passerait pour un jardin.
    ('waterPark', ['parc aquatique', 'water park', 'waterpark']),
    ('themePark', ["parc d'attractions", 'parc à thème', 'parc à thèmes', 'parc de loisirs', 'amusement park', 'theme park']),
    ('aquarium', ['aquarium', 'océanarium', 'oceanarium']),
    ('zoo', ['zoo', 'jardin zoologique', 'parc zoologique', 'parc animalier']),
    ('experience', ['planétarium']),
    ('museum', ['musée', 'museum', 'pinacothèque', "galerie d'art", 'art gallery', 'kunsthalle', 'muséum']),
    ('church', ['église', 'cathédrale', 'basilique', 'chapelle', 'mosquée', 'synagogue', 'abbaye', 'monastère', 'couvent',
                'church', 'cathedral', 'basilica', 'mosque', 'abbey', 'monastery', 'baptistère', 'collégiale']),
    ('beach', ['plage', 'beach']),
    ('market', ['marché', 'market', 'bazar', 'bazaar', 'halle', 'halles']),
    ('viewpoint', ['point de vue', 'belvédère', 'colline', 'butte', "tour d'observation", 'observation tower', 'grande roue', 'ferris wheel']),
    ('park', ['parc', 'jardin', 'park', 'garden', 'forêt', 'bois', 'jardins']),
    ('shopping', ['grand magasin', 'department store', 'galerie marchande', 'passage couvert', 'shopping arcade']),
    ('neighborhood', ['avenue', 'boulevard', 'rue piétonne', 'voie piétonne', 'promenade']),
    ('monument', ['monument', 'palais', 'château', 'pont', 'place', 'fontaine', 'arc de triomphe', 'tour', 'porte de ville',
                  'statue', 'site archéologique', 'amphithéâtre', 'théâtre', 'opéra', 'forteresse', 'citadelle',
                  'hôtel de ville', 'mausolée', 'cimetière', 'colonne', 'obélisque', 'gratte-ciel', 'attraction touristique',
                  'palace', 'castle', 'bridge', 'square', 'fountain', 'tower', 'landmark', 'opera house', 'fortress',
                  'town hall', 'cemetery', 'stade', 'stadium', 'salle de concert', 'concert hall', 'mémorial', 'memorial',
                  'thermes', 'aqueduc', 'temple', 'forum', 'city gate', 'triumphal arch', 'tourist attraction', 'escalier',
                  'citerne', 'cistern', 'catacombes', 'mur', 'fort', 'skyscraper', 'clocher', 'beffroi', 'horloge',
                  'porte', 'résidence royale', 'bâtiment du parlement', 'bâtiment parlementaire', 'parliament building', 'pavillon',
                  'maison historique', 'maison-musée', 'villa', 'habitat collectif', 'observatoire', 'village', 'cité médiévale',
                  'tour penchée', 'campanile', 'remparts', 'enceinte', 'loggia', 'phare', 'grotte', 'cascade',
                  'volcan', 'gorge', 'canyon', 'lac', 'falaise', 'cap', 'vieille ville', 'acropole', 'ruines']),
]
# Un libellé qui contient aussi un de ces mots ne compte pas (« parc des expositions », « tournoi », « ancienne église »…).
SPOILERS = ['tournoi', 'tournament', 'club', 'station', 'gare', 'université', 'university', 'école', 'entreprise', 'company',
            'organisation', 'organization', 'ancien', 'ancienne', 'former', 'détruit', 'détruite', 'disparu', 'disparue',
            'projet', 'financière', 'boursière', 'boursier', 'financier', 'expositions', 'enfants', 'éolien', 'industriel',
            'activités', 'stationnement', 'scientifique', 'technologique', 'internet', 'congrès', 'justice', 'omnisports',
            'place of', 'ferroviaire', 'autoroutier', 'routier', 'télévision', 'radio', 'opérations', 'national park',
            'parc national', 'business', 'affaires', 'bureaux', 'office', 'résidentiel', 'residential', 'logements',
            'métro', 'tramway', 'ville', 'couture', 'événement', 'event', 'compétition', 'festival', 'édition', 'groupe', 'compagnie', 'troupe']
# Au plus un stade, un cimetière et deux phares par ville.
SUBCAPS = {'stade': 1, 'cimetière': 1, 'phare': 2}
STADIUM_MIN_LANGS = 40  # un stade n'est une visite que s'il est mondialement connu
SUBS = {'stade': ['stade', 'stadium'], 'cimetière': ['cimetière', 'cemetery'], 'phare': ['phare', 'lighthouse']}

# Relu à la main : trouvé par le programme, mais ce n'est pas un lieu que l'on visite (ou plus du tout un lieu).
REJECTED_NAMES = {
    'Observatoire européen de l\'audiovisuel': 'organisation, pas un lieu',
    'Suaire de Turin': 'objet, pas un lieu',
    'Observatoire San Vittore': 'petit observatoire, pas un lieu à visiter',
    'Observatoire Madonna di Dossobuono': 'petit observatoire, pas un lieu à visiter',
    'Observatoire astronomique du Mont Viseggi': 'petit observatoire, pas un lieu à visiter',
    'Cathédrale de Brugnato': 'hors des Cinque Terre',
    'Cathédrale de La Spezia': 'hors des Cinque Terre',
    'Colosse de Rhodes': 'disparu depuis l’Antiquité',
    'Ushuaïa Ibiza Beach Hotel': 'hôtel, pas un lieu à visiter',
    'Vacuum Tower Telescope': 'instrument scientifique, pas un lieu à visiter',
    'Château d\'Ali Pacha': 'en Albanie, pas à Corfou',
    'Château de Lëkurësi': 'en Albanie, pas à Corfou',
    'Château de Mértola': 'en Alentejo, pas en Algarve',
    'Première bataille du cap Saint-Vincent': 'bataille, pas un lieu',
    'Bataille du cap Spada': 'bataille, pas un lieu',
    'International Capital Market Association': 'organisation, pas un lieu',
    'Forum économique mondial': 'organisation, pas un lieu',
    'Internationale des travailleurs du bâtiment et du bois': 'organisation, pas un lieu',
    'Grande synagogue de Varsovie': 'détruite en 1943',
    'Pont transbordeur de Marseille': 'détruit en 1944',
    'Lutèce': 'ville antique, pas un lieu précis',
    'Académie royale espagnole': 'institution',
    'Académie royale des sciences exactes, physiques et naturelles': 'institution',
    "Ligne de défense d'Amsterdam": 'ensemble de forts hors de la ville',
    'Duivendrecht': 'village voisin',
    'Hôtel Arts': 'hôtel',
    'Accademia di San Luca': 'institution',
    'Velia': 'colline disparue',
    'Wiener Stadthalle': 'salle de spectacles et de sport',
    'Palau Sant Jordi': 'salle de sport',
    'Cités du modernisme de Berlin': 'six ensembles de logements dispersés',
    'Canal du Danube': 'cours d’eau',
    'Conseil nordique': 'organisation, pas un lieu à visiter',
    'Monument à Staline': 'détruit en 1962',
    'Circuit du parc de Monsanto': 'ancien circuit automobile',
    'Croke Park': 'stade',
    'Dalymount Park': 'stade',
    'Observatoire de Düsseldorf': 'détruit en 1943',
    'Tour Arag': 'tour de bureaux, pas un lieu à visiter',
    'Pont Carola': 'effondré en 2024',
    "Observatoire d'Innsbruck": 'observatoire d’université, pas un lieu à visiter',
    'AFAS Dome': 'salle de spectacles et de sport',
    "Siège de la citadelle d'Anvers": 'siège militaire, pas un lieu',
    "Palais de glace d'Anvers": 'patinoire disparue',
    'Vélodrome du Garden City': 'vélodrome disparu',
    'Montevideo': 'tour d’habitation, pas un lieu à visiter',
    'Tour New Orleans': 'tour d’habitation, pas un lieu à visiter',
    'Tour du Millénaire': 'tour de bureaux et d’hôtel, pas un lieu à visiter',
    'Pont de Brienenoord': 'pont d’autoroute',
    "Abbaye d'Altmünster": 'abbaye disparue',
    'Villa Louvigny': 'bâtiment administratif, pas un lieu à visiter',
}

THEMES = {
    'museum': ['museums', 'history'], 'church': ['monuments', 'history'], 'park': ['nature', 'family'],
    'viewpoint': ['viewpoints', 'photo'], 'market': ['markets', 'localFood'], 'beach': ['beaches', 'water'],
    'monument': ['monuments', 'history', 'photo'], 'neighborhood': ['photo', 'shopping'],
    'experience': ['family', 'nature'], 'shopping': ['shopping'],
    'themePark': ['funParks', 'family'], 'waterPark': ['funParks', 'family', 'water'],
    'zoo': ['funParks', 'family', 'nature'], 'aquarium': ['funParks', 'family'],
}
PARK_KINDS = ('waterPark', 'themePark', 'aquarium', 'zoo')
# Relu à la main : le genre trouvé par le programme n'est pas le bon.
KIND_FIXES = {'Skansen': 'museum'}  # musée de plein air d'abord, avec un zoo

STOP = {'le', 'la', 'les', 'l', 'de', 'du', 'des', 'd', 'the', 'of', 'and', 'et', 'a', 'en', 'el', 'il', 'di', 'del', 'della',
        'musee', 'museum', 'museo', 'saint', 'sainte', 'st', 'eglise', 'place', 'palais', 'parc', 'tour', 'pont', 'basilique',
        'cathedrale', 'marche'}


def norm(text):
    text = unicodedata.normalize('NFKD', text).encode('ascii', 'ignore').decode().lower()
    return re.sub(r'[^a-z0-9]+', ' ', text).strip()


def words(text):
    return {w for w in norm(text).split() if w not in STOP and len(w) > 1}


def get(url, params):
    query = urllib.parse.urlencode(params)
    full = f'{url}?{query}'
    cache_file = CACHE / (hashlib.sha1(full.encode()).hexdigest() + '.json') if CACHE else None
    if cache_file and cache_file.exists():
        return json.loads(cache_file.read_text())
    for attempt in range(12):
        try:
            request = urllib.request.Request(full, headers={'User-Agent': UA})
            with urllib.request.urlopen(request, timeout=40) as response:
                data = json.loads(response.read().decode())
            time.sleep(2.5)
            if 'error' in data:
                # « Recherche trop occupée » : ce n'est PAS « aucun résultat ». On attend et on redemande.
                if attempt == 11:
                    raise SystemExit(f"Wikipédia refuse : {data['error'].get('code')} ({full[:120]})")
                time.sleep(30 + 15 * attempt)
                continue
            if cache_file:
                cache_file.write_text(json.dumps(data))
            return data
        except urllib.error.HTTPError as error:
            wait = int(error.headers.get('Retry-After') or 0) or 10 * (attempt + 1)
            if error.code not in (429, 500, 502, 503, 504):
                raise
            time.sleep(min(wait, 120))
        except (urllib.error.URLError, TimeoutError):
            time.sleep(10 * (attempt + 1))
    raise SystemExit(f'réseau : abandon après 12 essais ({full[:120]})')


def wiki(lang, **params):
    return get(f'https://{lang}.wikipedia.org/w/api.php', {'action': 'query', 'format': 'json', 'formatversion': 2, **params})


def wikidata(ids, props, languages='fr|en'):
    out = {}
    for start in range(0, len(ids), 50):
        chunk = ids[start:start + 50]
        data = get('https://www.wikidata.org/w/api.php', {
            'action': 'wbgetentities', 'format': 'json', 'ids': '|'.join(chunk), 'props': props, 'languages': languages})
        out.update(data.get('entities', {}))
    return out


def meters(a, b):
    lat1, lon1, lat2, lon2 = map(math.radians, (a[0], a[1], b[0], b[1]))
    h = math.sin((lat2 - lat1) / 2) ** 2 + math.cos(lat1) * math.cos(lat2) * math.sin((lon2 - lon1) / 2) ** 2
    return 2 * 6371000 * math.asin(math.sqrt(h))


def city_center(title):
    page = wiki('fr', titles=title, prop='coordinates|pageprops', ppprop='wikibase_item', redirects=1)['query']['pages'][0]
    coords = page['coordinates'][0]
    return (round(coords['lat'], 4), round(coords['lon'], 4)), page['pageprops']['wikibase_item']


TITLE_WORDS = {
    'fr': ['musée', 'église', 'cathédrale', 'basilique', 'palais', 'château', 'parc', 'jardin', 'pont', 'tour', 'place',
           'plage', 'mosquée', 'théâtre'],
    'en': ['museum', 'church', 'cathedral', 'basilica', 'palace', 'castle', 'park', 'garden', 'bridge', 'tower', 'square',
           'beach', 'mosque', 'theatre'],
}


def search_page(search, offset):
    """50 articles français d'un coup, avec TOUT ce qu'il faut : fiche Wikidata, nombre de langues, position,
    courte description (celle de Wikidata) et image principale. Une seule demande au lieu de trois."""
    data = wiki('fr', generator='search', gsrsearch=search, gsrsort='incoming_links_desc', gsrlimit=50, gsrnamespace=0,
                gsroffset=offset, prop='pageprops|coordinates|description|langlinkscount|pageimages',
                ppprop='wikibase_item', colimit='max', coprimary='primary', piprop='name', pilimit='max')
    return data.get('query', {}).get('pages', [])


def candidates(center, radius_km):
    """
    Articles Wikipédia (fr) autour du centre, les plus cités d'abord : 300 tous sujets, puis, mot par mot, les 50
    premiers dont le TITRE dit que c'est un lieu à voir (« musée », « pont »…).
    Une seule condition par demande : Wikipédia répond « rien » sans prévenir aux demandes groupées (OR) quand il est chargé.
    """
    near = f'nearcoord:{radius_km}km,{center[0]},{center[1]}'
    found = {}

    def keep(pages):
        for page in pages:
            qid = page.get('pageprops', {}).get('wikibase_item')
            if qid and qid not in found:
                found[qid] = page

    for offset in range(0, 300, 50):
        pages = search_page(near, offset)
        keep(pages)
        if len(pages) < 50:
            break
    for word in TITLE_WORDS['fr']:
        keep(search_page(f'{near} intitle:{word}', 0))
    return found


def head_of(description):
    """« musée d'art à Madrid, Espagne » -> « musée d'art » : le lieu où il se trouve ne doit pas compter dans le type."""
    return re.split(r"\s(?:à|au|aux|dans|en|situ\w+|sur|près|de la ville|du quartier)\s|[,(]", description, maxsplit=1)[0].strip()


def inside(bounds, point):
    """`bounds` (facultatif, dans top100.json) : minLat, maxLat, minLon, maxLon. Sert à ne pas prendre l'île d'à côté."""
    if not bounds:
        return True
    lat, lon = point
    return (bounds.get('minLat', -90) <= lat <= bounds.get('maxLat', 90)
            and bounds.get('minLon', -180) <= lon <= bounds.get('maxLon', 180))


def build_city_fr(dest):
    """Relevé d'une ville avec Wikipédia en français seulement (peu de demandes : Wikipédia les limite)."""
    center, city_qid = city_center(dest['wiki'])
    pages = candidates(center, dest['radiusKm'])
    pages.pop(city_qid, None)
    hand = hand_written(dest['key'])
    min_langs = dest.get('minLangs', MIN_LANGS)
    rows, rejected = [], []
    for qid, page in pages.items():
        title = page['title']
        name = re.sub(r'\s*\([^()]*\)$', '', title)
        langs = page.get('langlinkscount', 0) + 1
        description = page.get('description', '')
        # La description d'abord (« musée d'art ») ; si elle ne dit rien (« édifice »), le nom (« Palais Sándor »).
        labels = ([head_of(description)] if description else []) + [name]
        kind, type_text = classify(labels)
        coords = (page.get('coordinates') or [None])[0]
        reason = None
        if not kind:
            reason = f'type non retenu ({type_text[:60]})'
        elif not coords:
            reason = 'pas de coordonnées'
        elif langs < min_langs:
            reason = f'peu connu ({langs} langues)'
        if not reason:
            point = (round(coords['lat'], 5), round(coords['lon'], 5))
            if meters(center, point) > dest['radiusKm'] * 1000:
                reason = 'hors du rayon'
            elif not inside(dest.get('bounds'), point):
                reason = 'hors de la zone (île ou pays voisin)'
            else:
                twin = duplicate(name, point, hand)
                if twin:
                    reason = f'déjà dans le catalogue écrit à la main ({twin})'
        if reason:
            if langs >= min_langs:
                rejected.append({'qid': qid, 'name': name, 'langs': langs, 'why': reason})
            continue
        rows.append({
            'qid': qid, 'name': name[0].upper() + name[1:], 'kind': kind, 'themes': themes_of(kind, type_text),
            'lat': point[0], 'lon': point[1], 'langs': langs, 'stars': stars_of(langs),
            'type': type_text[:120], 'wikidataDescription': description, 'frwiki': title,
            'image': page.get('pageimage', '').replace('_', ' ') or None,
        })
    return finish_city(dest, center, city_qid, hand, rows, rejected)


def claim_ids(entity, prop):
    out = []
    for claim in entity.get('claims', {}).get(prop, []):
        value = claim.get('mainsnak', {}).get('datavalue', {}).get('value')
        if isinstance(value, dict) and 'id' in value:
            out.append(value['id'])
    return out


def claim_value(entity, prop):
    for claim in entity.get('claims', {}).get(prop, []):
        if claim.get('rank') == 'deprecated':
            continue
        value = claim.get('mainsnak', {}).get('datavalue', {}).get('value')
        if value is not None:
            return value
    return None


def has_word(text, keys):
    return any(re.search(r'(?<![\wÀ-ÿ])' + re.escape(key) + r'(?![\wÀ-ÿ])', text) for key in keys)


# Un de ces mots dans le PREMIER type (le principal) écarte l'élément : une école qui a un musée reste une école.
GLOBAL_SPOILERS = ['école', 'université', 'university', 'entreprise', 'équipe', 'club', 'tournoi', 'tournament', 'bourg',
                   'town', 'commune', 'municipalité', 'ville', 'district', 'gare', 'station', 'banque', 'ministère',
                   'hôpital', 'société', 'éditeur', 'organisation', 'arrondissement', 'borough', 'page de liste',
                   'ligne de métro', 'aéroport', 'ambassade', 'prison', 'pensionnat', 'studio', 'discours', 'terrain',
                   'village', 'hameau', 'localité', 'attentat', 'bataille', 'halle des sports', 'salle omnisports']
# …sauf si le type dit clairement que c'est un quartier où l'on se promène.
STROLL = ['quartier commerçant', 'quartier historique', 'vieille ville', 'centre historique']


def classify(type_labels, protected=False):
    """Le premier type « bon » décide (Wikidata met le type principal en premier)."""
    text = ' | '.join(type_labels).lower()
    if has_word(text, STROLL):
        return 'neighborhood', text
    if type_labels and has_word(type_labels[0].lower(), GLOBAL_SPOILERS):
        return None, text
    for label in type_labels:
        low = label.lower()
        if has_word(low, SPOILERS):
            continue
        kind = next((kind for kind, keys in KINDS if has_word(low, keys)), None)
        if kind:
            return kind, text
    # Bâtiment classé (patrimoine mondial, monument protégé…) dont le type ne dit rien : un monument.
    if protected and type_labels and not has_word(text, SPOILERS):
        return 'monument', text
    return None, text


def themes_of(kind, type_text):
    themes = list(THEMES[kind])
    if kind == 'museum' and has_word(type_text, ['art', "d'art", 'arts', 'beaux-arts', 'pinacothèque']):
        themes = ['museums', 'art']
    if has_word(type_text, SUBS['stade']) and kind == 'monument':
        themes = ['sport', 'monuments']
    if kind == 'monument' and has_word(type_text, ['opéra', 'opera house', 'théâtre', 'salle de concert', 'concert hall']):
        themes = ['localCulture', 'monuments']
    return themes


def park_kind(row):
    """Relevé fait avant les genres « parc de loisirs » : reclassé d'après son type déjà noté, sans rien redemander."""
    if row['name'] in KIND_FIXES:
        kind = KIND_FIXES[row['name']]
        return kind, list(THEMES[kind])
    if row['kind'] not in ('experience', 'park'):
        return row['kind'], row['themes']
    # Comme `classify` : le premier libellé qui parle décide (« parc zoologique | musée | aquarium » = un zoo).
    for label in (row.get('type') or '').lower().split(' | '):
        for kind in PARK_KINDS:
            if has_word(label, dict(KINDS)[kind]):
                return kind, list(THEMES[kind])
    return row['kind'], row['themes']


def stars_of(langs):
    return 5 if langs >= 90 else 4 if langs >= 55 else 3 if langs >= 30 else 2


def first_sentences(text, fallback):
    """Début de l'article, coupé proprement (260 caractères au plus)."""
    text = re.sub(r'\s+', ' ', text or '').strip()
    text = re.sub(r'\s*\([^()]*(?:prononc|API|\/|écouter|litt\.)[^()]*\)', '', text)
    parts = re.split(r'(?<=[.!?])\s+(?=[A-ZÀ-ÖØ-Þ«])', text)
    out = ''
    for part in parts:
        if len(out) + len(part) + 1 > 260:
            break
        out = f'{out} {part}'.strip()
    if len(out) < 40 and parts and parts[0]:
        out = parts[0][:257].rsplit(' ', 1)[0] + '…'
    return out if len(out) >= 25 else fallback


def hand_written(city_key):
    """Lieux écrits à la main pour cette ville (nom, lat, lon) : jamais de doublon avec eux."""
    out = []
    pattern = re.compile(r"^\s*[a-z]+\(\s*'([a-z0-9-]+)',\s*'((?:[^'\\]|\\.)*)',\s*'[a-zA-Z]+',\s*\[[^\]]*\],\s*(-?\d+(?:\.\d+)?),\s*(-?\d+(?:\.\d+)?),", re.M)
    prefixes = {'rome': 'rome-', 'paris': 'paris-', 'barcelona': 'bcn-', 'lisbon': 'lis-', 'london': 'lon-', 'amsterdam': 'ams-'}
    prefix = prefixes.get(city_key)
    if not prefix:
        return out
    for path in HAND:
        for match in pattern.finditer(path.read_text()):
            if match.group(1).startswith(prefix):
                out.append((match.group(2).replace("\\'", "'"), float(match.group(3)), float(match.group(4))))
    return out


def duplicate(name, point, others):
    mine = words(name)
    for other_name, lat, lon in others:
        distance = meters(point, (lat, lon))
        theirs = words(other_name)
        if norm(name) == norm(other_name) or (distance < 400 and mine & theirs) or distance < 60:
            return other_name
    return None


def build_union(dest):
    """Une région (« Toscane ») : les lieux les plus connus de ses villes déjà relevées."""
    rows = {}
    for key in dest['union']:
        path = RELEVES / f'{key}.json'
        if not path.exists():
            continue
        for row in json.loads(path.read_text())['places']:
            rows.setdefault(row['qid'], row)
    places = sorted(rows.values(), key=lambda row: (-row['langs'], row['name']))[:dest.get('perCity', 60)]
    center, qid = city_center(dest['wiki'])
    return {'key': dest['key'], 'name': dest['name'], 'aliases': dest['aliases'], 'tz': dest['tz'], 'center': center,
            'wikidata': qid, 'radiusKm': dest['radiusKm'], 'handWritten': 0, 'places': places, 'rejected': [],
            'union': dest['union']}


def build_city(dest):
    if dest.get('union'):
        return build_union(dest)
    if dest['batch'] != 1:
        return build_city_fr(dest)
    # Lot 1 : relevé d'origine, par les types Wikidata (plus précis, mais trois fois plus de demandes).
    return build_city_wikidata(dest)


def build_city_wikidata(dest):
    center, city_qid = city_center(dest['wiki'])
    qids = [q for q in candidates(center, dest['radiusKm']) if q != city_qid]
    entities = wikidata(qids, 'labels|descriptions|claims|sitelinks')
    type_ids = sorted({t for e in entities.values() for t in claim_ids(e, 'P31')})
    type_entities = wikidata(type_ids, 'labels')
    type_label = {tid: [((te.get('labels', {}).get('fr') or te.get('labels', {}).get('en') or {}).get('value', ''))] for tid, te in type_entities.items()}

    hand = hand_written(dest['key'])
    rows, rejected = [], []
    for qid in qids:
        entity = entities.get(qid) or {}
        name = (entity.get('labels', {}).get('fr') or {}).get('value')
        langs = sum(1 for site in entity.get('sitelinks', {}) if site.endswith('wiki') and site not in ('commonswiki', 'specieswiki'))
        labels = [label for tid in claim_ids(entity, 'P31') for label in type_label.get(tid, [])]
        kind, type_text = classify(labels, protected=bool(claim_value(entity, 'P1435')))
        coords = claim_value(entity, 'P625')
        reason = None
        if not name:
            reason = 'pas de nom français'
        elif not kind:
            reason = f'type non retenu ({type_text[:60]})'
        elif not coords:
            reason = 'pas de coordonnées'
        elif claim_value(entity, 'P576') or claim_value(entity, 'P582'):
            reason = 'lieu disparu'
        elif langs < dest.get('minLangs', MIN_LANGS):
            reason = f'peu connu ({langs} langues)'
        if not reason:
            point = (round(coords['latitude'], 5), round(coords['longitude'], 5))
            if meters(center, point) > dest['radiusKm'] * 1000:
                reason = 'hors du rayon'
            else:
                twin = duplicate(name, point, hand)
                if twin:
                    reason = f'déjà dans le catalogue écrit à la main ({twin})'
        if reason:
            if langs >= dest.get('minLangs', MIN_LANGS) and name:
                rejected.append({'qid': qid, 'name': name, 'langs': langs, 'why': reason})
            continue
        image = claim_value(entity, 'P18')
        rows.append({
            'qid': qid, 'name': name[0].upper() + name[1:], 'kind': kind, 'themes': themes_of(kind, type_text),
            'lat': point[0], 'lon': point[1], 'langs': langs, 'stars': stars_of(langs),
            'type': type_text[:120], 'wikidataDescription': (entity.get('descriptions', {}).get('fr') or {}).get('value', ''),
            'frwiki': (entity.get('sitelinks', {}).get('frwiki') or {}).get('title'),
            'image': image if isinstance(image, str) else None,
        })

    return finish_city(dest, center, city_qid, hand, rows, rejected)


def finish_city(dest, center, city_qid, hand, rows, rejected):
    rows.sort(key=lambda row: (-row['langs'], row['name']))
    kept, counts = [], {}
    for row in rows:
        if len(kept) >= dest.get('perCity', PER_CITY):
            break
        if row['name'] in REJECTED_NAMES:
            rejected.append({'qid': row['qid'], 'name': row['name'], 'langs': row['langs'], 'why': f"relu à la main : {REJECTED_NAMES[row['name']]}"})
            continue
        if counts.get(row['kind'], 0) >= CAPS[row['kind']]:
            continue
        sub = next((name for name, keys in SUBS.items() if has_word(row['type'], keys)), None)
        if sub and counts.get(sub, 0) >= SUBCAPS[sub]:
            continue
        if sub == 'stade' and row['langs'] < STADIUM_MIN_LANGS:
            continue
        twin = duplicate(row['name'], (row['lat'], row['lon']), [(k['name'], k['lat'], k['lon']) for k in kept])
        if twin:
            rejected.append({'qid': row['qid'], 'name': row['name'], 'langs': row['langs'], 'why': f'doublon de {twin}'})
            continue
        counts[row['kind']] = counts.get(row['kind'], 0) + 1
        if sub:
            counts[sub] = counts.get(sub, 0) + 1
        kept.append(row)

    titles = [row['frwiki'] for row in kept if row['frwiki']]
    extracts = {}
    for start in range(0, len(titles), 20):
        data = wiki('fr', titles='|'.join(titles[start:start + 20]), prop='extracts', exintro=1, explaintext=1, exlimit=20)
        for page in data['query']['pages']:
            extracts[page['title']] = page.get('extract', '')
        for item in data['query'].get('normalized', []):
            extracts[item['from']] = extracts.get(item['to'], '')
    final = []
    for row in kept:
        fallback = row['wikidataDescription']
        fallback = fallback[0].upper() + fallback[1:] + '.' if len(fallback) >= 25 else ''
        text = first_sentences(extracts.get(row['frwiki'] or '', ''), fallback)
        if not text:
            rejected.append({'qid': row['qid'], 'name': row['name'], 'langs': row['langs'], 'why': 'pas de texte en français'})
            continue
        row['description'] = text
        row['textFrom'] = 'wikipedia' if text != fallback else 'wikidata'
        final.append(row)
    rejected.sort(key=lambda item: -item['langs'])
    return {'key': dest['key'], 'name': dest['name'], 'aliases': dest['aliases'], 'tz': dest['tz'], 'center': center,
            'wikidata': city_qid, 'radiusKm': dest['radiusKm'], 'handWritten': len(hand), 'places': final,
            'rejected': rejected[:80]}


def ts_string(text):
    return "'" + text.replace('\\', '\\\\').replace("'", "\\'") + "'"


def write_ts(cities):
    lines = [
        '/**',
        ' * FICHIER GÉNÉRÉ par docs/destinations/gen.py : ne pas le modifier à la main.',
        ' * Lieux connus des destinations du « top 100 » (docs/destinations/top100.json), lus sur Wikidata et Wikipédia.',
        ' * Étoiles = notoriété (nombre de langues de Wikipédia). Texte = début de l’article Wikipédia (CC BY-SA 4.0).',
        ' * Ni prix, ni horaires, ni adresse, ni durée : ces sources ne les donnent pas.',
        ' */',
        "import type { CatalogCity, Place } from '@/domain/places';",
        '',
        "import { wikiPlaceFactory } from './build';",
        '',
        'export interface GeneratedCity {',
        '  city: CatalogCity;',
        '  places: Place[];',
        '}',
        '',
        'export const GENERATED_CITIES: readonly GeneratedCity[] = [',
    ]
    for city in cities:
        lines.append('  (() => {')
        lines.append(f"    const p = wikiPlaceFactory({ts_string(city['key'])});")
        lines.append('    return {')
        lines.append('      city: {')
        lines.append(f"        key: {ts_string(city['key'])},")
        lines.append(f"        name: {ts_string(city['name'])},")
        lines.append(f"        aliases: [{', '.join(ts_string(a) for a in city['aliases'])}],")
        lines.append(f"        center: {{ latitude: {city['center'][0]}, longitude: {city['center'][1]} }},")
        lines.append(f"        timezone: {ts_string(city['tz'])},")
        lines.append('      },')
        lines.append('      places: [')
        for row in city['places']:
            if row['name'] in REJECTED_NAMES:
                continue
            kind, row_themes = park_kind(row)
            if kind != row['kind']:
                RECLASSED.append(f"{row['name']} ({city['name']}) : {row['kind']} -> {kind}")
            themes = ', '.join(ts_string(t) for t in row_themes)
            lines.append('        // prettier-ignore')
            lines.append(
                f"        p({ts_string(row['qid'])}, {ts_string(row['name'])}, {ts_string(kind)}, [{themes}], {row['lat']}, {row['lon']}, "
                f"{row['stars']}, {ts_string(row['description'])}, "
                f"{ts_string(row['image']) if row['image'] else 'null'}, "
                f"{ts_string(row['frwiki']) if row['textFrom'] == 'wikipedia' else 'null'}),")
        lines.append('      ],')
        lines.append('    };')
        lines.append('  })(),')
    lines.append('];')
    OUT_TS.write_text('\n'.join(lines) + '\n')


RECLASSED = []


def main():
    if CACHE:
        CACHE.mkdir(parents=True, exist_ok=True)
    RELEVES.mkdir(exist_ok=True)
    destinations = json.loads((HERE / 'top100.json').read_text())['destinations']
    wanted = {float(arg) for arg in sys.argv[1:]}
    for dest in destinations:
        if 'key' not in dest:
            continue
        releve = RELEVES / f"{dest['key']}.json"
        if dest['batch'] in wanted or (not wanted and not releve.exists()):
            print(f"… {dest['name']}", flush=True)
            try:
                city = build_city(dest)
            except (SystemExit, KeyError, IndexError) as error:
                print(f"  ÉCHEC : {error!r}", flush=True)
                continue
            releve.write_text(json.dumps(city, ensure_ascii=False, indent=1) + '\n')
            print(f"  {len(city['places'])} lieux (+ {city['handWritten']} écrits à la main)", flush=True)
    cities = [json.loads((RELEVES / f"{d['key']}.json").read_text()) for d in destinations
              if 'key' in d and (RELEVES / f"{d['key']}.json").exists()]
    # Une ville avec moins de 3 lieux sûrs n'est pas publiée (jamais de remplissage) : son relevé reste.
    thin = [c['name'] for c in cities if len(c['places']) + c.get('handWritten', 0) < 3]
    if thin:
        print('Non publiées (moins de 3 lieux) : ' + ', '.join(thin))
    cities = [c for c in cities if c['name'] not in thin]
    write_ts(cities)
    if RECLASSED:
        print('Rangés en parcs de loisirs : ' + ' ; '.join(RECLASSED))
    print(f"{len(cities)} villes, {sum(len(c['places']) for c in cities)} lieux -> {OUT_TS.relative_to(ROOT)}")


if __name__ == '__main__':
    main()
