/* global __dirname */
/**
 * Les images fixes tirées du moteur de carte, dans `assets/images/earth/` :
 *  - `globe-jour.webp`, `globe-nuit.webp` : la Terre immobile montrée pendant le chargement (fond transparent, au
 *    cadrage exact de l'ouverture) ;
 *  - `direct-jour.webp`, `direct-nuit.webp` : la carte d'accès « En direct », le tram C à Bordeaux, à une vraie
 *    position donnée par le réseau (relevé du 26 décembre 2026).
 *
 *   node scripts/earth/affiches.cjs [globe|direct]   (Playwright et Python/Pillow nécessaires)
 */
const { chromium } = require('playwright');
const { createServer } = require('node:http');
const { readFileSync, existsSync, writeFileSync } = require('node:fs');
const { execFileSync } = require('node:child_process');
const { join, extname } = require('node:path');

const root = join(__dirname, '../..');
const TYPES = { '.js': 'text/javascript', '.webp': 'image/webp', '.ttf': 'font/ttf', '.woff2': 'font/woff2', '.json': 'application/json' };

/** Le tracé d'une ligne du plan (« encoded polyline »). */
function shapeOf(text) {
  const out = [];
  let [i, lat, lon] = [0, 0, 0];
  const next = () => {
    let [value, shift, byte] = [0, 0, 32];
    while (byte >= 32) {
      byte = text.charCodeAt(i++) - 63;
      value |= (byte & 31) << shift;
      shift += 5;
    }
    return value & 1 ? ~(value >> 1) : value >> 1;
  };
  while (i < text.length) {
    lat += next();
    lon += next();
    out.push([lon / 1e5, lat / 1e5]);
  }
  return out;
}

const tramC = JSON.parse(readFileSync(join(root, 'public/transit/bordeaux.json'), 'utf8')).lines.find((line) => line.kind === 'tram' && line.name === 'C');
const tram = { id: 'c', lon: -0.569523, lat: 44.841322, heading: 342.5, kind: 'tram', line: 'C', color: tramC.color, textColor: tramC.text ?? '#FFFFFF' };

const POSTERS = {
  globe: { size: [900, 900], keep: [720, 720], wait: 6000, clear: true, camera: { lon: 12, lat: 38, zoom: -1 }, options: { decor: true, calm: true, labels: false } },
  direct: {
    size: [1000, 525], keep: [1000, 525], wait: 16000, clear: false, camera: { lon: -0.56945, lat: 44.8414, zoom: 17.1, pitch: 64, bearing: 335 },
    options: { decor: false, lean: false, calm: true, labels: false, nearZoom: 14, vehicles: [tram], lines: [{ id: 'l', points: shapeOf(tramC.ways[0].shape), color: tramC.color, width: 7, glow: true }] },
  },
};
const page = ({ size: [width, height], wait, clear, camera, options }, theme) => `<!DOCTYPE html><style>html,body{margin:0;background:transparent}#c{position:absolute;width:${width}px;height:${height}px}${clear ? '.bge{transition:none!important;background:none!important}.bge-sky,' : ''}.bge-credits{display:none!important}</style><div id="c"></div><script src="/earth/earth.js"></script><script>
BagaEarth.createEarth(document.getElementById('c'),{assets:location.origin+'/earth',camera:${JSON.stringify(camera)},options:{...${JSON.stringify(options)},theme:'${theme}'}},(e)=>{if(e.type==='ready')setTimeout(()=>{window.pret=true},${wait})});</script>`;

(async () => {
  const server = createServer((request, response) => {
    const path = new URL(request.url, 'http://x').pathname;
    const [, name, theme] = path.split('/');
    if (POSTERS[name]) return response.setHeader('content-type', 'text/html').end(page(POSTERS[name], theme));
    const file = join(root, 'public', path);
    if (!existsSync(file)) return response.writeHead(404).end();
    response.setHeader('content-type', TYPES[extname(file)] ?? 'application/octet-stream').end(readFileSync(file));
  }).listen(0);
  const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'], proxy: process.env.HTTPS_PROXY ? { server: process.env.HTTPS_PROXY, bypass: 'localhost,127.0.0.1' } : undefined });
  for (const name of process.argv[2] ? [process.argv[2]] : Object.keys(POSTERS)) {
    const { size, keep, clear } = POSTERS[name];
    for (const [theme, french] of [['day', 'jour'], ['night', 'nuit']]) {
      const tab = await browser.newPage({ viewport: { width: size[0], height: size[1] } });
      await tab.goto(`http://localhost:${server.address().port}/${name}/${theme}`);
      await tab.waitForFunction('window.pret', null, { timeout: 90000 });
      const png = join(require('node:os').tmpdir(), `${name}-${french}.png`);
      writeFileSync(png, await tab.screenshot({ omitBackground: clear }));
      execFileSync('python3', ['-I', '-c', 'import sys; from PIL import Image; Image.open(sys.argv[1]).resize((int(sys.argv[3]), int(sys.argv[4])), Image.LANCZOS).save(sys.argv[2], quality=82, method=6)', png, join(root, 'assets/images/earth', `${name}-${french}.webp`), String(keep[0]), String(keep[1])]);
      await tab.close();
    }
  }
  await browser.close();
  server.close();
})();
