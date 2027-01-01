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
| `ranger.py` | Écrit `public/sentiers/` : `index.json`, `cases/`, `traces/`, `grands/`, `fond/` |

```bash
export SENTIERS_CACHE=<dossier de travail>
python3 -B docs/sentiers/balades.py ; python3 -B docs/sentiers/officiels.py ; python3 -B docs/sentiers/neige.py
python3 -B docs/sentiers/traversees.py            # ou : traversees.py gr20 tmb
python3 -B docs/sentiers/ranger.py
```

## Licences

- OpenStreetMap : © les contributeurs, ODbL. Altitudes, chemins à pied calculés, ski de randonnée et fonds de carte : IGN, licence ouverte
  (le SCAN 25 n'est PAS libre : jamais utilisé).
- **GR®, GR®Pays et PR® sont des marques de la Fédération française de la randonnée, qui revendique aussi un droit sur leurs tracés**
  (<https://www.ffrandonnee.fr/la-federation/qui-sommes-nous/la-propriete-intellectuelle-federale>). On ne donne que des faits (nom, haltes,
  distances, montées calculées) et un trait pointillé entre les haltes : jamais le tracé exact, ni dans l'écran, ni dans les fichiers, ni en GPX.
- Visorando et Whympr ne proposent pas de données à reprendre : seulement une recherche vers leur site.

## Limites à dire

Il manque des sentiers ; les montées et les temps sont calculés ; quand un tronçon est absent, la distance entre deux haltes est celle du chemin à pied
le plus court (IGN). Le topoguide et le balisage font foi. « Réputée » = passe par un lieu naturel très connu, pas une note.

**Montées** : au bord d'une falaise, un point décalé de quelques mètres saute de toute la hauteur de la paroi ; `calme()` (commun.py) retire ces sauts.
Repères mesurés par des marcheurs : tour du Mont-Blanc 9 700 à 12 000 m (12 470), GR® 34 ~28 000 m. `cote` : adouci à moitié.
`haltes` renomme une halte sans vrai nom, `vue` choisit le lieu de la photo.
