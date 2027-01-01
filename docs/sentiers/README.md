# Sentiers et neige : d'où viennent les données

Fabrique `public/sentiers/` (jamais modifié à la main). France d'abord, puis l'Europe, puis le monde.

| Fichier | Rôle |
| --- | --- |
| `grands.json` | Tenu à la main : les grandes traversées (numéros ou noms des tronçons, lieux de passage dans l'ordre). `Nom@lat,lon` : plusieurs lieux portent ce nom. `large` : tronçons sans numéro, les itinéraires voisins servent aussi (`2` : sans chemin calculé) |
| `commun.py` | Distances, altitudes (service libre de l'IGN, gardées en cache) |
| `balades.py` | Balades d'OpenStreetMap ; écarte ce qui porte une marque de la fédération, les tracés troués, les liaisons |
| `officiels.py` | Parc national des Cévennes, Dordogne (licence ouverte) |
| `neige.py` | Itinéraires de ski de randonnée de l'IGN, pistes de ski de fond d'OpenStreetMap |
| `traversees.py` | Recolle les tronçons, cherche refuges, gîtes, campings, commerces, eau et cols au bord du chemin |
| `planete/` | Le reste du monde se lit dans la planète officielle d'OpenStreetMap, en flux : itinéraires, chemins, lieux utiles (`lire.py`, puis `relations.py` et `lignes.py`) |
| `monde.py` | `balades EU`, `corridors EU`, `neige EU` : trie ce relevé pour un continent, avec la ville et le pays du départ (contours Natural Earth `ne_10m_admin_0_countries.geojson`, à poser dans le dossier de travail sous le nom `pays10m.json`) |
| `grands-europe.json` | Tenu à la main : les grandes traversées hors de France (`rel` : relations OpenStreetMap ; `Nom=Nom de la carte`, `Nom=` : plus loin du chemin) |
| `grands-monde.json` | Tenu à la main : les grandes traversées hors d'Europe (`retour` : on revient par le même chemin ; `saut` : plus long trait droit accepté, en mètres) |
| `copernicus.py` | Altitudes hors de France (Copernicus ; SRTM de la NASA pour l'Arménie et l'Azerbaïdjan, absents de l'édition publique) |
| `ranger.py` | Écrit `public/sentiers/` : `index.json` (comptes par pays, traversées), `pays/`, `fond.json`, `cases/`, `traces/`, `grands/`, `fond/` |

```bash
export SENTIERS_CACHE=<dossier de travail>
python3 -B docs/sentiers/balades.py ; python3 -B docs/sentiers/officiels.py ; python3 -B docs/sentiers/neige.py
python3 -B docs/sentiers/traversees.py            # ou : traversees.py gr20 tmb
python3 -B docs/sentiers/monde.py balades EU ; python3 -B docs/sentiers/monde.py corridors EU ; python3 -B docs/sentiers/monde.py neige EU
ZONE=EU python3 -B docs/sentiers/traversees.py    # ou : suivi de quelques noms
# Le reste du monde : pareil avec MO ; d'abord les chemins qui portent un nom (second passage de la planète, dans planete2/)
(cd $SENTIERS_CACHE/planete2 && CHEMINS=1 python3 -I lire.py && python3 -I lignes.py)
python3 -B docs/sentiers/ranger.py                # environ dix minutes la première fois (altitudes gardées ensuite)
```

## Licences

- OpenStreetMap : © les contributeurs, ODbL. Altitudes, chemins à pied calculés, ski de randonnée et fonds de carte : IGN, licence ouverte
  (le SCAN 25 n'est PAS libre : jamais utilisé).
- **GR®, GR®Pays et PR® sont des marques de la Fédération française de la randonnée, qui revendique aussi un droit sur leurs tracés**
  (<https://www.ffrandonnee.fr/la-federation/qui-sommes-nous/la-propriete-intellectuelle-federale>). On ne donne que des faits (nom, haltes,
  distances, montées calculées) et un trait pointillé entre les haltes : jamais le tracé exact, ni dans l'écran, ni dans les fichiers, ni en GPX.
- **Hors de France** : altitudes du modèle Copernicus GLO-30, « © DLR e.V. 2010-2014 et © Airbus Defence and Space GmbH 2014-2018, fourni par
  Copernicus, Union européenne et ESA » (mention obligatoire : mentions légales). Belgique (SGR, Grote Routepaden) et Pays-Bas (Wandelnet) : les associations
  se réservent leurs tracés, traités comme les GR® de France. Espagne : la FEDME publie les siens en CC BY 4.0
  (<https://www.idee.es/csw-inspire-idee/srv/api/records/spaignFEDME>), montrés et cités.
- Visorando et Whympr ne proposent pas de données à reprendre : seulement une recherche vers leur site.

## Limites à dire

Il manque des sentiers ; les montées et les temps sont calculés ; quand un tronçon est absent, la distance entre deux haltes est celle du chemin à pied
le plus court (IGN). Le topoguide et le balisage font foi. « Réputée » = passe par un lieu naturel très connu, pas une note.

Europe : au plus 150 balades par demi-degré (les boucles de village d'Allemagne noieraient le reste). Traversées laissées de côté, trop incomplètes sur la carte
libre : Bohusleden, Lofoten, traversée des Alpes du Tegernsee. Plusieurs autres ne sont données que sur leur partie continue, et leur sous-titre le dit.

**Monde** : hors d'Europe, les balades sont rarement dessinées comme des itinéraires ; les chemins de même nom sont donc mis bout à bout (`nommes`), gardés si
un seul tracé fait au moins 60 % du tout et si le nom dit la marche ou un lieu (sinon, seulement s'ils passent par un lieu réputé). Au plus 60 balades par
demi-degré. Loin de tout (`x`), un point tous les 12 km environ tient lieu de bivouac : rien n'y est connu. Laissés de côté : pays déconseillés par les Affaires
étrangères, et les traversées trop trouées sur la carte libre (Jeju, entre autres). Un trait droit est un passage que la carte n'a pas.
Conseils de la liste « hors d'Europe » : altitude (<https://www.inspq.qc.ca/sante-voyage/guide/risques/prevention-traitement-haute-altitude>,
<https://www.ffme.fr/wp-content/uploads/2019/06/mal-aigu-montagne.pdf>), permis et guides (<https://diplomatie.belgium.be/fr/pays/nepal/voyager-au-nepal-conseils-aux-voyageurs/transport-au-nepal>).

**Montées** : hors de France, comparées à l'IGN sur 350 balades, elles sortent environ 10 % plus basses.
Au bord d'une falaise, un point décalé de quelques mètres saute de toute la hauteur de la paroi ; `calme()` (commun.py) retire ces sauts.
Repères mesurés par des marcheurs : tour du Mont-Blanc 9 700 à 12 000 m (12 470), GR® 34 ~28 000 m. `cote` : adouci à moitié.
`haltes` renomme une halte sans vrai nom, `vue` choisit le lieu de la photo.
