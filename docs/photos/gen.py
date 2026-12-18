#!/usr/bin/env python3
"""
Choisit la photo de chaque lieu du catalogue BagaGang sur Wikimedia Commons et écrit
src/data/placePhotos.ts (fichier GÉNÉRÉ) et docs/photos/verified.json (le relevé, pour relecture).

Règles (aucune photo « à peu près ») :
  1. On cherche les articles Wikipédia (fr puis en) à moins de 800 m des coordonnées du lieu.
  2. On garde seulement un article dont le titre correspond au nom du lieu (mêmes mots importants).
  3. La photo est l'image principale de cet article (libre seulement), lue sur Wikipédia.
  4. Auteur et licence sont relevés sur Commons ; licence libre obligatoire (CC, domaine public…).
  5. Sinon (petits commerces, restaurants…) : photo de Commons PRISE SUR PLACE (position GPS à moins de 150 m)
     dont le nom de fichier contient tous les mots propres au lieu (« Roscioli », pas « trattoria » ni « Rome »).
  6. Restaurant, café ou bar toujours sans photo : ILLUSTRATION de ce qu'on y sert (DISHES, ILLUSTRATED),
     marquée `illustration` et annoncée comme telle dans l'app.
Tout est relu à la main (REJECTED, REJECTED_FILES, MANUAL_FILES). Un lieu sans correspondance sûre garde son icône dans l'app.

Usage : python3 -I docs/photos/gen.py        (depuis la racine du projet ; demande Internet)
Wikipédia limite les demandes : le script attend entre deux (et plus longtemps si on le lui demande).
PHOTOS_CACHE=<dossier> garde les réponses pour reprendre après un arrêt.
"""
import hashlib
import json
import os
import math
import re
import sys
import time
import unicodedata
import urllib.parse
import urllib.request
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
CATALOG = [ROOT / 'src/data/catalog/rome.ts', ROOT / 'src/data/catalog/cities.ts']
OUT_TS = ROOT / 'src/data/placePhotos.ts'
OUT_JSON = ROOT / 'docs/photos/verified.json'
UA = 'BagaGang-catalog-photos/1.0 (offline build script)'
WIDTH = 640
RADIUS_M = 800
SHOP_RADIUS_M = 150  # 2e essai (petits commerces, restaurants) : photo prise sur place
# Relu à la main (18 décembre 2026) : l'article trouvé parle d'AUTRE CHOSE que le lieu (photo trompeuse).
REJECTED = {
    'rome-testaccio-market': 'photo de la pyramide Cestius, pas du marché',
    'rome-armando': 'photo du Panthéon, pas du restaurant',
    'rome-felice': 'photo du quartier, pas du restaurant',
    'rome-trapizzino': 'photo de la pyramide Cestius, pas de la boutique',
    'rome-forno-campo': 'photo de la place, pas de la boulangerie',
    'rome-fatamorgana': 'photo du quartier, pas du glacier',
    'lis-pasteis-belem': 'photo de la tour de Belém, pas de la pâtisserie',
    'lon-westminster': 'photo de la station de métro',
    'lon-dishoom': 'photo d’un autre restaurant de la chaîne',
    'bcn-bunkers': 'photo d’une autre colline',
    'lis-gulbenkian': 'logo du musée, pas une photo',
}

# 2e essai, relu à la main : la photo montre autre chose que le lieu.
REJECTED_FILES = {
    'rome-forno-campo': 'fontaine de la place, pas la boulangerie',
    'rome-trionfale': 'rue voisine, pas le marché',
}

# Vraie photo du lieu trouvée dans sa catégorie Commons (relue à la main).
# Vraie photo du lieu choisie dans sa catégorie Commons ou sur sa page Wikipédia, REGARDÉE avant d'être gardée
# (18 décembre 2026) : l'article trouvé automatiquement n'avait qu'un logo, un plan, ou un autre nom.
MANUAL_FILES = {
    'rome-sant-eustachio': "Roma - Caffè Sant'Eustachio.jpg",
    'rome-vittoriano': 'Vittoriano Altare della Patria 2013-09-16.jpg',
    'rome-circus-maximus': 'CircusMaximusSO.jpg',
    'rome-bocca-verita': 'Bocca-della-Verita(js).jpg',
    'rome-appia': 'Appian Way, Rome (6681676803).jpg',
    'rome-appia-bike': 'Bike ride along the Appian Way (6061490679).jpg',
    'rome-catacombs-callixtus': 'Rom, Calixtus-Katakombe, Eingangstor zum Park der Katakombe.jpg',
    'rome-vatican-museums': 'Musei Vaticani Cortile della Pinacoteca Roma.jpg',
    'rome-maxxi': 'MAXXI - inaugurazione nel novembre 2009.jpg',
    'rome-ara-pacis': 'Ara Pacis (SW).jpg',
    'rome-san-paolo': 'StPaul.jpg',
    'rome-pincio': 'Terrazza del Pincio (46397854832).jpg',
    'rome-bioparco': 'Laghetto bioparco con fenicotteri.JPG',
    'rome-gianicolo': 'Janiculum.jpg',
    'rome-via-del-corso': 'Via del Corso (52501354470).jpg',
    'rome-ostia-beach': 'Ostia.jpg',
    'lis-castelo': 'Castelo de S. Jorge - panoramio.jpg',
    'lis-oceanario': '2025-03-26 11-28-46 PT Lisbon JHe So (55120771046).jpg',
    'lon-sky-garden': 'The Sky Garden.jpg',
    'lon-natural-history': 'Natural History Museum London South Facade 2020 01.jpg',
    'ams-van-gogh': 'Amsterdam - Van Gogh Museum 03.jpg',
    'ams-anne-frank': 'Amsterdam (NL), Anne-Frank-Huis -- 2015 -- 7185.jpg',
    'ams-canals': 'Tour boat on the Herengracht.jpg',
    'ams-albert-cuyp': 'Albert Cuypmarkt.jpg',
    'ny-moma': 'MoMa NY USA 1.jpg',
    'ny-top-rock': 'Top of the Rock (Unsplash).jpg',
    'ny-brooklyn-bridge': 'Brooklyn Bridge Postdlf.jpg',
    'ny-911': '911 Memorial plaza in New York City December 2012.jpg',
}

# Restaurants, cafés, bars SANS photo d'eux : ILLUSTRATION de ce qu'on y sert, annoncée comme telle dans l'app.
# Chaque photo a été regardée (bon plat, bonne qualité). Jamais pour un monument ; un marché sans photo de lui
# montre les étals d'un autre marché de la ville, toujours annoncé « Illustration ».
DISHES = {
    'cacio e pepe': 'Cacio e pepe at trattoria in Rome.jpg',
    'pizza': 'Margherita Originale.JPG',
    'pizza al taglio': 'Pizzarium pizza slices.jpg',
    'supplì': 'Supplì in Rome.jpg',
    'trapizzino': 'Trapizzino - Pollo alla Cacciatora.jpg',
    'glace italienne': 'Baci and mandarin gelato, Bergamo.jpg',
    'café expresso': 'Espresso Coffee 01.jpg',
    'maritozzo': 'Freshly baked Roman maritozzo.jpg',
    'spritz': 'Spritz in La Spezia.jpg',
    'tapas': 'Albóndigas (Tapas).jpg',
    'viennoiserie': 'Pain aux raisins 02.jpg',
    'tarte aux pommes': 'Appeltaart Amsterdam.jpg',
    'pizza new-yorkaise': 'Slices of thin-crust New York style pizza.jpg',
    'marché romain': 'Roma-marcatocampodeifiori.jpg',
}
ILLUSTRATED = {
    **{pid: 'cacio e pepe' for pid in (
        'rome-roscioli', 'rome-armando', 'rome-da-enzo', 'rome-felice', 'rome-flavio', 'rome-trattoria-monti',
        'rome-da-teo', 'rome-fortunata', 'rome-da-cesare')},
    'rome-da-remo': 'pizza', 'rome-ai-marmi': 'pizza',
    'rome-pizzarium': 'pizza al taglio', 'rome-forno-roscioli': 'pizza al taglio', 'rome-forno-campo': 'pizza al taglio',
    'rome-supplizio': 'supplì', 'rome-trapizzino': 'trapizzino', 'rome-fatamorgana': 'glace italienne',
    'rome-tazza-oro': 'café expresso', 'rome-regoli': 'maritozzo',
    'rome-freni-frizioni': 'spritz', 'rome-bar-del-fico': 'spritz',
    'bcn-cal-pep': 'tapas', 'paris-du-pain': 'viennoiserie', 'ams-winkel43': 'tarte aux pommes',
    'ny-joes-pizza': 'pizza new-yorkaise',
    'rome-testaccio-market': 'marché romain', 'rome-trionfale': 'marché romain',
}

PLACE_RE = re.compile(r"^\s*[a-z]+\('([a-z0-9-]+)',\s*'((?:[^'\\]|\\.)*)',\s*'[a-zA-Z]+',\s*\[[^\]]*\],\s*(-?\d+(?:\.\d+)?),\s*(-?\d+(?:\.\d+)?),", re.M)

STOP = {
    'le', 'la', 'les', 'l', 'de', 'du', 'des', 'd', 'the', 'of', 'and', 'et', 'a', 'à', 'en', 'el', 'il', 'di', 'del', 'della',
    'do', 'da', 'dos', 'das', 'de', 'van', 'het', 'museum', 'musee', 'museo', 'museu', 'museo', 'st', 'saint', 'sainte',
}
FREE = ('cc by', 'cc-by', 'cc0', 'public domain', 'pd', 'gfdl', 'fal', 'attribution')


def norm(text):
    text = unicodedata.normalize('NFKD', text).encode('ascii', 'ignore').decode().lower()
    text = re.sub(r"[’'`]", ' ', text)
    text = re.sub(r'\([^)]*\)', ' ', text)
    return re.sub(r'[^a-z0-9]+', ' ', text).strip()


def words(text):
    return {w for w in norm(text).split() if w not in STOP and len(w) >= 3}


def matches(name, title):
    a, b = norm(name), norm(title)
    if a == b:
        return 3
    wa, wb = words(name), words(title)
    if not wa or not wb:
        return 0
    if wa == wb:
        return 2
    # Tous les mots importants du plus court se retrouvent dans l'autre (« Panthéon » / « Panthéon de Rome »).
    small, big = (wa, wb) if len(wa) <= len(wb) else (wb, wa)
    if small <= big and max(len(w) for w in small) >= 5:
        return 1
    return 0


LAST = [0.0]
PAUSE_S = 6
CACHE = Path(os.environ['PHOTOS_CACHE']) if os.environ.get('PHOTOS_CACHE') else None  # reprise après arrêt


def get(url, params):
    """Requête lente et polie : une toutes les 6 s ; « trop de demandes » (429) = longue pause."""
    query = urllib.parse.urlencode({**params, 'format': 'json', 'formatversion': '2'})
    request = urllib.request.Request(f'{url}?{query}', headers={'User-Agent': UA})
    kept = CACHE / (hashlib.sha256(f'{url}?{query}'.encode()).hexdigest() + '.json') if CACHE else None
    if kept and kept.exists():
        return json.loads(kept.read_text())
    for attempt in range(20):
        wait = LAST[0] + PAUSE_S - time.time()
        if wait > 0:
            time.sleep(wait)
        LAST[0] = time.time()
        try:
            with urllib.request.urlopen(request, timeout=30) as response:
                data = json.load(response)
            if kept:
                kept.write_text(json.dumps(data))
            return data
        except urllib.error.HTTPError as error:
            if error.code != 429 or attempt == 19:
                raise
            pause = error.headers.get('retry-after', '')
            print(f'  (pause : trop de demandes, {pause or 60} s)', file=sys.stderr)
            time.sleep(min(int(pause) + 1, 120) if pause.isdigit() else 60)
        except Exception:
            if attempt == 19:
                raise
            time.sleep(5)
    return {}


def nearby(lang, lat, lon):
    """Articles à moins de RADIUS_M, avec leur distance et le nom de leur image libre (une seule requête)."""
    data = get(f'https://{lang}.wikipedia.org/w/api.php', {
        'action': 'query', 'generator': 'geosearch', 'ggscoord': f'{lat}|{lon}', 'ggsradius': RADIUS_M, 'ggslimit': 50,
        'prop': 'pageimages|coordinates|pageprops', 'piprop': 'name', 'pilicense': 'free', 'pilimit': 50,
        'codistancefrompoint': f'{lat}|{lon}', 'colimit': 50, 'ppprop': 'wikibase_item',
    })
    hits = []
    for page in data.get('query', {}).get('pages', []):
        coords = page.get('coordinates') or []
        if not coords:
            continue
        hits.append({
            'title': page['title'], 'dist': coords[0].get('dist', 10**6), 'image': page.get('pageimage'),
            'wikidata': (page.get('pageprops') or {}).get('wikibase_item'),
        })
    return hits


GENERIC = {
    'antico', 'antica', 'forno', 'trattoria', 'pizzeria', 'pizza', 'bar', 'cafe', 'caffe', 'market', 'mercato', 'mercat',
    'restaurant', 'ristorante', 'gelateria', 'osteria', 'pasticceria', 'bakery', 'marche', 'mercado', 'shop', 'boutique',
    'quartier', 'parc', 'park', 'jardin', 'garden', 'rome', 'roma', 'paris', 'barcelona', 'lisboa', 'london', 'amsterdam',
    'york', 'new', 'brooklyn', 'manhattan', 'trastevere', 'testaccio', 'monti', 'covent', 'balade', 'soir', 'casa',
}


def commons_nearby(lat, lon):
    """Photos de Commons prises à moins de SHOP_RADIUS_M du lieu (position GPS de la photo)."""
    data = get('https://commons.wikimedia.org/w/api.php', {
        'action': 'query', 'list': 'geosearch', 'gscoord': f'{lat}|{lon}', 'gsradius': SHOP_RADIUS_M,
        'gsnamespace': 6, 'gslimit': 500,
    })
    return [(hit['title'].split(':', 1)[1], hit.get('dist', 10**6)) for hit in data.get('query', {}).get('geosearch', [])]


def shop_file(name, files):
    """Fichier dont le nom contient TOUS les mots propres au lieu (pas « trattoria », « Rome »…) ; le plus proche."""
    own = {w for w in words(name) if w not in GENERIC}
    if not own or max(len(w) for w in own) < 5:
        return None
    best = None
    for title, dist in files:
        if not title.lower().endswith(('.jpg', '.jpeg')):
            continue
        if own <= words(title.rsplit('.', 1)[0]) and (best is None or dist < best[1]):
            best = (title, dist)
    return best


def plain(html):
    text = re.sub(r'<[^>]*>', ' ', html or '')
    text = text.replace('&nbsp;', ' ').replace('&amp;', '&').replace('&quot;', '"')
    text = re.sub(r'&#\d+;|&[a-z]+;', ' ', text)
    return re.sub(r'\s+', ' ', text).strip()


def normalize_url(url):
    bare = re.split(r'[?#]', url)[0]
    return 'https://upload.wikimedia.org/' + bare[len('https://thumb.wikimedia.org/'):] if bare.startswith('https://thumb.wikimedia.org/') else bare


def commons_batch(files):
    """Image réduite, auteur et licence de plusieurs fichiers Commons (40 par requête)."""
    out = {}
    for i in range(0, len(files), 40):
        chunk = files[i:i + 40]
        data = get('https://commons.wikimedia.org/w/api.php', {
            'action': 'query', 'prop': 'imageinfo', 'iiprop': 'url|size|extmetadata', 'iiurlwidth': WIDTH,
            'titles': '|'.join(f'File:{f}' for f in chunk),
        })
        query = data.get('query', {})
        names = {n['to']: n['from'] for n in query.get('normalized', [])}
        for page in query.get('pages', []):
            if page.get('missing') or not page.get('imageinfo'):
                continue
            info = page['imageinfo'][0]
            meta = info.get('extmetadata', {})
            author = plain(meta.get('Artist', {}).get('value', '')) or plain(meta.get('Credit', {}).get('value', ''))
            license_ = plain(meta.get('LicenseShortName', {}).get('value', '')) or plain(meta.get('UsageTerms', {}).get('value', ''))
            low = license_.lower()
            if not author or not license_ or not (low.startswith(FREE) or 'public domain' in low):
                continue
            url, page_url = normalize_url(info.get('thumburl', '')), info.get('descriptionurl', '')
            if not url.startswith('https://upload.wikimedia.org/') or not page_url.startswith('https://commons.wikimedia.org/'):
                continue
            shorten = lambda t: t if len(t) <= 80 else t[:79].rstrip() + '…'
            title = names.get(page['title'], page['title'])
            key = title.split(':', 1)[1].replace('_', ' ')
            out[key] = {
                'url': url, 'width': info.get('thumbwidth'), 'height': info.get('thumbheight'),
                'author': shorten(author), 'license': shorten(license_), 'pageUrl': page_url,
            }
    return out


def main():
    places = []
    for path in CATALOG:
        for match in PLACE_RE.finditer(path.read_text(encoding='utf-8')):
            pid, name, lat, lon = match.group(1), match.group(2).replace("\\'", "'"), float(match.group(3)), float(match.group(4))
            places.append((pid, name, lat, lon))
    print(f'{len(places)} lieux dans le catalogue', file=sys.stderr)

    found, report, wanted = {}, [], {}
    for pid, name, lat, lon in places:
        best = None
        for lang in ('fr', 'en'):
            for hit in nearby(lang, lat, lon):
                score = matches(name, hit['title'])
                if score and hit['image'] and (best is None or (score, -hit['dist']) > (best[0], -best[2]['dist'])):
                    best = (score, lang, hit)
            if best and best[0] >= 2:
                break
        entry = {'id': pid, 'name': name}
        if best and not best[2]['image'].lower().endswith(('.jpg', '.jpeg')):
            entry['rejected'] = 'pas une photo (logo, blason ou plan)'
            best = None
        if best and pid in REJECTED:
            entry['rejected'] = REJECTED[pid]
            best = None
        if pid in MANUAL_FILES:
            best = None
            entry.update({'commonsFile': MANUAL_FILES[pid], 'reviewed': True, 'file': MANUAL_FILES[pid]})
            wanted[pid] = entry['file']
        if best:
            score, lang, hit = best
            entry.update({'article': f"{lang}:{hit['title']}", 'score': score, 'distanceM': round(hit['dist']),
                          'wikidata': hit['wikidata'], 'file': hit['image'].replace('_', ' ')})
            wanted[pid] = entry['file']
        elif pid not in REJECTED_FILES and pid not in MANUAL_FILES:
            shot = shop_file(name, commons_nearby(lat, lon))
            if shot:
                entry.update({'commonsFile': shot[0], 'distanceM': round(shot[1]), 'file': shot[0].replace('_', ' ')})
                wanted[pid] = entry['file']
        report.append(entry)
        print(f"{pid:32} {entry.get('article') or entry.get('commonsFile', '--')}  [{entry.get('score', '')}]", file=sys.stderr)

    photos = commons_batch(sorted(set(wanted.values()) | set(DISHES.values())))
    for entry in report:
        photo = photos.get(entry.get('file', ''))
        if photo:
            found[entry['id']] = photo
            entry['photo'] = photo
        elif entry['id'] in ILLUSTRATED:
            dish = ILLUSTRATED[entry['id']]
            photo = photos.get(DISHES[dish])
            if photo:
                found[entry['id']] = {**photo, 'illustration': dish}
                entry['illustration'] = found[entry['id']]

    OUT_JSON.write_text(json.dumps({'date': time.strftime('%Y-%m-%d'), 'places': report}, ensure_ascii=False, indent=1) + '\n', encoding='utf-8')
    lines = [
        '/**',
        ' * FICHIER GÉNÉRÉ par `docs/photos/gen.py` — ne pas l\'éditer à la main.',
        ' * Photos des lieux du catalogue (Wikimedia Commons : image de l\'article Wikipédia du lieu ou photo prise sur place,',
        ' * auteur et licence relevés sur Commons). Un lieu absent garde son icône.',
        ' */',
        "import type { PlacePhoto } from '@/domain/placePhotos';",
        '',
        f"export const PLACE_PHOTOS_DATE = '{time.strftime('%Y-%m-%d')}';",
        '',
        'export const PLACE_PHOTOS: Readonly<Record<string, PlacePhoto>> = {',
    ]
    for pid in sorted(found):
        lines.append(f'  {json.dumps(pid)}: {json.dumps(found[pid], ensure_ascii=False)},')
    lines.append('};')
    OUT_TS.write_text('\n'.join(lines) + '\n', encoding='utf-8')
    print(f'{len(found)}/{len(places)} lieux avec photo', file=sys.stderr)


if __name__ == '__main__':
    main()
