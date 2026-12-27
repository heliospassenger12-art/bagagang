/** Morceaux partagés par les programmes de la vue cinéma. Toutes les couleurs sont en lumière « vraie » (linéaire). */

export const HEAD = `#version 300 es
precision highp float;
precision highp int;
precision highp sampler3D;
precision highp sampler2DShadow;
`;

/** Un grand triangle qui couvre l'image. `u_ahead`, `u_side`, `u_over` : le regard, et les demi-largeur et demi-hauteur de l'image. */
export const FULL_VERTEX = `${HEAD}
uniform vec3 u_ahead;
uniform vec3 u_side;
uniform vec3 u_over;
uniform float u_deep;
out vec2 v_spot;
out vec3 v_ray;
void main() {
  vec2 p = vec2(gl_VertexID == 1 ? 3.0 : -1.0, gl_VertexID == 2 ? 3.0 : -1.0);
  v_spot = p * 0.5 + 0.5;
  v_ray = u_ahead + u_side * p.x + u_over * p.y;
  gl_Position = vec4(p, u_deep, 1.0);
}`;

export const HASH = `
float hash(vec2 p) { vec3 q = fract(vec3(p.xyx) * vec3(0.1031, 0.1030, 0.0973)); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
float hash3(vec3 p) { p = fract(p * vec3(0.1031, 0.1030, 0.0973)); p += dot(p, p.yxz + 33.33); return fract((p.x + p.y) * p.z); }
/** Un semis régulier qui change à chaque image : le grain disparaît quand on les mélange. */
float speckle(vec2 at, float frame) { return fract(52.9829189 * fract(dot(at + 5.588238 * frame, vec2(0.06711056, 0.00583715)))); }`;

/** Le ciel dans une direction, sans les nuages ni le disque du soleil. Il sert aussi aux reflets et à la brume. */
export const SKY = `
uniform vec3 u_zenith;
uniform vec3 u_middle;
uniform vec3 u_horizon;
uniform vec3 u_glow;
/** Vers le soleil, même couché. */
uniform vec3 u_sunWay;
/** Soleil bas (0 à 1), ciel couvert, brouillard, étoiles. */
uniform vec4 u_air;
vec3 skyAt(vec3 ray) {
  float rise = max(ray.y, 0.0);
  float toSun = max(0.0, dot(normalize(ray.xz + 1e-5), normalize(u_sunWay.xz + 1e-5)));
  float mu = max(0.0, dot(ray, u_sunWay));
  float clear = 1.0 - u_air.y;
  float warm = pow(toSun, 2.4) * mix(0.18, 0.92, u_air.x) * mix(0.25, 1.0, clear);
  vec3 edge = mix(u_horizon, u_glow, warm);
  // La lueur du couchant monte dans le ciel du côté du soleil, et reste au ras de l'horizon à l'opposé.
  vec3 half_ = mix(u_middle, u_glow, warm * u_air.x * 0.16);
  vec3 sky = mix(edge, half_, smoothstep(0.0, 0.17, rise));
  sky = mix(sky, u_zenith, smoothstep(0.07, 0.46, rise));
  sky += u_glow * (0.16 * pow(mu, 8.0) + 0.50 * pow(mu, 70.0)) * mix(0.55, 1.0, u_air.x) * clear;
  return mix(sky, edge, u_air.z * 0.92);
}`;

/** Bruit dans l'espace : 64 cases de côté, il se répète sans couture. Rouge : bosses douces ; vert, bleu, alpha : bulles de plus en plus fines. */
export const NOISE_FRAGMENT = `${HEAD}
in vec2 v_spot;
out vec4 color;
const float SIZE = 64.0;
vec3 pick(vec3 p) {
  uvec3 q = uvec3(ivec3(p)) * uvec3(1597334673u, 3812015801u, 2798796415u);
  q = (q.x ^ q.y ^ q.z) * uvec3(1597334673u, 3812015801u, 2798796415u);
  return -1.0 + 2.0 * vec3(q) * (1.0 / float(0xffffffffu));
}
float bumps(vec3 x, float freq) {
  vec3 p = floor(x), w = fract(x);
  vec3 u = w * w * w * (w * (w * 6.0 - 15.0) + 10.0);
  float v[8];
  for (int i = 0; i < 8; i++) {
    vec3 c = vec3(float(i & 1), float((i >> 1) & 1), float((i >> 2) & 1));
    v[i] = dot(pick(mod(p + c, freq)), w - c);
  }
  return mix(mix(mix(v[0], v[1], u.x), mix(v[2], v[3], u.x), u.y), mix(mix(v[4], v[5], u.x), mix(v[6], v[7], u.x), u.y), u.z);
}
float bubbles(vec3 uv, float freq) {
  vec3 id = floor(uv), p = fract(uv);
  float near = 10.0;
  for (int x = -1; x <= 1; x++) for (int y = -1; y <= 1; y++) for (int z = -1; z <= 1; z++) {
    vec3 o = vec3(float(x), float(y), float(z));
    vec3 h = pick(mod(id + o, freq)) * 0.5 + 0.5;
    vec3 d = p - (h * 0.86 + o + 0.07);
    near = min(near, dot(d, d));
  }
  return 1.0 - sqrt(near);
}
float spread(float v, float a, float b, float c, float d) { return c + (v - a) / (b - a) * (d - c); }
void main() {
  vec2 at = floor(v_spot * SIZE * 8.0);
  vec2 tile = floor(at / SIZE);
  vec3 p = vec3(mod(at, SIZE) + 0.5, tile.y * 8.0 + tile.x + 0.5) / SIZE;
  float soft = 0.0, size = 1.0, total = 0.0, freq = 4.0;
  for (int i = 0; i < 4; i++) { soft += size * bumps(p * freq, freq); total += size; freq *= 2.0; size *= 0.55; }
  soft = clamp(soft / total * 1.5 * 0.5 + 0.5, 0.0, 1.0);
  float a = bubbles(p * 4.0, 4.0), b = bubbles(p * 8.0, 8.0), c = bubbles(p * 16.0, 16.0);
  float g = a * 0.66 + b * 0.24 + c * 0.10;
  float mixed = clamp(spread(soft, g - 1.0, 1.0, 0.0, 1.0), 0.0, 1.0);
  color = clamp(vec4(mix(soft, mixed, 0.45), g, b * 0.68 + c * 0.32, c), 0.0, 1.0);
}`;

/** Une image qui se répète, pour les détails : pentes de rides (rouge, vert), écume (bleu), bruit doux (alpha). */
export const DETAIL_FRAGMENT = `${HEAD}
in vec2 v_spot;
out vec4 color;
vec2 pick(vec2 p) {
  uvec2 q = uvec2(ivec2(p)) * uvec2(1597334673u, 3812015801u);
  q = (q.x ^ q.y) * uvec2(1597334673u, 3812015801u);
  return vec2(q) * (1.0 / float(0xffffffffu));
}
float bumps(vec2 x, float freq) {
  vec2 p = floor(x), w = fract(x), u = w * w * w * (w * (w * 6.0 - 15.0) + 10.0);
  float a = dot(pick(mod(p, freq)) * 2.0 - 1.0, w), b = dot(pick(mod(p + vec2(1, 0), freq)) * 2.0 - 1.0, w - vec2(1, 0));
  float c = dot(pick(mod(p + vec2(0, 1), freq)) * 2.0 - 1.0, w - vec2(0, 1)), d = dot(pick(mod(p + 1.0, freq)) * 2.0 - 1.0, w - 1.0);
  return mix(mix(a, b, u.x), mix(c, d, u.x), u.y);
}
float soft(vec2 p, float freq) { float v = 0.0, s = 1.0; for (int i = 0; i < 5; i++) { v += s * bumps(p * freq, freq); freq *= 2.0; s *= 0.5; } return v; }
/** Des rides : le bruit est plié, les crêtes deviennent fines. */
float ripples(vec2 p) {
  vec2 bend = vec2(soft(p + 0.13, 4.0), soft(p + 0.57, 4.0)) * 0.05;
  float v = 0.0, s = 1.0, freq = 6.0;
  for (int i = 0; i < 4; i++) { v += s * (1.0 - abs(bumps((p + bend) * freq, freq)) * 2.4); freq *= 2.0; s *= 0.46; }
  return v;
}
/** Le bord des cellules, comme un filet d'écume. */
float net(vec2 uv, float freq) {
  uv += vec2(soft(uv / freq + 0.31, 8.0), soft(uv / freq + 0.77, 8.0)) * 0.9;
  vec2 id = floor(uv), p = fract(uv);
  float a = 9.0, b = 9.0;
  for (int x = -1; x <= 1; x++) for (int y = -1; y <= 1; y++) {
    vec2 o = vec2(float(x), float(y));
    float d = length(p - (pick(mod(id + o, freq)) * 0.9 + o));
    if (d < a) { b = a; a = d; } else b = min(b, d);
  }
  return b - a;
}
void main() {
  float e = 1.0 / 512.0;
  float h = ripples(v_spot);
  vec2 slope = vec2(ripples(v_spot + vec2(e, 0.0)) - h, ripples(v_spot + vec2(0.0, e)) - h) / e * 0.012;
  float foam = (1.0 - smoothstep(0.0, 0.20, net(v_spot * 9.0, 9.0))) * 0.75 + (1.0 - smoothstep(0.0, 0.16, net(v_spot * 21.0 + 3.0, 21.0))) * 0.5;
  color = vec4(clamp(slope * 0.5 + 0.5, 0.0, 1.0), clamp(foam, 0.0, 1.0), clamp(soft(v_spot, 5.0) * 0.8 + 0.5, 0.0, 1.0));
}`;

/** Sortie finale des calculs de brume : l'air entre l'œil et ce que l'on voit. */
export const HAZE = `
/** Portée de la vue (mètres), force du brouillard au sol. */
uniform vec2 u_haze;
vec3 hazed(vec3 seen, vec3 ray, float far, float up) {
  vec3 flatRay = normalize(vec3(ray.x, max(ray.y, 0.0) * 0.6 + 0.035, ray.z));
  float thick = 1.0 - exp(-pow(far / u_haze.x, 1.25));
  // Le brouillard est posé au sol : on compte ce qu'il y en a le long du regard, entre l'œil et la chose.
  float a = max(up - ray.y * far, 0.0) / 70.0, b = max(up, 0.0) / 70.0;
  float mean = abs(b - a) < 0.02 ? exp(-a) : (exp(-a) - exp(-b)) / (b - a);
  float ground = 1.0 - exp(-far * u_haze.y * mean);
  return mix(seen, skyAt(flatRay), clamp(1.0 - (1.0 - thick) * (1.0 - ground), 0.0, 1.0));
}`;
