#!/usr/bin/env python3
"""
Photos des lieux gardés par gen.py : fichier, auteur et licence, lus sur Wikimedia Commons (50 par demande).
    MONDE_CACHE=… python3 -Iu docs/tops/photos.py      → $MONDE_CACHE/photos.json (relançable)
Photo = celle de la fiche Wikidata, sinon l'image libre en tête de l'article Wikipédia (fr, puis en).
Sans auteur ou sans licence libre, pas de photo. Lancer gen.py avant (choisit les lieux) et après (range les photos).
"""
import hashlib
import html
import json
import os
import re
import sys
import time
import urllib.error
import urllib.parse
import urllib.request
from pathlib import Path

CACHE = Path(os.environ.get('MONDE_CACHE', '/tmp/monde-cache'))
FREE = re.compile(r'^(cc[ -]by(?!-?n[cd])|cc[ -]?0|cc-by|public domain|domaine public|pd\b|gfdl|fal\b|attribution)', re.I)
# Images d'article qui ne montrent pas le lieu.
NOT_PHOTO = re.compile(r'logo|locator|location|\bmap\b|carte|karte|mapa|flag|drapeau|coat.?of|blason|wappen|escudo|icon|\bplan\b|diagram', re.I)


def call(host, params):
    body = urllib.parse.urlencode({'action': 'query', 'format': 'json', 'formatversion': 2, 'maxlag': 5, **params}).encode()
    saved = CACHE / ('p' + hashlib.sha1(host.encode() + body).hexdigest() + '.json')
    if saved.exists():
        return json.loads(saved.read_text(encoding='utf-8'))
    for _ in range(12):
        try:
            request = urllib.request.Request(f'https://{host}/w/api.php', data=body, headers={'User-Agent': 'catalog-builder/1.0'})
            with urllib.request.urlopen(request, timeout=60) as answer:
                data = json.load(answer)
            if 'error' not in data:
                saved.write_text(json.dumps(data, ensure_ascii=False), encoding='utf-8')
                time.sleep(0.5)
                return data
            wait = 6
        except urllib.error.HTTPError as error:
            wait = int(error.headers.get('Retry-After') or 20)
        except (urllib.error.URLError, TimeoutError, json.JSONDecodeError):
            wait = 10
        print('  attente', wait, 's', flush=True)
        time.sleep(wait + 1)
    raise SystemExit('trop d\'attente : relancer plus tard, rien n\'est perdu')


def follow(query, title):
    for step in ('normalized', 'redirects'):
        title = next((r['to'] for r in query.get(step, []) if r['from'] == title), title)
    return title


def text(value):
    value = re.sub(r'<style.*?</style>|<[^>]*>', ' ', value or '', flags=re.S)
    return re.sub(r'\s+', ' ', html.unescape(value)).strip()


def groups(values, size=50):
    values = sorted(values)
    for start in range(0, len(values), size):
        yield values[start:start + size]


def article_images(places, lang):
    """Image libre en tête de l'article de chaque lieu, dans cette langue."""
    titles = {}
    for q, place in places.items():
        if place.get(lang):
            titles.setdefault(place[lang], []).append(q)
    files = {}
    for group in groups(titles):
        query = call(f'{lang}.wikipedia.org', {'prop': 'pageimages', 'piprop': 'name', 'pilicense': 'free', 'pilimit': 50, 'redirects': 1, 'titles': '|'.join(group)}).get('query', {})
        images = {p['title']: p.get('pageimage') for p in query.get('pages', [])}
        for title in group:
            image = images.get(follow(query, title))
            if image and not NOT_PHOTO.search(image):
                files.update(dict.fromkeys(titles[title], image.replace('_', ' ')))
    return files


def credits(files):
    """Nom exact, dossier, auteur, licence et taille des fichiers montrables."""
    found = {}
    todo = list(groups({f for f in files if re.search(r'\.(jpe?g|png)$', f, re.I) and '|' not in f}))
    for number, group in enumerate(todo, 1):
        query = call('commons.wikimedia.org', {'prop': 'imageinfo', 'iiprop': 'size|extmetadata', 'iiextmetadatafilter': 'Artist|LicenseShortName|Attribution', 'redirects': 1,
                                              'titles': '|'.join('File:' + f for f in group)}).get('query', {})
        pages = {p['title']: p for p in query.get('pages', [])}
        for name in group:
            page = pages.get(follow(query, 'File:' + name))
            info = (page or {}).get('imageinfo', [None])[0]
            if not info:
                continue
            meta = info.get('extmetadata') or {}
            author, licence = text(meta.get('Artist', {}).get('value')), text(meta.get('LicenseShortName', {}).get('value'))
            author = author or text(meta.get('Attribution', {}).get('value'))
            real = page['title'].split(':', 1)[1]
            # Nom trop long : Wikimedia range sa vignette autrement.
            if not author or not FREE.match(licence) or info['width'] <= 500 or not 0.1 < info['height'] / info['width'] < 4 or len(real.encode()) > 150:
                continue
            width = 960 if info['width'] > 960 else 500
            author = author if len(author) <= 60 else author[:59].rstrip() + '…'
            found[name] = [real, hashlib.md5(real.replace(' ', '_').encode()).hexdigest()[:2], author, licence, width, round(info['height'] * width / info['width'])]
        if number % 25 == 0:
            print(number, '/', len(todo), len(found), flush=True)
    return found


def main(source='a-photographier.json', target='photos.json'):
    places = json.loads((CACHE / source).read_text(encoding='utf-8'))  # {lieu: {image?, fr?, en?}}
    # Photos déjà trouvées : gardées. Pour tout relire, effacer d'abord le fichier de sortie.
    out = json.loads((CACHE / target).read_text(encoding='utf-8')) if (CACHE / target).exists() else {}
    # La photo de la fiche d'abord ; si elle manque ou ne peut pas être créditée, celle de l'article français, puis anglais.
    for step in ('image', 'fr', 'en'):
        left = {q: p for q, p in places.items() if q not in out and p.get(step)}
        files = {q: p['image'] for q, p in left.items()} if step == 'image' else article_images(left, step)
        found = credits(files.values())
        out.update({q: found[f] for q, f in files.items() if f in found})
        print(step, len(out), 'photos créditées pour', len(places), 'lieux', flush=True)
    (CACHE / target).write_text(json.dumps(out, ensure_ascii=False), encoding='utf-8')


if __name__ == '__main__':
    main(*sys.argv[1:])
