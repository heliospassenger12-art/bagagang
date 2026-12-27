/** Les nuages : du volume, traversé pas à pas, éclairé par le soleil. `SEA` : la mer de nuages sous l'avion ; sinon, le ciel vu d'en bas. */
import { HASH, HEAD, SKY } from './common';

const SHAPE = `
#ifdef SEA
#define EDGE 7.0
#else
#define EDGE 4.0
#endif
uniform sampler3D u_noise;
/** Où en est le nuage qui défile (mètres). */
uniform vec3 u_drift;
/** Bas et haut de la couche (mètres), part du ciel couverte, épaisseur. */
uniform vec4 u_slab;
/** Taille des bulles, bosses des sommets, hauteur des tours. */
uniform vec3 u_puff;
vec4 noise(vec3 p) { return textureLod(u_noise, p, 0.0); }

uniform vec3 u_eye;
uniform float u_open;
/** Creux entre deux bulles (0) ou sommet d'une bulle (1), au dernier endroit regardé. */
float g_crest = 1.0;

/** Dans un nuage : plus grand que zéro. \`fine\` : avec les petits détails. */
float bodyAt(vec3 p, bool fine) {
  vec3 q = p + u_drift;
#ifdef SEA
  float wide = noise(vec3(q.xz / 6900.0, 0.31)).r;
  float mid = noise(vec3(q.zx / 2300.0, 0.73)).r;
  float land = wide * 0.6 + mid * 0.4;
  // Vers l'horizon, la mer s'aplatit : une ligne nette au loin, de gros nuages tout près.
  float calm = smoothstep(2600.0, 11000.0, distance(p.xz, u_eye.xz));
  float tower = smoothstep(0.50, 0.72, land) * (1.0 - calm * 0.8);
  float top = mix(u_slab.x, u_slab.y, clamp(0.66 + (land - 0.5) * mix(2.1, 0.5, calm) + (u_slab.z - 0.7) * 0.6, 0.0, 1.0)) + tower * tower * u_puff.z;
  // Des masses rondes, séparées par de vrais creux.
  float mass = noise(vec3(q.x / 3300.0, q.y / 5200.0 + 0.2, q.z / 3300.0)).g;
  float s = (top - p.y) / 165.0 + (mass - 0.60) * mix(6.0, 1.6, calm);
  // Dans la couche, l'avion garde une trouée autour de lui : on voit les murs de nuages, pas du gris partout.
  s = min(s, 2.4) - u_open * 4.6 * (1.0 - smoothstep(420.0, 1500.0, length(p * vec3(0.62, 1.25, 1.0))));
  if (s < -2.2 || s > 2.6) { g_crest = 0.6; return s; }
#else
  float wide = noise(vec3(q.xz / 21000.0, 0.31)).r;
  float cells = noise(vec3(q.xz / 9000.0, 0.62)).g;
  float land = wide * 0.62 + cells * 0.46;
  float tall = (p.y - u_slab.x) / (u_slab.y - u_slab.x);
  if (tall < 0.0 || tall > 1.0) return -1.0;
  float room = land - mix(0.80, 0.30, u_slab.z);
  // Dessous plat, dessus en dôme : plus le nuage est large, plus il monte.
  float s = room * 7.0 - tall * tall * 2.4 - smoothstep(0.09, 0.0, tall) * 1.6 - tall * 0.55;
  if (s < -1.9) return s;
#endif
  float r = u_puff.x;
  float big = noise(q / r).g;
  s += (big - 0.60) * 3.6 * u_puff.y;
  float small = noise(q.zxy / (r * 0.29) + 0.37).g;
  s += (small - 0.58) * 2.1 * u_puff.y;
  g_crest = big * 0.55 + small * 0.45;
  if (fine) {
    s += (noise(q.yzx / (r * 0.095)).b - 0.55) * 0.72 * u_puff.y;
    s += (noise(q.zxy / (r * 0.036)).b - 0.55) * 0.24 * u_puff.y;
  }
  return s;
}
float thickAt(vec3 p, bool fine) { return clamp(bodyAt(p, fine) * EDGE, 0.0, 1.0); }`;

const LIGHT = `
/** Vers la lumière (soleil ou lune), et sa couleur. */
uniform vec3 u_light;
uniform vec3 u_lightColor;
/** Lumière du ciel dans les creux, puis sur les sommets. */
uniform vec3 u_deepColor;
uniform vec3 u_highColor;
uniform float u_flash;
/** Longueur du véhicule : son ombre tombe sur la mer de nuages. Zéro : pas d'ombre. */
uniform float u_plane;
float lobe(float mu, float g) { float k = 1.0 + g * g - 2.0 * g * mu; return (1.0 - g * g) / (k * sqrt(k)); }

vec3 litAt(vec3 p, float mu) {
  float crest = smoothstep(0.44, 0.74, g_crest);
  float path = 0.0, step_ = u_puff.x * 0.011, along = 0.0;
  for (int i = 0; i < LIGHT_STEPS; i++) {
    along += step_;
    path += thickAt(p + u_light * along, i < 2) * step_;
    step_ *= 1.9;
  }
  float deep = path * u_slab.w;
  vec3 glow = u_lightColor;
  // Un liseré d'or au bord, là où la lumière traverse ; puis deux rebonds, de plus en plus doux.
  float sun = exp(-deep) * mix(0.80, min(lobe(mu, 0.56), 3.0), exp(-deep * 1.1)) + 0.27 * exp(-deep * 0.34) + 0.09 * exp(-deep * 0.10);
#ifdef SEA
  sun *= mix(1.12, 1.30, smoothstep(0.12, 0.45, u_light.y));
  float high = clamp((p.y - u_slab.x) / (u_slab.y - u_slab.x + u_puff.z * 0.5), 0.0, 1.0);
  if (u_plane > 0.0) {
    float back = dot(p, u_light);
    float away = length(p - u_light * back) / u_plane;
    if (back < 0.0) sun *= mix(0.35, 1.0, smoothstep(0.18, 0.62, away));
  }
#else
  float high = clamp((p.y - u_slab.x) / (u_slab.y - u_slab.x) * 1.5 + 0.12, 0.0, 1.0);
#endif
  // Les bords fins laissent passer la lumière, le cœur est plus dense.
  vec3 ambient = mix(u_deepColor, u_highColor, high * high * (3.0 - 2.0 * high)) * (0.52 + 0.48 * exp(-deep * 0.35)) * mix(0.50, 1.14, crest);
#ifdef SEA
  // Le soleil haut éclaire tout pareil : les creux entre les bulles redonnent leur rondeur aux masses.
  float noon = smoothstep(0.14, 0.50, u_light.y);
  sun *= mix(1.0, mix(0.62, 1.34, crest) * mix(0.86, 1.10, high), noon);
  // En plein jour, un nuage est blanc, pas crème.
  glow = mix(glow, vec3(0.96, 1.0, 1.04) * dot(glow, vec3(0.3, 0.55, 0.15)) * 1.16, noon * 0.85);
#endif
  return glow * sun * 0.60 + ambient + vec3(0.72, 0.78, 1.0) * u_flash * exp(-length(p.xz - vec2(900.0, 500.0)) / 1500.0);
}`;

export const cloudsFragment = (sea: boolean, steps: number, lightSteps: number) => `${HEAD}
#define STEPS ${steps}
#define LIGHT_STEPS ${lightSteps}
${sea ? '#define SEA' : ''}
in vec3 v_ray;
layout(location = 0) out vec4 far_;
layout(location = 1) out vec4 near_;
layout(location = 2) out vec4 away_;
uniform float u_frame;
/** Distance du véhicule : ce qui est devant lui est gardé à part. */
uniform float u_meet;
uniform float u_reach;
${HASH}${SKY}${SHAPE}${LIGHT}
void main() {
  vec3 ray = normalize(v_ray);
  float low = u_slab.x, high = u_slab.y;
#ifdef SEA
  high += u_puff.z + 60.0;
#endif
  float a = (low - u_eye.y) / ray.y, b = (high - u_eye.y) / ray.y;
  float from = max(0.0, min(a, b)), to = min(u_reach, max(a, b));
  if (abs(ray.y) < 1e-4) { from = 0.0; to = u_eye.y > low && u_eye.y < high ? u_reach : -1.0; }
  far_ = vec4(0.0, 0.0, 0.0, 1.0); near_ = far_; away_ = vec4(u_reach, 0.0, 0.0, 1.0);
  if (to <= from) return;
  float mu = dot(ray, u_light);
  vec3 light = vec3(0.0);
  float clear = 1.0, mean = 0.0, weight = 0.0;
#ifdef SEA
  float base = u_puff.x * 0.012, grow = 0.028;
#else
  float base = max((to - from) / float(STEPS), 60.0), grow = 0.0;
#endif
  float t = from, d = base + from * grow;
  t += d * speckle(gl_FragCoord.xy, u_frame);
  bool met = false;
  for (int i = 0; i < STEPS; i++) {
    if (t > to || clear < 0.015) break;
    if (!met && t > u_meet) { met = true; near_ = vec4(light, clear); }
    vec3 p = u_eye + ray * t;
    float s = bodyAt(p, true);
    d = base + t * grow;
    if (s > 0.0) {
      float thick = clamp(s * EDGE, 0.0, 1.0) * u_slab.w;
      // L'air du lointain prend la couleur du ciel.
      vec3 seen = mix(litAt(p, mu), skyAt(normalize(vec3(ray.x, 0.03, ray.z))), 1.0 - exp(-pow(t / u_reach * 1.65, 1.8)));
      float pass_ = exp(-thick * d);
      light += clear * seen * (1.0 - pass_);
      mean += t * clear * (1.0 - pass_); weight += clear * (1.0 - pass_);
      clear *= pass_;
    } else d *= clamp(-s * 1.1, 1.0, 2.6);
    t += d;
  }
  if (!met) near_ = vec4(light, clear);
#ifdef SEA
  // Au bout de la vue, la mer de nuages se fond dans l'horizon.
  if (ray.y < 0.0 && t > to * 0.9) { float hide = smoothstep(0.0, -0.03, ray.y) * clear; light += skyAt(normalize(vec3(ray.x, 0.02, ray.z))) * hide; clear -= hide; }
#endif
  far_ = vec4(light, clear);
  away_ = vec4(weight > 0.01 ? mean / weight : u_reach * 0.6, 0.0, 0.0, 1.0);
}`;

/** Mélange chaque image de nuages avec les précédentes, remises à leur place : le grain disparaît. */
export const SETTLE_FRAGMENT = `${HEAD}
in vec2 v_spot;
in vec3 v_ray;
layout(location = 0) out vec4 far_;
layout(location = 1) out vec4 near_;
uniform sampler2D u_far;
uniform sampler2D u_near;
uniform sampler2D u_away;
uniform sampler2D u_oldFar;
uniform sampler2D u_oldNear;
uniform vec3 u_eye;
/** L'ancien regard : matrice complète, et ce dont le nuage a bougé depuis. */
uniform mat4 u_old;
uniform vec3 u_moved;
uniform vec2 u_dot;
uniform float u_keep;
void main() {
  vec4 a = texture(u_far, v_spot), b = texture(u_near, v_spot);
  vec4 midA = a, midB = b, powA = a * a, powB = b * b;
  // Au bord d'un nuage, on suit le nuage et non le vide derrière lui.
  float away = texture(u_away, v_spot).r;
  for (int y = -1; y <= 1; y++) for (int x = -1; x <= 1; x++) {
    if (x == 0 && y == 0) continue;
    vec2 at = v_spot + vec2(float(x), float(y)) * u_dot;
    vec4 s = texture(u_far, at); midA += s; powA += s * s;
    s = texture(u_near, at); midB += s; powB += s * s;
    away = min(away, texture(u_away, at).r);
  }
  midA /= 9.0; midB /= 9.0;
  vec4 seen = u_old * vec4(u_eye + normalize(v_ray) * away + u_moved, 1.0);
  vec2 at = seen.xy / seen.w * 0.5 + 0.5;
  float keep = seen.w > 0.0 && all(greaterThan(at, vec2(0.0))) && all(lessThan(at, vec2(1.0))) ? u_keep : 0.0;
  if (keep <= 0.0) { far_ = mix(a, midA, 0.6); near_ = mix(b, midB, 0.6); return; }
  // Une image trop différente de ses voisines n'est plus la même chose : on ne la garde pas.
  vec4 wideA = sqrt(max(powA / 9.0 - midA * midA, 0.0)) * 1.4 + 0.004, wideB = sqrt(max(powB / 9.0 - midB * midB, 0.0)) * 1.4 + 0.004;
  far_ = mix(a, clamp(texture(u_oldFar, at), midA - wideA, midA + wideA), keep);
  near_ = mix(b, clamp(texture(u_oldNear, at), midB - wideB, midB + wideB), keep);
}`;
