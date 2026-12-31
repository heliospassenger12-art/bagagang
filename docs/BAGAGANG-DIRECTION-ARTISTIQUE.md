# BagaGang — direction artistique

> Document de référence pour tous les visuels de l'app. Planche visuelle : `docs/bagagang-planche.png`.
> Aperçu de l'animation d'ouverture : `docs/ouverture-bagagang.gif`.

## 1. L'idée

**« Le gang des bagages ».** Une bande de valises qui part ensemble à l'aventure.
Chaque valise est différente (taille, couleur, autocollants), comme chaque personne du groupe,
mais elles avancent ensemble. C'est l'esprit de l'app : partir à plusieurs sans prise de tête.

- **Ton** : joyeux, complice, détendu, jamais enfantin. On parle comme un ami qui organise bien.
- **Trois mots** : ensemble, léger, malin.
- **À éviter** : le luxe froid, les photos de banque d'images, le style « agence de voyage », les dégradés criards.

## 2. Accroches

| Usage | Français | Anglais |
| --- | --- | --- |
| Principale | Partez en bande, sans prise de tête | Pack together. Go together. |
| App Store (sous-titre, 30 signes max) | Le voyage à plusieurs, simple | Group trips, made easy |
| Réseaux sociaux | Tout le voyage du gang, dans une seule app | The whole crew's trip, in one app |
| Variante fun | Qui ramène quoi ? BagaGang sait. | Who packs what? BagaGang knows. |

## 3. Couleurs

Les couleurs de l'app ne changent pas (Lagon et Corail existent déjà). On ajoute **Soleil**.
Les codes sont dans `src/ui/brand.ts`.

| Nom | Code | Rôle |
| --- | --- | --- |
| Lagon | `#0A7E8C` | Couleur principale : fond de l'icône, de l'ouverture, boutons |
| Lagon profond | `#06606B` | Ombres, contours sur fond Lagon |
| Corail | `#F2603F` | Valise du milieu, accents, appels à l'action secondaires |
| Soleil | `#FFC94A` | « Gang » dans le logo, autocollants, petites touches de fête |
| Sable | `#F7F4EF` | Fond clair, texte sur fond Lagon |
| Nuit | `#0B1418` | Fond sombre, poignées et roulettes |

Proportions conseillées sur un visuel : 60 % Lagon ou Sable, 25 % Corail, 10 % Soleil, 5 % Nuit.

## 4. Typographie

- **Logo et titres de marque** : **Fredoka Bold** (Google Fonts, licence libre OFL). Ronde, épaisse, sympathique.
  Déjà ajoutée à l'app (`@expo-google-fonts/fredoka`).
- **Textes de l'app** : la police du téléphone (San Francisco sur iPhone), inchangée : lisible et native.
- **Écriture du nom** : toujours **BagaGang** (B et G majuscules, en un mot), en trois couleurs :
  - sur fond clair (Sable, blanc, nuage) : « Bag » en Lagon (ou Nuit), le deuxième « a » en **Soleil**, « Gang » en Corail ;
  - sur fond Lagon ou Nuit : « Bag » en Sable, le deuxième « a » en **Corail**, « Gang » en Soleil.
  Le deuxième « a » prend toujours la couleur de la charte qui n'est pas déjà dans « Gang ».

## 5. Logo

- **Symbole** : trois valises côte à côte, de tailles différentes (jaune, corail au milieu plus grande, sable),
  poignées et roulettes noires, un autocollant rond sur chacune.
  C'est le même dessin que l'animation d'ouverture (`src/features/launch/Suitcase.tsx`).
- **Logo complet** : le symbole au-dessus du nom.
- **Sur fond clair**, la troisième valise passe en Lagon (le Sable disparaîtrait) ; **sur fond Nuit**, poignées et
  roulettes passent en Sable.
- **Icône d'app** (refaite le 28/12) : « BagaGang » écrit en Fredoka sur deux lignes, Lagon, Soleil et Corail, sur fond crème ; `docs/logo/`.
- **Zone de protection** : laisser autour du logo au moins la largeur d'une roulette × 3.
- **Ne pas faire** : déformer, ajouter une ombre portée, changer l'ordre des couleurs, écrire « Bagagang » ou « BAGAGANG ».

La version définitive du symbole sera redessinée en vectoriel par Higgsfield (Recraft), puis remplacera le dessin provisoire.

## 6. Animation d'ouverture (faite, sans crédit)

1,84 seconde au total, dessinée en code (fluide, légère, marche hors ligne) :

1. 0,0 s — les quatre voyageurs de l'écran d'accueil sont debout autour d'une valise corail ;
2. 0,1 s — ils sautent dans la valise l'un après l'autre (en arc, en rapetissant) ; la valise se tasse sous le poids ;
3. 0,6 s — la valise décolle comme un avion et part en haut à droite, en laissant une traînée de fumée blanche ;
4. 1,1 s — la fumée se rassemble en un nuage ;
5. 1,2 s — « BagaGang » apparaît dans le nuage (Bag en Lagon, le deuxième « a » en Soleil, Gang en Corail) ;
6. 1,56 s — tout s'efface sur l'app.

Un toucher la passe. Avec « Réduire les animations » (réglage de l'iPhone), seul le nuage avec le nom s'affiche,
sans mouvement, puis s'efface. Elle ne se joue qu'à l'ouverture de l'app, pas quand on y revient.
Les voyageurs sont ceux de « Qui vient ? » (`src/ui/gangPictures.ts`, planches et consignes dans `docs/gang/`).

## 7. Visuels à générer avec Higgsfield (en attente de la recharge)

Crédits restants au moment de l'écriture : **1**. Besoin total estimé : **≈ 150 crédits**.
On génère d'abord les étapes 1 et 2 (logo, icône), on valide ensemble, puis le reste dans le même style.

| # | Visuel | Modèle | Réglages | Nombre | Crédits |
| --- | --- | --- | --- | --- | --- |
| 1 | Symbole et logo, pistes | Recraft V4.1 (vectoriel) | 2k, SVG | 4 | 40 |
| 2 | Icône d'app finale | GPT Image 2.6 | qualité max, 4k, 1:1 | 2 | 24 |
| 3 | Planche mascotte (le gang en 6 poses) | GPT Image 2.6 | qualité max, 4k, 16:9 | 1 | 12 |
| 4 | Illustrations d'accueil | GPT Image 2.6 | qualité max, 4k, 1:1 | 3 | 36 |
| 5 | États vides (pas de dépense, pas de photo…) | GPT Image 2.6 | haute, 2k, 1:1, fond transparent | 4 | 8 |
| 6 | Couvertures de voyage (plage, ville, montagne…) | GPT Image 2.6 | haute, 2k, 16:9 | 6 | 12 |
| 7 | Fonds des captures App Store | GPT Image 2.6 | haute, 2k, 9:16 | 5 | 10 |
| 8 | Réseaux sociaux (photo de profil, 2 posts, 1 story) | GPT Image 2.6 | haute, 2k | 4 | 8 |
| | **Total** | | | **29** | **≈ 150** |

Les captures App Store elles-mêmes (les « miniatures » du store) seront faites à partir de vrais écrans de l'app,
posés sur les fonds de l'étape 7 avec les accroches : aucun crédit pour cette partie. Elles se font **après** le
changement de nom dans l'app, sinon on y verrait encore « Escale ».

### Consignes communes à tous les prompts

> Flat vector illustration, bold rounded shapes, thick clean outlines in near-black #0B1418, limited palette:
> teal #0A7E8C, coral #F2603F, sunny yellow #FFC94A, warm sand #F7F4EF. Playful but polished, modern app brand style,
> soft subtle grain, no gradients, no text unless asked, no photorealism, no 3D render.

### Prompts

1. **Symbole (Recraft, vectoriel)**
   « Logo symbol: a gang of three cute travel suitcases standing side by side, left small yellow #FFC94A, middle tall
   coral #F2603F, right medium sand #F7F4EF, each with a black handle, two small black wheels and one round sticker,
   slightly tilted towards each other like friends, simple geometric flat vector, perfectly balanced, works at 29 px,
   on solid teal #0A7E8C background, no text. »
2. **Icône d'app (GPT Image, max 4k)**
   « iOS app icon, full bleed square, solid teal #0A7E8C background with a very soft lighter halo in the centre, the
   BagaGang symbol (three friendly suitcases: small yellow, tall coral in the middle, medium sand) centred and filling
   62 % of the canvas, crisp flat vector style, thick near-black handles and wheels, tiny white highlight on each
   suitcase, no text, no rounded corners (iOS adds them), no border. »
3. **Planche mascotte**
   « Character sheet of the BagaGang crew: three suitcase characters with tiny dot eyes and small smiles (yellow small,
   coral tall, sand medium), shown in 6 poses: walking together, jumping, taking a selfie, looking at a map, sleeping on
   a train seat, celebrating with confetti. White background, consistent proportions, flat vector. »
4. **Illustrations d'accueil** (une par écran d'accueil)
   - « The BagaGang suitcase crew planning a trip around a big paper map, pins and a small paper plane, sand
     background. »
   - « The crew sharing a bill at a café terrace, coins and a receipt floating, coral accents, sand background. »
   - « The crew taking a group selfie in front of a sunset sea view, photos floating like a film strip, sand
     background. »
5. **États vides** : la même bande, fond transparent : « … looking into an empty wallet », « … holding an empty photo
   frame », « … in front of a blank calendar », « … with an empty checklist and a pencil ».
6. **Couvertures de voyage** : paysages plats sans personnage, palette de la marque, 16:9 : plage, ville européenne,
   montagne, nature, gastronomie, fête.
7. **Fonds App Store** : « Abstract brand background, teal #0A7E8C with large soft sand shapes and a few yellow
   confetti, lots of empty space in the top third for a headline, 9:16, no text. »
8. **Réseaux sociaux** : photo de profil = icône d'app ; post de lancement « Le gang part en voyage » ; post « Qui
   ramène quoi ? » ; story verticale avec le logo et l'accroche.

## 8. À faire avant de publier quoi que ce soit (par vous)

- Réserver **bagagang.com** et **bagagang.app** (libres lors de la vérification), et les comptes **@bagagang**.
- Faire vérifier le nom par un avocat en marques (INPI, EUIPO, WIPO), en signalant la demande américaine « BANGARANG »
  (n° 99567712, classes 9 et 42).
- Ensuite seulement : renommer l'app d'Escale en BagaGang (nom, identifiant, textes) et produire les captures App Store.

## 9. Chaque page de l'app (31 décembre 2026)

Toutes les pages ont été photographiées puis reprises avec les mêmes pièces (`src/ui`) :

| Pièce | Ce que c'est |
| --- | --- |
| `ScreenHeader` | Bandeau de couleur bord à bord, titre rond, autocollant et rayons. `look` : la couleur de la page (`pageColors`) ; `large` : page d'entrée |
| `IconTile` | Icône pleine sur un carré arrondi de couleur franche ; la couleur vient de l'icône (`iconColors`), la même partout |
| `ChoiceTiles` | Choisir une sorte (événement, voyage, dépense, billet) : grosses touches, celle choisie se remplit |
| `FramedTile` | Une image encadrée d'une couleur, son nom dessous : cartes postales, « Les tops » |
| `PlaceTiles`, `PlaceTile`, `KindPill` (Explorer) | Les lieux d'une page d'Explorer en `FramedTile` ; les genres en pastilles à icône de couleur |
| `SurpriseTile` | « Surprends-moi », la grande bande violette au-dessus des tuiles |
| `EmptyState` | Page vide : un autocollant, un titre rond, un seul bouton au milieu |

Les boutons posés sur un bandeau sont des ronds blancs (`OnBand`). Sans photo, une vignette prend une couleur franche et une grande icône
(le drapeau pour un pays), jamais un carré pâle.
