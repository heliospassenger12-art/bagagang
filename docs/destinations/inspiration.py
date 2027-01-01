"""
« Où partir ? » : écrit `src/data/inspiration.ts` depuis `inspiration.json` (10 envies, 200 destinations : l'Europe et l'Amérique, une sur deux).

Pour chaque destination, la photo est la photo de la fiche Wikidata de son article Wikipédia en français (ou le
fichier Commons donné à la main dans `file`, après relecture), avec auteur et licence lus sur Commons.
Sans photo libre et créditée : pas de photo (l'écran montre une icône). Le point (latitude, longitude) vient de la
même fiche Wikidata, ou de celle de l'article nommé dans `pointFrom` ; sans point : pas d'épingle sur le globe.
Rien d'autre n'est lu ni inventé.

    PHOTOS_CACHE=<dossier> python3 -I docs/destinations/inspiration.py   (depuis la racine du projet)
"""
import importlib.util
import json
from pathlib import Path

HERE = Path(__file__).resolve().parent
ROOT = HERE.parent.parent
OUT = ROOT / 'src' / 'data' / 'inspiration.ts'

spec = importlib.util.spec_from_file_location('photos_gen', ROOT / 'docs' / 'photos' / 'gen.py')
photos = importlib.util.module_from_spec(spec)
spec.loader.exec_module(photos)
photos.UA = 'catalog-builder/1.0'
photos.WIDTH = 960  # photo affichée en plein écran


def wikidata_facts(titles):
    """Photo (P18) et coordonnées (P625) de la fiche Wikidata de chaque article Wikipédia fr (50 titres par requête)."""
    found = {}
    for i in range(0, len(titles), 50):
        data = photos.get('https://www.wikidata.org/w/api.php', {
            'action': 'wbgetentities', 'sites': 'frwiki', 'titles': '|'.join(titles[i:i + 50]),
            'props': 'claims|sitelinks', 'sitefilter': 'frwiki',
        })
        for entity in data.get('entities', {}).values():
            title = entity.get('sitelinks', {}).get('frwiki', {}).get('title')
            if not title:
                continue
            claims = entity.get('claims', {})
            image = claims.get('P18', [{}])[0].get('mainsnak', {}).get('datavalue', {}).get('value')
            where = claims.get('P625', [{}])[0].get('mainsnak', {}).get('datavalue', {}).get('value')
            found[title] = {
                'image': image.replace('_', ' ') if isinstance(image, str) else None,
                # Arrondi à 0,001° (≈ 100 m) : bien assez pour une épingle sur le globe.
                'point': {'latitude': round(where['latitude'], 3), 'longitude': round(where['longitude'], 3)}
                if isinstance(where, dict) and 'latitude' in where else None,
            }
    return found


COUNTRIES = {
    'FR': 'France', 'BE': 'Belgique', 'CZ': 'Tchéquie', 'AT': 'Autriche', 'PT': 'Portugal', 'ES': 'Espagne', 'DE': 'Allemagne',
    'NL': 'Pays-Bas', 'AL': 'Albanie', 'HR': 'Croatie', 'GR': 'Grèce', 'IT': 'Italie', 'CH': 'Suisse', 'SI': 'Slovénie',
    'PL': 'Pologne', 'ME': 'Monténégro', 'NO': 'Norvège', 'FI': 'Finlande', 'FO': 'Îles Féroé', 'SE': 'Suède', 'IS': 'Islande',
    'BG': 'Bulgarie', 'RO': 'Roumanie', 'EE': 'Estonie', 'BA': 'Bosnie-Herzégovine', 'GB': 'Royaume-Uni', 'DK': 'Danemark',
    'IE': 'Irlande', 'MK': 'Macédoine du Nord', 'XK': 'Kosovo', 'LT': 'Lituanie', 'SM': 'Saint-Marin',
    'CA': 'Canada', 'US': 'États-Unis', 'MX': 'Mexique', 'GT': 'Guatemala', 'CR': 'Costa Rica', 'PA': 'Panama', 'CO': 'Colombie', 'EC': 'Équateur',
    'PE': 'Pérou', 'BO': 'Bolivie', 'CL': 'Chili', 'AR': 'Argentine', 'UY': 'Uruguay', 'BR': 'Brésil', 'GY': 'Guyana', 'GL': 'Groenland', 'BS': 'Bahamas',
    'DM': 'Dominique', 'LC': 'Sainte-Lucie', 'CW': 'Curaçao', 'MQ': 'Martinique', 'GP': 'Guadeloupe', 'GF': 'Guyane',
}


def mixed(rows):
    """Un continent après l'autre, à tour de rôle : on ne fait pas dix cartes d'Europe avant d'en voir une d'Amérique."""
    sides = {}
    for row in rows:
        west = row['point'] and row['point']['longitude'] < -30
        sides.setdefault('amerique' if west else 'europe', []).append(row)
    turns = [side[i] for i in range(max(map(len, sides.values()))) for side in sides.values() if i < len(side)]
    return turns


def main():
    config = json.loads((HERE / 'inspiration.json').read_text())
    all_dest = [d for theme in config['themes'] for d in theme['destinations']]
    facts = wikidata_facts([d['wiki'] for d in all_dest])
    # `pointFrom` : article dont on prend le point quand celui de la destination ne convient pas (une rivière, une région).
    elsewhere = wikidata_facts(sorted({d['pointFrom'] for d in all_dest if d.get('pointFrom')}))
    wanted = {d['id']: d.get('file') or facts.get(d['wiki'], {}).get('image') for d in all_dest}
    points = {d['id']: (elsewhere if d.get('pointFrom') else facts).get(d.get('pointFrom') or d['wiki'], {}).get('point') for d in all_dest}
    covers = [theme['cover'] for theme in config['themes'] if theme.get('cover')]
    credits = photos.commons_batch(sorted({f for f in list(wanted.values()) + covers if f}))
    missing = []
    themes = []
    for theme in config['themes']:
        rows = []
        for d in theme['destinations']:
            photo = credits.get(wanted[d['id']]) if wanted[d['id']] else None
            if not photo:
                missing.append(d['name'])
            rows.append({'id': d['id'], 'name': d['name'], 'country': COUNTRIES[d['country']], 'pitch': d['pitch'], 'photo': photo,
                         'point': points[d['id']]})
        rows = mixed(rows)
        cover = credits.get(theme.get('cover', '')) or next((r['photo'] for r in rows if r['photo']), None)
        themes.append({'key': theme['key'], 'title': theme['title'], 'icon': theme['icon'], 'cover': cover, 'destinations': rows})
    body = json.dumps(themes, ensure_ascii=False, indent=1)
    OUT.write_text(
        '/**\n * FICHIER GÉNÉRÉ par `docs/destinations/inspiration.py` depuis `inspiration.json` — ne pas l\'éditer à la main.\n'
        ' * « Où partir ? » : 10 envies, 200 destinations d\'Europe et d\'Amérique. Photos : Wikimedia Commons, auteur et licence relevés.\n */\n'
        "import type { InspirationTheme } from '@/domain/inspiration';\n\n"
        f'export const INSPIRATION: readonly InspirationTheme[] = {body};\n')
    print(f"{len(all_dest)} destinations, {len(all_dest) - len(missing)} avec photo")
    if missing:
        print('Sans photo : ' + ', '.join(missing))
    nowhere = [d['name'] for d in all_dest if not points[d['id']]]
    if nowhere:
        print('Sans point (pas d\'épingle sur le globe) : ' + ', '.join(nowhere))
    (HERE / 'inspiration-photos.json').write_text(json.dumps(wanted, ensure_ascii=False, indent=1) + '\n')


if __name__ == '__main__':
    main()
