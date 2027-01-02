"""Les agendas ouverts d'Amérique, du Canada au Brésil, lus par relever.py comme ceux d'europe.py (sources, licences et pays sans agenda : README.md).

On ne garde que des faits : titre (dans sa langue), genre, lieu, jours, adresse de la page. Jamais le nom ni le téléphone d'un contact.
Cours, ateliers, conférences, réunions, remises de diplômes, courses de bienfaisance : pas une sortie de voyage, ils sont sautés.
"""
import csv, io, json, re, time, urllib.parse, urllib.request
from collections import defaultdict
from datetime import date

from ailleurs import gather, get, raw
from asie import a_run
from europe import calm, clean, kind_of, openagenda, out_of, places, plain

# =====================================================================  QUÉBEC
# Ministère du Tourisme, « SIT Québec : événements », CC BY 4.0. Toute la province. Le ministère dit lui-même quelles dates sont estimées : elles ne sont pas montrées.
SIT = 'https://www.donneesquebec.ca/recherche/dataset/82b06c86-253a-4e77-a050-c022462e90eb/resource/633fea25-6c70-43f6-8db1-547103849080/download/sit-quebec-evenements.csv'
QUEBEC = {'Festival': 'festival', 'Concert, spectacle': 'concert', 'Manifestation sportive': 'sport', 'Grande exposition': 'expo', 'Salon / foire': 'market', 'Fête populaire': 'party', 'Expérience multimédia / immersive': 'expo',
          'Village éphémère': 'other', 'Concours / tournoi': 'sport', 'Marché de Noël': 'market', 'Brocante / braderie': 'market'}
# Toute une saison (le Canadien, le Rocket, CF Montréal), des soirées d'un jour par semaine : la fiche ne dit pas quels soirs.
NOT_QUEBEC = re.compile(r'club de hockey canadien|^cf montreal|victoire de montreal|match du rocket|\bopen mic\b|improvisation|5 a 7|5 a set|soirees? jazz|syli d.or|serie arts|a l.annee|coupe charade|cache ca\$h|rdv musicaux|route des sommets|^le national$|relache scolaire|cheerfest|idance|hit the floor|place des arts junior|domesicle|samedi famille|startupfest|fetiche|burlesque|sapins du monde')
SPORT_WORDS = [('cycling', r'velo|cyclis\w*|bmx|gravel'), ('winterSports', r'ski\w*|snow\w*|nordique|loppet|neiges?|patinage'), ('tennis', r'tennis|omnium banque nationale|coupe de la reine'), ('motorsport', r'formula 1|f1 academy|grand prix (?:du|de) (?:quebec|canada|valcourt)|snowcross|ski-doo'),
               ('iceHockey', r'hockey|phoenix'), ('volleyball', r'volley\w*'), ('basketball', r'basket\w*|globetrotters'), ('football', r'soccer'), ('swimming', r'triathlon|xterra|h2o'), ('gymnastics', r'gymni\w*'), ('athletics', r'marathon|trail|course|\d+ ?k(?:m)?|race|court')]
SPORT_WORDS = [(name, re.compile(r'\b(?:' + words + r')\b')) for name, words in SPORT_WORDS]
sport_in = lambda *words: next((name for text in words for name, pattern in SPORT_WORDS if pattern.search(plain(text))), '')


def quebec(first, last):
    iso = lambda value: '-'.join(reversed(value.split('/')))
    rows = []
    for e in csv.DictReader(io.StringIO(raw(SIT).decode('utf-8-sig', 'replace')), delimiter=';'):
        name, what, start, end = clean(e['NomEtablissement']), e['TypeEtablissement'], iso(e['PeriodeOuvertureDateDebut'].strip()), iso((e['PeriodeOuvertureDateFin'] or e['PeriodeOuvertureDateDebut']).strip())
        if what not in QUEBEC or e['PeriodeOuvertureDatesEstimees'] == 'Oui' or len(start) != 10 or len(end) != 10 or not e['Latitude'].strip() or NOT_QUEBEC.search(plain(name)): continue
        where = clean(e['PointDeService'])
        if re.search(r'virtuel', plain(where)): continue
        kind, sport = QUEBEC[what], ''
        if kind == 'concert' and re.search(r'theatre|comedie|cirque|ballet|danse|comique|humour|show|circus|magicien|noisette|tohu|ldva|7 doigts', plain(f"{name} {where} {e['ActivitesRecreativesCulturelles']} {e['Theme']}")) and not re.search(r'concert|symphon|orchestr|jazz', plain(name)): kind = 'show'
        if kind in ('concert', 'show'):
            if re.match(r'festival|animaze', plain(name)): kind = 'festival'
            elif re.match(r'expo ', plain(name)): kind = 'market'
            elif re.search(r'musee', plain(where)) and (date.fromisoformat(end) - date.fromisoformat(start)).days > 7: kind = 'expo'
            elif 'disney sur glace' in plain(name): kind = 'show'
        if kind == 'sport':
            sport = 'athletics' if re.match(r'course en sentier', plain(name)) else sport_in(name, e['ActivitesSportivesTerrestres'])
            if re.search(r'ludicon|altergo', plain(name)): kind, sport = 'other', ''
        # Une pièce ou une fête se tient sur sa période ; au-delà de deux mois, la fiche ne dit plus quels jours.
        spans = [(start, end)] if kind == 'expo' else a_run(start, end, 62)
        rows.append([name, kind, sport, '' if re.match(r'divers|plusieurs', plain(where)) else where, clean(e['Municipalite']), e['Latitude'].strip(), e['Longitude'].strip(), spans, e['SiteInternet'] or ''])
    return gather(rows)


# =====================================================================  TORONTO
# « Festivals & Events », ville de Toronto, Open Government Licence – Toronto. Un seul fichier de 270 Mo, chaque événement répété à chaque date : lu au fil de l'eau.
TORONTO = 'https://ckan0.cf.opendata.inter.prod-toronto.ca/dataset/9201059e-43ed-4369-885e-0b867652feac/resource/8900fdb2-7f6c-4f50-8581-b463311ff05d/download/file.json'
TORONTO_KINDS = [('sport', {'Run/Walk', 'Cycling', 'Sports'}), ('concert', {'Music'}), ('show', {'Theatre', 'Comedy', 'Dance', 'Live Performances'}), ('expo', {'Arts/Exhibits'}), ('market', {"Farmers' Market", 'Consumer Show/Convention'}), ('party', {'Celebrations', 'Nightlife', 'Food/Culinary', 'Cultural'}), ('visit', {'Tour', 'History', 'Museum'})]
NOT_TORONTO = re.compile(r'book club|skate lending|package|mentorship|workshop|class\b|curatorial|talks?\b|crafts?\b|scavenger|winter weeds|knowing when|competition|showcase featuring|ceremony|wellbeing|fire building|introduction to|drawing|book launch|open house|mixer', re.I)


MONTHS = 'Jan Feb Mar Apr May Jun Jul Aug Sep Oct Nov Dec'.split()


def stream(url, most=600_000_000):
    """Les objets de {"value":[{…},{…}]}, un par un, sans garder tout le fichier en mémoire."""
    decoder, left, begun = json.JSONDecoder(strict=False), '', False
    with urllib.request.urlopen(urllib.request.Request(url, headers={'User-Agent': 'catalog-builder'}), timeout=90) as answer:
        reader, size = io.TextIOWrapper(answer, encoding='utf-8', errors='replace'), 0
        while chunk := reader.read(1 << 22):
            size += len(chunk)
            if size > most: raise RuntimeError('trop gros')
            left += chunk
            if not begun:
                at = left.find('[')
                if at < 0: continue
                left, begun = left[at + 1:], True
            at = 0
            while True:
                while at < len(left) and left[at] in ', \r\n\t': at += 1
                if at >= len(left) or left[at] != '{': break
                try: one, at = decoder.raw_decode(left, at)
                except ValueError: break
                yield one
            left = left[at:]


def toronto(first, last):
    rows, seen = [], set()
    for e in stream(TORONTO):
        if (e.get('event_enddate') or '')[:10] < first: continue
        name, tags = calm(clean(e['event_name'])), set(e.get('event_category') or [])
        if tags & {'Talks', 'Seminars/Workshops', 'Camp', 'Virtual/Online Event', 'Literary'} and 'Consumer Show/Convention' not in tags or NOT_TORONTO.search(name) or e.get('event_status') not in (None, '', 'Approved'): continue
        kind = next((kind for kind, wanted in TORONTO_KINDS if tags & wanted), 'other')
        if tags & {'Theatre', 'Comedy', 'Dance'}: kind = 'show'
        if 'Museum' in tags and 'Arts/Exhibits' in tags or 'Arts/Exhibits' in tags and re.search(r'\bexhibit(ion)?\b(?! place)', name, re.I): kind = 'expo'
        if re.search(r'\bfestival\b', name, re.I): kind = 'festival'
        if 'Trivia' in tags: kind = 'other'
        if 'Consumer Show/Convention' in tags or re.search(r'\bmarket\b(?! gallery)|sale$', name, re.I): kind = 'market'
        if 'Tour' in tags and re.search(r'\btour\b', name, re.I): kind = 'visit'
        sport = ''
        if kind == 'sport':
            sport = sport_in(name) or ('athletics' if re.search(r'\brun\b', name, re.I) else '')
            if not sport or re.search(r'glow in the wild|skate by', name, re.I): kind, sport = 'other', ''
        # Plusieurs lieux à la fois : on ne sait pas lequel.
        if len(e.get('event_locations') or []) != 1: continue
        place = e['event_locations'][0]
        try: point = json.loads(place.get('location_gps') or '[]')[0]
        except (ValueError, IndexError): continue
        # Le jour tel que la ville l'écrit : « Nov 08, 2026 - 11 a.m. ».
        written = [re.match(r'(\w{3}) (\d\d), (\d{4})', d.get('sdate') or '') for d in e.get('event_dates') or []]
        days = sorted({f"{m[3]}-{MONTHS.index(m[1]) + 1:02}-{m[2]}" for m in written if m and m[1] in MONTHS})
        if not days or (name, *days) in seen: continue
        seen.add((name, *days))
        # Une exposition ouverte presque tous les jours : sa période ; un marché du samedi : ses samedis.
        spans = [(days[0], days[-1])] if kind == 'expo' and len(days) > 20 else [(d, d) for d in days]
        rows.append([name, kind, sport, clean(place.get('location_name')), 'Toronto', str(point['gps_lat']).strip(), str(point['gps_lng']).strip(), spans, e.get('event_website') or ''])
    return gather(rows)


# =====================================================================  ALBERTA
# Edmonton : « Events », ville d'Edmonton (Open Data Terms of Use). Les fêtes de rue n'ont pas de point (« Roads – Central ») : elles ne s'affichent pas.
EDMONTON = {'Festivals': 'festival', 'Music & Performing Arts': 'concert', 'Arts & Culture': 'party', 'Sports & Recreation': 'sport', 'Parade & Processions': 'party', 'Programming': 'party', 'Educational & Special Interest': 'other'}
NOT_ALBERTA = re.compile(r'graduation|rehearsal|yoga|lessons|rentals|mixer|proclamation|\bwalks?\b|bbq|breakfast|course\b|conference|leadership|new members|make art|making art history|speaker|talk\b|club|first friday|family fun night|book sale|corporate|grand opening|edmonton arts council presents|light tour|recital|paws?ty|strays|stigma|strides|coldest night|girls on the run|run for women|rcacs', re.I)


def edmonton(first, last):
    rows = []
    for e in get(f"https://data.edmonton.ca/resource/64u3-c7bh.json?{urllib.parse.urlencode({'$limit': 5000, '$where': f"ends>='{first}'"})}"):
        name, kind = clean(e['title']), EDMONTON.get(e.get('event_type'))
        if not kind or not e.get('latitude') or NOT_ALBERTA.search(name): continue
        sport = ''
        if kind == 'sport':
            sport = 'winterSports' if re.search(r'nordi|ski|ice climbing|essa', name, re.I) else 'athletics' if re.search(r'\brun\b|5k|5 peaks', name, re.I) else sport_in(name)
            if not sport: kind = 'other'
        if re.search(r'swing n|ice grooves|concert', name, re.I): kind = 'concert'
        if re.search(r'\bfest(ival)?\b', name, re.I): kind = 'festival'
        start, end = e['begins'][:10], (e.get('ends') or e['begins'])[:10]
        # Un été entier de soirées : la ville ne dit pas lesquelles.
        if (date.fromisoformat(end) - date.fromisoformat(start)).days > 20: continue
        rows.append([name, kind, sport, clean(e.get('event_venue')), 'Edmonton', e['latitude'], e['longitude'], [(start, end)], (e.get('event_link') or {}).get('url') or ''])
    return gather(rows)


def reddeer_events():
    there = 'https://data.reddeer.ca/api/datasets/events?'
    total = get(there + 'skip=0&take=1')['totalCount']
    return get(there + urllib.parse.urlencode({'skip': max(0, total - 500), 'take': 500}))['events']


# Red Deer : le calendrier de la ville, Open Government Licence – Red Deer. Le point des salles vient d'OpenStreetMap (lieux.json).
def red_deer(first, last):
    points, rows = places('reddeer'), []
    for e in reddeer_events():
        name, hall = clean(e['title']), clean(e['venue'])
        if (e['startTime'] or '')[:10] < first or hall not in points or out_of(name) or NOT_ALBERTA.search(name): continue
        kind = 'concert' if re.search(r'in concert|bach|new world|diamonds are|singers|symphony', name, re.I) else 'show' if re.search(r'theatre|maestro|austen', f'{name} {hall}', re.I) else kind_of(name, '', 'other')[0]
        # Une séance de cinéma n'est montrée que dans un festival.
        if re.search(r'movie|screening', name, re.I) and 'festival' not in name.lower(): continue
        rows.append([name, 'festival' if 'festival' in name.lower() else kind, '', hall, 'Red Deer', *points[hall], [(e['startTime'][:10],) * 2], ''])
    return gather(rows)


# =====================================================================  ÉTATS-UNIS
# Austin : la grande halle de la ville (Palmer Events Center, Austin Convention Center), douze mois d'avance, domaine public. Salons de métier, examens et banquets sautés.
AUSTIN = [('sport', r'table tennis'), ('market', r'sale\b|show\b|bazaar|markets?\b|garage|convention|art fair|christmas affair|plantmania'), ('festival', r'fest\b|festival'), ('other', r'tattoo|komoricon|pop cats|celebration')]
NOT_AUSTIN = re.compile(r'marathon expo|10k expo|traffic show|trade shows|brand show|accountancy|hospitality|build expo|power sports|retailers', re.I)


def austin(first, last):
    points, rows = places('austin'), []
    for e in get(f"https://datahub.austintexas.gov/resource/p9ma-z6y9.json?{urllib.parse.urlencode({'$limit': 500, '$where': f"depart_date>='{first}'"})}"):
        name = re.sub(r'^20\d\d | - \w+ 20\d\d$| 20\d\d$', '', clean(e['event_name']))
        kind = next((kind for kind, words in AUSTIN if re.search(words, name, re.I)), None)
        if not kind or NOT_AUSTIN.search(name) or e['location'] not in points: continue
        url = (e.get('website') or '').strip()
        rows.append([name.title() if name.isupper() else name, kind, 'tableTennis' if kind == 'sport' else '', e['location'], 'Austin', *points[e['location']], [(e['arrive_date'][:10], e['depart_date'][:10])], url if url.startswith('http') else 'https://' + url if re.fullmatch(r'[\w.-]+\.[a-z]{2,}(/\S*)?', url) else ''])
    return gather(rows)


# San Francisco : « Our415 », ville de San Francisco (Public Domain Dedication and License). Des milliers de cours ; seuls les spectacles gratuits des bibliothèques sont une sortie.
def san_francisco(first, last):
    rows = []
    for e in get(f"https://data.sf.gov/resource/8i3s-ih2a.json?{urllib.parse.urlencode({'$limit': 2000, '$where': f"event_end_date>='{first}' and event_name like 'Performance:%'"})}"):
        name = clean(clean(e['event_name'])).split(':', 1)[1].strip()
        if not e.get('latitude') or re.search(r'sing-along|very first|open mic|on the page|for all$', name, re.I): continue
        hall = clean(e.get('site_location_name'))
        kind = 'concert' if re.search(r'quartet|symphony|music|concert|ensemble|演唱|kalimba', name, re.I) else 'party' if re.search(r'lion danc', name, re.I) else 'show'
        rows.append([name, kind, '', hall if 'library' in hall.lower() else f'{hall} Library', 'San Francisco', e['latitude'], e['longitude'], [(e['event_start_date'][:10], e['event_end_date'][:10])], e['more_info']['url'] if isinstance(e.get('more_info'), dict) else e.get('more_info') or ''])
    return gather(rows)


# =====================================================================  BRÉSIL
# « Mapa Cultural do Ceará » (Fortaleza et tout l'État), secrétariat à la culture. Le portail national refuse les programmes : il n'est pas lu.
MAPA = 'https://mapacultural.secult.ce.gov.br/api/'
CEARA = [('expo', {'Exposição', 'Artes Visuais', 'Fotografia'}), ('show', {'Teatro', 'Dança', 'Artes Circenses', 'Performance', 'Ópera', 'Humor'}), ('concert', {'Música', 'Música Popular', 'Música Erudita'}), ('party', {'Cultura Tradicional', 'Cultura Afro-brasileira', 'Cultura Indígena'})]
NOT_CEARA = re.compile(r'oficina|curso|aula|roda de conversa|palestra|semin[aá]rio|encontro|homenagem|inscri[cç]|forma[cç][aã]o|workshop|bate-?papo|lan[cç]amento d[eo] livro|visita mediada|ensaio|clube|brincando|desenho|reuni[aã]o|edital|pr[eé]-projeto|semana pedag|contação|sessão', re.I)


def ceara(first, last):
    shows = get(f"{MAPA}event/findOccurrences?{urllib.parse.urlencode({'@from': first, '@to': last})}")
    many = lambda ids: [sorted(ids)[n:n + 120] for n in range(0, len(ids), 120)]
    found = lambda what, fields, ids: {o['id']: o for some in many(ids) for o in get(f"{MAPA}{what}/find?{urllib.parse.urlencode({'@select': fields, 'id': 'IN(' + ','.join(map(str, some)) + ')'})}")}
    halls = {(o.get('space') or {}).get('id') for o in shows} - {None}
    events, spaces = found('event', 'id,name,terms,singleUrl', {o['event_id'] for o in shows}), found('space', 'id,name,location,En_Municipio,endereco,parent', halls)
    whole = found('space', 'id,name,location,En_Municipio', {s['parent'] for s in spaces.values() if isinstance(s.get('parent'), int)})
    spot = lambda s: (float(s['location']['latitude']), float(s['location']['longitude'])) if s and s.get('location') and abs(float(s['location']['latitude'] or 0)) > 0.1 else None
    dates, rows = defaultdict(list), []
    for o in shows: dates[o['event_id'], (o.get('space') or {}).get('id')].append((o['starts_on'][:10],) * 2)
    for (event, hall), spans in dates.items():
        e, s = events.get(event), spaces.get(hall)
        if not e or not s: continue
        name, words, home = re.sub(r'^\((?:Convocat[oó]ria)\)\s*-\s*', '', clean(e['name']), flags=re.I), set((e.get('terms') or {}).get('linguagem') or []), whole.get(s.get('parent'))
        point = spot(s) or spot(home)
        if not point or NOT_CEARA.search(name) or 'Formação' in words: continue
        kind = next((kind for kind, wanted in CEARA if words & wanted), None) or ('market' if re.search(r'\bfeira\b', name, re.I) else 'festival' if re.search(r'festival', name, re.I) else None)
        # Une projection, un jeu chaque lundi, une réunion : rien ne dit qu'on y va en voyage.
        if not kind: continue
        where = clean(s['name'])
        if home and plain(home['name']) not in plain(where): where = f"{where}, {clean(home['name'])}"
        # « Teatro » tout court ne dit pas lequel : sa rue.
        elif ' ' not in where and s.get('endereco'): where = f"{where}, {clean(s['endereco'].split(',')[0])}"
        rows.append([name, kind, '', where, clean(s.get('En_Municipio') or (home or {}).get('En_Municipio') or '').title() or 'Fortaleza', *point, spans, e.get('singleUrl') or ''])
    return gather(rows)


# =====================================================================  LES GRANDS RENDEZ-VOUS, DU CANADA À LA TERRE DE FEU
# Wikidata (CC0) : finales, grands prix, combats, festivals datés AU JOUR et rattachés à UNE salle ou un stade qui a son point. Une ville, un pays, plusieurs stades : on ne devine pas.
BIG = re.compile(r'festival edition|music festival|sporting event edition|sport competition at|Super Bowl|martial arts event|wrestling event|boxing event|football match|Grand Prix|Indianapolis 500|Masters Tournament|championship|beauty pageant|fan convention|recurring event edition|tennis tournament edition|horse race', re.I)
NOT_BIG = re.compile(r'election|award|legislat|season|conference|draft|academic|symposium|corflu|hall of fame|next gen', re.I)
BIG_SPORTS = [('football', r'association football|nwsl|soccer|football at the'), ('basketball', r'basketball'), ('combat', r'\bufc\b|boxing|wrestling|\braf \d|judo|karate|fencing|taekwondo| vs\.? '), ('motorsport', r'grand prix|indianapolis 500|daytona|nascar|formula'), ('volleyball', r'volleyball'), ('tennis', r'^(?!table).*\btennis'), ('tableTennis', r'table tennis'),
              ('iceHockey', r'ice hockey|iihf|university cup|stanley'), ('golf', r'golf|masters tournament|pga'), ('rugby', r'rugby'), ('handball', r'handball'), ('badminton', r'badminton'), ('cycling', r'cycling|cycliste'), ('swimming', r'diving|swimming|triathlon|surfing'), ('gymnastics', r'gymnastics'), ('athletics', r'athletics|marathon'), ('horseRacing', r'kentucky derby|horse racing'), ('winterSports', r'skiing|snowboard|biathlon')]


def sparql(query): return get('https://query.wikidata.org/sparql?format=json&query=' + urllib.parse.quote(query))['results']['bindings']


def great_dates(first, last):
    found = {}
    for prop in ('P580', 'P585'):
        # Le jour exact seulement (précision 11) : « mars 2027 » s'écrit aussi 2027-03-01.
        for b in sparql(f'''SELECT ?e ?s ?f WHERE {{ hint:Query hint:optimizer "None" . ?v wikibase:timeValue ?s . hint:Prior hint:rangeSafe true .
          FILTER(?s >= "{first}T00:00:00Z"^^xsd:dateTime && ?s <= "{last}T00:00:00Z"^^xsd:dateTime) ?v wikibase:timePrecision 11 . ?c psv:{prop} ?v . ?e p:{prop} ?c . OPTIONAL {{ ?e wdt:P582 ?f }} }}'''):
            found.setdefault(b['e']['value'].split('/')[-1], (b['s']['value'][:10], b.get('f', {}).get('value', b['s']['value'])[:10]))
        time.sleep(1)
    about, ids = {}, sorted(i for i in found if i[0] == 'Q')
    for n in range(0, len(ids), 200):
        for b in sparql(f'''SELECT ?e ?fr ?en ?es ?pt ?kind ?loc ?place ?town ?at ?people ?url WHERE {{ VALUES ?e {{ {' '.join('wd:' + i for i in ids[n:n + 200])} }} ?e wdt:P276 ?loc . ?loc wdt:P625 ?at .
          OPTIONAL {{ ?loc wdt:P1082 ?people }} OPTIONAL {{ ?loc rdfs:label ?place FILTER(lang(?place) = "en") }} OPTIONAL {{ ?loc wdt:P131 ?t . ?t rdfs:label ?town FILTER(lang(?town) = "en") }}
          OPTIONAL {{ ?e wdt:P31 ?k . ?k rdfs:label ?kind FILTER(lang(?kind) = "en") }} OPTIONAL {{ ?e wdt:P856 ?url }} OPTIONAL {{ ?e rdfs:label ?fr FILTER(lang(?fr) = "fr") }} OPTIONAL {{ ?e rdfs:label ?en FILTER(lang(?en) = "en") }} OPTIONAL {{ ?e rdfs:label ?es FILTER(lang(?es) = "es") }} OPTIONAL {{ ?e rdfs:label ?pt FILTER(lang(?pt) = "pt") }} }}'''):
            one = about.setdefault(b['e']['value'].split('/')[-1], {'kinds': set(), 'halls': {}})
            one['kinds'].add(b.get('kind', {}).get('value', ''))
            one['halls'][b['loc']['value']] = (b.get('place', {}).get('value', ''), b.get('town', {}).get('value', ''), b['at']['value'], 'people' in b)
            one |= {k: b[k]['value'] for k in ('fr', 'en', 'es', 'pt', 'url') if k in b}
        time.sleep(1)
    rows = []
    for i, one in about.items():
        kinds, name = ' / '.join(one['kinds']), one.get('fr') or one.get('en') or one.get('es') or one.get('pt')
        words = f"{one.get('en', '')} / {kinds}"
        if not name or len(one['halls']) != 1 or not BIG.search(kinds) or NOT_BIG.search(words): continue
        hall, town, at, people = next(iter(one['halls'].values()))
        year = re.search(r'\b20\d\d\b(?![–-])', name)
        # « 2026 » dans le nom et 2027 dans la date : l'un des deux est faux.
        if people or not hall or year and year[0] != found[i][0][:4]: continue
        lon, lat = re.findall(r'-?[\d.]+', at)[:2]
        if float(lon) > -30 or float(lon) < -170: continue
        sport = next((s for s, pattern in BIG_SPORTS if re.search(pattern, words, re.I)), '')
        if re.search(r'super bowl|grey cup', words, re.I): sport = ''
        kind = 'festival' if re.search(r'festival', kinds, re.I) else 'sport' if sport or re.search(r'sport|championship|super bowl|race|match', kinds, re.I) else 'other'
        start, end = found[i]
        rows.append([name[0].upper() + name[1:], kind, sport if kind == 'sport' else '', hall, town.replace('Old Toronto', 'Toronto'), lat, lon, [(start, max(start, end))], one.get('url') or ''])
    return gather(rows)


# OpenAgenda, comme en Europe : quelques instituts français, musées et salles.
def openagenda_america(first, last): return openagenda(first, last, ['US', 'CA', 'MX', 'GT', 'HN', 'SV', 'NI', 'CR', 'PA', 'CU', 'DO', 'HT', 'JM', 'BS', 'BB', 'TT', 'CO', 'VE', 'EC', 'PE', 'BO', 'CL', 'AR', 'UY', 'PY', 'BR', 'GY', 'SR'])


# nom, lecteur, zone (sud, ouest, nord, est), minimum (un sixième de ce que la source donnait en janvier 2027)
AMERICA = [
    ('Québec', quebec, (44.9, -79.8, 62.6, -57.0), 82), ('Toronto', toronto, (43.5, -79.7, 43.9, -79.1), 34),
    ('Edmonton', edmonton, (53.3, -113.8, 53.75, -113.2), 5), ('Red Deer', red_deer, (52.2, -113.95, 52.35, -113.7), 1),
    ('Austin', austin, (30.1, -98.0, 30.55, -97.5), 4), ('San Francisco', san_francisco, (37.6, -122.6, 37.9, -122.3), 1),
    ('Ceará', ceara, (-7.95, -41.5, -2.7, -37.2), 10), ('Grands rendez-vous d’Amérique', great_dates, (-56, -170, 75, -30), 3),
    ('OpenAgenda, Amérique', openagenda_america, (-56, -170, 75, -30), 1),
]
