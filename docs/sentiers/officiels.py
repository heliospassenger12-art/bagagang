"""Itinéraires publiés par les parcs et les départements (licence ouverte). Lit CACHE/off/*.json, écrit CACHE/officiels.json."""
import html, json, os, re, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from commun import *
from balades import lieux, croises, FEDE

# fichier : [qui publie, champ du nom, ce que l'on garde]
SOURCES = {
    'cevennes': ('Parc national des Cévennes', 'nom_itineraire', lambda p: p.get('pratique') == 'pédestre'),
    'dordogne': ('Département de la Dordogne', 'NOM_BOUCLE', lambda p: p.get('TYPE_ITIN') == 'Boucle PDIPR' and not re.search('variante|liaison', p.get('NOM_BOUCLE') or '', re.I)),
    'ecrins': ('Parc national des Écrins', 'nom_itineraire', lambda p: (p.get('pratique') or '').lower() in ('pédestre', 'randonnée pédestre', 'trekking')),
}
NIVEAU = {'très facile': 1, 'facile': 1, 'moyen': 2, 'difficile': 3, 'très difficile': 4}


def texte(s):
    s = re.sub(r'<[^>]+>', ' ', html.unescape(s or ''))
    s = re.sub(r'\s+', ' ', s).strip()
    if len(s) > 320:
        s = s[:320].rsplit(' ', 1)[0].rstrip(',;:') + '…'
    # Jamais l'adresse ni le téléphone de quelqu'un.
    return '' if re.search(r'@|\b0\d([ .]?\d\d){4}\b', s) else s


def main():
    grid, out = lieux(), {}
    for nom, (qui, champ, garde) in SOURCES.items():
        file = CACHE + 'off/' + nom + '.json'
        if not os.path.exists(file):
            continue
        n = 0
        for f in json.load(open(file))['features']:
            p, g = f['properties'], f.get('geometry') or {}
            name = re.sub(r'\s+', ' ', p.get(champ) or '').strip()
            if not name or not garde(p) or FEDE.search(name) or re.search(r'[ée]tape|^tour d.+jours', name, re.I):
                continue
            parts = [g['coordinates']] if g.get('type') == 'LineString' else g.get('coordinates') or []
            parts = chaine([[(c[0], c[1]) for c in part] for part in parts])
            if not parts or longueur(parts[0]) < 0.9 * sum(map(longueur, parts)):
                continue
            line = parts[0]
            km = longueur(line) / 1000
            if not 1.5 <= km <= 45:
                continue
            try:
                mn = round(float(p.get('duree') or 0) * 60)
            except ValueError:
                mn = 0
            key = '%s-%s' % (nom[:2], p.get('id_local') or p.get('OBJECTID') or p.get('uuid'))
            out[key] = {'id': key, 'name': name, 'km': round(km, 2), 'loop': metres(line[0], line[-1]) < 250, 'line': [[round(x, 6), round(y, 6)] for x, y in line], 'seen': croises(line, grid),
                        'min': mn, 'sac': '', 'lvl': NIVEAU.get((p.get('difficulte') or '').lower(), 0), 'by': qui, 'site': p.get('url') if (p.get('url') or '').startswith('https://') else '',
                        'q': '', 'ref': '', 'color': '', 'say': texte(p.get('presentation_courte') or p.get('presentation')), 'park': texte(p.get('parking_info'))[:120]}
            n += 1
        print(nom, n)
    json.dump(out, open(CACHE + 'officiels.json', 'w'), ensure_ascii=False)


if __name__ == '__main__':
    main()
