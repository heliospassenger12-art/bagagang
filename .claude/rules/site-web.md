---
paths:
  - "scripts/web-app/**"
  - "scripts/web-app.mjs"
  - "scripts/web-security.mjs"
  - "public/app/**"
  - "src/services/webApp.ts"
  - "src/services/calendar.ts"
  - "src/domain/calendarFile.ts"
  - "src/domain/inAppBrowser.ts"
  - "src/features/common/InAppGate*"
  - "src/domain/loginCode.ts"
  - "src/features/home/InstallSheet*"
  - "src/features/home/PackTrips*"
  - "src/features/home/ResumeSheet*"
  - "src/features/home/useResumeTrips*"
  - "src/features/trip/KeepTripCard*"
  - "src/services/luggage*"
  - "src/domain/luggage*"
  - "src/features/home/HomeTiles*"
  - "src/ui/barColor.ts"
  - "src/features/launch/**"
  - "supabase/emails/**"
  - ".github/workflows/**"
---

# Site installable, sans réseau, icônes

- **Site installable** (27/12) : icône sur l'écran d'accueil et plein écran. `scripts/web-app.mjs` (après `web-security.mjs`) ajoute les balises ;
  fiche, icônes et `plein-ecran.js` dans `public/app/` ; chemins relatifs (même fiche sous `/bagagang` et sur bagagang.com). La barre du haut suit l'écran : `useBarColor` (`src/ui/barColor.ts`), à poser sur tout écran dont le haut
  a sa couleur. Mode d'emploi : `InstallSheet`, ouvert par la tuile « Installer l'appli » de l'accueil (`HomeTiles` ; navigateur d'un téléphone seulement ; `services/webApp.ts`). Sur iPhone, l'appli installée a son PROPRE
  stockage : elle démarre de zéro, et un lien (e-mail, invitation) s'ouvre dans Safari, pas dans elle. D'où le CODE dans l'e-mail
  (`supabase/emails/connexion.html` : le code seul, sans lien ; envoi par la boîte OVH `contact@bagagang.com` depuis le 27/12) et le lien d'invitation à coller dans « Rejoindre un voyage ».
  L'iPhone recharge souvent l'appli pendant qu'on lit l'e-mail : l'écran du code revient tout seul (`pendingLogin`, 10 min, `domain/loginCode.ts`) et
  l'accueil y ramène (`LoginCodeRow`).
- **Ne pas perdre son voyage** (essai du 30/12) : Safari efface un site après 7 jours où l'on se sert de Safari sans toucher à ce site (jours de navigation, pas
  de calendrier). C'est SA règle, on ne peut pas l'allonger ; l'icône y échappe et a sa propre mémoire
  ([WebKit](https://webkit.org/tracking-prevention/), [MDN](https://developer.mozilla.org/en-US/docs/Web/API/Storage_API/Storage_quotas_and_eviction_criteria)). C'est dit
  UNE fois par voyage, en clair et avec un bouton (`KeepTripCard`, page du voyage), seulement là où c'est vrai : Safari d'un iPhone, voyage pas en ligne.
  `InstallSheet` commence alors par « Emporter mes voyages » (`PackTrips`) et l'icône propose « Reprendre mes voyages » (`useResumeTrips` : première
  ouverture, accueil sans voyage, Réglages › Données). Moteur : `services/luggage.ts` ; ce qui part ou non : `domain/luggage.ts` ; règles de sécurité dans
  `securite-synchro.md`. Ne suivent pas : photos, films, cartes postales, fichiers des billets, « Mes papiers » (dit derrière le « i »). Deux pièges de l'iPhone : on ne
  copie que DANS le toucher (la valise est prête avant), et lire le presse-papiers affiche sa bulle « Coller » : jamais sans un toucher, jamais deux fois.
- **Ouverture du site** (30/12) : `web-app.mjs` écrit dans la page le logo (`logo.svg`, fabriqué par `docs/logo/installer.py`) et la police des titres, puis
  `ouverture.js` joue le film pendant que l'app arrive. Le logo est une IMAGE (`<img>`, adresse `data:`) : Safari garde l'écran blanc tant que la page n'a ni
  image ni 200 lettres, et un `<svg>` posé dans la page ne compte pas. Film et script portent un nom tiré de leur contenu. Tout écran qui peut être le premier sans
  passer par `LaunchVideo` (erreur, données fermées) appelle `uncover()`, sinon le logo reste devant.
- **Premier chargement** : Expo range dans un seul fichier (`__common`), lu avant le premier écran, tout module utilisé par deux écrans. Un gros fichier de données
  dont le premier écran n'a pas besoin se lit donc par `import()` (contours des pays, `loadGlobeWorld` ; infos des aéroports, `useAirportInfo` ; jszip).
- **Site sans réseau** (27/12) : `scripts/web-app/sw.js` (posé à la racine par `web-app.mjs`, inscrit par `public/app/hors-ligne.js`) garde les fichiers
  de l'app, jamais les données. La page vient toujours du réseau d'abord : ne pas inverser, sinon d'anciennes versions restent sur les téléphones.
  Les lecteurs lourds (`public/pdf/`, `ocr/`, `codes/`) ne sont gardés qu'une fois servis : un billet PDF se rouvre alors dans le train, sans réseau.
  Les autres écrans se rangent en arrière-plan par UNE file (`keepLater`), derrière ce que la page demande (`first`) : lancée en double, elle retardait de plusieurs
  secondes les images de la première visite (31/12).
  Pour tout arrêter : publier un `sw.js` qui vide `caches` et appelle `self.registration.unregister()` (le supprimer ne suffit pas).
- **Aperçu du lien** (29/12) : reçu par WhatsApp, Messages ou un réseau, le lien montre `public/app/partage.jpg` (fabriquée par
  `docs/logo/partage.py`) et « Tout le voyage du gang, au même endroit. Gratuit. » ; balises posées par `web-app.mjs`, adresse lue dans
  `EXPO_PUBLIC_WEB_URL`. Image changée : augmenter son `?v=`. Rien de personnel n'y figure, jamais le nom d'un voyage.
- **Ouvert depuis TikTok, Instagram…** (29/12) : leur mini-navigateur ne partage rien avec Safari ou Chrome, un voyage créé là ne se retrouve plus.
  `InAppGate` propose d'abord de continuer dans le vrai navigateur (`openOutside`, « Copier le lien », « Rester ici quand même ») ; plus rien une fois un
  voyage créé. Appli inconnue : on se tait. Sur iPhone, l'ouverture directe n'a rien d'officiel et peut être refusée : garder le mode d'emploi à côté.
  Une invitation est continuée ENTIÈRE (sa clé est au bout de l'adresse), jamais affichée ; toute autre adresse devient l'accueil.
- **Gestes sur le site** (essai du 30/12) : `useBackCloses` (`src/ui/backStack.ts`) écoute le « retour » du navigateur avant expo-router : il remet la page
  en place PUIS ferme la fenêtre du dessus (dans l'autre ordre, une adresse écrite en fermant irait sur la page d'avant). Un écran qui en montre un AUTRE à
  sa place sans changer d'adresse (« Voir un exemple », « À bord ») le pose aussi. À essayer en touchant depuis l'accueil : une page ouverte par son adresse
  est un nouveau document, que le retour quitte toujours. `useFreshTouch` : le doigt
  encore posé quand une feuille s'ouvre (appui long) ne touche pas son premier bouton. Bandeau (`Toast`) sous l'en-tête, jamais sur la flèche.
- **Rappels** (essai du 30/12) : le site n'envoie AUCUNE notification et ne le promet nulle part. La fiche d'une étape propose « Ajouter à mon calendrier »
  (`AddToCalendar`, `services/calendar.ts`, fichier `.ics` écrit sur l'appareil par `domain/calendarFile.ts`) : l'agenda du téléphone sonne à sa place. Safari
  ouvre lui-même la fiche « Ajouter » ; depuis l'icône ou un autre navigateur de l'iPhone, on passe par la feuille de partage (ouvrir le fichier dans l'icône
  donnerait une page blanche sans retour). Jamais les notes ni le numéro de réservation : un agenda se partage. L'app iPhone garde ses notifications.
- `keepSiteData` : dès le premier voyage, puis à chaque ouverture, on demande au navigateur de garder les données même quand il manque de place (sans question à
  l'écran). WebKit l'accorde surtout à l'icône ([règle](https://webkit.org/blog/14403/updates-to-storage-policy/)) et ne dit nulle part que cela lève les 7 jours : ne jamais le promettre.
- **Place du site** (1/01/2027) : GitHub Pages s'arrête à 1 Go. `scripts/web-pack.mjs dist` (dernière étape de `web.yml`) compresse sur place les fichiers JSON de
  `monde`, `france`, `lieux`, `liens`, `stay`, `neige`, `villes`, `pays`, `sentiers` ; l'adresse et le nom ne changent pas, et `readOpen` reconnaît un fichier
  compressé à ses deux premiers octets. Un nouveau dossier de données s'ajoute à sa liste ET se lit par `readOpen`. Le script échoue au-delà de 1 Go. Dans
  `public/`, les fichiers restent lisibles ; jamais retirer des lieux pour gagner de la place.
- **Copie de sauvegarde** (1/01/2027, `tripsCopy.ts`, `KeepCopySheet`) : un fichier chiffré et son code, sans compte, depuis Réglages ou « Hors ligne ». Site seulement ; photos, fichiers et papiers n'y
  sont pas, l'écran le dit. Ouverture coupée par le réseau (`ouverture.js`) : on l'écrit, et un toucher recommence.
