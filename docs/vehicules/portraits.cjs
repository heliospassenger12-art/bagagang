/* global __dirname, Buffer */
/**
 * Les véhicules vus de côté, de jour et de nuit, pour la carte « En route » de la page du voyage :
 * `assets/images/vehicles/<nom>-jour.webp` et `-nuit.webp` (fond transparent, 720 × 405, même sol pour tous).
 * Dessinés avec les modèles et la lumière de la carte 3D : les deux se ressemblent toujours.
 *
 *   node portraits.cjs [plane train coach car boat]   (Playwright et Python/Pillow nécessaires)
 */
const { chromium } = require('playwright');
const { createServer } = require('node:http');
const { existsSync, mkdirSync, readFileSync, writeFileSync } = require('node:fs');
const { execFileSync } = require('node:child_process');
const { extname, join } = require('node:path');
const { tmpdir } = require('node:os');

const root = join(__dirname, '../..');
const esbuild = require(join(root, 'node_modules/esbuild'));
const TYPES = { '.webp': 'image/webp', '.bin': 'application/octet-stream', '.ttf': 'font/ttf' };

/** Vu de quel côté (avant, droite, haut), quelle largeur du dessin il occupe, et de combien il se cabre. */
const VIEWS = {
  plane: { eye: [0.42, 1, 0.3], fill: 0.96, nose: 0.11, roll: -0.05 },
  // De profil : les roues tombent toutes sur la même ligne, celle du rail. Vu de loin, sans fuite.
  train: { eye: [0, 1, 0], fill: 0.98, away: 40, day: '#4a5058', night: '#252c44' },
  coach: { eye: [0.5, 1, 0.28], fill: 0.78 },
  car: { eye: [0.55, 1, 0.3], fill: 0.62 },
  boat: { eye: [0.42, 1, 0.26], fill: 0.66 },
};
const [W, H] = [720, 405];
/** Le sol, et la marge d'en haut, sur l'image finie. */
const [FLOOR, TOP] = [376, 26];
const SCALE = 3;

const code = `
import { loadModel, STAMP } from '@/earth/travellers/models';
import { LAMPS, TRAIN } from '@/earth/travellers/lamps';
import { CLEAR, sceneLight } from '@/earth/travellers/light';
import { RIDE_FRAGMENT, RIDE_VERTEX } from '@/earth/travellers/shaders';
import { rideLights } from '@/ui/earthColors';
import { makePlate, PLATES } from '@/earth/cinema/nameplate';
import { brand } from '@/ui/brand';
const [W, H, S, FLOOR, TOP] = ${JSON.stringify([W, H, SCALE, FLOOR, TOP])};
const add = (a, b, k = 1) => a.map((v, i) => v + b[i] * k);
const dot = (a, b) => a.reduce((sum, v, i) => sum + v * b[i], 0);
const unit = (v) => v.map((x) => x / Math.hypot(...v));
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
// Le modèle dit (avant, droite, haut) ; on calcule avec (droite, avant, haut).
const flip = ([f, r, u]) => [r, f, u];
window.portrait = async (kind, view, night) => {
  const canvas = document.querySelector('canvas');
  canvas.width = W * S; canvas.height = H * S;
  const gl = canvas.getContext('webgl2', { alpha: true, premultipliedAlpha: true, preserveDrawingBuffer: true, antialias: true });
  const shader = (type, text) => { const s = gl.createShader(type); gl.shaderSource(s, text); gl.compileShader(s); if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s)); return s; };
  const program = gl.createProgram();
  gl.attachShader(program, shader(gl.VERTEX_SHADER, RIDE_VERTEX)); gl.attachShader(program, shader(gl.FRAGMENT_SHADER, RIDE_FRAGMENT)); gl.linkProgram(program);
  const stamps = gl.createBuffer();
  const model = await loadModel(gl, '/vehicles', kind, stamps);
  const eye = unit(flip(view.eye)), away = view.away || 6;
  const ahead = eye.map((v) => -v), right = unit(cross(ahead, [0, 0, 1])), up = cross(right, ahead);
  const cars = kind === 'train' ? TRAIN.slice(0, 2) : [{ part: 'body', back: 0, turned: false }];
  const [n, q] = [view.nose || 0, view.roll || 0];
  const axes = { f: [0, Math.cos(n), Math.sin(n)], r: [Math.cos(q), 0, Math.sin(q)], u: [-Math.sin(q), -Math.sin(n), Math.cos(n) * Math.cos(q)] };
  // Un point du modèle → l'écran (avant mise à l'échelle) ; perspective douce.
  const seen = ([f, r, u], back = 0) => { let p = [0, -back, 0]; p = add(p, axes.f, f); p = add(p, axes.r, r); p = add(p, axes.u, u); const depth = away - dot(p, eye); return [dot(p, right) / depth, dot(p, up) / depth, depth]; };
  // Son étendue à l'écran, d'après les vrais points du modèle.
  const data = await (await fetch('/vehicles/' + kind + '.bin')).arrayBuffer();
  const size = new DataView(data).getUint32(4, true);
  const head = JSON.parse(new TextDecoder().decode(new Uint8Array(data, 8, size)));
  const points = new Int16Array(data.slice(8 + size, 8 + size + head.points * 16));
  const index = new Uint16Array(data.slice(8 + size + head.points * 16));
  const box = [Infinity, -Infinity, Infinity, -Infinity];
  for (const car of cars) {
    const [first, count] = head.parts[car.part].fine;
    for (let i = first; i < first + count; i++) {
      const k = index[i] * 8, [x, y] = seen([points[k], points[k + 1], points[k + 2]].map((v) => (v / 32767) * head.reach), car.back);
      box[0] = Math.min(box[0], x); box[1] = Math.max(box[1], x); box[2] = Math.min(box[2], y); box[3] = Math.max(box[3], y);
    }
  }
  const zoom = Math.min((view.fill * W) / (box[1] - box[0]), (FLOOR - TOP) / (box[3] - box[2]));
  const middle = (box[0] + box[1]) / 2;
  // Place à l'écran, en points de l'image finie.
  const place = ([x, y]) => [W / 2 + (x - middle) * zoom, kind === 'plane' ? H / 2 - (y - (box[2] + box[3]) / 2) * zoom : FLOOR - (y - box[2]) * zoom];
  const clip = (p, w) => {
    const depth = w * away - dot(p, eye), x = dot(p, right), y = dot(p, up);
    const [cx, cy] = [W / 2 - middle * zoom, kind === 'plane' ? H / 2 + ((box[2] + box[3]) / 2) * zoom : FLOOR + box[2] * zoom];
    return [((x * zoom + cx * depth) / W) * 2 - depth, depth - ((cy * depth - y * zoom) / H) * 2, (depth - away * w) / 4, depth];
  };
  const light = sceneLight(night ? -20 : 34, CLEAR, 1);
  const lamp = unit(flip(night ? [0.35, 0.75, 1.15] : [0.55, 0.8, 1.05]));
  gl.viewport(0, 0, canvas.width, canvas.height);
  gl.clearColor(0, 0, 0, 0); gl.clearDepth(1); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
  gl.enable(gl.DEPTH_TEST); gl.depthFunc(gl.LEQUAL); gl.disable(gl.CULL_FACE); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
  gl.useProgram(program);
  const at = (name) => gl.getUniformLocation(program, name);
  gl.uniform1i(at('u_image'), 0); gl.uniform4f(at('u_shadow'), 0, 0, 0, 0); gl.uniform1f(at('u_reach'), model.reach);
  gl.uniform3fv(at('u_sun'), light.sun); gl.uniform3fv(at('u_sky'), light.sky); gl.uniform3fv(at('u_ground'), light.ground); gl.uniform2f(at('u_lit'), light.lit, light.lit);
  const plate = await makePlate(gl, PLATES[kind].finish, brand.name, location.origin, '');
  gl.uniform4fv(at('u_plateAt'), PLATES[kind].at); gl.uniform1i(at('u_plate'), 1);
  gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, plate.texture);
  gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, model.image); gl.bindVertexArray(model.vao);
  for (const car of cars) {
    const into = (v) => [dot(v, axes.f), dot(v, axes.r), dot(v, axes.u)];
    const stamp = new Float32Array([...clip(axes.f, 0), ...clip(axes.r, 0), ...clip(axes.u, 0), ...clip([0, -car.back, 0], 1), ...into(lamp), 0, ...into(eye), 1, 0, 0, 0, 0]);
    if (stamp.length !== STAMP) throw new Error('format');
    gl.bindBuffer(gl.ARRAY_BUFFER, stamps); gl.bufferData(gl.ARRAY_BUFFER, stamp, gl.DYNAMIC_DRAW);
    const [first, count] = model.parts[car.part].fine;
    gl.drawElementsInstanced(gl.TRIANGLES, count, gl.UNSIGNED_SHORT, first * 2, 1);
  }
  gl.finish();
  // Les feux de nuit, par-dessus.
  const flat = document.createElement('canvas'); flat.width = canvas.width; flat.height = canvas.height;
  const pen = flat.getContext('2d'); pen.drawImage(canvas, 0, 0);
  // Le soufflet entre deux voitures : elles se tiennent, le ciel ne passe pas entre elles.
  pen.globalCompositeOperation = 'destination-over'; pen.fillStyle = night ? view.night : view.day;
  for (const car of cars.slice(1)) {
    const [x, y] = place(seen([car.half, 0, 0.02], car.back)), [, top] = place(seen([0, 0, 0.235]));
    pen.fillRect((x - 5) * S, top * S, 10 * S, (y - top) * S);
  }
  pen.globalCompositeOperation = 'source-over';
  if (night) for (const { at: spot, color, size: wide, blink, low } of LAMPS[kind]) {
    if (blink || low) continue;
    const normal = add([0, 0, 0], axes.f, Math.sign(spot[0]) * (Math.abs(spot[0]) > 0.4 ? 1 : 0));
    // Un feu tourné de l'autre côté ne se voit pas.
    if (dot(normal, eye) < -0.2 || (Math.abs(spot[1]) > 0.2 && spot[1] < 0)) continue;
    const s = seen(spot), [x, y] = place(s), reach = ((wide * 0.62 * zoom) / s[2]) * S;
    const glow = pen.createRadialGradient(x * S, y * S, 0, x * S, y * S, reach);
    const [r, g, b] = [1, 3, 5].map((i) => parseInt(rideLights[color].slice(i, i + 2), 16));
    for (const [stop, a] of [[0, 0.95], [0.16, 0.8], [0.34, 0.34], [0.65, 0.1], [1, 0]]) glow.addColorStop(stop, stop ? 'rgba(' + [r, g, b, a].join() + ')' : 'rgba(255,255,255,' + a + ')');
    pen.fillStyle = glow; pen.fillRect(x * S - reach, y * S - reach, reach * 2, reach * 2);
  }
  return flat.toDataURL('image/png');
};
window.pret = true;`;

(async () => {
  const bundle = await esbuild.build({
    stdin: { contents: code, resolveDir: root, loader: 'js' }, bundle: true, write: false, format: 'iife', logLevel: 'error', alias: { '@': join(root, 'src') },
  });
  const server = createServer((request, response) => {
    const { pathname } = new URL(request.url, 'http://x');
    if (pathname === '/') return response.setHeader('content-type', 'text/html; charset=utf-8').end('<canvas></canvas><script src="/code.js"></script>');
    if (pathname === '/code.js') return response.setHeader('content-type', 'text/javascript').end(bundle.outputFiles[0].text);
    const file = join(root, 'public/earth', pathname);
    if (!existsSync(file)) return response.writeHead(404).end();
    response.setHeader('content-type', TYPES[extname(file)] ?? 'application/octet-stream').end(readFileSync(file));
  }).listen(0);
  const out = join(root, 'assets/images/vehicles');
  mkdirSync(out, { recursive: true });
  const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const kinds = process.argv.length > 2 ? process.argv.slice(2) : Object.keys(VIEWS);
  await Promise.all(kinds.map(async (kind) => {
    for (const [night, french] of [[false, 'jour'], [true, 'nuit']]) {
      const tab = await browser.newPage();
      tab.on('pageerror', (error) => console.error(kind, error.message));
      await tab.goto(`http://localhost:${server.address().port}/`);
      await tab.waitForFunction('window.pret', null, { timeout: 30000 });
      const picture = await tab.evaluate(([k, v, n]) => window.portrait(k, v, n), [kind, VIEWS[kind], night]);
      const png = join(tmpdir(), `${kind}-${french}.png`);
      writeFileSync(png, Buffer.from(picture.split(',')[1], 'base64'));
      execFileSync('python3', ['-I', '-c', 'import sys; from PIL import Image; Image.open(sys.argv[1]).resize((int(sys.argv[3]), int(sys.argv[4])), Image.LANCZOS).save(sys.argv[2], quality=84, method=6)', png, join(out, `${kind}-${french}.webp`), String(W), String(H)]);
      await tab.close();
    }
  }));
  await browser.close();
  server.close();
})();
