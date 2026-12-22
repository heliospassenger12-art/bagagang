# Stations de ski d'Europe

Ce dossier fabrique `src/data/ski/resorts.ts`, la liste des stations que l'app propose dans « Où allez-vous ? »,
sur le globe (pastille « Ski ») et dans Activités (carte « Station de ski »).

**Le fichier `resorts.ts` est GÉNÉRÉ : on ne le modifie jamais à la main.** Tout se corrige dans `gen.py`,
puis on relance.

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

Relevé du 22/12/2026 : **845 stations, 35 pays**, fiches « station » de Wikidata seulement (`SKI_SOURCES=classes`).
Reste à faire : relire le relevé complet (avec les catégories de Wikipédia). Il ajoute les villages-stations
célèbres qui ne sont pas des « stations » sur Wikidata, surtout hors de France (Zermatt, Saint-Moritz, Cortina,
Ischgl…). Tant que ce n'est pas fait, ces noms se tapent à la main comme n'importe quelle destination.

## Ce que l'app ne sait pas (et ne doit jamais inventer)

- **Prix des forfaits, prix des logements, enneigement, nombre de pistes** : aucune source libre ne les donne,
  et ils changent chaque saison. L'app ouvre le **site officiel** de la station ou une **recherche web neutre**
  (« Prix des forfaits », « Plan des pistes », « Enneigement », « Logements »).
- **Restaurants, loueurs de skis, écoles de ski, pistes de luge, commerces** : ils viennent d'OpenStreetMap, avec le
  « catalogue du séjour » téléchargé pour chaque voyage (`src/domain/tripCatalog.ts`), pas de ce dossier.
- **« L'intégralité » des stations** : non. C'est « tout ce que Wikidata référence ». Une très petite station peut
  manquer ; une station sans point GPS ou sans nom en lettres latines est écartée (voir le relevé).

## Lancer

```bash
# relevé complet (long) — depuis la racine du projet
DEST_CACHE=<dossier de cache> python3 -I docs/ski/gen.py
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
   (`DESTINATION_COUNTRIES`), que les points sont en Europe et que les liens sont en https.
   Un pays nouveau s'ajoute dans `src/data/destinations.ts` ; sans relevé officiel de ses papiers d'entrée,
   il va dans `ENTRY_RULES_PENDING` (`src/data/entryRules.ts`) : l'app dit alors « pas encore relevé »
   et renvoie au site officiel, sans rien affirmer.
