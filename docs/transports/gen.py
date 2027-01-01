"""Écrit src/data/transport/cityTransit.ts à partir des fiches JSON relevées (une par ville).
Usage : python3 -I gen.py <dossier des fiches JSON> <fichier .ts de sortie>
Ne garde que des liens https ; App Store et Google Play seulement sous leur forme officielle."""
import json, os, re, sys, unicodedata
SRC, OUT = sys.argv[1], sys.argv[2]
IOS = re.compile(r'^https://apps\.apple\.com/[a-z]{2}(?:-[a-z]{2,4})?/app/(?:[^/?#\s]+/)?id\d+$|^https://apps\.apple\.com/app/(?:[^/?#\s]+/)?id\d+$')
AND = re.compile(r'^https://play\.google\.com/store/apps/details\?id=[A-Za-z0-9_.]+$')
# Noms écartés : ambigus (autre ville du même nom) ou peu utilisés en français.
BAD_ALIASES = {'lion', 'tolosa', 'bordèu', 'naoned', 'montpelhier'}
MODES = {'metro', 'tram', 'bus', 'train', 'ferry', 'funicular'}
def clean_url(u):
    u = (u or '').strip()
    return u if re.match(r'^https://[^\s"\\]+$', u) else None
def strip_query(u):
    if not u: return None
    u = u.split('#')[0]
    if 'apps.apple.com' in u: u = u.split('?')[0]
    if 'play.google.com' in u:
        m = re.search(r'[?&]id=([A-Za-z0-9_.]+)', u)
        u = f'https://play.google.com/store/apps/details?id={m.group(1)}' if m else None
    return u
cities, report = [], []
for f in sorted(os.listdir(SRC)):
    if not f.endswith('.json'): continue
    try: d = json.load(open(os.path.join(SRC, f), encoding='utf-8'))
    except Exception as e: report.append(f'{f}: illisible ({e})'); continue
    key = f[:-5]
    nets = []
    for n in d.get('networks') or []:
        url = clean_url(n.get('url'))
        name = (n.get('name') or '').strip()
        if not url or not name: report.append(f'{key}: réseau sans nom ou lien https ignoré'); continue
        modes = [m for m in (n.get('modes') or []) if m in MODES]
        apps = []
        for a in n.get('apps') or []:
            ios = strip_query(clean_url(a.get('ios')))
            andr = strip_query(clean_url(a.get('android')))
            ios = ios if ios and IOS.match(ios) else None
            andr = andr if andr and AND.match(andr) else None
            if (ios or andr) and (a.get('name') or '').strip():
                role = a.get('role') or 'itineraires'
                role = 'tickets' if role == 'billets' else 'both' if role == 'les deux' else 'planner'
                apps.append({'name': a['name'].strip(), 'role': role, **({'ios': ios} if ios else {}), **({'android': andr} if andr else {})})
        nets.append({'name': name, **({'operator': n['operator'].strip()} if (n.get('operator') or '').strip() else {}),
                     'modes': modes or ['bus'], 'url': url, 'summary': (n.get('fr') or '').strip(), 'apps': apps})
    # Une même app de billets citée pour deux réseaux de la ville : gardée une seule fois.
    seen = set()
    for n in nets:
        n['apps'] = [a for a in n['apps'] if not (a['role'] == 'tickets' and (a.get('ios'), a.get('android')) in seen) and not seen.add((a.get('ios'), a.get('android')))]
    aliases = sorted({a.strip().lower() for a in (d.get('aliases') or []) if a and a.strip()} - BAD_ALIASES)
    # « saint malo » et « saint-malo » sont le même nom pour l'app : un seul est gardé.
    once = {}
    for a in aliases: once.setdefault(re.sub(r'[^a-z0-9]+', ' ', ''.join(c for c in unicodedata.normalize('NFD', a) if not unicodedata.combining(c))).strip() or a, a)
    aliases = sorted(once.values())
    if not nets or not aliases: report.append(f'{key}: rien de gardé'); continue
    # Hors d'Europe (relevé du 1er janvier 2027) : le pays et le point de la ville, pour ne jamais la confondre avec un homonyme (Córdoba, Mérida, Portland).
    where = {'country': d['country'], 'at': d['at']} if d.get('country') and d.get('at') else {}
    cities.append({'key': key, 'city': d.get('city') or key, 'aliases': aliases, **where, 'networks': nets})
    report.append(f"{key}: {len(nets)} réseau(x), {sum(len(n['apps']) for n in nets)} app(s)")
body = json.dumps(cities, ensure_ascii=False, indent=2)
open(OUT, 'w', encoding='utf-8').write(
    "/**\n * Réseaux de transport en commun des villes hors guide détaillé : site officiel et apps officielles.\n"
    " * GÉNÉRÉ par `docs/transports/gen.py` depuis les relevés de `docs/transports/` : ne pas éditer à la main.\n"
    " * Chaque lien vient d'un résultat de recherche sur le site de l'exploitant, l'App Store ou Google Play\n"
    " * (relevés du 16 décembre 2026, et du 1er janvier 2027 pour les autres continents et 90 villes d'Europe). Aucun prix ici.\n */\n"
    "import type { CityTransit } from '@/domain/transport';\n\n"
    f"export const CITY_TRANSIT: readonly CityTransit[] = {body};\n")
print('\n'.join(report)); print(len(cities), 'villes')
