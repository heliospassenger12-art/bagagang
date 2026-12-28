---
paths:
  - "src/features/postcards/**"
  - "src/features/montage/**"
  - "src/features/memories/**"
  - "src/domain/postcard*"
  - "src/domain/montage*"
  - "src/services/postcard*"
  - "src/services/montage*"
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
- Montages : privés par défaut ; seul l'auteur modifie, envoie vers Photos ou supprime un montage. Un média n'y entre
  que si `canBroadcastMedia` l'autorise (sinon `forbidden`) ; le média d'un autre participant demande
  `authorConsent: true` (sinon `needs-author`). Dans un montage partagé, chacun ne voit que les médias qu'il a le droit de voir
  (ni affichés, ni comptés) ; la vidéo finale est vue par tous ceux qui voient le montage ; la sortir du téléphone
  (partage, Photos) quand elle est d'un autre demande son accord.

- Montage : `Montage.edit` est lu par tous ceux qui voient le montage ; la dernière sélection CapCut reste sur le
  téléphone de l'auteur (`session.capcutSelectionByMontage`), et une légende n'est lue que pour les médias que l'on voit.

- Aspect (dans l'esprit d'Explorer) : `StickerTop` / `MemoriesTop` (couleur franche, titre Fredoka, autocollant) en haut
  des pages Photos (lagon), Films (corail), Cartes (soleil), Souvenirs (violet), Anciens voyages (bleu) :
  `memoryColors`. Albums = polaroïds collés ; le badge privé / partagé reste toujours visible.
- Autocollants illustrés : `docs/autocollants/CONSIGNE.md` puis `python3 -I docs/autocollants/decouper.py <planche.png>`
  (écrit les webp, `postcardPictures.ts` et `stickers.ts` ; ne pas les modifier à la main).
- `samples` de `PostcardFront` = dessins d'exemple, sur l'écran de choix d'un modèle seulement : jamais enregistrés.
