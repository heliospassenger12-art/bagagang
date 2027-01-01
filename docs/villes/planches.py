#!/usr/bin/env python3
"""
Dessins des vingt plus grandes villes de chaque pays, au moindre coût : quatre-vingts villes par image (dix colonnes, huit rangées), découpées ensuite.
    VILLES_CACHE=… python3 -I docs/villes/planches.py consignes              écrit planches.json (la liste et les consignes)
    Les dernières planches sont à part : les 200 plus grandes villes de France et ses villes de vacances (france.json).
    python3 -I docs/villes/planches.py ajouter                               ajoute les planches d'ajouts.json (lieux de vacances), sans toucher aux autres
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


# Les 200 plus grandes villes de France, et les villes de vacances trop petites pour en être : france.json dit, case par case, quoi dessiner.
FRANCE = json.loads((HERE / 'france.json').read_text(encoding='utf-8'))
FRANCE_COLUMNS = 7
# Lieux de vacances du reste du monde, une planche par bloc : ajouts.json, {pays: {ville: quoi dessiner}}. Une planche nouvelle va À LA FIN.
EXTRA = json.loads((HERE / 'ajouts.json').read_text(encoding='utf-8'))


def norm(text):
    text = ''.join(c for c in unicodedata.normalize('NFD', text) if not '\u0300' <= c <= '\u036f').lower()
    return re.sub(r'\s+', ' ', re.sub(r"[’'`\-_.()]", ' ', text)).strip()


def slug(country, text):
    """Le nom de fichier d'une ville : le même calcul que `townArtKey` dans src/domain/towns.ts."""
    return country.lower() + '-' + re.sub('[^a-z0-9]+', '-', norm(text)).strip('-')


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
    sheets.extend(france())
    sheets.extend(extra())
    SHEETS.write_text(json.dumps(sheets, ensure_ascii=False, indent=1), encoding='utf-8')
    print(len(drawn), 'sur', len(trial), 'dans la planche d\'essai ;', [k for k in trial if k not in drawn])
    print(len(cities), 'villes à dessiner,', skipped, 'déjà dessinées,', len(sheets), 'planches')


def france():
    """Les planches de france.json : 42 villes chacune, le monument décrit pour qu'il soit juste."""
    towns = {}
    for path in (ROOT / 'public/villes').glob('*.json'):
        towns.update({row[0]: row for row in json.loads(path.read_text(encoding='utf-8')) if row[1] == 'FR'})
    for hints in FRANCE:
        lost = [name for name in hints if name not in towns]
        if lost:
            raise SystemExit(f'Inconnues de public/villes : {lost}')
        names, rows = list(hints), -(-len(hints) // FRANCE_COLUMNS)
        prompt = STYLE.format(c=FRANCE_COLUMNS, r=rows, n=len(names)).replace('one per tile:', 'one per tile, all in France:')
        for r in range(rows):
            group = names[r * FRANCE_COLUMNS:(r + 1) * FRANCE_COLUMNS]
            prompt += f'Row {r + 1}: ' + '; '.join(re.sub(r' [(].*', '', name) + ': ' + hints[name] for name in group) + '.\n'
        yield {'colonnes': FRANCE_COLUMNS, 'villes': [[None, 'FR', name] for name in names], 'consigne': prompt.strip()}


def extra():
    """Les planches de ajouts.json : 42 villes au plus, chacune avec son pays et ce qu'il faut dessiner."""
    towns = set()
    for path in (ROOT / 'public/villes').glob('*.json'):
        towns.update((row[1], row[0]) for row in json.loads(path.read_text(encoding='utf-8')))
    for block in EXTRA:
        cities = [(land, name, hint) for land, hints in block.items() for name, hint in hints.items()]
        lost = [city[:2] for city in cities if city[:2] not in towns]
        if lost:
            raise SystemExit(f'Inconnues de public/villes : {lost}')
        rows = -(-len(cities) // FRANCE_COLUMNS)
        prompt = STYLE.format(c=FRANCE_COLUMNS, r=rows, n=len(cities))
        for r in range(rows):
            group = cities[r * FRANCE_COLUMNS:(r + 1) * FRANCE_COLUMNS]
            prompt += f'Row {r + 1}: ' + '; '.join(f"{re.sub(r' [(].*', '', name)} ({ENGLISH[land]}): {hint}" for land, name, hint in group) + '.\n'
        yield {'colonnes': FRANCE_COLUMNS, 'villes': [[None, land, name] for land, name, _ in cities], 'consigne': prompt.strip(), 'ajout': True}


def append():
    """Ajoute les planches d'ajouts.json à la liste, sans refaire les autres (leur ordre dépend de relevés qui bougent)."""
    sheets = [sheet for sheet in json.loads(SHEETS.read_text(encoding='utf-8')) if not sheet.get('ajout')]
    first = len(sheets)
    sheets.extend(extra())
    SHEETS.write_text(json.dumps(sheets, ensure_ascii=False, indent=1), encoding='utf-8')
    print('planches', first, 'à', len(sheets) - 1, [len(sheet['villes']) for sheet in sheets[first:]])


def bands(white, count):
    """Les `count` bandes d'images entre les filets blancs, le long d'un axe."""
    runs, start = [], None
    for index, blank in enumerate([*white, True]):
        if not blank and start is None:
            start = index
        elif blank and start is not None:
            runs.append((start, index))
            start = None
    runs = [r for r in runs if r[1] - r[0] > len(white) / count / 3]
    size = sorted(b - a for a, b in runs)[len(runs) // 2] if runs else 0
    if len(runs) != count or any(abs(b - a - size) > size * 0.06 for a, b in runs):
        raise ValueError(f'{len(runs)} bandes au lieu de {count} : {[b - a for a, b in runs]}')
    return runs


def cut(folder):
    import numpy as np
    from PIL import Image, ImageEnhance, ImageOps
    out = ROOT / 'public' / 'villes-dessins'
    out.mkdir(parents=True, exist_ok=True)
    sheets, made, wrong = json.loads(SHEETS.read_text(encoding='utf-8')), {}, []
    for number, sheet in enumerate(sheets):
        # Une planche déjà découpée n'est pas refaite ; pour en refaire une, effacer un de ses dessins.
        ready = {slug(city[1], city[2]): city for city in sheet['villes'] if city}
        if all((out / f'{name}.webp').exists() for name in ready):
            made.update(ready)
            continue
        path = Path(folder) / f'{number:03d}.png'
        if not path.exists():
            print(number, 'manque')
            continue
        image = Image.open(path).convert('RGB')
        pale = np.asarray(image).min(axis=2) > 236
        columns = min(sheet['colonnes'], len(sheet['villes']))
        rows = -(-len(sheet['villes']) // columns)
        try:
            down = bands(pale.mean(axis=1) > 0.97, rows)
            # Une dernière rangée incomplète laisse du blanc : les colonnes se lisent sur la première.
            across = bands(pale[down[0][0]:down[0][1]].mean(axis=0) > 0.97, columns)
        except ValueError as error:
            wrong.append((number, str(error)))
            continue
        for index, city in enumerate(sheet['villes']):
            if not city:
                continue
            (left, right), (top, bottom) = across[index % columns], down[index // columns]
            edge = round((right - left) * 0.012)
            tile = image.crop((left + edge, top + edge, right - edge, bottom - edge))
            tile = ImageOps.fit(ImageEnhance.Color(tile).enhance(1.18), (480, 324), Image.LANCZOS, centering=(0.5, 0.7))
            name = slug(city[1], city[2])
            tile.save(out / f'{name}.webp', quality=56, method=4)
            made[name] = city
    names = sorted(made)
    (ROOT / 'src/data/townArt.ts').write_text(
        "// GÉNÉRÉ par docs/villes/planches.py : ne pas modifier à la main. Villes qui ont leur dessin dans public/villes-dessins/ (« Illustration », jamais une photo).\n"
        f"export const TOWN_ART: ReadonlySet<string> = new Set('{' '.join(names)}'.split(' '));\n", encoding='utf-8')
    size = sum(p.stat().st_size for p in out.glob('*.webp'))
    print(len(names), 'dessins,', size // 1_000_000, 'Mo ; planches à refaire :', wrong)


if __name__ == '__main__':
    if sys.argv[1] == 'couper':
        cut(sys.argv[2])
    elif sys.argv[1] == 'ajouter':
        append()
    else:
        instructions()
