"""Lit la base publique Acceslibre (Licence Ouverte 2.0) et n'en garde que : point, nom, activité, accès en fauteuil, toilettes adaptées.

    python3 -I docs/acces/acceslibre.py <acceslibre.csv> <sortie.tsv>

Le fichier vient de https://www.data.gouv.fr/datasets/acceslibre (« Accessibilité des établissements recevant du public »).
Règle, au plus prudent ; rien d'écrit = rien de dit :
  yes      entrée de plain-pied (ou entrée dédiée, ou rampe fixe, ou ascenseur) ET pas de marche sans rampe ni ascenseur jusqu'à l'accueil
  limited  rampe à demander, une seule marche, chemin extérieur ou accueil avec une marche, ou porte de moins de 77 cm
  no       des marches à l'entrée, sans rampe, sans ascenseur et sans entrée dédiée
"""
import collections
import csv
import sys

csv.field_size_limit(10**8)
source, target = sys.argv[1:3]


def number(value):
    try:
        return int(float(value))
    except ValueError:
        return None


def ramp(value):
    return value if value in ('fixe', 'amovible') else None


def access(row):
    steps = number(row['entree_marches'])
    if row['entree_pmr'] == 'True' or row['entree_plain_pied'] == 'True' or row['entree_ascenseur_pmr'] == 'True' or ramp(row['entree_marches_rampe']) == 'fixe':
        level = 'yes'
    elif row['entree_plain_pied'] == 'False':
        if ramp(row['entree_marches_rampe']) == 'amovible' or steps == 1:
            level = 'limited'
        elif steps is not None and steps > 1 or row['entree_marches_rampe'] == 'aucune':
            level = 'no'
        else:
            return None
    else:
        return None
    if level != 'yes':
        return level
    # Entrer ne suffit pas : des marches avant ou après la porte, sans rampe fixe ni ascenseur.
    for flat, slope, lift, count in (
        ('cheminement_ext_plain_pied', 'cheminement_ext_rampe', 'cheminement_ext_ascenseur_pmr', 'cheminement_ext_nombre_marches'),
        ('accueil_cheminement_plain_pied', 'accueil_cheminement_rampe', 'accueil_cheminement_ascenseur_pmr', 'accueil_cheminement_nombre_marches'),
    ):
        if row.get(flat) == 'False' and ramp(row.get(slope, '')) != 'fixe' and row.get(lift) != 'True':
            level = 'limited'
    width = number(row['entree_largeur_mini'])
    if width is not None and 0 < width < 77 and row['entree_pmr'] != 'True':
        level = 'limited'
    return level


seen = collections.Counter()
with open(source, encoding='utf-8', newline='') as file, open(target, 'w', encoding='utf-8') as out:
    for row in csv.DictReader(file):
        level = access(row)
        toilets = row['sanitaires_adaptes'] == 'True'
        seen[level, toilets] += 1
        if not level and not toilets:
            continue
        name = ' '.join(row['name'].split())
        if len(name) < 2 or not row['latitude'] or not row['longitude']:
            continue
        out.write('\t'.join([row['latitude'], row['longitude'], level or '', 'T' if toilets else '', row['activite'], name]) + '\n')
for (level, toilets), count in seen.most_common():
    print(level, 'toilettes' if toilets else '', count)
