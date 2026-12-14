/**
 * Textes de la section « share » : préparation d'un partage vers les réseaux sociaux.
 * À savoir : dans les textes ci-dessous, les espaces à l'intérieur des guillemets sont des
 * espaces insécables (pas de retour à la ligne juste avant le guillemet fermant).
 */
export const share = {
  title: 'Partager',
  subtitle: 'Instagram, TikTok, WhatsApp, Messages…',
  reassurance: 'Rien n’est publié automatiquement : vous validez dans l’app choisie.',
  and: 'et',

  source: {
    album: 'Album « {name} »',
    ownedBy: 'Album de {name}',
    privateHint: 'Album privé dans Escale : ce que vous publiez ici sort de l’app.',
  },

  selection: {
    title: 'Sélection',
    count: { one: '{count} média', other: '{count} médias' },
    hint: 'Touchez une vignette pour la voir en grand.',
    photo: 'Photo {position} sur {total}',
    video: 'Vidéo {position} sur {total}',
    by: '{label}, de {name}',
    previewA11y: 'Afficher en grand : {label}',
    removeA11y: 'Retirer de la sélection : {label}',
    overLimit: {
      one: 'Un carrousel accepte {max} médias au maximum : les {max} premiers sont gardés, {count} est laissé de côté.',
      other:
        'Un carrousel accepte {max} médias au maximum : les {max} premiers sont gardés, {count} sont laissés de côté.',
    },
  },

  excluded: {
    title: { one: '{count} média exclu du partage', other: '{count} médias exclus du partage' },
    privateOfOther: {
      one: '{count} fait partie de l’album privé d’un autre participant : il ne peut jamais être diffusé.',
      other: '{count} font partie de l’album privé d’un autre participant : ils ne peuvent jamais être diffusés.',
    },
    notVisible: {
      one: '{count} se trouve dans un album que vous ne voyez pas.',
      other: '{count} se trouvent dans un album que vous ne voyez pas.',
    },
    missing: {
      one: '{count} a été supprimé entre-temps.',
      other: '{count} ont été supprimés entre-temps.',
    },
  },

  consent: {
    title: 'Accord nécessaire',
    explain: 'Avant de publier l’image de quelqu’un d’autre, demandez-lui son accord.',
    authorPhotos: { one: '{count} photo est de {name}', other: '{count} photos sont de {name}' },
    authorVideos: { one: '{count} vidéo est de {name}', other: '{count} vidéos sont de {name}' },
    authorMixed: '{count} médias sont de {name}',
    confirmPhotos: {
      one: 'J’ai l’accord de {names} pour publier cette photo',
      other: 'J’ai l’accord de {names} pour publier ces photos',
    },
    confirmVideos: {
      one: 'J’ai l’accord de {names} pour publier cette vidéo',
      other: 'J’ai l’accord de {names} pour publier ces vidéos',
    },
    confirmMixed: 'J’ai l’accord de {names} pour publier ces médias',
    removePhotos: { one: 'Retirer cette photo', other: 'Retirer ces photos' },
    removeVideos: { one: 'Retirer cette vidéo', other: 'Retirer ces vidéos' },
    removeMixed: 'Retirer ces médias',
    needed: 'Cochez l’accord de {names} pour activer le partage.',
  },

  format: {
    title: 'Format',
    a11y: 'Format {label}, {hint}',
    videoNote: 'Les vidéos sont partagées telles quelles : le format ne recadre que les photos.',
    previewA11y: 'Aperçu au format {label}',
    previewCropped: 'Recadrage centré : la photo sera partagée ainsi.',
    previewOriginal: 'Photo entière, sans recadrage.',
    previewVideo: 'Vidéo partagée telle quelle, sans recadrage.',
    previewMissing: 'Aperçu indisponible',
    video: 'Vidéo',
  },

  caption: {
    title: 'Légende',
    a11y: 'Légende de la publication',
    placeholder: 'Écrivez votre légende…',
    counter: '{count} / {max}',
    counterA11y: '{count} caractères sur {max}',
    why: 'Les réseaux ignorent le texte envoyé avec une photo : la légende est copiée, il reste à la coller.',
    hashtags: 'Hashtags proposés',
    tagAddA11y: 'Ajouter {tag} à la légende',
    tagRemoveA11y: 'Retirer {tag} de la légende',
    tooLong: 'La légende est trop longue pour ajouter ce hashtag.',
    copy: 'Copier la légende',
    copied: 'Légende copiée',
    copyFailed: 'La légende n’a pas pu être copiée.',
  },

  multi: {
    title: 'Plusieurs médias',
    explain: 'La feuille de partage du téléphone n’envoie qu’un fichier à la fois. Deux façons de faire :',
    oneByOneTitle: 'Partager un par un',
    oneByOneText: 'Une feuille de partage par média, dans l’ordre de la sélection.',
    carouselTitle: 'Enregistrer dans Photos pour un carrousel',
    carouselText: 'Les médias vont dans Photos et la légende est copiée. Il reste à les choisir dans Instagram.',
    howTo: 'Comment faire un carrousel ?',
    restart: 'Reprendre au premier',
  },

  actions: {
    share: 'Partager…',
    shareStep: 'Partager un par un · {position}/{total}',
    shareStepA11y: 'Partager le média {position} sur {total}',
    save: 'Enregistrer dans Photos',
    saveCarousel: 'Enregistrer pour un carrousel',
    saveCarouselA11y: 'Enregistrer dans Photos pour un carrousel',
    preparing: 'Préparation {done}/{total}',
    saving: 'Enregistrement {done}/{total}',
  },

  outcome: {
    captionCopied: 'Légende copiée : collez-la dans l’app choisie.',
    allShared: 'Les {count} médias ont été proposés au partage.',
    unavailable:
      'La feuille de partage n’est pas disponible ici (navigateur ou appareil non compatible). Essayez « Enregistrer dans Photos ».',
    unavailableCopied:
      'La feuille de partage n’est pas disponible ici (navigateur ou appareil non compatible). La légende, elle, est copiée.',
    error: 'Le partage n’a pas abouti. Réessayez.',
    fileMissing: 'Le fichier d’un média ({label}) est introuvable sur cet appareil : retirez-le de la sélection.',
    prepareFailed: 'La préparation des médias a échoué. Réessayez.',
  },

  save: {
    ok: { one: '{count} média enregistré dans Photos', other: '{count} médias enregistrés dans Photos' },
    partial: 'Enregistrés dans Photos : {saved}. En échec : {failed}.',
    denied: 'Escale n’a pas le droit d’ajouter à Photos. Autorisez-le dans Réglages › Escale › Photos.',
    unavailable: 'L’enregistrement dans Photos n’est pas disponible ici (navigateur ou appareil non compatible).',
  },

  carousel: {
    title: 'Faire un carrousel',
    intro: 'Instagram ne reçoit qu’un fichier par la feuille de partage. Pour publier plusieurs photos ensemble :',
    stepSave: 'Touchez « Enregistrer pour un carrousel » : les médias recadrés vont dans Photos, la légende est copiée.',
    stepOpen: 'Ouvrez Instagram et créez une publication.',
    stepPick: 'Choisissez les médias enregistrés : ce sont les plus récents de Photos.',
    stepPaste: 'Collez la légende (appui long dans le champ de texte, puis « Coller »).',
    captionCopied: 'Légende copiée dans le presse-papiers.',
    captionNotCopied: 'La légende n’a pas été copiée : utilisez « Copier la légende ».',
    close: 'J’ai compris',
  },

  soon: {
    sectionTitle: 'Bientôt',
    a11y: '{title}, bientôt disponible',
    storyTitle: 'Story Instagram en un geste',
    storyWhy:
      'Demande un identifiant d’app développeur Meta et une version de développement de l’app. En attendant : choisissez le format 9:16 et partagez vers Instagram depuis la feuille de partage.',
    storyUseFormat: 'Choisir le format 9:16',
    souvenirTitle: 'Film souvenir en fichier vidéo',
    souvenirWhy:
      'Le montage (musique, transitions, effets) se fait déjà dans Escale : raccourci « Montage vidéo » de la page du voyage. L’enregistrer en fichier vidéo à partager viendra avec la version installable de l’app ; en attendant, l’export vers CapCut donne un vrai fichier.',
  },

  empty: {
    noneTitle: 'Rien à partager',
    noneMessage: 'Ouvrez un album, choisissez des photos ou des vidéos, puis touchez « Partager ».',
    albumEmptyMessage: 'Cet album ne contient encore aucune photo ni vidéo.',
    albumGoneTitle: 'Album indisponible',
    albumGoneMessage: 'Cet album a été supprimé ou n’est plus partagé avec vous.',
    blockedTitle: 'Partage impossible',
    clearedTitle: 'Sélection vide',
    clearedMessage: 'Vous avez retiré tous les médias. Revenez à l’album pour en choisir d’autres.',
    back: 'Retour',
  },
} as const;
