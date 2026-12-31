# Accès en fauteuil roulant (PMR)

Demande du propriétaire (31/12/2026) : adapter toute l'app, et les activités, aux personnes à mobilité réduite.
Règle d'or : **on ne montre que ce qui est écrit**. Rien n'est déduit du genre d'un lieu ; on ne dit jamais qu'une activité n'est « pas pour vous ».

## Les trois sources

| Source | Licence | Ce qu'on y prend |
| --- | --- | --- |
| [OpenStreetMap](https://www.openstreetmap.org/copyright), planète du 21/12/2026 | ODbL | `wheelchair`, `toilets:wheelchair`, arrêts et gares, toilettes adaptées ouvertes à tous, magasins de matériel médical |
| [Acceslibre](https://www.data.gouv.fr/datasets/acceslibre), base publique française | Licence Ouverte 2.0 | entrée, marches, rampe, ascenseur, toilettes (la règle est écrite en tête de `acceslibre.py`) |
| Wikidata, propriété P2846 | CC0 | accès des lieux connus |

Deux sources qui se contredisent (oui / non) : on ne dit rien, l'écran affiche « à vérifier ». Sinon, la plus prudente.
Acceslibre est rapproché par le nom ET la distance (même nom à moins de 120 m, nom contenu à moins de 60 m avec un mot qui compte).

## Refaire

1. `planete.py` (et `planete.cpp`) : lecture de la planète, dossier `planete/`.
2. `acceslibre.py <csv> acceslibre.tsv`.
3. `wikidata.csv` : `SELECT ?i ?v WHERE { ?i wdt:P2846 ?v }` sur query.wikidata.org.
4. `ACCES=<dossier> NODE_OPTIONS=--max-old-space-size=9000 node scripts/stay/acces.mjs`, à relancer après tout script qui refait `public/france`,
   `public/monde`, `public/stay`, `public/neige` ou `public/lieux`. Le refaire deux fois ne change rien.

Écrit : colonne des faits (`A` accessible, `P` en partie, `N` non, `T` toilettes adaptées ; `src/domain/access.ts`), 4e case d'un arrêt dans
`public/stay/trajets`, dernière case de `public/lieux` (la case d'avant vaut `0` quand le lieu n'est pas insolite), `src/data/catalog/placeAccess.ts`.

Connu au 31/12/2026 : 132 770 lieux sur 557 226 en France, 380 015 sur 4 783 698 dans le monde, 79 847 arrêts sur 290 684.

## Les règles officielles lues (31/12/2026)

- Assistance dans les transports, délais et droits : [Your Europe](https://europa.eu/youreurope/citizens/travel/transport-disability/reduced-mobility/index_fr.htm).
  Avion 48 h, train 24 h (36 h dans certains pays), car 36 h (250 km ou plus), bateau 48 h → `src/domain/assistance.ts`.
- Avion, batterie et poids du fauteuil : [ministère chargé des transports](https://www.ecologie.gouv.fr/aviation-droits-des-personnes-handicapees-et-des-personnes-mobilite-reduite).
- Stationnement avec la carte : [Service Public](https://www.service-public.gouv.fr/particuliers/vosdroits/F34049).
- Services adaptés : [Mobistras](https://www.cts-strasbourg.eu/fr/nous-connaitre/notre-reseau/transports-a-la-demande/mobistras/) (Strasbourg),
  [Optibus](https://www.optibus.fr/fr/) (Lyon ; contrat jusqu'au 31/12/2026, à revérifier), [Sibra Access](https://mobilites.grandannecy.fr/sibra-access-1419) (Annecy)
  → `src/data/transport/adapted.ts`, tenu à la main. Une ville absente : recherche web, jamais une adresse devinée.
- SNCF et TCL refusent la lecture automatique : rien n'en est affirmé.
