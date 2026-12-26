/**
 * La page de la carte pour l'app iPhone : `scripts/earth/page.html` avec tout le code du moteur dedans.
 * L'app l'emporte avec elle (`assets/earth/page.html`) : elle n'exécute jamais un code venu d'Internet.
 */
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

/** `folder` : là où sont `earth.js`, `map-worker.js` et `city-worker.js`. */
export function appPage(folder) {
  const code = (name) => {
    const text = readFileSync(join(folder, name), 'utf8');
    // Dans une page, ces deux suites de lettres couperaient le code en deux.
    if (/<\/script|<!--/i.test(text)) throw new Error(`${name} ne peut pas être écrit dans une page`);
    return text;
  };
  const engine = code('earth.js');
  const parts = {
    '%EMPREINTE%': `sha256-${createHash('sha256').update(engine).digest('base64')}`,
    '%CARTE%': code('map-worker.js'),
    '%IMMEUBLES%': code('city-worker.js'),
    '%MOTEUR%': engine,
  };
  return readFileSync(join(dirname(fileURLToPath(import.meta.url)), 'page.html'), 'utf8').replace(/%[A-Z]+%/g, (name) => parts[name]);
}
