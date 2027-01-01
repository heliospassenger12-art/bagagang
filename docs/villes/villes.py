#!/usr/bin/env python3
"""
Toutes les villes que l'app reconnaît pendant la saisie, hors réseau de tiers : public/villes/<deux lettres>.json + src/data/townCountries.ts.
Sources : communes de France (découpage administratif d'Etalab, Licence Ouverte ; INSEE), villes du monde (GeoNames, CC BY 4.0 ; geonames.py),
points des communes et noms français (Wikidata, CC0).
    VILLES_CACHE=… python3 -Iu docs/villes/villes.py
Attend dans le dossier de travail : communes.json, departements.json, pays.json, et les fichiers de geonames.py (voir README.md).
"""
import importlib.util
import json
import math
import re
import shutil
import unicodedata
from collections import defaultdict
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path

HERE = Path(__file__).resolve().parent
ROOT = HERE.parent.parent
spec = importlib.util.spec_from_file_location('lieux', HERE / 'lieux.py')
lieux = importlib.util.module_from_spec(spec)
spec.loader.exec_module(lieux)
CACHE, ask, short = lieux.CACHE, lieux.ask, lieux.short
read = lambda name: json.loads((CACHE / name).read_text(encoding='utf-8'))
# Départements d'outre-mer : code du pays chez GeoNames, et fuseau.
OUTRE_MER = {'971': ('GP', 'America/Guadeloupe'), '972': ('MQ', 'America/Martinique'), '973': ('GF', 'America/Cayenne'), '974': ('RE', 'Indian/Reunion'), '976': ('YT', 'Indian/Mayotte')}
# Le nom d'un découpage, pas celui de la ville.
AREA = re.compile(r'^(la ville|ville|village|hameau|commune|département|zone urbaine|ancien établissement|région|district|sous-district|municipalité|arrondissement|aire|canton|province|agglomération|comté|paroisse) ', re.I)
# Relus à la main.
FIXED = {'4013708': 'Ciudad Juárez', '361320': 'Fayoum', '2778067': 'Graz', '202905': 'Gisenyi'}
# Une circonscription n'est pas une ville : « dème de Lárissa » se dit « Lárissa », et disparaît si Lárissa est déjà là.
CIRCLE = re.compile(r"^(?:le |la )?(?:dème|ville-préfecture|préfecture|bourg|district) (?:de |des |du |d['’])", re.I)
# Centre relu à la main quand GeoNames pose la ville loin de ce qu'on y visite : le point Wikidata d'un lieu central (`centres.json`).
CENTRES = json.loads((Path(__file__).resolve().parent / 'centres.json').read_text(encoding='utf-8'))
ARTICLE = re.compile(r'^(le|la|les|l|los|las|el|the) ')


def norm(text):
    """La même règle que `normalizeDestination` (src/domain/destinations.ts)."""
    text = ''.join(c for c in unicodedata.normalize('NFD', text) if not '\u0300' <= c <= '\u036f').lower()
    return re.sub(r'\s+', ' ', re.sub(r"[’'`\-_.()]", ' ', text)).strip()


# Lettres qu'un clavier français n'a pas et que `norm` garde : « Kuşadası » se cherche « Kusadasi », « Łódź » « Lodz ».
PLAIN = str.maketrans({'ı': 'i', 'ł': 'l', 'Ł': 'L', 'ø': 'o', 'Ø': 'O', 'đ': 'd', 'Đ': 'D', 'ð': 'd', 'þ': 'th', 'Þ': 'Th', 'ß': 'ss', 'æ': 'ae', 'Æ': 'Ae', 'ə': 'e', 'Ə': 'E', 'ħ': 'h', 'Ħ': 'H'})


def typed(text, alias):
    """Le même nom écrit sans ces lettres, s'il n'est pas déjà parmi les autres noms."""
    simple = re.sub(r' \(.*\)$', '', text).translate(PLAIN)
    return [simple] if norm(simple) != norm(re.sub(r' \(.*\)$', '', text)) and norm(simple) not in map(norm, alias) else []


def shard(name):
    """Les deux premières lettres ou chiffres ; un caractère que l'on ne sait pas mettre dans une adresse devient « _ »."""
    return ''.join(c if re.match('[a-z0-9]', c) else '_' for c in norm(name)[:2])


def km(a, b):
    return math.hypot((a[0] - b[0]) * 111, (a[1] - b[1]) * 111 * math.cos(math.radians(a[0])))


def france():
    points = {}
    for r in ask('SELECT ?c ?p ?n WHERE { ?i wdt:P374 ?c ; wdt:P625 ?p ; wikibase:sitelinks ?n }'):
        if r['p'].startswith('Point('):
            lon, lat = map(float, r['p'][6:-1].split())
            if r['c'] not in points or int(r['n']) > points[r['c']][2]:
                points[r['c']] = (lat, lon, int(r['n']))
    names = {d['code']: d['nom'] for d in read('departements.json')}
    out, missing = [], []
    for c in read('communes.json'):
        if c['type'] != 'commune-actuelle':
            continue
        point = points.get(c['code'])
        if not point:
            missing.append(c['nom'])
            continue
        out.append({'name': c['nom'], 'c': 'FR', 'r': names.get(c['departement'], ''), 'lat': point[0], 'lon': point[1], 'pop': c.get('population', 0), 'code': c['code'], 'zone': OUTRE_MER.get(c['departement'], ('', ''))[1], 'alias': []})
    print(len(out), 'communes de France,', len(missing), 'sans point :', missing[:12], flush=True)
    return out


def world():
    rows = [r for r in read('geonames.json') if r[2] != 'FR' and r[2] not in {code for code, _ in OUTRE_MER.values()} and r[7] != 'PPLX']
    path = CACHE / 'noms-wikidata.json'
    labels = json.loads(path.read_text(encoding='utf-8')) if path.exists() else {}
    big = [r for r in rows if str(r[0]) not in labels and (r[4] >= 8000 or r[7] in ('PPLA', 'PPLC'))]
    french_names = read('francais.json')
    def names(chunk):
        return ask("""SELECT ?g ?p ?fr ?en ?own ?n WHERE { VALUES ?g { %s } ?i wdt:P1566 ?g ; wdt:P625 ?p ; wikibase:sitelinks ?n .
          OPTIONAL { ?i rdfs:label ?fr . FILTER(LANG(?fr) = "fr") } OPTIONAL { ?i rdfs:label ?en . FILTER(LANG(?en) = "en") } OPTIONAL { ?i wdt:P1705 ?own } }""" % ' '.join(f'"{r[0]}"' for r in chunk)) or []
    chunks = [big[i:i + 300] for i in range(0, len(big), 300)]
    with ThreadPoolExecutor(2) as pool:
        for number, found in enumerate(pool.map(names, chunks), 1):
            for r in chunks[number - 1]:
                labels.setdefault(str(r[0]), [])
            for r in found:
                labels[r['g']].append(r)
            if number % 25 == 0 or number == len(chunks):
                print(number, '/', len(chunks), 'noms français', flush=True)
                path.write_text(json.dumps(labels, ensure_ascii=False), encoding='utf-8')
    states = read('etats.json') if (CACHE / 'etats.json').exists() else {}
    out = []
    for gid, name, country, admin, pop, lat, lon, _ in rows:
        french, less, alias = None, None, set()
        for r in labels.get(str(gid), []):
            if not r['p'].startswith('Point('):
                continue
            plon, plat = map(float, r['p'][6:-1].split())
            if km((lat, lon), (plat, plon)) > 40:
                continue
            clean = lambda text: re.sub(r'\s*\(.*\)$', '', text or '')
            # Une fiche que presque personne ne cite est souvent celle d'autre chose (« Lucentum » pour Alicante).
            if int(r['n']) >= 16 and not AREA.match(r.get('fr') or ''):
                french = french or clean(r.get('fr'))
            else:
                less = less or clean(r.get('fr'))
            alias |= {clean(r.get('en')), clean(r.get('own'))}
        told = french_names.get(str(gid))
        told = None if told and AREA.match(told) else told
        french = FIXED.get(str(gid)) or french or told or less
        # Un nom français écrit dans un autre alphabet, ou très long, n'aide personne.
        shown = french if french and len(french) <= 40 and re.search('[A-Za-z]', french) and not AREA.match(french) else name
        alias |= {name, told}
        out.append({'name': shown, 'c': country, 'r': states.get(f'{country}-{admin}', ''), 'lat': lat, 'lon': lon, 'pop': pop, 'code': gid,
                    'alias': sorted({a for a in alias if a and len(a) <= 40 and norm(a) != norm(shown) and re.search('[A-Za-z]', a)})[:3]})
    print(len(out), 'villes hors de France', flush=True)
    return out


def others(countries):
    """Celles que GeoNames n'a pas (monde/autres.py). Elles ne prennent jamais le nom d'une ville déjà là : un voyage enregistré garde sa ville."""
    path = CACHE / 'autres.json'
    for code, names, country, region, pop, lat, lon, zone in json.loads(path.read_text(encoding='utf-8')) if path.exists() else []:
        if country in countries:
            yield {'name': names[0], 'c': country, 'r': region, 'lat': lat, 'lon': lon, 'pop': pop, 'code': code, 'late': True, 'zone': zone or countries[country][1],
                   'alias': [a for a in names[1:] if norm(a) != norm(names[0])][:3]}


def famous(kept):
    """celebres.json, tenu à la main : lieux de vacances que GeoNames range ailleurs, autres noms, et la ville à laquelle on pense d'abord (« * »)."""
    told = json.loads((HERE / 'celebres.json').read_text(encoding='utf-8'))
    there = {f"{t['text']}|{t['c']}": t for t in kept}
    for code, (text, country, region, lat, lon, pop, zone, *alias) in told['villes'].items():
        if f'{text}|{country}' in there:
            raise SystemExit(f'déjà là : {text}')
        there[f'{text}|{country}'] = {'text': text, 'name': text, 'c': country, 'r': region, 'lat': lat, 'lon': lon, 'pop': pop, 'code': code, 'zone': zone, 'alias': alias}
        kept.append(there[f'{text}|{country}'])
    for place, alias in told['noms'].items():
        there[place]['alias'] = [*there[place]['alias'], *(a for a in alias if a not in there[place]['alias'])]
    for place in told['premieres']:
        there[place]['first'] = True


def main():
    zones = read('fuseaux.json')
    countries = read('pays.json')
    towns = france() + [t for t in world() if t['c'] in countries] + list(others(countries))
    there = {(norm(t['name']), t['c']) for t in towns}
    for t in towns:
        short = CIRCLE.sub('', t['name'])
        if short != t['name']:
            t['gone'] = (norm(short), t['c']) in there
            t['name'] = short[:1].upper() + short[1:]
            t['alias'] = [a for a in t['alias'] if norm(a) != norm(short)]
        if f"{t['name']}|{t['c']}" in CENTRES and t['pop'] >= 100000:
            t['lat'], t['lon'] = CENTRES[f"{t['name']}|{t['c']}"][:2]
    towns = [t for t in towns if not t.get('gone')]
    # Le texte gardé dans le voyage doit désigner UNE ville : la plus peuplée garde son nom seul, les autres le complètent.
    same = defaultdict(list)
    for t in towns:
        same[norm(t['name'])].append(t)
    kept, dropped = [], 0
    for group in same.values():
        group.sort(key=lambda t: (t.get('late', False), -t['pop'], t['c'], t['r'], str(t['code'])))
        seen = set()
        for index, t in enumerate(group):
            text = t['name'] if index == 0 else f"{t['name']} ({t['r'] or countries[t['c']][0]})"
            if norm(text) in seen:
                dropped += 1
                continue
            seen.add(norm(text))
            t['text'] = text
            kept.append(t)
    famous(kept)
    for t in kept:
        t['alias'] = [*t['alias'], *typed(t['text'], t['alias'])]
    files = defaultdict(list)
    for t in kept:
        zone = t.get('zone') or (zones.get(str(t['code'])) if t['c'] != 'FR' else None) or countries[t['c']][1]
        row = [t['text'], t['c'], t['r'], round(t['lat'], 3), round(t['lon'], 3), t['pop'], '' if zone == countries[t['c']][1] else zone, *t['alias'], *(['*'] if t.get('first') else [])]
        for key in {shard(name) for name in [t['text'], *t['alias']] for name in (name, ARTICLE.sub('', norm(name)))}:
            files[key].append(row)
    out = ROOT / 'public' / 'villes'
    shutil.rmtree(out, ignore_errors=True)
    out.mkdir(parents=True)
    dump = lambda value: json.dumps(value, ensure_ascii=False, separators=(',', ':'))
    sizes = []
    for key, rows in files.items():
        rows.sort(key=lambda r: (-r[5], r[0]))
        text = dump(rows)
        sizes.append((len(text.encode()), key))
        (out / f'{key}.json').write_text(text, encoding='utf-8')
    (ROOT / 'src/data/townCountries.ts').write_text(
        '// GÉNÉRÉ par docs/villes/villes.py : ne pas modifier à la main. Nom français, fuseau le plus courant et monnaie de chaque pays.\n'
        '// prettier-ignore\nexport const TOWN_COUNTRIES: Readonly<Record<string, readonly [name: string, timezone: string, currency: string]>> = {\n'
        + ''.join(f'  {code}: {dump(value)},\n' for code, value in sorted(countries.items())) + '};\n', encoding='utf-8')
    (CACHE / 'villes.json').write_text(dump([[t['text'], t['c'], t['r'], t['lat'], t['lon'], t['pop'], str(t['code'])] for t in kept]), encoding='utf-8')
    print(len(kept), 'villes,', dropped, 'homonymes sans rien pour les distinguer,', len(files), 'fichiers,', sum(s for s, _ in sizes) // 1000, 'ko, les plus gros', sorted(sizes)[-4:], flush=True)


if __name__ == '__main__':
    main()
