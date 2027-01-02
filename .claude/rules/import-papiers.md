---
paths:
  - "src/features/entry/**"
  - "src/features/tickets/**"
  - "src/features/trip/*mport*"
  - "src/domain/bookingImport.ts"
  - "src/domain/pdfText.ts"
  - "src/domain/entryRules.ts"
  - "src/domain/papers.ts"
  - "src/domain/tickets.ts"
  - "src/services/bookingImport.ts"
  - "src/services/image*"
  - "src/services/pdf*"
  - "src/services/pap*"
  - "src/services/pkpass.ts"
  - "src/services/tickets.ts"
  - "src/services/deviceLock.ts"
  - "src/data/entryRules.ts"
  - "src/data/entryRulesWorld.ts"
  - "docs/papiers/**"
---

# Import de réservations, lecture de PDF et d'images, papiers d'entrée, « Mes papiers »

  Papiers d'entrée (`src/domain/entryRules.ts`, `src/data/entryRules.ts`, `src/features/entry/`) : pour un voyageur
  FRANÇAIS, relevés sur diplomatie.gouv.fr / service-public.gouv.fr (date affichée, « à vérifier avant de partir »,
  source officielle) ; liens de demande (ETA, ESTA, AVE, TDAC) = ceux que donne la fiche du ministère, jamais d'intermédiaire.
  216 pays et territoires (1er janvier 2027) : `src/data/entryRulesWorld.ts` est GÉNÉRÉ par `docs/papiers/gen.py` (chaque phrase a sa
  citation mot pour mot dans `docs/papiers/releves/` ; règles datées confirmées dans `corrections.json`). Pas de lien en https : pas de bouton.
  Un nom partagé dit son pays (« Visa (Algérie) »), sinon un visa rangé pour un pays éteindrait la pastille d'un autre.
  Rien ne surgit pendant la création (fenêtre retirée le 23/12 : la pastille rouge suffit) ; page « Papiers » (`/trip/<id>/documents`,
  écrite en grand, « Voir un autre pays » pour vérifier n'importe quel pays connu) ouverte par la carte « Papiers » de
  « Billets et papiers » (`EntryDocsCard`, toujours là ; l'ancien bouton rose sur la photo est retiré, accord
  du propriétaire le 23/12). « Mes papiers » (`src/domain/papers.ts`,
  `src/services/papers.ts`, `PapersCard`) : photo ou PDF de la carte d'identité, du passeport et de l'autorisation
  demandée (ESTA…), rangés dans `session.papersByUser` et le dossier `papers` : SUR CE TÉLÉPHONE SEULEMENT, jamais
  synchronisés ni partagés, chacun ne range et ne retire que les siens (`forbidden`). Photos cachées derrière Face ID
  ou le code du téléphone (`usePapersLock`, `src/services/deviceLock.ts`), refermé quand l'app passe en arrière-plan ;
  si le téléphone ne sait pas dire s'il a un verrou, on fait comme s'il en avait un (une panne n'ouvre jamais). Téléphone SANS code
  (2/01/2027) : papiers fermés aussi, avertissement sur la carte, et « Ouvrir quand même » à confirmer ; `isExposedPaper` = « Pas chiffré ».
  Numéro de dossier d'un billet ou d'une étape : `ReferenceRow` (masqué, « Voir »), jamais un `DetailRow` nu ; `isBookingCode` laisse un n° de vol visible. Pastille rouge « ! »
  (`AlertDot`, `usePapersAlert`) sur la ligne du menu et sur cette carte tant qu'il manque un papier demandé par le pays (`missingPapers` ; sans relevé, aucune alerte). Pays sans relevé ou ville
  inconnue : rien d'inventé (choix du pays proposé). Ne jamais compléter de mémoire.
  « Déjà réservé ? » (sous les dates de « Nouveau voyage » ; `ImportBookingBlock`, `src/domain/bookingImport.ts`,
  `src/services/bookingImport.ts`) : on choisit TOUS ses documents d'un coup (PDF, captures, photos, cartes Wallet ;
  `pickDocuments`, 30 au plus) et/ou on colle un mail ; l'app les lit un par un SUR LE TÉLÉPHONE (rien n'est envoyé) et
  en fait une liste de réservations (`PendingItem`, `importBookingModel.ts` ; carte `ImportItemCard`, toucher =
  corriger). Seul ce qui est ÉCRIT est repris (dates, heures, prix total, adresse, référence, site) ; rien d'inventé ;
  un document illisible est gardé et marqué « À compléter ». Documents réunis s'ils ont la même référence ET des jours
  qui vont ensemble (`addItem`) ; aller et retour en deux documents restent deux réservations, le même total n'est
  compté qu'une fois ; deux billets pour le même départ = une ligne au programme. Destination (`destinationOf`) : où
  l'on DORT (plusieurs villes = road trip avec les nuits), puis les activités, puis l'ARRIVÉE du premier trajet ; jamais
  la ville de départ, et dans une adresse la ville vient après la rue. Dates : du premier au dernier jour réservé, sans
  un vieux billet éloigné de plus de 60 jours. Texte d'un PDF : `src/domain/pdfText.ts` (lecteur écrit pour l'app, même
  code partout ; `src/services/pdfText.ts`, décompression `pako`) ; un PDF scanné ou protégé n'est pas lu.
  Texte d'une IMAGE : version web seulement (`src/services/imageText.web.ts`, Tesseract hébergé avec le site dans
  `public/ocr/`, chargé à la première image ; ne JAMAIS le laisser prendre ses fichiers par défaut sur un autre site) ;
  dans l'app, `imageText.ts` ne lit rien (module natif absent d'Expo Go) et l'écran le dit. « Nouveau billet » lit de la
  même façon (`detectFromPdf`, `detectFromImage`). CODE-BARRES d'une image (`src/services/imageBarcode.ts`, caméra d'Expo ;
  `imageBarcode.web.ts` : zxing hébergé avec le site dans `public/codes/`, mêmes règles que Tesseract). CODE-BARRES d'un PDF
  (23/12, SITE seulement : `pdfBarcode.web.ts`) : `extractPdfImages` (`src/domain/pdfText.ts`) sort les images rangées dans
  le fichier (JPEG, ou pixels gris/couleur/palette), données au même lecteur. Un code DESSINÉ en traits ou en police n'est
  pas vu ; dans l'app iPhone rien n'est lu (`pdfBarcode.ts` rend une liste vide). Essayé sur deux PDF fabriqués, aucun vrai billet. Dans un trajet, « Départ » est le début et « Arrivée » la fin
  (l'inverse d'un logement) ; un second départ un autre jour est le retour. Un billet de l'import dont le jour ET
  l'heure sont lus dans son document est daté (à l'heure de la VILLE de la gare ou de l'aéroport quand on la connaît, `zoneOfPlace` ;
  sinon à celle du voyage) et mis au planning, sauf si la réservation importée y est déjà pour lui (même sorte, même jour : pas de doublon).
  L'import remplit destination (ville connue citée), nom (s'il est vide) et dates ; à « Suivant » (question 1),
  il ajoute en PRIVÉ l'événement du planning (sans heure écrite : 0 h et aucun rappel ; trajet avec deux dates = un
  « aller » et un « retour », chacun avec SES gares et SON arrivée, `bookingLegs.ts`), une dépense PERSO et les billets, chacun attaché à l'étape de son jour. Chaque élément est ajouté indépendamment (un échec
  n'annule pas le reste, `failed` le compte ; le fichier d'un billet non créé est effacé). Ensuite, sans faire attendre
  l'écran, l'adresse est cherchée par le téléphone (`placeImportedEvent`, comme « Placer sur la carte ») pour poser
  l'étape sur la carte ; introuvable ou sans réseau : rien ne change. Même import dans un voyage existant : carte
  « Importer une réservation » en tête de Billets (`saveImport`). À plusieurs, un logement ou une activité s'y ajoute « Juste moi » ou « Tout le gang »
  (30/12) ; trajets, billets, documents et prix restent privés, et la question le dit.

- **Heure inconnue** (essai du 30/12, `src/domain/eventTime.ts`) : une étape dont on ne sait que le jour est rangée à 0 h SANS rappel ;
  `startTimeKnown` / `endTimeKnown` disent si l'heure est vraie. On n'écrit JAMAIS « 00:00 » : « Heure à préciser ». Donner l'heure plus tard
  remet les rappels conseillés ; la retirer les enlève. Un formulaire ne demande jamais une heure pour enregistrer (`DayTimeField`, `TicketForm`).
- **Rouvrir un billet** : `DocumentViewer` montre l'image ou le PDF en grand (toucher ou deux doigts = zoom) ; sur le site, le PDF est dessiné par
  `public/pdf/` (pdf.js de Mozilla, copies exactes, `LISEZMOI.md`), chargé au premier PDF puis gardé pour le hors-ligne. iPhone trop ancien
  (avant iOS 16.4) ou fichier refusé : « Partager ou enregistrer ». `TicketFile` = le même bouton partout (billet, logement).
- **Un document, une étape** (`src/domain/ticketLinks.ts`) : le lien se lit des DEUX côtés (`ticket.planEventId`, `event.ticketId`) ; un logement ou une
  excursion vit par lui-même (`livesByItself` : supprimer le document ne supprime pas l'étape, et l'inverse), un trajet et son billet vont ensemble.
  `relinkMyTickets` répare une fois par ouverture les liens des anciens imports (mes lignes seulement). Nom d'un logement lu dans le document : `lodgingName`.
- **Fichiers importés piégés** : lecteur PDF borné (`MAX_TOTAL_DECODED`, `MAX_SCANNED`, `MAX_FORMS`), carte Wallet
  limitée à 2 Mo décompressés par texte (`readEntry`), mail collé tronqué (`MAX_IMPORT_TEXT`). Garder ces bornes.
- **Assistance** (31/12, `src/domain/assistance.ts`, `AssistanceCard`) : pour un billet de transport, si `useNeedsAccess` : quand la demander, d'après la page de l'Union européenne.
  « C'est demandé » reste sur ce téléphone (`session.assistanceAskedByKey`). Ce n'est PAS une notification : ne jamais le promettre.
- **« Tout le gang » à l'import** (1/01/2027) : la dépense est commune et partagée entre tous ; le billet, les papiers et le trajet restent privés.
