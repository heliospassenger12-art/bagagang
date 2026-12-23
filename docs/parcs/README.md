# Grands parcs de loisirs d'Europe

Ce dossier fabrique `src/data/catalog/farParks.ts` : les parcs d'attractions, parcs aquatiques, zoos et
aquariums célèbres d'Europe, pour que l'app puisse proposer un parc **loin** d'une ville (plus de 25 km).

**Le fichier `farParks.ts` est GÉNÉRÉ : on ne le modifie jamais à la main.** Tout se corrige dans `gen.py`
(liste `REJECTED` pour écarter une fiche, `KIND_FIXES` pour un genre), puis on relance :

    DEST_CACHE=<dossier> python3 -I docs/parcs/gen.py

`DEST_CACHE` garde les réponses sur le disque : après un arrêt, le programme reprend où il en était.
Wikidata limite les demandes (réponse 429) : le programme attend et redemande, un relevé complet peut
prendre plus d'une heure.

## D'où viennent les parcs

1. **Wikidata** (licence CC0) : les fiches dont la nature est une des classes écrites en tête de `gen.py`
   (parc d'attractions, parc à thèmes, parc aquatique, parc zoologique, parc safari, aquarium public…).
   Les numéros des classes ont été trouvés par la recherche de Wikidata et leur libellé est relu à chaque
   lancement : rien n'est écrit de mémoire.
2. **Wikipédia en français** (CC BY-SA 4.0) : les premières phrases de l'article, pour le texte.

## Ce qui est gardé

- **Célèbre** : au moins `MIN_LANGS` langues de Wikipédia ont un article, dont le français. Le seuil est de
  **8 langues** : celui des destinations (12) ne donnait qu'une centaine de parcs en Europe.
- Un pays d'Europe (continent lu sur Wikidata) et un point GPS dans le cadre `PARK_BOX`
  (Canaries, Madère et Açores compris ; pas d'outre-mer lointain ni de Russie d'Asie).
- Pas fermé : ni date de fermeture, ni état d'usage « fermé », ni « ancien » dans la description de la fiche.
- Un vrai lieu à visiter : pas une chaîne, un événement, des montagnes russes seules ; une partie (P361) d'un
  ensemble déjà gardé est écartée (le parc Disneyland dans Disneyland Paris).
- Pas de doublon : deux fiches à moins de 300 m, ou du même nom, n'en font qu'une (la plus connue).

Étoiles = notoriété (90 langues et plus → 5, 55 → 4, 30 → 3, sinon 2). Photo = fichier Commons de la
fiche Wikidata. **Jamais de prix, d'horaires, d'adresse ni de durée** : ces sources ne les donnent pas.

## État du relevé

Relevé du 23/12/2026 : **153 parcs, 33 pays** — 61 parcs d'attractions, 78 zoos, 12 aquariums, 2 parcs
aquatiques (Wikidata en range très peu sous cette nature, et peu sont décrits dans 8 langues). 98 ont au
moins 12 langues. Aucun n'atteint 55 langues : les étoiles vont de 2 à 3.

## Relecture

`releve.json` liste les parcs gardés et les fiches écartées, chacune avec sa raison (les fiches de moins
de `NEAR_LANGS` langues sont seulement comptées). La liste finale a été relue à l'œil ; ce qui n'est pas
un parc de loisirs ouvert au public est dans `REJECTED`, avec la raison.

## Limites, à dire

- C'est « ce que Wikidata range parmi les parcs et que beaucoup de Wikipédia décrivent », pas tous les
  parcs d'Europe. Un parc sans point GPS ou sans article en français manque.
- « Ouvert » = aucun signe de fermeture sur Wikidata le jour du relevé. Une fermeture récente, pas encore
  écrite sur Wikidata, n'est pas vue.
- La distance à une ville (plus de 25 km) n'est pas calculée ici : c'est l'écran qui la calcule.
