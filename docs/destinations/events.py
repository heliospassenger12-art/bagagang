#!/usr/bin/env python3
"""
Rendez-vous ÉPHÉMÈRES des villes du catalogue : fêtes, festivals, marchés de Noël… qui reviennent
chaque année, par opposition aux lieux « toute l'année ».

RIEN N'EST ÉCRIT DE MÉMOIRE. Chaque ligne de `events.json` cite MOT POUR MOT la phrase de l'article
Wikipédia (fr) qui donne la période (`quote`) ; ce programme relit l'article et refuse la ligne si la
phrase n'y est pas. Le texte montré dans l'app est le début du même article (CC BY-SA 4.0, crédité).
Les dates exactes changent souvent d'une année à l'autre : l'app dit toujours « à vérifier ».

    python3 -I docs/destinations/events.py                  vérifie et écrit src/data/catalog/seasonalEvents.ts
    python3 -I docs/destinations/events.py scout "Titre"…   montre les phrases d'un article qui parlent de dates
    python3 -I docs/destinations/events.py grep "Titre" "mot|autre mot"   montre les phrases qui contiennent ces mots
    python3 -I docs/destinations/events.py find "mots"…     cherche le titre exact d'un article

Période (`window`), écrite à la main d'après la citation :
    dates:03-15/03-19        mêmes jours chaque année (peut passer le Nouvel An : 12-31/01-01)
    easter:-7/0              jours comptés depuis le dimanche de Pâques (catholique)
    nth:8:-1:mon:-1/0        dernier (-1) lundi d'août, de la veille (-1) au jour même (0)
    usual:09-mid/10-early    période habituelle, sans jour précis (early = début, mid = mi-, late = fin)
    usual:08                 tout un mois, sans jour précis
`years` : "even" / "odd" si le rendez-vous n'a lieu qu'une année sur deux.
`place` : { nom, pays, lat, lon } pour une ville hors du catalogue d'Europe (Amérique) ; le rendez-vous se montre à moins de 40 km de ce point.
`cities` (à la place de `city`) : le même rendez-vous dans plusieurs villes (Fête de la musique).
`quotes` (à la place de `quote`) : plusieurs phrases du même article, toutes vérifiées (début ET fin d'une période).
`phrase` : true quand l'article parle d'un sujet plus large que la fête (un genre musical, une divinité) ; on montre alors la phrase citée, pas le début.
`join` : true pour une compétition sportive où le public peut s'inscrire (marathon) ; l'article doit le dire.
Genres (`kind`) : celebration (fête, tradition, carnaval), festival, market (marché, foire), sport, season (animation de saison).
Une période que l'article ne donne pas clairement = pas de ligne : on n'arrondit pas de mémoire.
DEST_CACHE=<dossier> garde les réponses de Wikipédia (même dossier que gen.py).
"""
import json
import re
import sys
from pathlib import Path

HERE = Path(__file__).resolve().parent
sys.path.insert(0, str(HERE))
from gen import first_sentences, wiki  # noqa: E402  (mêmes pauses, même cache que le générateur de lieux)

ROOT = HERE.parent.parent
SOURCE = HERE / 'events.json'
OUT = ROOT / 'src' / 'data' / 'catalog' / 'seasonalEvents.ts'

MONTHS = ['janvier', 'février', 'mars', 'avril', 'mai', 'juin', 'juillet', 'août', 'septembre', 'octobre', 'novembre', 'décembre']
MOVABLE = ['pâques', 'carême', 'mardi gras', 'cendres', 'ascension', 'pentecôte', 'semaine sainte', 'dimanche', 'samedi', 'week-end']
RECUR = ['chaque année', 'annuel', 'a lieu', 'ont lieu', 'se déroule', 'se tient', 'tous les ans', 'traditionnellement', 'chaque',
         'célébré', 'organisé', 'débute', 'commence', 'se termine', "s'achève", 'dure']
KINDS = {'celebration', 'festival', 'market', 'sport', 'season'}
THEMES = {'museums', 'monuments', 'history', 'art', 'localFood', 'streetFood', 'cafes', 'nightlife', 'shopping', 'markets', 'nature',
          'beaches', 'water', 'viewpoints', 'sport', 'family', 'funParks', 'games', 'fitness', 'wellness', 'photo', 'localCulture'}
WEEKDAYS = {'sun': 0, 'mon': 1, 'tue': 2, 'wed': 3, 'thu': 4, 'fri': 5, 'sat': 6}
PARTS = {'early', 'mid', 'late'}


def flat(text):
    """Espaces simplifiés (les insécables aussi)."""
    return re.sub(r'\s+', ' ', (text or '').replace('\u00a0', ' ').replace('\u202f', ' ').replace('\u2009', ' ')).strip()


def plain(text):
    """Pour comparer une citation à l'article : mêmes mots, quelle que soit la forme de l'apostrophe."""
    return flat(text).replace('\u2019', "'")


def article(title):
    page = wiki('fr', titles=title, prop='extracts|pageprops', explaintext=1, exlimit=1, redirects=1, ppprop='wikibase_item|disambiguation')['query']['pages'][0]
    if page.get('missing') or 'disambiguation' in (page.get('pageprops') or {}):
        return None
    return {'title': page['title'], 'text': page.get('extract') or '', 'qid': (page.get('pageprops') or {}).get('wikibase_item')}


def intro(text):
    return text.split('\n==', 1)[0]


def summary(text, limit=300):
    """Début de l'article : phrases entières jusqu'à 300 signes ; une première phrase trop longue est coupée à une virgule."""
    text = re.sub(r'\s*\([^()]*(?:prononc|API|\/|écouter|litt\.)[^()]*\)', '', flat(text))
    text = re.sub(r',?\s*\[[^\]]{0,40}\]', '', text)  # prononciation entre crochets
    text = re.sub(r'\s+([,.])', r'\1', text)
    text = text.replace('culTURELannuel', 'culturel annuel')  # coquille de l'article sur Oruro
    parts = re.split(r'(?<=[.!?])\s+(?=[A-ZÀ-ÖØ-Þ«])', text)
    out = ''
    for part in parts:
        if len(out) + len(part) + 1 > limit:
            break
        out = f'{out} {part}'.strip()
    if len(out) < 40 and parts and parts[0]:
        cut = parts[0][:limit - 1]
        comma = max(cut.rfind(', '), cut.rfind(' ; '), cut.rfind(' : '))
        cut = cut[:comma] if comma > 120 else cut.rsplit(' ', 1)[0]
        out = cut.rstrip(' ,;:') + '…'
    return out if len(out) >= 25 else ''


def sentence_of(text, quotes):
    """Les phrases entières de l'article qui portent les citations, dans l'ordre de l'article."""
    found = [flat(raw) for raw in re.split(r'(?<=[.!?])\s+(?=[A-ZÀ-ÖØ-Þ«])|\n+', text) if any(quote in plain(raw) for quote in quotes)]
    return summary(' '.join(found), 420)


def grep(title, pattern):
    page = article(title)
    if not page:
        print(f'{title} : ABSENT')
        return
    print(f"### {title} → {page['title']}")
    for raw in re.split(r'(?<=[.!?])\s+|\n+', page['text']):
        sentence = flat(raw)
        if 30 <= len(sentence) <= 400 and re.search(pattern, sentence, re.I):
            print('   ·', sentence)


def find(queries):
    """Cherche le bon titre d'article (les titres ne se devinent pas)."""
    for query in queries:
        hits = wiki('fr', list='search', srsearch=query, srlimit=5, srnamespace=0)['query']['search']
        print(f'{query} → ' + ' | '.join(hit['title'] for hit in hits))


def scout(titles):
    for title in titles:
        page = article(title)
        if not page:
            print(f'\n### {title} : ABSENT (ou page d\'homonymie)')
            continue
        text = page['text']
        head = flat(intro(text))
        print(f"\n### {title} → {page['title']} ({page['qid']}, {len(text)} signes)")
        print('    début :', first_sentences(head, '')[:300])
        scored = []
        for raw in re.split(r'(?<=[.!?])\s+|\n+', text):
            sentence = flat(raw)
            if not 40 <= len(sentence) <= 330 or sentence.startswith('='):
                continue
            low = sentence.lower()
            months = sum(1 for m in MONTHS if re.search(rf'\b{m}\b', low))
            movable = sum(1 for m in MOVABLE if m in low)
            recur = sum(1 for m in RECUR if m in low)
            if months + movable == 0:
                continue
            score = 3 * min(months, 2) + 2 * min(movable, 2) + 2 * min(recur, 3) + (3 if sentence in head else 0)
            score -= 2 * len(re.findall(r'\b(1[0-9]{3}|20[0-2][0-9])\b', sentence))  # une année précise : c'est une édition, pas la règle
            scored.append((score, sentence))
        seen = set()
        for score, sentence in sorted(scored, key=lambda item: -item[0])[:5]:
            if sentence not in seen:
                seen.add(sentence)
                print(f'    [{score:>2}] {sentence}')


def parse_md(value, what):
    if not re.fullmatch(r'(0[1-9]|1[0-2])-(0[1-9]|[12]\d|3[01])', value):
        raise SystemExit(f'{what} : jour « {value} » illisible (MM-JJ attendu)')
    return value


def parse_part(value, what):
    match = re.fullmatch(r'(0[1-9]|1[0-2])(?:-(early|mid|late))?', value)
    if not match:
        raise SystemExit(f'{what} : moment « {value} » illisible (MM ou MM-early/mid/late)')
    out = {'month': int(match.group(1))}
    if match.group(2):
        out['part'] = match.group(2)
    return out


def parse_window(value, what):
    kind, _, rest = value.partition(':')
    if kind == 'dates':
        start, _, end = rest.partition('/')
        return {'type': 'dates', 'from': parse_md(start, what), 'until': parse_md(end or start, what)}
    if kind == 'easter':
        start, _, end = rest.partition('/')
        return {'type': 'easter', 'from': int(start), 'until': int(end or start)}
    if kind == 'nth':
        month, nth, weekday, span = rest.split(':')
        start, _, end = span.partition('/')
        if weekday not in WEEKDAYS or int(nth) not in (1, 2, 3, 4, -1) or not 1 <= int(month) <= 12:
            raise SystemExit(f'{what} : règle « {value} » illisible')
        return {'type': 'nth', 'month': int(month), 'nth': int(nth), 'weekday': WEEKDAYS[weekday], 'from': int(start), 'until': int(end or start)}
    if kind == 'usual':
        start, _, end = rest.partition('/')
        return {'type': 'usual', 'from': parse_part(start, what), 'until': parse_part(end or start, what)}
    raise SystemExit(f'{what} : période « {value} » inconnue')


def build():
    rows = json.loads(SOURCE.read_text(encoding='utf-8'))
    catalog = (ROOT / 'src' / 'data' / 'catalog' / 'generated.ts').read_text(encoding='utf-8')
    hand = ' '.join(path.read_text(encoding='utf-8') for path in (ROOT / 'src' / 'data' / 'catalog').glob('*.ts') if path.name not in ('generated.ts', 'seasonalEvents.ts'))
    out, ids, problems = [], set(), []
    # Un rendez-vous fêté dans plusieurs villes (`cities`) donne une ligne par ville.
    rows = [{**row, 'city': city} for row in rows for city in (row.get('cities') or [row['city']])]
    for row in rows:
        what = f"{row['city']} / {row['title']}"
        place = row.get('place')
        if not place and f"key: '{row['city']}'" not in catalog and f"key: '{row['city']}'" not in hand:
            problems.append(f'{what} : ville inconnue du catalogue')
            continue
        if row['kind'] not in KINDS or not set(row['themes']) <= THEMES or not row['themes']:
            problems.append(f'{what} : genre ou goûts inconnus')
            continue
        page = article(row['title'])
        if not page:
            problems.append(f'{what} : article absent')
            continue
        text = plain(page['text'])
        quotes = [plain(quote) for quote in (row.get('quotes') or [row.get('quote', '')])]
        missing = [quote for quote in quotes if len(quote) < 25 or quote not in text]
        if missing or not quotes:
            problems.append(f'{what} : citation introuvable dans l\'article : « {(missing or [""])[0][:60]} »')
            continue
        name = row.get('name') or page['title']
        description = sentence_of(page['text'], quotes) if row.get('phrase') else summary(intro(page['text']))
        if not description:
            problems.append(f'{what} : début d\'article trop court')
            continue
        event_id = f"{row['city']}-{re.sub(r'[^a-z0-9]+', '-', __import__('unicodedata').normalize('NFKD', name).encode('ascii', 'ignore').decode().lower()).strip('-')}"
        if event_id in ids:
            problems.append(f'{what} : identifiant en double')
            continue
        ids.add(event_id)
        entry = {'id': event_id, 'city': row['city'], 'name': name, 'kind': row['kind'], 'themes': row['themes'],
                 'window': parse_window(row['window'], what), 'description': description, 'wikipedia': page['title']}
        if place:
            entry['at'] = [round(place['lat'], 4), round(place['lon'], 4)]
        if row.get('years'):
            if row['years'] not in ('even', 'odd'):
                raise SystemExit(f'{what} : years = even ou odd')
            entry['years'] = row['years']
        if row.get('join'):
            # Compétition ouverte au public (course sur inscription) : on peut la regarder OU y participer.
            if row['kind'] != 'sport':
                raise SystemExit(f'{what} : join ne vaut que pour le sport')
            entry['join'] = True
        out.append(entry)
    if problems:
        print('\n'.join(problems))
        raise SystemExit(f'{len(problems)} ligne(s) refusée(s) : rien n\'est écrit.')
    out.sort(key=lambda entry: (entry['city'], entry['name']))
    cities = len({entry['city'] for entry in out})
    body = json.dumps(out, ensure_ascii=False, indent=1)
    OUT.write_text(
        '/**\n'
        ' * FICHIER GÉNÉRÉ par `docs/destinations/events.py` depuis `events.json` — ne pas l\'éditer à la main.\n'
        f' * Rendez-vous éphémères : {len(out)} fêtes, festivals et marchés dans {cities} villes. Texte : début de l\'article\n'
        ' * Wikipédia (fr), CC BY-SA 4.0. Période : relevée dans le même article, citation vérifiée mot pour mot.\n'
        ' */\n'
        "import type { SeasonalEvent } from '@/domain/seasonalEvents';\n\n"
        f'export const SEASONAL_EVENTS: readonly SeasonalEvent[] = {body};\n', encoding='utf-8')
    print(f'{len(out)} rendez-vous dans {cities} villes → {OUT.relative_to(ROOT)}')


if __name__ == '__main__':
    if len(sys.argv) > 1 and sys.argv[1] == 'scout':
        scout(sys.argv[2:])
    elif len(sys.argv) > 3 and sys.argv[1] == 'grep':
        grep(sys.argv[2], sys.argv[3])
    elif len(sys.argv) > 2 and sys.argv[1] == 'find':
        find(sys.argv[2:])
    else:
        build()
