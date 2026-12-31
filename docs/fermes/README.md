# Lieux fermés

`fermes.json` : les lieux que l'app ne propose plus. Tenu **à la main**.

- `fermes` : une fiche Wikidata (`Q1898465`) ou une ligne d'OpenStreetMap (`w24014232`) → `[nom, raison, date à revoir, source]`.
  La date (« 2027-06 ») n'est là que pour un lieu qui doit rouvrir ; vide sinon.
  Y vont aussi les rares lieux ouverts mais réservés aux adultes, que la carte range parmi les spas : la raison le dit.
- `gardes` : relus et **gardés** (une ruine, un château vide, une gare devenue musée se visitent), pour ne pas les rejuger à chaque relevé.
  Avec une date : ouvert aujourd'hui, mais des travaux sont annoncés.

```bash
python3 -I docs/fermes/fermes.py                      # retire ces lieux de tous les fichiers fabriqués (sans réseau, relançable)
python3 -I docs/fermes/fermes.py relever <dossier>    # demande à Wikidata les nouvelles fermetures : a-juger.json et a-revoir.json
```

Rien n'entre tout seul dans la liste : Wikidata dit « fermé » d'une gare devenue musée comme d'un zoo disparu. Chaque lieu de `a-juger.json` se
vérifie (site officiel, presse) puis s'écrit dans `fermes` ou dans `gardes`. Un lieu rouvert : l'enlever de `fermes`, puis refaire le fichier
qui le montrait (le programme ne remet jamais rien).

Une ligne d'OpenStreetMap se retire par **son** identifiant, jamais par sa fiche Wikidata : à Shiraoi, au Japon, le nouveau musée des Aïnous porte
la fiche de l'ancien.

Première liste : 31 décembre 2026. 389 lieux que Wikidata disait fermés ont été relus un par un, et les grands musées en travaux cherchés dans la
presse. L'app écarte aussi, toute seule, un lieu dont la fiche OpenStreetMap dit elle-même « fermé » : `src/domain/closedPlaces.ts`.
