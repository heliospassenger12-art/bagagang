#!/usr/bin/env python3
"""
Quels lieux sont les plus courus ? Une seule mesure pour le monde entier, rangée sur la même échelle que le nombre d'articles (1 à 300 environ).
    POPULARITE_CACHE=… VILLES_CACHE=… MONDE_CACHE=… python3 -Iu docs/popularite/popularite.py     écrit VILLES_CACHE/popularite.json {fiche: valeur}
Quatre mesures publiques et un garde-fou relu à la main, aucune note d'un site marchand (docs/popularite/README.md) :
  articles   le nombre de langues où le lieu a son article (connu partout dans le monde) ;
  lectures   combien de fois ces articles sont lus, en juillet et en novembre, dans douze langues (les gens s'y intéressent vraiment) ;
  guides     dans combien d'éditions du guide de voyage libre Wikivoyage il est cité (on y va en voyage) ;
  planchers  planchers.json, à la main : ces mesures oublient les quartiers, les marchés et les promenades (Gion, Times Square, Dōtonbori) ;
  visiteurs  la fréquentation écrite sur Wikidata, quand elle existe : un petit coup de pouce, plafonné, car elle est souvent fausse.
Le classement sort du mélange ; la valeur écrite est celle qu'aurait, à ce rang, le nombre d'articles : les seuils de l'app restent vrais.
"""
import json
import os
from pathlib import Path

import numpy as np

CACHE, VILLES, MONDE = (Path(os.environ[name]) for name in ('POPULARITE_CACHE', 'VILLES_CACHE', 'MONDE_CACHE'))
MONTHS = ('202607', '202611')
LANGS = ('en', 'fr', 'es', 'pt', 'de', 'it', 'nl', 'pl', 'sv', 'ru', 'ja', 'zh')
GUIDES = ('en', 'fr', 'es', 'pt', 'de', 'it')
ZONES = ('france', 'europe', 'amerique', 'asie', 'afrique', 'oceanie', 'monde', 'guides')
# Chiffres de visiteurs qui parlent d'un quartier ou d'une ville, pas du lieu : au-delà, ils ne disent plus rien.
MOST_VISITORS = 10_000_000


def read(path):
    return json.loads(path.read_text(encoding='utf-8')) if path.exists() else {}


def views(wanted):
    """Lectures d'un mois moyen, toutes langues réunies, pour chaque fiche voulue (numéros triés)."""
    total = np.zeros(len(wanted))
    for lang in LANGS:
        items = np.load(CACHE / f'fiches-{lang}.npy')
        place = np.searchsorted(wanted, items[:, 1])
        place[place == len(wanted)] = 0
        kept = wanted[place] == items[:, 1]
        pages, place = items[kept, 0], place[kept]
        order = np.argsort(pages)
        pages, place = pages[order], place[order]
        for month in MONTHS:
            path = CACHE / f'lectures-{month}-{lang}.npy'
            if not path.exists():
                raise SystemExit(f'il manque {path.name}')
            seen = np.load(path)
            at = np.searchsorted(pages, seen[:, 0])
            at[at == len(pages)] = 0
            good = pages[at] == seen[:, 0]
            np.add.at(total, place[at[good]], seen[good, 1] / len(MONTHS))
    return total


def main():
    articles = {}
    for zone in ZONES:
        for q, p in read(VILLES / f'lieux-{zone}.json').items():
            articles[q] = max(articles.get(q, 0), p['n'])
    for q, p in read(MONDE / 'monde.json')['lieux'].items():
        articles[q] = max(articles.get(q, 0), p.get('liens') or 0)
    wanted = np.array(sorted(int(q[1:]) for q in articles))
    count = np.array([articles[f'Q{q}'] for q in wanted], dtype=float)
    read_by = views(wanted)
    guides = np.zeros(len(wanted))
    for lang in GUIDES:
        cited = read(CACHE / 'guides' / f'{lang}.json')
        if not cited:
            raise SystemExit(f'il manque guides/{lang}.json')
        guides += np.array([f'Q{q}' in cited for q in wanted])
    known = read(CACHE / 'visiteurs.json')
    visitors = np.array([min(MOST_VISITORS, known.get(f'Q{q}', [0])[0] or 0) for q in wanted])
    score = (0.55 * np.log2(1 + count) / 7 + 0.85 * np.log10(1 + read_by) / 5.5 + 0.12 * np.minimum(guides, 4)
             + 0.12 * np.maximum(0, np.log10(np.maximum(visitors, 1)) - 5))
    ranked = np.empty(len(wanted))
    ranked[np.argsort(score, kind='stable')] = np.sort(count)
    table = {f'Q{q}': int(value) for q, value in zip(wanted, ranked)}
    # Un quartier, un marché ou une promenade se lisent peu et se visitent beaucoup : plancher écrit à la main, quand les palmarès publiés s'accordent.
    by_hand = read(Path(__file__).resolve().parent / 'planchers.json')
    for q, (least, _) in by_hand['planchers'].items():
        table[q] = max(table.get(q, 0), least)
    for q, (most, _) in by_hand['plafonds'].items():
        table[q] = min(table.get(q, 0), most)
    (VILLES / 'popularite.json').write_text(json.dumps(table, separators=(',', ':')), encoding='utf-8')
    print(len(table), 'lieux classés ;', int((read_by > 0).sum()), 'lus ;', int((guides > 0).sum()), 'dans un guide ;', int((visitors > 0).sum()), 'avec des visiteurs')


if __name__ == '__main__':
    main()
