/**
 * La page de la carte pour l'app iPhone : `scripts/earth/page.html` avec tout le code du moteur dedans.
 * L'app l'emporte avec elle (`assets/earth/page.html`) : elle n'exécute jamais un code venu d'Internet.
 */
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

function code(folder, name) {
  const text = readFileSync(join(folder, name), 'utf8');
  // Dans une page, ces deux suites de lettres couperaient le code en deux.
  if (/<\/script|<!--/i.test(text)) throw new Error(`${name} ne peut pas être écrit dans une page`);
  return text;
}

function fill(page, engine, parts = {}) {
  const all = { '%EMPREINTE%': `sha256-${createHash('sha256').update(engine).digest('base64')}`, '%MOTEUR%': engine, ...parts };
  return readFileSync(join(dirname(fileURLToPath(import.meta.url)), page), 'utf8').replace(/%[A-Z]+%/g, (name) => all[name]);
}

/** `folder` : là où sont `earth.js`, `map-worker.js` et `city-worker.js`. */
export function appPage(folder) {
  return fill('page.html', code(folder, 'earth.js'), { '%CARTE%': code(folder, 'map-worker.js'), '%IMMEUBLES%': code(folder, 'city-worker.js') });
}

/** La vue « À bord », dans sa propre page (`cinema.js`). */
export function cinemaPage(folder) {
  return fill('cinema.html', code(folder, 'cinema.js'));
}
