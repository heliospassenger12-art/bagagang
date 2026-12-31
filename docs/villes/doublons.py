"""Les noms de villes portés dans plusieurs pays, d'après `public/villes/*.json` : combien, lesquels, et combien comptent vraiment.

    python3 -I docs/villes/doublons.py [--liste]

Même façon de comparer que l'app (`plainName` dans src/domain/towns.ts) : sans accents, sans tiret, sans la région entre parenthèses.
`--liste` écrit une ligne par nom : ses villes, la plus peuplée d'abord. La règle qui choisit est testée sur la liste entière dans
`src/services/townTwins.test.ts`.
"""
import json
import re
import sys
import unicodedata
from collections import defaultdict
from pathlib import Path

VILLES = Path(__file__).resolve().parents[2] / 'public/villes'
OUTRE_MER = {'BL', 'GF', 'GP', 'MF', 'MQ', 'NC', 'PF', 'PM', 'RE', 'WF', 'YT'}


def simple(name):
    text = ''.join(c for c in unicodedata.normalize('NFD', re.sub(r'\s*\([^()]*\)\s*$', '', name)) if not '\u0300' <= c <= '\u036f')
    return re.sub(r'\s+', ' ', re.sub(r"[’'`\-_.()]", ' ', text.lower())).strip()


def villes():
    """Chaque ville une seule fois : une ville à deux écritures est rangée dans deux fichiers."""
    seen = {}
    for path in sorted(VILLES.glob('*.json')):
        for name, country, region, lat, lon, people, *_ in json.loads(path.read_text(encoding='utf-8')):
            seen[(name, country, lat, lon)] = (name, country, region, people)
    return seen.values()


def main():
    names = defaultdict(list)
    total = 0
    for name, country, region, people in villes():
        total += 1
        names[simple(name)].append((people, name, 'FR' if country in OUTRE_MER else country, region))
    shared = {name: sorted(towns, reverse=True) for name, towns in names.items() if len({town[2] for town in towns}) > 1}
    french = [towns for towns in shared.values() if any(town[2] == 'FR' for town in towns)]
    big = [towns for towns in shared.values() if sum(any(town[2] == country and town[0] >= 10_000 for town in towns) for country in {town[2] for town in towns}) > 1]
    hamlets = sum(1 for towns in shared.values() if sum(town[0] > 0 for town in towns) == 1)
    same = sum(1 for towns in names.values() if len(towns) > 1)
    print(total, 'villes ;', same, 'noms portés par plusieurs villes, dont', len(shared), 'dans plusieurs pays')
    print(len(french), 'de ces noms ont une ville en France ;', len(big), 'ont une ville de plus de 10 000 habitants dans deux pays ou plus')
    print(hamlets, "n'ont qu'une seule ville à la population connue : les autres sont des lieux-dits")
    if '--liste' in sys.argv:
        for name, towns in sorted(shared.items()):
            print(name, '|', ' ; '.join(f'{country} {region or "?"} {people}' for people, _, country, region in towns[:8]))


if __name__ == '__main__':
    main()
