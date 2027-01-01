#!/usr/bin/env python3
"""
Quels lieux les guides de voyage libres citent-ils, et qui les visite ? (docs/popularite/README.md)
    POPULARITE_CACHE=… python3 -Iu docs/popularite/guides.py en fr es pt de it     lit <langue>.xml.bz2 (sauvegarde de Wikivoyage,
        dumps.wikimedia.org/<langue>wikivoyage/latest/<langue>wikivoyage-latest-pages-articles.xml.bz2) → guides/<langue>.json {fiche: [fois, un guide]}
    POPULARITE_CACHE=… python3 -Iu docs/popularite/guides.py visiteurs             fréquentation écrite sur Wikidata (P1174) → visiteurs.json
On ne garde que le numéro de la fiche : aucun texte des guides.
"""
import bz2
import json
import os
import re
import sys
import time
import urllib.parse
import urllib.request
from collections import Counter
from pathlib import Path

CACHE = Path(os.environ['POPULARITE_CACHE'])
CITED = re.compile(r'wikidata\s*=\s*(Q\d+)', re.I)
VISITORS = 'SELECT ?i ?v ?d WHERE { ?i p:P1174 ?s . ?s ps:P1174 ?v . OPTIONAL { ?s pq:P585 ?d } ?i wdt:P625 ?p }'


def write(name, data):
    path = CACHE / name
    path.parent.mkdir(parents=True, exist_ok=True)
    path.write_text(json.dumps(data, ensure_ascii=False), encoding='utf-8')
    print(name, len(data), flush=True)


def guide(lang):
    times, first, title = Counter(), {}, ''
    with bz2.open(CACHE / f'{lang}.xml.bz2', 'rt', encoding='utf-8', errors='replace') as lines:
        for line in lines:
            if '<title>' in line:
                title = line.split('<title>')[1].split('<')[0]
            for q in {found.upper() for found in CITED.findall(line)}:
                times[q] += 1
                first.setdefault(q, title)
    write(f'guides/{lang}.json', {q: [n, first[q]] for q, n in times.items()})


def visitors():
    for _ in range(6):
        try:
            request = urllib.request.Request('https://query.wikidata.org/sparql', data=urllib.parse.urlencode({'query': VISITORS}).encode(),
                                             headers={'User-Agent': 'catalog-builder/1.0', 'Accept': 'application/sparql-results+json'})
            rows = json.load(urllib.request.urlopen(request, timeout=70))['results']['bindings']
            break
        except OSError as error:
            print(error, flush=True)
            time.sleep(20)
    else:
        raise SystemExit('pas de réponse : relancer')
    latest = {}
    for row in rows:
        q, year = row['i']['value'].rsplit('/', 1)[-1], row.get('d', {}).get('value', '0')[:4]
        try:
            count = float(row['v']['value'])
        except ValueError:
            continue
        if q not in latest or year > latest[q][1]:
            latest[q] = [count, year]
    write('visiteurs.json', latest)


if __name__ == '__main__':
    for word in sys.argv[1:]:
        visitors() if word == 'visiteurs' else guide(word)
