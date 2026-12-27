/**
 * Calculs de la vue cinéma. Repère : x devant le véhicule, y en haut, z à sa droite ; en mètres.
 * Matrices 4 × 4 rangées par colonnes, comme la carte graphique les attend.
 */
export type Vec3 = [number, number, number];
export type Mat4 = Float32Array;

export const RAD = Math.PI / 180;

export const dot = (a: Vec3, b: Vec3) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
export const cross = (a: Vec3, b: Vec3): Vec3 => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
export const scale = (a: Vec3, k: number): Vec3 => [a[0] * k, a[1] * k, a[2] * k];
export const add = (a: Vec3, b: Vec3, k = 1): Vec3 => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k];
export function unit(a: Vec3): Vec3 {
  const size = Math.hypot(a[0], a[1], a[2]) || 1;
  return [a[0] / size, a[1] / size, a[2] / size];
}
export const mix = (a: number, b: number, t: number) => a + (b - a) * t;
export const mix3 = (a: Vec3, b: Vec3, t: number): Vec3 => [mix(a[0], b[0], t), mix(a[1], b[1], t), mix(a[2], b[2], t)];

/** Direction d'après un cap (0 = droit devant, positif vers la droite) et une hauteur, en degrés. */
export function heading(side: number, height: number): Vec3 {
  const c = Math.cos(height * RAD);
  return [c * Math.cos(side * RAD), Math.sin(height * RAD), c * Math.sin(side * RAD)];
}

/** Différence entre deux directions, entre −180 et 180 degrés. */
export const turnTo = (from: number, to: number) => ((((to - from) % 360) + 540) % 360) - 180;

export function multiply(a: Mat4, b: Mat4): Mat4 {
  const out = new Float32Array(16);
  for (let c = 0; c < 4; c++) for (let r = 0; r < 4; r++) for (let k = 0; k < 4; k++) out[c * 4 + r] += a[k * 4 + r] * b[c * 4 + k];
  return out;
}

export function perspective(fov: number, aspect: number, near: number, far: number): Mat4 {
  const f = 1 / Math.tan(fov / 2);
  return Float32Array.of(f / aspect, 0, 0, 0, 0, f, 0, 0, 0, 0, (far + near) / (near - far), -1, 0, 0, (2 * far * near) / (near - far), 0);
}

/** Vue sans profondeur, pour la carte des ombres. */
export function flat(half: number, near: number, far: number): Mat4 {
  return Float32Array.of(1 / half, 0, 0, 0, 0, 1 / half, 0, 0, 0, 0, 2 / (near - far), 0, 0, 0, (far + near) / (near - far), 1);
}

/** Un repère : ses trois axes, puis sa place. */
export function frameOf(x: Vec3, y: Vec3, z: Vec3, at: Vec3): Mat4 {
  return Float32Array.of(x[0], x[1], x[2], 0, y[0], y[1], y[2], 0, z[0], z[1], z[2], 0, at[0], at[1], at[2], 1);
}

export interface Eye {
  at: Vec3;
  ahead: Vec3;
  right: Vec3;
  up: Vec3;
  view: Mat4;
}

export function lookAt(at: Vec3, target: Vec3, top: Vec3 = [0, 1, 0]): Eye {
  const ahead = unit(add(target, at, -1));
  const right = unit(cross(ahead, top));
  const up = cross(right, ahead);
  const view = Float32Array.of(right[0], up[0], -ahead[0], 0, right[1], up[1], -ahead[1], 0, right[2], up[2], -ahead[2], 0, -dot(right, at), -dot(up, at), dot(ahead, at), 1);
  return { at, ahead, right, up, view };
}

/**
 * Place d'un véhicule : cap (positif vers la droite), nez qui monte, puis roulis (positif : il se penche à droite), en radians.
 * Le modèle a son avant en x, son haut en y et sa droite en z.
 */
export function poseOf(at: Vec3, yaw: number, pitch: number, roll: number, size: number): Mat4 {
  const [cy, sy, cp, sp, cr, sr] = [Math.cos(yaw), Math.sin(yaw), Math.cos(pitch), Math.sin(pitch), Math.cos(roll), Math.sin(roll)];
  const x: Vec3 = [cy * cp, sp, sy * cp];
  const flatUp: Vec3 = [-cy * sp, cp, -sy * sp];
  const flatRight: Vec3 = [-sy, 0, cy];
  const y = add(scale(flatUp, cr), flatRight, sr);
  const z = add(scale(flatRight, cr), flatUp, -sr);
  return frameOf(scale(x, size), scale(y, size), scale(z, size), at);
}

export const place = (m: Mat4, p: Vec3): Vec3 => [0, 1, 2].map((r) => m[r] * p[0] + m[4 + r] * p[1] + m[8 + r] * p[2] + m[12 + r]) as Vec3;

/** Reflet dans un sol à la hauteur `level`. */
export const mirror = (level: number): Mat4 => Float32Array.of(1, 0, 0, 0, 0, -1, 0, 0, 0, 0, 1, 0, 0, 2 * level, 0, 1);
