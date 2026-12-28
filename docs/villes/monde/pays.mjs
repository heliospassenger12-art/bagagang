/** Dans quel pays est ce point : lit « latitude<tab>longitude » par ligne, écrit le code du pays (contours exacts du paquet npm @rapideditor/country-coder). */
import { createRequire } from 'node:module';
import fs from 'node:fs';
import path from 'node:path';

const { iso1A2Code } = await import(createRequire(path.join(process.env.COUNTRY_CODER, 'x.js')).resolve('@rapideditor/country-coder'));
const lines = fs.readFileSync(0, 'utf8').split('\n').filter(Boolean);
process.stdout.write(lines.map((line) => { const [lat, lon] = line.split('\t').map(Number); return iso1A2Code([lon, lat], { level: 'territory' }) ?? iso1A2Code([lon, lat]) ?? ''; }).join('\n'));
