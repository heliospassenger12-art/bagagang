---
paths:
  - "src/features/trip/**"
  - "src/features/program/**"
  - "src/features/recap/**"
  - "src/features/memories/**"
  - "src/features/stay/**"
  - "src/features/planning/**"
  - "src/domain/prepThread.ts"
  - "src/domain/tripMenu.ts"
  - "src/domain/nextStep.ts"
  - "src/domain/news.ts"
  - "src/domain/recap.ts"
  - "src/domain/plannedGuests.ts"
  - "src/domain/ownWay.ts"
  - "src/services/trips.ts"
  - "src/services/onlineTrips.ts"
  - "src/app/trip/**"
---

# Page du voyage, fil « Préparer le voyage », menu, logement, résumé

  « Préparer le voyage » = LE FIL (`PrepCard`, `PrepThread`, règles dans `src/domain/prepThread.ts`) : SIX étapes dans
  l'ordre choisi par le propriétaire (gang, billets, logement, envies, programme, valises : 25/12 ; ne pas le changer), l'avion
  sur l'étape en cours, UNE question et un bouton vers un écran EXISTANT, « Pas besoin » pour passer (rien n'est bloqué).
  Le fil reste à l'écran PENDANT le voyage tant qu'il manque une étape (`prepShown`) : un voyage créé le jour même les perdait toutes (retour du 1er janvier 2027).
  Toucher une étape amène sa question ET son bouton à l'écran (`useReveal`, `src/ui`) ; la toucher deux fois ne la referme pas.
  Une étape n'est FAITE que COMPLÈTE (`prepMissing`) ; sinon elle est « commencée » (trois points, ni autocollant ni fête) et
  le fil écrit ce qu'il manque, sans alarme. Gang : 2 personnes, dites dans « Qui vient ? » (`/trip/<id>/who`), sans inviter ;
  l'INVITATION vient à la fin, quand tout est réglé (« Inviter le gang », `hasGuestsToInvite`), ou par le « + » de la couverture. Valises : tout coché. Billets : un billet de
  TRANSPORT, un trajet avec sa référence, ou « On se débrouille » (`setPrepByCar`, sur le
  téléphone) : plus aucun bouton « Ajouter un billet », et `OwnWayPicker` demande le moyen (facultatif, `ownWay.ts`) puis ouvre une dépense
  commune déjà nommée (péages, essence…), montant à écrire. Billets et Logement encore vides : une ligne discrète, à côté de « Pas besoin », mène à des
  sites où chercher (`SearchSites`). Logement : TOUTES
  les nuits du voyage ont un toit (`src/domain/stayNights.ts` ; un trajet de nuit compte, une adresse n'est pas exigée ; document
  illisible = les dates du voyage, `asStay`), sinon le fil dit combien de nuits manquent et dès quel jour (essai du 30/12 : 3 nuits sur 9 cochaient l'étape) ; puis on enchaîne sur les ENVIES. Envies : une envie à moi
  (thèmes seuls = commencée). Programme : une chose prévue hors transport et logement. Ajouter une étape = donner son critère.
  Une étape ouverte depuis le fil montre une COCHE en bas à droite (`PrepReturnFab`, posée dans la mise en page du voyage, `prepReturn.ts` :
  retenu en mémoire seulement) : elle passe DIRECTEMENT à l'étape suivante qui reste à faire (`useNextPrepStep` ; après la dernière, la page
  du voyage) ; cachée sur les onglets et sur les écrans qui ont déjà leur bouton (`OWN_BUTTON` : formulaires « Nouveau… », thèmes, proposition de séjour) ;
  « Où dormez-vous ? » et « Ajouter au programme » enchaînent d'eux-mêmes ; dans « Ça vous tente ? » la coche est dans l'en-tête (`PrepNextButton`).
  La progression se CALCULE ; seuls « Pas besoin » et les moments déjà fêtés sont gardés, sur le téléphone
  (`session.prepByKey`, clé `voyage:personne`). Envies = thèmes (`/discover/interests?then=ideas`) puis « Ça vous
  tente ? » ; Programme = « Proposition de séjour » ou « Le faire moi-même » (calculée dans l'app : ne jamais écrire
  « IA » ici). LA VALISE (`PrepSuitcase`) porte un autocollant par étape faite ; étape finie = son autocollant posé sur la petite valise,
  RIEN d'autre (demande du 28/12 : une animation à chaque étape cassait le rythme) ; la fête (`PrepMomentModal`) n'a lieu qu'UNE fois, les six étapes
  réglées : « Prêt à partir ! » (seul) ou « Le gang est prêt ! » (2 et plus), les étapes passées en autocollants pointillés.
  « Billets et papiers » = le TRANSPORT (`isTransportTicket`), les papiers à part ; concerts, musées, hôtels s'ajoutent depuis
  Programme (`/tickets/new?for=program`) et restent lisibles sous « Autres billets ». La réservation d'un logement se lit et s'ouvre
  sur la fiche du LOGEMENT (`StayDocuments`), jamais dans une seconde fiche. Un seul bouton d'ajout par écran.

  Menu (`TripMenu`, `tripMenu`) : « Billets et papiers » (pastille rouge « ! » s'il manque un papier), « Listes et
  valises », « Transports », « Sur place », « Hors ligne », et « Photos et souvenirs » : une ligne avant le départ, en tête et déplié
  (Photos, Films, Cartes) dès le premier jour. Ne pas y répéter un onglet ni empiler d'autres cartes ; nouvelle fonction = la ranger dans un
  onglet ou un écran existant.
  « Programme » (`src/features/program/ProgramTab.tsx`) = planning ET carte, bascule `ProgramSwitch` dans l'onglet ;
  `/itinerary` reste un écran à part pour les liens vers une étape. « Souvenirs » = photos, films et cartes postales
  (`MemoriesSwitch`, par `router.replace`). Depuis un écran ouvert par-dessus, on va vers un onglet avec
  `router.dismissTo` (jamais `push` : il empilerait une seconde barre d'onglets). Participants : pastilles sur la photo, sous
  les dates (`CoverParticipants` ; toucher = menu « Appel vocal » / « Appel vidéo » et rien d'autre, « + » = inviter ;
  l'appel de groupe reste dans le chat).

- « Mon compte » : toucher son avatar en haut à droite (`CurrentUserChip` → `AccountMenu`, `src/features/trip/`) ouvre
  tout ce qu'on a donné à l'app : « Mon profil » (`/profile`), « Mes goûts » (ceux du voyage affiché, sinon `/tastes`,
  goûts de la fiche), « Mes papiers » (`/papers`, `PapersScreen` ; sans pays, les autorisations déjà rangées s'affichent
  aussi), Réglages. Le menu ne lit que les données de l'identité affichée. Le GLOBE est toujours juste à côté de l'avatar (demande du 31/12, « accessible en tout
  temps à côté du profil ») : il ouvre directement la Terre en 3D ; ne pas le cacher selon la page.

- **« À ne pas manquer »** (`MustSeeStrip`, page du voyage, avant et pendant le séjour) : 5 lieux en grandes photos à
  faire défiler, les mieux classés pour le groupe parmi ceux qui ont une photo (même classement qu'Activités). Placé juste après « Quoi de neuf », avant le menu.

- **Supprimer un voyage** : le bouton est en bas de « Modifier le voyage » (créateur seulement), plus sur la page du voyage. `TripForm` accepte une prop `bottom` pour ça.

- **« Quoi de neuf »** (`NewsCard`, `src/domain/news.ts`) : en haut de la page du voyage, ce que les AUTRES ont ajouté depuis ma dernière lecture (envies, programme, dépenses, photos, billets), 3 lignes au plus, seulement ce que j'ai le droit de voir. Une dépense MODIFIÉE par quelqu'un d'autre a sa ligne (`editedExpenseNews`), sauf si je la découvre en même temps. Une étape décalée par un autre aussi (`movedEventNews`, « Léa a déplacé « Dîner » » et « sam. 16 mai, 20:00 → 21:00 »), datée de son ARRIVÉE sur ce téléphone (`heardAt`). Un remboursement n'est pas une dépense : dit seulement à qui paie ou reçoit (`addedExpenseNews`). Toucher ouvre la nouveauté elle-même : sa fiche s'il n'y en a qu'une, sinon la liste au bon jour (`newsHref`, `?day=`). « Vu » enregistre la date sur le téléphone (`newsSeenByKey`, jamais synchronisé). Ce n'est pas une notification push. Le total est aussi écrit sur la carte du voyage à l'accueil (« 3 nouveautés », `useTripNews`).

- **« Résumé du voyage »** (`src/features/recap/`, `src/domain/recap.ts`, `/trip/<id>/recap`, entrée dans Souvenirs et sur
  la page d'un voyage terminé) : UNE image 4:5 à partager. Seulement des NOMBRES (jours, voyageurs, étapes, souvenirs)
  comptés sur ce que la personne voit : jamais de prénom, de montant ni de titre. Voyageurs = `partyOf` (personnes prévues et enfants compris) ; étapes = celles
  du road trip, sinon ce qui est au programme (30/12). Fond = illustration du voyage ou une
  de SES photos (jamais celle d'un autre). Petite carte du trajet (`useRecapMap`, `recapMap`) : le dessin d'abord, remplacé par une
  image de la Terre en 3D dès qu'elle est prête (`recapView.ts`, `EarthMap onPicture` ; ville connue = vue de biais, plusieurs
  étapes = le trajet, région = le pays autour) ; crédits des cartes écrits dessus. Les étapes de la
  destination, plus MON point de départ (`recapDeparture` : premier trajet que je vois ET où je vais, arrondi à ~10 km) ;
  jamais un logement ni une adresse. Téléphone : `captureView` ; site : dessinée d'avance dans un canvas
  (`recapImage.web.ts`, à garder pareil que `RecapMap`), car Safari n'ouvre le partage que juste après le toucher.

- **« Où dormez-vous ? »** (`StayHomeCard`, « Sur place ») : tout le monde ne réserve pas (amis, famille). Sans
  logement visible (adresse écrite ou point), la carte ouvre l'écran « Où dormez-vous ? » (`/planning/new?stay=1`, `StayForm`, refait le 24/12,
  redessiné le 31/12) : bandeau Lagon avec, TOUJOURS visible, le bouton jaune « Déjà réservé ? Importer » (`ImportCall`, le même que dans la création ;
  il ouvre `ImportBookingSheet`) ; DEUX grandes images (« Chez moi, chez des proches » / « Location », `StayTiles`), puis la sorte de logement en images
  (`STAY_KINDS`, `domain/savedStays.ts` : elle ne donne que le TITRE, aucune colonne en base). Que des dessins du dépôt et `stayColors`. Chez soi ou des
  proches : l'ADRESSE, AUCUN rappel (le « check-in » ne vaut que pour une location). Ni heure ni rappel à l'écran (`isHomeStay` : logement sans rappel
  ni billet) : « Tout le séjour », ou ses JOURS s'il ne vaut que pour une partie du voyage (`coversTrip`), et on n'y est pas envoyé après
  « Ajouter au voyage ». Location SEULEMENT : « Chercher une location » (`SearchSites rental` : les mêmes sites, rien du voyage n'y part) ; l'adresse
  s'écrit aussi à la main. « Enregistrer ce logement » le garde pour d'autres voyages (`services/savedStays.ts`, `session.staysByUser` : sorte, nom,
  adresse, JAMAIS de dates ; sur cet appareil seulement, voir `securite-synchro.md`) ; « Mes logements » apparaît alors sous le bandeau, un toucher
  remplit tout, la croix le retire. Le même choix est sur chaque logement reconnu par l'IMPORT (PDF, capture, mail ; `ImportItemCard`, 1er janvier 2027), éteint
  au départ, absent si ce lieu est déjà gardé : « Son nom » s'écrit alors, la sorte vient des mots lus (`rentalKindOf`), ni dates ni prix. Voyage à UN endroit : AUCUNE
  date demandée (tout le séjour), SAUF quand un autre toit est déjà réservé pour une partie des nuits ; road trip : arrivée et départ.
  Les dates sont alors remplies d'avance avec les premières nuits sans toit (`firstGap`). Étape privée. Le point GPS n'est RÉCLAMÉ nulle part pour un
  logement (ni ici, ni dans le fil) ; sur le téléphone, l'adresse est cherchée
  ensuite sans attendre (`placeImportedEvent`) ; sur le site, un bouton le PROPOSE à qui a créé l'étape : « Placer sur la carte » sous l'adresse
  de la fiche (`PlaceStepButton`), « Placer mon logement » dans « Sur place » (`StayHomeCard`) ; en France l'adresse est alors cherchée, et ailleurs celle d'une location seulement
  (fiche `terre-3d.md`). Sans point, « Sur place » part du centre. Ce logement sert ensuite à « Sur place » (15 km), aux transports et à
  « Je suis arrivé » ; pour eux, seul un point ARRONDI part.

- Personnes prévues (`Trip.plannedGuests`, `src/domain/plannedGuests.ts`, `setPlannedGuests`, `PlannedGuestsCard`,
  écran Inviter et « Modifier le voyage ») : prénoms ou surnoms donnés par le CRÉATEUR seul (`forbidden` sinon ; en base,
  déclencheur `trip_planned_guests_by_creator` qui garde l'ancienne liste). En rejoignant, on peut dire « C'est moi »
  (`join_trip(code, guest_id)`) : le nom sort de la liste, chacun garde le prénom de SON compte et retrouve ses dépenses
  (une personne prévue peut payer et partager : fiche `argent-partenaires.md`). Nombre de personnes du
  voyage = `useParty` / `partyOf` : le plus grand des participants + personnes prévues (`tripHeadcount`) et de ce qui est
  dit dans « Qui vient ? », jamais la somme (personne compté deux fois) ; valise et budget du groupe (sans les bébés).
  Budget estimé du voyage (`teamEstimate`, `TeamEstimateCard`, Dépenses › « Voyage » et « Mes goûts ») : budgets
  MONTRÉS au gang (plus le sien, même privé, vu par soi seul) ; les autres comptent à la moyenne ; sur place, hors trajet, « ≈ ».

- **Quitter un voyage** (`leaveTrip`, `onlineTrips.ts`) : voyage rejoint et en ligne seulement ; « − » de l'accueil ou bas de
  « Modifier le voyage ». Refusé si l'on est cité dans une dépense du groupe ; sans réseau, rien ne change. Le créateur supprime.
  La question compte ce qui sera PERDU (`tripLeaveMessage` : éléments privés, photos et vidéos jamais parties de l'appareil) et conseille de l'enregistrer.
  « Modifier le voyage » : « Inviter le gang » (`onInvite`) ; ajouter un voyageur simulé seulement s'il y en a déjà un (voyage d'exemple).
- **Dates changées** (1/01/2027, `shiftProgram.ts`, `askToShift`) : on propose de décaler le programme avec elles ; une réservation garde sa date, et on le dit.
- **« Annuler »** (`undo.ts`, `undoToast.ts`) : toute suppression passe par `withUndo`. Les fichiers ne partent qu'au bout de 12 s. Voyage en ligne : une seule ligne se rend.
- **Brouillon** (`useDraft.ts`) : dépense, logement et étape NOUVEAUX gardent leur saisie si le téléphone recharge l'app ; quitter l'écran l'efface.
- **Ce soir** : la page du voyage et le jour vide de la carte disent où l'on dort (`stayOn`). La coche du fil n'apparaît pas sur la fiche d'un lieu : elle en cachait le bouton.
