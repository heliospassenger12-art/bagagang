#!/usr/bin/env python3
"""
Combien de fois chaque article d'encyclopédie est lu, pour des personnes (ni robots ni programmes), dans douze langues.
    POPULARITE_CACHE=… python3 -Iu docs/popularite/vues.py fiches fr en …     page → fiche Wikidata (fichiers publics de Wikimedia)
    POPULARITE_CACHE=… python3 -Iu docs/popularite/vues.py mois 202611        lectures du mois, page par page
    POPULARITE_CACHE=… python3 -Iu docs/popularite/vues.py points fr en …     page → point sur la carte (mêmes fichiers publics)
Deux mois opposés (juillet, novembre) : une plage ne se lit pas en hiver. Rien ne dit qui a lu quoi : ce sont des totaux publics.
"""
import os
import re
import subprocess
import sys
from pathlib import Path

import numpy as np

CACHE = Path(os.environ['POPULARITE_CACHE'])
LANGS = ('en', 'fr', 'es', 'pt', 'de', 'it', 'nl', 'pl', 'sv', 'ru', 'ja', 'zh')
MOST = 120_000_000  # Numéro de page le plus grand que l'on accepte.
AGENT = "curl -sSf --retry 3 -A 'catalog-builder/1.0'"


def pages(lang):
    """Fiche Wikidata de chaque page : un tableau rangé par numéro de page (0 : pas de fiche)."""
    url = f'https://dumps.wikimedia.org/{lang}wiki/latest/{lang}wiki-latest-page_props.sql.gz'
    stream = subprocess.Popen(['bash', '-c', f'set -o pipefail; {AGENT} {url} | zcat'], stdout=subprocess.PIPE)
    found, tail, pattern = [], b'', re.compile(rb"\((\d+),'wikibase_item','Q(\d+)'")
    while block := stream.stdout.read(8 << 20):
        block, end = tail + block, 0
        for match in pattern.finditer(block):
            end = match.end()
            found.append((int(match[1]), int(match[2])))
        tail = block[max(end, len(block) - 200):]
    if stream.wait() or not found:
        raise SystemExit(f'{lang} : lecture incomplète')
    table = np.array(found, dtype=np.uint32)
    np.save(CACHE / f'fiches-{lang}.npy', table[table[:, 0] < MOST])
    print(lang, len(table), 'pages', flush=True)


def points(lang):
    """Le point de chaque page qui parle d'un lieu sur la Terre : numéro de page, latitude, longitude."""
    url = f'https://dumps.wikimedia.org/{lang}wiki/latest/{lang}wiki-latest-geo_tags.sql.gz'
    stream = subprocess.Popen(['bash', '-c', f'set -o pipefail; {AGENT} {url} | zcat'], stdout=subprocess.PIPE)
    data = stream.stdout.read()
    found = re.findall(rb"\(\d+,(\d+),'earth',1,(-?[\d.]+),(-?[\d.]+),", data)
    if stream.wait() or not found:
        raise SystemExit(f'{lang} : lecture incomplète')
    np.save(CACHE / f'points-{lang}.npy', np.array(found, dtype=np.float64))
    print(lang, len(found), 'pages sur la carte', flush=True)


def month(when):
    url = f'https://dumps.wikimedia.org/other/pageview_complete/monthly/{when[:4]}/{when[:4]}-{when[4:]}/pageviews-{when}-user.bz2'
    wanted = '|'.join(sorted(f'{lang}[.]wikipedia' for lang in LANGS))
    stream = subprocess.Popen(['bash', '-c', f"set -o pipefail; {AGENT} {url} | bzip2 -dc | LC_ALL=C grep -aE '^({wanted}) ' | LC_ALL=C awk '$3 ~ /^[0-9]+$/ && $5 > 1 {{print substr($1,1,2), $3, $5}}'"],
                              stdout=subprocess.PIPE, bufsize=1 << 22)
    seen = {lang.encode(): ([], []) for lang in LANGS}
    for line in stream.stdout:
        lang, page, count = line.split()
        where = seen[lang]
        where[0].append(int(page))
        where[1].append(int(count))
    if stream.wait():
        raise SystemExit(f'{when} : lecture incomplète')
    for lang, (ids, counts) in seen.items():
        ids, counts = np.array(ids, dtype=np.int64), np.array(counts, dtype=np.int64)
        known = ids < MOST
        unique, index = np.unique(ids[known], return_inverse=True)
        np.save(CACHE / f'lectures-{when}-{lang.decode()}.npy', np.stack([unique, np.bincount(index, weights=counts[known]).astype(np.int64)], 1))
        print(when, lang.decode(), len(unique), 'pages lues', flush=True)


if __name__ == '__main__':
    what, *rest = sys.argv[1:]
    for one in rest:
        {'fiches': pages, 'points': points, 'mois': month}[what](one)
