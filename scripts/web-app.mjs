/**
 * Rend le site installable : icône BagaGang sur l'écran d'accueil et plein écran, sans la barre du navigateur.
 *
 *   node scripts/web-app.mjs dist     (après `web-security.mjs`, avant la copie en 404.html)
 *
 * Les fichiers sont dans `public/app/` (icônes : `scripts/web-app/icones.py`). Pas de « service worker » : il garderait
 * une ancienne version de l'app sur les téléphones.
 */
import { readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import process from 'node:process';

const page = join(process.argv[2] ?? 'dist', 'index.html');
let html = readFileSync(page, 'utf8');
if (html.includes('rel="manifest"')) {
  console.log('web-app : déjà en place');
  process.exit(0);
}

// Chemin de base du site (« /bagagang », ou rien sur son propre domaine), lu sur un script déjà présent dans la page.
const script = /<script src="([^"]*?)\/_expo\//.exec(html);
if (!script || !html.includes('</head>') || !html.includes('name="viewport"')) {
  console.error('web-app : page inattendue');
  process.exit(1);
}
const app = `${script[1]}/app`;

const tags = [
  `<link rel="manifest" href="${app}/manifest.webmanifest" />`,
  `<link rel="apple-touch-icon" sizes="180x180" href="${app}/icone-180.png" />`,
  '<meta name="apple-mobile-web-app-capable" content="yes" />',
  '<meta name="mobile-web-app-capable" content="yes" />',
  '<meta name="apple-mobile-web-app-title" content="BagaGang" />',
  // « default » : l'heure et la batterie restent lisibles, écran clair ou sombre.
  '<meta name="apple-mobile-web-app-status-bar-style" content="default" />',
  // Crème de l'ouverture ; ensuite, la couleur suit l'écran affiché (`src/ui/barColor.ts`).
  '<meta name="theme-color" content="#FEF3E7" />',
  `<script src="${app}/plein-ecran.js"></script>`,
].join('\n    ');

// La page est en français (VoiceOver la lit avec la bonne voix, le navigateur ne propose pas de la traduire).
html = html.replace(/<html lang="[^"]*"/, '<html lang="fr"').replace('</head>', `  ${tags}\n  </head>`);
writeFileSync(page, html);
console.log('web-app : site installable');
