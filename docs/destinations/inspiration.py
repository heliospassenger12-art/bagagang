"""
« Où partir ? » : écrit `src/data/inspiration.ts` depuis `inspiration.json` (10 envies, 100 destinations).

Pour chaque destination, la photo est la photo de la fiche Wikidata de son article Wikipédia en français (ou le
fichier Commons donné à la main dans `file`, après relecture), avec auteur et licence lus sur Commons.
Sans photo libre et créditée : pas de photo (l'écran montre une icône). Rien d'autre n'est lu ni inventé.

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


def lead_images(titles):
    """Photo de la fiche Wikidata (propriété P18) de chaque article Wikipédia fr (50 titres par requête)."""
    found = {}
    for i in range(0, len(titles), 50):
        data = photos.get('https://www.wikidata.org/w/api.php', {
            'action': 'wbgetentities', 'sites': 'frwiki', 'titles': '|'.join(titles[i:i + 50]),
            'props': 'claims|sitelinks', 'sitefilter': 'frwiki',
        })
        for entity in data.get('entities', {}).values():
            title = entity.get('sitelinks', {}).get('frwiki', {}).get('title')
            claims = entity.get('claims', {}).get('P18', [])
            value = claims[0].get('mainsnak', {}).get('datavalue', {}).get('value') if claims else None
            if title and isinstance(value, str):
                found[title] = value.replace('_', ' ')
    return found


COUNTRIES = {
    'FR': 'France', 'BE': 'Belgique', 'CZ': 'Tchéquie', 'AT': 'Autriche', 'PT': 'Portugal', 'ES': 'Espagne', 'DE': 'Allemagne',
    'NL': 'Pays-Bas', 'AL': 'Albanie', 'HR': 'Croatie', 'GR': 'Grèce', 'IT': 'Italie', 'CH': 'Suisse', 'SI': 'Slovénie',
    'PL': 'Pologne', 'ME': 'Monténégro', 'NO': 'Norvège', 'FI': 'Finlande', 'FO': 'Îles Féroé', 'SE': 'Suède', 'IS': 'Islande',
    'BG': 'Bulgarie', 'RO': 'Roumanie', 'EE': 'Estonie', 'BA': 'Bosnie-Herzégovine', 'GB': 'Royaume-Uni', 'DK': 'Danemark',
    'IE': 'Irlande', 'MK': 'Macédoine du Nord', 'XK': 'Kosovo', 'LT': 'Lituanie', 'SM': 'Saint-Marin',
}


def main():
    config = json.loads((HERE / 'inspiration.json').read_text())
    all_dest = [d for theme in config['themes'] for d in theme['destinations']]
    leads = lead_images([d['wiki'] for d in all_dest if not d.get('file')])
    wanted = {d['id']: d.get('file') or leads.get(d['wiki']) for d in all_dest}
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
            rows.append({'id': d['id'], 'name': d['name'], 'country': COUNTRIES[d['country']], 'pitch': d['pitch'], 'photo': photo})
        cover = credits.get(theme.get('cover', '')) or next((r['photo'] for r in rows if r['photo']), None)
        themes.append({'key': theme['key'], 'title': theme['title'], 'icon': theme['icon'], 'cover': cover, 'destinations': rows})
    body = json.dumps(themes, ensure_ascii=False, indent=1)
    OUT.write_text(
        '/**\n * FICHIER GÉNÉRÉ par `docs/destinations/inspiration.py` depuis `inspiration.json` — ne pas l\'éditer à la main.\n'
        ' * « Où partir ? » : 10 envies, 100 destinations d\'Europe. Photos : Wikimedia Commons, auteur et licence relevés.\n */\n'
        "import type { InspirationTheme } from '@/domain/inspiration';\n\n"
        f'export const INSPIRATION: readonly InspirationTheme[] = {body};\n')
    print(f"{len(all_dest)} destinations, {len(all_dest) - len(missing)} avec photo")
    if missing:
        print('Sans photo : ' + ', '.join(missing))
    (HERE / 'inspiration-photos.json').write_text(json.dumps(wanted, ensure_ascii=False, indent=1) + '\n')


if __name__ == '__main__':
    main()
