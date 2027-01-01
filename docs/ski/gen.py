#!/usr/bin/env python3
"""
Stations de ski du monde entier, relevées sur Wikidata (licence CC0) → src/data/ski/resorts.ts (Europe), resortsAmerica.ts, resortsAsia.ts
et resortsSouth.ts (Océanie et Afrique), GÉNÉRÉS.

RIEN N'EST ÉCRIT DE MÉMOIRE. Pour chaque station, Wikidata donne : le nom, le pays, le point GPS,
l'altitude, le site officiel et les articles Wikipédia. Ce programme ne garde que cela.
Ni prix (forfait, logement), ni enneigement, ni nombre de pistes : Wikidata ne les donne pas, et ils
changent chaque saison. L'app renvoie vers le site officiel ou une recherche web.

    DEST_CACHE=<dossier> python3 -I docs/ski/gen.py
    SKI_ZONE=amerique … : l'Amérique ; SKI_ZONE=asie … : l'Asie ; SKI_ZONE=sud … : l'Océanie et l'Afrique (sans rien toucher au reste)
    SKI_SOURCES=classes … : seulement les fiches « station » de Wikidata (sans parcourir les catégories de Wikipédia)

Ce qui est gardé : nature de l'élément (P31) = une des CLASSES ci-dessous, un point GPS (P625), un pays
(P17) dont le continent (P30) est l'Europe, un point dans le cadre EUROPE_BOX (pas d'outre-mer), et
aucune date de fermeture (P576, P3999). Le relevé complet, avec ce qui est écarté et pourquoi, est
écrit dans docs/ski/releve.json pour relecture.

Limite connue, à dire : Wikidata ne connaît pas TOUTES les stations (les très petites manquent
souvent) ; la liste est « tout ce que Wikidata référence », pas « l'intégralité ».
"""
import json
import math
import os
import re
import sys
import unicodedata
from datetime import date
from pathlib import Path

HERE = Path(__file__).resolve().parent
sys.path.insert(0, str(HERE.parent / 'destinations'))
from gen import FERMES, get, norm, wikidata  # noqa: E402  (mêmes pauses, même cache, même nom d'outil générique)

ROOT = HERE.parent.parent
ZONE = os.environ.get('SKI_ZONE') or 'europe'
# Zone : suffixe du fichier et de la constante, relevé, continents (fiche → nom relu), cadre (ouest, sud, est, nord).
ZONES = {
    'europe': ('', 'RESORT', 'releve.json', {'Q46': 'Europe'}, (-25.0, 34.0, 45.0, 72.0)),
    'amerique': ('America', 'AMERICA', 'releve-amerique.json', {'Q49': 'Amérique du Nord', 'Q18': 'Amérique du Sud'}, (-170.0, -56.0, -50.0, 72.0)),
    'asie': ('Asia', 'ASIA', 'releve-asie.json', {'Q48': 'Asie'}, (25.0, 20.0, 150.0, 72.0)),
    'sud': ('South', 'SOUTH', 'releve-sud.json', {'Q538': 'Océanie', 'Q55643': 'Océanie', 'Q15': 'Afrique'}, (-20.0, -50.0, 180.0, 38.0)),
}
SUFFIX, CONSTANT, REPORT_NAME, _, _ = ZONES[ZONE]
OUT = ROOT / 'src' / 'data' / 'ski' / f'resorts{SUFFIX}.ts'
REPORT = HERE / REPORT_NAME
WD = 'https://www.wikidata.org/w/api.php'

# Natures d'élément gardées (libellés relus sur Wikidata par ce programme, voir check_classes).
CLASSES = {
    'Q130003': "station de sports d'hiver",
    'Q3034650': 'domaine skiable',
}
# Seconde source : les articles que Wikipédia (fr, en) range dans ses catégories de stations, pays par pays.
# Un village-station célèbre (Zermatt, Ischgl, Cortina) n'est pas une « station » sur Wikidata, mais il y figure.
CATEGORY_ROOTS = [('fr', "Catégorie:Station de sports d'hiver par pays"), ('en', 'Category:Ski areas and resorts by country')]
# Stations que Wikidata range parmi les montagnes : lues comme un article des catégories (il doit parler de ski), sans parcourir celles-ci.
MOUNTAINS = {
    'sud': {'Q2997639': 'en:Coronet Peak', 'Q1454313': 'en:The Remarkables', 'Q692322': 'en:Mount Hutt', 'Q6920115': 'en:Mount Cheeseman',
            'Q6921928': 'en:Mount Lyford', 'Q5476855': 'en:Fox Peak'},
}.get(ZONE, {})
CATEGORY_DEPTH = 4  # pays → région → département → massif
# On ne descend que dans les sous-catégories qui parlent de stations…
CATEGORY_FOLLOW = ('station', "sports d'hiver", 'ski')
# …et jamais dans celles-ci (stations fermées, sportifs, compétitions, remontées).
CATEGORY_SKIP = ('defunct', 'former', 'ancien', 'disparu', 'fermé', 'skieu', 'skier', 'competition', 'compétition', 'championnat',
                 'championship', 'world cup', 'coupe du monde', 'lift', 'remontée', 'event', 'épreuve', 'jump', 'tremplin',
                 'olympi', 'proposed', 'projet', 'indoor', 'people', 'personnalité', 'club', 'school', 'école', 'race', 'course')
# Natures d'élément (libellés de Wikidata, fr ou en) qui ne sont pas un endroit où l'on part skier.
# Natures (libellés fr / en lus sur Wikidata) qui ne sont pas un endroit où l'on part skier. Comparés en MOTS ENTIERS
# (« lac » ne doit pas écarter « car-free place », ni « district » un chef-lieu), et seulement si la fiche n'est pas
# un lieu habité : voir SETTLEMENT_WORDS.
TYPE_SKIP = ('liste', 'list', 'homonymie', 'disambiguation', 'piste', 'remontée', 'téléphérique', 'télécabine', 'télésiège',
             'funiculaire', 'cable car', 'gondola', 'chairlift', 'ski lift', 'aerial', 'tremplin', 'ski jump', 'saut à ski',
             'ski jumping', 'compétition', 'competition', 'épreuve', 'championnat', 'entreprise', 'company', 'business',
             'société', 'être humain', 'club', 'gare', 'railway', 'chemin de fer', 'tunnel', 'hôtel', 'hotel', 'refuge',
             'aéroport', 'airport', 'altiport', 'stade', 'stadium', 'film', 'événement', 'event', 'organisation',
             'organization', 'association', 'école', 'school', 'route', 'road', 'pays', 'country', 'état', 'state', 'région',
             'region', 'province', 'canton', 'district', 'comté', 'county', 'département', 'land', 'oblast', 'catégorie',
             'category', 'modèle', 'template', 'marque', 'brand', 'forfait', 'ski pass', 'réseau', 'network', 'snowpark',
             'halfpipe', 'patinoire', 'ice rink', 'bobsleigh', 'luge', 'barrage', 'dam', 'lac', 'lake', 'rivière', 'river',
             'parc national', 'national park', 'réserve', 'reserve', 'glacier', 'système montagneux', 'mountain system',
             'flying hill', 'centre commercial', 'shopping', 'structure architecturale', 'built structure',
             'projet architectural', 'architectural project', 'résidu minier', 'tailings', 'cabine de touristes',
             'tourist cabin')
# Natures qui disent un lieu HABITÉ (libellés lus dans le relevé). Un village ou une commune que Wikipédia range parmi
# les stations est un village-station : il est gardé quelles que soient ses autres natures (une commune de Norvège
# est aussi une « organisation » sur Wikidata).
SETTLEMENT_WORDS = ('commune', 'comune', 'municipalité', 'municipality', 'municipio', 'village', 'ville', 'town', 'city',
                    'hameau', 'hamlet', 'localité', 'locality', 'établissement humain', 'settlement', 'ortschaft', 'ortsteil',
                    'frazione', 'fraction', 'quartier', 'quarter', 'neighborhood', 'småort', 'unité urbaine', 'urban area',
                    'lieu sans voitures', 'car-free place', 'place with town rights', 'kreisstadt', 'bourg', 'dorf', 'městys',
                    'daba', 'possiolok', 'posyolok', 'kmetstvo', 'station thermale', 'spa town', 'station intégrée',
                    'station touristique', 'resort')
# Pour tout le reste (montagne, col, vallée, fiche sans nature…) : la catégorie seule ne suffit pas. Le TEXTE de
# l'article rangé parmi les stations doit parler de ski au moins une fois (hors catégories, bandeaux et notes),
# sinon la fiche est écartée. Le début de l'article ne suffit pas à en juger : celui du Kopaonik ou de l'Uludağ ne
# parle que de la montagne. « ski » en mot entier : ni « Karkonoski » ni « Skira » ne comptent.
SKI_TEXT = re.compile(r"(?<![^\W\d_])(?:télé)?ski(?:s|ing|able|ables|eurs?|euses?|ers?|lifts?)?(?![^\W\d_])"
                      r"|sports d['’]hiver|winter sports?|snowboard", re.IGNORECASE)
# Sous-catégories des stations qui ne servent plus : leurs articles sont ÉCARTÉS, même rangés ailleurs comme stations.
CATEGORY_CLOSED = ('defunct', 'former', 'ancien', 'disparu', 'fermé')
# Une ville de plus de 50 000 habitants (P1082) rangée parmi les stations est une ville où l'on skie à côté :
# elle n'est pas présentée comme une « station » (elle reste une destination comme les autres).
CITY_POPULATION = 50000
# Continents de la zone : fiche Wikidata → nom français, relu par check_classes.
CONTINENTS = ZONES[ZONE][3]
# Cadre de l'Europe : écarte l'outre-mer et la Russie d'Asie (ouest, sud, est, nord).
EUROPE_BOX = ZONES[ZONE][4]
LANGS = ['fr', 'en', 'de', 'it', 'es']
# Sans nom dans ces langues : le nom du pays lui-même, s'il s'écrit en lettres latines.
OTHER_LANGS = ['mul', 'ca', 'pt', 'nb', 'nn', 'sv', 'fi', 'da', 'is', 'nl', 'pl', 'cs', 'sk', 'sl', 'hr', 'bs', 'sr-latn', 'sq', 'ro',
               'hu', 'tr', 'et', 'lv', 'lt']
# État d'usage (P5817) dont le libellé français contient un de ces mots : la station ne sert plus.
CLOSED_WORDS = ('fermé', 'abandonn', 'désaffect', 'démoli', 'détruit', 'hors service', 'disparu')
METRE = 'http://www.wikidata.org/entity/Q11573'
# Écartés à la relecture (fiche Wikidata → raison) : jamais corrigé dans le fichier généré.
REJECTED = {
    'Q1792049': 'refuge disparu',  # Kunama Hut
    **FERMES,
    # Lu dans le relevé du 22/12/2026 : pays « Espagne » pour un point GPS situé en Andorre. On n'affirme
    # pas un pays à la place de Wikidata : la fiche est écartée (la station revient par son article Wikipédia).
    'Q137039362': 'pays incohérent sur Wikidata (Pas de la Casa : écrit Espagne, point en Andorre)',
    # Lu dans le relevé : « Wintersport im Harz », un article général sur un massif entier.
    'Q14538243': 'article général (sports d\'hiver dans le Harz), pas une station',
    # Lu dans le relevé complet : l'article anglais « French Alps », rangé parmi les stations (un massif entier).
    'Q1630884': 'massif entier (Alpes françaises), pas une station',
    # Relecture du relevé complet (22/12/2026) : ce que l'article dit lui-même. Un massif entier, un col, un site
    # olympique ou un projet n'est pas une station ; la vraie station est déjà dans la liste sous son nom.
    'Q7548178': "piste de ski couverte (« indoor ski slope », Wikipédia en), pas une station",  # Snow Arena
    'Q7427648': "site olympique de 2006 à Sauze d'Oulx (déjà dans la liste), pas une station",  # Sauze d'Oulx-Jouvencaux
    'Q55615696': "projet (« the area will be developed as a ski resort », Wikipédia en), pas encore une station",  # Karboğazı
    'Q86666408': "col entre Courchevel et Méribel (déjà dans la liste), pas une station",  # Col de la Loze
    'Q747064': "massif entier : ses stations (Cairn Gorm, Lecht, Glenshee) sont dans la liste",  # Cairngorms
    'Q3392962': "massif entier : ses stations (Seli, 3-5 Pigadia) sont dans la liste",  # Vermion
    'Q955286': "massif entier : sa station (Bruncu Spina) est dans la liste",  # Gennargentu
    'Q855526': "massif entier : sa station (Bánkút) est dans la liste",  # Bükk
    'Q743452': "massif entier : sa station (Sljeme) est dans la liste",  # Medvednica
    'Q630782': "massif entier : sa station (Kalavryta) est dans la liste",  # Aroania
    'Q6978160': "massif entier : sa station (Ilgaz) est dans la liste",  # Ilgaz Mountains
    'Q466628': "massif entier : sa station est sur le mont Olympe, déjà dans la liste",  # Massif du Troodos
    'Q61077697': "montagne : sa station (Yedikuyular) est dans la liste",  # Mount Ahır
    'Q3880397': "réserve naturelle : sa station (Bielmonte) est dans la liste",  # Oasi Zegna
    # Relecture du relevé d'Amérique (01/01/2027).
    'Q774941': "plus de station depuis la disparition de son glacier (Wikipédia)",  # Chacaltaya
    'Q1048225': "volcan : sa station est Pucón, dans la liste",  # Villarrica
    'Q61236168': "même station que Q841926",  # Grouse Mountain
    'Q4804209': "parc : sa station (Q4804210) est dans la liste",  # Asessippi
    'Q1337099': "parc : sa station (Q1950718) est dans la liste",  # Mount Seymour
    'Q61144644': "même station que Q14874871",  # Mount Norquay
    'Q115111880': "même station que Q6784644",  # Massif du Sud
    'Q105883515': "même station que Q4950384",  # Bousquet
    'Q49562771': "même station que Q3487194",  # Snowbird
    'Q28128093': "projet d'agrandissement, pas une station",  # Mount Ashland
    'Q138779994': "même station que Q7622271",  # Stratton
    'Q7675614': "partie de Q7675610",  # Tahoe Donner
    'Q7974551': "même station que Q1018140",  # Waterville Valley
    'Q6415898': "même station que Q2171000",  # Kirkwood
    'Q49573873': "ancien nom de Q14716653",  # Mad River Mountain
    # Relecture du relevé d'Asie (01/01/2027).
    'Q140342': "ville : sa station (Tsaghkadzor) est dans la liste",  # Tsakhkadzor
    'Q145715': "ville : sa station (Shahdag) est dans la liste",  # Qusar
    'Q13902043': "village : ses stations (Thaiwoo, Wanlong) sont dans la liste",  # Taizicheng
    'Q55642733': "site olympique de 2022, pas une station",  # Xiaohaituo
    'Q26887401': "col : sa station (Dizin) est dans la liste",  # Dizin Pass
    'Q8061162': "vallée, pas une station",  # Yumthang Valley
    'Q3635042': "village, pas une station",  # Lachung
    'Q6920410': "montagne, pas une station",  # Mont Denjō
    'Q11500721': "montagne : sa station (Madarao Kōgen) est dans la liste",  # Mont Madarao
    'Q6924830': "montagne, pas une station",  # Mont Ōsasa
    'Q80550478': "ski sur sable",  # Tōji Sand
    'Q3190014': "site olympique de 2018, fermé depuis",  # Centre alpin de Jeongseon
    'Q864796': "patinoire : la station voisine (Chimbulak) est dans la liste",  # Medeo
    'Q7497042': "village, pas une station",  # Shimshal
    'Q15186167': "village, pas une station",  # Arang Kel
    'Q7296040': "village, pas une station",  # Rattu
    'Q12831269': "village, pas une station",  # Süymönkul Çokmorov
    'Q3327218': "montagne : sa station (Mratkino Alpine Resort) est dans la liste",  # Mratkino
    'Q2116316': "ville, pas une station",  # Bloudan
}
# Une fiche « station » qui est AUSSI cela n'est pas un endroit où l'on part skier (numéros lus dans le relevé).
ALSO_NOT_A_RESORT = {
    'Q1751323': 'piste couverte',
    'Q483110': 'stade',
    'Q3965305': 'massif des Alpes',
}
# Une fiche « station » qui est AUSSI une commune : son site (P856) est celui de la mairie, pas celui de la
# station. On ne donne alors pas de « Site officiel » (numéros lus dans le relevé : commune française,
# commune d'Italie, communes d'Autriche, commune urbaine de Russie, petite ville).
TOWN_NATURES = {'Q484170', 'Q747074', 'Q1802801', 'Q667509', 'Q15078955', 'Q3957'}
# Même raison, lue dans l'adresse : l'accueil d'un site de mairie (« mairie… », « ville-… », « comune.… »).
TOWN_HALL_HOME = re.compile(r'^https://(?:www\.)?(?:mairie|ville-|comune\.|commune)[^/]*/?$', re.IGNORECASE)
# Nom à lire dans une autre langue que le français (fiche → langue) : le nom français de cette fiche est
# celui d'un parrain (« station de Ski Vodafone »), le nom anglais celui du lieu.
LABEL_LANG = {
    'Q533782': 'en',
}
# Mots qui veulent seulement dire « station de ski » : retirés du nom AFFICHÉ (« station de ski de Bessans »
# → « Bessans », « Kopaonik ski resort » → « Kopaonik »). Le nom complet de Wikidata reste cherchable (autres noms).
ARTICLE = r"(?:de la |de l['’]|de |d['’]|du |des )"
GENERIC_START = [
    r"station de ski\s+" + ARTICLE + "?", r"station de sports d['’]hiver\s+" + ARTICLE + "?", r"station\s+" + ARTICLE,
    r"domaine skiable\s+" + ARTICLE + "?", r"domaine\s+" + ARTICLE,
    r"ski[- ]resort\s+", r"ski[- ]area\s+", r"skigebiet\s+",
    r"estaci[oó]n de esqu[ií]\s+(?:de las |de los |de la |del |de |d['’])?", r"estaci[oó] d['’]esqu[ií]\s+(?:de la |del |de |d['’])?",
    r"estaci[oó]n\s+(?:de las |de los |de la |del |de )", r"centro de esqu[ií]\s+(?:en |de )?",
    r"est[aâ]ncia de (?:esqui|ski)\s+(?:de |da |do )?", r"skiare[aá]l\s+", r"ly[zž]a[rř]sk[eé] st[rř]edisko\s+",
    r"stacja narciarska\s+", r"o[sś]rodek narciarski\s+", r"centrum narciarskie\s+", r"wyci[aą]gi narciarskie\s+",
    r"stazione sciistica\s+(?:di |del |della )?", r"comprensorio sciistico\s+(?:di |del |della )?",
]
GENERIC_END = [r"\s+ski[- ]resort", r"\s+ski[- ]area", r"\s+ski[- ]cent(?:er|re)", r"\s+ski[- ]station",
               r"\s+\((?:skigebiet|ski resort|ski area|skiing area|station de ski)\)"]


def search_all(query):
    """Toutes les fiches d'une recherche Wikidata (500 par demande)."""
    ids, offset = [], 0
    while True:
        # Tri par date de création : l'ordre ne bouge pas d'une page à l'autre (aucune fiche sautée ni lue deux fois).
        data = get(WD, {'action': 'query', 'format': 'json', 'list': 'search', 'srsearch': query, 'srlimit': 500,
                        'sroffset': offset, 'srprop': '', 'srinfo': 'totalhits', 'srsort': 'create_timestamp_asc'})
        hits = data['query']['search']
        ids += [hit['title'] for hit in hits]
        offset = data.get('continue', {}).get('sroffset')
        if not hits or offset is None:
            return ids, data['query']['searchinfo'].get('totalhits', len(ids))


def best_claims(entity, prop):
    """Déclarations valables d'une propriété : rang « préféré » d'abord, jamais « obsolète »."""
    claims = [c for c in entity.get('claims', {}).get(prop, []) if c.get('rank') != 'deprecated'
              and c.get('mainsnak', {}).get('snaktype') == 'value']
    preferred = [c for c in claims if c.get('rank') == 'preferred']
    return preferred or claims


def value_of(claim):
    return claim['mainsnak']['datavalue']['value']


def ended(claim):
    """Une déclaration avec une date de fin (P582) ne vaut plus."""
    return 'P582' in claim.get('qualifiers', {})


def latin(text):
    """Vrai si toutes les lettres sont latines (un nom qu'on peut taper sur un clavier français)."""
    return bool(text) and all('LATIN' in unicodedata.name(ch, '') for ch in text if ch.isalpha())


def label_of(entity, first=None):
    """Le nom français, sinon anglais, allemand, italien, espagnol, sinon un autre nom en lettres latines."""
    labels = entity.get('labels', {})
    for lang in ([first] if first else []) + LANGS + OTHER_LANGS:
        value = labels.get(lang, {}).get('value', '').strip()
        if latin(value):
            return value
    return ''


# Fautes de frappe lues sur Wikidata.
MISSPELT = {'Hachikita Higslands': 'Hachikita Highlands', 'Hanagasa Kogen Ski Rsort': 'Hanagasa Kogen', 'Snow Par Ogna Hotaka': 'Snow Park Ogna Hotaka'}


def display_name(label):
    """Le nom à afficher : sans les mots « station de ski », première lettre en majuscule."""
    name = re.sub(r'\s+', ' ', unicodedata.normalize('NFKC', label)).strip()
    for pattern in GENERIC_START:
        cut = re.sub('^' + pattern, '', name, count=1, flags=re.IGNORECASE)
        if cut != name:
            name = cut
            break
    for pattern in GENERIC_END:
        cut = re.sub(pattern + '$', '', name, count=1, flags=re.IGNORECASE)
        if cut != name:
            name = cut
            break
    name = MISSPELT.get(name.strip(' -–,'), name.strip(' -–,'))
    if name.isupper() and len(name) > 6:  # « CANMORE SKI VILLAGE »
        name = name.title()
    if len(name) < 3:  # il ne resterait rien de reconnaissable : on garde le nom de Wikidata
        name = re.sub(r'\s+', ' ', label).strip()
    return name[:1].upper() + name[1:]


def aliases_of(entity, name, label=''):
    """Autres écritures du nom (nom complet de Wikidata, anglais, allemand, italien, espagnol) : pour la recherche seulement."""
    seen, out = {norm(name)}, []
    for value in [label] + [entity.get('labels', {}).get(lang, {}).get('value', '') for lang in LANGS]:
        key = norm(value)
        if latin(value) and key and key not in seen and '|' not in value and len(value) <= 40:
            seen.add(key)
            out.append(value)
    return out[:3]


def altitudes(entity):
    """Altitudes en mètres données par Wikidata : (bas, haut), ou (la seule, 0), ou (0, 0)."""
    values = []
    for claim in best_claims(entity, 'P2044'):
        value = value_of(claim)
        if value.get('unit') != METRE:
            continue
        try:
            metres = round(float(value['amount']))
        except (KeyError, ValueError):
            continue
        if 0 < metres < 5000:
            values.append(metres)
    if not values:
        return 0, 0
    low, high = min(values), max(values)
    return (low, high) if high - low >= 50 else (low, 0)


def population(entity):
    """Nombre d'habitants écrit sur Wikidata (P1082), le plus grand des chiffres valables ; 0 s'il n'y en a pas."""
    values = []
    for claim in best_claims(entity, 'P1082'):
        try:
            values.append(int(float(value_of(claim)['amount'])))
        except (KeyError, TypeError, ValueError):
            continue
    return max(values, default=0)


def word_in(word, label):
    """Vrai si `word` est un MOT ENTIER du libellé (jamais un morceau de mot)."""
    return re.search(r'(?<![^\W\d_])' + re.escape(word) + r'(?![^\W\d_])', label) is not None


def settlement_word(types):
    """Premier mot de SETTLEMENT_WORDS trouvé dans les natures : la fiche est un lieu habité."""
    return next((word for label in types for word in SETTLEMENT_WORDS if word_in(word, label)), None)


def skip_word(types):
    """(mot, libellé) de la première nature qui n'est pas un endroit où l'on part skier, sinon None."""
    return next(((word, label) for label in types for word in TYPE_SKIP if word_in(word, label)), None)


def read_texts(lang, titles):
    """Texte (wikicode) de chaque article de Wikipédia : {titre: texte}."""
    texts = {}
    for start in range(0, len(titles), 25):
        part, more = titles[start:start + 25], {}
        while True:
            data = get(wiki_api(lang), {'action': 'query', 'format': 'json', 'formatversion': 2, 'prop': 'revisions',
                                        'rvprop': 'content', 'rvslots': 'main', 'titles': '|'.join(part), **more})
            for page in data.get('query', {}).get('pages', []):
                if page.get('revisions'):
                    texts[page['title']] = page['revisions'][0]['slots']['main']['content']
            if 'continue' not in data:
                break
            more = data['continue']
        print(f'  {lang} articles lus {min(start + 25, len(titles))}/{len(titles)}', flush=True)
    return texts


def speaks_of_ski(text):
    """Vrai si l'article parle de ski AILLEURS que dans ses catégories, ses notes et ses bandeaux (modèles d'une ligne)."""
    text = re.sub(r'\[\[\s*(?:Catégorie|Category)\s*:[^\]]*\]\]', ' ', text, flags=re.IGNORECASE)
    text = re.sub(r'<ref[^>]*/>|<ref[^>]*>.*?</ref>', ' ', text, flags=re.DOTALL)
    text = re.sub(r'\{\{[^{}\n]*\}\}', ' ', text)
    return SKI_TEXT.search(text) is not None


def name_key(name):
    """Nom comparé pour les doublons : sans espace ni trait d'union, et sans « Mont », « Mount », « Monte » ou « Pic » devant."""
    return re.sub(r'^(?:mont|mount|monte|pic) (?=.)', '', norm(name)).replace(' ', '')


def website_of(entity):
    for claim in best_claims(entity, 'P856'):
        url = str(value_of(claim)).strip()
        if ended(claim) or ' ' in url or '"' in url or len(url) > 120:
            continue
        if url.startswith('http://'):
            url = 'https://' + url[len('http://'):]  # même site, en connexion chiffrée (l'app n'ouvre que du https)
        if TOWN_HALL_HOME.match(url):
            continue  # l'accueil du site d'une mairie n'est pas le site de la station
        if url.startswith('https://'):
            return url
    return ''


def wikipedias(entity):
    """Nombre de Wikipédia qui ont un article (notoriété), et le titre français."""
    links = entity.get('sitelinks', {})
    count = sum(1 for key in links if key.endswith('wiki') and key not in ('commonswiki', 'specieswiki', 'metawiki', 'wikidatawiki',
                                                                           'sourceswiki', 'mediawikiwiki', 'foundationwiki'))
    return count, links.get('frwiki', {}).get('title', '')


def distance_km(a, b):
    lat1, lon1, lat2, lon2 = map(math.radians, (a[0], a[1], b[0], b[1]))
    h = math.sin((lat2 - lat1) / 2) ** 2 + math.cos(lat1) * math.cos(lat2) * math.sin((lon2 - lon1) / 2) ** 2
    return 2 * 6371 * math.asin(math.sqrt(h))


def read_entities(ids, props, languages, size=50):
    """Fiches Wikidata, TOUTES : une réponse trop lourde est coupée sans prévenir (les fiches des pays
    sont énormes), alors ce qui manque est redemandé par plus petits paquets, puis une fiche à la fois."""
    found = {qid: entity for qid, entity in wikidata(ids, props, languages).items() if 'missing' not in entity} if size == 50 else {}
    missing = [qid for qid in ids if qid not in found]
    for step in ([10, 1] if size == 50 else [size, 1]):
        for start in range(0, len(missing), step):
            chunk = missing[start:start + step]
            data = get('https://www.wikidata.org/w/api.php', {
                'action': 'wbgetentities', 'format': 'json', 'ids': '|'.join(chunk), 'props': props, 'languages': languages})
            found.update({qid: entity for qid, entity in data.get('entities', {}).items() if 'missing' not in entity})
        missing = [qid for qid in ids if qid not in found]
        if not missing:
            break
    if missing:
        raise SystemExit(f'fiches illisibles sur Wikidata : {missing[:10]} ({len(missing)})')
    return found


def wiki_api(lang):
    return f'https://{lang}.wikipedia.org/w/api.php'


def europe_countries():
    """Pays dont le continent (P30) est l'Europe sur Wikidata : {fiche: tous ses noms fr et en}."""
    ids = []
    for kind in ('Q6256', 'Q3624078'):  # « pays », « État souverain »
        for continent in CONTINENTS:
            found, _ = search_all(f'haswbstatement:P30={continent} haswbstatement:P31={kind}')
            ids += [qid for qid in found if qid not in ids]
    names = {}
    for qid, entity in read_entities(ids, 'labels|aliases', 'fr|en').items():
        values = [entity.get('labels', {}).get(lang, {}).get('value', '') for lang in ('fr', 'en')]
        values += [alias['value'] for lang in ('fr', 'en') for alias in entity.get('aliases', {}).get(lang, [])]
        names[qid] = sorted({value for value in values if len(value) >= 4})
    return names


def category_members(lang, title):
    """Articles et sous-catégories d'une catégorie, avec la fiche Wikidata de chacun."""
    pages, more = [], {}
    while True:
        data = get(wiki_api(lang), {'action': 'query', 'format': 'json', 'formatversion': 2, 'generator': 'categorymembers',
                                    'gcmtitle': title, 'gcmlimit': 500, 'gcmtype': 'subcat|page', 'prop': 'pageprops',
                                    'ppprop': 'wikibase_item', **more})
        pages += data.get('query', {}).get('pages', [])
        if 'continue' not in data:
            return pages
        more = data['continue']


def category_pages(lang, root, country_names):
    """Articles rangés sous la catégorie des stations d'un pays d'Europe : {fiche Wikidata: « langue:titre »}."""
    found, seen, followed, ignored, queue, closed = {}, set(), [], [], [], {}
    for page in category_members(lang, root):
        if page.get('ns') != 14:
            continue
        name = page['title'].split(':', 1)[1]
        plain = re.sub(r'\s*\([^)]*\)$', '', name)
        if any(plain.endswith(' ' + country) or plain.endswith('’' + country) or plain.endswith("'" + country) for country in country_names):
            queue.append((page['title'], 1))
            followed.append(name)
        else:
            ignored.append(name)
    while queue:
        title, depth = queue.pop(0)
        if title in seen:
            continue
        seen.add(title)
        for page in category_members(lang, title):
            low = page['title'].lower()
            if page.get('ns') == 14:
                if any(word in low for word in CATEGORY_CLOSED) and page['title'] not in seen:
                    seen.add(page['title'])
                    for old in category_members(lang, page['title']):
                        qid = old.get('pageprops', {}).get('wikibase_item')
                        if old.get('ns') == 0 and qid:
                            closed.setdefault(qid, f"{lang}:{page['title'].split(':', 1)[1]}")
                elif depth < CATEGORY_DEPTH and any(word in low for word in CATEGORY_FOLLOW) and not any(word in low for word in CATEGORY_SKIP):
                    queue.append((page['title'], depth + 1))
            elif page.get('ns') == 0:
                qid = page.get('pageprops', {}).get('wikibase_item')
                if qid:
                    found.setdefault(qid, f"{lang}:{page['title']}")
        print(f'  {lang} {len(seen)} catégories, {len(found)} articles, {len(closed)} dans les anciennes stations', flush=True)
    return found, followed, ignored, sorted(seen), closed


def check_classes():
    """Relit sur Wikidata le libellé de chaque nature gardée et celui du continent : rien de mémoire."""
    entities = wikidata([*CLASSES, *CONTINENTS], 'labels', 'fr|en')
    for qid, expected in CLASSES.items():
        got = entities[qid]['labels'].get('fr', {}).get('value') or entities[qid]['labels'].get('en', {}).get('value')
        if got != expected:
            raise SystemExit(f'{qid} : Wikidata dit « {got} », le programme attend « {expected} »')
    for qid, name in CONTINENTS.items():
        if entities[qid]['labels']['fr']['value'] != name:
            raise SystemExit(f'{qid} n\'est pas « {name} »')


def main():
    check_classes()
    ids, totals = [], {}
    for qid in CLASSES:
        found, total = search_all(f'haswbstatement:P31={qid}')
        totals[qid] = {'annoncées': total, 'lues': len(found)}
        ids += [item for item in found if item not in ids]
    by_class = set(ids)
    # Seconde source : les catégories de Wikipédia, pour les pays d'Europe seulement.
    # SKI_SOURCES=classes : seulement les fiches « station » de Wikidata (relevé rapide, sans les catégories).
    roots = [] if os.environ.get('SKI_SOURCES') == 'classes' else CATEGORY_ROOTS
    country_names = sorted({name for names in europe_countries().values() for name in names}) if roots else []
    by_category, walked, closed_by_category, every_article = {}, {}, {}, {}
    for lang, root in roots:
        found, followed, ignored, visited, closed = category_pages(lang, root, country_names)
        walked[lang] = {'pays suivis': followed, 'pays ignorés': ignored, 'catégories': len(visited), 'articles': len(found),
                        'anciennes stations': len(closed)}
        for qid, where in found.items():
            by_category.setdefault(qid, where)
            every_article.setdefault(qid, []).append(where)  # le même lieu peut être rangé en français ET en anglais
        for qid, where in closed.items():
            closed_by_category.setdefault(qid, where)
    for qid, where in MOUNTAINS.items():
        by_category.setdefault(qid, where)
        every_article.setdefault(qid, []).append(where)
    # Triés : les mêmes demandes d'une fois sur l'autre, donc relues dans la mémoire du disque sans réseau.
    ids += sorted(qid for qid in by_category if qid not in by_class)
    print(f'{len(ids)} fiches à lire', totals, {lang: (w['catégories'], w['articles']) for lang, w in walked.items()}, flush=True)
    entities = read_entities(ids, 'labels|claims|sitelinks', '|'.join(LANGS + OTHER_LANGS))
    # Nature (P31) des articles venus des catégories : libellés lus sur Wikidata, pour écarter ce qui n'est pas un lieu.
    type_ids = sorted({value_of(claim)['id'] for qid in ids if qid not in by_class for claim in best_claims(entities.get(qid, {}), 'P31')})
    type_labels = {qid: ' / '.join(entity.get('labels', {}).get(lang, {}).get('value', '') for lang in ('fr', 'en')).lower()
                   for qid, entity in read_entities(type_ids, 'labels', 'fr|en').items()} if type_ids else {}
    if any(counts['annoncées'] != counts['lues'] for counts in totals.values()):
        print('ATTENTION : toutes les fiches annoncées n\'ont pas été lues', totals, flush=True)

    # État d'usage (P5817) : libellés lus sur Wikidata, pour écarter ce qui ne sert plus.
    state_ids = sorted({value_of(claim)['id'] for entity in entities.values() for claim in best_claims(entity, 'P5817')})
    states = {qid: entity.get('labels', {}).get('fr', {}).get('value') or entity.get('labels', {}).get('en', {}).get('value', qid)
              for qid, entity in read_entities(state_ids, 'labels', 'fr|en').items()} if state_ids else {}

    # Pays : code ISO (P297) et continent (P30), lus sur la fiche du pays.
    country_ids = sorted({value_of(claim)['id'] for entity in entities.values() for claim in best_claims(entity, 'P17')})
    countries = {}
    for qid, entity in read_entities(country_ids, 'labels|claims', 'fr|en', size=4).items():
        iso = [value_of(claim) for claim in best_claims(entity, 'P297')]
        continents = {value_of(claim)['id'] for claim in best_claims(entity, 'P30')}
        countries[qid] = {'iso': iso[0] if iso else '', 'europe': bool(continents & set(CONTINENTS)),
                          'name': entity.get('labels', {}).get('fr', {}).get('value', qid)}

    def nature_labels(entity):
        return [type_labels.get(value_of(claim)['id'], '') for claim in best_claims(entity, 'P31')]

    # Montagnes, cols, vallées et fiches sans nature rangés parmi les stations : on lira le texte de leur article.
    to_read = {}
    for qid in by_category:
        labels = nature_labels(entities.get(qid, {}))
        if qid not in by_class and qid not in REJECTED and qid not in closed_by_category and not settlement_word(labels) and not skip_word(labels):
            for where in every_article[qid]:
                lang, title = where.split(':', 1)
                to_read.setdefault(lang, []).append(title)
    articles = {lang: read_texts(lang, sorted(titles)) for lang, titles in sorted(to_read.items())}

    kept, rejected = [], []
    west, south, east, north = EUROPE_BOX
    for qid in ids:
        entity = entities.get(qid, {})
        label = label_of(entity, LABEL_LANG.get(qid))
        name = display_name(label) if label else ''

        def reject(reason):
            rejected.append({'id': qid, 'name': name, 'reason': reason})

        if qid in REJECTED:
            reject(REJECTED[qid])
            continue
        if qid in closed_by_category:
            reject(f"fermée d'après Wikipédia ({closed_by_category[qid]})")
            continue
        resort = qid in by_class
        natures = {value_of(claim)['id'] for claim in best_claims(entity, 'P31')}
        other = next((ALSO_NOT_A_RESORT[nature] for nature in sorted(natures) if nature in ALSO_NOT_A_RESORT), None)
        if other:
            reject(f'pas une station ({other})')
            continue
        types = []
        if not resort:
            types = nature_labels(entity)
            if not settlement_word(types):
                bad = skip_word(types)
                if bad:
                    reject(f"pas une station ({bad[0]} : {by_category[qid]})")
                    continue
                if not any(speaks_of_ski(articles.get(where.split(':', 1)[0], {}).get(where.split(':', 1)[1], '')) for where in every_article[qid]):
                    reject(f"l'article ne parle pas de ski, seule sa catégorie le dit ({' ; '.join(every_article[qid])})")
                    continue
            people = population(entity)
            if people > CITY_POPULATION:
                reject(f"grande ville ({people} habitants : {by_category[qid]})")
                continue
        # Le pays d'abord : le relevé dit ainsi combien de stations d'EUROPE sont écartées, et pourquoi.
        places = [value_of(claim)['id'] for claim in best_claims(entity, 'P17') if not ended(claim)]
        country = next((countries[q] for q in places if countries.get(q, {}).get('europe') and countries[q]['iso']), None)
        if not country:
            reject('hors d\'Europe : ' + ', '.join(countries.get(q, {}).get('name', q) for q in places) if places else 'sans pays')
            continue
        if not name or len(name) > 40:
            reject(f"sans nom lisible ({country['name']})")
            continue
        if best_claims(entity, 'P576') or best_claims(entity, 'P3999'):
            reject('fermée (date de fermeture sur Wikidata)')
            continue
        usage = [states.get(value_of(claim)['id'], '') for claim in best_claims(entity, 'P5817')]
        if any(word in state.lower() for state in usage for word in CLOSED_WORDS):
            reject(f"ne sert plus ({', '.join(usage)})")
            continue
        points = best_claims(entity, 'P625')
        if not points:
            reject(f"sans point GPS ({country['name']})")
            continue
        point = value_of(points[0])
        if point.get('globe', '').rsplit('/', 1)[-1] != 'Q2':
            reject('point hors de la Terre')
            continue
        lat, lon = round(point['latitude'], 4), round(point['longitude'], 4)
        if not (west <= lon <= east and south <= lat <= north):
            reject('hors du cadre de l\'Europe (outre-mer, Asie)')
            continue
        low, high = altitudes(entity)
        fame, frwiki = wikipedias(entity)
        # Le site d'un village est celui de sa mairie, pas celui de la station : on ne le donne que pour une vraie fiche « station ».
        website = website_of(entity) if resort and not (natures & TOWN_NATURES) else ''
        kept.append({'id': qid, 'name': name, 'country': country['iso'], 'countryName': country['name'], 'lat': lat, 'lon': lon,
                     'low': low, 'high': high, 'fame': fame, 'website': website, 'wikipedia': frwiki,
                     'aliases': aliases_of(entity, name, label), 'resort': resort, 'from': 'Wikidata' if resort else by_category[qid],
                     'types': types})

    # Deux fiches pour la même station (même nom, à moins de 5 km) : la plus connue reste. « Mont Erciyes » et
    # « Erciyes », « Cairn Gorm » et « Cairngorm » sont le même nom (voir name_key).
    # La vraie fiche « station » passe avant le village du même nom ; elle garde la notoriété du plus connu des deux.
    kept.sort(key=lambda r: (not r['resort'], -r['fame'], r['name'], r['id']))
    unique = []
    for row in kept:
        # Deux vraies fiches « station » : 5 km. Dès qu'une des deux vient des catégories (village, montagne) : 15 km.
        twin = next((u for u in unique if name_key(u['name']) == name_key(row['name']) and u['country'] == row['country']
                     and distance_km((u['lat'], u['lon']), (row['lat'], row['lon'])) < (5 if u['resort'] and row['resort'] else 15)), None)
        if twin:
            twin['fame'] = max(twin['fame'], row['fame'])
            twin['wikipedia'] = twin['wikipedia'] or row['wikipedia']
            if not twin['low']:
                twin['low'], twin['high'] = row['low'], row['high']
            rejected.append({'id': row['id'], 'name': row['name'], 'reason': f"doublon de {twin['id']}"})
        else:
            unique.append(row)
    if SUFFIX:  # la Turquie et l'ouest de la Russie sont déjà dans la liste d'Europe : jamais deux fois la même station
        europe = set(re.findall(r'^  \["(Q\d+)"', (ROOT / 'src' / 'data' / 'ski' / 'resorts.ts').read_text(encoding='utf-8'), re.M))
        unique = [row for row in unique if row['id'] not in europe]
    unique.sort(key=lambda r: (r['country'], norm(r['name']), r['id']))

    by_country = {}
    for row in unique:
        by_country.setdefault(f"{row['country']} {row['countryName']}", []).append(row['name'])
    reasons = {}
    for row in rejected:
        key = row['reason'].split(' de Q')[0].split(' : ')[0].split(' (')[0]
        reasons[key] = reasons.get(key, 0) + 1
    sources = {'fiches « station » de Wikidata': sum(1 for r in unique if r['resort']),
               'catégories de Wikipédia': sum(1 for r in unique if not r['resort'])}
    REPORT.write_text(json.dumps({'date': date.today().isoformat(), 'classes': CLASSES, 'totaux': totals, 'catégories': walked,
                                  'sources': sources, 'gardées': len(unique),
                                  'venues des catégories (à relire)': [
                                      {'id': r['id'], 'name': r['name'], 'country': r['country'], 'from': r['from'], 'types': r['types'], 'fame': r['fame']}
                                      for r in unique if not r['resort']],
                                  'écartées': reasons, 'états_d_usage': states, 'par_pays': {k: {'nombre': len(v), 'noms': v} for k, v in sorted(by_country.items())},
                                  'détail_écartées': rejected}, ensure_ascii=False, indent=1) + '\n', encoding='utf-8')

    lines = [json.dumps([r['id'], r['name'], r['country'], r['lat'], r['lon'], r['low'], r['high'], r['fame'], r['website'], r['wikipedia'],
                         '|'.join(r['aliases'])], ensure_ascii=False, separators=(',', ':')) for r in unique]
    OUT.parent.mkdir(parents=True, exist_ok=True)
    OUT.write_text(
        '// GÉNÉRÉ par docs/ski/gen.py depuis Wikidata (CC0) — ne pas modifier à la main.\n'
        '// Une ligne = fiche Wikidata, nom, pays, latitude, longitude, altitude basse, altitude haute,\n'
        '// notoriété, site officiel, article Wikipédia fr, autres noms. Voir src/domain/skiResorts.ts.\n'
        "import type { SkiResortRow } from '@/domain/skiResorts';\n\n"
        + ('' if SUFFIX else f"/** Jour du relevé sur Wikidata. */\nexport const SKI_RESORTS_DATE = '{date.today().isoformat()}';\n\n") +
        '// prettier-ignore\n'
        f'export const SKI_{CONSTANT}_ROWS: readonly SkiResortRow[] = [\n' + ''.join(f'  {line},\n' for line in lines) + '];\n',
        encoding='utf-8')
    print(f'{len(unique)} stations dans {len(by_country)} pays → {OUT.relative_to(ROOT)} ; {sources} ; écartées : {reasons}')
    for key, names in sorted(by_country.items(), key=lambda item: -len(item[1])):
        print(f'  {key:<28} {len(names)}')


if __name__ == '__main__':
    main()
