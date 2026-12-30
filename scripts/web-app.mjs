/**
 * Rend le site installable : icône BagaGang sur l'écran d'accueil et plein écran, sans la barre du navigateur.
 *
 *   node scripts/web-app.mjs dist     (après `web-security.mjs`, avant la copie en 404.html)
 *
 * Les fichiers sont dans `public/app/` (icônes : `docs/logo/installer.py`). `sw.js` (« service worker ») ouvre l'app
 * sans réseau ; avec du réseau, la page vient toujours du site (voir `scripts/web-app/sw.js`).
 */
import { readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import process from 'node:process';

const dist = process.argv[2] ?? 'dist';
const page = join(dist, 'index.html');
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
const ABOUT = 'Tout le voyage du gang, au même endroit. Gratuit.';
const address = process.env.EXPO_PUBLIC_WEB_URL?.trim().replace(/\/+$/, '') ?? '';
const site = /^https:\/\/[\w.-]+(\/[\w.-]+)*$/.test(address) ? address : null;

const tags = [
  `<link rel="manifest" href="${app}/manifest.webmanifest" />`,
  `<link rel="apple-touch-icon" sizes="180x180" href="${app}/icone-180.png?v=3" />`,
  '<meta name="apple-mobile-web-app-capable" content="yes" />',
  '<meta name="mobile-web-app-capable" content="yes" />',
  '<meta name="apple-mobile-web-app-title" content="BagaGang" />',
  // « default » : l'heure et la batterie restent lisibles, écran clair ou sombre.
  '<meta name="apple-mobile-web-app-status-bar-style" content="default" />',
  // Crème de l'ouverture ; ensuite, la couleur suit l'écran affiché (`src/ui/barColor.ts`).
  '<meta name="theme-color" content="#FEF3E7" />',
  `<script src="${app}/plein-ecran.js"></script>`,
  `<script src="${app}/hors-ligne.js"></script>`,
  // Ce qui s'affiche quand on reçoit le lien (WhatsApp, Messages, réseaux). L'image doit porter son adresse entière ; sans adresse
  // de site connue (copie d'essai), les mots seuls.
  `<meta name="description" content="${ABOUT}" />`,
  '<meta property="og:type" content="website" />',
  '<meta property="og:site_name" content="BagaGang" />',
  '<meta property="og:title" content="BagaGang" />',
  `<meta property="og:description" content="${ABOUT}" />`,
  '<meta property="og:locale" content="fr_FR" />',
  ...(site
    ? [
        `<meta property="og:url" content="${site}/" />`,
        `<meta property="og:image" content="${site}/app/partage.jpg?v=1" />`,
        '<meta property="og:image:width" content="1200" />',
        '<meta property="og:image:height" content="630" />',
        '<meta property="og:image:alt" content="Trois amis partent en voyage, valise à la main." />',
        '<meta name="twitter:card" content="summary_large_image" />',
      ]
    : []),
].join('\n    ');

// La page est en français (VoiceOver la lit avec la bonne voix, le navigateur ne propose pas de la traduire).
html = html
  .replace(/<html lang="[^"]*"/, '<html lang="fr"')
  .replace(/<noscript>[^<]*<\/noscript>/, '<noscript>Activez JavaScript pour ouvrir BagaGang.</noscript>')
  .replace('</head>', `  ${tags}\n  </head>`);
writeFileSync(page, html);

// --- Ouvrir sans réseau : la liste des fichiers, rangée dans `sw.js` ---
const files = (folder) =>
  readdirSync(join(dist, folder), { recursive: true, withFileTypes: true })
    .filter((entry) => entry.isFile())
    .map((entry) => `${script[1]}/${join(entry.parentPath, entry.name).slice(join(dist, '/').length).replaceAll('\\', '/')}`);
const inPage = [...html.matchAll(/<script src="([^"]+)"/g)].map((match) => match[1]);
const code = files('_expo').filter((path) => path.endsWith('.js'));
const assets = files('assets').filter((path) => /\.(ttf|otf|woff2?|webp|png|jpe?g|svg)$/.test(path));
// Lourd et rarement ouvert : les classements du monde (« Les tops ») se gardent seulement une fois lus.
const tops = new Set(readdirSync(new URL('../src/data/catalog/tops/rows', import.meta.url)).map((name) => name.replace(/\.ts$/, '')));
const isTop = (path) => tops.has(path.split('/').at(-1).replace(/-[0-9a-f]{32}\.js$/, ''));
// Le lecteur de PDF (`public/pdf`) : gardé une fois lu, pour rouvrir un billet sans réseau.
const reader = files('pdf').filter((path) => !/\.(md|txt)$|\/LICENSE/.test(path));
const core = [...inPage, ...assets.filter((path) => /\/(Ionicons|Fredoka_700Bold)\./.test(path))];
const list = { base: script[1], core, more: [...code.filter((path) => !inPage.includes(path) && !isTop(path)), ...assets.filter((path) => path.includes('/videos/ouverture.'))], assets: [...assets, ...code.filter(isTop), ...reader] };
if (inPage.length < 4 || core.length < inPage.length + 2) {
  console.error('web-app : fichiers de base introuvables');
  process.exit(1);
}
const worker = readFileSync(new URL('./web-app/sw.js', import.meta.url), 'utf8');
writeFileSync(join(dist, 'sw.js'), `const FICHIERS = ${JSON.stringify(list)};\n${worker}`);
console.log(`web-app : site installable, s'ouvre sans réseau (${core.length} fichiers de base, ${list.more.length} écrans)`);
