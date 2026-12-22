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
4. `npm run typecheck` et `npm test`, vérifier transports (`docs/transports`) et aéroports (`docs/aeroports`) des 10 villes.

## Avancement

- Lot 1 (Paris, Londres, Rome, Barcelone, Madrid, Amsterdam, Istanbul, Milan, Berlin, Vienne) : fait le 21 décembre 2026.
- Toscane (Florence, Pise, Sienne, Lucques, San Gimignano, Arezzo, Volterra, Cortone, Val d’Orcia, Montepulciano, Chianti,
  Pistoia, Prato, Livourne, Versilia, île d’Elbe, Maremme, Massa et Carrare, plus « Toscane » qui réunit le tout) : fait le 22 décembre 2026.
- Lot 8 (Cologne, Düsseldorf, Dresde, Salzbourg, Innsbruck, Bruges, Anvers, Rotterdam, Luxembourg, Lucerne) : fait le 22 décembre 2026. Düsseldorf : 5 lieux seulement (les tours de télévision, comme la Rheinturm, ne sont pas reconnues par le programme). 13 faux lieux écartés à la relecture (pont effondré, patinoire disparue, tours de bureaux…).
- Lot 7 (Grenade, Bilbao, Cordoue, Saint-Sébastien, Alicante, Lanzarote, Fuerteventura, Minorque, Sardaigne, Malte) : fait le 22 décembre 2026. Alicante : 3 lieux seulement. Lanzarote et Fuerteventura : `bounds` pour ne pas mélanger les deux îles.
- Lot 6 (Bordeaux, Strasbourg, Toulouse, Bologne, Turin, Vérone, Côte amalfitaine, Palerme) : fait le 22 décembre 2026. Cinque Terre : un seul lieu sûr, non publiée.
- Lot 5 (Santorin, Mykonos, Ibiza, Tenerife, Grande Canarie, Crète, Rhodes, Corfou, Madère, Algarve) : fait le 22 décembre 2026.
- Lot 4 (Malaga, Lyon, Marseille, Hambourg, Francfort, Zurich, Genève, Oslo, Helsinki, Varsovie) : fait le 22 décembre 2026.
- Lot 3 (Nice, Séville, Naples, Édimbourg, Bruxelles, Stockholm, Cracovie, Palma de Majorque, Valence, Dubrovnik) : fait le 22 décembre 2026.
- Lot 2 (Prague, Lisbonne, Venise, Athènes, Budapest, Dublin, Munich, Copenhague, Porto) : fait le 22 décembre 2026.
