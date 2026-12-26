/* global __dirname */
/**
 * La Terre immobile montrée pendant le chargement (`assets/images/earth/globe-jour.webp`, `-nuit`) :
 * une photo du moteur lui-même, fond transparent, au cadrage exact de l'ouverture.
 *
 *   node scripts/earth/affiches.cjs   (Playwright et Python/Pillow nécessaires)
 */
const { chromium } = require('playwright');
const { createServer } = require('node:http');
const { readFileSync, existsSync, writeFileSync } = require('node:fs');
const { execFileSync } = require('node:child_process');
const { join, extname } = require('node:path');

const root = join(__dirname, '../..');
const TYPES = { '.js': 'text/javascript', '.webp': 'image/webp', '.ttf': 'font/ttf', '.woff2': 'font/woff2', '.json': 'application/json' };
const page = (theme) => `<!DOCTYPE html><style>html,body{margin:0;background:transparent}#c{position:absolute;width:900px;height:900px}.bge{transition:none!important;background:none!important}.bge-sky,.bge-credits{display:none!important}</style><div id="c"></div><script src="/earth/earth.js"></script><script>
BagaEarth.createEarth(document.getElementById('c'),{assets:location.origin+'/earth',camera:{lon:12,lat:38,zoom:-1},options:{decor:true,calm:true,theme:'${theme}',labels:false}},(e)=>{if(e.type==='ready')setTimeout(()=>{window.pret=true},6000)});</script>`;

(async () => {
  const server = createServer((request, response) => {
    const path = new URL(request.url, 'http://x').pathname;
    if (path === '/day' || path === '/night') return response.setHeader('content-type', 'text/html').end(page(path.slice(1)));
    const file = join(root, 'public', path);
    if (!existsSync(file)) return response.writeHead(404).end();
    response.setHeader('content-type', TYPES[extname(file)] ?? 'application/octet-stream').end(readFileSync(file));
  }).listen(0);
  const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'], proxy: process.env.HTTPS_PROXY ? { server: process.env.HTTPS_PROXY, bypass: 'localhost,127.0.0.1' } : undefined });
  for (const [theme, name] of [['day', 'globe-jour'], ['night', 'globe-nuit']]) {
    const tab = await browser.newPage({ viewport: { width: 900, height: 900 } });
    await tab.goto(`http://localhost:${server.address().port}/${theme}`);
    await tab.waitForFunction('window.pret', null, { timeout: 90000 });
    const png = join(require('node:os').tmpdir(), `${name}.png`);
    writeFileSync(png, await tab.screenshot({ omitBackground: true }));
    execFileSync('python3', ['-I', '-c', 'import sys; from PIL import Image; Image.open(sys.argv[1]).resize((720, 720), Image.LANCZOS).save(sys.argv[2], quality=82, method=6)', png, join(root, 'assets/images/earth', `${name}.webp`)]);
    await tab.close();
  }
  await browser.close();
  server.close();
})();
