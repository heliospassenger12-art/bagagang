"""Les agendas ouverts d'Europe, pays par pays, lus par relever.py comme ceux d'ailleurs.py (sources, licences et pays sans agenda : README.md).

On ne garde que des faits : titre, genre, lieu, jours, adresse de la page. Jamais le nom, l'e-mail ni le téléphone d'un contact.
Pas de point dans la source : lieux.json le porte (lieux.py, une fois pour toutes) ; sinon l'événement ne s'affiche pas.
Ateliers, cours, réunions, messes, collectes de sang : pas une sortie de voyage, ils sont sautés.
"""
import csv, html, io, json, re, unicodedata, urllib.parse
from concurrent.futures import ThreadPoolExecutor
from datetime import date, datetime, timedelta, timezone
from pathlib import Path
from zoneinfo import ZoneInfo

from ailleurs import gather, get, pages, raw, said

HERE = Path(__file__).resolve().parent
plain = lambda value: ''.join(c for c in unicodedata.normalize('NFD', (value or '').lower()) if not unicodedata.combining(c)).replace('ß', 'ss').replace('ø', 'o')
clean = lambda value: re.sub(r'\s+', ' ', html.unescape(re.sub(r'<[^>]{0,80}>', ' ', value or ''))).strip()
places = lambda source: json.loads((HERE / 'lieux.json').read_text()).get(source, {})

# --- Le genre, d'après les mots du titre quand la base n'en donne pas. Dans l'ordre : le premier trouvé gagne.
WORDS = [('concert', r'\w*concerts?|\w*konzert\w*|\w*koncert\w*|concierto\w*|concerto|concerti|concertgebouw|orchest\w*|orquest\w*|orkest\w*|orchestra|jazz|blues|recital\w*|r[ei]citaal|sinfon\w*|symphon\w*|\w*philharmon\w*|filharmon\w*|\w*chor|choeurs?|choirs?|coral|operas?|oper|operette|opereta|live music|gospel|quartett?o?|quatuor|cuarteto|\w*musik|muusika|requiem|ceilidh|trad session|tribute'),
         ('show', r'theat\w+|teat\w+|\w*theater|ballets?|ballett|cirque|circo|circus|comed\w+|stand-? ?up|kabarett\w*|cabaret|musicals?|danse|danza|dance show|humour|spectacles?|monolog\w*|titeres|marionn\w+|puppet\w*|panto|pantomime|magicien|magia|\w*lesung|liest aus|krimi\w*|escape dinner|etendus'),
         ('market', r'\w*markt|\w*maerkte|\w*markte|mercat\w*|mercadillos?|mercado\w*|mercatin\w*|markets?|brocantes?|vide-? ?greniers?|\w*borse|\w*basar|feria de|fira|fiera|fairs?|marches? (?:de noel|aux|artisanal|local|nocturne)\w*|farmers'),
         ('expo', r'expo|exposi\w+|\w*ausstellung\w*|exhibitions?|mostra|tentoonstelling|vystava|nayttely|utstallning|naitus|belen|belenes|pessebres?|krippen\w*'),
         ('festival', r'\w*festival\w*|festspiele?|fleadh'),
         ('party', r'\w*fest|fetes?|fiestas?|festa|festes|sagra|\w*karneval\w*|\w*fasching\w*|biikebrennen|buergbrennen|sonnenwend\w*|johannisfeuer|tanz-? ?tee|\w*fasnacht\w*|carnavals?|carnevale|carnival|laetare|cavalcades?|cabalgatas?|parades?|\w*umzug|\w*ball|bal|feux?|fireworks|\w*feuerwerk|silvester\w*|kirchweih|kirmes|kermesses?|party|parties|bierborse|osterfeuer|krampus\w*'),
         ('visit', r'\w*fuhrung(?:en)?|\w*rundgang|visites?|visitas?|visita|guided|(?:walking|guided|boat|bus|city|food|wine|heritage) tours?|\w*wanderung|\w*spaziergang|\w*schneeschuhtour|stadttour|randonnees?|balades?|promenades?|rondleiding\w*|hike|walks?|excursion\w*|escursion\w*|itinerari\w*|ruta|rutas|schifffahrt|\w*rundfahrt|tastings?|verkostung|\w*verkostung|(?:wein|bier|whisky)\w*probe')]
WORDS = [(kind, re.compile(r'\b(?:' + words + r')\b')) for kind, words in WORDS]
SPORTS = [('iceHockey', r'eishockey|ice hockey|hockey su ghiaccio|hockey sur glace|jaakiekko'), ('basketball', r'basket\w*'), ('handball', r'handball|pallamano|balonmano'), ('volleyball', r'volley\w*'), ('tableTennis', r'tischtennis|table tennis|tennis de table'),
          ('football', r'\w*fussball\w*|football|futbol|calcio|soccer'), ('rugby', r'rugby'), ('tennis', r'tennis'), ('badminton', r'badminton'), ('motorsport', r'motocross|supercross|rallye?|motorrad\w*'), ('horseRacing', r'horse racing|pferderennen|race ?course|hippodrome'),
          ('winterSports', r'ski\w*|biathlon|langlauf\w*|snowboard\w*|skispringen|eiskunstlauf'), ('cycling', r'cycling|cyclis\w*|cyclo\w*|radrennen|radmarathon|ciclis\w*|vtt|gravel|ronde van'), ('swimming', r'triathlon|natation|schwimm\w*'),
          ('athletics', r'\w*marathon|\w*lauf|trail|corrida|cross|10 ?km|5k|10k|fun run|jogging|carrera popular|cursa|san silvestre')]
SPORTS = [(name, re.compile(r'\b(?:' + words + r')\b')) for name, words in SPORTS]
# Pas une sortie : cours, ateliers, réunions, offices religieux, soins, clubs d'habitués, tickets revendus pour toute une saison.
NOT_OUT = re.compile(r'\b(?:\w*workshops?|ateliers?|\w*kurs|\w*kurse|kurs\w+|cours|courses?(?= d(?:e|a)|$)|stages?|tall?ere?s?|curso?s|corso|corsi|laboratori\w*|seminar\w*|lessons?|class(?:es)?|\w*unterricht|training|trainings|yoga|pilates|qi ?gong|tai ?chi|meditation\w*|fitness|gymnasti\w*|aquafit\w*|nordic walking|'
                     r'\w*sprechstunde|\w*beratung\w*|selbsthilfe\w*|\w*treff|\w*treffen|\w*stammtisch\w*|\w*gottesdienst\w*|\w*andacht\w*|heilige messe|rosenkranz\w*|gebet\w*|blutspende\w*|don de sang|collectes?|croix-rouge|permanences?|repair ?cafes?|ludotheque|bibliotheque|bibliotek\w*|bebes?|krabbel\w*|eltern\w*|babies|baby|toddler\w*|'
                     r'seniorer|senior\w*|aines|mayores|club de lectura|clubes? de|lesekreis|book club|story ?time|conseil (?:communal|municipal)|consejo|sitzung\w*|reunions?|assembl\w+|generalversammlung|jahreshauptversammlung|\w*versammlung|webinar\w*|online|zoom|formations?|inscriptions?|fermetures?|schulferien|ferienspiel\w*|ferienprogramm|camps?|'
                     r'networking|conference de presse|vortrag\w*|vortrage|conferences?|conferencias?|lectures?|kongress|summit|portes ouvertes|job ?day|berufsschau|information\w*|infoabend|kartenspiel\w*|belote|scrabble|mahjong|bridge|bingo|jeux de societe|tricot|strick\w*|nah\w*treff|handarbeit\w*|celibataires|speed ?dating|singles|'
                     r'kahoot|spielen?achmittag|\w*spielenachmittag|\w*terminkalender\w*|suppenkuche|mittagstisch|trauernde\w*|trauer\w*|gesprachskreis|summer school|grant writing|schiessabend|schiesssport|patenbitten|make your own|bastel\w*|\w*vereenegung|(?:afternoon|evening|morning) screening|nintendo|\w*copia_copia\w*|medicale|scolaires?|eleves|abonaments?|abonos?|vereinsmeisterschaft\w*|sale of work|auditions?|rehearsal|\w*proben|impuls|heilfasten|massage\w*|klangschalen\w*|kneipp\w*|terrainkur\w*|ruckbildung|entspannung\w*|atem\w*|krouzek\w*|prednaska|dilna|kutsikate)\b')
SEASON_TICKET = re.compile(r'\bsaison 20\d\d')


# « Détektiv-Rallye », « Christbaumversteigerung der Abteilung Fußball », « école de foot » : un mot de sport, pas un match.
NOT_PLAYED = re.compile(r'versteigerung|detektiv|akademie|schule\b|hase und igel|escuela|escola|scuola')

GUIDED = re.compile(r'(?:\w+ )?(?:\w*fuhrung|visites? (?:guidee|commentee)s?|visitas? guiada|visita guidata|guided tour)\b')

def kind_of(title, more='', default=None):
    """(genre, sport). Les mots du titre d'abord, puis ceux de la source ; sinon `default` (None : on ne garde pas)."""
    for words in (plain(title), plain(more)):
        # Un sport ne se déduit que du titre : « piste de ski » dans une description n'en fait pas un match.
        sport = next((name for name, pattern in SPORTS if pattern.search(words)), '') if words == plain(title) and not NOT_PLAYED.search(words) else ''
        # « Führung durch die Ausstellung » : on suit un guide, ce n'est pas l'exposition.
        kind = 'visit' if GUIDED.match(words) else next((kind for kind, pattern in WORDS if pattern.search(words)), None)
        if sport and kind in (None, 'party'): return 'sport', sport
        if kind: return kind, ''
    return default, ''


out_of = lambda *words: NOT_OUT.search(plain(' '.join(w for w in words if w))) or SEASON_TICKET.search(plain(words[0]))


SMALL = set('a al alla amb con d da de dei del dell della delle di e ed el els i il in l la le les nel per su sul un una y'.split())


def calm(name):
    """« SAGRA DELLA ZUCCA » → « Sagra della Zucca »."""
    if not name.isupper(): return name
    return re.sub(r"[^\W\d_]+", lambda m: m[0].lower() if m.start() and m[0].lower() in SMALL else m[0].capitalize(), name)


def days(start, end, zone=None):
    """Premier et dernier jour. Une fin au petit matin reste le soir du début ; `zone` : les heures sont en temps universel."""
    def read(value):
        if zone and len(value) > 10: return datetime.fromisoformat(value.replace('Z', '+00:00')).astimezone(ZoneInfo(zone)).replace(tzinfo=None)
        return datetime.fromisoformat(value[:19].replace(' ', 'T'))
    first = read(start)
    last = read(end) if end else first
    if len(end or '') > 10 and last.hour < 6: last -= timedelta(hours=6)
    return first.date().isoformat(), max(first, last).date().isoformat()


def each_day(start, end, first, last, keep):
    at, stop = max(date.fromisoformat(start), date.fromisoformat(first)), min(date.fromisoformat(end), date.fromisoformat(last))
    return [((at + timedelta(n)).isoformat(),) * 2 for n in range(max(0, (stop - at).days + 1)) if keep(at + timedelta(n))]


WEEK = ['MO', 'TU', 'WE', 'TH', 'FR', 'SA', 'SU']


def repeated(rule, start, first, last):
    """Les jours d'une règle de répétition (RFC 5545), seulement les formes simples et bornées ; None : trop compliquée, on ne devine pas."""
    parts = dict(p.split('=', 1) for p in re.findall(r'RRULE:(\S+)', rule)[0].split(';') if '=' in p) if 'RRULE:' in rule else {}
    days_in = lambda name: {f'{d[:4]}-{d[4:6]}-{d[6:8]}' for line in re.findall(name + r'[^:\s]*:(\S+)', rule) for d in line.split(',')}
    found, without = {(d, d) for d in days_in('RDATE')}, days_in('EXDATE')
    if parts.get('COUNT') == '1' or not parts: found.add((start, start))
    elif 'COUNT' in parts or int(parts.get('INTERVAL', 1)) != 1: return None
    else:
        until = parts.get('UNTIL', '')
        end = f'{until[:4]}-{until[4:6]}-{until[6:8]}' if until else last
        by = [d for d in parts.get('BYDAY', '').split(',') if d]
        if parts.get('FREQ') == 'DAILY' and not by: keep = lambda d: True
        elif parts.get('FREQ') == 'WEEKLY' and all(d in WEEK for d in by): keep = lambda d: WEEK[d.weekday()] in (by or [WEEK[date.fromisoformat(start).weekday()]])
        elif parts.get('FREQ') == 'MONTHLY' and len(by) == 1 and (m := re.fullmatch(r'\+?([1-4])(\w\w)', by[0])): keep = lambda d: WEEK[d.weekday()] == m[2] and (d.day - 1) // 7 + 1 == int(m[1])
        else: return None
        found |= set(each_day(start, end, first, last, keep))
    return sorted(d for d in found if d[0] not in without)


def ods(host, dataset, where='', select=''):
    query = {k: v for k, v in (('where', where), ('select', select)) if v}
    return get(f'https://{host}/api/explore/v2.1/catalog/datasets/{dataset}/exports/json?{urllib.parse.urlencode(query)}')


# =====================================================================  IRLANDE
# Fáilte Ireland, l'office national du tourisme, CC BY 4.0. Tout le pays ; pas de genre : il vient du titre, puis du début du texte.
def ireland(first, last):
    rows = []
    for e in csv.DictReader(io.StringIO(raw('https://failteireland.azure-api.net/opendata-api/v2/events/csv').decode('utf-8-sig', 'replace'))):
        name = clean(e['Name'])
        if out_of(name) or not e.get('Latitude'): continue
        kind, sport = kind_of(name, clean(e.get('Description'))[:160] + ' ' + (e.get('Venue Name') or ''), 'other')
        iso = lambda value: '-'.join(reversed(value.split('/')))
        rows.append([name, kind, sport, e.get('Venue Name') or '', e['County'], e['Latitude'], e['Longitude'], [(iso(e['Start Date']), iso(e['End Date'] or e['Start Date']))], e.get('Contact URL') or ''])
    return gather(rows)


# =====================================================================  BELGIQUE
# Communes de Wallonie (iMio) sur odwb.be, et Visit Gent (Modellicentie Gratis Hergebruik).
WALLONIA = {'theater_show': 'show', 'party_folklore': 'party', 'concert_festival': 'concert', 'exhibition_artistic_meeting': 'expo', 'flea_market_market': 'market', 'trade_fair_fair': 'market', 'stroll_discovery': 'visit'}
CLOSED = re.compile(r'\b(ateliers?|stages?|cours|ferme|fermeture|collecte|nouvel an des|inscriptions?|enquete|poubelles?|college|ecole|classes|gouter des|cafe papote|souper|diner|projection|cine-?club)\b')


def wallonia(first, last):
    fields = 'title,category,topics,start_datetime,end_datetime,recurrence,coordinates,address_city,owner_name,owner_diary_name,event_url,ticket_url'
    rows = []
    for e in ods('www.odwb.be', 'evenements-en-wallonie', f"end_datetime>='{first}'", fields):
        name, point, category = clean(e['title']), e['coordinates'], e['category']
        if not point or not e['start_datetime'] or out_of(name) or CLOSED.search(plain(name)): continue
        kind, sport = kind_of(name)
        if category and category not in WALLONIA: continue
        kind = (kind if category == 'concert_festival' and kind == 'festival' else WALLONIA[category]) if category else kind
        if not kind: continue
        span = days(e['start_datetime'], e['end_datetime'], 'Europe/Brussels')
        spans = repeated(e['recurrence'], span[0], first, last) if e.get('recurrence') else [span]
        if spans: rows.append([name, kind, sport if kind == 'sport' else '', e['owner_diary_name'] if re.search(r'centre culturel|theatre|musee', plain(e['owner_diary_name'])) else '', e['address_city'] or e['owner_name'] or '', point['lat'], point['lon'], spans, e['event_url'] or e['ticket_url'] or ''])
    return gather(rows)


def ghent(first, last):
    return gather([name, kind_of(name, e.get('description_nl') or '', 'other')[0], '', clean(e['ctcname_nl']), 'Gent', e['geo']['lat'], e['geo']['lon'], [(e['date_start'], e['date_end'])], e['url'] or '']
                  for e in ods('data.stad.gent', 'toeristische-evenementen-visit-gent', f"date_end>='{first}'") if e['geo'] and not out_of(name := clean(e['name_nl'])))


# =====================================================================  SUISSE ET VOISINS
# OpenAgenda, le jeu « événements publics » (Licence Ouverte). La France y est aussi : DATAtourisme la couvre déjà.
AROUND = ['AT', 'BE', 'CH', 'CY', 'CZ', 'DE', 'DK', 'EE', 'ES', 'FI', 'GB', 'GR', 'HR', 'HU', 'IE', 'IT', 'LT', 'LU', 'LV', 'MC', 'ME', 'MT', 'NL', 'NO', 'PL', 'PT', 'RO', 'SE', 'SI', 'SK']


def openagenda(first, last, codes=AROUND):
    fields = 'title_fr,keywords_fr,timings,location_coordinates,location_name,location_city,canonicalurl,originagenda_title'
    countries = ','.join(f"'{c}'" for c in codes)
    rows = []
    for e in ods('public.opendatasoft.com', 'evenements-publics-openagenda', f"lastdate_end>='{first}' and location_countrycode in ({countries})", fields):
        name, point, words = clean(e['title_fr']), e['location_coordinates'], ' '.join(e['keywords_fr'] or []) if isinstance(e['keywords_fr'], list) else e['keywords_fr'] or ''
        where = clean(e['location_name'])
        if not point or not name or out_of(name) or re.search(r'celibataires|ccef|easy learning|ludotheque|team france', plain(e['originagenda_title'])): continue
        home = plain(f"{where} {e['originagenda_title']}")
        fallback = 'show' if re.search(r'theatre|comedie', home) else 'concert' if re.search(r'victoria hall|fnac spectacles|ensemble|cite bleue', home) else 'expo' if re.search(r'bicentenaire|bicentennial', home) else None
        kind, sport = kind_of(name, words, fallback)
        if kind == 'visit' and fallback in ('show', 'concert'): kind = fallback
        if not kind: continue
        spans = [days(t['begin'], t['end']) for t in json.loads(e['timings'] or '[]') if t.get('begin')]
        # Une exposition ouverte chaque jour de la semaine : ses jours, pas ses heures.
        if kind == 'expo' and len(spans) > 20: spans = [(min(s[0] for s in spans), max(s[1] for s in spans))]
        rows.append([name, kind, sport, where, e['location_city'] or '', point['lat'], point['lon'], spans, e['canonicalurl'] or ''])
    return gather(rows)


# Bâle : stade et halles de St. Jakob (police cantonale), CC BY 4.0. Les matchs du FC Bâle sont déjà dans public/matchs.
def basel(first, last):
    points, rows = places('basel'), []
    for e in ods('data.bs.ch', '100419', f"datum>='{first}'"):
        name = clean(e['name'])
        if e['standort'] not in points or out_of(name) or re.search(r'sonntagsverkauf|kinder|schul|tag der|messe|supply|\bexpo\b', plain(name)): continue
        kind, sport = kind_of(name, '', 'sport' if re.search(r'swiss indoors|trophy|world cup|cup\b|open\b|classics|master|night of the jumps|\b(?:fcb|fc|ehc) ', plain(name)) else 'show')
        rows.append([name, kind, 'tennis' if 'swiss indoors' in plain(name) else 'iceHockey' if 'ehc ' in plain(name) else 'football' if re.search(r'\bfcb?\b', plain(name)) else sport, e['standort'], 'Basel', *points[e['standort']], [(e['datum'],) * 2], e['link'] or ''])
    return gather(rows)


# =====================================================================  LUXEMBOURG (et la frontière)
# sitraka.lu, CC BY 4.0 « faits seulement ». Adresse écrite, sans point : lieux.json.
COUNTRIES = {'Luxembourg', 'Germany', 'France', 'Belgium', 'Rhineland-Palatinate', 'Saarland', 'Moselle', 'Meurthe-et-Moselle', 'North Rhine-Westphalia', 'Wallonia', 'Lorraine', 'Meuse', 'Grand Est'}
TOWNS = {'Luxembourg City': 'Luxembourg', 'Luxembourg-Ville': 'Luxembourg', 'Luxembourg-Kirchberg': 'Luxembourg', 'Luxembourg-Grund': 'Luxembourg', 'Luxembourg-Hollerich': 'Luxembourg', 'Luxembourg-Clausen': 'Luxembourg', 'Kirchberg': 'Luxembourg', 'Treves': 'Trier', 'Liege': 'Liège', 'Nancy-Maxéville': 'Maxéville'}


def split_street(value):
    """« 54 rue de Hollerich » ou « Fort-Worth-Platz 1 » → (rue, numéro)."""
    m = re.match(r'^(\d+\s?[a-zA-Z]?)(?:\s?-\s?\d+\w?)?,?\s+(\D.+)$', value)
    if m: return m[2].strip(), m[1].replace(' ', '')
    m = re.match(r'^(.+?\D)\s+(\d+\s?[a-zA-Z]?)(?:\s?[-–/]\s?\d+\w?)?$', value)
    return (m[1].strip(' ,'), m[2].replace(' ', '')) if m else ('', '')


# Les salles où l'on ne joue presque que de la musique : le titre n'est souvent que le nom du groupe.
STAGES = re.compile(r'\b(rockhal|den atelier|galaxie|swt arena|philharmonie|bam|boite a musiques|gudde wellen|arenes de metz|kulturfabrik)\b')


def read_place(text):
    """« BAM, 20 boulevard d'Alsace, Metz, France » → noms possibles, rue, numéro, commune."""
    bits = [b.strip() for b in text.split(',') if b.strip()]
    while len(bits) > 1 and bits[-1].strip('()') in COUNTRIES and not (bits[-1] == 'Luxembourg' and len(bits) == 2): bits.pop()
    street = number = town = ''
    halls = bits[:1]
    for bit in bits[1:]:
        bare = re.sub(r'\s*\(.*?\)|^commune of ', '', bit)
        if m := re.match(r'^(?:[LBF]-)?\d{4,5}\s+(.+)$', bare): town = m[1]
        elif split_street(bare)[0] and not street: street, number = split_street(bare)
        else:
            if town and bit is not bits[-1] or bit is not bits[-1]: halls.append(bare)
            town = bare
    if len(bits) == 1: town = re.sub(r'\s*\(.*?\)', '', bits[0])
    names = [n.strip() for h in halls for n in (re.sub(r'\s*\(.*?\)', '', h), *re.split(r' – | - ', re.sub(r'\s*\(.*?\)', '', h))) if len(n.strip()) > 2]
    return list(dict.fromkeys(names)), street, number, TOWNS.get(town, town)


def keys_of(names, street, number, town): return [f'{plain(n)}|{plain(town)}' for n in names] + ([f'{plain(street)} {number.lower()}|{plain(town)}'] if street else [])


def luxembourg(first, last):
    points, rows = places('luxembourg'), []
    for e in get('https://sitraka.lu/events-open.json')['events']:
        name = clean(e['title'])
        if e['category'] not in ('Culture', 'Sport') or out_of(name) or re.search(r'\b(tba|to be (announced|confirmed))\b', e['location'].lower()): continue
        names, street, number, town = read_place(e['location'])
        point = next((points[k] for k in keys_of(names, street, number, town) if k in points), None)
        if not point: continue
        kind, sport = kind_of(name, e['location'] + (' concert' if STAGES.search(plain(e['location'])) else ''), 'sport' if e['category'] == 'Sport' else 'other')
        if e['category'] == 'Culture' and kind == 'sport': kind, sport = 'other', ''
        rows.append([name, kind, sport, names[0], town, *point, [(e['date'][:10], (e.get('endDate') or e['date'])[:10])], e.get('url') or e.get('detail') or ''])
    return gather(rows)


# =====================================================================  ALLEMAGNE
# Bavière : BayernCloud Tourismus (offices de tourisme du Land), CC BY-SA 4.0, CC BY 4.0 ou CC0 selon la fiche.
BAVARIA = [('concert', r'musik|konzert|oper'), ('show', r'auffuhrung|theater|kabarett|buhnenkunst|musical'), ('expo', r'ausstellung'), ('market', r'markte?|\w+markte?|borse'), ('party', r'feste?|traditionelles fest|tradition & brauchtum|volksfest'),
           ('visit', r'fuhrung|fuhrungen|schifffahrt|ausflug|ausflugsfahrten|wanderung|exkursion'), ('sport', r'sportveranstaltung|wettkampf')]
NOT_BAVARIA = re.compile(r'kurse?\b|vortrag|gesundheit|religiose|senioren\b|seminar|wellness|workshop|kinderprogramm|digital')


def many(value): return value if isinstance(value, list) else [value] if value else []


def bavaria(first, last):
    graph = json.loads(raw('https://data.bayerncloud.digital/dcat/36a736f7-9e2d-4be5-b0f0-45ada2ff7013.jsonld', 220_000_000, 240))['@graph']
    known, events = {}, []
    for x in graph:
        types = many(x.get('@type'))
        if 'Event' in types: events.append(x)
        elif 'skos:Concept' in types: known[x['@id']] = plain(x.get('skos:prefLabel') if isinstance(x.get('skos:prefLabel'), str) else '')
        elif x.get('geo'): known[x['@id']] = x
    del graph
    rows = []
    for e in events:
        name = clean(e.get('name'))
        place = next((known[l['@id']] for l in many(e.get('location')) if isinstance(known.get(l.get('@id')), dict)), None)
        licence = f"{e.get('sdLicense')} {e.get('cc:license')}"
        if not place or not name or not e.get('startDate') or out_of(name) or re.search(r'-n[cd]', licence): continue
        labels = [known[c['@id']] for c in many(e.get('dc:classification')) if isinstance(known.get(c.get('@id')), str)]
        every = '|'.join(labels)
        if NOT_BAVARIA.search(every) or 'gottesdienst' in every: continue
        kind, sport = kind_of(name)
        kind = kind or next((k for k, p in BAVARIA if any(re.fullmatch(r'(?:' + p + r')', bit.strip()) for l in labels for bit in re.split(r',| & | und ', l))), 'other')
        spans = []
        for s in many(e.get('eventSchedule')):
            start, end, by = s.get('startDate', '')[:10], (s.get('endDate') or s.get('startDate') or '')[:10], {d.split('/')[-1][:2].upper() for d in many(s.get('byDay'))}
            every_week, every_day = s.get('repeatFrequency') == 'P1W', s.get('repeatFrequency') == 'P1D'
            if not start: continue
            if start == end or not s.get('repeatFrequency') or every_day: spans.append((start, end))
            elif every_week and by: spans += each_day(start, end, first, last, lambda d: WEEK[d.weekday()] in by)
            elif s['repeatFrequency'] == 'P1M' and len(by) == 1 and isinstance(s.get('byMonthWeek'), int): spans += each_day(start, end, first, last, lambda d: WEEK[d.weekday()] in by and (d.day - 1) // 7 + 1 == s['byMonthWeek'])
            gone = {d[:10] for d in many(s.get('exceptDate')) if isinstance(d, str)}
            spans = [x for x in spans if x[0] != x[1] or x[0] not in gone]
        if not many(e.get('eventSchedule')): spans = [days(e['startDate'], e.get('endDate') or '')]
        where = place.get('address') if isinstance(place.get('address'), dict) else {}
        url = next((u for u in many(e.get('sameAs')) if isinstance(u, str) and '#' not in u), '')
        rows.append([name, kind, sport if kind == 'sport' else '', clean(place.get('name') if isinstance(place.get('name'), str) else ''), where.get('addressLocality') or '', place['geo']['latitude'], place['geo']['longitude'], spans, url])
    return gather(rows)


# Schleswig-Holstein : base touristique du Land, licence Creative Commons dans chaque fiche. L'adresse du fichier change chaque jour.
HOLSTEIN = [('concert', r'.*konzert.*|klassik|jazz & blues|rock & pop|oper & operette|musikveranstaltungen'), ('show', r'theater|shows & variete|musical|kleinkunst|humor'), ('expo', r'ausstellung(en)?'), ('market', r'.*markt|messe'),
            ('party', r'feste|volksfest|lichterfest|party.*|stadtfeste & markte|kulinarische feste & markte|feste & markte|sonstige feste & markte'), ('visit', r'.*fuhrung(en)?|wattwanderung|rundfahrt|ausfluge|abend- und nachtwanderungen'), ('sport', r'sonstige sportveranstaltungen')]
NOT_HOLSTEIN = re.compile(r'kurse|vortrag|gesundheit|religion|gottesdienst|yoga|meditation|wellness|basteln|kongresse')


def holstein(first, last):
    url = get('https://opendata.schleswig-holstein.de/api/3/action/package_show?id=a7a32f11-6249-463b-aa28-bb6b229c2d8a')['result']['resources'][0]['url']
    if not url.startswith('https://opendata.schleswig-holstein.de/'): raise RuntimeError('adresse inattendue')
    body = json.loads(raw(url, 260_000_000, 240))
    rows = []
    for e in body if isinstance(body, list) else max(body.values(), key=lambda v: len(v) if isinstance(v, list) else 0):
        name, place = clean(said(e.get('title'), 'de')), e.get('location') or {}
        geo = place.get('geoInfo') or {}
        point, free = geo.get('coordinates') or {}, said((e.get('mediaLicense') or {}).get('i18nName'), 'de')
        labels = [plain(said(c['i18nName'], 'de')) for c in e.get('categories') or []]
        if not name or not point.get('latitude') or e.get('cancelled') or not re.fullmatch(r'CC0|CC-BY(-SA)?', free or '') or out_of(name): continue
        kind, sport = kind_of(name)
        kind = kind or next((k for k, p in HOLSTEIN if any(re.fullmatch(p, l.strip()) for l in labels)), None)
        if not kind and (any(NOT_HOLSTEIN.search(l) for l in labels) or not labels): continue
        rows.append([name, kind or 'other', sport if kind == 'sport' else '', clean(said(place.get('title'), 'de')), geo.get('city') or '', point['latitude'], point['longitude'], [(d['date'][:10],) * 2 for d in e.get('eventDates') or [] if d.get('date') and not d.get('soldout')], ''])
    return gather(rows)


# Cologne : agenda de la mairie, licence « dl-de/zero ».
def cologne(first, last):
    rows = []
    for e in get('https://www.stadt-koeln.de/externe-dienste/open-data/events-od.php?ndays=330')['items']:
        name = clean(e['title'])
        if out_of(name) or re.search(r'bibliothek|vhs|volkshochschule|burgerzentrum', plain(e['veranstaltungsort'])) or not e.get('latitude'): continue
        kind, sport = kind_of(name, clean(e.get('description')), 'expo' if 'museum' in plain(e['veranstaltungsort']) else None)
        if kind: rows.append([name, kind, sport, clean(e['veranstaltungsort']), 'Köln', e['latitude'], e['longitude'], [(e['beginndatum'], e['endedatum'] or e['beginndatum'])], e['link']])
    return gather(rows)


# Neuss : agenda de la ville, CC BY 4.0. Adresse écrite, sans point libre : lieux.json.
NEUSS = {'Ausstellungen': 'expo', 'Märkte, Börsen': 'market', 'Theater, Kabarett': 'show', 'Brauchtum und Feste': 'party', 'Jazz, Rock, Pop': 'concert', 'Klassische Musik': 'concert', 'Ballett und Tanz': 'show', 'Partys': 'party'}


def neuss(first, last):
    points, rows = places('neuss'), []
    for e in get('https://opendata.rhein-kreis-neuss.de/api/explore/v2.1/catalog/datasets/stadt-neuss-veranstaltungskalender/exports/json?' + urllib.parse.urlencode({'where': f"datetimeend>='{first}'", 'select': 'name,kategorie,ort,datetimestart,datetimeend,url'})):
        if e['kategorie'] in NEUSS and e['ort'] in points and not out_of(name := clean(e['name'])):
            rows.append([name, NEUSS[e['kategorie']], '', e['ort'].split(',')[0], 'Neuss', *points[e['ort']], [days(e['datetimestart'], e['datetimeend'], 'Europe/Berlin')], e['url'] or ''])
    return gather(rows)


# =====================================================================  AUTRICHE
# Linz : Linz Termine, CC BY 4.0. Salles avec leur adresse, sans point : lieux.json.
LINZ = [('expo', 'Museen & Ausstellungen'), ('concert', 'Konzerte & Unterhaltung'), ('concert', 'Klassische & traditionelle Musik'), ('show', 'Theater & Kabarett'), ('show', 'Musicals & Shows'), ('market', 'Märkte & Messen'), ('party', 'Feste & Bälle'), ('party', 'Party & Nightlife'), ('party', 'Brauchtum'), ('visit', 'Führungen & Touren')]


def linz(first, last):
    points, rows = places('linz'), []
    body = raw('https://www.linztermine.at/schnittstelle/downloads/events_xml.php').decode('utf-8', 'replace')
    for e in re.findall(r'<event .*?</event>', body, re.S):
        cut = lambda pattern: clean((re.search(pattern + r'\s*<!\[CDATA\[(.*?)\]\]>', e, re.S) or ['', ''])[1])
        name, where, tags = cut('<title>'), re.search(r'<location id="(\d+)"', e), set(re.findall(r'<tag id="\d+"><!\[CDATA\[(.*?)\]\]>', e))
        kind = next((k for k, tag in LINZ if tag in tags), None)
        if not kind or not where or where[1] not in points or out_of(name): continue
        rows.append([name, kind, '', cut(r'<location id="\d+">'), 'Linz', *points[where[1]], [days(a, b) for a, b in re.findall(r'<date dFrom="([^"]+)" dTo="([^"]+)"', e)], cut(r'<links>\s*<link>\s*<url>')])
    return gather(rows)


# =====================================================================  ESPAGNE
# Pays basque et Navarre : Kulturklik, CC BY 4.0. Le point est celui de la commune : on prend celui de la salle (lieux.json).
EUSKADI = {'Concierto': 'concert', 'Teatro': 'show', 'Danza': 'show', 'Exposición': 'expo', 'Festival': 'festival', 'Feria': 'market', 'Fiestas': 'party', 'Bertsolarismo': 'show', 'Circo': 'show'}
euskadi_pages = lambda: pages(lambda n: f'https://api.euskadi.eus/culture/events/v1.0/events/upcoming?_elements=100&_page={n}', get('https://api.euskadi.eus/culture/events/v1.0/events/upcoming?_elements=100&_page=1')['totalPages'])


def euskadi(first, last):
    points, rows = places('euskadi'), []
    for page in euskadi_pages():
        for e in page['items']:
            place, name = f"{e.get('establishmentEs')}|{e.get('municipalityEs')}", clean(e.get('nameEs') or e.get('nameEu')).strip('"')
            if place not in points or e.get('typeEs') not in EUSKADI or out_of(name): continue
            rows.append([name, EUSKADI[e['typeEs']], '', e['establishmentEs'], e['municipalityEs'].split('/')[0].strip(), *points[place], [(e['startDate'][:10], (e.get('endDate') or e['startDate'])[:10])], e.get('sourceUrlEs') or e.get('urlEventEs') or ''])
    return gather(rows)


# Castille-et-León : agenda culturel de la région, CC BY 4.0.
CASTILLA = {'Teatro títeres monólogo': 'show', 'Concierto': 'concert', 'Exposición': 'expo', 'Magia': 'show', 'Circo': 'show', 'Danza': 'show', 'Fiesta': 'party'}


def castilla(first, last):
    return gather([name, CASTILLA[e['tematica']], '', clean(e['lugar_celebracion']), e['nombre_localidad'], e['latitud'], e['longitud'], [(e['fecha_inicio'][:10], (e.get('fecha_fin') or e['fecha_inicio'])[:10])], e['enlace_contenido'] or '']
                  for e in ods('analisis.datosabiertos.jcyl.es', 'eventos-de-la-agenda-cultural-categorizados-y-geolocalizados') if e.get('tematica') in CASTILLA and e.get('latitud') and not out_of(name := clean(e['titulo'])))


# Catalogne : agenda culturel de la Generalitat (réutilisation libre en citant la source).
CATALONIA = [('concert', 'concerts'), ('concert', 'opera'), ('expo', 'exposicions'), ('show', 'teatre'), ('show', 'dansa'), ('show', 'circ'), ('show', 'magia'), ('festival', 'festivals-i-mostres'), ('market', 'fires-i-mercats'), ('party', 'festes'), ('party', 'gegants'), ('party', 'sardanes'), ('visit', 'rutes-i-visites')]


def catalonia(first, last):
    rows = []
    for e in get('https://analisi.transparenciacatalunya.cat/resource/rhpv-yr4f.json?' + urllib.parse.urlencode({'$limit': 8000, '$where': f"data_fi>='{first}'"})):
        tags, name = {t.split('/')[-1] for t in (e.get('tags_categor_es') or '').split(',')}, clean(e['denominaci'])
        kind = next((k for k, tag in CATALONIA if tag in tags), None)
        if not kind or not e.get('latitud') or tags & {'activitats-virtuals', 'cursos'} or e.get('amagar_dates') == 'Si' or e.get('data_fi_aproximada') == 'true' or out_of(name): continue
        rows.append([name, kind, '', clean(e.get('espai')), calm((e.get('municipi') or '').split('/')[-1].replace('-', ' ').upper()), e['latitud'], e['longitud'], [(e['data_inici'][:10], e['data_fi'][:10])], e.get('url') or ''])
    return gather(rows)


# Saragosse : agenda de la mairie (réutilisation libre en citant la source).
ZARAGOZA = [('concert', 'Música'), ('show', 'Teatro y Artes Escénicas'), ('expo', 'Exposiciones'), ('expo', 'Artes plásticas'), ('party', 'Ferias y Fiestas'), ('sport', 'Deporte'), ('visit', 'Visitas Turísticas')]


def zaragoza(first, last):
    fetch, rows = lambda n: get(f'https://www.zaragoza.es/sede/servicio/cultura/evento/list.json?rows=200&start={n * 200}&srsname=wgs84'), []
    for n in range(15):
        page = fetch(n)['result']
        for e in page:
            labels, name = {c.get('title') for c in e.get('category') or [] if isinstance(c, dict)}, clean(e['title'])
            kind = next((k for k, l in ZARAGOZA if l in labels), None)
            if not kind or out_of(name) or 'talleres' in plain(e.get('type') or ''): continue
            sport = kind_of(name)[1] if kind == 'sport' else ''
            if kind == 'sport' and not sport: continue
            for s in many(e.get('subEvent')):
                place = s.get('location') or {}
                point = (place.get('geometry') or {}).get('coordinates')
                if not point or not s.get('startDate'): continue
                spans, week = [(s['startDate'][:10], (s.get('endDate') or s['startDate'])[:10])], {plain(h.get('dayOfWeek'))[:2] for h in many(s.get('openingHours'))}
                names = ['lu', 'ma', 'mi', 'ju', 'vi', 'sa', 'do']
                if kind != 'expo' and week <= set(names) and 0 < len(week) < 7 and spans[0][0] != spans[0][1]: spans = each_day(*spans[0], first, last, lambda d: names[d.weekday()] in week)
                rows.append([name, kind, sport, clean(place.get('title')), 'Zaragoza', point[1], point[0], spans, f"https://www.zaragoza.es/sede/servicio/cultura/evento/{e['id']}"])
        if len(page) < 200: break
    return gather(rows)



# =====================================================================  PORTUGAL
# Lisbonne : Agenda Cultural de Lisboa (mairie), CC BY 4.0 ; les salles ont leur point dans la même base.
LISBON = [('concert', r'musica|concertos?|opera|fado'), ('show', r'teatro|danca|circo|stand-?up|humor'), ('expo', r'artes|exposic\w+|arte|fotografia'), ('festival', r'festival\w*'), ('market', r'feiras?|mercados?'), ('visit', r'visitas.*|percursos.*|passeios.*')]


def quiet(url):
    """Après la dernière page, ce service répond une erreur."""
    try: return get(url, 2)
    except Exception: return []


def lisbon(first, last):
    base, rows, halls = 'https://www.agendalx.pt/wp-json/agendalx/v1', [], {}
    for v in get(f'{base}/venues'):
        meta = v.get('meta') or {}
        lat, lon = ((meta.get(k) or [''])[0] for k in ('_lat', '_lng'))
        if re.fullmatch(r'\d\d\.\d+', lat or '') and re.fullmatch(r'-\d+\.\d+', lon or ''): halls[v['slug']] = (float(lat), float(lon))
    # Cinquante fiches par page ; la base ne dit pas combien de pages elle a.
    with ThreadPoolExecutor(3) as pool: found = [e for page in pool.map(lambda n: quiet(f'{base}/events?per_page=50&page={n}'), range(1, 16)) for e in page]
    for e in found:
        name = clean((e.get('title') or {}).get('rendered'))
        hall = next((v for slug, v in (e.get('venue') or {}).items() if slug in halls), None) if isinstance(e.get('venue'), dict) else None
        tags = [plain(c['name']) for c in (e.get('categories_name_list') or {}).values()] if isinstance(e.get('categories_name_list'), dict) else []
        kind = next((k for k, p in LISBON if any(re.fullmatch(p, t) for t in tags)), None)
        if not hall or not kind or out_of(name) or any(re.search(r'criancas|ciencias|literatura', t) for t in tags): continue
        spans = [(e['StartDate'], e['LastDate'])] if kind == 'expo' and e.get('LastDate') else [(d, d) for d in e.get('occurences') or [] if first <= d <= last]
        rows.append([name, kind, '', clean(hall['name']), 'Lisboa', *halls[hall['slug']], spans, e.get('link') or ''])
    return gather(rows)


# =====================================================================  ITALIE
# Bologne : agenda de la ville, CC BY 4.0.
BOLOGNA = {'musica': 'concert', 'spettacoli': 'show', 'mostre': 'expo', 'visite-guidate': 'visit'}


def bologna(first, last):
    rows = []
    for e in ods('opendata.comune.bologna.it', BOLOGNA_SET, f"end>='{first}' or start>='{first}'"):
        name, point = clean(e['title']), e['coordinate']
        kind = next((BOLOGNA[c] for c in (e['categories_1'], e['categories_2'], e['categories_3']) if c in BOLOGNA), None)
        if not point or not kind or e.get('online') == 'SI' or out_of(name): continue
        several = re.findall(r'20\d\d-\d\d-\d\d', str(e.get('date_multiple') or ''))
        spans = [(d, d) for d in several] if several else [(e['start'][:10], (e.get('end') or e['start'])[:10])]
        where = clean(e['address'])
        town = (re.search(r'(?:^|[-,\s\d])\s*([A-Z][^\d,()-]{2,40}?)\s*\(BO\)', where) or ['', ''])[1] or where.split('-')[-1].strip()
        # L'agenda couvre la métropole : loin du centre et sans commune écrite, on ne dit pas « Bologne ».
        here = abs(point['lat'] - 44.494) < 0.06 and abs(point['lon'] - 11.343) < 0.09
        rows.append([calm(name), kind, '', where, 'Bologna' if here else town if re.fullmatch(r'[^\d,]{3,40}', town) and town != 'Bologna' else '', point['lat'], point['lon'], spans, e['url'] or ''])
    return gather(rows)


BOLOGNA_SET = 'eventi-bologna-agenda-cultura'


# Lombardie : fêtes de village et foires déclarées à la région, CC0.
def lombardy(first, last):
    rows = []
    for e in get('https://www.dati.lombardia.it/resource/hs8z-dcey.json?' + urllib.parse.urlencode({'$limit': 5000, '$where': f"data_fine>='{first}'"})):
        name = clean(e.get('denom'))
        if not e.get('geo_x') or not e.get('data_in') or out_of(name): continue
        kind, sport = kind_of(name, '', 'market' if e.get('tipo') == 'Fiera' else 'party')
        site = e.get('sito_web') or ''
        rows.append([calm(name), kind, sport, '', calm(e['comune']), e['geo_y'], e['geo_x'], [(e['data_in'][:10], e['data_fine'][:10])], ('https://' + site if site.lower().startswith('www.') else site)])
    return gather(rows)


# Musées et sites de l'État italien : ministère de la Culture, CC BY 4.0. Adresse écrite, sans point : lieux.json.
MINISTRY = {'Mostra': 'expo', 'Concerto': 'concert', 'Festival': 'festival', 'Visita Guidata': 'visit', 'Nuova Apertura': 'expo'}


def ministry_events():
    """Un graphe : tout ce qui relie deux fiches est un identifiant, ou une LISTE d'identifiants."""
    for month in ('eventiMeseCorrente', 'eventiProssimoMese'):
        graph = get(f'https://dati.cultura.gov.it/dataset/dataset-{month}.json')['@graph']
        known = {x['@id']: x for x in graph if '@id' in x}
        ids = lambda x, key: [v['@id'] for v in many(x.get(key)) if isinstance(v, dict) and '@id' in v]
        go = lambda x, key: next((known[i] for i in ids(x, key) if i in known), {})
        word = lambda x, key: next((str(v.get('@value') or '') if isinstance(v, dict) else str(v) for v in many(x.get(key))), '')
        for e in graph:
            if 'cis:CulturalEvent' not in many(e.get('@type')): continue
            site, when = go(e, 'cis:isHostedBySite'), go(e, 'tiapit:atTime')
            address = go(site, 'cis:siteAddress')
            city = urllib.parse.unquote(next(iter(ids(address, 'clvapit:hasCity')), '').split('/')[-1]).replace('_', ' ')
            links = [word(go(known.get(i, {}), 'smapit:hasWebSite'), 'smapit:URL') for i in ids(e, 'smapit:hasOnlineContactPoint')]
            yield {'title': clean(word(e, 'rdfs:label')), 'type': word(e, 'dc:type'), 'site': re.sub(r'^Sede di ', '', word(site, 'rdfs:label')), 'address': word(address, 'clvapit:fullAddress'), 'postcode': word(address, 'clvapit:postCode'),
                   'city': city, 'start': word(when, 'tiapit:startTime')[:10], 'end': word(when, 'tiapit:endTime')[:10], 'url': next((p for p in links if p.startswith('http')), '')}


def ministry(first, last):
    points, rows = places('italie'), []
    for e in ministry_events():
        place = f"{e['site']}|{e['city']}"
        if e['type'] in MINISTRY and place in points and e['start'] and not out_of(e['title']): rows.append([e['title'], MINISTRY[e['type']], '', e['site'], e['city'], *points[place], [(e['start'], e['end'] or e['start'])], e['url']])
    return gather(rows)


# =====================================================================  SUÈDE, TCHÉQUIE
# Malmö : agenda de la ville, CC0. Une ligne par jour.
def malmo(first, last):
    rows = []
    for e in get('https://opendata-api.malmo.se/datastore/dump/fbbfea4e-f27c-4394-85b3-ae3f6aa79be7?format=json')['records']:
        at = dict(zip(MALMO, e)) if isinstance(e, list) else e
        types, name = set(at.get('type') or []), clean(at['name'])
        kind = 'concert' if 'Music' in types else 'show' if types & {'Theater', 'Dance'} else 'expo' if 'Exhibition' in types else kind_of(name)[0]
        if not kind or not at.get('latitude') or 'Education' in types or out_of(name) or at['end_date'][:10] < first: continue
        rows.append([name, kind, '', at['organizer'] or at['street'] or '', at['city'] or 'Malmö', at['latitude'], at['longitude'], [days(at['start_date'], at['end_date'])], at['url'] or ''])
    return gather(rows)


MALMO = ['_id', 'id', 'name', 'description', 'type', 'latitude', 'longitude', 'start_date', 'end_date', 'price', 'free', 'organizer', 'street', 'postalcode', 'city', 'url']

# Brno : agenda de la ville (gotobrno.cz), CC BY 4.0.
BRNO = [('concert', 'Hudba'), ('show', 'Divadlo'), ('show', 'Tanec'), ('expo', 'Výstava'), ('festival', 'Festivaly'), ('visit', 'Komentované prohlídky'), ('party', 'Folklor'), ('party', 'Vánoce'), ('party', 'Gastronomické'), ('party', 'Noční život')]


def brno(first, last):
    rows = []
    for e in get('https://services6.arcgis.com/fUWVlHWZNxUvTUh8/arcgis/rest/services/Events/FeatureServer/0/query?where=1%3D1&outFields=ID,name,url,categories,latitude,longitude,date_from,date_to,address&f=geojson&resultRecordCount=2000')['features']:
        e = e['properties']
        labels, name, on = {c.strip() for c in (e['categories'] or '').split(',')}, clean(e['name']), lambda ms: datetime.fromtimestamp(ms / 1000, timezone.utc).date().isoformat()
        kind = next((k for k, l in BRNO if l in labels), None)
        if kind and e['latitude'] and not out_of(name): rows.append([name, kind, '', clean(e['address']), 'Brno', e['latitude'], e['longitude'], [(on(e['date_from']), on(e['date_to'] or e['date_from']))], e['url']])
    return gather(rows)


# =====================================================================  ESTONIE, GRÈCE
# Théâtres d'Estonie : Piletimaailm, CC BY-SA 3.0. Le nom de la salle seulement : lieux.json.
def tallinn(first, last):
    points, rows = places('estonie'), []
    for e in estonia_shows():
        place = f"{e.get('location_venue_name')}|{e.get('location_address_city') or ''}"
        name = clean(e['name'])
        if e.get('category') not in ('Teater', 'Muusika', 'Tants') or place not in points: continue
        rows.append([name, 'concert' if e['category'] == 'Muusika' else 'show', '', e['location_venue_name'].strip(' .'), e.get('location_address_city') or '', *points[place], [(e['date'][:10].replace('/', '-'),) * 2], e.get('info_url') or ''])
    return gather(rows)


def estonia_shows():
    body = get('https://www.piletimaailm.com/performances/feed.json')
    return body if isinstance(body, list) else next(v for v in body.values() if isinstance(v, list))


PARNU = [('concert', 'Music'), ('show', 'Theater'), ('expo', 'Exhibition/Art'), ('festival', 'Festival'), ('party', 'Party'), ('market', 'Fair')]


def parnu(first, last):
    body, rows = get('https://kultuur.parnu.ee/api/events'), []
    for e in body if isinstance(body, list) else next(v for v in body.values() if isinstance(v, list)):
        kind, name = next((k for k, l in PARNU if l in (e.get('categories') or [])), None), clean(e.get('title_eng') or e.get('title'))
        if not kind or out_of(name) or re.search(r'klubi|opituba|tootuba|ring\b', plain(e.get('title'))): continue
        for s in e.get('events') or []:
            point = s.get('coordinates') or {}
            if point.get('lat') and s.get('start_string'): rows.append([name, kind, '', clean(s.get('place_string'))[:60] or clean(s.get('location_string')).split(',')[0], 'Pärnu', point['lat'], point['lon'], [days(s['start_string'], s.get('end_string') or '')], s.get('link') or ''])
    return gather(rows)


# Héraklion : agenda de la mairie, CC BY 4.0. Quelques dates à la fois ; salles sans point : lieux.json.
HERAKLION = {'Μουσική': 'concert', 'Εκθέσεις': 'expo', 'Θέατρο': 'show', 'Χορός': 'show', 'Φεστιβάλ': 'festival'}


def heraklion(first, last):
    points, rows = places('heraklion'), []
    for e in re.findall(r'<item>.*?</item>', raw('https://www.heraklion.gr/events/feed/').decode('utf-8', 'replace'), re.S):
        cut = lambda tag: clean((re.search(f'<{tag}>(.*?)</{tag}>', e, re.S) or ['', ''])[1])
        kind, where = next((k for l, k in HERAKLION.items() if l in cut('mec:category')), None), cut('mec:location')
        if kind and where in points: rows.append([cut('title'), kind, '', where, 'Ηράκλειο', *points[where], [(cut('mec:startDate'), cut('mec:startDate') if kind != 'expo' else cut('mec:endDate') or cut('mec:startDate'))], cut('link')])
    return gather(rows)


# nom, lecteur, zone (sud, ouest, nord, est), minimum
# Le dernier nombre : en dessous, la source est en panne (un sixième de ce qu'elle donnait en janvier 2027 ; l'été, les théâtres se vident).
EUROPE = [
    ('Irlande', ireland, (51.3, -10.8, 55.5, -5.3), 81),
    ('Wallonie', wallonia, (49.4, 2.8, 50.9, 6.5), 66), ('Gand', ghent, (50.9, 3.5, 51.2, 3.95), 1),
    ('OpenAgenda', openagenda, (34.5, -11, 71.5, 35), 61), ('Bâle', basel, (47.5, 7.5, 47.6, 7.7), 5),
    ('Luxembourg', luxembourg, (48.6, 4.6, 50.8, 7.6), 103),
    ('Bavière', bavaria, (47.2, 8.9, 50.6, 13.9), 293), ('Schleswig-Holstein', holstein, (53.3, 7.8, 55.1, 11.4), 339), ('Cologne', cologne, (50.8, 6.7, 51.1, 7.2), 2), ('Neuss', neuss, (51.1, 6.6, 51.3, 6.8), 12),
    ('Linz', linz, (48.2, 14.2, 48.4, 14.5), 17),
    ('Pays basque', euskadi, (41.9, -3.5, 43.5, -0.7), 201), ('Castille-et-León', castilla, (40.0, -7.2, 43.3, -1.7), 18), ('Catalogne', catalonia, (40.5, 0.1, 42.95, 3.4), 119), ('Saragosse', zaragoza, (41.3, -1.3, 42.0, -0.6), 38),
    ('Lisbonne', lisbon, (38.6, -9.5, 38.95, -8.9), 43),
    ('Bologne', bologna, (44.0, 10.8, 44.9, 11.9), 116), ('Lombardie', lombardy, (44.6, 8.4, 46.7, 11.5), 65), ('Musées d’Italie', ministry, (35.4, 6.6, 47.1, 18.6), 6),
    ('Malmö', malmo, (55.4, 12.7, 55.8, 13.3), 3), ('Brno', brno, (49.0, 16.3, 49.4, 16.9), 35),
    ('Estonie', tallinn, (57.5, 21.7, 59.8, 28.3), 10), ('Pärnu', parnu, (58.1, 23.9, 58.7, 25.1), 19), ('Héraklion', heraklion, (35.2, 24.9, 35.4, 25.3), 1),
]
