/**
 * Compresse (gzip) les catalogues posés avec le site, sans changer leur nom : GitHub Pages refuse un site de plus de 1 Go.
 *
 *   node scripts/web-pack.mjs dist     (en dernier, juste avant l'envoi)
 *
 * `readOpen` (`src/services/openFiles.ts`) reconnaît un fichier compressé à ses deux premiers octets. Seuls les dossiers lus par
 * lui sont ici ; `transit`, `matchs`, `radar` restent lisibles tels quels (relus par `docs/` ou par le moteur de la carte).
 */
import { readdirSync, readFileSync, statSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import process from 'node:process';
import { gzipSync } from 'node:zlib';

const FOLDERS = ['monde', 'france', 'lieux', 'liens', 'stay', 'neige', 'villes', 'pays', 'sentiers', 'globe', 'agenda'];
/** Au-delà, GitHub refuse la mise en ligne (1 Go) : mieux vaut s'arrêter ici, l'ancien site reste en place. */
const MOST = 1_000_000_000;
const dist = process.argv[2] ?? 'dist';

const files = (folder) => readdirSync(folder, { recursive: true, withFileTypes: true }).filter((entry) => entry.isFile()).map((entry) => join(entry.parentPath, entry.name));
let before = 0;
let after = 0;
for (const folder of FOLDERS) {
  for (const path of files(join(dist, folder)).filter((name) => name.endsWith('.json'))) {
    const bytes = readFileSync(path);
    if (bytes[0] === 0x1f && bytes[1] === 0x8b) continue;
    const small = gzipSync(bytes, { level: 9 });
    before += bytes.length;
    after += small.length;
    writeFileSync(path, small);
  }
}
const total = files(dist).reduce((sum, path) => sum + statSync(path).size, 0);
const mega = (size) => Math.round(size / 1e6);
console.log(`web-pack : ${mega(before)} Mo ramenés à ${mega(after)} Mo ; site entier ${mega(total)} Mo`);
if (total > MOST) {
  console.error('web-pack : site trop gros pour GitHub Pages');
  process.exit(1);
}
