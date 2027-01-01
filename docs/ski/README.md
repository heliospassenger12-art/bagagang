# Stations de ski du monde entier

Ce dossier fabrique `src/data/ski/resorts.ts` (Europe), `resortsAmerica.ts` (Amérique), `resortsAsia.ts` (Asie) et `resortsSouth.ts` (Océanie et Afrique), la liste des stations que l'app propose dans « Où allez-vous ? »,
sur le globe (pastille « Ski ») et dans Activités (carte « Station de ski »).

**Ces quatre fichiers sont GÉNÉRÉS : on ne les modifie jamais à la main.** Tout se corrige dans `gen.py`,
puis on relance. Une station que Wikidata range parmi les montagnes (Coronet Peak, Mont Hutt) s'ajoute dans `MOUNTAINS` ; `index.ts › FULL_NAME`
garde en entier le nom d'une station qui a le nom court d'une vraie ville (Brighton, Alta).

## D'où viennent les stations

1. **Wikidata** (licence CC0) : toutes les fiches dont la nature est « station de sports d'hiver »
   (les deux classes écrites en tête de `gen.py`, vérifiées à chaque lancement).
2. **Les catégories de Wikipédia** (français et anglais), pays d'Europe seulement : articles rangés sous
   « Station de sports d'hiver par pays ». Ce parcours est long (plusieurs heures quand Wikipédia limite
   les demandes) ; `SKI_SOURCES=classes` le saute.

Pour chaque station, on ne garde que des faits **stables** lus sur sa fiche Wikidata :
nom, pays, point GPS, altitude (bas et haut du domaine quand ils y sont), site officiel (https seulement),
article Wikipédia en français, autres noms.

Le site officiel n'est pas donné quand la fiche est aussi celle d'une **commune** (son site est celui de la
mairie), ni quand l'adresse est l'accueil d'un site de mairie : l'app propose alors seulement ses recherches web.

## État du relevé

Relevé du 22/12/2026 : **1 670 stations, 40 pays** — 836 fiches « station » de Wikidata et 834 lieux rangés
parmi les stations dans les catégories de Wikipédia (fr et en) : villages-stations (Zermatt, Saint-Moritz,
Cortina, Ischgl…), montagnes et cols où l'on skie (Zugspitze, Kitzsteinhorn, Uludağ…).

Amérique, relevé du 01/01/2027 : **553 stations, 5 pays** (États-Unis, Canada, Chili, Argentine, Mexique), mêmes règles, détail dans
`releve-amerique.json`. Au sud de l'équateur, la saison va de juin à septembre (`skiSeason`).

Asie, relevé du 01/01/2027 (`SKI_ZONE=asie`) : **301 stations**, dont 230 environ au Japon ; la Turquie et l'ouest de la Russie restent dans la
liste d'Europe (jamais deux fois la même fiche). Noms en majuscules remis en minuscules, trois fautes de frappe corrigées (`MISSPELT`).

Règles du relevé complet (toutes dans `gen.py`, chacune avec sa raison dans `releve.json`) :

- **Village, commune, hameau** rangé parmi les stations : gardé (`SETTLEMENT_WORDS`), sauf **grande ville** de plus
  de 50 000 habitants (`CITY_POPULATION` : Annecy, Tromsø, Lahti… on y skie à côté, ce n'est pas une station).
- **Montagne, col, vallée, fiche sans nature** : gardé seulement si le TEXTE de son article parle de ski au moins
  une fois, hors catégories, notes et bandeaux (`speaks_of_ski`). 25 fiches écartées ainsi (Nebelhorn, Fellhorn,
  Val di Sole… : l'article français n'en dit rien ; on n'ajoute pas ce que la source ne dit pas).
- **Ce qui n'est pas un lieu où l'on séjourne** est écarté par sa nature, comparée en MOTS ENTIERS (`TYPE_SKIP` :
  remontée, piste, tremplin, glacier, entreprise, compétition…). En mots entiers : « lac » ne doit pas écarter
  « place with town rights », ni « human » un « human settlement ».
- **« Anciennes stations »** : une station rangée par Wikipédia dans une catégorie « ancienne / defunct / former »
  est écartée, même si elle est aussi rangée ailleurs (`CATEGORY_CLOSED`). Quelques petites stations rouvertes
  ou encore actives peuvent manquer pour cette raison.
- **Massif entier, col au milieu d'un domaine, site olympique, projet, piste couverte** : relus à la main et
  écartés dans `REJECTED` quand l'article dit lui-même que la vraie station est ailleurs (et qu'elle est dans la liste).
- **Doublons** : même nom et même pays, à moins de 5 km entre deux fiches « station », 15 km dès qu'une des deux
  vient des catégories ; « Mont Erciyes » et « Erciyes », « Cairn Gorm » et « Cairngorm » sont le même nom (`name_key`).

Limites connues : une station peut encore apparaître sous deux noms différents (le village et son domaine,
« Kitzbühel » et « KitzSki ») ; deux pistes couvertes (Madrid Snowzone, Golden Stadium) n'ont pas pu être
vérifiées (Wikipédia en allemand injoignable d'ici) et sont restées.

## Ce que l'app ne sait pas (et ne doit jamais inventer)

- **Prix des forfaits, prix des logements, enneigement, nombre de pistes** : aucune source libre ne les donne,
  et ils changent chaque saison. L'app ouvre le **site officiel** de la station ou une **recherche web neutre**
  (« Prix des forfaits », « Plan des pistes », « Enneigement », « Logements »).
- **Restaurants, loueurs de skis, écoles de ski, pistes de luge, commerces** : ils viennent d'OpenStreetMap, avec le
  « catalogue du séjour » téléchargé pour chaque voyage (`src/domain/tripCatalog.ts`), pas de ce dossier.
- **« L'intégralité » des stations** : non. C'est « ce que Wikidata et Wikipédia référencent ». Une très petite
  station peut manquer ; une station sans point GPS (115) ou sans nom en lettres latines (43) est écartée (voir le relevé).

## Lancer

```bash
# relevé complet (long) — depuis la racine du projet
DEST_CACHE=<dossier de cache> python3 -I docs/ski/gen.py
# l'Amérique
SKI_ZONE=amerique DEST_CACHE=<dossier de cache> python3 -I docs/ski/gen.py
# puis les fuseaux (sans Internet)
node docs/ski/fuseaux.mjs
# relevé rapide : seulement les fiches « station » de Wikidata
DEST_CACHE=<dossier de cache> SKI_SOURCES=classes python3 -I docs/ski/gen.py
```

Le programme écrit `src/data/ski/resorts.ts` et `docs/ski/releve.json` (ce qui est gardé par pays, ce qui est
écarté et pourquoi, la date).

## Relire

1. Ouvrir `releve.json` : nombre par pays, raisons d'écart, stations venues des catégories (« à relire »).
2. Une fiche fausse ou hors sujet (pays incohérent, simple remontée, entreprise…) s'écarte dans `REJECTED`
   de `gen.py`, avec la raison. **On ne corrige pas un fait à la place de Wikidata** : on écarte la fiche.
3. Ne jamais écrire un numéro de fiche (« Q… ») de mémoire : le copier depuis le relevé.
4. `npm test` : `src/data/ski/resorts.test.ts` vérifie que chaque pays d'une station est connu de l'app
   (`ALL_COUNTRIES`), que les points sont en Europe ou en Amérique et que les liens sont en https.
   Un pays nouveau s'ajoute dans `src/data/destinations.ts` ; sans relevé officiel de ses papiers d'entrée,
   il va dans `ENTRY_RULES_PENDING` (`src/data/entryRules.ts`) : l'app dit alors « pas encore relevé »
   et renvoie au site officiel, sans rien affirmer.
