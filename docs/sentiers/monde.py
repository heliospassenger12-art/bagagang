"""Hors de France : les sentiers de la planète OpenStreetMap (ODbL), lus par `planete/lire.py` puis rangés par `planete/lignes.py`.

    python3 -B monde.py balades EU      balades à la journée      → CACHE/EU/balades.json
    python3 -B monde.py corridors EU    de quoi tracer les grandes traversées, au format de `traversees.py` → CACHE/EU/geo/
    python3 -B monde.py neige EU        ski de randonnée et ski de fond → CACHE/EU/{ski,fond}.json
"""
import collections, functools, glob, json, os, re, sys, unicodedata
from concurrent.futures import ProcessPoolExecutor
import numpy as np
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from commun import *
import balades as B

ICI = os.path.dirname(os.path.abspath(__file__))
PLANETE = CACHE + 'planete/'
# Les sentiers qui ont un nom mais aucune relation (`lire.py` avec CHEMINS=1).
CHEMINS = CACHE + 'planete2/'
# Pays que la diplomatie française déconseille : on n'y pousse personne (la même liste que `docs/villes/pays.py`, et le Liban).
ECARTES = set('AF BF BY CF HT IL IQ IR KP LB LY ML NE PS RU SD SO SS SY UA VE YE'.split())
# « MO » : tout ce qui n'est pas l'Europe, relevé d'un coup ; l'app le montre par continent, sous ces noms.
CONTINENTS = {'AF': 'afrique', 'NA': 'amerique', 'SA': 'amerique', 'AS': 'asie', 'EU': 'europe', 'OC': 'oceanie'}
# Territoires que les « Tops » ne rangent pas.
ILES = {'BL': 'NA', 'MF': 'NA', 'PM': 'NA', 'VG': 'NA', 'VI': 'NA', 'AS': 'OC', 'CC': 'OC', 'CX': 'OC', 'GU': 'OC', 'MP': 'OC', 'NC': 'OC', 'NF': 'OC', 'PF': 'OC', 'WF': 'OC'}


@functools.lru_cache(None)
def continent():
    """Pays → continent de l'app (« amerique »…), pour tous ceux qu'on relève."""
    text = open(B.RACINE + '/src/data/catalog/tops/atlas.ts', encoding='utf-8').read()
    every = {k: v[1] for k, v in json.loads(re.search(r'countries: (\{.*?\]\})', text)[1]).items()}
    return {k: CONTINENTS[v] for k, v in {**ILES, **every}.items() if k not in ECARTES and k != 'FR'}


@functools.lru_cache(None)
def zone(cont):
    """Les pays d'une zone relevée : « EU », ou « MO » pour tout le reste."""
    return {k for k, v in continent().items() if (v == 'europe') == (cont == 'EU')}


class Communes:
    """La ville la plus proche, et son pays. `p` : (lon, lat)."""
    def __init__(self):
        from scipy.spatial import cKDTree
        rows = [r for f in glob.glob(B.RACINE + '/public/villes/*.json') for r in json.load(open(f))]
        self.rows = list({(r[0], r[1], r[3], r[4]): r for r in rows}.values())
        self.tree = cKDTree(self.xyz(np.array([(r[4], r[3]) for r in self.rows])))

    @staticmethod
    def xyz(p):
        lo, la = np.radians(np.asarray(p, float)).T
        return np.stack([np.cos(la) * np.cos(lo), np.cos(la) * np.sin(lo), np.sin(la)], 1) * 6371000

    def near(self, points, k=1):
        d, i = self.tree.query(self.xyz(points), k=k)
        return d, i

    def bases(self, places):
        """Pour créer un voyage depuis un départ (nom, pays, lon, lat) : la ville que l'app connaît, ou '' si c'est déjà lui.
        Un hameau, un refuge, un nom en trois langues ne seraient pas reconnus : la commune la plus proche, du même pays, que `exactTown` retrouve (sa région entre parenthèses, ou pas d'homonyme plus grand)."""
        plat = lambda s: re.sub(r'[^a-z0-9]', '', unicodedata.normalize('NFD', str(s).lower()).encode('ascii', 'ignore').decode())
        if not hasattr(self, 'grand'): self.grand = {}
        grand = self.grand
        seul = lambda s: re.sub(r'\s*\([^)]*\)$', '', s)
        for r in () if grand else self.rows:
            k = (plat(seul(r[0])), r[1])
            if k not in grand or (r[5] or 0) > (grand[k][5] or 0): grand[k] = r
        out = []
        if not places: return out
        places = [(name or '', *rest) for name, *rest in places]
        D, I = self.near([(p[2], p[3]) for p in places], k=30)
        for (name, cc, _, _), d, i in zip(places, D, I):
            rows = [(dd, r) for dd, r in zip(d, (self.rows[a] for a in i)) if r[1] == cc and plat(r[0]) and ('(' in r[0] or grand[plat(r[0]), cc] is r)]
            same = next((r for dd, r in rows if dd < 15000 and plat(name) in [plat(r[0]), plat(seul(r[0]))] + [plat(x) for x in r[7:]]), None)
            base = same or (rows[0][1] if rows else None)
            out.append('' if not base or base[0] == name else base[0])
        return out


def contours(points):
    """Le pays où tombe chaque point (lon, lat), ou '' en mer : contours de Natural Earth au 1:10 000 000 (domaine public), CACHE/pays10m.json."""
    p, out = np.asarray(points, float), [''] * len(points)
    for f in json.load(open(CACHE + 'pays10m.json'))['features']:
        cc, geo = f['properties']['ISO_A2_EH'], f['geometry']
        if not re.fullmatch('[A-Z]{2}', cc): continue
        for poly in [geo['coordinates']] if geo['type'] == 'Polygon' else geo['coordinates']:
            edge = np.array(poly[0])[:, :2]
            lo, hi = edge.min(0), edge.max(0)
            idx = np.nonzero(((p >= lo) & (p <= hi)).all(1))[0]
            for part in np.array_split(idx, len(idx) // 400 + 1) if len(idx) else []:
                dedans = np.zeros(len(part), bool)
                for ring in poly:
                    r = np.array(ring)[:, :2]
                    x1, y1, x2, y2 = r[:-1, 0], r[:-1, 1], r[1:, 0], r[1:, 1]
                    x, y = p[part, 0:1], p[part, 1:2]
                    cross = (y1 > y) != (y2 > y)
                    with np.errstate(divide='ignore', invalid='ignore'):
                        dedans ^= (cross & (x < (x2 - x1) * (y - y1) / (y2 - y1) + x1)).sum(1) % 2 == 1
                for n in part[dedans]: out[n] = cc
    return out


class Bourgs:
    """Villes et villages d'OpenStreetMap : le nom du départ. `near` rend (nom, pays) ou None."""
    def __init__(self, communes):
        from scipy.spatial import cKDTree
        pts, self.names = [], []
        for l in open(PLANETE + 'pois.tsv', encoding='utf-8'):
            if '"place":"' not in l or '"place":"hamlet"' in l:
                continue
            la, lo, t = l.rstrip('\n').split('\t')
            t = json.loads(t)
            name = nom(t) if t.get('place') in ('city', 'town', 'village') else ''
            if name:
                pts.append((float(lo), float(la))); self.names.append((name, t['place'] != 'village'))
        self.pts = pts
        self.tree, self.communes = cKDTree(Communes.xyz(np.array(pts))), communes

    def near(self, points):
        D, I = self.tree.query(Communes.xyz(points), k=8)
        out, mine = [], []
        for d, i in zip(D, I):
            # Une ville un peu plus loin parle mieux qu'un village tout près ; au bout du monde, le plus proche, même loin.
            mine.append(min(((dd * (0.6 if self.names[n][1] else 1), dd, n) for dd, n in zip(d, i))))
        # Le pays est celui de la ville nommée (à la frontière, le départ peut être chez le voisin) ; en mer ou sur un îlot, la commune la plus proche.
        mien = contours([self.pts[n] for _, _, n in mine])
        _, I = self.communes.near([self.pts[n] for _, _, n in mine])
        for (_, loin, n), cc, i in zip(mine, mien, I):
            out.append((self.names[n][0] if loin < 60000 else '', cc or self.communes.rows[i][1]))
        return out


class Planete:
    def __init__(self, dossier=PLANETE):
        self.ids = np.load(dossier + 'ids.npy', mmap_mode='r')
        self.cut = np.load(dossier + 'debut.npy', mmap_mode='r')
        self.pts = np.load(dossier + 'points.npy', mmap_mode='r')

    def way(self, n):
        i = int(np.searchsorted(self.ids, n))
        if i >= len(self.ids) or self.ids[i] != n:
            return []
        a, b = self.cut[i]
        p = np.array(self.pts[a:b])
        p = p[p[:, 0] != -2147483648]
        return [(x / 1e7, y / 1e7) for y, x in p.tolist()]


def relations():
    for line in open(PLANETE + 'rels.tsv', encoding='utf-8'):
        i, m, t = line.rstrip('\n').split('\t')
        yield int(i), m, json.loads(t)


def membres(text):
    """« w123:role,r456… » : (genre, numéro, rôle)."""
    for m in text.split(','):
        ref, _, role = m.partition(':')
        if ref[1:].isdigit():
            yield ref[0], int(ref[1:]), role


CYR = dict(zip('абвгдежзийклмнопрстуфхцчшщъыьэюяђјљњћџѓќѕі', 'a b v g d e zh z i y k l m n o p r s t u f h ts ch sh sht a y y e yu ya đ j lj nj ć dž gj kj dz i'.split()))
GREC = dict(zip('αβγδεζηθικλμνξοπρστυφχψως', 'a v g d e z i th i k l m n x o p r s t y f ch ps o s'.split()))
GEO = dict(zip('აბგდევზთიკლმნოპჟრსტუფქღყშჩცძწჭხჯჰ', 'a b g d e v z t i k l m n o p zh r s t u p k gh q sh ch ts dz ts ch kh j h'.split()))
LETTRES = {**CYR, **GREC, **GEO}


def latin(text):
    """Un nom lisible : le grec, le cyrillique et le géorgien sont écrits lettre à lettre ; None si une autre écriture reste."""
    out = []
    for c in text:
        low = c.lower()
        base = low if low in LETTRES else unicodedata.normalize('NFD', low)[0]
        if base in LETTRES:
            v = LETTRES[base]
            out.append(v.capitalize() if c != low else v)
        elif c.isalpha() and 'LATIN' not in unicodedata.name(c, ''):
            return None
        else:
            out.append(c)
    return ''.join(out).replace('oy', 'ou') if any(c.lower() in GREC for c in text) else ''.join(out)


def nom(t):
    name = re.sub(r'\s+', ' ', t.get('name') or '').strip()
    if name and latin(name) != name:
        name = next((t[k] for k in ('name:fr', 'name:en', 'int_name', 'name:latin', 'name:sr-Latn') if t.get(k) and latin(t[k]) == t[k]), None) or latin(name) or ''
    return re.sub(r'\s+', ' ', name).strip(' -–;,')


# Un morceau, une variante, un grand chemin découpé : pas une balade.
ETAPE = r'[ée]tape|etappen?|etapas?|etapp|etapa|tappa|stage|section|sektion|sector|segment|leg|deel|teil|part|parte|parcial|tramo|trozo|abschnitt|odcinek|etap|[úu]sek|szakasz|etappi|osa|dag|day|tag|jour|giorno|d[ií]a|dia|ruta|sdp|haru|l[õo]ik|posms'
HORS = re.compile(r'\b(' + ETAPE + r')\b\.?\s*(n[°or.]*\s*)?[\dIVX]+\b|^\d+[.:]?\s*(' + ETAPE + r')\b'
                  r'|variant|alternativ|ausweich|abk[üu]rzung|umleitung|zubringer|zuweg|zugang|zulauf|verbindung|anschluss|abstecher|connect|\blink\b|spur\b|spoj(ka|en|ovac)|[łl][ąa]cznik|collegament|raccordo|bretella|enlace|\bacces|aanloop|verbinding|deviaci|diversion|detour|liaison|derivaci'
                  r'|santiago|jak[ou]bs?-?(weg|pilg)|jacobs(weg|pad)|saint-jacques|san giacomo|san jacopo|xacobe|compostel|francigena|pilger|pilgrim|pelgrim|via alpina|hexatrek|fernwander|long distance|sentiero italia|\bE\d+\b|\bHW ?\d|\bLAW\b|\bSP ?\d|streekpad|ns-wandel|wandelnet|knooppunt|knotenpunkt'
                  r'|fixme|\btodo\b|geplant|planned|proposed|\bproje[ck]t\b|uncomplete|\btest\b|closed|gesperrt|marathon|\brun\b|\brace\b|trail ?run|(wald|volks|trail|berg|cross)lauf|laufstrecke|parkrun|nordic.?walking|fitness|vita.?parcours|parcours (sant|vita|sport)|finnenbahn|\btrim|walking track|\bski\b|skitour|loipe|loype|\bwinter\b|winterwander|schneeschuh|snowshoe|ciaspol|raquettes|rodelbahn'
                  r'|\bMTB|\bbikes?\b|biking|cycl|\bv[ée]lo|radweg|radroute|reitweg|reitroute|horse ?(rid|trail|back)|equest|bridleway|a cavallo|klettersteig|ferrata|\bkanu|\bcano[eë]|kayak|wheelchair|rollstuhl|schulweg|school|kindergarten|friedhof|cemetery|campus|hospital|\baudio|stadtrund|altstadt|city walk|city tour|old town|stadsw|centro storico|\bquest\b|geocach|orienteer', re.I)
HORS_LOIN = re.compile(HORS.pattern.replace(r'|walking track', ''), re.I)
GENRES = r'rund(wander)?wege?|wander(weg|route|ung)?|weg|pfad|tour|route|runde|sentiero|percorso|anello|itinerario|giro|ruta|sendero|senda|camino|itinerari|sender|cam[íi]|trilho|percurso|rota|trasa|szlak|[śs]cie[żz]ka|okruh|trail|path|walk|circular|loop|boucle|circuit|promenade|sentier|wandeling|wandelroute|ommetje|traseu|staza|pot|put|led(en)?|slinga|spår|runde|l[øo]ype|sti|rute|polku|reitti|t[úu]ra|tanösvény|rada|takas|parkur|yolu|blue|red|green|yellow|white|orange|blau|rot|gr[üu]n|gelb|wei(ss|ß)|rosso|blu|verde|giallo|azul|rojo|amarillo|vermelho|rood|blauw|groen|geel|wit|oranje|paars|r[öo]da?|bl[åa]a?|gr[öo]na?|gula?|czerwony|niebieski|zielony|[żz][óo][łl]ty|czarny|modr[áa]|[čc]erven[áa]|zelen[áa]|[žz]lut[áa]|lila|violett|schwarz|nero|negro|pr|sl|cai|nr|no|n'
GENRE = re.compile('^(' + GENRES + r')$', re.I)


def propre(name):
    """Le nom sans son numéro de poteau ni la couleur de sa balise."""
    name = re.sub(r'^\[\S{1,3}\]\s*', '', name)
    name = CODE.sub('', name)
    name = re.sub(r'\s*(<?[-=]+>|→|↔|⇄)\s*', ' – ', name).strip(' -–:;,')
    return name[:1].upper() + name[1:]


def vide(name):
    """« Rundweg 3 », « Żółty szlak » : rien que des mots communs, des couleurs et des numéros."""
    return all(len(w) < 2 or re.search(r'\d', w) or GENRE.match(w) for w in re.split(r'[\s:.#°()/,+–-]+', name))


CODE = re.compile(r'^(?:(?:PR|SL|PRC|CAI|Nr\.?|No\.?|n[°.]|SI|T|W|Nº|#)[ -]*\d+[a-z]?|[A-Z]{1,4}[ -]?\d+[a-z]?|\d{3,}[a-z]?|\d+[a-z]?(?=\s*[-–:.)]\s))(\.\d+)?([ -]+[A-Z]{1,3}\b)?\s*[-–:.)]*\s+(?=\S*[^\W\d]{3})')
# Hors d'Europe, un sentier s'appelle « Walking Track » ; un chemin seul n'est pas une balade s'il dessert, s'il est interdit ou fait pour autre chose.
SERVICE = re.compile(r'\b(rail ?trail|greenway|bike|fire ?(road|break|trail)|service|access|maintenance|driveway|private|closed|decommission|abandon|road|beginner|easy|expert|downhill|flow|jump|mtb|highway|drive|street|avenue|boulevard|lane|snowmobile|atv|ohv|jeep|4x4|4wd|quad|moto|dirt road|horse|equestrian|cross.?country|xc|disc golf|golf|zoo|canal tow|tow ?path|sidewalk|boardwalk access|portage|connector|cut-?off|spur|bypass|unnamed|unknown)\b', re.I)
COMMUN = re.compile(r'^(nature|hiking|walking|track|foot|main|upper|lower|north|south|east|west|summit|the|and|of|to|trails?|jalur|trilha|sendero|caminho|camino|chemin|pista|footpath|pathway|outer|inner|big|little|long|short|new|old)$', re.I)

# Un nom qui dit la marche ou un lieu ; sans cela (pistes de vélo aux noms de fantaisie), le sentier n'est gardé que s'il passe par un lieu réputé.
MARCHE = re.compile(r"trail|track|path\b|loop|walk|hike|route|circuit|sendero|senda|trilha|ruta|camino|caminho|chemin|sentier|circuito|randonn|boucle|jalur|trek|ridge|canyon|falls|lake|peak|mount|lookout|gorge|valley|creek|cerro|volc|mirador|cascada|cachoeira|pico\b|traves|lagun|glaci", re.I)

LIAISON = re.compile(r'\s[-–—>→]+\s?|\s?→\s?|\s?<-?>\s?|^(from|von|da|de|du) .+ (to|nach|a|à|al|au) |\S+[a-zà-ž]{3,}[-–][A-ZÀ-Ž][a-zà-ž]{3,}[-–][A-ZÀ-Ž]')
FEDE = re.compile(r'\bG\.?R\.?[PT]?®?\s?\d|\bGRP?\b|grote route|grande randonn|wandelnet|nivon|\bSGR\b', re.I)


_p = _g = None


def _ouvre():
    global _p
    _p = Planete()


def trace(job):
    i, refs = job
    parts = chaine([w for w in (_p.way(r) for r in refs) if len(w) > 1]) if len(refs) < 700 else []
    if not parts:
        return i, None, 'vide'
    line, total = parts[0], sum(map(longueur, parts))
    km = longueur(line) / 1000
    if km * 1000 < 0.9 * total:
        return i, None, 'tracé troué'
    if not 1.5 <= km <= 45:
        return i, None, 'longueur'
    return i, [[round(x, 6), round(y, 6)] for x, y in line], km


_q = None


def _ouvre2():
    global _q
    _q = Planete(CHEMINS)


def trace_nommee(job):
    """Les chemins du même nom, à côté les uns des autres, mis bout à bout."""
    name, ids = job
    parts = chaine([w for w in (_q.way(r) for r in ids) if len(w) > 1], 60) if len(ids) < 300 else []
    if not parts: return None
    line, total = parts[0], sum(map(longueur, parts))
    km = longueur(line) / 1000
    return (name, ids, [[round(x, 6), round(y, 6)] for x, y in line], km) if 1.5 <= km <= 45 and km * 1000 >= 0.6 * total else None


def nommes(pays, V, pris, stats):
    """Hors d'Europe, beaucoup de sentiers connus ne sont que des chemins qui portent un nom : ceux qu'aucune balade gardée (`pris` : ses chemins) ne contient."""
    Q, rows = Planete(CHEMINS), []
    for l in open(CHEMINS + 'pistes.tsv', encoding='utf-8'):
        i, t = l.rstrip('\n').split('\t')
        t = json.loads(t)
        brut = t.get('name', '')
        name = nom(t)
        if not 4 <= len(name) <= 70 or '@' in name or ';' in name or SERVICE.search(name) or SERVICE.search(brut) or HORS_LOIN.search(name) or HORS_LOIN.search(brut) or FEDE.search(name) \
           or all(COMMUN.match(w) or GENRE.match(w) or len(w) < 2 or re.search(r'\d', w) for w in re.split(r'[\s:.#°()/,+–-]+', name)) or t.get('hiking') == 'no' or (t.get('bicycle') in ('designated', 'mtb') and t.get('foot') not in ('designated', 'official')) or t.get('access') in ('private', 'no'):
            stats['chemin : pas un nom de balade'] += 1; continue
        rows.append((int(i), name, t))
    at = np.searchsorted(Q.ids, [r[0] for r in rows])
    firsts = np.array(Q.pts[np.array(Q.cut[at])[:, 0]], float)[:, ::-1] / 1e7
    d, near = V.near(np.where(np.abs(firsts) > 180, 0, firsts))
    lots = collections.defaultdict(list)
    for (i, name, t), p, dd, a in zip(rows, firsts, d, near):
        if abs(p[1]) <= 90 and dd < 150000 and V.rows[a][1] in pays: lots[re.sub(r'\W+', ' ', name.lower()).strip()].append((i, name, t, p))
    print(len(rows), 'chemins nommés,', sum(map(len, lots.values())), 'dans la zone', flush=True)
    jobs, tags = [], {}
    for same in lots.values():
        # Un même nom se retrouve partout : seuls les morceaux à moins de 4 km les uns des autres se suivent.
        todo = list(same)
        while todo:
            lot = [todo.pop()]
            for one in lot:
                close = [o for o in todo if abs(o[3][1] - one[3][1]) < 0.036 and metres(tuple(o[3]), tuple(one[3])) < 4000]
                lot += close
                todo = [o for o in todo if not any(o is c for c in close)]
            jobs.append((lot[0][1], [o[0] for o in lot])); tags[lot[0][0]] = lot
    out = {}
    with ProcessPoolExecutor(4, initializer=_ouvre2) as pool:
        for got in pool.map(trace_nommee, jobs, chunksize=400):
            if not got: stats['chemin : longueur ou trous'] += 1; continue
            name, ids, line, km = got
            # Déjà dans une balade de longueur voisine.
            mine = sum(1 for i in ids if any(0.6 < km / k < 1.7 for k in pris.get(i, ())))
            if mine * 2 >= len(ids): stats['chemin : déjà une balade'] += 1; continue
            loop = metres(line[0], line[-1]) < 250
            lot = tags[ids[0]]
            sac = next((o[2]['sac_scale'] for o in lot if o[2].get('sac_scale') in ('demanding_mountain_hiking', 'alpine_hiking', 'demanding_alpine_hiking', 'difficult_alpine_hiking')), lot[0][2].get('sac_scale', ''))
            by, site = lot[0][2].get('operator', ''), lot[0][2].get('website', '')
            out['c%d' % min(ids)] = {'id': 'c%d' % min(ids), 'name': name, 'km': round(km, 2), 'loop': loop, 'line': line, 'lien': (not loop and km < 3) or not (MARCHE.search(name) or sac), 'min': 0, 'sac': sac,
                                     'by': by if len(by) < 70 and '@' not in by and latin(by) else '', 'site': site if site.startswith('https://') and len(site) < 200 else '', 'net': '', 'ref': ''}
    print(len(out), 'sentiers nommés', flush=True)
    return out


def balades(cont):
    pays, stats = zone(cont), collections.Counter()
    jobs, tags = [], {}
    for i, m, t in relations():
        if t.get('route') not in ('hiking', 'foot', 'walking') or t.get('network') in ('iwn', 'nwn') or t.get('network:type') == 'node_network' or t.get('state') in ('proposed', 'disused', 'abandoned'):
            continue
        name = nom(t)
        if not 4 <= len(name) <= 90 or '@' in name or vide(name):
            stats['sans vrai nom'] += 1; continue
        if (HORS if cont == 'EU' else HORS_LOIN).search(name) or (HORS if cont == 'EU' else HORS_LOIN).search(t.get('name', '')):
            stats['hors sujet'] += 1; continue
        if FEDE.search(' '.join([name, t.get('ref', ''), t.get('operator', '')])):
            stats['droits réservés'] += 1; continue
        refs = [(k, n) for k, n, role in membres(m) if not re.search('alternat|excursion|approach|connection|link', role)]
        if any(k == 'r' for k, _ in refs) or not refs:
            stats['en étapes'] += 1; continue
        jobs.append((i, [n for _, n in refs])); tags[i] = (name, t)
    print(len(jobs), 'relations à tracer dans le monde', dict(stats), flush=True)
    # Le pays d'abord : un point suffit, et le reste du monde n'est pas tracé.
    P, V = Planete(), Communes()
    firsts = [next((w[0] for w in (P.way(r) for r in refs[:5]) if w), None) for _, refs in jobs]
    keep = [n for n, p in enumerate(firsts) if p]
    d, at = V.near([firsts[n] for n in keep])
    jobs = [jobs[n] for n, dd, a in zip(keep, d, at) if V.rows[a][1] in pays and dd < 60000]
    print(len(jobs), 'dans la zone', flush=True)
    out = {}
    with ProcessPoolExecutor(4, initializer=_ouvre) as pool:
        for i, line, km in pool.map(trace, jobs, chunksize=200):
            if line is None:
                stats[km] += 1; continue
            name, t = tags[i]
            loop = metres(line[0], line[-1]) < 250
            lien = bool(LIAISON.search(name))
            if not loop and km < 3:
                stats['courte'] += 1; continue
            site = t.get('website', '')
            out[i] = {'id': i, 'name': name, 'km': round(km, 2), 'loop': loop, 'line': line, 'lien': lien and not loop, 'min': B.heures(t.get('duration')), 'sac': t.get('sac_scale', ''),
                      'by': t.get('operator', '') if len(t.get('operator', '')) < 70 and '@' not in t.get('operator', '') and latin(t.get('operator', '')) else '',
                      'site': site if site.startswith('https://') and 'web.archive' not in site and len(site) < 200 else '', 'net': t.get('network', ''), 'ref': t.get('ref', '')}
    if cont != 'EU':
        pris = collections.defaultdict(list)
        for i, m, t in relations():
            if i in out:
                for k, n, _ in membres(m): pris[n].append(out[i]['km'])
        out.update(nommes(pays, V, pris, stats))
    print(len(out), dict(stats), flush=True)
    # Ce que chacune longe.
    grid = B.lieux(True)
    gone = 0
    for w in list(out.values()):
        w['seen'] = B.croises(w['line'], grid)
        # « A - B » : un bout de réseau balisé ; on ne le garde que s'il mène à un endroit connu.
        if w['lien'] and not any(r[5] >= 6 and r[0] in B.NATURE for r, _ in w['seen']):
            del out[w['id']]; gone += 1
    print(len(out), 'gardées,', gone, 'liaisons')
    os.makedirs(CACHE + cont, exist_ok=True)
    json.dump(out, open(CACHE + cont + '/balades.json', 'w'), ensure_ascii=False)


def corridors(cont):
    """Autour des grandes traversées tenues à la main : leurs chemins, et les villages, refuges, lits, vivres, points d'eau et cols à moins de 3 km."""
    defs = json.load(open(ICI + '/grands-%s.json' % {'EU': 'europe'}.get(cont, 'monde')))['grands']
    noms = {d['id']: re.compile(d['noms'], re.I) for d in defs if d.get('noms')}
    members, mine = {}, {d['id']: list(d['rel']) for d in defs}
    for i, m, t in relations():
        members[i] = m
        for k, rx in noms.items():
            if t.get('route') in ('hiking', 'foot', 'walking') and rx.search(t.get('name', '')):
                mine[k].append(i)
    P = Planete()
    rels, seen, cells = [], {}, set()
    for d in defs:
        ways, todo, done = [], list(mine[d['id']]), set()
        while todo:
            n = todo.pop()
            if n in done:
                continue
            done.add(n)
            if n not in members:
                print('  ?', d['id'], 'relation', n, 'absente'); continue
            for k, r, role in membres(members[n]):
                if k == 'w': ways.append(r)
                elif k == 'r' and not re.search('alternat|excursion|approach|connection', role): todo.append(r)
        out = []
        for r in dict.fromkeys(ways):
            line = P.way(r)
            if len(line) > 1:
                out.append({'type': 'way', 'geometry': [{'lon': x, 'lat': y} for x, y in line]})
                for x, y in line[::4] + line[-1:]:
                    cells.add((int(y * 50 // 1), int(x * 50 // 1)))
        print('%-20s %5d chemins, %d relations' % (d['id'], len(out), len(done)))
        rels.append({'id': d['id'], 'tags': {}, 'members': out})
    near = {(a + i, b + j) for a, b in cells for i in (-2, -1, 0, 1, 2) for j in (-2, -1, 0, 1, 2)}
    lots = collections.defaultdict(list)
    for l in open(PLANETE + 'pois.tsv', encoding='utf-8'):
        la, lo, t = l.rstrip('\n').split('\t')
        la, lo = float(la), float(lo)
        if (int(la * 50 // 1), int(lo * 50 // 1)) not in near:
            continue
        t = json.loads(t)
        name = nom(t)
        if name: t['name'] = name
        else: t.pop('name', 0)
        e = {'lon': lo, 'lat': la, 'tags': t}
        k = t.get('tourism')
        if t.get('place') in ('city', 'town', 'village', 'hamlet') and name: lots['bourgs'].append(e)
        elif k in ('alpine_hut', 'wilderness_hut') or t.get('amenity') == 'shelter' and name: lots['refuges'].append(e)
        elif k in ('hostel', 'guest_house', 'chalet', 'camp_site', 'hotel') and name: lots['lits'].append(e)
        elif t.get('shop') in ('supermarket', 'convenience', 'bakery', 'general', 'greengrocer', 'butcher') : lots['vivres'].append(e)
        elif t.get('amenity') in ('drinking_water', 'fountain') or t.get('natural') == 'spring' or t.get('drinking_water') == 'yes': lots['eau'].append(e)
        elif (t.get('natural') in ('peak', 'saddle') or t.get('mountain_pass')) and name: lots['reperes'].append(e)
    os.makedirs(CACHE + cont + '/geo', exist_ok=True)
    lots['h'] = rels
    for k in ('h', 'bourgs', 'refuges', 'lits', 'vivres', 'eau', 'reperes'):
        print(k, len(lots[k]))
        json.dump({'elements': lots[k]}, open(CACHE + cont + '/geo/' + k + '.json', 'w'), ensure_ascii=False)


def neige(cont):
    """Ski de randonnée : itinéraires nommés seulement. Ski de fond : toutes les pistes, rangées par domaine (`neige.py`)."""
    import neige as N
    pays, P, V = zone(cont), Planete(), Communes()
    dedans = lambda lines: [n for n, (d, a) in enumerate(zip(*V.near([l[0] for l in lines]))) if V.rows[a][1] in pays and d < 80000] if lines else []
    mort = lambda t: any(t.get(k) in ('yes', 'abandoned', 'disused') for k in ('piste:abandoned', 'abandoned', 'disused')) or t.get('state') in ('proposed', 'abandoned')
    titre = lambda t: nom({**t, 'name': t.get('piste:name') or t.get('name') or ''})
    E, tours = [], []
    for i, m, t in relations():
        genre = t.get('piste:type', '')
        if mort(t) or not ('nordic' in genre or 'skitour' in genre):
            continue
        mine = [(n, P.way(n)) for k, n, role in membres(m) if k == 'w']
        mine = [(n, w) for n, w in mine if len(w) > 1]
        if not mine:
            continue
        if 'skitour' in genre and 'nordic' not in genre:
            part = chaine([w for _, w in mine])
            if titre(t) and longueur(part[0]) > 0.8 * sum(map(longueur, part)): tours.append((titre(t), t, part[0]))
        else:
            t = {**t, 'name': titre(t)}; t.pop('piste:name', 0)
            E.append({'type': 'relation', 'id': i, 'tags': t, 'members': [{'type': 'way', 'ref': n, 'geometry': [{'lon': x, 'lat': y} for x, y in w]} for n, w in mine]})
    seuls = collections.defaultdict(list)
    for l in open(PLANETE + 'pistes.tsv', encoding='utf-8'):
        i, t = l.rstrip('\n').split('\t')
        if '"piste:type"' not in t: continue
        t = json.loads(t); genre = t['piste:type']
        if mort(t) or not ('nordic' in genre or 'skitour' in genre): continue
        w = P.way(int(i))
        if len(w) < 2: continue
        if 'nordic' in genre:
            t = {**t, 'name': titre(t)}; t.pop('piste:name', 0)
            E.append({'type': 'way', 'id': int(i), 'tags': t, 'geometry': [{'lon': x, 'lat': y} for x, y in w]})
        elif titre(t): seuls[titre(t)].append((t, w))
    for name, rows in seuls.items():
        # Des chemins du même nom qui se suivent font une trace.
        for part in chaine([w for _, w in rows]): tours.append((name, rows[0][0], part))
    print(len(tours), 'traces de ski de randonnée,', len(E), 'pistes de fond dans le monde', flush=True)
    vus, ski = set(), []
    for n in dedans([l for _, _, l in tours]):
        name, t, line = tours[n]
        name = re.sub(r'^(freeride|ski ?tour(e|ing|en)?|ski de rando\w*|scialpinis\w+|piste de ski de rando\w*)\b\s*[:–-]?\s*(auf (den|die|das) )?|\s*\(?(aufstieg|abfahrt|skitour|ski ?tour|variante?)\)?$', '', name, flags=re.I).strip(' :-')
        km = longueur(line) / 1000
        if len(name) < 4 or len(name) > 90 or vide(name) or not 0.8 <= km <= 30 or re.search(r'variant|schneeschuh|snowshoe|abfahrt|downhill|freeride|\b(aufstiegs?|up|down|link)(spur|route|track)?\b|pistentour|verbindung', name, re.I): continue
        k = (name.lower(), round(line[0][1], 1), round(line[0][0], 1))
        if k in vus: continue
        vus.add(k)
        ski.append({'name': name[0].upper() + name[1:], 'km': round(km, 2), 'line': line, 'hard': t.get('piste:difficulty') in ('advanced', 'expert', 'freeride', 'extreme'), 'by': ''})
    print(len(ski), 'gardées')
    lines = [[(p['lon'], p['lat']) for p in (e['geometry'] if e['type'] == 'way' else e['members'][0]['geometry'])] for e in E]
    E = [E[n] for n in dedans(lines)]
    print(len(E), 'pistes de fond dans la zone')
    os.makedirs(CACHE + cont + '/geo', exist_ok=True)
    json.dump({'elements': E}, open(CACHE + cont + '/geo/neige.json', 'w'), ensure_ascii=False)
    json.dump(ski, open(CACHE + cont + '/ski.json', 'w'), ensure_ascii=False)
    json.dump(N.fond(CACHE + cont + '/geo/neige.json', 180), open(CACHE + cont + '/fond.json', 'w'), ensure_ascii=False)


if __name__ == '__main__':
    {'balades': balades, 'corridors': corridors, 'neige': neige}[sys.argv[1]](sys.argv[2])
