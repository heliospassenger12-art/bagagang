#!/usr/bin/env python3
"""
Prépare les « plans des lignes » des villes sans direct : métros, trams, trains de banlieue, funiculaires, téléphériques, bateaux.

    python3 -I docs/transports/direct/osm.py relever <dossier>        # télécharge, une ville à la fois (long)
    python3 -I docs/transports/direct/osm.py fabriquer <dossier> [ville…]

Source : OpenStreetMap (© ses contributeurs, licence ODbL), relations « route » de chaque ville de villes.json.
Rien n'est inventé : noms, couleurs, tracés et arrêts sont ceux qu'OpenStreetMap contient ; ce qui n'y est pas reste
vide. Les bus n'y sont pas : il y en a trop pour un plan lisible, et leurs lignes sont dans l'écran « Transports ».
Les trains : seulement ceux que `trains` (villes.json) nomme (RER, S-Bahn…), jamais les grandes lignes.

Résultats, FABRIQUÉS (ne pas les modifier à la main) :
  public/transit/<ville>.json          le plan, dans la même forme que ceux de gen.py ; à garder sous ODbL
  src/data/transport/linePlans.ts      la liste des villes qui en ont un
Une ligne douteuse s'écarte dans REJECTED, avec sa raison.
"""
import collections
import datetime
import gzip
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

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
from gen import OUT, encode, simplify  # noqa: E402  (même dossier, même forme de fichier)

INDEX = os.path.join(HERE, '..', '..', '..', 'src', 'data', 'transport', 'linePlans.ts')
SERVER = 'https://overpass.openstreetmap.fr/api/interpreter'
MODES = 'subway|light_rail|tram|funicular|monorail|ferry|aerialway'
# Serveur gratuit et partagé : une demande à la fois, une longue pause entre deux.
PAUSE = 38

TOLERANCE = 3.0
# Un train va loin et droit : son tracé supporte d'être un peu plus simple, le fichier reste léger.
TRAIN_TOLERANCE = 8.0
# Deux morceaux d'un tracé plus proches que ça se touchent ; au-delà, c'est un trou et on ne le remplit pas.
JOIN = 60
# Le même nom si près : un seul arrêt (les deux quais, ou deux lignes au même endroit).
SAME_STOP = 60
SAME_STOP_ON_LINE = 300
# Le long quai d'une gare : deux points du même nom y sont plus loin l'un de l'autre.
SAME_STATION = 400
# Un chemin de plus n'est gardé que s'il passe ailleurs sur au moins cette longueur, ou s'il dessert un arrêt de plus
# (à plus de NEW_STOP mètres de tous les arrêts déjà connus de la ligne : sinon, c'est le quai d'en face).
BESIDE = 45
FRESH = 250
NEW_STOP = 120
# Les trains d'une même ligne changent de voie d'une gare à l'autre : ce n'est pas une branche.
TRAIN_FRESH = 1500
TRAIN_NEW_STOP = 400
# Un bateau de ville : tout son trajet reste près du centre.
BOAT_KM = 25
# Un train de la ville passe à moins de ça de son centre (`trainsKm` pour une ville où il en part de plus loin).
TRAINS_KM = 4
# Le numéro d'une ligne est parfois un nom : « Hammersmith & City ».
LONGEST = 18
KINDS = ['metro', 'tram', 'train', 'funicular', 'cable', 'boat']

# Relations écartées après les avoir regardées : numéro OpenStreetMap → raison.
REJECTED = {
    23144729: 'ancienne ligne Strasbourg – Ottrott, disparue',
    6794367: 'navette de Lyon, les soirs de match seulement',
    6794369: 'navette de Lyon, les soirs de match seulement',
    7282595: 'Bergen : les travaux de la ligne 2, pas une ligne',
    7282413: 'Bergen : les travaux de la ligne 2, pas une ligne',
    7282483: 'Bergen : les travaux de la ligne 2, pas une ligne',
    7282591: 'Bergen : les travaux de la ligne 2, pas une ligne',
    11728324: 'Zurich : navette de l’aéroport, après les contrôles',
    11728325: 'Zurich : navette de l’aéroport, après les contrôles',
    4743112: 'Zurich : un autre lac, hors de la ville',
    14537610: 'Karlsruhe : trams de renfort, vers le dépôt',
    1826305: 'Turin : croisière sur le Pô, rien ne dit qu’elle navigue encore',
    8866705: 'Dubaï : navette de l’aéroport, après les contrôles',
    8690452: 'Dubaï : navette de l’aéroport, après les contrôles',
    7826308: 'Dubaï : trois arrêts d’un vieux tramway, rien ne dit qu’il roule encore',
    7826309: 'Dubaï : trois arrêts d’un vieux tramway, rien ne dit qu’il roule encore',
    19407241: 'Bangkok : trains en renfort sur un bout de la ligne Silom',
    19407242: 'Bangkok : trains en renfort sur un bout de la ligne Silom',
    **{number: 'Helsinki : le tram des ponts, rien ne dit qu’il roule déjà' for number in (23140317, 23140318, 23140682, 23140697)},
    9069258: 'Tokyo : la ligne Chūō entière, jusqu’à Shiojiri : une grande ligne',
    9069259: 'Tokyo : la ligne Chūō entière, jusqu’à Shiojiri : une grande ligne',
    # Le tunnel est déjà dessiné avec la vraie ligne de métro.
    **{number: 'Tokyo : train de banlieue ou d’aéroport qui continue dans le métro' for number in (
        3159234, 9434683, 3340253, 11561062, 9393678, 10023807, 10023808, 10025434, 10025435, 12184302, 12184335, 12184336, 12185778, 12185878, 10025510, 10025511,
        10021119, 10021165, 10025573, 10025574, 10032124, 10032126, 10032466, 10032467, 10036862, 10036863, 10036878, 12250869, 12250870, 12250871, 12250873)},
}
# Des numéros entiers : ville et numéro → raison.
REJECTED_LINES = {
    ('karlsruhe', 'E'): 'Karlsruhe : trams de renfort (« Einsatzwagen »), entrées et sorties du dépôt',
    ('fribourg-en-brisgau', 'SC'): 'Fribourg-en-Brisgau : trams du stade, les soirs de match seulement',
}
# Rangées sous le mauvais mot : le « monorail » de Dresde est un petit funiculaire suspendu ; les lignes 4 et 5 du métro
# léger de Tunis ont oublié de dire leur réseau ; le « Tünel » d'Istanbul (F2) est son vieux funiculaire sous terre.
KIND_FIXES = {2866403: 'funicular', 2866404: 'funicular', 301616: 'funicular', 13313679: 'funicular', 1368401: 'metro', 8501148: 'metro', 1368402: 'metro', 8510679: 'metro'}


def metres(a, b):
    return math.hypot((a[1] - b[1]) * 111320 * math.cos(math.radians((a[0] + b[0]) / 2)), (a[0] - b[0]) * 110574)


def plain(text):
    """« Saint-Denis – Université » et « Saint-Denis Université » : le même nom."""
    text = unicodedata.normalize('NFD', text).lower()
    return ' '.join(re.sub(r'[^\w]+', ' ', ''.join(c for c in text if not unicodedata.combining(c))).split())


# ---------------------------------------------------------------------------
# Lecture d'une relation
# ---------------------------------------------------------------------------

def chain(pieces):
    """Met bout à bout les voies d'une ligne, dans l'ordre et dans le bon sens. Rend un ou plusieurs morceaux."""
    parts, current, alone = [], [], False
    for piece in pieces:
        if len(piece) < 2:
            continue
        if not current:
            current, alone = list(piece), True
            continue
        ends = [(metres(current[-1], piece[0]), False, False), (metres(current[-1], piece[-1]), False, True)]
        if alone:
            ends += [(metres(current[0], piece[0]), True, False), (metres(current[0], piece[-1]), True, True)]
        away, turn_first, turn = min(ends)
        if away > JOIN:
            parts.append(current)
            current, alone = list(piece), True
            continue
        if turn_first:
            current.reverse()
        current += list(reversed(piece)) if turn else list(piece)
        alone = False
    if current:
        parts.append(current)
    # Points répétés à chaque raccord.
    return [[p for i, p in enumerate(part) if i == 0 or p != part[i - 1]] for part in parts]


def latin(text):
    """Un nom que tout le monde peut lire : surtout des lettres latines (ou pas de lettres du tout)."""
    letters = [c for c in text if c.isalpha()]
    return sum('LATIN' in unicodedata.name(c, '') for c in letters) * 2 >= len(letters)


NAMES = ('name:fr', 'name:sr-Latn', 'int_name', 'name:en', 'name:latin', 'name:ja-Latn', 'name:ja_rm', 'name:el-Latn', 'name:ar-Latn', 'name:zgh-Latn')


# « Lewisham Platform 6 », « Zattere "B" » : le quai n'est pas le nom de l'arrêt.
QUAY = re.compile(r'\s*[,(–-]?\s*\b(?:platforms?|gleis|spoor|perron|quai|voie|vía|nástupiště|peron)\s*\d+\w?(?:\s*(?:&|and|/|,|-)\s*\d+)?\)?$|\s*"[A-Z]\d?"$|\s*\([A-Z]\)$'
                  # « Mantes-la-Jolie - Voie H », « Am Brill, Bussteig/Gleis B », « Atocha - Vía » (mais « Gran Vía » est un nom), « Pihlajasaari: laituri 2 ».
                  r'|\s*[,(–-]\s*(?:voie|(?:bussteig/)?gleis)\s*[A-Z]\)?$|(?<!\bgran)\s*-?\s+vía$|:\s*laituri(?:\s*\d+)?$'
                  # Bucarest et Riga : « … - montée », « … - descente ».
                  r'|\s+-\s+(?:urcare|cobor[âa]re|izkāpšana|iekāpšana)$', re.I)


def half(name):
    """« Bab Lamrissa باب لمريسة » : les deux écritures à la suite ; on garde celle que tout le monde lit."""
    words = name.split()
    strange = [i for i, word in enumerate(words) if not latin(word)]
    for part in (words[:strange[0]], words[strange[-1] + 1:]) if strange else ():
        if any(c.isalpha() for word in part for c in word):
            return ' '.join(part).strip(' -–/(,')
    return name


def name_of(tags, french):
    """Le nom écrit sur place ; en lettres latines s'il existe aussi ainsi (« Σύνταγμα » → « Syntagma »)."""
    name = ' '.join((tags.get('name') or '').split())
    if french and tags.get('name:fr'):
        name = ' '.join(tags['name:fr'].split())
    elif not name or not latin(name):
        name = next((' '.join(tags[key].split()) for key in NAMES if tags.get(key) and latin(tags[key])), name)
    name = half(name)
    return QUAY.sub('', name) or name


def readings(nodes, french):
    """« 池袋 » sans traduction sur un quai, « Ikebukuro » sur celui d'à côté : le même nom, écrit des deux façons."""
    said = collections.defaultdict(collections.Counter)
    for node in nodes.values():
        tags = node.get('tags') or {}
        name = ' '.join((tags.get('name') or '').split())
        if name and not latin(name) and latin(name_of(tags, french)):
            said[QUAY.sub('', name)][name_of(tags, french)] += 1
    return {name: count.most_common(1)[0][0] for name, count in said.items()}


CSS = {
    'red': 'FF0000', 'green': '008000', 'blue': '0000FF', 'yellow': 'FFD400', 'orange': 'FFA500', 'purple': '800080', 'violet': '8F3FAF', 'brown': '8B4513',
    'black': '1F1F1F', 'grey': '808080', 'gray': '808080', 'pink': 'FF8FB0', 'lightblue': '7FC4E8', 'darkblue': '00008B', 'lightgreen': '7ED67E', 'darkgreen': '006400',
    'cyan': '00BCD4', 'magenta': 'D5007F', 'turquoise': '40C4C4', 'maroon': '800000', 'navy': '000080', 'olive': '808000', 'teal': '008080', 'lime': '7AC943',
    'silver': 'A0A0A0', 'gold': 'E0B000', 'white': None, 'darkorange': 'FF8C00', 'skyblue': '6CBFEA', 'beige': 'CDB891', 'salmon': 'FA8072', 'darkred': '8B0000',
    'limegreen': '32CD32', 'crimson': 'DC143C', 'chocolate': 'D2691E', 'royalblue': '4169E1', 'darkcyan': '008B8B', 'indigo': '4B0082', 'aqua': '00BCD4',
}


def color_of(tags):
    value = (tags.get('colour') or tags.get('color') or '').split(';')[0].strip().lower()
    if re.fullmatch(r'#[0-9a-f]{3}', value):
        value = '#' + ''.join(c * 2 for c in value[1:])
    if re.fullmatch(r'#?[0-9a-f]{6}', value):
        value = '#' + value.lstrip('#').upper()
        return None if value == '#FFFFFF' else value
    known = CSS.get(value.replace(' ', '').replace('_', '').replace('-', ''))
    return f'#{known}' if known else None


# « Trains légers » et trams que tout le monde appelle métro (Londres, Francfort, Porto, Rouen…), ou train de banlieue.
METRO_LIKE = re.compile(r'docklands|u-bahn|metropolitano do porto|(?<!west midland )(?<!west midlands )\bm[ée]tro\b(?! ligero)|\brem\b|المترو الخفيف')
TRAIN_LIKE = re.compile(r's-bahn|s-tog|hév|circumvesuviana|cumana|\btgm\b')


def kind_of(tags):
    """Le mot que les gens emploient. Un « train léger » est un tram, sauf les trains de banlieue (S-Bahn…)."""
    # Du nom, seulement ce qui précède le trajet : à Varsovie, le tram 2 va à « Metro Młociny ».
    route, ref, network = tags.get('route'), tags.get('ref') or '', f"{tags.get('network') or ''} {(tags.get('name') or '').split(':')[0]}".lower()
    if route == 'light_rail' and (TRAIN_LIKE.search(network) or tags.get('service') == 'commuter' or re.fullmatch(r'S ?\d+[A-Z]?', ref)):
        return 'train'
    if route in ('light_rail', 'tram') and METRO_LIKE.search(network):
        return 'metro'
    return {'subway': 'metro', 'tram': 'tram', 'light_rail': 'tram', 'monorail': 'metro', 'funicular': 'funicular', 'aerialway': 'cable', 'ferry': 'boat', 'train': 'train'}[route]


# Le « Μ1 » d'Athènes s'écrit avec un M grec : la même lettre, qu'un clavier latin ne trouve pas.
SAME_LETTER = str.maketrans('ΑΒΕΖΗΙΚΜΝΟΡΤΥΧАВЕКМНОРСТУХ', 'ABEZHIKMNOPTYXABEKMHOPCTYX')
# Le numéro n'est parfois écrit que dans le nom : « Tramway T1 : … », « 3600: … », « Färja 282 Saltholmen–… ».
NUMBER = re.compile(r'(?:tramway|tram|m[ée]tro|ligne|linie|line|linea|linha) ([a-z]{0,2}\d{1,3}[a-z]?|[a-z])(?= *(?:[:：(–-]|$))|(?:färja|spårvagn|pendelbåt) (\d{1,3}[a-z]?)\b|(\d{1,4}[a-z]?)(?=: )', re.I)
# Des mots qui ne nomment rien : « Båt: Centralbron → … », « ACTV Linea 5.1 », « River Bus 1 ».
COMMON = set('actv boat ferry bat farja pendelbat sparvagn fahre veer veerdienst bateau navette fluviale vapuru river bus tram tramway tramvaj tramvia tranvia metro subway underground '
             'linie ligne line linea linha linija linja hatti lod funicular funiculaire funicolare teleferik'.split())

OVER, TO_COME = ('disused', 'abandoned', 'razed', 'demolished', 'historic'), ('construction', 'proposed', 'planned')
GONE = (*OVER, 'construction', 'proposed')


def says(tags, words):
    """L'arrêt est-il écrit fermé (OVER) ou à venir (TO_COME) ? « railway=construction », « disused:amenity=ferry_terminal »."""
    if any(tags.get(key) in words for key in ('railway', 'public_transport')):
        return True
    if any(tags.get(key) for key in ('railway', 'highway', 'amenity')):
        return False
    return any(tags.get(f'{word}:{key}') for word in words for key in ('railway', 'public_transport', 'amenity'))


class Route:
    """Une relation : une ligne, dans un sens (ou une de ses variantes)."""

    def __init__(self, relation, nodes, city):
        tags, french = relation['tags'], city.get('french', False)
        self.id, self.tags, self.kind = relation['id'], tags, KIND_FIXES.get(relation['id']) or kind_of(tags)
        self.group = next((one for one in city.get('trains', ()) if all(re.search(value, tags.get(key) or '') for key, value in asked(one).items())), {}) if self.kind == 'train' else {}
        self.name = name_of(tags, french)
        self.network = ' '.join((tags.get('network') or tags.get('operator') or '').split())
        self.ref = ' '.join((tags.get('ref') or '').split())
        if not self.ref:
            said = NUMBER.match(tags.get('name') or '')
            self.ref = next(filter(None, said.groups())) if said else ''
        if not latin(self.ref):
            self.ref = self.ref.translate(SAME_LETTER)
        # « สีลม » : on lira « BTS Silom Line ». « Tram », « Funiculaire » : le mot du genre n'est pas un numéro.
        if not latin(self.ref) or set(plain(self.ref).split()) <= COMMON:
            self.ref = ''
        # « 285 Älvsnabben » : un numéro et un nom.
        both = re.fullmatch(r'(\d+[A-Za-z]?) ([^\W\d_]{4,})', self.ref)
        self.ref, self.said = both.groups() if both else (self.ref, '')
        # « S 1 » à Leipzig, « SFM 1 » et « SFM3 » à Turin, « S-34 » à Anvers : écrits d'un seul tenant, comme sur les quais.
        # « S63;K82 » : le numéro français du même train ne compte pas.
        if self.kind == 'train':
            self.ref = re.sub(r'^([A-Z]{1,3}) (\d+[A-Za-z]?)$', r'\1\2', self.ref)
            self.ref = re.sub(r'^S-(\d+)$', r'S\1', self.ref.split(';')[0])
        # Le métro léger de Londres : cinq services, un seul nom sur les plans.
        if 'docklands' in self.network.lower():
            self.ref = 'DLR'
        self.color = color_of(tags)
        # Lisbonne, Porto : « U SIA-LRO » est un code interne. Les voyageurs parlent de couleur et de terminus.
        self.family = self.color if self.group.get('by') == 'colour' else None
        if self.family:
            self.ref = ''
        self.parts = chain([[(p['lat'], p['lon']) for p in m.get('geometry') or [] if p] for m in relation['members'] if m['type'] == 'way' and not (m.get('role') or '').startswith('platform')])
        found, coming = {'stop': [], 'platform': [], '': []}, 0
        for member in relation['members']:
            mine = member.get('role') or ''
            role = next((role for role in ('stop', 'platform') if mine.startswith(role)), mine)
            if member['type'] != 'node' or 'lat' not in member or role not in found:
                continue
            about = (nodes.get(member['ref']) or {}).get('tags') or {}
            # Un arrêt que la ligne ne dessert plus, ou pas encore : « stop_inactive », ou un quai démoli.
            if mine.endswith('inactive') or says(about, OVER):
                continue
            coming += says(about, TO_COME)
            found[role].append([name_of(about, french), member['lat'], member['lon']])
        # La ligne C du Havre (fin 2027) : ses arrêts sont en travaux. Un ou deux, dans une ligne qui roule : fiche pas à jour.
        self.coming = coming * 2 >= max(1, sum(map(len, found.values())))
        # À Belgrade, chaque arrêt a son quai mais presque aucun n'a son point sur la voie : on lit la liste la plus complète.
        named = {role: sum(1 for visit in visits if visit[0]) for role, visits in found.items()}
        self.visits = next((found[role] for role in found if len(found[role]) >= 2), [])
        if named['platform'] > 1.5 * named['stop'] and self.visits is found['stop']:
            self.visits = found['platform']

    @property
    def unknown_stops(self):
        return sum(1 for name, _, _ in self.visits if name) < 2

    @property
    def drawn_only(self):
        """Une ligne dont on ne connaît que le tracé vaut d'être montrée si elle a un numéro (bateau) ou un nom (funiculaire)."""
        return self.unknown_stops and (self.kind == 'boat' and bool(re.search(r'\d', self.ref) or 0 < len(self.ref) <= 3) or self.kind == 'funicular' and bool(self.name))

    @property
    def length(self):
        return sum(metres(a, b) for part in self.parts for a, b in zip(part, part[1:]))

    def title(self):
        """« Rhônexpress : Part-Dieu => Aéroport » → « Rhônexpress »."""
        if self.family:
            return ''
        if self.said:
            return self.said
        # Aucun arrêt connu, mais ses deux bouts sont écrits : « Kabataş – Kadıköy ».
        if self.drawn_only and self.kind == 'boat' and latin(self.tags.get('from') or '1') and latin(self.tags.get('to') or '1') and self.tags.get('from') and self.tags.get('to'):
            return ' – '.join(' '.join(self.tags[key].split()) for key in ('from', 'to'))
        # « BTS Silom Line (National Stadium → Bang Wa) » : le trajet entre parenthèses ne compte pas.
        whole = re.sub(r'\s*\([^()]*\)', '', self.name).strip() or self.name
        first, *rest = re.split(r'\s*[:：]\s|\s*[:：]$|\s(?:=>|⇒|→|->|–>|<->|↔|⇄|⇔|vers)\s', whole)
        # « 283 Saltholmen → Brännö » : ce qui précède la flèche est un quai, pas un nom.
        if self.ref and self.kind == 'boat' and rest and re.match(r'\s(?:=>|⇒|→|->|–>|<->|↔|⇄|⇔)', whole[len(first):]):
            return ''
        # « 3731: Kleine Rundfahrt » : le nom vient après le numéro.
        name = rest[0] if self.ref and plain(first) == plain(self.ref) and len(rest) == 1 and not re.search(r'\d|\s[-–]\s|\w[-–]\w', rest[0]) else first
        # « Funiculaire de Fourvière (sens montant) », « Hafelekarbahn Bergfahrt »
        name = ' '.join(re.sub(r'\s*\([^)]*\)?$|\s+(?:Berg|Tal)fahrt$', '', name).split()).strip(' -–:')
        # « Artxanda → Castaños » : ses deux bouts, pas son nom. « Funicular de Artxanda » n'est écrit que chez l'exploitant.
        if rest and plain(name) in {plain(visit[0]) for visit in self.visits[:1] + self.visits[-1:]}:
            name = ' '.join((self.tags.get('operator') or '').split())
            return name if self.kind in ('funicular', 'cable', 'boat') and set(plain(name).split()) & COMMON else ''
        words, stops = set(plain(name).split()), [set(plain(visit[0]).split()) for visit in self.visits]
        if words <= COMMON:
            return ''
        if self.ref:
            return self.beside(name, stops)
        # « Marne Bois Bateau-Bus – Desserte semaine » : les variantes d'un même service.
        if len(self.network) > 5 and name.lower().startswith(self.network.lower()):
            return self.network
        # « Petřín – Újezd » : ce n'est pas un nom, ce sont ses arrêts (l'app les écrit déjà).
        return '' if words <= set().union(*stops) and not any(words <= stop for stop in stops) else name

    def beside(self, name, stops):
        """Le nom à écrire à côté du numéro : « 24 », « Polybahn ». Rien s'il ne dit que le réseau, le numéro ou les arrêts."""
        words, empty = name.split(), COMMON | set(plain(self.network).split()) | set(plain(self.ref).split())
        if re.search(r'\d', self.ref) or len(self.ref) <= 3 or self.ref.isupper():
            # « ACTV Linea Notturno Laguna Nord » : seulement « Notturno Laguna Nord » (mais « Funiculaire de Saint-Just » en entier).
            while self.kind == 'boat' and words and set(plain(words[0]).split()) <= empty:
                words.pop(0)
            # « Djurgårdsfärjan 82 » : le numéro est déjà dans la pastille.
            if len(words) > 1 and plain(words[-1]) == plain(self.ref):
                words.pop()
            said = {word for word in plain(' '.join(words)).split()}
            useful = said - empty - set().union(*stops) if self.kind == 'boat' else said - empty
            return ' '.join(words) if any(len(word) > 3 for word in useful) and words[0][0].isupper() and not re.search(r'\s[-–/]\s| to |–\S+–|-\S+-\S+-', name) else ''
        # « Funiculaire » (numéro), « Funiculaire de Montmartre » (nom) : le nom dit déjà tout.
        return name if set(plain(self.ref).split()) < set(plain(name).split()) else ''


# ---------------------------------------------------------------------------
# Une ville
# ---------------------------------------------------------------------------

class Near:
    """Les points déjà dessinés d'une ligne, rangés par cases : « passe-t-on déjà par là ? »"""

    def __init__(self, lat):
        self.kx = 111320 * math.cos(math.radians(lat))
        self.cells = collections.defaultdict(list)

    def flat(self, point):
        return point[1] * self.kx, point[0] * 110574

    def steps(self, part, every):
        for a, b in zip(part, part[1:]):
            (ax, ay), (bx, by) = self.flat(a), self.flat(b)
            count = max(1, int(math.hypot(bx - ax, by - ay) // every))
            for i in range(count):
                yield ax + (bx - ax) * i / count, ay + (by - ay) * i / count

    def add(self, parts):
        for part in parts:
            for x, y in self.steps(part, 15):
                self.cells[(int(x // BESIDE), int(y // BESIDE))].append((x, y))

    def fresh(self, parts):
        """Mètres de tracé où l'on n'est pas encore passé."""
        total = 0
        for part in parts:
            for x, y in self.steps(part, 25):
                cx, cy = int(x // BESIDE), int(y // BESIDE)
                if not any(math.hypot(x - px, y - py) <= BESIDE for i in (-1, 0, 1) for j in (-1, 0, 1) for px, py in self.cells.get((cx + i, cy + j), ())):
                    total += 25
        return total


def later(text, today):
    """Une date à venir ? Écrite « 2027-03 » ou « 24-09-2024 » : dans le doute, seule l'année compte."""
    if re.match(r'\d{4}(-\d\d)*$', text or ''):
        return text > today[:len(text)]
    year = re.search(r'\b\d{4}\b', text or '')
    return bool(year) and year[0] > today[:4]


def usable(route, city, notes):
    """Garde les lignes qui roulent, avec des arrêts nommés et un tracé ; dit pourquoi les autres partent."""
    tags = route.tags
    label = f"{tags.get('route')} {route.ref or '-'} « {tags.get('name') or ''} » ({route.id})"
    if route.id in REJECTED:
        reason = REJECTED[route.id]
    elif (city['id'], route.ref) in REJECTED_LINES:
        reason = REJECTED_LINES[(city['id'], route.ref)]
    elif any(tags.get(key) not in (None, 'no') or tags.get(f'{key}:route') for key in GONE) or tags.get('state') in ('proposed', 'temporary') or any(tags.get(key) for key in ('planned:opening_date', 'planned:construction_end', 'planned:route')) or later(
            tags.get('opening_date'), datetime.date.today().isoformat()):
        reason = 'ne roule pas (ou plus, ou pas encore)'
    elif route.coming:
        reason = 'ses arrêts sont en travaux'
    elif not route.parts or route.length < 60:
        reason = 'sans tracé'
    elif route.kind == 'boat' and max(metres((city['lat'], city['lon']), p) for part in route.parts for p in part) > city.get('boatKm', BOAT_KM) * 1000:
        reason = 'bateau qui part au loin'
    elif route.unknown_stops:
        # Les bateaux numérotés de Venise, le funiculaire d'Igueldo : le trajet est dessiné, pas ses arrêts.
        # On montre l'un et on dit l'autre.
        if route.drawn_only:
            return True
        reason = f'{len(route.visits)} arrêts, sans nom'
    elif route.kind == 'boat' and len(route.visits) == 2 and plain(route.visits[0][0]) == plain(route.visits[1][0]):
        reason = f'bac dont les deux rives s’appellent « {route.visits[0][0]} »'
    else:
        return True
    notes.append(f'{label} : {reason}')
    return False


def name_missing(routes):
    """Un quai sans nom prend celui de l'arrêt nommé posé au même endroit, sinon il est retiré."""
    named = [visit for route in routes for visit in route.visits if visit[0]]
    for route in routes:
        for visit in route.visits:
            if visit[0]:
                continue
            close = min(((metres(visit[1:], other[1:]), other[0]) for other in named if abs(other[1] - visit[1]) < 0.001 and abs(other[2] - visit[2]) < 0.002), default=(999, ''))
            if close[0] <= 50:
                visit[0] = close[1]
        route.visits = [visit for visit in route.visits if visit[0]]


class Union:
    def __init__(self, count):
        self.up = list(range(count))

    def root(self, i):
        while self.up[i] != i:
            self.up[i] = self.up[self.up[i]]
            i = self.up[i]
        return i

    def join(self, a, b):
        a, b = self.root(a), self.root(b)
        self.up[max(a, b)] = min(a, b)


def grouped(routes):
    """
    Une ligne = un genre et un numéro. Sans numéro : le même nom, ou les mêmes terminus (l'aller et le retour d'un
    funiculaire). Le même numéro dans deux réseaux qui ne se touchent pas (deux villes voisines) : deux lignes.
    """
    def ends(route):
        return (route.kind, 'bouts', *sorted(plain(route.visits[j][0]) for j in (0, -1))) if route.visits else (route.kind, 'seul', route.id)

    # « Tranvía Línea 1 : La Trinidad → Intercambiador » sans numéro : le retour de la ligne L1, qui a les mêmes terminus.
    numbered = collections.defaultdict(set)
    for route in routes:
        if route.ref:
            numbered[ends(route)].add(route.ref)
    for route in routes:
        if not route.ref and len(numbered[ends(route)]) == 1:
            route.ref, = numbered[ends(route)]
    union = Union(len(routes))
    seen = {}
    for i, route in enumerate(routes):
        # « Altrincham – Bury », « Adalar Kabataş » : un trajet, pas un numéro ; l'aller et le retour sont la même ligne.
        spoken = not re.search(r'\d', route.ref) and len(route.ref.split()) > 1
        keys = [(route.kind, 'ref', ' '.join(sorted(plain(route.ref).split())) if spoken else plain(route.ref))] if route.ref else [(route.kind, 'nom', plain(route.title()) or route.id)]
        if route.family:
            keys = [(route.kind, 'couleur', route.family)]
        # Les quatre cabines d'un funiculaire (Luxembourg) : un seul funiculaire.
        elif not route.ref or route.kind == 'funicular' or re.search(r'\s[-–]\s', route.ref):
            keys.append(ends(route))
        for key in keys:
            union.join(i, seen.setdefault(key, i))
    groups = collections.defaultdict(list)
    for i, route in enumerate(routes):
        groups[union.root(i)].append(route)
    out = {}
    for mine in groups.values():
        apart = Union(len(mine))
        for i, a in enumerate(mine):
            for j in range(i):
                b = mine[j]
                # Une ligne coupée par des travaux reste une seule ligne : même réseau, même exploitant.
                same = a.network and a.network == b.network and a.tags.get('operator') == b.tags.get('operator')
                # À Naples, la ligne 2 de Trenitalia et celle de la Circumvesuviana se croisent sans être la même.
                if a.kind == 'train' and not same and a.color and b.color and a.color != b.color:
                    continue
                # L'aller et le retour du « Tünel » d'Istanbul, dessinés sans leurs arrêts : les mêmes deux bouts.
                same = same or not (a.visits and b.visits) and min(metres(p, q) for p in (a.parts[0][0], a.parts[-1][-1]) for q in (b.parts[0][0], b.parts[-1][-1])) <= SAME_STOP_ON_LINE
                if apart.root(i) != apart.root(j) and (same or any(metres(p[1:], q[1:]) <= SAME_STOP_ON_LINE for p in a.visits for q in b.visits)):
                    apart.join(i, j)
        parts = collections.defaultdict(list)
        for i, route in enumerate(mine):
            parts[apart.root(i)].append(route)
        for number, part in enumerate(sorted(parts.values(), key=len, reverse=True)):
            out[(mine[0].kind, plain(mine[0].ref or mine[0].title()) or str(mine[0].id), number)] = part
    return out


def within(some, way):
    """Ces arrêts se suivent-ils déjà ainsi sur ce chemin (quitte à en sauter) ?"""
    left = iter(way)
    return all(stop in left for stop in some)


def in_order(route):
    """Les arrêts sont-ils rangés le long du tracé ? (Quelques fiches les donnent en vrac.)"""
    hops = sum(metres(a[1:], b[1:]) for a, b in zip(route.visits, route.visits[1:]))
    return hops <= route.length * 1.15 + 400


def end_to_end(parts):
    """Des morceaux en vrac remis bout à bout : le plus long, puis toujours celui qui commence le plus près d'une extrémité."""
    left = sorted(parts, key=lambda part: -sum(metres(a, b) for a, b in zip(part, part[1:])))
    track = list(left.pop(0))
    while left:
        away, i, head, turn = min((metres(track[0] if head else track[-1], part[-1] if turn else part[0]), i, head, turn) for i, part in enumerate(left) for head in (False, True) for turn in (False, True))
        part = left.pop(i)[::-1] if turn else left.pop(i)
        track = part[::-1] + track if head else track + part
    return track


def put_in_order(route):
    """Des arrêts en vrac : leur ordre se lit sur la voie. Faux si l'un d'eux n'y est pas (un quai de bateau est au bord de l'eau)."""
    track, before, spots = end_to_end(route.parts), route.visits, []
    for visit in before:
        kx, ky = 111320 * math.cos(math.radians(visit[1])), 110540
        best, run = (math.inf, 0), 0
        for a, b in zip(track, track[1:]):
            ax, ay, bx, by = (a[1] - visit[2]) * kx, (a[0] - visit[1]) * ky, (b[1] - visit[2]) * kx, (b[0] - visit[1]) * ky
            length = math.hypot(bx - ax, by - ay)
            t = max(0, min(1, -(ax * (bx - ax) + ay * (by - ay)) / length ** 2)) if length else 0
            best = min(best, (math.hypot(ax + t * (bx - ax), ay + t * (by - ay)), run + t * length))
            run += length
        if best[0] > (150 if route.kind == 'boat' else 60):
            return False
        spots.append(best[1])
    route.visits = [visit for _, _, visit in sorted(zip(spots, range(len(before)), before))]
    return in_order(route) or bool(setattr(route, 'visits', before))


def make(city, data, today):
    """Le plan d'une ville, et ce qui en a été écarté."""
    nodes = {e['id']: e for e in data['elements'] if e['type'] == 'node'}
    notes = []
    routes = [Route(e, nodes, city) for e in data['elements'] if e['type'] == 'relation' and (e['tags'].get('route') or '') in MODES.split('|') + ['train']]
    routes = [route for route in routes if usable(route, city, notes)]
    known_as = readings(nodes, city.get('french', False))
    for route in routes:
        for visit in route.visits:
            visit[0] = known_as.get(visit[0], visit[0])
    name_missing(routes)
    routes = [route for route in routes if len(route.visits) >= 2 or route.drawn_only]
    for route in [route for route in routes if not in_order(route) and not put_in_order(route)]:
        notes.append(f"{route.tags.get('route')} {route.ref or '-'} « {route.tags.get('name') or ''} » ({route.id}) : arrêts en désordre")
        routes.remove(route)

    groups = grouped(routes)

    # Les arrêts : réunis par nom et par endroit.
    visits, owner = [], []
    for line, mine in groups.items():
        for route in mine:
            for visit in route.visits:
                owner.append(line)
                visits.append(visit)
    # « Jean Jaurès 1 » et « Jean Jaurès 2 », de part et d'autre de la voie : le numéro est celui du quai.
    numbered = collections.defaultdict(list)
    bare = collections.defaultdict(list)
    for i, (name, _, _) in enumerate(visits):
        # « Lubicz 02 » (Cracovie) : le numéro du poteau.
        if said := re.fullmatch(r'(.*\S) 0\d', name):
            visits[i] = (said.group(1), *visits[i][1:])
        elif said := re.fullmatch(r'(.+\D) ([12]|\d\d)', name):
            numbered[said.group(1)].append((said.group(2), i))
        bare[visits[i][0]].append(i)
    for name, quays in numbered.items():
        for number, i in quays:
            # Varsovie : « Metro Młociny 28 », à côté de « Metro Młociny » ou de « Metro Młociny 16 ».
            reach = 150 if len(number) == 1 else 100
            if any(other != number and metres(visits[i][1:], visits[j][1:]) <= reach for other, j in quays) or (
                    len(number) == 2 and any(metres(visits[i][1:], visits[j][1:]) <= 300 for j in bare.get(name, ()))):
                visits[i] = (name, *visits[i][1:])
    union, by_name = Union(len(visits)), collections.defaultdict(list)
    for i, (name, _, _) in enumerate(visits):
        by_name[plain(name) or name].append(i)
    for same in by_name.values():
        for x, i in enumerate(same):
            for j in same[x + 1:]:
                if metres(visits[i][1:], visits[j][1:]) <= ((SAME_STATION if owner[i][0] == 'train' else SAME_STOP_ON_LINE) if owner[i] == owner[j] else SAME_STOP):
                    union.join(i, j)
    # « Bernau » dans un sens, « Bernau (b. Berlin) » dans l'autre : la même gare de la même ligne.
    for i, (name, _, _) in enumerate(visits):
        short = re.sub(r'\s*\([^)]*\)$', '', name)
        for j in by_name.get(plain(short), ()) if short != name and owner[i][0] == 'train' else ():
            if owner[i] == owner[j] and metres(visits[i][1:], visits[j][1:]) <= SAME_STATION:
                union.join(i, j)
    by_line = collections.defaultdict(list)
    for i, line in enumerate(owner):
        by_line[line].append(i)
    for same in by_line.values():
        for x, i in enumerate(same):
            for j in same[x + 1:]:
                if union.root(i) != union.root(j) and metres(visits[i][1:], visits[j][1:]) <= 35:
                    union.join(i, j)
    spelled = collections.defaultdict(collections.Counter)
    for i, visit in enumerate(visits):
        spelled[union.root(i)][visit[0]] += 1

    lines, places, place_of = [], [], {}
    at = 0
    first_visit = {}
    for line, mine in groups.items():
        for route in mine:
            first_visit[route.id] = at
            at += len(route.visits)

    def place(i):
        root = union.root(i)
        if root not in place_of:
            place_of[root] = len(places)
            places.append([spelled[root].most_common(1)[0][0], round(visits[i][1] * 1e5), round(visits[i][2] * 1e5), []])
        return place_of[root]

    order = sorted(groups.items(), key=lambda kv: (KINDS.index(kv[0][0]), *rank(kv[1][0])))
    for (kind, key, _), mine in order:
        # Le chemin le plus complet d'abord, puis ceux qui apportent une branche ou un arrêt.
        mine.sort(key=lambda route: (-len(route.visits), len(route.parts), -route.length, route.id))
        near, known, kept, ways, main = Near(city['lat']), {}, [], [], None
        for route in mine:
            # Un « train léger » (S-Bahn de Berlin, tram-train de Karlsruhe) a des arrêts aussi serrés qu'un tram.
            fresh, new_stop, tolerance = (TRAIN_FRESH, TRAIN_NEW_STOP, TRAIN_TOLERANCE) if route.tags['route'] == 'train' else (FRESH, NEW_STOP, TOLERANCE)
            start = first_visit[route.id]
            roots = [union.root(start + i) for i in range(len(route.visits))]
            if main is not None and near.fresh(route.parts) < fresh and not any(
                    root not in known and all(metres(visits[start + i][1:], at) > new_stop for at in known.values()) for i, root in enumerate(roots)):
                continue
            # L'aller et le retour d'un train, ou un direct qui saute des gares : aucune branche, même si la voie d'à côté s'écarte un peu.
            if main is not None and route.tags['route'] == 'train' and any(within(one, way) for one in (roots, roots[::-1]) for way in kept):
                continue
            kept.append(roots)
            stops = [place(start + i) for i in range(len(route.visits))]
            stops = [s for i, s in enumerate(stops) if i == 0 or s != stops[i - 1]]
            if len(stops) < 2:
                stops = []
            parts = turned(route.parts, places, stops)
            # Dans l'autre sens que le chemin principal ?
            common = [s for s in stops if main and s in main]
            back = len(common) > 1 and main.index(common[0]) > main.index(common[-1])
            main = main or stops
            way = {'dir': 1 if back else 0, 'to': places[stops[-1]][0] if stops else '', 'shape': encode(simplify(parts[0], tolerance)), 'stops': stops}
            if len(parts) > 1:
                way['more'] = [encode(simplify(part, tolerance)) for part in parts[1:]]
            ways.append(way)
            near.add(route.parts)
            known.update((root, visits[start + i][1:]) for i, root in enumerate(roots))
        if not ways:
            continue
        colors = collections.Counter(route.color for route in mine if route.color)
        refs = collections.Counter(route.ref for route in mine)
        # Plusieurs numéros pour un seul funiculaire (ses cabines) : aucun n'est le sien.
        ref = '' if kind == 'funicular' and len(refs) > 1 else mine[0].ref
        titles = collections.Counter(title for route in [route for route in mine if route.visits] or mine if (title := route.title()))
        named = titles.most_common(1)[0][0] if titles else ''
        # « Subway Outer Circle » et « Subway Inner Circle » : ce qu'ils ont en commun ; si ce n'est rien, « Glasgow Subway ».
        if len(titles) > 1 and (shared := os.path.commonprefix([title.split() for title in titles])):
            runner = ' '.join((mine[0].tags.get('operator') or '').split())
            named = ' '.join(shared) if not set(plain(' '.join(shared)).split()) <= COMMON else runner if set(plain(runner).split()) & COMMON else ''
        beside = kind in ('funicular', 'cable', 'boat')
        # « Altrincham – Bury » est un trajet, « Funiculaire » un bout de « Funiculaire de Montmartre » : ils se lisent à côté de la pastille.
        spoken = re.search(r'\s[-–]\s', ref) or beside and len(ref) > 3 and not re.search(r'\d', ref) and set(plain(ref).split()) < set(plain(named).split())
        badge = '' if spoken or len(ref) > LONGEST else ref
        networks = collections.Counter(route.network for route in mine if route.network)
        title = (named if beside else '') if badge else named or ('' if beside and spoken and main else ref)
        group = mine[0].group
        if kind == 'train' and badge:
            # « RER A » : le mot du coin, puis le numéro. Sans mot : le nom de la ligne si elle en a un (« Elizabeth line »).
            title = f"{group['word']} {badge}" if group.get('word') else '' if re.search(r'\d', badge) or plain(named) == plain(badge) else named
        lines.append({
            'id': f"{kind[0]}-{re.sub(r'[^a-z0-9]+', '-', plain(key)) or mine[0].id}".strip('-'),
            # Sans numéro (ou trop long pour une pastille) : la pastille montre le dessin du véhicule, le nom est à côté.
            'name': badge,
            # Un funiculaire ou un bateau a souvent un numéro ET un nom : « 24 », « Polybahn ».
            'title': title,
            'kind': kind,
            'color': colors.most_common(1)[0][0] if colors else None,
            'text': None,
            'trips': 0,
            'ways': ways,
            '_networks': networks,
            '_routes': mine,
        })
    seen = collections.Counter()
    for line in lines:
        seen[line['id']] += 1
        if seen[line['id']] > 1:
            line['id'] += f"-{seen[line['id']]}"
    plan = {
        'version': 1,
        'network': city['id'],
        'date': today,
        'until': '',
        # Base de données dérivée d'OpenStreetMap : à garder sous la même licence.
        'source': '© OpenStreetMap contributors',
        'licence': 'ODbL 1.0',
        'stops': places,
        'lines': [{key: value for key, value in line.items() if not key.startswith('_')} for line in lines],
    }
    return plan, lines, notes


def natural(text):
    """« 2 » avant « 10 », « T3a » avant « T3b »."""
    return [(0, int(part), '') if part.isdigit() else (1, 0, part.lower()) for part in re.findall(r'\d+|\D+', text)]


def rank(route):
    """Les lignes numérotées d'abord, puis celles qui ont un nom, puis les autres."""
    named = route.ref or route.title()
    return (0 if route.ref and (re.search(r'\d', route.ref) or len(route.ref) <= 3) else 1 if named else 2), natural(named)


def opening(plan, drawn, city):
    """
    Où ouvrir la carte : l'arrêt où se croisent le plus de lignes, près du centre (un kilomètre coûte deux lignes).
    `open` (villes.json) impose un arrêt, ou le milieu d'une ligne qui n'en a pas (le funiculaire d'Igueldo).
    """
    lines = collections.defaultdict(set)
    for line in plan['lines']:
        for way in line['ways']:
            for stop in way['stops']:
                lines[stop].add(line['id'])
    same = collections.defaultdict(list)
    for i, (name, *_) in enumerate(plan['stops']):
        same[plain(name)].append(i)
    best = None
    wanted = plain(city.get('open', ''))
    for i, (name, lat, lon, _) in enumerate(plan['stops']):
        if wanted and plain(name) != wanted:
            continue
        point = (lat / 1e5, lon / 1e5)
        away = metres(point, (city['lat'], city['lon'])) / 1000
        here = set().union(*(lines[j] for j in same[plain(name)] if metres(point, (plan['stops'][j][1] / 1e5, plan['stops'][j][2] / 1e5)) <= 300))
        score = min(len(here), 6) - 2 * away
        if (wanted or away <= 3) and (best is None or score > best[0]):
            best = (score, point, name)
    if best:
        return best[1], best[2]
    line = next((line for line in drawn if wanted and plain(line['title']) == wanted), drawn[0])
    track = max(line['_routes'][0].parts, key=len)
    return track[len(track) // 2], f"{line['name']} {line['title']}".strip()


def turned(parts, places, stops):
    """Le tracé dans le sens des arrêts, le morceau le plus long d'abord s'il y en a plusieurs."""
    parts = sorted(parts, key=lambda part: -sum(metres(a, b) for a, b in zip(part, part[1:])))
    main = parts[0]
    if not stops:
        return parts
    first, last = ((places[s][1] / 1e5, places[s][2] / 1e5) for s in (stops[0], stops[-1]))
    if metres(main[0], last) + metres(main[-1], first) < metres(main[0], first) + metres(main[-1], last):
        main = main[::-1]
    return [main] + parts[1:]


# ---------------------------------------------------------------------------
# Commandes
# ---------------------------------------------------------------------------

def cities():
    with open(os.path.join(HERE, 'villes.json'), encoding='utf-8') as f:
        return json.load(f)


def answer_path(folder, city):
    return os.path.join(folder, f"{city['id']}.json.gz")


def trains_path(folder, city):
    return os.path.join(folder, f"{city['id']}-trains.json.gz")


def asked(one):
    """Un ensemble de trains (villes.json) : ce qu'il demande aux étiquettes, sans ce qui sert seulement à les écrire."""
    return {key: value for key, value in one.items() if key not in ('word', 'by')}


def around(city, metres):
    return f"(around:{metres},{city['lat']},{city['lon']})"


def query(city):
    return f'[out:json][timeout:120];relation["type"="route"]["route"~"^({MODES})$"]{around(city, city["r"])}->.r;.r out geom;node(r.r);out body;'


def trains_query(city):
    here = around(city, city.get('trainsKm', TRAINS_KM) * 1000)
    sets = ''.join('relation["type"="route"]["route"="train"]' + ''.join(f'["{key}"~"{value}"]' for key, value in asked(one).items()) + here + ';' for one in city['trains'])
    return f'[out:json][timeout:170];({sets})->.r;.r out geom;node(r.r);out body;'


def fetch(folder):
    """Une demande à la fois ; reprend où l'on s'était arrêté ; attend longtemps quand le serveur dit « trop »."""
    os.makedirs(folder, exist_ok=True)
    asks = [(answer_path(folder, city), query(city)) for city in cities()] + [(trains_path(folder, city), trains_query(city)) for city in cities() if city.get('trains')]
    for path, question in asks:
        if os.path.exists(path):
            continue
        name = os.path.basename(path).split('.')[0]
        for turn in range(1, 5):
            request = urllib.request.Request(SERVER, urllib.parse.urlencode({'data': question}).encode(), {'User-Agent': 'catalog-builder/1.0'})
            try:
                with urllib.request.urlopen(request, timeout=200) as response:
                    raw = response.read()
                if json.loads(raw).get('remark'):
                    raise ValueError('réponse coupée')
                with gzip.open(path, 'wb') as f:
                    f.write(raw)
                print(name, len(raw), flush=True)
                break
            except (urllib.error.URLError, ValueError, TimeoutError) as error:
                print(name, 'refusé :', error, flush=True)
                time.sleep(turn * 150)
        time.sleep(PAUSE)


def build(folder, only):
    today = datetime.date.today().isoformat()
    os.makedirs(OUT, exist_ok=True)
    index = []
    for city in cities():
        source = answer_path(folder, city)
        if not os.path.exists(source):
            print(f"{city['id']} : pas encore relevé")
            continue
        with gzip.open(source) as f:
            data = json.load(f)
        if city.get('trains'):
            if os.path.exists(trains_path(folder, city)):
                with gzip.open(trains_path(folder, city)) as f:
                    seen = {(e['type'], e['id']) for e in data['elements']}
                    data['elements'] += [e for e in json.load(f)['elements'] if (e['type'], e['id']) not in seen]
            else:
                print(f"{city['id']} : trains pas encore relevés")
        plan, lines, notes = make(city, data, today)
        target = os.path.join(OUT, f"{city['id']}.json")
        if not lines:
            print(f"{city['id']} : aucune ligne")
            continue
        kinds = collections.Counter(line['kind'] for line in lines)
        at, crossing = opening(plan, lines, city)
        index.append((city, kinds, at))
        if only and city['id'] not in only:
            continue
        with open(target, 'w', encoding='utf-8') as f:
            json.dump(plan, f, ensure_ascii=False, separators=(',', ':'))
            f.write('\n')
        gaps = [line['name'] or line['title'] for line in lines if any('more' in way for way in line['ways'])]
        grey = [line['name'] or line['title'] for line in lines if not line['color']]
        print(f"{city['id']} : {len(lines)} lignes {dict(kinds)}, {len(plan['stops'])} arrêts, {os.path.getsize(target) // 1024} Ko, s'ouvre sur « {crossing} »"
              + (f" ; tracé en morceaux : {', '.join(gaps)}" if gaps else '') + (f" ; sans couleur : {', '.join(grey)}" if grey else ''))
        for note in notes:
            print('    écarté :', note)
    if not only:
        write_index(index, today)


def write_index(index, today):
    rows = []
    for city, kinds, at in index:
        lines = ', '.join(f'{kind}: {kinds[kind]}' for kind in KINDS if kinds[kind])
        key = f"'{city['key']}'" if city.get('key') else 'null'
        name = city['name'].replace("'", "\\'")
        rows.append(f"  {{ id: '{city['id']}', cityKey: {key}, city: '{name}', at: [{at[0]:.4f}, {at[1]:.4f}], radiusKm: {round(city['r'] / 1000) + 8}, lines: {{ {lines} }} }},\n")
    with open(INDEX, 'w', encoding='utf-8') as f:
        f.write('/** FABRIQUÉ par docs/transports/direct/osm.py depuis OpenStreetMap (ODbL). Ne pas modifier à la main. */\n'
                "import type { LiveKind } from '@/domain/liveTransit';\n\n"
                'export interface LinePlan {\n'
                '  /** Nom du plan (`public/transit/<id>.json`) et de l’adresse (`/live/<id>`). */\n  id: string;\n'
                '  /** Clé dans `DESTINATIONS`, si la ville y est. */\n  cityKey: string | null;\n  city: string;\n'
                '  /** Où s’ouvre la carte (latitude, longitude) : là où les lignes se croisent, près du centre. */\n  at: readonly [number, number];\n  radiusKm: number;\n'
                '  /** Nombre de lignes de chaque genre. */\n  lines: Partial<Record<LiveKind, number>>;\n}\n\n'
                f"export const LINE_PLANS_DATE = '{today}';\n\n"
                'export const LINE_PLANS: readonly LinePlan[] = [\n' + ''.join(rows) + '];\n')
    print(f'{len(rows)} villes')


if __name__ == '__main__':
    if len(sys.argv) > 2 and sys.argv[1] == 'relever':
        fetch(sys.argv[2])
    elif len(sys.argv) > 2 and sys.argv[1] == 'fabriquer':
        build(sys.argv[2], set(sys.argv[3:]))
    else:
        print(__doc__)
