"""Les agendas officiels hors de France, lus par relever.py (sources et licences : README.md).

Chaque lecteur rend des lignes [titre, genre, sport, lieu, ville, lat, lon, [(début, fin)…], adresse] ; relever.py les nettoie comme les autres.
Une ville = une fonction, sa zone (pour reprendre ce que le site montrait si sa source est en panne) et le minimum sous lequel on n'y croit pas.
"""
import gzip, json, re, time, urllib.parse, urllib.request
from concurrent.futures import ThreadPoolExecutor
from datetime import date, datetime, timedelta
from pathlib import Path
from zoneinfo import ZoneInfo

HERE = Path(__file__).resolve().parent
MOST_PAGES = 130


def raw(url, most=60_000_000, timeout=45, tries=3):
    for left in range(tries - 1, -1, -1):
        try:
            with urllib.request.urlopen(urllib.request.Request(url, headers={'User-Agent': 'catalog-builder'}), timeout=timeout) as answer: body = answer.read(most)
            return gzip.decompress(body) if body[:2] == b'\x1f\x8b' else body
        except Exception:
            if not left: raise
            time.sleep(4)


def get(url, tries=3): return json.loads(raw(url, tries=tries), strict=False)


def pages(make, count):
    """Trois lectures à la fois, pas plus : ce sont des services publics."""
    if count > MOST_PAGES: raise RuntimeError('trop de pages')
    with ThreadPoolExecutor(3) as pool: return list(pool.map(lambda n: get(make(n)), range(1, count + 1)))


def said(names, *languages): return next((names[l] for l in (*languages, *names) if names.get(l)), '') if names else ''


def gather(rows):
    """Une ligne par titre et par lieu, avec toutes ses dates."""
    out = {}
    for name, kind, sport, venue, town, lat, lon, spans, url in rows:
        one = out.setdefault((name, venue), [name, kind, sport, venue, town, lat, lon, [], url])
        one[7] += spans
        one[8] = one[8] or url
    return list(out.values())


# --- Helsinki, Espoo, Vantaa : Linked Events, CC BY 4.0. Les mots-clés (ontologie YSO) viennent de la base.
HELSINKI = [('concert', ['yso:p11185', 'yso:p6421', 'yso:p13810', 'yso:p24765']), ('show', ['yso:p2315', 'yso:p2625', 'yso:p5007', 'yso:p13876', 'yso:p9244']),
            ('expo', ['yso:p5121', 'yso:p6889', 'yso:p16866']), ('festival', ['yso:p1304']), ('market', ['yso:p9375']), ('sport', ['yso:p12697'])]
# Ateliers, garderies, clubs d'habitués : pas une sortie de voyage.
HOME = re.compile(r'senior|palvelukesk|leikkipuisto|playground|service cent|family house|perhetalo|nuorisotila|yhteis[oö]talo|community house|online|internet|school|koulu', re.I)
CLASS = re.compile(r'\b(ty[oö]paja|workshop|kurssi|course|kerho|club|harjoit\w*|opastus|ryhm[aä]|group|lukupiiri|satuhetki|story ?time|vauva\w*|lesson|rehearsal)\b', re.I)


def helsinki(first, last):
    wanted = ','.join(k for _, ids in HELSINKI for k in ids)
    make = lambda n: 'https://api.hel.fi/linkedevents/v1/event/?' + urllib.parse.urlencode({
        'start': first, 'end': last, 'keyword': wanted, 'include': 'location', 'super_event_type': 'none', 'sort': 'start_time', 'page_size': 100, 'page': n})
    begin = get(make(1))
    rows, zone = [], ZoneInfo('Europe/Helsinki')
    day = lambda value: datetime.fromisoformat(value.replace('Z', '+00:00')).astimezone(zone)
    for page in pages(make, -(-begin['meta']['count'] // 100)):
        for e in page['data']:
            place, name = e.get('location') or {}, said(e.get('name'), 'fr', 'en', 'fi')
            point = (place.get('position') or {}).get('coordinates')
            if not point or not e.get('start_time') or e.get('event_status') in ('EventCancelled', 'EventPostponed') or e.get('deleted'): continue
            where = said(place.get('name'), 'en', 'fi')
            if HOME.search(where) or CLASS.search(name): continue
            has = {k.get('@id', '').rstrip('/').split('/')[-1] for k in e['keywords']}
            kind = next((kind for kind, ids in HELSINKI if has & set(ids)), None)
            if not kind: continue
            start = day(e['start_time'])
            # Une fin à minuit, ou au petit matin d'un concert, reste le jour du début.
            end = max(start, day(e['end_time']) - timedelta(hours=6)) if e.get('end_time') else start
            url = re.sub(r'[?&]affiliate=[^&]*', '', said(e.get('info_url'), 'en', 'fi'))
            url = url.replace('&', '?', 1) if '?' not in url else url
            rows.append([name, kind, 'iceHockey' if kind == 'sport' else '', where, said(place.get('address_locality'), 'en', 'fi') or 'Helsinki', point[1], point[0], [(start.date().isoformat(), end.date().isoformat())], url])
    return gather(rows)


# --- Madrid : agenda de la mairie (datos.madrid.es), réutilisation libre en citant la source.
MADRID = [('concert', r'Musica|CoroGospel|Opera|Flamenco'), ('show', r'Teatro|Cuentacuentos|Danza|Circo|Comedia'), ('expo', r'Exposiciones|Belenes|/Arte$'), ('festival', r'Festival'),
          ('party', r'Fiestas|Cabalgatas|Navidad$|ActividadesCalle'), ('market', r'Ferias'), ('visit', r'Excursiones|Itinerarios'), ('other', r'ProgramacionDestacada|CineActividades')]
WEEK = ['MO', 'TU', 'WE', 'TH', 'FR', 'SA', 'SU']

NOT_MADRID = re.compile(r'^talleres? |^taller |igualdad|centros? de mayores|club de lectura|¿c[oó]mo educamos|escuela de familias|inscripci', re.I)


def madrid(first, last):
    rows, seen = [], set()
    for number in ('206974-0-agenda-eventos-culturales-100', '300107-0-agenda-actividades-eventos'):
        for e in get(f'https://datos.madrid.es/egob/catalogo/{number}.json')['@graph']:
            kind, point = next((k for k, p in MADRID if re.search(p, e.get('@type') or '')), None), e.get('location')
            if e.get('id') in seen or not kind or not point or not e.get('dtstart') or NOT_MADRID.search(e['title']) or NOT_MADRID.search(e.get('event-location') or ''): continue
            seen.add(e['id'])
            start, end = date.fromisoformat(e['dtstart'][:10]), date.fromisoformat((e.get('dtend') or e['dtstart'])[:10])
            out = {date(int(y), int(m), int(d)) for d, m, y in re.findall(r'(\d+)/(\d+)/(\d{4})', e.get('excluded-days') or '')}
            days = ((e.get('recurrence') or {}).get('days') or '').split(',')
            if kind != 'expo' and days != [''] and len(days) < 7:
                at = max(start, date.fromisoformat(first))
                spans = [(d.isoformat(),) * 2 for d in (at + timedelta(n) for n in range(min(400, max(0, (end - at).days + 1)))) if WEEK[d.weekday()] in days and d not in out]
            else: spans = [(start.isoformat(), end.isoformat())]
            rows.append([e['title'], kind, '', e.get('event-location') or '', 'Madrid', point['latitude'], point['longitude'], spans, e.get('link') or ''])
    return gather(rows)


# --- Berlin : Kulturdaten.Berlin, CC0. La base donne une adresse, pas de point : berlin.json les porte (berlin.py, une fois pour toutes).
BERLIN = [('concert', 'Music'), ('show', 'Stages'), ('show', 'Dance'), ('expo', 'Exhibitions'), ('expo', 'Art'), ('festival', 'Festivals'), ('market', 'WeeklyMarkets'), ('visit', 'Walks')]
NOT_BERLIN = re.compile(r'\b(kurs|kurse|workshop\w*|unterricht|probe|chorprobe|yoga|training|sprechstunde|treff|gruppe|beratung|f[uü]r senior\w*|tanztee|tanzkreis|mitmach\w*|schulung|seminar|365 tage|\w*vorspiel\w*)\b', re.I)
API = 'https://api-v2.kulturdaten.berlin/api/'


def berlin_events(first, last):
    """Les événements à venir, avec le genre de ce qu'ils montrent : [(titre, genre, adresse du site, lieu, nom du lieu, début, fin)]."""
    def every(what):
        make = lambda n: f'{API}{what}?page={n}&pageSize=500'
        return [x for page in pages(make, -(-get(make(1))['data']['totalCount'] // 500)) for x in page['data'][what]]
    shown = {}
    for a in every('attractions'):
        tags = {t.split('.')[-1] for t in a.get('tags') or []}
        kind = next((k for k, tag in BERLIN if tag in tags), None)
        if kind and not tags & {'Education', 'Health', 'Police', 'Lectures', 'InformationEvents'}: shown[a['identifier']] = (kind, a.get('website') or '')
    out = []
    for e in every('events'):
        what, where, when = (e.get('attractions') or [{}])[0], (e.get('locations') or [{}])[0], e.get('schedule') or {}
        name = said(what.get('referenceLabel'), 'fr', 'en', 'de')
        if what.get('referenceId') not in shown or e.get('scheduleStatus') != 'event.scheduled' or NOT_BERLIN.search(said(what.get('referenceLabel'), 'de') + ' ' + name): continue
        start, end = when.get('startDate') or '', when.get('endDate') or when.get('startDate') or ''
        kind, url = shown[what['referenceId']]
        if re.search(r'\w*(tr[oö]del|flohmarkt|b[uü]chermarkt)', name, re.I): kind = 'market'
        if start and end >= first and start <= last: out.append((name, kind, url, where.get('referenceId'), said(where.get('referenceLabel'), 'de'), start, end))
    return out


def berlin(first, last):
    points = json.loads((HERE / 'berlin.json').read_text())
    return gather([name, kind, '', venue, 'Berlin', *points[place], [(start, end)], url] for name, kind, url, place, venue, start, end in berlin_events(first, last) if place in points)


# --- Tyrol du Sud (Bolzano, Merano, Dolomites) : Open Data Hub, CC0. Aucun genre dans la base : il vient des mots du titre, sinon « Sortie ».
TYROL = [('sport', r'ice hockey|eishockey|hockey su ghiaccio|handball|pallamano|volley\w*'), ('concert', r'konzert\w*|\w+konzert\w*|concert\w*|orchestra|live music|jazz'), ('market', r'\w*markt|\w*m[aä]rkte|mercat\w+|\w*market'), ('expo', r'\w*ausstellung\w*|mostra|exhibition'),
         ('show', r'theater\w*|teatro|theatre|kabarett|cabaret|musical|ballett|show'), ('sport', r'rennen|\w+rennen|race|gara|cup|run|marathon|trophy|weltcup'),
         ('party', r'\w*fest|festa|carnevale|fasching\w*|umzug|krampus\w*|silvester\w*'), ('festival', r'festival\w*'),
         ('visit', r'\w*f[uü]hrung|visita guidata|guided tours?|\w*wanderung|escursione|\w*hike|tours?|verkostung|tasting|degustazione')]
NOT_TYROL = re.compile(r'kurs\b|\bcorso|\bcorsi|course|workshop|\byoga|seminar|lesson|unterricht|kinderprogramm|training|smartphone|sprachcaf|assemblea|sitzung', re.I)


def tyrol(first, last):
    fields = ['Detail', 'Latitude', 'Longitude', 'EventDate', 'LicenseInfo', 'LocationInfo', 'ContactInfos.de.Url', 'EventAdditionalInfos.it.Location', 'EventAdditionalInfos.de.Location']
    make = lambda n: 'https://tourism.opendatahub.com/v1/Event?' + urllib.parse.urlencode({'pagenumber': n, 'pagesize': 200, 'begindate': first, 'enddate': last, 'active': 'true', 'fields': ','.join(fields)})
    rows = []
    for page in pages(make, get(make(1))['TotalPages']):
        for e in page['Items']:
            names = {l: (d or {}).get('Title') for l, d in (e.get('Detail') or {}).items()}
            every = ' '.join(v for v in names.values() if v)
            if not e.get('Latitude') or not every or (e.get('LicenseInfo') or {}).get('License') != 'CC0' or NOT_TYROL.search(every): continue
            kind = next((k for k, p in TYROL if re.search(r'\b(' + p + r')\b', every, re.I)), 'other')
            town = next((said(((e.get('LocationInfo') or {}).get(k) or {}).get('Name'), 'it') for k in ('MunicipalityInfo', 'DistrictInfo') if ((e.get('LocationInfo') or {}).get(k) or {}).get('Name')), 'Bolzano')
            spans = [(d['From'][:10], d['To'][:10]) for d in e.get('EventDate') or [] if d.get('From') and d.get('To') and str(d.get('Cancelled') or '0') == '0' and not d.get('IsCancelled')]
            venue = e.get('EventAdditionalInfos.it.Location') or e.get('EventAdditionalInfos.de.Location') or ''
            rows.append([said(names, 'fr', 'en', 'it', 'de'), kind, 'iceHockey' if kind == 'sport' and re.search('hockey', every, re.I) else '', venue, town, e['Latitude'], e['Longitude'], spans, e.get('ContactInfos.de.Url') or ''])
    return gather(rows)


# nom, lecteur, zone (sud, ouest, nord, est), minimum
ELSEWHERE = [('Helsinki', helsinki, (59.9, 24.2, 60.6, 25.6), 60), ('Madrid', madrid, (40.2, -4.0, 40.7, -3.4), 80), ('Berlin', berlin, (52.3, 13.0, 52.7, 13.8), 80), ('Tyrol du Sud', tyrol, (46.2, 10.35, 47.1, 12.5), 80)]
