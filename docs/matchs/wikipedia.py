"""Lit les calendriers sportifs des pages de saison de Wikipédia (CC BY-SA 4.0). Appelé par relever.py ; pages décrites dans pages.json.

Trois formes : « fiches » (une fiche par match), « journees » (journées du rugby français), « tableau » (une ligne par épreuve).
Rien n'est deviné : une ligne sans date lisible, ou sans lieu dont Wikipédia donne le point, n'est pas gardée.
"""
import json, re, time, urllib.parse, urllib.request
from datetime import date, timedelta

MONTHS = {name: n for names in ('january february march april may june july august september october november december',
                                'janvier février mars avril mai juin juillet août septembre octobre novembre décembre',
                                'jan feb mar apr may jun jul aug sep oct nov dec') for n, name in enumerate(names.split(), 1)}
MONTHS['sept'] = 9
MONTH = '(' + '|'.join(sorted(MONTHS, key=len, reverse=True)) + r')\b\.?'
NATIONS = dict(x.split(':') for x in ('FRA:France ENG:Angleterre IRE:Irlande SCO:Écosse WAL:Pays_de_Galles ITA:Italie ESP:Espagne POR:Portugal GER:Allemagne AUT:Autriche SUI:Suisse BEL:Belgique '
    'NED:Pays-Bas LUX:Luxembourg DEN:Danemark SWE:Suède NOR:Norvège FIN:Finlande ISL:Islande FRO:Îles_Féroé POL:Pologne CZE:Tchéquie SVK:Slovaquie HUN:Hongrie SLO:Slovénie CRO:Croatie SRB:Serbie BIH:Bosnie-Herzégovine '
    'MNE:Monténégro MKD:Macédoine_du_Nord ALB:Albanie KOS:Kosovo GRE:Grèce ROU:Roumanie BUL:Bulgarie UKR:Ukraine EST:Estonie LAT:Lettonie LTU:Lituanie GEO:Géorgie TUR:Turquie ISR:Israël CYP:Chypre MLT:Malte MDA:Moldavie '
    'EGY:Égypte TUN:Tunisie ALG:Algérie MAR:Maroc CPV:Cap-Vert ANG:Angola GUI:Guinée NGR:Nigeria RSA:Afrique_du_Sud NAM:Namibie ZIM:Zimbabwe QAT:Qatar BHR:Bahreïn KUW:Koweït KSA:Arabie_saoudite UAE:Émirats_arabes_unis '
    'IRI:Iran JPN:Japon KOR:Corée_du_Sud CHN:Chine HKG:Hong_Kong USA:États-Unis CAN:Canada CUB:Cuba BRA:Brésil ARG:Argentine CHI:Chili URU:Uruguay PAR:Paraguay AUS:Australie NZL:Nouvelle-Zélande FIJ:Fidji SAM:Samoa TGA:Tonga KAZ:Kazakhstan GBR:Grande-Bretagne').split())
CLEAN = re.compile(r'<ref[^>/]*/>|<ref.*?</ref>|<!--.*?-->|<s>.*?</s>', re.S)
LINK = re.compile(r'\[\[([^\]|#]+)(?:#[^\]|]*)?(?:\|([^\]]*))?\]\]')
_last = [0.0]


def ask(lang, **query):
    query.update(format='json', formatversion='2', redirects='1')
    for wait in (5, 15, 30, 0):
        time.sleep(max(0, _last[0] + 1.2 - time.time()))
        try:
            with urllib.request.urlopen(urllib.request.Request(f'https://{lang}.wikipedia.org/w/api.php', data=urllib.parse.urlencode(query).encode(), headers={'User-Agent': 'catalog-builder'}), timeout=30) as answer:
                return json.loads(answer.read(40_000_000))['query']
        except Exception as error:
            if not wait: raise RuntimeError(f"{type(error).__name__} {getattr(error, 'code', '')}") from None
            asked = str((getattr(error, 'headers', None) or {}).get('Retry-After') or '')
            time.sleep(max(wait, min(90, int(asked) if asked.isdigit() else 0)))
        finally: _last[0] = time.time()


def back(found):
    """Titre demandé → titre réel (renvois et orthographe)."""
    moves = {m['from']: m['to'] for kind in ('normalized', 'redirects') for m in found.get(kind, [])}
    def real(title):
        for _ in range(4): title = moves.get(title, title)
        return title
    return real


def pages(lang, titles):
    out = {}
    for n in range(0, len(titles), 25):
        found = ask(lang, action='query', titles='|'.join(titles[n:n + 25]), prop='revisions', rvprop='content', rvslots='main')
        real = back(found)
        texts = {p['title']: p['revisions'][0]['slots']['main']['content'] for p in found['pages'] if p.get('revisions')}
        out.update({t: CLEAN.sub('', texts[real(t)]) for t in titles[n:n + 25] if real(t) in texts})
    return out


def learn(lang, titles, known):
    """Point et nom français de chaque article, gardés d'une fois sur l'autre dans `known`."""
    missing = sorted({t for t in titles if f'{lang}:{t}' not in known and len(t) < 200})
    for n in range(0, len(missing), 50):
        batch = missing[n:n + 50]
        found = ask(lang, action='query', titles='|'.join(batch), prop='coordinates|langlinks', colimit='max', coprop='type', coprimary='all', lllang='fr', lllimit='max')
        real = back(found); page = {p['title']: p for p in found['pages']}
        for t in batch:
            p = page.get(real(t), {}); all_points = p.get('coordinates') or []
            # Le point principal de l'article ; à défaut, son seul point.
            c = next((x for x in all_points if x.get('primary')), all_points[0] if len(all_points) == 1 else None)
            if c and c.get('type') == 'country': c = None  # un pays n'est pas un lieu
            name = (p.get('langlinks') or [{}])[0].get('title') or (real(t) if lang == 'fr' else '')
            known[f'{lang}:{t}'] = [round(c['lat'], 4) if c else None, round(c['lon'], 4) if c else None, name]


def halls(titles, known):
    """La salle d'un club d'après sa fiche, sinon sa ville."""
    missing = [t for t in titles if f'salle:{t}' not in known]
    if not missing: return
    texts, homes = pages('fr', missing), {}
    for t in missing:
        homes[t] = [m[1] for key in ('salle', 'stade', 'ville', 'siège') for line in re.findall(rf'(?im)^\s*\|\s*{key}s?\s*=(.*)$', texts.get(t, '')) for m in LINK.finditer(line) if ':' not in m[1]][:4]
    learn('fr', {h for hs in homes.values() for h in hs}, known)
    for t, hs in homes.items():
        point = next((known[f'fr:{h}'] for h in hs if known[f'fr:{h}'][0] is not None), [None, None, ''])
        known[f'salle:{t}'] = [point[0], point[1], re.sub(r' \([^)]*\)$', '', point[2])]


def flat(cell):
    """Texte lisible d'une cellule."""
    cell = re.sub(r'\[\[(?:File|Fichier|Image):[^\]]*\]\]', '', cell)
    cell = re.sub(r'(?i)\{\{(?:nowrap|small|abbr|unité|petit|sort\|[^|}]*)\|([^{}]*)\}\}', r'\1', cell)
    cell = re.sub(r'(?i)\{\{\s*date-?\s*\|([^{}]*)\}\}', lambda m: m[1].replace('|', ' '), cell)
    cell = LINK.sub(lambda m: m[2] or m[1], cell)
    cell = re.sub(r'\{\{[^{}]*\}\}|<[^>]*>|\'{2,}', ' ', cell)
    return re.sub(r'\s+', ' ', cell.replace('&nbsp;', ' ').replace('&ndash;', '–')).strip()


def days(value, season, month=None):
    """(premier jour, dernier jour) ou None. `season` : année d'automne d'une saison, ou l'année seule."""
    start = re.search(r'(?i)start date\s*\|\s*(\d{4})\s*\|\s*(\d+)\s*\|\s*(\d+)', value)
    try:
        if start: d = date(*map(int, start.groups())); return d, d
        text = re.sub(r'(\d)(?:er|st|nd|rd|th)\b', r'\1', re.sub(r'\b\d{1,2}:\d\d\b', ' ', flat(value)))
        text = re.sub(rf'(?i)\b{MONTH} (\d{{1,2}})\b(?! ?\d)', r'\2 \1', text)
        found = [(int(d), MONTHS[m.lower()] if m else None, int(y) if y else None) for d, m, y in re.findall(rf'(?i)(?<!\d)(\d{{1,2}})(?!\d)(?:\s*{MONTH})?(?:,?\s*(20\d\d))?', text)]
        if not found or not (found[-1][1] or month): return None
        out, m, y = [], found[-1][1] or month, None
        for d, mm, yy in reversed(found):
            m, y = mm or m, yy or (y if not mm or (y and mm <= out[-1].month) else None)
            year = y or (season[0] if len(season) == 1 or m >= 7 else season[1])
            if out and not mm and d > out[-1].day: m, year = (m - 2) % 12 + 1, year - (m == 1)
            out.append(date(year, m, d))
        return (min(out), max(out)) if (max(out) - min(out)).days <= 45 else None
    except ValueError: return None


def team(value):
    code = re.search(r'\{\{(?:[a-z#]+[- ]?[a-z]*)\|(?:[^{}|]*\|)*?([A-Z]{3})\b[^{}]*\}\}', value)
    link = LINK.search(value)
    if link and not re.match(r'(?i)file:|fichier:', link[1]): return flat(link[0])
    if code and code[1] in NATIONS: return NATIONS[code[1]].replace('_', ' ')
    return re.sub(r'^\W+', '', flat(value))


def boxes(text):
    for m in re.finditer(r'(?i)\{\{\s*(?:#invoke:\s*)?(rugbybox|handballbox|football ?box|ice hockey box|hockeybox|basketballbox|vb res|feuille de match handball|feuille de match)[^|]{0,40}\|', text):
        depth, at = 1, m.end()
        while depth and at < len(text):
            pair = text[at:at + 2]
            if pair in ('{{', '}}'): depth += 1 if pair == '{{' else -1; at += 2
            else: at += 1
        yield {k.strip().lower(): v.strip() for k, v in re.findall(r'(?:^|\n)\s*\|?\s*([\wéÉ]+)\s*=[ \t]*(.*)', '\n' + text[m.end():at - 2])}


def table(text):
    """Tableaux wiki → (en-têtes, lignes), cellules étendues sur plusieurs lignes comprises."""
    for block in re.findall(r'(?s)\{\|.*?\n\|\}', text):
        heads, open_cells = [], {}
        for raw in re.split(r'\n\|-+[^\n]*', block)[0:]:
            cells = []
            for part in re.split(r'\n(?=[|!])', '\n' + raw)[1:]:
                if part[:2] in ('|+', '|}'): continue
                for cell in re.split(r'\|\||!!', part[1:]):
                    head = re.match(r'(?s)([^|\[{]*(?:style|scope|span|align|width|class|color|nowrap)[^|\[{]*)\|(?!\|)(.*)', cell)
                    attrs, body = (head[1], head[2]) if head else ('', cell)
                    span = lambda k: int((re.search(k + r'\s*=\s*"?(\d+)', attrs) or [0, 1])[1])
                    cells.append((part[0] == '!', body.strip(), span('rowspan'), span('colspan')))
            if not cells: continue
            line, queue, at = {}, list(cells), 0
            while queue or at in open_cells:
                if at in open_cells:
                    body, left = open_cells[at]; line[at] = body
                    if left > 1: open_cells[at] = (body, left - 1)
                    else: del open_cells[at]
                    at += 1; continue
                _, body, down, across = queue.pop(0)
                for _ in range(min(across, 20)):
                    line[at] = body
                    if down > 1: open_cells[at] = (body, down - 1)
                    at += 1
            if not heads and sum(c[0] for c in cells) >= 2 and len({c[1] for c in cells}) > 1: heads = [flat(line[k]).lower() for k in sorted(line)]
            # En-tête sur deux lignes (« Match information » puis « Date », « Venue »…) : la seconde précise la première.
            elif heads and all(c[0] for c in cells) and len(cells) >= 3 and len(line) == len(heads): heads = [flat(line[k]).lower() for k in sorted(line)]
            elif heads: yield heads, line


def read(sources, known, clubs, row):
    """Toutes les lignes, dans la forme de relever.py ; une page sur l'autre si les deux donnent la même épreuve."""
    today = date.today(); autumn = today.year if today.month >= 7 else today.year - 1
    jobs = []
    for s in sources:
        years = [autumn] if '{S}' in s['page'] else [today.year, today.year + 1] if today.month >= 10 else [today.year]
        for y in years:
            season = (y, y + 1) if '{S}' in s['page'] else (y,)
            name = f'{y}–{(y + 1) % 100:02d}' if s['lang'] == 'en' else f'{y}-{y + 1}'
            jobs.append((s, season, s['page'].replace('{S}', name).replace('{Y}', str(y))))
    texts = {lang: pages(lang, sorted({t for s, _, t in jobs if s['lang'] == lang})) for lang in ('en', 'fr')}
    found = []  # (source, premier, dernier, heure, titre ou lien, cellule du lieu, date sûre)
    for s, season, title in jobs:
        text = texts[s['lang']].get(title)
        if not text: continue
        if s['forme'] == 'fiches':
            for box in boxes(text):
                get = lambda *keys: next((box[k] for k in keys if box.get(k)), '')
                when = days(get('date'), season)
                one, two = team(get('home', 'team1', 'équipe1', 'equipe1', 'teama')), team(get('away', 'team2', 'équipe2', 'equipe2', 'teamb'))
                if not when or not one or not two or re.search(r'(?i)\b(winner|loser|vainqueur|perdant|tbd|tbc|seed|runner-up|r?u? ?s?q?f \d)\b|^\W*$|\b\d(st|nd|rd|th|er|e) |(^|\n)[A-Z]{0,5}\d+[A-Z]?(\n|$)', one + '\n' + two): continue
                clock = re.findall(r'(?<![\d+−-])([01]?\d|2[0-3])[:.h]([0-5]\d)(?!\d)', flat(get('time', 'heure')) if '{{' not in get('time', 'heure') else get('time', 'heure'))
                clock = f'{int(clock[-1][0]):02d}:{clock[-1][1]}' if clock else ''
                found.append((s, *when, clock, f'{one} – {two}', get('stadium', 'stade', 'lieu', 'arena', 'place', 'venue'), when[0] == when[1]))
        elif s['forme'] == 'journees':
            for part in re.split(r'(?i)\{\{petit\|', text)[1:]:
                when = days(part.split('\n')[0].replace("'", ''), season)
                if not when or not re.search(r'20\d\d', part.split('\n')[0]): continue
                for line in re.split(r'\n\|-+', part.split('\n|}')[0]):
                    cells = [flat(c).strip('| ') for c in line[line.find('||'):].split('||')]
                    names = [c for c in cells if re.search(r'[A-Za-zÀ-ÿ]{3}', c)]
                    if len(names) == 2: found.append((s, *when, '', f'{names[0]} – {names[1]}', names[0], False))
            # Demi-finales et finale : le stade est connu avant les équipes.
            for name, rest in re.findall(r'\n\|\s*((?:Demi-f|F)inales?)\s*\|\|([^\n]*)', text):
                when = days(re.split(r',? au ', rest)[0], season)
                if when and LINK.search(rest): found.append(({**s, 'forme': 'fiches'}, *when, '', name, LINK.search(rest)[0], when[0] == when[1]))
        elif s['forme'] == 'volley':
            for d, one, two in re.findall(r'(?i)\{\{volley résultat 2?\s*\|[^|]*\|?(\d\d\.\d\d\.20\d\d)\]*\s*\|\s*(\[\[[^\]]*\]\])\s*-\s*(\[\[[^\]]*\]\])\s*\|-', text):
                day = date(*map(int, reversed(d.split('.'))))
                found.append((s, day, day, '', f'{flat(one)} – {flat(two)}', LINK.search(one)[1], True))
        else:
            month = None
            for chunk in re.split(r'(?=\n===? ?[^=\n]+ ?===?\s*\n)', text):
                name = re.match(rf'(?i)\n==+ ?{MONTH}', chunk); month = MONTHS[name[1].lower()] if name else None
                for heads, line in table(chunk):
                    def cell(wanted): return next((line.get(k, '') for w in wanted for k, h in enumerate(heads) if h.startswith(w)), '')
                    when = days(cell(['week' if s.get('semaine') else 'date', 'date', 'race date', 'start date']), season, month)
                    if not when: continue
                    if s.get('semaine'): when = (when[0], when[1] + timedelta(6))
                    finish = days(cell(['finish date']), season, month)
                    if finish and finish[1] >= when[0]: when = (when[0], finish[1])
                    place, event = cell(s['lieu']), cell(s.get('titre', [])) if s.get('titre') else ''
                    clock = ''
                    if s.get('match'):  # une ligne par match : deux colonnes d'équipes, l'heure avec la date
                        one, two = (flat(cell([k])) for k in s['match'])
                        if not one or not two: continue
                        event = f'{one} – {two}'
                        clock = next(iter(re.findall(r'\b([01]\d:[0-5]\d|2[0-3]:[0-5]\d)\b', flat(cell(['date'])))), '')
                    event = re.sub(r'(?i)<br ?/?>', '\n', event)
                    if s.get('coupe') and '\n' in event.strip(): event, place = event.strip().split('\n', 1)
                    sport = s['sport'] if s['sport'] else SPORT_NAMES.get(flat(cell(['sport'])).lower())
                    if sport: found.append(({**s, 'sport': sport}, *when, clock, event, place, not s.get('semaine')))
    halls(sorted({f[5] for f in found if f[0]['forme'] == 'volley' and f[2] >= today and f[5].strip()}), known)
    links = lambda cell: [m[1].strip().replace('_', ' ') for m in LINK.finditer(cell) if ':' not in m[1]]
    for lang in ('en', 'fr'):
        horizon = [f for f in found if f[0]['lang'] == lang and f[2] >= today]
        learn(lang, {t for f in horizon for t in (links(f[5])[:3] or ([flat(f[5])] if f[0].get('texte') and flat(f[5]) else [])) + (links(f[4])[:1] if f[0]['forme'] == 'tableau' else [])}, known)
    kept = []
    for s, first, last, clock, title, place, sure in found:
        if last < today: continue
        if s['forme'] == 'journees':
            club = clubs.get(f"rugby:{place}")
            if not club: continue
            venue, lat, lon = club[1:4]
        elif s['forme'] == 'volley':
            lat, lon, venue = known.get(f'salle:{place}') or [None, None, '']
            if lat is None: continue
        else:
            points = [(t, (clubs.get(f"{s['lang']}:{t}") or [])[2:4] + [t] if clubs.get(f"{s['lang']}:{t}") else known.get(f"{s['lang']}:{t}") or [None, None, '']) for t in links(place) or ([flat(place)] if s.get('texte') else [])]
            points = [(t, p) for t, p in points if p[0] is not None]
            # Plusieurs villes dans une même cellule : on ne sait pas quel jour est où.
            if not points or (s['forme'] == 'tableau' and max(abs(p[0] - points[0][1][0]) + abs(p[1] - points[0][1][1]) for _, p in points) > 1): continue
            (t, (lat, lon, french)) = points[0]
            venue = re.sub(r' \([^)]*\)$', '', french or t)
        if s['forme'] == 'tableau':
            article = links(title)[:1]
            french = (known.get(f"{s['lang']}:{article[0]}") or [0, 0, ''])[2] if article else ''
            title = re.sub(r'^20\d\d(?:[–-]\d+)? | (?:20\d\d-)?20\d\d$| \([^)]*\)$', '', french or flat(title)) or s['nom']
            if title.isdigit(): title = s['nom']  # un numéro de manche n'est pas un nom
        # Heure de Paris sur toute la page : ailleurs, on ne l'écrit pas.
        if s.get('heure') == 'paris' and not -6 < lon < 22.7: clock = ''
        # Page anglaise : on ne sait pas si l'heure d'un match en France est celle de Londres ou de Paris.
        if s.get('heure') == 'londres' and lat < 49.8: clock = ''
        kept.append((s, row('wiki', first.isoformat(), clock, s['sport'], s['nom'], title, venue, lat, lon, sure), last.isoformat()))
    # Épreuves de jours qui se suivent au même endroit : une seule ligne.
    kept.sort(key=lambda k: (k[0]['nom'], k[1][5], k[1][4], k[1][0]))
    merged = []
    for s, r, end in kept:
        if merged and s['forme'] == 'tableau' and merged[-1][0]['nom'] == s['nom'] and merged[-1][1][4:6] == r[4:6] and date.fromisoformat(r[0]) - date.fromisoformat(merged[-1][2]) <= timedelta(1):
            merged[-1][2] = max(end, merged[-1][2])
        else: merged.append([s, r, end])
    kept, out = merged, []
    for s, r, end in kept:
        # La page générale (« 2027 in sports ») cède la place à la page du sport.
        twin = s.get('general') and any(not o.get('general') and q[2] == r[2] and q[0] <= end and e >= r[0] and abs(q[6] - r[6]) + abs(q[7] - r[7]) < .6 for o, q, e in kept)
        if not twin: out.append(r + ([end] if end != r[0] else []))
    return out


SPORT_NAMES = {'tennis': 'tennis', 'badminton': 'badminton', 'table tennis': 'tableTennis', 'handball': 'handball', 'basketball': 'basketball', '3x3 basketball': 'basketball', 'volleyball': 'volleyball', 'beach volleyball': 'volleyball',
               'ice hockey': 'iceHockey', 'field hockey': 'fieldHockey', 'indoor hockey': 'fieldHockey', 'floorball': 'floorball', 'water polo': 'waterPolo', 'swimming': 'swimming', 'aquatics': 'swimming', 'diving': 'swimming', 'athletics': 'athletics',
               'cross country': 'athletics', 'cross country running': 'athletics', 'marathon': 'athletics', 'rugby union': 'rugby', 'rugby sevens': 'rugby', 'rugby league': 'rugby', 'association football': 'football', 'football': 'football', 'futsal': 'football', 'golf': 'golf',
               'darts': 'darts', 'cricket': 'cricket', 'baseball': 'baseball', 'american football': 'americanFootball', 'judo': 'combat', 'boxing': 'combat', 'karate': 'combat', 'taekwondo': 'combat', 'wrestling': 'combat', 'fencing': 'combat',
               'gymnastics': 'gymnastics', 'artistic gymnastics': 'gymnastics', 'rhythmic gymnastics': 'gymnastics', 'trampoline gymnastics': 'gymnastics', 'aerobic gymnastics': 'gymnastics', 'acrobatic gymnastics': 'gymnastics',
               'cycling': 'cycling', 'track cycling': 'cycling', 'road cycling': 'cycling', 'cyclo-cross': 'cycling', 'mountain biking': 'cycling', 'bmx': 'cycling', 'bmx racing': 'cycling', 'motorsport': 'motorsport', 'motorcycling': 'motorsport',
               'horse racing': 'horseRacing', 'equestrian': 'horseRacing', 'biathlon': 'winterSports', 'alpine skiing': 'winterSports', 'cross-country skiing': 'winterSports', 'ski jumping': 'winterSports', 'nordic combined': 'winterSports',
               'nordic skiing': 'winterSports', 'freestyle skiing': 'winterSports', 'snowboarding': 'winterSports', 'luge': 'winterSports', 'natural track luge': 'winterSports', 'bobsleigh': 'winterSports', 'bobsleigh & skeleton': 'winterSports',
               'bobsleigh and skeleton': 'winterSports', 'skeleton': 'winterSports', 'curling': 'winterSports', 'figure skating': 'winterSports', 'speed skating': 'winterSports', 'short track speed skating': 'winterSports', 'ski mountaineering': 'winterSports'}
