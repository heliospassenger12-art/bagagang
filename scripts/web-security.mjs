/**
 * Protections de la version web (GitHub Pages), ajoutées à la page après `expo export -p web` :
 *
 *   node scripts/web-security.mjs [dossier de sortie, par défaut dist]
 *
 * 1. Liste blanche (« Content-Security-Policy ») : la page ne peut charger des scripts que depuis
 *    elle-même, et ne peut parler qu'aux services dont l'app a besoin (base Supabase, météo,
 *    cartes, photos Wikimedia). Un script glissé dans la page ne pourrait ni s'exécuter ni
 *    envoyer vos données ailleurs.
 * 2. Aucun « Referer » : un site ouvert depuis l'app ne reçoit jamais l'adresse d'où l'on vient
 *    (elle peut contenir un code d'invitation).
 * 3. La page refuse de s'afficher dans le cadre d'un autre site (piège du clic détourné).
 *
 * Tout hôte ajouté à l'app (nouveau service réseau) doit être ajouté ici, sinon le navigateur
 * le bloquera. Aucune dépendance.
 */
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

const out = process.argv[2] ?? 'dist';
const page = join(out, 'index.html');
if (!existsSync(page)) {
  console.error(`web-security : ${page} introuvable`);
  process.exit(1);
}

/** Hôte de la base (lu dans le même réglage que l'app). */
function backendHost() {
  const url = (process.env.EXPO_PUBLIC_SUPABASE_URL ?? '').trim();
  const match = /^https:\/\/([a-z0-9.-]+)\/?$/i.exec(url);
  return match ? match[1].toLowerCase() : null;
}

const backend = backendHost();
const connect = [
  "'self'",
  'blob:',
  'data:',
  ...(backend ? [`https://${backend}`, `wss://${backend}`] : []),
  // Météo et mer (Open-Meteo)
  'https://api.open-meteo.com',
  'https://archive-api.open-meteo.com',
  'https://marine-api.open-meteo.com',
  'https://geocoding-api.open-meteo.com',
  // Lieux proches (OpenStreetMap)
  'https://overpass-api.de',
  'https://overpass.private.coffee',
  'https://overpass.openstreetmap.fr',
  // Photos des lieux (Wikimedia)
  'https://commons.wikimedia.org',
  'https://www.wikidata.org',
  // La Terre en 3D : rues et immeubles (OpenStreetMap, IGN), relief, photos du ciel. Même liste dans `scripts/earth/page.html` ;
  // les photos du ciel vont AUSSI dans `img-src` (plus bas), aux deux endroits.
  'https://tiles.openfreemap.org',
  'https://tiles.mapterhorn.com',
  'https://gibs.earthdata.nasa.gov',
  'https://tiles.maps.eox.at',
  'https://data.geopf.fr',
  // L'adresse d'une location hors de France (Nominatim, OpenStreetMap), au toucher seulement : `src/services/foreignAddress.ts`
  'https://nominatim.openstreetmap.org',
  // « En direct » : positions et prochains passages, publiés par le réseau lui-même (Bordeaux Métropole, TBM)
  'https://bdx.mecatran.com',
  // … ou redonnés par le portail national des transports (Brest, Rennes, Dijon, Le Mans, Amiens, Cannes, Valence, Vannes)
  'https://proxy.transport.data.gouv.fr',
  // … et les passages du Mans (Setram), que le portail ne redonne pas
  'https://eur.mecatran.com',
  // … et ceux qui publient à leur propre adresse : Avignon (Orizo), puis les stations de ski (Zenbus)
  'https://api.maas-fr.cityway.fr',
  'https://zenbus.net',
  // … et hors de France : Prague (PID, par Golemio), Sofia, la Norvège (Entur), la Malaisie (portail du gouvernement)
  'https://api.golemio.cz',
  'https://gtfs.sofiatraffic.bg',
  'https://api.entur.io',
  'https://api.data.gov.my',
  // Radar des avions : le trajet habituel d'un numéro de vol (les positions, elles, passent par notre relais, chez Supabase)
  'https://vrs-standing-data.adsb.lol',
];

export const POLICY = [
  "default-src 'self'",
  "script-src 'self'",
  // Les styles de l'app sont posés par le code de la page elle-même.
  "style-src 'self' 'unsafe-inline'",
  // Photos des lieux, carte de secours, puis photos du ciel : la carte 3D les charge comme de simples images.
  "img-src 'self' data: blob: https://upload.wikimedia.org https://tile.openstreetmap.org https://gibs.earthdata.nasa.gov https://tiles.maps.eox.at https://data.geopf.fr",
  "media-src 'self' data: blob:",
  "font-src 'self' data:",
  `connect-src ${connect.join(' ')}`,
  "worker-src 'self' blob:",
  // Fiche du site installé sur l'écran d'accueil (`scripts/web-app.mjs`).
  "manifest-src 'self'",
  "frame-src 'none'",
  "object-src 'none'",
  "base-uri 'self'",
  "form-action 'self'",
].join('; ');

const html = readFileSync(page, 'utf8');
if (html.includes('Content-Security-Policy')) {
  console.log('web-security : déjà en place');
  process.exit(0);
}
if (/<script(?![^>]*\ssrc=)[^>]*>/i.test(html)) {
  // Un script écrit dans la page serait bloqué par la liste blanche : mieux vaut s'arrêter ici.
  console.error('web-security : la page contient un script en ligne, la liste blanche le bloquerait');
  process.exit(1);
}

// Chemin de base du site (« /bagagang »), lu sur un script déjà présent dans la page.
const base = /<script src="([^"]*?)\/_expo\//.exec(html)?.[1] ?? '';

writeFileSync(
  join(out, 'frame-guard.js'),
  [
    '// Refuse de s’afficher dans le cadre d’un autre site (clic détourné).',
    'if (window.top !== window.self) {',
    "  document.documentElement.style.display = 'none';",
    '  try { window.top.location = window.self.location.href; } catch (e) {}',
    '}',
    '',
  ].join('\n'),
);

const tags = [
  `<meta http-equiv="Content-Security-Policy" content="${POLICY}" />`,
  '<meta name="referrer" content="no-referrer" />',
  `<script src="${base}/frame-guard.js"></script>`,
].join('\n    ');

const marker = '<meta charset="utf-8" />';
if (!html.includes(marker)) {
  console.error('web-security : en-tête de page inattendu');
  process.exit(1);
}
writeFileSync(page, html.replace(marker, `${marker}\n    ${tags}`));
console.log(`web-security : protections ajoutées (${backend ?? 'sans base en ligne'})`);
