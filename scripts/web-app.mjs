/**
 * Rend le site installable : icône BagaGang sur l'écran d'accueil et plein écran, sans la barre du navigateur.
 *
 *   node scripts/web-app.mjs dist     (après `web-security.mjs`, avant la copie en 404.html)
 *
 * Les fichiers sont dans `public/app/` (icônes : `docs/logo/installer.py`). `sw.js` (« service worker ») ouvre l'app
 * sans réseau ; avec du réseau, la page vient toujours du site (voir `scripts/web-app/sw.js`).
 *
 * Écrit aussi l'OUVERTURE dans la page : le logo s'affiche avant tout JavaScript, puis le film de 3 secondes, pendant que l'app se
 * télécharge (`scripts/web-app/ouverture.js`). Sans cela, la première visite commence par plusieurs secondes de page blanche.
 */
import { createHash } from 'node:crypto';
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

const files = (folder) =>
  readdirSync(join(dist, folder), { recursive: true, withFileTypes: true })
    .filter((entry) => entry.isFile())
    .map((entry) => `${script[1]}/${join(entry.parentPath, entry.name).slice(join(dist, '/').length).replaceAll('\\', '/')}`);
const assets = files('assets').filter((path) => /\.(ttf|otf|woff2?|webp|png|jpe?g|svg)$/.test(path));

// --- L'ouverture : le logo dans la page, puis le film ---
/** Ajoute un fichier nommé par son contenu : les téléphones le gardent et ne le relisent jamais (`sw.js`), un nom fixe resterait ancien. */
const named = (name, content) => {
  const file = name.replace('.', `.${createHash('sha256').update(content).digest('hex').slice(0, 16)}.`);
  writeFileSync(join(dist, 'app', file), content);
  return `${app}/${file}`;
};
const source = (path) => readFileSync(new URL(path, import.meta.url));
const film = {
  video: named('ouverture.mp4', source('../assets/videos/ouverture.mp4')),
  image: named('ouverture.webp', source('../assets/videos/ouverture.webp')),
};
const opening = named('ouverture.js', `const FILM = ${JSON.stringify(film)};\n${source('./web-app/ouverture.js')}`);
// Une IMAGE, pas un dessin posé dans la page : Safari garde l'écran blanc tant qu'il n'a ni image ni 200 lettres à montrer, et un <svg> ne
// compte pas (WebKit, `checkAndDispatchDidReachVisuallyNonEmptyState`).
const logo = `data:image/svg+xml,${encodeURIComponent(source('./web-app/logo.svg').toString().trim())}`;
const cover = `<div id="ouverture"><img id="ouverture-logo" alt="BagaGang" src="${logo}"><p>Le réseau est lent, un instant…</p></div>`;
// Le film (720 × 1280) recouvre le logo et le remplace en fondu ; jamais tout à fait invisible, Safari pourrait refuser de le lancer.
// La phrase n'arrive que si l'app n'est toujours pas là après huit secondes.
const look = `<style>
      #ouverture { position: fixed; inset: 0; z-index: 1000; background: #FEF3E7; transition: opacity 0.26s; }
      #ouverture > * { position: absolute; }
      #ouverture-logo { top: 50%; left: 50%; width: min(52vw, 26vh, 240px); height: auto; transform: translate(-50%, -50%); }
      .ouverture-film { top: 0; left: 0; width: 100%; height: 100%; object-fit: contain; pointer-events: none; }
      video.ouverture-film { opacity: 0.01; transition: opacity 0.2s; }
      #ouverture > p { z-index: 1; left: 0; right: 0; bottom: 12%; margin: 0; text-align: center; font: 500 16px/1.4 -apple-system, system-ui, sans-serif; color: #0A7E8C; visibility: hidden; animation: ouverture-lente 0s 8s forwards; }
      @keyframes ouverture-lente { to { visibility: visible; } }
    </style>
    <noscript><style>#ouverture { display: none; }</style></noscript>`;
// La police du logo et des titres part avec la page : l'app la trouve déjà là, ses titres ne changent pas de lettres sous les yeux.
const letters = assets.filter((path) => /\/Fredoka_700Bold\./.test(path)).map((path) => `<link rel="preload" href="${path}" as="font" type="font/ttf" crossorigin />`);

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
  ...letters,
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
  .replace('</head>', `  ${tags}\n    ${look}\n  </head>`)
  .replace(/<body>/, () => `<body>\n    ${cover}\n    <script src="${opening}" defer></script>`);
if (!html.includes(cover)) {
  console.error('web-app : page sans <body>, ouverture impossible à écrire');
  process.exit(1);
}
writeFileSync(page, html);

// --- Ouvrir sans réseau : la liste des fichiers, rangée dans `sw.js` ---
const inPage = [...html.matchAll(/<script src="([^"]+)"/g)].map((match) => match[1]);
const code = files('_expo').filter((path) => path.endsWith('.js'));
// Lourd et rarement ouvert : les classements du monde (« Les tops ») se gardent seulement une fois lus.
const tops = new Set(readdirSync(new URL('../src/data/catalog/tops/rows', import.meta.url)).map((name) => name.replace(/\.ts$/, '')));
const isTop = (path) => tops.has(path.split('/').at(-1).replace(/-[0-9a-f]{32}\.js$/, ''));
// Le lecteur de PDF (`public/pdf`) : gardé une fois lu, pour rouvrir un billet sans réseau.
const reader = files('pdf').filter((path) => !/\.(md|txt)$|\/LICENSE/.test(path));
const core = [...inPage, ...assets.filter((path) => /\/(Ionicons|Fredoka_700Bold)\./.test(path))];
const list = { base: script[1], core, more: [...code.filter((path) => !inPage.includes(path) && !isTop(path)), film.image], assets: [...assets, ...code.filter(isTop), ...reader] };
if (inPage.length < 4 || core.length < inPage.length + 2) {
  console.error('web-app : fichiers de base introuvables');
  process.exit(1);
}
const worker = readFileSync(new URL('./web-app/sw.js', import.meta.url), 'utf8');
writeFileSync(join(dist, 'sw.js'), `const FICHIERS = ${JSON.stringify(list)};\n${worker}`);
console.log(`web-app : site installable, s'ouvre sans réseau (${core.length} fichiers de base, ${list.more.length} écrans)`);
