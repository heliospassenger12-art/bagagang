"""Régions des randonnées de France dont la fiche Wikidata ne dit pas la région : lues dans les catégories de leur article
(« Randonnée dans le Doubs » → Bourgogne-Franche-Comté). Résultat : releves/regions-fr.json {fiche: [codes FR-xxx]}."""
import importlib.util
import json
import os
import re
import time
import urllib.error
import urllib.parse
import urllib.request
from pathlib import Path

HERE = Path(__file__).resolve().parent
spec = importlib.util.spec_from_file_location('monde', HERE / 'monde.py')
monde = importlib.util.module_from_spec(spec)
spec.loader.exec_module(monde)


def read(request):
    for _ in range(6):
        try:
            with urllib.request.urlopen(request, timeout=60) as answer:
                return json.load(answer)
        except urllib.error.HTTPError as error:
            if error.code != 429:
                raise
            wait = int(error.headers.get('Retry-After') or 30)
            print('attente', wait, 's', flush=True)
            time.sleep(wait + 1)
    raise SystemExit('Wikipédia demande toujours d\'attendre : relancer plus tard')


def main():
    names = {}  # nom de région ou de département → code de région
    for row in monde.ask('''SELECT ?c ?l ?d WHERE { ?r wdt:P31 wd:Q36784 ; wdt:P300 ?c ; rdfs:label ?l . FILTER(LANG(?l) = "fr")
        MINUS { ?r wdt:P576 ?e } OPTIONAL { ?p wdt:P31 wd:Q6465 ; wdt:P131 ?r ; rdfs:label ?d . FILTER(LANG(?d) = "fr") } }'''):
        names[row['l']] = row['c']
        if row.get('d'):
            names[row['d']] = row['c']
    names['Corse'] = 'FR-20R'
    # Le plus long d'abord : « Haute-Loire » avant « Loire ».
    find = re.compile(r'(?<![\w-])(' + '|'.join(sorted(map(re.escape, names), key=len, reverse=True)) + r')(?![\w-])')
    places = json.loads(Path(os.environ.get('MONDE_CACHE', '/tmp/monde-cache'), 'monde.json').read_text(encoding='utf-8'))['lieux']
    todo = {w['articles']['fr']: q for q, w in places.items() if 'hike' in w['genres'] and 'FR' in w['pays'] and not w['regions'] and w.get('articles', {}).get('fr')}
    found, titles = {}, sorted(todo)
    for start in range(0, len(titles), 40):
        more = {}
        while True:
            params = {'action': 'query', 'format': 'json', 'formatversion': 2, 'prop': 'categories', 'cllimit': 500, 'clshow': '!hidden',
                      'titles': '|'.join(titles[start:start + 40]), **more}
            request = urllib.request.Request('https://fr.wikipedia.org/w/api.php?' + urllib.parse.urlencode(params), headers={'User-Agent': 'catalog-builder/1.0'})
            data = read(request)
            for page in data['query']['pages']:
                for category in page.get('categories', []):
                    for name in find.findall(category['title']):
                        found.setdefault(todo[page['title']], set()).add(names[name])
            more = data.get('continue')
            if not more:
                break
        time.sleep(1)
    out = {q: sorted(codes) for q, codes in sorted(found.items())}
    (HERE / 'releves' / 'regions-fr.json').write_text(json.dumps(out, indent=0) + '\n', encoding='utf-8')
    print(len(names), 'noms,', len(out), 'randonnées sur', len(todo))
    for q, codes in out.items():
        print(places[q]['nom'], codes)


if __name__ == '__main__':
    main()
