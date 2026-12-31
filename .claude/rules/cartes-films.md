---
paths:
  - "src/features/postcards/**"
  - "src/features/montage/**"
  - "src/features/memories/**"
  - "src/domain/postcard*"
  - "src/domain/montage*"
  - "src/services/postcard*"
  - "src/services/montage*"
  - "src/features/book/**"
  - "src/domain/tripBook*"
  - "src/services/tripBook*"
  - "src/data/bookPrinters.ts"
---

# Cartes postales et films souvenirs

- Cartes postales : privées par défaut ; seul l'auteur modifie, envoie, imprime, enregistre, duplique, supprime ou
  partage ; un participant qui voit la carte l'ouvre en lecture seule. Un dessin lu en base passe toujours par
  `normalizeDesign`. Une photo d'album n'entre sur une carte que si `canBroadcastMedia` l'autorise ; photo d'un autre
  participant : confirmation explicite à l'écran (`askAlbumPhotoConsent`, `src/features/postcards/albumPhotoConsent.ts`)
  puis `importPostcardPhotoFromMedia(…, { authorConsent: true })`, sinon `needs-author` et rien n'est copié. La photo est
  COPIÉE dans le dossier `postcards`. Images finales : jamais enregistrées sans les polices dont la carte a besoin
  (`postcardRenderFonts`) ; si elles manquent, statut d'échec et nouvelle tentative automatique à leur arrivée. Le numéro d'un destinataire n'est JAMAIS enregistré
  (`PostcardSend` ne garde que prénom facultatif, moyen et date).
- **La carte sort aussi du site** (29 décembre 2026). Le téléphone photographie la vue (`PostcardCaptureStage`) ; le site, lui,
  redessine la carte dans un canvas : `render/cardCanvas.ts` (images) et `render/cardPdf.ts` (PDF A6 ou A4). **Toute nouveauté
  d'une carte (cadre, motif, timbre, autocollant, police…) s'ajoute donc aux DEUX endroits**, avec les mêmes mesures
  (`frameMetrics`, `TEXT_OUTLINE`, `fonts.ts`, `postcardTexts.ts`), sinon l'image envoyée ne ressemble plus à l'écran. Images et PDF sont préparés
  D'AVANCE, car Safari n'ouvre le partage que juste après un geste, et restent en mémoire : jamais gardés dans le navigateur,
  jamais écrits dans `frontFile` / `backFile`. Sur le site : un seul grand bouton « Envoyer la carte », pas de SMS
  automatique, pas de « Enregistrer dans Photos » ; sans feuille de partage, le fichier se télécharge.
- **Deux textes du recto ne se touchent JAMAIS** (`src/domain/postcardTexts.ts`) : hauteurs de ligne et marges des plaques y
  sont écrites une fois, `spreadTexts` fait remonter le texte du dessus, un nom très long se réduit. Un nouveau modèle se pose
  sans calculer ; une nouvelle police y ajoute sa hauteur de ligne. Deux textes superposés exprès par la personne le restent.
- Le message du verso n'est JAMAIS coupé : `writingSize` (`render/fonts.ts`) réduit l'écriture jusqu'à ce que tout tienne avec
  la formule et la signature. La taille choisie est un maximum ; l'éditeur le dit en une ligne. Même calcul à l'écran et sur
  l'image. Une nouvelle police a besoin de ses largeurs mesurées (`letters`).
- Montages et albums : à plusieurs, la création demande « Juste moi » ou « Tout le gang » (30/12, `SaveFor`) ; seul, tout reste privé. Seul l'auteur modifie, envoie vers Photos ou supprime un montage. Un média n'y entre
  que si `canBroadcastMedia` l'autorise (sinon `forbidden`) ; le média d'un autre participant demande
  `authorConsent: true` (sinon `needs-author`). Dans un montage partagé, chacun ne voit que les médias qu'il a le droit de voir
  (ni affichés, ni comptés) ; la vidéo finale est vue par tous ceux qui voient le montage ; la sortir du téléphone
  (partage, Photos) quand elle est d'un autre demande son accord.

- Montage : `Montage.edit` est lu par tous ceux qui voient le montage ; la dernière sélection CapCut reste sur le
  téléphone de l'auteur (`session.capcutSelectionByMontage`), et une légende n'est lue que pour les médias que l'on voit.
- **Enregistrer le film en vidéo = « Bientôt »**, sur le site comme sur le téléphone (31 décembre 2026) : une seule ligne, dans « Votre
  film », pour son auteur, avec le chemin qui marche déjà (CapCut). `MediaRecorder` perd des images ou du son dans Safari ; la piste est
  WebCodecs (image depuis Safari 16.4, son depuis Safari 26), film redessiné image par image, à essayer sur un vrai iPhone AVANT de
  l'annoncer. Ne jamais écrire « vidéo en préparation » : personne ne la prépare.
- **Export vers CapCut depuis le site** (`SiteSend`, `src/services/photosSheet.ts`) : un navigateur n'écrit pas dans Photos, la feuille de
  partage du téléphone le fait. Deux touchers (« Préparer », puis « Enregistrer dans Photos »), 30 médias et 200 Mo au plus (10 et 50 Mo sur
  Android, limite de Chrome), position GPS effacée, droits revérifiés au second toucher ; sans feuille (ordinateur), on le dit, sans bouton.
  La vidéo rapportée depuis le site n'est JAMAIS envoyée au gang : l'écran le dit (`useMontageShareHint`, `videoStays`).

- Aspect (dans l'esprit d'Explorer) : `StickerTop` / `MemoriesTop` (couleur franche, titre Fredoka, autocollant) en haut
  des pages Photos (lagon), Films (corail), Cartes (soleil), Souvenirs (violet), Anciens voyages (bleu) :
  `memoryColors`. Albums = polaroïds collés ; le badge privé / partagé reste toujours visible. Album sans photo : le dessin de la ville
  du voyage (`tripCover`), sinon un dessin sans lieu précis. L'image « ville » d'origine montre Rome : ne jamais la mettre telle quelle.
- Autocollants illustrés : `docs/autocollants/CONSIGNE.md` puis `python3 -I docs/autocollants/decouper.py <planche.png>`
  (écrit les webp, `postcardPictures.ts` et `stickers.ts` ; ne pas les modifier à la main).
- `samples` de `PostcardFront` = dessins d'exemple, sur l'écran de choix d'un modèle seulement : jamais enregistrés.

- **Livre du voyage** (`/trip/<id>/book`, 29 décembre 2026) : gratuit, PDF A4 fabriqué sur l'appareil, rien n'est envoyé.
  Mise en page PURE dans `src/domain/tripBook.ts` (une page = une liste d'éléments), dessinée trois fois à l'identique :
  aperçu (`BookPageView`), site (`tripBookPdf.web.ts`, canvas + `pdfWriter.ts`), téléphone (`tripBookHtml.ts` +
  `expo-print`) ; changer la mise en page = seulement le domaine. Choix des photos : `bookSelection` (→
  `canBroadcastMedia`) ; photos d'un autre : son accord confirmé auteur par auteur ; mon album privé n'est pas coché
  d'office en groupe ; étapes citées = titres vus par TOUT le groupe, jamais adresse, référence, note ni logement ;
  aller simple = ni retour ni durée ; 100 photos au plus, favoris d'abord. Une photo absente de l'appareil est retirée
  AVANT la mise en page et comptée à l'écran. Deux touchers (« Créer » puis « Partager », `useBookFile`) : Safari
  n'ouvre le partage que juste après un geste. Le code du dos (« Organisez le vôtre ») mène à l'accueil du site, JAMAIS
  au voyage.
- **« Le faire imprimer »** (`PrintSheet`, visible une fois le livre créé) : l'app prépare un fichier, donne deux liens
  NEUTRES (`src/data/bookPrinters.ts`, ordre alphabétique) avec la langue de leur site, et dit quoi choisir ; elle ne vend
  rien, n'envoie rien, n'affiche aucun prix (ils changent). « Rigide en papier 200 g » se dit à l'écran : chez l'un des
  deux, un autre papier rend le même livre beaucoup plus cher. Un contrat signé (`PARTNER_PROGRAMS`) fait apparaître
  `PartnerMention` tout seul.
  Le fichier (`printerBook`) convient aux deux imprimeurs, d'après leurs pages d'aide relues le 29 décembre 2026 (à
  relire avant tout changement) : A4 exact (`PRINT_PAPER`), aucun fond perdu ni trait de coupe, couverture en première
  page et dos en dernière, pages par quatre et 24 au moins (`spreadPages` aère les photos, puis viennent des pages à
  remplir au stylo ; sinon l'écran dit combien de photos manquent), 300 points par pouce, rien qui se lise à moins de
  1 cm du bord, cinq centimètres vides sous le carton du dos (codes-barres de Peecho dans les coins : 20 × 25 mm à gauche,
  50 × 25 mm à droite ; étiquette de FlexiLivre à droite, jusqu'à 47 mm du bas), nom et titre sans le
  voyage. Un autre imprimeur demandera sans doute 3 mm de fond perdu : à ajouter ce jour-là, pas avant.
