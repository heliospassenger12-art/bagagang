---
paths:
  - "scripts/web-app/**"
  - "scripts/web-app.mjs"
  - "scripts/web-security.mjs"
  - "public/app/**"
  - "src/services/webApp.ts"
  - "src/domain/loginCode.ts"
  - "src/features/home/InstallRow*"
  - "src/ui/barColor.ts"
  - "supabase/emails/**"
  - ".github/workflows/**"
---

# Site installable, sans réseau, icônes

- **Site installable** (27/12) : icône sur l'écran d'accueil et plein écran. `scripts/web-app.mjs` (après `web-security.mjs`) ajoute les balises ;
  fiche, icônes et `plein-ecran.js` dans `public/app/` ; chemins relatifs (même fiche sous `/bagagang` et sur bagagang.com). La barre du haut suit l'écran : `useBarColor` (`src/ui/barColor.ts`), à poser sur tout écran dont le haut
  a sa couleur. Mode d'emploi : `InstallRow` (accueil, navigateur d'un téléphone seulement ; `services/webApp.ts`). Sur iPhone, l'appli installée a son PROPRE
  stockage : elle démarre de zéro, et un lien (e-mail, invitation) s'ouvre dans Safari, pas dans elle. D'où le CODE dans l'e-mail
  (`supabase/emails/connexion.html` : le code seul, sans lien ; envoi par la boîte OVH `contact@bagagang.com` depuis le 27/12) et le lien d'invitation à coller dans « Rejoindre un voyage ».
  L'iPhone recharge souvent l'appli pendant qu'on lit l'e-mail : l'écran du code revient tout seul (`pendingLogin`, 10 min, `domain/loginCode.ts`) et
  l'accueil y ramène (`LoginCodeRow`).
- **Site sans réseau** (27/12) : `scripts/web-app/sw.js` (posé à la racine par `web-app.mjs`, inscrit par `public/app/hors-ligne.js`) garde les fichiers
  de l'app, jamais les données. La page vient toujours du réseau d'abord : ne pas inverser, sinon d'anciennes versions restent sur les téléphones.
  Pour tout arrêter : publier un `sw.js` qui vide `caches` et appelle `self.registration.unregister()` (le supprimer ne suffit pas).
