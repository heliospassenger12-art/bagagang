# Les 100 destinations d'Europe de BagaGang

`top100.json` : la liste, par lots de 10. `gen.py` : le programme qui remplit le catalogue de l'app.
`releves/<ville>.json` : ce qui a été trouvé pour chaque ville (lieux gardés ET lieux écartés, avec la raison), pour relecture.
`src/data/catalog/generated.ts` est GÉNÉRÉ : ne jamais le modifier à la main.

## Comment la liste a été faite

Aucune source publique ne classe 100 destinations d'Europe. La liste croise :
- le « Top 100 City Destinations Index 2025 » d'Euromonitor (Paris 1re, Madrid 2e, Rome 4e, Milan 5e, Amsterdam 7e, Barcelone 8e) ;
- les nuitées par ville et par région d'Eurostat (Paris, Rome, Berlin en tête des villes ; Canaries, côte croate,
  Baléares en tête des régions ; îles grecques pour l'intensité touristique).
Au-delà des 30 premières, l'ordre est un choix de la rédaction (notoriété, équilibre entre pays, îles et côtes).

## D'où viennent les lieux (rien n'est inventé)

1. Wikipédia (fr, en) : articles situés autour du centre de la ville, les plus cités d'abord.
2. Wikidata (licence CC0) : nature du lieu, coordonnées, photo, nombre de langues de Wikipédia qui en parlent.
   Ce nombre mesure la NOTORIÉTÉ : il trie les lieux et donne les étoiles (90 langues et plus : 5 ; 55 : 4 ; 30 : 3 ; sinon 2).
3. Texte : début de l'article Wikipédia en français (CC BY-SA 4.0), crédité sur la fiche du lieu dans l'app.
4. Photo : fichier Wikimedia Commons de la fiche Wikidata ; l'app lit elle-même l'auteur et la licence.

Ni prix, ni horaires, ni adresse, ni durée de visite : ces sources ne les donnent pas, ils restent vides.
Pas de restaurants ni de bars non plus (aucune source libre ne dit lesquels sont bons) : l'app les propose en direct
avec OpenStreetMap. Concerts et spectacles datés restent cherchés en direct (Ticketmaster), jamais stockés ;
les grands rendez-vous qui reviennent chaque année ont leur propre relevé (voir « Rendez-vous éphémères »).
Les lieux écrits à la main (Rome, Paris, Barcelone, Lisbonne, Londres, Amsterdam) sont gardés et passent en premier ;
le programme n'ajoute jamais un lieu qui y figure déjà.

## Rendez-vous éphémères (fêtes, festivals, marchés de Noël, compétitions)

`events.json` (une ligne par rendez-vous) → `events.py` → `src/data/catalog/seasonalEvents.ts` (GÉNÉRÉ).
Dans l'app, ils sont rangés à part des lieux, avec l'étiquette « Éphémère ».

- Chaque ligne cite MOT POUR MOT la phrase de l'article Wikipédia (fr) qui donne la période (`quote` ou `quotes`).
  `events.py` relit l'article et REFUSE la ligne si la phrase n'y est pas. Rien n'est écrit de mémoire.
- La période (`window`) est une RÈGLE, pas une date d'édition : jours fixes, jours comptés depuis Pâques,
  « dernier lundi d'août », ou période habituelle sans jour (« fin septembre »). L'app affiche toujours
  « à vérifier » et propose une recherche web.
- L'article ne donne pas clairement la période, ou se contredit : pas de ligne. On peut écrire moins précis que
  l'article (« juin »), jamais plus précis.
- Outils : `events.py find "mots"` (titre exact d'un article), `events.py scout "Titre"` (phrases qui parlent de
  dates), `events.py grep "Titre" "mot"`, puis `events.py` seul pour vérifier et écrire le fichier.
- Limite connue : seulement les grands rendez-vous qui ont un article Wikipédia en français. Les petites fêtes
  locales demandent un agenda (DATAtourisme, OpenAgenda), donc un compte et une clé que seule la propriétaire
  peut créer. Boutiques éphémères, matchs de championnat : aucune source libre, l'app ouvre une recherche web.

Les programmes s'annoncent à Wikipédia sous un nom générique (`catalog-builder/1.0`), sans nom ni adresse.

## Faire un lot

1. Compléter les 10 lignes du lot dans `top100.json` (`wiki` = titre de l'article Wikipédia fr, `key`, `aliases`, `tz`, `radiusKm`).
   Pour une île voisine d'une autre, `bounds` (`minLat`, `maxLat`, `minLon`, `maxLon`) empêche de prendre les lieux de l'île d'à côté.
2. `DEST_CACHE=<dossier> python3 -I docs/destinations/gen.py <numéro du lot>` (Wikipédia limite le débit : environ 5 minutes par ville).
3. Relire `releves/<ville>.json` (surtout `rejected` : un lieu célèbre écarté à tort ?), corriger les mots de `gen.py` si besoin.
   Les corrections à la main sont dans `gen.py`, jamais dans le fichier généré :
   - `REJECTED_NAMES` : un faux lieu (organisation, lieu détruit, pont d'autoroute, tour de bureaux…), par son nom,
     ou par sa fiche Wikidata (`Q…`) quand d'autres villes portent le même nom ;
   - `FORCED_KINDS` : un lieu célèbre écarté parce que son type ne dit rien (« bâtiment de Bergen », « montagne
     norvégienne »). On ne donne que son GENRE, par fiche Wikidata ; tout le reste vient toujours de Wikipédia ;
   - `DISTINCT` : deux lieux différents à moins de 60 m, que le programme prenait pour un doublon ;
   - `KIND_FIXES` : un genre mal trouvé.
   Doublons : deux lieux à moins de 400 m qui partagent un mot sont pris pour le même. Le nom de la ville et les
   mots de tous les jours (« maison », « château », « théâtre »…) ne comptent pas : sans cela « Château de Riga »
   passait pour un doublon de « Cathédrale de Riga ». Cette règle date du lot 9 : les lots 1 à 8 sont à rejouer
   (voir « À faire »).
   `DEST_MAX_BATCH=9` n'écrit que les lots 1 à 9 (pendant que le suivant se relève encore).
4. `npm run typecheck` et `npm test`, vérifier transports (`docs/transports`) et aéroports (`docs/aeroports`) des 10 villes.

## Avancement

- Lyon et Strasbourg, relevé APPROFONDI (24 décembre 2026, pour deux testeurs) : 129 et 94 lieux au lieu de 25 et 15. Dans `top100.json` : `"deep": true` (cinq fois plus de pages lues, quarante mots de titre en plus), `minLangs` 2, `perCity` 150, `capScale` 4 (plafonds par genre multipliés). Relus à la main dans `gen.py` : `FORCED_KINDS` (Vieux Lyon, Fourvière, Hôtel-Dieu, place des Terreaux, Grande Île, Neustadt, maison Kammerzell, Parlement européen…), `DISTINCT` (faux doublons : Palais Rohan et ses musées, tour métallique de Fourvière…), `KEEP_ANYWAY` (lieu à visiter que peu de langues décrivent : Maison des Canuts, place du Marché-Gayot…), `REJECTED_NAMES` (tours de bureaux, voies, lieux disparus, un restaurant, un attentat pris pour un marché). `DEST_ONLY=lyon,strasbourg` ne relève que ces villes. Limite : un lieu sans coordonnées sur son article n'est pas trouvé (l'Opéra de Lyon, le théâtre des Célestins).
- Lot 1 (Paris, Londres, Rome, Barcelone, Madrid, Amsterdam, Istanbul, Milan, Berlin, Vienne) : fait le 21 décembre 2026.
- Toscane (Florence, Pise, Sienne, Lucques, San Gimignano, Arezzo, Volterra, Cortone, Val d’Orcia, Montepulciano, Chianti,
  Pistoia, Prato, Livourne, Versilia, île d’Elbe, Maremme, Massa et Carrare, plus « Toscane » qui réunit le tout) : fait le 22 décembre 2026.
- Lot 10 (Thessalonique, Paphos, Antalya, Bodrum, Sofia, Bucarest, Belgrade, Kotor, Tirana, Gdańsk) : fait le 22 décembre 2026. 167 lieux publiés. Bodrum : 2 lieux seulement, donc pas publiée (il en faut 3) ; Antalya : 5, Paphos : 8, Kotor : 10. 58 lieux célèbres rangés à la main (`FORCED_KINDS` : la basilique Saint-Dimitri, Skadarlija, la Grue de Gdańsk, les bouches de Kotor…), 9 lieux voisins distingués (`DISTINCT`), 25 faux lieux écartés à la relecture (stades, tours de bureaux, ponts routiers, bâtiments disparus ou encore en projet). Paphos : l'article lu est « Paphos (ville) » (« Paphos » est une page d'homonymes).
- Lot 9 (Split, Zagreb, Ljubljana, Bratislava, Tallinn, Riga, Vilnius, Reykjavik, Bergen, Göteborg) : fait le 22 décembre 2026. 201 lieux. Split : 7 lieux, Bergen : 10. 40 lieux célèbres rangés à la main (`FORCED_KINDS` : Bryggen, le Triple pont de Ljubljana, Harpa…).
- Lot 8 (Cologne, Düsseldorf, Dresde, Salzbourg, Innsbruck, Bruges, Anvers, Rotterdam, Luxembourg, Lucerne) : fait le 22 décembre 2026. Düsseldorf : 5 lieux seulement (les tours de télévision, comme la Rheinturm, ne sont pas reconnues par le programme). 13 faux lieux écartés à la relecture (pont effondré, patinoire disparue, tours de bureaux…).
- Lot 7 (Grenade, Bilbao, Cordoue, Saint-Sébastien, Alicante, Lanzarote, Fuerteventura, Minorque, Sardaigne, Malte) : fait le 22 décembre 2026. Alicante : 3 lieux seulement. Lanzarote et Fuerteventura : `bounds` pour ne pas mélanger les deux îles.
- Lot 6 (Bordeaux, Strasbourg, Toulouse, Bologne, Turin, Vérone, Côte amalfitaine, Palerme) : fait le 22 décembre 2026. Cinque Terre : un seul lieu sûr, non publiée.
- Lot 5 (Santorin, Mykonos, Ibiza, Tenerife, Grande Canarie, Crète, Rhodes, Corfou, Madère, Algarve) : fait le 22 décembre 2026.
- Lot 4 (Malaga, Lyon, Marseille, Hambourg, Francfort, Zurich, Genève, Oslo, Helsinki, Varsovie) : fait le 22 décembre 2026.
- Lot 3 (Nice, Séville, Naples, Édimbourg, Bruxelles, Stockholm, Cracovie, Palma de Majorque, Valence, Dubrovnik) : fait le 22 décembre 2026.
- Lot 2 (Prague, Lisbonne, Venise, Athènes, Budapest, Dublin, Munich, Copenhague, Porto) : fait le 22 décembre 2026.


## À faire

- Rejouer les lots 1 à 8 avec la règle des doublons corrigée (lot 9) : elle écartait à tort des lieux très connus
  voisins d'un autre (cathédrale Saint-Guy de Prague, Alcazar de Séville, musée de l'Acropole, Dôme de Pise…).
  Les réponses de Wikipédia sont en mémoire (`DEST_CACHE`) : c'est rapide, mais chaque lieu qui réapparaît est à relire
  (un événement ou une organisation peut ressortir avec eux).
- Villes pauvres (moins de 10 lieux) : relire leur liste `rejected` et ranger à la main les lieux célèbres (`FORCED_KINDS`).
