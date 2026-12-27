#!/usr/bin/env python3
"""
Dessins des vingt plus grandes villes de chaque pays, au moindre coût : quatre-vingts villes par image (dix colonnes, huit rangées), découpées ensuite.
    VILLES_CACHE=… python3 -I docs/villes/planches.py consignes              écrit planches.json (la liste et les consignes)
    VILLES_CACHE=… python3 -I docs/villes/planches.py couper <dossier png>   découpe 001.png, 002.png… vers public/villes-dessins/
Une ville déjà dessinée (docs/couvertures) garde son dessin. Dessins faits par IA (Higgsfield, modèle nano_banana_3) : toujours « Illustration » dans l'app.
"""
import json
import os
import re
import sys
import unicodedata
from pathlib import Path

HERE = Path(__file__).resolve().parent
ROOT = HERE.parent.parent
CACHE = Path(os.environ.get('VILLES_CACHE', '/tmp/villes-cache'))
SHEETS = HERE / 'planches.json'
COLUMNS, ROWS = 10, 8
STYLE = ('A contact sheet of miniature travel-poster illustrations: a perfectly regular grid of exactly {c} columns and {r} rows, {n} rectangular tiles of identical size, '
         'separated by thin straight uniform pure white gutters. Same drawing style as the reference image: flat shapes with fine grain texture, clean lines, soft shading, '
         'vivid saturated palette of deep teal, warm coral, sunny yellow, sand and navy. Ignore the characters of the reference. Each tile is one separate scene that fills its whole tile: '
         'the most recognisable landmark, skyline, old quarter or natural setting of ONE city, true to that place and its climate, a single clear subject, '
         'with varied skies (dawn, midday, sunset, starry night) from tile to tile. For a little-known town, its typical local houses and landscape. '
         'No people, no flags, no religious ceremonies, no text, no letters, no numbers, no captions anywhere.\nCities, left to right, one per tile:\n')
ENGLISH = json.loads((HERE / 'pays-anglais.json').read_text(encoding='utf-8'))


# Première planche, tirée pour comparer deux modèles : neuf colonnes, sept rangées. Elle a servi, on la garde.
TRIAL = {
    'JP': 'Tokyo, Yokohama, Osaka, Nagoya, Sapporo, Fukuoka, Kawasaki, Kobe, Kyoto, Saitama, Hiroshima, Sendai, Chiba, Kitakyushu, Sakai, Niigata, Hamamatsu, Kumamoto, Okayama, Shizuoka, Kagoshima',
    'AR': 'Buenos Aires, Cordoba, Rosario, Mar del Plata, San Miguel de Tucuman, Salta, Santa Fe, Corrientes, Posadas, Bahia Blanca, Resistencia, San Salvador de Jujuy, '
          'Santiago del Estero, Parana, Neuquen, Formosa, La Plata, Mendoza, San Juan, San Luis, Comodoro Rivadavia',
    'ET': 'Addis Ababa, Dire Dawa, Mekele, Adama, Gondar, Awasa, Dessie, Bahir Dar, Jimma, Jijiga, Shashamane, Bishoftu, Sodo, Arba Minch, Hosaena, Harar, Dilla, Nekemte, '
          'Debre Birhan, Asella, Lalibela',
}


def norm(text):
    text = ''.join(c for c in unicodedata.normalize('NFD', text) if not '\u0300' <= c <= '\u036f').lower()
    return re.sub(r'\s+', ' ', re.sub(r"[’'`\-_.()]", ' ', text)).strip()


def already():
    """Clés des destinations qui ont leur grande illustration, avec leur pays."""
    table = (ROOT / 'src/data/destinations.ts').read_text(encoding='utf-8')
    cities = {key: (land, name) for key, name, land in re.findall(r"city\('([^']+)', (?:'|\")(.+?)(?:'|\"), '([A-Z]{2})'", table)}
    listed = json.loads((ROOT / 'docs/couvertures/liste.json').read_text(encoding='utf-8'))['villes']
    return {(cities[key][0], norm(cities[key][1])) for keys in listed.values() for key in keys if key in cities}


def instructions():
    big = json.loads((CACHE / 'grandes.json').read_text(encoding='utf-8'))
    names = {str(r[0]): r[1] for r in json.loads((CACHE / 'geonames.json').read_text(encoding='utf-8'))}
    done, cities, skipped = already(), [], 0
    trial = [(country, norm(name)) for country, found in TRIAL.items() for name in found.split(', ')]
    drawn = {}
    for country, value in big.items():
        towns = {v[5]: v for v in value['villes']}
        for gid in value['dessins']:
            if gid not in towns:
                continue
            text, region, lat, lon, _, _ = towns[gid]
            key = next((k for k in ((country, norm(names.get(gid, ''))), (country, norm(text))) if k in trial and k not in drawn), None)
            if key:
                drawn[key] = [gid, country, text]
                continue
            if (country, norm(text)) in done:
                skipped += 1
                continue
            cities.append({'id': gid, 'pays': country, 'nom': text, 'consigne': names.get(gid) or re.sub(r' \(.*', '', text)})
    size = COLUMNS * ROWS
    sheets = [{'colonnes': 9, 'villes': [drawn.get(key) for key in trial]}]
    for start in range(0, len(cities), size):
        group = cities[start:start + size]
        rows = -(-len(group) // COLUMNS)
        prompt = STYLE.format(c=COLUMNS, r=rows, n=len(group))
        for r in range(rows):
            line, last = [], None
            for city in group[r * COLUMNS:(r + 1) * COLUMNS]:
                if city['pays'] != last:
                    last = city['pays']
                    line.append((ENGLISH[last], []))
                line[-1][1].append(city['consigne'])
            prompt += f'Row {r + 1}: ' + '; '.join(f"{', '.join(found)} ({land})" for land, found in line) + '.\n'
        sheets.append({'colonnes': COLUMNS, 'villes': [[c['id'], c['pays'], c['nom']] for c in group], 'consigne': prompt.strip()})
    SHEETS.write_text(json.dumps(sheets, ensure_ascii=False, indent=1), encoding='utf-8')
    print(len(drawn), 'sur', len(trial), 'dans la planche d\'essai ;', [k for k in trial if k not in drawn])
    print(len(cities), 'villes à dessiner,', skipped, 'déjà dessinées,', len(sheets), 'planches')


if __name__ == '__main__':
    instructions()
