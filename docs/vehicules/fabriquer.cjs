/* global Buffer */
/**
 * Prépare les véhicules en 3D du moteur de la Terre, à partir des modèles bruts faits avec Higgsfield (voir README.md) :
 * couleurs de l'app, triangles réduits, lumière des creux calculée, format compact « BGV1 » lu par
 * `src/earth/travellers/models.ts`.
 *
 *   npm install            (une fois, dans ce dossier : ces outils ne font pas partie de l'app)
 *   node fabriquer.cjs <dossier des .glb> ../../public/earth/vehicles [plane train coach car boat]
 */
const fs = require('fs'), path = require('path');
const { NodeIO } = require('@gltf-transform/core');
const { ALL_EXTENSIONS } = require('@gltf-transform/extensions');
const { MeshoptSimplifier } = require('meshoptimizer');
const sharp = require('sharp');
const THREE = require('three');
const { MeshBVH } = require('three-mesh-bvh');

const [, , SRC, OUT, ...ONLY] = process.argv;
const S = 2048, TEX = 1024;

/** Les couleurs de l'app, et trois couleurs « signal » que le dessin sait allumer la nuit : vitre, phare, feu arrière. */
const C = {
  cream: [247, 244, 239], teal: [10, 126, 140], coral: [242, 96, 63], yellow: [255, 201, 74], blue: [124, 199, 211], brown: [185, 130, 52],
  line: [203, 198, 189], metal: [134, 142, 146], rubber: [58, 53, 50], glass: [11, 26, 44], lamp: [255, 226, 142], tail: [214, 40, 40],
};
const NAMES = Object.keys(C);
const ID = Object.fromEntries(NAMES.map((name, i) => [name, i]));
/** Couleurs d'origine, telles que la machine les a peintes. */
const SEEN = {
  cream: [[250, 245, 232], [240, 232, 222], [226, 222, 216]], teal: [[2, 108, 122], [18, 118, 122], [0, 92, 104]], coral: [[242, 84, 48], [222, 72, 44], [200, 66, 42]],
  yellow: [[255, 200, 86], [238, 184, 76]], blue: [[112, 190, 204]], brown: [[168, 118, 50], [120, 92, 40]], dark: [[4, 16, 32], [10, 10, 10], [24, 26, 30]],
  grey: [[120, 120, 120], [160, 158, 155]],
};

const squircle = (x, y, w, h, r) => {
  const dx = Math.max(0, Math.abs(x) - w + r), dy = Math.max(0, Math.abs(y) - h + r);
  return Math.hypot(dx, dy) < r;
};

/** Par modèle : `paint(f, r, u, n, seen)` corrige la couleur d'un texel d'après sa place (avant, droite, haut ; longueur d'origine). */
const MODELS = {
  plane: {
    file: 'avion-a.glb', ground: -0.045, target: 5200, low: 640,
    paint(f, r, u, n, c) {
      const side = Math.abs(r);
      if (side < 0.125 && f > -0.172 && f < 0.262 && u > -0.068 && u < -0.018 && side > 0.045 && c !== 'teal') {
        const i = Math.round((0.2335 - f) / 0.0347);
        if (i >= 0 && i <= 11 && squircle(f - (0.2335 - 0.0347 * i), u + 0.0415, 0.0116, 0.0126, 0.0062)) return 'glass';
        return 'cream';
      }
      // Une tache sur le dos, là où l'image de départ cachait l'avion.
      if (side < 0.075 && u > -0.012 && f > -0.085 && f < 0.3) return 'cream';
      if (c === 'dark') return side < 0.12 && f > 0.2 && u > -0.06 ? 'glass' : 'rubber';
      if (c === 'grey') return side < 0.13 ? 'cream' : 'metal';
      return c;
    },
    line: true,
  },
  train: {
    file: 'train-a.glb', ground: -0.125, target: 4200, low: 420, wagon: 0.3685,
    paint(f, r, u, n, c) {
      if (c === 'dark') return u > -0.03 ? 'glass' : 'rubber';
      if (c === 'grey') return u > -0.06 ? 'cream' : 'teal';
      if (c === 'yellow') return 'lamp';
      if (c === 'brown' || c === 'blue') return u > -0.04 ? 'cream' : 'teal';
      return c;
    },
  },
  coach: {
    file: 'car-a.glb', ground: -0.275, target: 5200, low: 520,
    paint(f, r, u, n, c) {
      // Des feux rouges à l'arrière : l'image de départ ne montrait que l'avant.
      if (f < -0.455 && n[0] < -0.6 && squircle(Math.abs(r) - 0.148, u + 0.11, 0.017, 0.017, 0.017)) return 'tail';
      if (c === 'dark') return u > -0.09 && u < 0.185 ? 'glass' : 'rubber';
      if (c === 'grey') return 'cream';
      if (c === 'yellow' && u < 0) return 'lamp';
      if (c === 'brown') return u > 0.18 ? 'yellow' : 'teal';
      if (c === 'blue') return u > 0.18 ? 'teal' : 'cream';
      return c;
    },
  },
  car: {
    file: 'voiture-a.glb', ground: -0.35, target: 6000, low: 600,
    paint(f, r, u, n, c) {
      if (c === 'dark') return u > -0.06 && u < 0.17 ? 'glass' : 'rubber';
      if (c === 'grey') return 'cream';
      if (c === 'yellow' && u < 0) return f > 0 ? 'lamp' : 'tail';
      if (c === 'brown' && u < 0.1) return 'coral';
      if (c === 'blue' && u < 0.1) return 'cream';
      return c;
    },
  },
  boat: {
    file: 'bateau-a.glb', ground: -0.252, target: 4600, low: 520,
    paint(f, r, u, n, c) {
      if (c === 'dark') return 'glass';
      if (c === 'grey') return 'cream';
      if (c === 'blue') return 'cream';
      if (c === 'brown') return u > 0.1 ? 'yellow' : 'coral';
      return c;
    },
  },
};

async function read(file) {
  const doc = await new NodeIO().registerExtensions(ALL_EXTENSIONS).read(file);
  const p = doc.getRoot().listMeshes()[0].listPrimitives()[0];
  // Avant = −x, droite = −z, haut = y.
  const turn = (a) => { const o = new Float32Array(a.length); for (let i = 0; i < a.length; i += 3) { o[i] = -a[i]; o[i + 1] = -a[i + 2]; o[i + 2] = a[i + 1]; } return o; };
  const tex = await sharp(doc.getRoot().listTextures()[0].getImage()).resize(S, S).removeAlpha().raw().toBuffer();
  return { P: turn(p.getAttribute('POSITION').getArray()), N: turn(p.getAttribute('NORMAL').getArray()), U: Float32Array.from(p.getAttribute('TEXCOORD_0').getArray()), I: Uint32Array.from(p.getIndices().getArray()), tex };
}

/** Chaque triangle est reporté sur la texture : on sait où tombe chaque texel. */
function spread({ P, N, U, I }) {
  const pos = new Float32Array(S * S * 3).fill(NaN), nor = new Float32Array(S * S * 3);
  for (let t = 0; t < I.length; t += 3) {
    const [a, b, c] = [I[t], I[t + 1], I[t + 2]];
    const [ax, ay, bx, by, cx, cy] = [U[a * 2] * S, U[a * 2 + 1] * S, U[b * 2] * S, U[b * 2 + 1] * S, U[c * 2] * S, U[c * 2 + 1] * S];
    const D = (bx - ax) * (cy - ay) - (cx - ax) * (by - ay);
    if (!D) continue;
    for (let y = Math.max(0, Math.floor(Math.min(ay, by, cy) - 1)); y <= Math.min(S - 1, Math.ceil(Math.max(ay, by, cy) + 1)); y++) {
      for (let x = Math.max(0, Math.floor(Math.min(ax, bx, cx) - 1)); x <= Math.min(S - 1, Math.ceil(Math.max(ax, bx, cx) + 1)); x++) {
        const px = x + 0.5, py = y + 0.5;
        const u = ((bx - px) * (cy - py) - (cx - px) * (by - py)) / D, v = ((cx - px) * (ay - py) - (ax - px) * (cy - py)) / D, w = 1 - u - v;
        if (u < -0.02 || v < -0.02 || w < -0.02) continue;
        const o = (y * S + x) * 3;
        for (let k = 0; k < 3; k++) { pos[o + k] = u * P[a * 3 + k] + v * P[b * 3 + k] + w * P[c * 3 + k]; nor[o + k] = u * N[a * 3 + k] + v * N[b * 3 + k] + w * N[c * 3 + k]; }
      }
    }
  }
  return { pos, nor };
}

function repaint(model, { tex }, { pos, nor }) {
  const map = new Uint8Array(S * S).fill(255);
  const list = Object.entries(SEEN).flatMap(([name, all]) => all.map((color) => [name, color]));
  for (let i = 0; i < S * S; i++) {
    if (Number.isNaN(pos[i * 3])) continue;
    const r = tex[i * 3], g = tex[i * 3 + 1], b = tex[i * 3 + 2];
    let best = 'cream', near = 1e9;
    for (const [name, c] of list) {
      const d = 2 * (r - c[0]) ** 2 + 4 * (g - c[1]) ** 2 + 3 * (b - c[2]) ** 2;
      if (d < near) { near = d; best = name; }
    }
    const light = (r + g + b) / 3, flat = Math.max(r, g, b) - Math.min(r, g, b);
    if (model.line && flat < 26 && light > 140 && light < 214) best = 'line';
    let name = model.paint(pos[i * 3], pos[i * 3 + 1], pos[i * 3 + 2], [nor[i * 3], nor[i * 3 + 1], nor[i * 3 + 2]], best);
    if (name === 'dark') name = 'rubber';
    if (name === 'grey') name = 'metal';
    map[i] = ID[name];
  }
  // Un texel seul de sa couleur prend celle de ses voisins.
  const clean = Uint8Array.from(map);
  for (let y = 1; y < S - 1; y++) for (let x = 1; x < S - 1; x++) {
    const i = y * S + x;
    if (map[i] === 255 || map[i] === ID.line) continue;
    const count = new Map();
    for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) { const c = map[i + dy * S + dx]; if (c !== 255) count.set(c, (count.get(c) || 0) + 1); }
    if ((count.get(map[i]) || 0) <= 3) clean[i] = [...count].sort((a, b) => b[1] - a[1])[0][0];
  }
  // Les bords débordent dans le vide, sinon une ligne sombre apparaît aux coutures.
  let front = clean;
  for (let step = 0; step < 14; step++) {
    const next = Uint8Array.from(front);
    for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) {
      const i = y * S + x;
      if (front[i] !== 255) continue;
      for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
        const c = x + dx >= 0 && x + dx < S && y + dy >= 0 && y + dy < S ? front[i + dy * S + dx] : 255;
        if (c !== 255) { next[i] = c; break; }
      }
    }
    front = next;
  }
  const out = Buffer.alloc(S * S * 3);
  for (let i = 0; i < S * S; i++) { const c = C[NAMES[front[i] === 255 ? 0 : front[i]]]; out[i * 3] = c[0]; out[i * 3 + 1] = c[1]; out[i * 3 + 2] = c[2]; }
  return out;
}

/** Coupe le maillage par le plan f = `at` (on garde l'arrière) et le double en miroir : un wagon, plat des deux côtés. */
function wagonOf({ P, N, U, I }, at) {
  const out = { P: [], N: [], U: [], I: [] };
  const known = new Map();
  const push = (p, n, u, mirror) => {
    const f = mirror ? 2 * at - p[0] : p[0];
    const key = [f, p[1], p[2], ...n, ...u, mirror].map((v) => (typeof v === 'number' ? v.toFixed(5) : v)).join();
    if (!known.has(key)) { known.set(key, out.P.length / 3); out.P.push(f - at, p[1], p[2]); out.N.push(mirror ? -n[0] : n[0], n[1], n[2]); out.U.push(...u); }
    return known.get(key);
  };
  const at3 = (a, i) => [a[i * 3], a[i * 3 + 1], a[i * 3 + 2]], at2 = (a, i) => [a[i * 2], a[i * 2 + 1]];
  for (let t = 0; t < I.length; t += 3) {
    let shape = [0, 1, 2].map((k) => ({ p: at3(P, I[t + k]), n: at3(N, I[t + k]), u: at2(U, I[t + k]) }));
    const cut = [];
    for (let k = 0; k < 3; k++) {
      const a = shape[k], b = shape[(k + 1) % 3], ia = a.p[0] <= at, ib = b.p[0] <= at;
      if (ia) cut.push(a);
      if (ia !== ib) { const s = (at - a.p[0]) / (b.p[0] - a.p[0]); const mix = (x, y) => x.map((v, j) => v + (y[j] - v) * s); cut.push({ p: mix(a.p, b.p), n: mix(a.n, b.n), u: mix(a.u, b.u) }); }
    }
    for (let k = 1; k + 1 < cut.length; k++) for (const mirror of [false, true]) {
      const tri = [cut[0], cut[k], cut[k + 1]].map(({ p, n, u }) => push(p, n, u, mirror));
      out.I.push(...(mirror ? tri.reverse() : tri));
    }
  }
  return { P: Float32Array.from(out.P), N: Float32Array.from(out.N), U: Float32Array.from(out.U), I: Uint32Array.from(out.I) };
}

function simplify({ P, N, U, I }, triangles, error) {
  const extra = new Float32Array((P.length / 3) * 5);
  for (let i = 0; i < P.length / 3; i++) extra.set([N[i * 3], N[i * 3 + 1], N[i * 3 + 2], U[i * 2], U[i * 2 + 1]], i * 5);
  const [small, gap] = MeshoptSimplifier.simplifyWithAttributes(I, P, 3, extra, 5, [0.25, 0.25, 0.25, 0.6, 0.6], null, Math.min(I.length, triangles * 3), error, []);
  return { I: small, gap };
}

/** Lumière qui arrive en chaque point : plus sombre dans les creux (sous l'aile, entre les valises). */
function shade({ P, N, I }) {
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.BufferAttribute(Float32Array.from(P), 3));
  geometry.setIndex([...I]);
  const bvh = new MeshBVH(geometry);
  const rays = [];
  const COUNT = 140;
  for (let i = 0; i < COUNT; i++) { const y = 1 - ((i + 0.5) / COUNT) * 2, q = Math.sqrt(1 - y * y), a = i * 2.399963; rays.push(new THREE.Vector3(Math.cos(a) * q, y, Math.sin(a) * q)); }
  const out = new Float32Array(P.length / 3);
  const ray = new THREE.Ray(), n = new THREE.Vector3();
  for (let i = 0; i < out.length; i++) {
    n.set(N[i * 3], N[i * 3 + 1], N[i * 3 + 2]).normalize();
    let open = 0, total = 0;
    for (const d of rays) {
      const w = d.dot(n);
      if (w <= 0.05) continue;
      total += w;
      ray.origin.set(P[i * 3], P[i * 3 + 1], P[i * 3 + 2]).addScaledVector(n, 0.004);
      ray.direction.copy(d);
      const hit = bvh.raycastFirst(ray, THREE.DoubleSide);
      open += w * (hit ? Math.min(1, hit.distance / 0.45) ** 0.8 : 1);
    }
    out[i] = total ? open / total : 1;
  }
  return out;
}

(async () => {
  await MeshoptSimplifier.ready;
  fs.mkdirSync(OUT, { recursive: true });
  for (const [name, model] of Object.entries(MODELS)) {
    if (ONLY.length && !ONLY.includes(name)) continue;
    const mesh = await read(path.join(SRC, model.file));
    const paint = repaint(model, mesh, spread(mesh));
    const image = sharp(paint, { raw: { width: S, height: S, channels: 3 } }).resize(TEX, TEX, { kernel: 'cubic' });
    await image.clone().webp({ quality: 88, effort: 6, smartSubsample: true }).toFile(path.join(OUT, `${name}.webp`));
    const long = [Infinity, -Infinity];
    for (let i = 0; i < mesh.P.length; i += 3) { long[0] = Math.min(long[0], mesh.P[i]); long[1] = Math.max(long[1], mesh.P[i]); }
    const size = long[1] - long[0], middle = (long[0] + long[1]) / 2;
    const parts = { body: mesh };
    if (model.wagon) parts.wagon = wagonOf(mesh, long[0] + model.wagon);
    const vertices = [], indices = [], table = {};
    for (const [part, shape] of Object.entries(parts)) {
      const goal = part === 'wagon' ? Math.round(model.target * 0.72) : model.target;
      const fine = simplify(shape, goal, 0.02), rough = simplify(shape, model.low, 0.2);
      const light = shade({ ...shape, I: fine.I });
      const used = new Map();
      const add = (list) => list.map((i) => {
        if (!used.has(i)) {
          used.set(i, vertices.length);
          const f = (shape.P[i * 3] - (part === 'wagon' ? 0 : middle)) / size, r = shape.P[i * 3 + 1] / size, u = (shape.P[i * 3 + 2] - model.ground) / size;
          vertices.push([f, r, u, light[i], shape.N[i * 3], shape.N[i * 3 + 1], shape.N[i * 3 + 2], shape.U[i * 2], shape.U[i * 2 + 1]]);
        }
        return used.get(i);
      });
      const fineAt = indices.length; indices.push(...add([...fine.I]));
      const roughAt = indices.length; indices.push(...add([...rough.I]));
      table[part] = { fine: [fineAt, roughAt - fineAt], rough: [roughAt, indices.length - roughAt] };
      console.log(name, part, 'triangles', shape.I.length / 3, '→', fine.I.length / 3, `(écart ${fine.gap.toFixed(4)})`, 'et', rough.I.length / 3, `(${rough.gap.toFixed(3)})`);
    }
    // 16 octets par point : place (3 × 16 bits), lumière, normale (3 × 8 bits), place sur l'image (2 × 16 bits).
    const REACH = 1.2, body = Buffer.alloc(vertices.length * 16);
    const s16 = (v) => Math.max(-32767, Math.min(32767, Math.round(v * 32767)));
    for (const [i, [f, r, u, a, nf, nr, nu, tu, tv]] of vertices.entries()) {
      const q = Math.hypot(nf, nr, nu) || 1;
      body.writeInt16LE(s16(f / REACH), i * 16); body.writeInt16LE(s16(r / REACH), i * 16 + 2); body.writeInt16LE(s16(u / REACH), i * 16 + 4);
      body.writeUInt16LE(Math.round(a * 65535), i * 16 + 6);
      body.writeInt8(Math.round((nf / q) * 127), i * 16 + 8); body.writeInt8(Math.round((nr / q) * 127), i * 16 + 9); body.writeInt8(Math.round((nu / q) * 127), i * 16 + 10);
      body.writeUInt16LE(Math.round(Math.max(0, Math.min(1, tu)) * 65535), i * 16 + 12); body.writeUInt16LE(Math.round(Math.max(0, Math.min(1, tv)) * 65535), i * 16 + 14);
    }
    const box = [0, 1, 2].map((k) => [Math.min(...vertices.map((v) => v[k])), Math.max(...vertices.map((v) => v[k]))].map((v) => +v.toFixed(4)));
    const head = Buffer.from(JSON.stringify({ points: vertices.length, reach: REACH, box, parts: table }));
    const pad = Buffer.alloc((4 - (head.length % 4)) % 4, 32);
    const start = Buffer.alloc(8); start.write('BGV1', 0, 'latin1'); start.writeUInt32LE(head.length + pad.length, 4);
    const index = Buffer.from(Uint16Array.from(indices).buffer);
    fs.writeFileSync(path.join(OUT, `${name}.bin`), Buffer.concat([start, head, pad, body, index]));
    console.log('  →', name, vertices.length, 'points', Math.round(fs.statSync(path.join(OUT, `${name}.bin`)).size / 1024), 'Ko +', Math.round(fs.statSync(path.join(OUT, `${name}.webp`)).size / 1024), 'Ko', JSON.stringify(box));
  }
})();
