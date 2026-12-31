# Les voyageurs illustrés et leurs arrivées

« Qui vient ? » (`TravelersStage`) et l'ouverture dessinée de secours (`LaunchAnimation`). Demande du propriétaire (31/12) : plus aucun
« bonhomme bâton », des enfants et des adolescents qui ne ressemblent pas aux adultes, une arrivée différente à chaque ajout,
et un bébé qui apparaît seulement en fondu.

## Les dessins

Sept planches Higgsfield (Nano Banana 3, 16:9), dans le style des pochettes (`assets/images/start`), données en référence :

1. **debout** : 7 adultes puis 4 enfants et 3 adolescents, de face, entiers, contour blanc d'autocollant ;
2. **petits** : 2 bébés assis, chien, chat, lapin, hamster, oiseau, tortue ;
3. **saut** : la planche 1 en référence, « mêmes personnages, même ordre, mêmes habits, en l'air, bras levés, heureux » ;
4. **appui** : la même, « ils viennent d'atterrir, genoux pliés, bras écartés » ;
5. **bêtes** : les animaux de la planche 2 en pleine course, l'oiseau en vol, et un parachute.

6. **assis** : la planche 1 en référence, « mêmes personnages, même ordre, assis dans un fauteuil roulant actif aux couleurs vives, souriants » ;
7. **bébés** : les deux bébés dans une poussette adaptée.

Les dessins assis (`…Sit.webp`) sont ceux d'une personne cochée « mobilité réduite » : le même voyageur, jamais un autre, jamais triste ni soigné.

Visages : ceux des personnages d'origine (petits yeux foncés, nez d'un trait, sourire simple), comme pour « Mon avatar ». Aucune
personne réelle. Puis :

    python3 -I docs/gang/decouper.py <debout.png> <petits.png> <saut.png> <appui.png> <betes.png> <assis.png> <bebes.png>

écrit `assets/images/gang/*.webp` et `src/ui/gangPictures.ts` (jamais à la main). Une planche dont le nombre de dessins ne tombe pas juste
est refusée. L'ordre des noms est en haut du script.

## Les mouvements

    npm install --ignore-scripts jolt-physics@1.1.2      (dans un dossier à part, jamais dans l'app)
    node docs/gang/physique.mjs <ce dossier>

Chutes, rebonds, galipettes et glissades sont calculés par Jolt Physics (licence MIT) et enregistrés dans
`src/features/trip/arrivalTracks.ts` ; l'app les rejoue. Le moteur lui-même n'est PAS dans l'app : les règles de sécurité du site refusent le
WebAssembly, et le JavaScript de l'iPhone ne sait pas le lire. Après un changement de mouvement, revoir `LANDS_AT` (`arrivals.ts`).

## Les avatars

Qui s'est fait un avatar rejoue les mêmes mouvements avec SES gestes (saut, réception, deux foulées, salut), dessinés par le code :
`src/domain/avatar/moves.ts`. Aucune image à fabriquer.
