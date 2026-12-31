#!/usr/bin/env python3
"""
Remplit le catalogue BagaGang des destinations de docs/destinations/top100.json (lots « faits »).
Écrit src/data/catalog/generated.ts (fichier GÉNÉRÉ) et docs/destinations/releves/<ville>.json (pour relecture).

Rien n'est inventé. Pour chaque ville :
  1. Wikipédia (fr puis en) donne les articles situés autour du centre, les plus cités d'abord.
  2. Wikidata dit ce qu'est chaque lieu (musée, église, parc…), où il est, et dans combien de langues
     Wikipédia en parle : c'est la mesure de NOTORIÉTÉ qui sert au tri et aux étoiles.
  3. Le texte est le début de l'article Wikipédia en français (CC BY-SA 4.0, crédité dans l'app).
  4. La photo est celle de la fiche Wikidata (Wikimedia Commons) ; auteur et licence sont lus par l'app.
Ni prix, ni horaires, ni adresse, ni durée : ces informations ne sont pas dans ces sources, elles restent vides.

Usage : python3 -I docs/destinations/gen.py [lot …]      (depuis la racine ; demande Internet)
DEST_CACHE=<dossier> garde les réponses pour reprendre après un arrêt.
"""
import hashlib
import json
import math
import os
import re
import sys
import time
import unicodedata
import urllib.error
import urllib.parse
import urllib.request
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
HERE = Path(__file__).resolve().parent
OUT_TS = ROOT / 'src/data/catalog/generated.ts'
RELEVES = HERE / 'releves'
HAND = [ROOT / 'src/data/catalog/rome.ts', ROOT / 'src/data/catalog/cities.ts']
UA = 'catalog-builder/1.0'
CACHE = Path(os.environ['DEST_CACHE']) if os.environ.get('DEST_CACHE') else None

PER_CITY = 30  # lieux gardés par ville (les plus connus)
MIN_LANGS = 12  # au moins 12 langues de Wikipédia : un lieu vraiment connu
CAPS = {'museum': 9, 'church': 6, 'park': 5, 'monument': 14, 'market': 3, 'viewpoint': 3, 'beach': 4,
        'neighborhood': 3, 'experience': 3, 'shopping': 2, 'themePark': 3, 'waterPark': 2, 'zoo': 2, 'aquarium': 2}

# Mots du TYPE Wikidata (« nature de l'élément », libellé français, sinon anglais) -> genre de lieu de l'app.
# Mots ENTIERS seulement (« tour » ne doit pas reconnaître « tournoi »).
KINDS = [
    # Parcs de loisirs : avant « parc », sinon un parc aquatique passerait pour un jardin.
    ('waterPark', ['parc aquatique', 'water park', 'waterpark']),
    ('themePark', ["parc d'attractions", 'parc à thème', 'parc à thèmes', 'parc de loisirs', 'amusement park', 'theme park']),
    ('aquarium', ['aquarium', 'océanarium', 'oceanarium']),
    ('zoo', ['zoo', 'jardin zoologique', 'parc zoologique', 'parc animalier']),
    ('experience', ['planétarium']),
    ('museum', ['musée', 'museum', 'pinacothèque', "galerie d'art", 'art gallery', 'kunsthalle', 'muséum']),
    ('church', ['église', 'cathédrale', 'basilique', 'chapelle', 'mosquée', 'synagogue', 'abbaye', 'monastère', 'couvent',
                'church', 'cathedral', 'basilica', 'mosque', 'abbey', 'monastery', 'baptistère', 'collégiale']),
    ('beach', ['plage', 'beach']),
    ('market', ['marché', 'market', 'bazar', 'bazaar', 'halle', 'halles']),
    ('viewpoint', ['point de vue', 'belvédère', 'colline', 'butte', "tour d'observation", 'observation tower', 'grande roue', 'ferris wheel']),
    ('park', ['parc', 'jardin', 'park', 'garden', 'forêt', 'bois', 'jardins']),
    ('shopping', ['grand magasin', 'department store', 'galerie marchande', 'passage couvert', 'shopping arcade']),
    ('neighborhood', ['avenue', 'boulevard', 'rue piétonne', 'voie piétonne', 'promenade']),
    ('monument', ['monument', 'palais', 'château', 'pont', 'place', 'fontaine', 'arc de triomphe', 'tour', 'porte de ville',
                  'statue', 'site archéologique', 'amphithéâtre', 'théâtre', 'opéra', 'forteresse', 'citadelle',
                  'hôtel de ville', 'mausolée', 'cimetière', 'colonne', 'obélisque', 'gratte-ciel', 'attraction touristique',
                  'palace', 'castle', 'bridge', 'square', 'fountain', 'tower', 'landmark', 'opera house', 'fortress',
                  'town hall', 'cemetery', 'stade', 'stadium', 'salle de concert', 'concert hall', 'mémorial', 'memorial',
                  'thermes', 'aqueduc', 'temple', 'forum', 'city gate', 'triumphal arch', 'tourist attraction', 'escalier',
                  'citerne', 'cistern', 'catacombes', 'mur', 'fort', 'skyscraper', 'clocher', 'beffroi', 'horloge',
                  'porte', 'résidence royale', 'bâtiment du parlement', 'bâtiment parlementaire', 'parliament building', 'pavillon',
                  'maison historique', 'maison-musée', 'villa', 'habitat collectif', 'observatoire', 'village', 'cité médiévale',
                  'tour penchée', 'campanile', 'remparts', 'enceinte', 'loggia', 'phare', 'grotte', 'cascade',
                  'volcan', 'gorge', 'canyon', 'lac', 'falaise', 'cap', 'vieille ville', 'acropole', 'ruines']),
]
# Un libellé qui contient aussi un de ces mots ne compte pas (« parc des expositions », « tournoi », « ancienne église »…).
SPOILERS = ['tournoi', 'tournament', 'club', 'station', 'gare', 'université', 'university', 'école', 'entreprise', 'company',
            'organisation', 'organization', 'ancien', 'ancienne', 'former', 'détruit', 'détruite', 'disparu', 'disparue',
            'projet', 'financière', 'boursière', 'boursier', 'financier', 'expositions', 'enfants', 'éolien', 'industriel',
            'activités', 'stationnement', 'scientifique', 'technologique', 'internet', 'congrès', 'justice', 'omnisports',
            'place of', 'ferroviaire', 'autoroutier', 'routier', 'télévision', 'radio', 'opérations', 'national park',
            'parc national', 'business', 'affaires', 'bureaux', 'office', 'résidentiel', 'residential', 'logements',
            'métro', 'tramway', 'ville', 'couture', 'événement', 'event', 'compétition', 'festival', 'édition', 'groupe', 'compagnie', 'troupe']
# Au plus un stade, un cimetière et deux phares par ville.
SUBCAPS = {'stade': 1, 'cimetière': 1, 'phare': 2}
STADIUM_MIN_LANGS = 40  # un stade n'est une visite que s'il est mondialement connu
SUBS = {'stade': ['stade', 'stadium'], 'cimetière': ['cimetière', 'cemetery'], 'phare': ['phare', 'lighthouse']}

# Fermés pour de bon ou pour longtemps, tenus à la main (docs/fermes/) ; docs/ski/gen.py et docs/parcs/gen.py lisent la même liste.
FERMES = {q: f'fermé : {entry[1]}' for q, entry in json.loads((ROOT / 'docs' / 'fermes' / 'fermes.json').read_text(encoding='utf-8'))['fermes'].items()}

# Relu à la main : trouvé par le programme, mais ce n'est pas un lieu que l'on visite (ou plus du tout un lieu).
# Le point que Wikipédia donne à ces villes tombe à côté (à Strasbourg, à 930 m de la cathédrale) : leur cœur est un lieu relevé, par sa fiche.
HEARTS = {
    'strasbourg': 'Q745460', 'madrid': 'Q427163', 'bucharest': 'Q1827587', 'bergen': 'Q153430', 'warsaw': 'Q1139084', 'siena': 'Q1061229',
    'verona': 'Q2717102', 'vilnius': 'Q1281237', 'turin': 'Q19826', 'antalya': 'Q1283114', 'athens': 'Q1235440', 'copenhagen': 'Q2178686',
}

REJECTED_NAMES = {
    'Q5270': 'tour de bureaux, on n’y monte pas (Lyon)',
    'Q115864966': 'détruit : jubé de la cathédrale (Strasbourg)',
    'Q27703150': 'villa privée : Villa Knopf (Strasbourg)',
    'Q14627754': 'villa privée : Villa Stempel (Strasbourg)',
    # Lyon et Strasbourg, relevé approfondi du 24 décembre 2026 (par fiche Wikidata)
    'Q59647120': 'attentat, pas un lieu (Strasbourg)',
    'Q20980965': 'pont du tramway (Strasbourg)',
    'Q832802': 'pont ferroviaire (Strasbourg)',
    'Q1375288': 'pont routier (Strasbourg)',
    'Q15950919': 'immeuble privé (Strasbourg)',
    'Q15953457': 'villa privée (Strasbourg)',
    'Q969029': 'pas un lieu à visiter (Strasbourg)',
    'Q8647': 'tour de bureaux : Tour Incity (Lyon)',
    'Q8530': 'tour de bureaux : Tour Oxygène (Lyon)',
    'Q3533185': 'tour de bureaux : Tour Silex 2 (Lyon)',
    'Q9523': 'tour de bureaux : Tour Swiss Life (Lyon)',
    'Q8592': 'rasé : Château de Pierre Scize (Lyon)',
    'Q8299': 'simple voie, pas une visite : Boulevard des Belges (Lyon)',
    'Q1880610': 'restaurant : L\'Auberge du Pont de Collonges (Lyon)',
    'Q8491': 'salle de sport : Palais des sports de Lyon (Lyon)',
    'Q2873951': 'simple voie, pas une visite : Avenue du Maréchal-de-Saxe (Lyon)',
    'Q2922021': 'simple voie, pas une visite : Boulevard de la Croix-Rousse (Lyon)',
    'Q3361106': 'centre de congrès : Centre de congrès de Lyon (Lyon)',
    'Q3078147': 'fortification disparue : Fort de Caluire (Lyon)',
    'Q97772227': 'pas un lieu à visiter : Lyon 25 (Lyon)',
    'Q3360954': 'salle disparue : Palais d\'Hiver (Lyon)',
    'Q85810295': 'tour de bureaux : Tour To-Lyon (Lyon)',
    'Q55595657': 'simple voie, pas une visite : Avenue Adolphe-Max (Lyon)',
    'Q8443': 'simple voie, pas une visite : Avenue Berthelot (Lyon)',
    'Q3110962': 'quartier et station, pas une visite : Gorge de Loup (Lyon)',
    'Q3320192': 'disparu : Monastère Notre-Dame de la Déserte (Lyon)',
    'Q16855033': 'simple voie, pas une visite : Avenue Félix-Faure (Lyon)',
    'Q60605565': 'simple voie, pas une visite : Avenue Georges-Pompidou (Lyon)',
    'Q2873679': 'simple voie, pas une visite : Avenue Henri-Barbusse (Lyon)',
    'Q2873705': 'simple voie, pas une visite : Avenue Jean-Jaurès (Lyon)',
    'Q60812941': 'simple voie, pas une visite : Avenue Joannès-Masset (Lyon)',
    'Q2873737': 'simple voie, pas une visite : Avenue Lacassagne (Lyon)',
    'Q61781526': 'simple voie, pas une visite : Avenue Leclerc (Lyon)',
    'Q20946964': 'simple voie, pas une visite : Avenue de la Marseillaise (Strasbourg)',
    'Q20723179': 'simple voie, pas une visite : Boulevard de Metz (Strasbourg)',
    'Q20899777': 'simple voie, pas une visite : Boulevard du Président-Wilson (Strasbourg)',
    'Observatoire européen de l\'audiovisuel': 'organisation, pas un lieu',
    'Suaire de Turin': 'objet, pas un lieu',
    'Observatoire San Vittore': 'petit observatoire, pas un lieu à visiter',
    'Observatoire Madonna di Dossobuono': 'petit observatoire, pas un lieu à visiter',
    'Observatoire astronomique du Mont Viseggi': 'petit observatoire, pas un lieu à visiter',
    'Cathédrale de Brugnato': 'hors des Cinque Terre',
    'Cathédrale de La Spezia': 'hors des Cinque Terre',
    'Colosse de Rhodes': 'disparu depuis l’Antiquité',
    'Ushuaïa Ibiza Beach Hotel': 'hôtel, pas un lieu à visiter',
    'Vacuum Tower Telescope': 'instrument scientifique, pas un lieu à visiter',
    'Château d\'Ali Pacha': 'en Albanie, pas à Corfou',
    'Château de Lëkurësi': 'en Albanie, pas à Corfou',
    'Château de Mértola': 'en Alentejo, pas en Algarve',
    'Première bataille du cap Saint-Vincent': 'bataille, pas un lieu',
    'Bataille du cap Spada': 'bataille, pas un lieu',
    'International Capital Market Association': 'organisation, pas un lieu',
    'Forum économique mondial': 'organisation, pas un lieu',
    'Internationale des travailleurs du bâtiment et du bois': 'organisation, pas un lieu',
    'Grande synagogue de Varsovie': 'détruite en 1943',
    'Pont transbordeur de Marseille': 'détruit en 1944',
    'Lutèce': 'ville antique, pas un lieu précis',
    'Académie royale espagnole': 'institution',
    'Académie royale des sciences exactes, physiques et naturelles': 'institution',
    "Ligne de défense d'Amsterdam": 'ensemble de forts hors de la ville',
    'Duivendrecht': 'village voisin',
    'Hôtel Arts': 'hôtel',
    'Accademia di San Luca': 'institution',
    'Velia': 'colline disparue',
    'Wiener Stadthalle': 'salle de spectacles et de sport',
    'Palau Sant Jordi': 'salle de sport',
    'Cités du modernisme de Berlin': 'six ensembles de logements dispersés',
    'Canal du Danube': 'cours d’eau',
    'Conseil nordique': 'organisation, pas un lieu à visiter',
    'Monument à Staline': 'détruit en 1962',
    'Circuit du parc de Monsanto': 'ancien circuit automobile',
    'Croke Park': 'stade',
    'Dalymount Park': 'stade',
    'Observatoire de Düsseldorf': 'détruit en 1943',
    'Tour Arag': 'tour de bureaux, pas un lieu à visiter',
    'Pont Carola': 'effondré en 2024',
    "Observatoire d'Innsbruck": 'observatoire d’université, pas un lieu à visiter',
    'AFAS Dome': 'salle de spectacles et de sport',
    "Siège de la citadelle d'Anvers": 'siège militaire, pas un lieu',
    "Palais de glace d'Anvers": 'patinoire disparue',
    'Vélodrome du Garden City': 'vélodrome disparu',
    'Montevideo': 'tour d’habitation, pas un lieu à visiter',
    'Tour New Orleans': 'tour d’habitation, pas un lieu à visiter',
    'Tour du Millénaire': 'tour de bureaux et d’hôtel, pas un lieu à visiter',
    'Pont de Brienenoord': 'pont d’autoroute',
    "Abbaye d'Altmünster": 'abbaye disparue',
    'Villa Louvigny': 'bâtiment administratif, pas un lieu à visiter',
    'Palais présidentiel de Zagreb': 'bâtiment officiel, pas un lieu à visiter',
    'Palais présidentiel de Ljubljana': 'bâtiment officiel, pas un lieu à visiter',
    'Q5191303': 'Palais de Cristal de Ljubljana : tour de bureaux, pas un lieu à visiter',
    'Pont Lafranconi': 'pont d’autoroute',
    'Lac Ülemiste': 'réserve d’eau potable, fermée au public',
    'Cimetière de Kopli': 'ancien cimetière, disparu',
    'Observatoire de Tallinn': 'petit observatoire, pas un lieu à visiter',
    'Monument aux libérateurs de Riga et de la Lettonie soviétique des envahisseurs fascistes': 'démoli en 2022',
    'Statue de Pouchkine à Riga': 'retirée en 2023',
    'Zunda Towers': 'tours d’habitation et de bureaux, pas un lieu à visiter',
    'Iļģuciems': 'quartier d’habitation, pas un lieu à visiter',
    'Pont Salu': 'pont routier, pas un lieu à visiter',
    'Q4534162': 'Pont du Sud de Riga : pont de voie rapide',
    'Palais du Seimas': 'parlement, pas un lieu à visiter',
    'Pont de Valakupiai': 'pont routier, pas un lieu à visiter',
    "Pont d'Askøy": 'pont routier hors de la ville',
    'Nordåsvatnet': 'bras de mer en banlieue, pas un lieu à visiter',
    'Stade Maksimir': 'stade',
    'A. Le Coq Arena': 'stade',
    'Synagogue de Zagreb': 'détruite en 1941',
    "Musée de l'holocauste en Grèce": 'en construction d’après Wikipédia : pas encore un lieu à visiter',
    'Cimetière juif de Salonique': 'cimetière disparu',
    "Barrage d'Asprókremmos": 'barrage hors de la ville, pas un lieu à visiter',
    "Monument à l'Armée soviétique": 'monument contesté, démontage engagé : à revérifier avant de le proposer',
    'Grande Mosquée de Tirana': 'décrite comme un projet par Wikipédia : à revérifier avant de la proposer',
    'Palais de la Victoire': 'siège du gouvernement, pas un lieu à visiter',
    'Palais Elisabeta': 'résidence privée, pas un lieu à visiter',
    'Arena Națională': 'stade',
    'Stade Rajko Mitić': 'stade',
    'Stade Gdańsk': 'stade',
    'Tour Genex': 'gratte-ciel d’habitation et de bureaux, pas un lieu à visiter',
    'Tour Ušće': 'tour de bureaux, pas un lieu à visiter',
    'Bourse de Belgrade': 'institution financière, pas un lieu à visiter',
    'Observatoire astronomique de Belgrade': 'institut de recherche, pas un lieu à visiter',
    'Pont de Branko': 'pont routier, pas un lieu à visiter',
    'Pont de Gazela': 'pont d’autoroute',
    'Pont de Pančevo': 'pont routier, pas un lieu à visiter',
    "Pont d'Ada": 'pont routier, pas un lieu à visiter',
    'Q4929606': 'Palais Bleu de Cetinje : résidence officielle du président, pas un lieu à visiter',
    'Grande synagogue de Dantzig': 'détruite en 1939',
    'Pont du Troisième millénaire Jean-Paul II': 'pont routier, pas un lieu à visiter',
    'Pont Mihailo Pupin': 'pont routier, pas un lieu à visiter',
    'Ancien pont de la Save': 'pont routier, pas un lieu à visiter',
    'Ancien pont ferroviaire': 'pont ferroviaire, pas un lieu à visiter',
    'Palais de Serbie': 'bâtiment officiel, pas un lieu à visiter',
    'Incendie de la tour Grenfell': 'catastrophe, pas un lieu à visiter',
    'Conférence de Munich sur la sécurité': 'conférence annuelle, pas un lieu',
}


def rejected_by_hand(row):
    """Raison du rejet à la main, par nom ou par fiche Wikidata (pour un nom que d'autres villes portent), sinon None."""
    return REJECTED_NAMES.get(row['name']) or REJECTED_NAMES.get(row.get('qid') or '') or FERMES.get(row.get('qid') or '')

THEMES = {
    'museum': ['museums', 'history'], 'church': ['monuments', 'history'], 'park': ['nature', 'family'],
    'viewpoint': ['viewpoints', 'photo'], 'market': ['markets', 'localFood'], 'beach': ['beaches', 'water'],
    'monument': ['monuments', 'history', 'photo'], 'neighborhood': ['photo', 'shopping'],
    'experience': ['family', 'nature'], 'shopping': ['shopping'],
    'themePark': ['funParks', 'family'], 'waterPark': ['funParks', 'family', 'water'],
    'zoo': ['funParks', 'family', 'nature'], 'aquarium': ['funParks', 'family'],
}
PARK_KINDS = ('waterPark', 'themePark', 'aquarium', 'zoo')
# Relu à la main : le genre trouvé par le programme n'est pas le bon.
KIND_FIXES = {'Skansen': 'museum'}  # musée de plein air d'abord, avec un zoo

# Relu à la main : lieu célèbre que le programme écartait parce que son type ne dit rien (« bâtiment de
# Bergen », « montagne norvégienne », un simple nom…). On ne donne ici que le GENRE, par fiche Wikidata :
# le nom, le point, la notoriété et le texte viennent toujours de Wikipédia, et les autres règles
# (rayon, notoriété minimale, doublons) s'appliquent comme pour les autres.
FORCED_KINDS = {
    'Q8399': 'neighborhood',  # Vieux Lyon
    'Q764519': 'viewpoint',  # Fourvière (Lyon)
    'Q8291': 'neighborhood',  # Presqu'île (Lyon)
    'Q516': 'monument',  # Hôtel de ville de Lyon
    'Q4013': 'monument',  # Hôtel-Dieu de Lyon
    'Q3151766': 'museum',  # Institut Lumière (Lyon)
    'Q3175': 'monument',  # Odéon antique de Lyon
    'Q8417': 'park',  # Île Barbe (Lyon)
    'Q8220': 'neighborhood',  # Rue de la République (Lyon)
    'Q8030': 'neighborhood',  # La Confluence (Lyon)
    'Q8426': 'monument',  # Palais de justice historique de Lyon
    'Q9480': 'monument',  # Les Subsistances (Lyon)
    'Q8696': 'neighborhood',  # Montée de la Grande-Côte (Lyon)
    'Q3502860': 'monument',  # La Sucrière (Lyon)
    'Q2897101': 'park',  # Berges du Rhône (Lyon)
    'Q3374933': 'neighborhood',  # Pentes de la Croix-Rousse (Lyon)
    'Q11029': 'neighborhood',  # Rue Mercière (Lyon)
    'Q9507': 'shopping',  # Passage Thiaffait (Lyon)
    'Q8324': 'shopping',  # Passage de l'Argue (Lyon)
    'Q16303800': 'monument',  # Gros Caillou (Lyon)
    'Q9485': 'monument',  # Manécanterie (Lyon)
    'Q8419': 'neighborhood',  # Rue du Bœuf (Lyon)
    'Q8584': 'neighborhood',  # Montée du Gourguillon (Lyon)
    'Q1506': 'monument',  # Place des Terreaux (Lyon)
    'Q10141': 'monument',  # Cour des Voraces (Lyon)
    'Q3279987': 'monument',  # Maison du Chamarier (Lyon)
    'Q3145777': 'monument',  # Hôtel Bullioud (Lyon)
    'Q2944976': 'shopping',  # Confluence, centre commercial (Lyon)
    'Q9478': 'shopping',  # La Part-Dieu, centre commercial (Lyon)
    'Q3433528': 'neighborhood',  # Rives de Saône (Lyon)
    'Q3259169': 'monument',  # Longue Traboule (Lyon)
    'Q5273': 'neighborhood',  # Cité internationale (Lyon)
    'Q1895943': 'neighborhood',  # Grande Île de Strasbourg
    'Q3338708': 'neighborhood',  # Neustadt (Strasbourg)
    'Q661723': 'monument',  # Maison Kammerzell (Strasbourg)
    'Q2423937': 'monument',  # Bâtiment Louise-Weiss, Parlement européen (Strasbourg)
    'Q758467': 'monument',  # Aubette (Strasbourg)
    'Q3361224': 'monument',  # Palais universitaire de Strasbourg
    'Q2845867': 'monument',  # Ancienne douane de Strasbourg
    'Q630461': 'monument',  # Bibliothèque nationale et universitaire (Strasbourg)
    'Q3397780': 'monument',  # Ponts couverts (Strasbourg)
    'Q739957': 'experience',  # Le Vaisseau (Strasbourg)
    'Q14628592': 'monument',  # Maison des Tanneurs (Strasbourg)
    'Q2943268': 'monument',  # Cave historique des hospices de Strasbourg
    'Q14627731': 'monument',  # Bains municipaux de Strasbourg
    'Q2716513': 'monument',  # Horloge astronomique de Strasbourg
    'Q771407': 'park',  # Lac du Baggersee (Strasbourg)
    'Q3389735': 'monument',  # Hôtel de Hanau, hôtel de ville (Strasbourg)
    'Q14627749': 'monument',  # Neue Bau (Strasbourg)
    'Q1258998': 'monument',  # Salone (Split) : ruines de la ville romaine
    'Q1789113': 'park',  # Marjan (Split) : colline boisée
    'Q153430': 'neighborhood',  # Bryggen (Bergen) : quai de la Hanse
    'Q1420616': 'viewpoint',  # Fløyen (Bergen)
    'Q386192': 'viewpoint',  # Ulriken (Bergen)
    'Q2722290': 'monument',  # Gamlehaugen (Bergen)
    'Q571683': 'church',  # Mariakirken (Bergen)
    'Q1783706': 'monument',  # Harpa (Reykjavik)
    'Q1367886': 'viewpoint',  # Perlan (Reykjavik)
    'Q1067075': 'monument',  # Höfði (Reykjavik)
    'Q1141052': 'monument',  # Le Voyageur du Soleil (Reykjavik)
    'Q116492': 'park',  # Viðey (Reykjavik)
    'Q151294': 'neighborhood',  # Laugavegur (Reykjavik)
    'Q7319496': 'museum',  # Reykjavík 871±2 (Reykjavik)
    'Q676315': 'monument',  # Tromostovje, le Triple pont (Ljubljana)
    'Q1520466': 'monument',  # Bibliothèque nationale et universitaire de Slovénie (Ljubljana)
    'Q2428528': 'park',  # Tivoli (Ljubljana)
    'Q6438656': 'monument',  # Križanke (Ljubljana)
    'Q1013127': 'monument',  # Medvedgrad (Zagreb)
    'Q1278569': 'neighborhood',  # Gradec (Zagreb)
    'Q949401': 'neighborhood',  # Ilica (Zagreb)
    'Q914562': 'monument',  # Kiek in de Kök (Tallinn)
    'Q2089605': 'monument',  # Fortifications de Tallinn
    'Q11883539': 'monument',  # Maison des Têtes Noires de Tallinn
    'Q18523881': 'neighborhood',  # Rotermann (Tallinn)
    'Q74736': 'monument',  # Maison des Têtes noires de Riga
    'Q282196': 'monument',  # Trois Frères (Riga)
    'Q2533242': 'monument',  # Maison du Chat (Riga)
    'Q1133733': 'monument',  # Bibliothèque nationale de Lettonie (Riga)
    'Q2662784': 'monument',  # Grande Guilde de Riga
    'Q2568596': 'monument',  # Petite Guilde de Riga
    'Q1988894': 'neighborhood',  # Rue Pilies (Vilnius)
    'Q5915642': 'museum',  # Maison des Signataires (Vilnius)
    'Q388667': 'museum',  # Universeum (Göteborg)
    'Q1538271': 'neighborhood',  # Haga (Göteborg)
    'Q1559698': 'monument',  # Götaplatsen (Göteborg)
    'Q2905032': 'neighborhood',  # Kungsportsavenyn (Göteborg)
    'Q3288521': 'park',  # Slottsskogen (Göteborg)
    'Q3141469': 'park',  # Trädgårdsföreningen (Göteborg)
    'Q1570303': 'monument',  # Fortin à la couronne (Göteborg)
    'Q730019': 'church',  # Basilique Saint-Dimitri de Thessalonique (Thessalonique)
    'Q1568660': 'church',  # Église Sainte-Sophie de Thessalonique (Thessalonique)
    'Q1584774': 'church',  # Église de l'Acheiropoiètos (Thessalonique)
    'Q1650229': 'church',  # Église de la Panagía Chalkéon (Thessalonique)
    'Q1504317': 'church',  # Église Saint-Nicolas-l'Orphelin de Thessalonique (Thessalonique)
    'Q962846': 'church',  # Monastère des Vlatades (Thessalonique)
    'Q1742795': 'church',  # Église des Saints-Apôtres de Thessalonique (Thessalonique)
    'Q1742784': 'church',  # Église Sainte-Catherine de Thessalonique (Thessalonique)
    'Q1147957': 'church',  # Église du Prophète-Élie de Thessalonique (Thessalonique)
    'Q1018764': 'monument',  # Bains byzantins de Thessalonique (Thessalonique)
    'Q753756': 'museum',  # Maison d'Atatürk (Thessalonique)
    'Q1572213': 'monument',  # Heptapyrgion (Thessalonique)
    'Q852960': 'monument',  # Hammam Bey (Thessalonique)
    'Q3891634': 'monument',  # Palais de Galère (Thessalonique)
    'Q1796353': 'monument',  # Tombeaux des Rois (Paphos)
    'Q2224564': 'monument',  # Saránda Kolónes (Paphos)
    'Q11739828': 'church',  # Áyios Neóphytos (Paphos)
    'Q719815': 'monument',  # Pergé (Antalya)
    'Q2598073': 'church',  # Rotonde Saint-Georges de Sofia (Sofia)
    'Q190435': 'monument',  # Bain minéral central de Sofia (Sofia)
    'Q6489272': 'monument',  # Largo (Sofia)
    'Q1855757': 'monument',  # Curtea Veche (Bucarest)
    'Q1827587': 'neighborhood',  # Strada Lipscani (Bucarest)
    'Q2321302': 'park',  # Ada Ciganlija (Belgrade)
    'Q189419': 'neighborhood',  # Zemun (Belgrade)
    'Q2633804': 'monument',  # Place de la République (Belgrade)
    'Q1420986': 'neighborhood',  # Knez Mihailova (Belgrade)
    'Q1264635': 'neighborhood',  # Skadarlija (Belgrade)
    'Q2062450': 'park',  # Tašmajdan (Belgrade)
    'Q2065016': 'park',  # Topčider (Belgrade)
    'Q2338245': 'museum',  # Konak de la princesse Ljubica à Belgrade (Belgrade)
    'Q1259799': 'museum',  # Konak du prince Miloš à Belgrade (Belgrade)
    'Q3107151': 'park',  # Košutnjak (Belgrade)
    'Q1449384': 'neighborhood',  # Kosančićev venac (Belgrade)
    'Q304972': 'museum',  # Musée ferroviaire (Belgrade)
    'Q12907852': 'monument',  # Fortifications de Kotor (Kotor)
    'Q1538617': 'church',  # Îlot Notre-Dame-du-Rocher (Kotor)
    'Q998789': 'neighborhood',  # Perast (Kotor)
    'Q207468': 'viewpoint',  # Bouches de Kotor (Kotor)
    'Q1370044': 'viewpoint',  # Mont Lovćen (Kotor)
    'Q177335': 'monument',  # Pyramide de Tirana (Tirana)
    'Q37858697': 'museum',  # Maison des Feuilles (Tirana)
    'Q517081': 'monument',  # Westerplatte (Gdańsk)
    'Q2135657': 'monument',  # Hôtel de ville de Gdańsk (Gdańsk)
    'Q534403': 'museum',  # Centre de la solidarité européenne (Gdańsk)
    'Q253930': 'monument',  # Grue médiévale de Gdańsk (Gdańsk)
    'Q715753': 'monument',  # Cour d'Artus (Gdańsk)
    'Q1549228': 'monument',  # Grand Arsenal de Gdańsk (Gdańsk)
    'Q2499641': 'museum',  # Maison Uphagen (Gdańsk)
    'Q734863': 'monument',  # Grand Moulin de Gdansk (Gdańsk)
    'Q445876': 'monument',  # Ancien hôtel de ville de Gdańsk (Gdańsk)
    'Q455096': 'museum',  # Sołdek (Gdańsk)
    'Q695682': 'neighborhood',  # Rue Longue (Gdańsk)
    'Q2309434': 'monument',  # Maison Speymann (Gdańsk)
    'Q798610': 'church',  # Mosquée Et'hem Bey (Tirana)
    'Q600175': 'church',  # Cathédrale Saint-Paul de Tirana (Tirana)
    'Q4135100': 'church',  # Église du Sacré-Cœur de Tirana (Tirana)
    'Q1968108': 'museum',  # Musée national des beaux-arts (Tirana)
}

STOP = {'le', 'la', 'les', 'l', 'de', 'du', 'des', 'd', 'the', 'of', 'and', 'et', 'a', 'en', 'el', 'il', 'di', 'del', 'della',
        'musee', 'museum', 'museo', 'saint', 'sainte', 'st', 'eglise', 'place', 'palais', 'parc', 'tour', 'pont', 'basilique',
        'cathedrale', 'marche',
        # Mots de tous les jours : « Maison du Chat » et « Maison des Têtes noires » ne sont pas le même lieu.
        'maison', 'chateau', 'theatre', 'synagogue', 'porte', 'fontaine', 'statue', 'monument', 'jardin', 'jardins',
        'rue', 'grand', 'grande', 'petit', 'petite', 'vieux', 'vieille', 'national', 'nationale', 'royal', 'royale',
        'galerie', 'opera', 'cimetiere', 'chapelle', 'couvent', 'monastere', 'abbaye', 'mosquee', 'forteresse',
        'hotel', 'musees', 'notre', 'dame', 'art', 'arts', 'histoire', 'ville'}


def norm(text):
    text = unicodedata.normalize('NFKD', text).encode('ascii', 'ignore').decode().lower()
    return re.sub(r'[^a-z0-9]+', ' ', text).strip()


def words(text):
    return {w for w in norm(text).split() if w not in STOP and len(w) > 1}


def get(url, params):
    query = urllib.parse.urlencode(params)
    full = f'{url}?{query}'
    cache_file = CACHE / (hashlib.sha1(full.encode()).hexdigest() + '.json') if CACHE else None
    if cache_file and cache_file.exists():
        return json.loads(cache_file.read_text())
    if os.environ.get('DEST_OFFLINE'):
        raise SystemExit('pas en mémoire (DEST_OFFLINE) : ville laissée telle quelle')
    for attempt in range(12):
        try:
            request = urllib.request.Request(full, headers={'User-Agent': UA})
            with urllib.request.urlopen(request, timeout=40) as response:
                data = json.loads(response.read().decode())
            time.sleep(2.5)
            if 'error' in data:
                # « Recherche trop occupée » : ce n'est PAS « aucun résultat ». On attend et on redemande.
                if attempt == 11:
                    raise SystemExit(f"Wikipédia refuse : {data['error'].get('code')} ({full[:120]})")
                time.sleep(30 + 15 * attempt)
                continue
            if cache_file:
                cache_file.write_text(json.dumps(data))
            return data
        except urllib.error.HTTPError as error:
            wait = int(error.headers.get('Retry-After') or 0) or 10 * (attempt + 1)
            if error.code not in (429, 500, 502, 503, 504):
                raise
            time.sleep(min(wait, 120))
        except (urllib.error.URLError, TimeoutError):
            time.sleep(10 * (attempt + 1))
    raise SystemExit(f'réseau : abandon après 12 essais ({full[:120]})')


def wiki(lang, **params):
    return get(f'https://{lang}.wikipedia.org/w/api.php', {'action': 'query', 'format': 'json', 'formatversion': 2, **params})


def wikidata(ids, props, languages='fr|en'):
    out = {}
    for start in range(0, len(ids), 50):
        chunk = ids[start:start + 50]
        data = get('https://www.wikidata.org/w/api.php', {
            'action': 'wbgetentities', 'format': 'json', 'ids': '|'.join(chunk), 'props': props, 'languages': languages})
        out.update(data.get('entities', {}))
    return out


def meters(a, b):
    lat1, lon1, lat2, lon2 = map(math.radians, (a[0], a[1], b[0], b[1]))
    h = math.sin((lat2 - lat1) / 2) ** 2 + math.cos(lat1) * math.cos(lat2) * math.sin((lon2 - lon1) / 2) ** 2
    return 2 * 6371000 * math.asin(math.sqrt(h))


def city_center(title):
    page = wiki('fr', titles=title, prop='coordinates|pageprops', ppprop='wikibase_item', redirects=1)['query']['pages'][0]
    coords = page['coordinates'][0]
    return (round(coords['lat'], 4), round(coords['lon'], 4)), page['pageprops']['wikibase_item']


TITLE_WORDS = {
    'fr': ['musée', 'église', 'cathédrale', 'basilique', 'palais', 'château', 'parc', 'jardin', 'pont', 'tour', 'place',
           'plage', 'mosquée', 'théâtre'],
    'en': ['museum', 'church', 'cathedral', 'basilica', 'palace', 'castle', 'park', 'garden', 'bridge', 'tower', 'square',
           'beach', 'mosque', 'theatre'],
}


def search_page(search, offset):
    """50 articles français d'un coup, avec TOUT ce qu'il faut : fiche Wikidata, nombre de langues, position,
    courte description (celle de Wikidata) et image principale. Une seule demande au lieu de trois."""
    data = wiki('fr', generator='search', gsrsearch=search, gsrsort='incoming_links_desc', gsrlimit=50, gsrnamespace=0,
                gsroffset=offset, prop='pageprops|coordinates|description|langlinkscount|pageimages',
                ppprop='wikibase_item', colimit='max', coprimary='primary', piprop='name', pilimit='max')
    return data.get('query', {}).get('pages', [])


# Relevé approfondi (`"deep": true` dans top100.json) : plus de mots, plus de pages.
DEEP_WORDS = ['fontaine', 'hôtel', 'maison', 'halle', 'halles', 'marché', 'passage', 'quai', 'mur', 'fresque', 'colline',
              'amphithéâtre', 'opéra', 'zoo', 'aquarium', 'planétarium', 'abbaye', 'chapelle', 'temple', 'synagogue', 'fort',
              'porte', 'statue', 'monument', 'mémorial', 'cimetière', 'traboule', 'rue', 'île', 'barrage', 'serre', 'galerie',
              'cour', 'ponts', 'thermes', 'aqueduc', 'bibliothèque', 'institut', 'quartier', 'montée', 'esplanade', 'grande']


def candidates(center, radius_km, deep=False):
    """
    Articles Wikipédia (fr) autour du centre, les plus cités d'abord : 300 tous sujets, puis, mot par mot, les 50
    premiers dont le TITRE dit que c'est un lieu à voir (« musée », « pont »…).
    Une seule condition par demande : Wikipédia répond « rien » sans prévenir aux demandes groupées (OR) quand il est chargé.
    """
    near = f'nearcoord:{radius_km}km,{center[0]},{center[1]}'
    found = {}

    def keep(pages):
        for page in pages:
            qid = page.get('pageprops', {}).get('wikibase_item')
            if qid and qid not in found:
                found[qid] = page

    for offset in range(0, 1500 if deep else 300, 50):
        pages = search_page(near, offset)
        keep(pages)
        if len(pages) < 50:
            break
    for word in TITLE_WORDS['fr'] + (DEEP_WORDS if deep else []):
        for offset in range(0, 150 if deep else 50, 50):
            pages = search_page(f'{near} intitle:{word}', offset)
            keep(pages)
            if len(pages) < 50:
                break
    return found


def head_of(description):
    """« musée d'art à Madrid, Espagne » -> « musée d'art » : le lieu où il se trouve ne doit pas compter dans le type."""
    return re.split(r"\s(?:à|au|aux|dans|en|situ\w+|sur|près|de la ville|du quartier)\s|[,(]", description, maxsplit=1)[0].strip()


def inside(bounds, point):
    """`bounds` (facultatif, dans top100.json) : minLat, maxLat, minLon, maxLon. Sert à ne pas prendre l'île d'à côté."""
    if not bounds:
        return True
    lat, lon = point
    return (bounds.get('minLat', -90) <= lat <= bounds.get('maxLat', 90)
            and bounds.get('minLon', -180) <= lon <= bounds.get('maxLon', 180))


def build_city_fr(dest):
    """Relevé d'une ville avec Wikipédia en français seulement (peu de demandes : Wikipédia les limite)."""
    center, city_qid = city_center(dest['wiki'])
    pages = candidates(center, dest['radiusKm'], bool(dest.get('deep')))
    pages.pop(city_qid, None)
    hand = hand_written(dest['key'])
    min_langs = dest.get('minLangs', MIN_LANGS)
    rows, rejected = [], []
    for qid, page in pages.items():
        title = page['title']
        name = re.sub(r'\s*\([^()]*\)$', '', title)
        langs = page.get('langlinkscount', 0) + 1
        description = page.get('description', '')
        # La description d'abord (« musée d'art ») ; si elle ne dit rien (« édifice »), le nom (« Palais Sándor »).
        labels = ([head_of(description)] if description else []) + [name]
        kind, type_text = classify(labels)
        kind = FORCED_KINDS.get(qid, kind)
        coords = (page.get('coordinates') or [None])[0]
        reason = None
        if not kind:
            reason = f'type non retenu ({type_text[:60]})'
        elif not coords:
            reason = 'pas de coordonnées'
        elif langs < min_langs and qid not in KEEP_ANYWAY:
            reason = f'peu connu ({langs} langues)'
        if not reason:
            point = (round(coords['lat'], 5), round(coords['lon'], 5))
            if meters(center, point) > dest['radiusKm'] * 1000:
                reason = 'hors du rayon'
            elif not inside(dest.get('bounds'), point):
                reason = 'hors de la zone (île ou pays voisin)'
            else:
                twin = duplicate(name, point, hand, city_words(dest))
                if twin:
                    reason = f'déjà dans le catalogue écrit à la main ({twin})'
        if reason:
            if langs >= min_langs:
                rejected.append({'qid': qid, 'name': name, 'langs': langs, 'why': reason})
            continue
        rows.append({
            'qid': qid, 'name': name[0].upper() + name[1:], 'kind': kind, 'themes': themes_of(kind, type_text),
            'lat': point[0], 'lon': point[1], 'langs': langs, 'stars': stars_of(langs),
            'type': type_text[:120], 'wikidataDescription': description, 'frwiki': title,
            'image': page.get('pageimage', '').replace('_', ' ') or None,
        })
    return finish_city(dest, center, city_qid, hand, rows, rejected)


def claim_ids(entity, prop):
    out = []
    for claim in entity.get('claims', {}).get(prop, []):
        value = claim.get('mainsnak', {}).get('datavalue', {}).get('value')
        if isinstance(value, dict) and 'id' in value:
            out.append(value['id'])
    return out


def claim_value(entity, prop):
    for claim in entity.get('claims', {}).get(prop, []):
        if claim.get('rank') == 'deprecated':
            continue
        value = claim.get('mainsnak', {}).get('datavalue', {}).get('value')
        if value is not None:
            return value
    return None


def has_word(text, keys):
    return any(re.search(r'(?<![\wÀ-ÿ])' + re.escape(key) + r'(?![\wÀ-ÿ])', text) for key in keys)


# Un de ces mots dans le PREMIER type (le principal) écarte l'élément : une école qui a un musée reste une école.
GLOBAL_SPOILERS = ['école', 'université', 'university', 'entreprise', 'équipe', 'club', 'tournoi', 'tournament', 'bourg',
                   'town', 'commune', 'municipalité', 'ville', 'district', 'gare', 'station', 'banque', 'ministère',
                   'hôpital', 'société', 'éditeur', 'organisation', 'arrondissement', 'borough', 'page de liste',
                   'ligne de métro', 'aéroport', 'ambassade', 'prison', 'pensionnat', 'studio', 'discours', 'terrain',
                   'village', 'hameau', 'localité', 'attentat', 'bataille', 'halle des sports', 'salle omnisports']
# …sauf si le type dit clairement que c'est un quartier où l'on se promène.
STROLL = ['quartier commerçant', 'quartier historique', 'vieille ville', 'centre historique']


def classify(type_labels, protected=False):
    """Le premier type « bon » décide (Wikidata met le type principal en premier)."""
    text = ' | '.join(type_labels).lower()
    if has_word(text, STROLL):
        return 'neighborhood', text
    if type_labels and has_word(type_labels[0].lower(), GLOBAL_SPOILERS):
        return None, text
    for label in type_labels:
        low = label.lower()
        if has_word(low, SPOILERS):
            continue
        kind = next((kind for kind, keys in KINDS if has_word(low, keys)), None)
        if kind:
            return kind, text
    # Bâtiment classé (patrimoine mondial, monument protégé…) dont le type ne dit rien : un monument.
    if protected and type_labels and not has_word(text, SPOILERS):
        return 'monument', text
    return None, text


def themes_of(kind, type_text):
    themes = list(THEMES[kind])
    if kind == 'museum' and has_word(type_text, ['art', "d'art", 'arts', 'beaux-arts', 'pinacothèque']):
        themes = ['museums', 'art']
    if has_word(type_text, SUBS['stade']) and kind == 'monument':
        themes = ['sport', 'monuments']
    if kind == 'monument' and has_word(type_text, ['opéra', 'opera house', 'théâtre', 'salle de concert', 'concert hall']):
        themes = ['localCulture', 'monuments']
    return themes


def park_kind(row):
    """Relevé fait avant les genres « parc de loisirs » : reclassé d'après son type déjà noté, sans rien redemander."""
    if row['name'] in KIND_FIXES:
        kind = KIND_FIXES[row['name']]
        return kind, list(THEMES[kind])
    if row['kind'] not in ('experience', 'park'):
        return row['kind'], row['themes']
    # Comme `classify` : le premier libellé qui parle décide (« parc zoologique | musée | aquarium » = un zoo).
    for label in (row.get('type') or '').lower().split(' | '):
        for kind in PARK_KINDS:
            if has_word(label, dict(KINDS)[kind]):
                return kind, list(THEMES[kind])
    return row['kind'], row['themes']


def stars_of(langs):
    return 5 if langs >= 90 else 4 if langs >= 55 else 3 if langs >= 30 else 2


def first_sentences(text, fallback):
    """Début de l'article, coupé proprement (260 caractères au plus)."""
    text = re.sub(r'\s+', ' ', text or '').strip()
    text = re.sub(r'\s*\([^()]*(?:prononc|API|\/|écouter|litt\.)[^()]*\)', '', text)
    parts = re.split(r'(?<=[.!?])\s+(?=[A-ZÀ-ÖØ-Þ«])', text)
    out = ''
    for part in parts:
        if len(out) + len(part) + 1 > 260:
            break
        out = f'{out} {part}'.strip()
    if len(out) < 40 and parts and parts[0]:
        out = parts[0][:257].rsplit(' ', 1)[0] + '…'
    return out if len(out) >= 25 else fallback


def hand_written(city_key):
    """Lieux écrits à la main pour cette ville (nom, lat, lon) : jamais de doublon avec eux."""
    out = []
    pattern = re.compile(r"^\s*[a-z]+\(\s*'([a-z0-9-]+)',\s*'((?:[^'\\]|\\.)*)',\s*'[a-zA-Z]+',\s*\[[^\]]*\],\s*(-?\d+(?:\.\d+)?),\s*(-?\d+(?:\.\d+)?),", re.M)
    prefixes = {'rome': 'rome-', 'paris': 'paris-', 'barcelona': 'bcn-', 'lisbon': 'lis-', 'london': 'lon-', 'amsterdam': 'ams-'}
    prefix = prefixes.get(city_key)
    if not prefix:
        return out
    for path in HAND:
        for match in pattern.finditer(path.read_text()):
            if match.group(1).startswith(prefix):
                out.append((match.group(2).replace("\\'", "'"), float(match.group(3)), float(match.group(4))))
    return out


def city_words(dest):
    """Mots du nom de la ville : « … de Riga » ne suffit pas à dire que deux lieux de Riga sont le même."""
    return frozenset().union(*(words(text) for text in [dest['name'], dest['wiki'], *dest['aliases']]))


# Relu à la main : lieu à visiter que peu de langues de Wikipédia décrivent (relevé approfondi) : gardé malgré `minLangs`.
KEEP_ANYWAY = {
    'Q3330257',  # Musée Miniature et Cinéma (Lyon)
    'Q3279836',  # Maison des Canuts (Lyon)
    'Q36076778',  # Musée d'art religieux de Fourvière (Lyon)
    'Q3259169',  # Longue Traboule (Lyon)
    'Q3433528',  # Rives de Saône (Lyon)
    'Q3390643',  # Place du Marché-Gayot (Strasbourg)
    'Q3390305',  # Place de l'Homme-de-Fer (Strasbourg)
    'Q16510049',  # Parc du Heyritz (Strasbourg)
    'Q3390204',  # Place d'Austerlitz (Strasbourg)
    'Q16670302',  # Place des Bateliers (Strasbourg)
    'Q15712293',  # Place du Corbeau (Strasbourg)
    'Q14627758',  # Enceinte de Strasbourg
    'Q26904321',  # Cité-jardin Ungemach (Strasbourg)
    'Q16303725',  # Musée Adolf-Michaelis (Strasbourg)
    'Q3389724',  # Place Benjamin-Zix (Strasbourg)
    'Q16964737',  # Passerelle de l'Abreuvoir (Strasbourg)
    'Q3364199',  # Parc de la Citadelle (Strasbourg)
    'Q14627731',  # Bains municipaux de Strasbourg
}

# Relu à la main : deux lieux bien distincts à moins de 60 m l'un de l'autre (fiche Wikidata de celui à garder).
DISTINCT = {
    'Q764519',  # Fourvière (Lyon)
    'Q8291',  # Presqu'île (Lyon)
    'Q10144',  # Fontaine Bartholdi (Lyon)
    'Q3175',  # Odéon antique de Lyon
    'Q9507',  # Passage Thiaffait (Lyon)
    'Q3390431',  # Place de la République (Lyon)
    'Q8419',  # Rue du Bœuf (Lyon)
    'Q9485',  # Manécanterie (Lyon)
    'Q3259169',  # Longue Traboule (Lyon)
    'Q3330257',  # Musée Miniature et Cinéma (Lyon)
    'Q36076778',  # Musée d'art religieux de Fourvière (Lyon)
    'Q9478',  # La Part-Dieu, centre commercial (Lyon)
    'Q2944976',  # Confluence, centre commercial (Lyon)
    'Q847007',  # Musée de l'Œuvre Notre-Dame (Strasbourg)
    'Q584771',  # Église du Temple-Neuf (Strasbourg)
    'Q3390435',  # Place de la République (Strasbourg)
    'Q21295403',  # Place Broglie (Strasbourg)
    'Q3389724',  # Place Benjamin-Zix (Strasbourg)
    'Q16303725',  # Musée Adolf-Michaelis (Strasbourg)
    'Q625',  # Tour métallique de Fourvière (Lyon)
    'Q8654',  # Temple du Change (Lyon)
    'Q9516',  # Place Saint-Jean (Lyon)
    'Q3126137',  # Halles de Lyon-Paul Bocuse
    'Q28495272',  # Jardin des plantes de Lyon
    'Q1561438',  # Palais Rohan (Strasbourg)
    'Q1955722',  # Musée des Arts décoratifs de Strasbourg
    'Q782003',  # Musée archéologique de Strasbourg
    'Q4221',  # Théâtre des Célestins (Lyon), à côté de la place du même nom
    'Q663612',  # Opéra national du Rhin (Strasbourg)
    'Q3162543',  # Jardin des Deux-Rives (Strasbourg)
    'Q3391658',  # Planétarium de Strasbourg
    'Q2212718',  # Église catholique Saint-Pierre-le-Jeune (Strasbourg)
    'Q3390470',  # Place de la Cathédrale (Strasbourg)
    'Q3390585',  # Place du Château (Strasbourg)
    'Q1586390',  # Musée de l'occupation de la Lettonie, à côté de la maison des Têtes noires (Riga)
    'Q2089605',  # Fortifications de Tallinn (le point de l'article tombe près de la cathédrale Sainte-Marie)
    'Q1581154',  # Musée national historique (Tirana) : doublon de Place Skanderbeg, à tort
    'Q2474224',  # Tour de l'Horloge (Tirana) : doublon de Mosquée Et'hem Bey, à tort
    'Q2991178',  # Galerie nationale des beaux-arts (Sofia) : doublon de Musée archéologique national, à tort
    'Q6974486',  # Musée national d'histoire naturelle de Bulgarie (Sofia) : doublon de Musée archéologique national, à tort
    'Q783294',  # Fontaine de Neptune (Gdańsk) : doublon de Hôtel de ville de Gdańsk, à tort
    'Q715753',  # Cour d'Artus (Gdańsk) : doublon de Hôtel de ville de Gdańsk, à tort
    'Q734863',  # Grand Moulin de Gdansk (Gdańsk) : doublon de Église Sainte-Catherine de Gdańsk, à tort
    'Q695682',  # Rue Longue (Gdańsk) : doublon de Porte Dorée, à tort
    'Q190675',  # Marché central de Sofia (Sofia) : doublon de Bain minéral central de Sofia, à tort
}


def duplicate(name, point, others, ignore=frozenset()):
    mine = words(name) - ignore
    for other_name, lat, lon in others:
        distance = meters(point, (lat, lon))
        theirs = words(other_name) - ignore
        if norm(name) == norm(other_name) or (distance < 400 and mine & theirs) or distance < 60:
            return other_name
    return None


def build_union(dest):
    """Une région (« Toscane ») : les lieux les plus connus de ses villes déjà relevées."""
    rows = {}
    for key in dest['union']:
        path = RELEVES / f'{key}.json'
        if not path.exists():
            continue
        for row in json.loads(path.read_text())['places']:
            rows.setdefault(row['qid'], row)
    places = sorted(rows.values(), key=lambda row: (-row['langs'], row['name']))[:dest.get('perCity', 60)]
    center, qid = city_center(dest['wiki'])
    return {'key': dest['key'], 'name': dest['name'], 'aliases': dest['aliases'], 'tz': dest['tz'], 'center': center,
            'wikidata': qid, 'radiusKm': dest['radiusKm'], 'handWritten': 0, 'places': places, 'rejected': [],
            'union': dest['union']}


def build_city(dest):
    if dest.get('union'):
        return build_union(dest)
    if dest['batch'] != 1:
        return build_city_fr(dest)
    # Lot 1 : relevé d'origine, par les types Wikidata (plus précis, mais trois fois plus de demandes).
    return build_city_wikidata(dest)


def build_city_wikidata(dest):
    center, city_qid = city_center(dest['wiki'])
    qids = [q for q in candidates(center, dest['radiusKm']) if q != city_qid]
    entities = wikidata(qids, 'labels|descriptions|claims|sitelinks')
    type_ids = sorted({t for e in entities.values() for t in claim_ids(e, 'P31')})
    type_entities = wikidata(type_ids, 'labels')
    type_label = {tid: [((te.get('labels', {}).get('fr') or te.get('labels', {}).get('en') or {}).get('value', ''))] for tid, te in type_entities.items()}

    hand = hand_written(dest['key'])
    rows, rejected = [], []
    for qid in qids:
        entity = entities.get(qid) or {}
        name = (entity.get('labels', {}).get('fr') or {}).get('value')
        langs = sum(1 for site in entity.get('sitelinks', {}) if site.endswith('wiki') and site not in ('commonswiki', 'specieswiki'))
        labels = [label for tid in claim_ids(entity, 'P31') for label in type_label.get(tid, [])]
        kind, type_text = classify(labels, protected=bool(claim_value(entity, 'P1435')))
        kind = FORCED_KINDS.get(qid, kind)
        coords = claim_value(entity, 'P625')
        reason = None
        if not name:
            reason = 'pas de nom français'
        elif not kind:
            reason = f'type non retenu ({type_text[:60]})'
        elif not coords:
            reason = 'pas de coordonnées'
        elif claim_value(entity, 'P576') or claim_value(entity, 'P582'):
            reason = 'lieu disparu'
        elif langs < dest.get('minLangs', MIN_LANGS):
            reason = f'peu connu ({langs} langues)'
        if not reason:
            point = (round(coords['latitude'], 5), round(coords['longitude'], 5))
            if meters(center, point) > dest['radiusKm'] * 1000:
                reason = 'hors du rayon'
            else:
                twin = duplicate(name, point, hand, city_words(dest))
                if twin:
                    reason = f'déjà dans le catalogue écrit à la main ({twin})'
        if reason:
            if langs >= dest.get('minLangs', MIN_LANGS) and name:
                rejected.append({'qid': qid, 'name': name, 'langs': langs, 'why': reason})
            continue
        image = claim_value(entity, 'P18')
        rows.append({
            'qid': qid, 'name': name[0].upper() + name[1:], 'kind': kind, 'themes': themes_of(kind, type_text),
            'lat': point[0], 'lon': point[1], 'langs': langs, 'stars': stars_of(langs),
            'type': type_text[:120], 'wikidataDescription': (entity.get('descriptions', {}).get('fr') or {}).get('value', ''),
            'frwiki': (entity.get('sitelinks', {}).get('frwiki') or {}).get('title'),
            'image': image if isinstance(image, str) else None,
        })

    return finish_city(dest, center, city_qid, hand, rows, rejected)


def finish_city(dest, center, city_qid, hand, rows, rejected):
    rows.sort(key=lambda row: (-row['langs'], row['name']))
    kept, counts = [], {}
    for row in rows:
        if len(kept) >= dest.get('perCity', PER_CITY):
            break
        if rejected_by_hand(row):
            rejected.append({'qid': row['qid'], 'name': row['name'], 'langs': row['langs'], 'why': f"relu à la main : {rejected_by_hand(row)}"})
            continue
        if counts.get(row['kind'], 0) >= CAPS[row['kind']] * dest.get('capScale', 1):
            continue
        sub = next((name for name, keys in SUBS.items() if has_word(row['type'], keys)), None)
        if sub and counts.get(sub, 0) >= SUBCAPS[sub]:
            continue
        if sub == 'stade' and row['langs'] < STADIUM_MIN_LANGS:
            continue
        twin = None if row['qid'] in DISTINCT else duplicate(
            row['name'], (row['lat'], row['lon']), [(k['name'], k['lat'], k['lon']) for k in kept], city_words(dest))
        if twin:
            rejected.append({'qid': row['qid'], 'name': row['name'], 'langs': row['langs'], 'why': f'doublon de {twin}'})
            continue
        counts[row['kind']] = counts.get(row['kind'], 0) + 1
        if sub:
            counts[sub] = counts.get(sub, 0) + 1
        kept.append(row)

    titles = [row['frwiki'] for row in kept if row['frwiki']]
    extracts = {}
    for start in range(0, len(titles), 20):
        data = wiki('fr', titles='|'.join(titles[start:start + 20]), prop='extracts', exintro=1, explaintext=1, exlimit=20)
        for page in data['query']['pages']:
            extracts[page['title']] = page.get('extract', '')
        for item in data['query'].get('normalized', []):
            extracts[item['from']] = extracts.get(item['to'], '')
    final = []
    for row in kept:
        fallback = row['wikidataDescription']
        fallback = fallback[0].upper() + fallback[1:] + '.' if len(fallback) >= 25 else ''
        text = first_sentences(extracts.get(row['frwiki'] or '', ''), fallback)
        if not text:
            rejected.append({'qid': row['qid'], 'name': row['name'], 'langs': row['langs'], 'why': 'pas de texte en français'})
            continue
        row['description'] = text
        row['textFrom'] = 'wikipedia' if text != fallback else 'wikidata'
        final.append(row)
    rejected.sort(key=lambda item: -item['langs'])
    return {'key': dest['key'], 'name': dest['name'], 'aliases': dest['aliases'], 'tz': dest['tz'], 'center': center,
            'wikidata': city_qid, 'radiusKm': dest['radiusKm'], 'handWritten': len(hand), 'places': final,
            'rejected': rejected[:400 if dest.get('deep') else 80]}


def add_places(dest, titles):
    """
    Ajoute des lieux demandés par leur titre Wikipédia à une ville déjà relevée, sans refaire tout le relevé.
    Utile quand l'article n'a pas de position « principale » : la recherche autour du centre ne le voit pas.
    """
    path = RELEVES / f"{dest['key']}.json"
    city = json.loads(path.read_text())
    known = {row['qid'] for row in city['places']}
    pages = wiki('fr', titles='|'.join(titles), redirects=1, prop='pageprops|coordinates|description|langlinkscount|pageimages',
                 ppprop='wikibase_item', colimit='max', coprimary='all', piprop='name')['query']['pages']
    rows = []
    for page in pages:
        qid = page.get('pageprops', {}).get('wikibase_item')
        coords = (page.get('coordinates') or [None])[0]
        description = page.get('description', '')
        name = re.sub(r'\s*\([^()]*\)$', '', page['title'])
        kind, type_text = classify(([head_of(description)] if description else []) + [name])
        kind = FORCED_KINDS.get(qid, kind)
        point = (round(coords['lat'], 5), round(coords['lon'], 5)) if coords else None
        if not qid or not kind or not point or qid in known or meters(city['center'], point) > dest['radiusKm'] * 1000:
            print(f"  écarté : {page['title']} ({kind}, {point}, déjà là : {qid in known})", flush=True)
            continue
        twin = None if qid in DISTINCT else duplicate(
            name, point, [(row['name'], row['lat'], row['lon']) for row in city['places']], city_words(dest))
        if twin:
            print(f'  écarté : {name}, doublon possible de {twin}', flush=True)
            continue
        langs = page.get('langlinkscount', 0) + 1
        rows.append({
            'qid': qid, 'name': name[0].upper() + name[1:], 'kind': kind, 'themes': themes_of(kind, type_text),
            'lat': point[0], 'lon': point[1], 'langs': langs, 'stars': stars_of(langs),
            'type': type_text[:120], 'wikidataDescription': description, 'frwiki': page['title'],
            'image': page.get('pageimage', '').replace('_', ' ') or None,
        })
    added = finish_city(dest, city['center'], city['wikidata'], [], rows, [])['places']
    city['places'] = sorted(city['places'] + added, key=lambda row: (-row['langs'], row['name']))
    gone = {row['qid'] for row in added}
    city['rejected'] = [row for row in city['rejected'] if row['qid'] not in gone]
    path.write_text(json.dumps(city, ensure_ascii=False, indent=1) + '\n')
    print(f"  {dest['name']} : + {', '.join(row['name'] for row in added) or 'rien'}", flush=True)


def ts_string(text):
    return "'" + text.replace('\\', '\\\\').replace("'", "\\'") + "'"


def write_ts(cities):
    lines = [
        '/**',
        ' * FICHIER GÉNÉRÉ par docs/destinations/gen.py : ne pas le modifier à la main.',
        ' * Lieux connus des destinations du « top 100 » (docs/destinations/top100.json), lus sur Wikidata et Wikipédia.',
        ' * Étoiles = notoriété (nombre de langues de Wikipédia). Texte = début de l’article Wikipédia (CC BY-SA 4.0).',
        ' * Ni prix, ni horaires, ni adresse, ni durée : ces sources ne les donnent pas.',
        ' */',
        "import type { CatalogCity, Place } from '@/domain/places';",
        '',
        "import { wikiPlaceFactory } from './build';",
        '',
        'export interface GeneratedCity {',
        '  city: CatalogCity;',
        '  places: Place[];',
        '}',
        '',
        'export const GENERATED_CITIES: readonly GeneratedCity[] = [',
    ]
    for city in cities:
        lines.append('  (() => {')
        lines.append(f"    const p = wikiPlaceFactory({ts_string(city['key'])});")
        lines.append('    return {')
        lines.append('      city: {')
        lines.append(f"        key: {ts_string(city['key'])},")
        lines.append(f"        name: {ts_string(city['name'])},")
        lines.append(f"        aliases: [{', '.join(ts_string(a) for a in city['aliases'])}],")
        lines.append(f"        center: {{ latitude: {city['center'][0]}, longitude: {city['center'][1]} }},")
        if city['key'] in HEARTS:
            heart = next(row for row in city['places'] if row['qid'] == HEARTS[city['key']])
            lines.append(f"        heart: {{ latitude: {heart['lat']}, longitude: {heart['lon']} }},")
        lines.append(f"        timezone: {ts_string(city['tz'])},")
        lines.append('      },')
        lines.append('      places: [')
        for row in city['places']:
            if rejected_by_hand(row):
                continue
            kind, row_themes = park_kind(row)
            if kind != row['kind']:
                RECLASSED.append(f"{row['name']} ({city['name']}) : {row['kind']} -> {kind}")
            themes = ', '.join(ts_string(t) for t in row_themes)
            lines.append('        // prettier-ignore')
            lines.append(
                f"        p({ts_string(row['qid'])}, {ts_string(row['name'])}, {ts_string(kind)}, [{themes}], {row['lat']}, {row['lon']}, "
                f"{row['stars']}, {ts_string(row['description'])}, "
                f"{ts_string(row['image']) if row['image'] else 'null'}, "
                f"{ts_string(row['frwiki']) if row['textFrom'] == 'wikipedia' else 'null'}, {row['langs']}),")
        lines.append('      ],')
        lines.append('    };')
        lines.append('  })(),')
    lines.append('];')
    OUT_TS.write_text('\n'.join(lines) + '\n')


RECLASSED = []


def main():
    if CACHE:
        CACHE.mkdir(parents=True, exist_ok=True)
    RELEVES.mkdir(exist_ok=True)
    destinations = json.loads((HERE / 'top100.json').read_text())['destinations']
    wanted = {float(arg) for arg in sys.argv[1:]}
    for dest in destinations:
        if 'key' not in dest:
            continue
        releve = RELEVES / f"{dest['key']}.json"
        extra = os.environ.get('DEST_ADD')  # DEST_ADD='lyon:Opéra de Lyon|Théâtre des Célestins' : ajoute ces lieux
        if extra:
            if extra.split(':', 1)[0] == dest['key']:
                add_places(dest, extra.split(':', 1)[1].split('|'))
            continue
        only = os.environ.get('DEST_ONLY')  # DEST_ONLY=lyon,strasbourg : ne relève que ces villes
        if (dest['key'] in only.split(',')) if only else (dest['batch'] in wanted or (not wanted and not releve.exists())):
            print(f"… {dest['name']}", flush=True)
            try:
                city = build_city(dest)
            except (SystemExit, KeyError, IndexError) as error:
                print(f"  ÉCHEC : {error!r}", flush=True)
                continue
            releve.write_text(json.dumps(city, ensure_ascii=False, indent=1) + '\n')
            print(f"  {len(city['places'])} lieux (+ {city['handWritten']} écrits à la main)", flush=True)
    # DEST_MAX_BATCH=9 : n'écrit que les lots déjà relus (le suivant peut être en cours de relevé).
    last = float(os.environ.get('DEST_MAX_BATCH') or 'inf')
    cities = [json.loads((RELEVES / f"{d['key']}.json").read_text()) for d in destinations
              if 'key' in d and d['batch'] <= last and (RELEVES / f"{d['key']}.json").exists()]
    # Une ville avec moins de 3 lieux sûrs n'est pas publiée (jamais de remplissage) : son relevé reste.
    thin = [c['name'] for c in cities if len(c['places']) + c.get('handWritten', 0) < 3]
    if thin:
        print('Non publiées (moins de 3 lieux) : ' + ', '.join(thin))
    cities = [c for c in cities if c['name'] not in thin]
    write_ts(cities)
    if RECLASSED:
        print('Rangés en parcs de loisirs : ' + ' ; '.join(RECLASSED))
    print(f"{len(cities)} villes, {sum(len(c['places']) for c in cities)} lieux -> {OUT_TS.relative_to(ROOT)}")


if __name__ == '__main__':
    main()
