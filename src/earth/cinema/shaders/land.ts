/** La terre : prés, champs, forêts, lac, montagnes, route, voie ferrée. */
import { HASH, HAZE, HEAD, SKY } from './common';
import { ENV, SHADOW } from './ride';

/** Lumière commune à tout le paysage : soleil, ciel, phares, ombre des nuages qui passent. */
const LIGHTS = `
uniform vec3 u_eye;
uniform vec3 u_light;
uniform vec3 u_lightColor;
uniform sampler2D u_detail;
uniform float u_time;
/** Pluie, neige au sol. */
uniform vec2 u_fall;
uniform vec3 u_snowColor;
/** Avant du véhicule, sa direction, couleur des phares. */
uniform vec3 u_front;
uniform vec3 u_frontWay;
uniform vec3 u_beam;
/** Milieu du véhicule ; lumière de ses fenêtres (longueur, force). */
uniform vec3 u_middleAt;
uniform vec2 u_cabin;
/** Décalage des ombres de nuages, leur force. */
uniform vec3 u_passing;
${HASH}${SKY}${HAZE}${SHADOW}${ENV}
float cloudShade(vec3 p) {
  float a = textureLod(u_detail, (p.xz + u_passing.xy) / 1900.0, 0.0).a;
  return 1.0 - u_passing.z * smoothstep(0.46, 0.66, a);
}
vec3 lampsAt(vec3 p, vec3 n) {
  vec3 q = p - u_front;
  float a = dot(q, u_frontWay), s = length(q - u_frontWay * a), on = max(a, 0.0);
  float pool = smoothstep(-0.5, 5.0, a) * exp(-on / 34.0) * exp(-s * s / (2.0 + on * on * 0.085)) * (0.45 + 0.55 * max(0.0, dot(n, -normalize(q + vec3(0.0, -1.6, 0.0)))));
  vec3 r = p - u_middleAt;
  float along = dot(r, u_frontWay), side = length(r - u_frontWay * along);
  float cabin = u_cabin.y * exp(-side * side / (u_cabin.x * u_cabin.x * 0.16)) * (1.0 - smoothstep(u_cabin.x * 0.25, u_cabin.x * 0.75, abs(along)));
  return u_beam * pool + vec3(1.0, 0.55, 0.22) * cabin;
}
vec3 lit(vec3 base, vec3 n, float shade, vec3 p) {
  float facing = dot(n, u_light);
  return base * (u_lightColor * max(0.0, (facing + 0.14) / 1.14) * shade + aroundAt(normalize(n + vec3(0.0, 0.35, 0.0)), 5.6) + lampsAt(p, n));
}
float five(float x) { x = clamp(x, 0.0, 1.0); return x * x * x * x * x; }
float sq(float x) { return x * x; }
`;

/** Un plan d'eau calme : le lac au bord de la voie. */
const WATER = `
vec3 lake(vec3 p, vec3 eye, float far, vec3 bed, float deep, float shade) {
  float near = exp(-far / 260.0);
  vec2 a = texture(u_detail, p.xz / 23.0 + u_time * vec2(0.012, 0.008)).rg - 0.5, b = texture(u_detail, p.zx / 7.3 - u_time * vec2(0.021, 0.016)).rg - 0.5;
  vec3 n = normalize(vec3(-(a.x * 0.10 + b.x * 0.10 * near), 1.0, -(a.y * 0.10 + b.y * 0.10 * near)));
  float f = 0.03 + 0.97 * five(1.0 - max(dot(n, eye), 0.0));
  vec3 bounce = reflect(-eye, n); bounce.y = abs(bounce.y);
  vec3 mirror = aroundAt(bounce, 1.4);
  // Les rives se devinent dans l'eau : le reflet s'assombrit au ras de l'horizon.
  mirror *= mix(0.62, 1.0, smoothstep(0.02, 0.16, bounce.y));
  vec3 body = mix(bed, vec3(0.010, 0.105, 0.125), smoothstep(0.0, 2.6, deep)) * (aroundAt(vec3(0.0, 1.0, 0.0), 5.6) + u_lightColor * 0.5 * shade);
  vec3 h = normalize(u_light + eye);
  float rough = 0.012, k = max(dot(n, h), 0.0); k = k * k * (rough - 1.0) + 1.0;
  return mix(body, mirror, f) + u_lightColor * min(rough / (3.14159 * k * k), 18.0) * (0.03 + 0.97 * five(1.0 - max(dot(h, eye), 0.0))) * shade;
}`;

export const GROUND_VERTEX = `${HEAD}
layout(location = 0) in vec3 a_place;
/** Pente (x, z), eau, forêt. */
layout(location = 1) in vec4 a_more;
/** Distance à la voie. */
layout(location = 2) in float a_side;
uniform mat4 u_look;
uniform float u_move;
out vec3 v_world;
out vec4 v_more;
out float v_side;
void main() {
  v_world = a_place + vec3(u_move, 0.0, 0.0);
  v_more = a_more; v_side = a_side;
  gl_Position = u_look * vec4(v_world, 1.0);
}`;

export const GROUND_FRAGMENT = `${HEAD}
in vec3 v_world;
in vec4 v_more;
in float v_side;
out vec4 color;
uniform vec3 u_meadow;
uniform vec3 u_dry;
uniform vec3 u_field;
uniform vec3 u_soil;
uniform vec3 u_forest;
uniform vec3 u_verge;
uniform vec3 u_flower0;
uniform vec3 u_flower1;
uniform vec3 u_flower2;
uniform float u_clear;
${LIGHTS}${WATER}
void main() {
  vec3 to = u_eye - v_world;
  float far = length(to);
  vec3 eye = to / far;
  vec2 at = v_world.xz;
  float near = exp(-far / 70.0), mid = exp(-far / 420.0);
  // 4096 est un multiple de chaque motif : le paysage recommence sans raccord.
  vec4 d1 = texture(u_detail, at / 204.8), d2 = texture(u_detail, at.yx / 40.96 + 0.3), d3 = texture(u_detail, at / 8.0), d4 = texture(u_detail, at.yx / 2.0);
  vec3 n = normalize(vec3(-v_more.x, 1.0, -v_more.y));
  float steep = length(v_more.xy);
  float side = abs(v_side);

  float dry = smoothstep(0.40, 0.68, d1.a * 0.7 + d2.a * 0.3);
  vec3 base = mix(u_meadow, u_dry, dry * 0.62);
  // Des champs cousus ensemble, chacun sa couleur et ses sillons.
  vec2 f = vec2(at.x + at.y * 0.4, at.y - 0.0) / vec2(128.0, 92.0) + (d1.a - 0.5) * 0.10, id = vec2(mod(floor(f.x), 32.0), floor(f.y)), in_ = abs(fract(f) - 0.5);
  float pick = hash(id);
  float patch_ = smoothstep(0.42, 0.50, pick) * smoothstep(u_clear + 30.0, u_clear + 44.0, side + (d2.a - 0.5) * 16.0) * (1.0 - smoothstep(0.10, 0.24, steep)) * (1.0 - smoothstep(620.0, 900.0, side));
  vec3 crop = pick < 0.62 ? u_field : pick < 0.76 ? mix(u_soil, u_field, 0.25) : pick < 0.90 ? u_meadow * vec3(0.72, 0.92, 0.70) : mix(u_field, u_meadow, 0.6);
  float rows = 0.5 + 0.5 * sin((at.x * 0.94 + at.y * 0.34) * (pick < 0.7 ? 2.6 : 1.6));
  crop *= mix(1.0, 0.80 + 0.28 * rows, exp(-far / 190.0));
  float hedge = smoothstep(0.462, 0.478, max(in_.x, in_.y));
  base = mix(base, mix(crop, mix(u_meadow, u_forest, 0.55) * (0.6 + 0.8 * d3.a), hedge * 0.8), patch_);
  float wood = v_more.w * (1.0 - patch_ * 0.4);
  float crowns = d2.a * 0.5 + d3.a * 0.5;
  base = mix(base, u_forest * mix(0.45, 1.25, smoothstep(0.30, 0.70, crowns)), wood * mix(0.55, 0.94, smoothstep(120.0, 420.0, side)));
  base = mix(base, u_verge, 1.0 - smoothstep(u_clear + 0.4, u_clear + 1.3, side + (d4.a - 0.5) * 0.9));
  base = mix(base, u_soil, smoothstep(0.34, 0.62, steep + (d2.a - 0.5) * 0.3) * 0.7);
  float shore = smoothstep(-1.6, -0.35, v_more.z + (d2.a - 0.5) * 1.2);
  base = mix(base, mix(u_verge, u_dry, 0.3), shore);
  float blade = texture(u_detail, at.yx * vec2(1.5, 1.0)).a;
  base *= mix(1.0, 0.82 + 0.36 * d3.a, 0.25 + 0.75 * mid) * mix(1.0, 0.72 + 0.56 * d4.a, near) * mix(1.0, 0.66 + 0.68 * blade, exp(-far / 26.0));

  // Des fleurs par taches, seulement de près.
  if (far < 90.0 && patch_ < 0.5 && u_fall.y < 0.5) {
    vec2 g = at * 1.75, i2 = mod(floor(g), 1024.0);
    float who = hash(i2 + 3.0), kind = hash(i2 + 29.0);
    vec2 off = (vec2(hash(i2 + 11.0), hash(i2 + 17.0)) - 0.5) * 0.6;
    float spot = (1.0 - smoothstep(0.07, 0.15, length(fract(g) - 0.5 - off))) * step(mix(0.96, 0.72, smoothstep(0.50, 0.66, d2.a)), who) * smoothstep(u_clear + 1.2, u_clear + 2.6, side) * (1.0 - shore) * (1.0 - wood);
    base = mix(base, kind < 0.33 ? u_flower0 : kind < 0.66 ? u_flower1 : u_flower2, spot * (1.0 - smoothstep(45.0, 90.0, far)));
  }
  float wet = u_fall.x;
  base *= 1.0 - 0.30 * wet;
  float white = u_fall.y * smoothstep(0.16, 0.52, n.y * 0.72 + d2.a * 0.30 + d3.a * 0.18 * near - (1.0 - u_fall.y) * 0.4);
  base = mix(base, u_snowColor * (0.88 + 0.16 * d3.a), white * (1.0 - wood * 0.42));

  // Un léger relief sous la lumière rasante.
  n = normalize(n + vec3((d3.a - 0.5) * 0.9 * mid + (d4.a - 0.5) * 0.7 * near, 0.0, (d2.a - 0.5) * 0.8 * mid));
  float shade = shadeAt(v_world, n) * cloudShade(v_world);
  vec3 seen = lit(base, n, shade, v_world);
  // L'herbe laisse passer la lumière quand on regarde vers le soleil.
  seen += base * u_lightColor * pow(max(0.0, dot(-eye, u_light)), 4.0) * 0.55 * shade * (1.0 - white * 0.7);
  if (white > 0.0) {
    vec2 g = at * 26.0;
    float flake = step(0.988, hash(mod(floor(g), 4096.0) + floor(eye.xz * 30.0))) * (1.0 - smoothstep(0.1, 0.45, length(fract(g) - 0.5)));
    seen += u_lightColor * flake * exp(-far / 14.0) * white * 1.6 * shade;
  }
  if (v_more.z > 0.0) seen = mix(seen, lake(v_world, eye, far, base * 0.6, v_more.z, shade), smoothstep(0.0, 0.35, v_more.z));
  color = vec4(hazed(seen, -eye, far, v_world.y), 0.0);
}`;

export const PEAK_VERTEX = `${HEAD}
layout(location = 0) in vec3 a_place;
/** Normale, creux (0) ou crête (1). */
layout(location = 1) in vec4 a_more;
uniform mat4 u_look;
uniform vec3 u_slide;
out vec3 v_world;
out vec4 v_more;
out vec3 v_own;
void main() {
  v_own = a_place;
  v_world = a_place + u_slide;
  v_more = a_more;
  gl_Position = u_look * vec4(v_world, 1.0);
}`;

export const PEAK_FRAGMENT = `${HEAD}
in vec3 v_world;
in vec4 v_more;
in vec3 v_own;
out vec4 color;
uniform vec3 u_meadow;
uniform vec3 u_forest;
uniform vec3 u_rock;
uniform vec3 u_rockLight;
/** Altitude où la neige commence. */
uniform float u_snowLine;
${LIGHTS}
void main() {
  vec3 to = u_eye - v_world;
  float far = length(to);
  vec3 eye = to / far;
  vec3 n = normalize(v_more.xyz);
  vec4 a = texture(u_detail, v_own.xz / 1638.4), b = texture(u_detail, v_own.zx / 409.6);
  // Des strates et des ravines, plus marquées là où c'est raide.
  float cliff = texture(u_detail, vec2(v_own.x + v_own.z, v_own.y * 2.6) / 819.2).a;
  n = normalize(n + vec3(a.a - 0.5, 0.0, b.a - 0.5) * 0.85 * (1.4 - n.y) + vec3(cliff - 0.5, 0.0, 0.5 - cliff) * 0.5 * (1.0 - n.y));
  float high = v_own.y + (a.a - 0.5) * 420.0 + (b.a - 0.5) * 160.0;
  vec3 rock = mix(u_rock * 0.75, u_rockLight, smoothstep(0.3, 0.7, cliff * 0.6 + v_more.w * 0.5));
  vec3 base = mix(mix(u_forest * mix(0.6, 1.15, b.a), u_meadow * 0.85, smoothstep(0.46, 0.62, a.a) * 0.55), rock, smoothstep(0.30, 0.52, (1.0 - n.y) * 1.2 + smoothstep(280.0, 900.0, high) * 0.42));
  float snow = smoothstep(u_snowLine, u_snowLine + 260.0, high + v_more.w * 200.0) * smoothstep(0.38, 0.66, n.y + (b.a - 0.5) * 0.35);
  snow = max(snow, u_fall.y * smoothstep(0.42, 0.70, n.y + (b.a - 0.5) * 0.4) * 0.94);
  base = mix(base, u_snowColor, snow);
  float shade = cloudShade(v_world) * mix(0.55, 1.0, v_more.w);
  float facing = max(0.0, dot(n, u_light) * 0.95 + 0.05);
  vec3 seen = base * (u_lightColor * facing * shade * 1.12 + aroundAt(normalize(n + vec3(0.0, 0.35, 0.0)), 5.6) * mix(0.72, 1.0, v_more.w));
  color = vec4(hazed(seen, -eye, far, v_world.y), 0.0);
}`;

export const PROP_VERTEX = `${HEAD}
layout(location = 0) in vec3 a_place;
layout(location = 1) in vec3 a_normal;
layout(location = 2) in vec2 a_more;
layout(location = 3) in vec4 a_at;
layout(location = 4) in vec2 a_own;
uniform mat4 u_look;
uniform float u_move;
uniform float u_time;
uniform float u_sway;
uniform vec3 u_eye;
/** Vers le véhicule (à plat), sa distance, largeur à dégager : ce qui se met devant lui se fait tout petit. */
uniform vec4 u_clearWay;
out vec3 v_world;
out vec3 v_normal;
out vec2 v_more;
out float v_tint;
void main() {
  float c = cos(a_own.x), s = sin(a_own.x);
  vec3 p = a_place * a_at.w;
  vec3 at = a_at.xyz + vec3(u_move, 0.0, 0.0);
  vec2 q = at.xz - u_eye.xz;
  float along = dot(q, u_clearWay.xy), off = length(q - u_clearWay.xy * along);
  float open = smoothstep(u_clearWay.w * 0.6, u_clearWay.w, off + max(0.0, along - u_clearWay.z) * 2.0 + max(0.0, -along) * 1.2);
  p *= mix(open, 1.0, step(a_at.w, 1.04));
  p.xz = vec2(c * p.x - s * p.z, s * p.x + c * p.z);
  float bend = u_sway * a_place.y * a_place.y * a_at.w * 0.02;
  p.x += sin(u_time * 1.4 + at.x * 0.11 + at.z * 0.07) * bend; p.z += cos(u_time * 1.1 + at.x * 0.09) * bend * 0.6;
  v_world = at + p;
  v_normal = vec3(c * a_normal.x - s * a_normal.z, a_normal.y, s * a_normal.x + c * a_normal.z);
  v_more = a_more; v_tint = a_own.y;
  gl_Position = u_look * vec4(v_world, 1.0);
}`;

export const PROP_FRAGMENT = `${HEAD}
in vec3 v_world;
in vec3 v_normal;
in vec2 v_more;
in float v_tint;
out vec4 color;
uniform vec3 u_leaf;
uniform vec3 u_leafLight;
uniform vec3 u_autumn;
uniform vec3 u_trunk;
uniform vec3 u_wood;
uniform vec3 u_wall;
uniform vec3 u_roof;
uniform vec3 u_mark;
uniform vec3 u_meadow;
uniform vec3 u_dry;
/** Les herbes prennent la couleur du pré d'où elles sortent. */
uniform float u_grass;
/** Fenêtres allumées. */
uniform float u_home;
${LIGHTS}
void main() {
  vec3 to = u_eye - v_world;
  float far = length(to);
  vec3 eye = to / far;
  vec3 n = normalize(v_normal);
  float matter = floor(v_more.y + 0.5), open = v_more.x;
  float leaf = step(0.5, matter) * step(matter, 1.5), glass = step(3.5, matter) * step(matter, 4.5);
  vec3 base = u_trunk;
  if (leaf > 0.5) {
    base = mix(u_leaf, u_leafLight, clamp(v_tint * 0.75 + (open - 0.6) * 0.7, 0.0, 1.0));
    base = mix(base, u_autumn, smoothstep(0.86, 0.96, v_tint) * 0.8);
    if (u_grass > 0.5) {
      vec2 at = v_world.xz;
      base = mix(u_meadow, u_dry, smoothstep(0.40, 0.68, texture(u_detail, at / 204.8).a * 0.7 + texture(u_detail, at.yx / 40.96 + 0.3).a * 0.3) * 0.62) * (0.55 + 0.75 * open) * (0.85 + 0.35 * v_tint);
      n = normalize(mix(n, vec3(0.0, 1.0, 0.0), 0.7));
    }
    // Le feuillage est piqueté : ni lisse, ni plastique.
    float speck = texture(u_detail, v_world.xy * 0.33 + v_world.z * 0.21).a * 0.6 + texture(u_detail, v_world.zy * 0.9 + v_world.x * 0.4).a * 0.5;
    base *= mix(1.0, 0.42 + 1.05 * speck, exp(-far / 160.0));
    n = normalize(n + (speck - 0.55) * vec3(0.9, 0.7, -0.9) * exp(-far / 90.0));
  } else if (matter < 0.5) base *= 0.8 + 0.4 * v_tint;
  else if (matter < 2.5) base = u_wall * mix(vec3(1.0), vec3(0.93, 0.72, 0.56), step(0.72, v_tint)) * (0.92 + 0.1 * v_tint);
  else if (matter < 3.5) base = u_roof * mix(vec3(1.0), vec3(0.45, 0.9, 1.6), step(0.6, fract(v_tint * 7.0)));
  else if (matter < 4.5) base = vec3(0.05, 0.08, 0.11);
  else if (matter < 5.5) base = u_mark;
  else base = u_wood * (0.75 + 0.5 * v_tint);
  base *= 1.0 - 0.28 * u_fall.x * (1.0 - glass);
  float cap = u_fall.y * smoothstep(0.30, 0.72, n.y + (texture(u_detail, v_world.xz * 0.7).a - 0.5) * 0.8) * mix(1.0, smoothstep(0.45, 0.8, open), leaf) * (1.0 - glass);
  if (u_grass > 0.5) cap = u_fall.y * (0.55 + 0.4 * open);
  base = mix(base, u_snowColor, cap * 0.95);
  float shade = shadeAt(v_world, n) * cloudShade(v_world);
  float facing = dot(n, u_light);
  float direct = mix(max(0.0, facing), smoothstep(-0.45, 1.0, facing), leaf);
  vec3 seen = base * (u_lightColor * direct * shade * mix(1.0, open, 0.7) + (aroundAt(normalize(n + vec3(0.0, 0.3, 0.0)), 5.6) + lampsAt(v_world, n)) * mix(0.30, 1.0, open));
  // À contre-jour, les bords des feuilles s'allument.
  float against = pow(max(0.0, dot(-eye, u_light)), 3.0);
  seen += mix(u_leafLight, u_snowColor * 0.6, cap) * u_lightColor * against * leaf * open * open * 0.75 * shade * (1.0 - smoothstep(0.1, 0.75, dot(n, eye)));
  seen += glass * (vec3(1.9, 1.05, 0.42) * u_home * step(0.25, fract(v_tint * 13.0)) + aroundAt(reflect(-eye, n), 2.0) * 0.18);
  color = vec4(hazed(seen, -eye, far, v_world.y), 0.0);
}`;

/** La voie : la route, ou le ballast et ses rails. \`a_more\` : distance au milieu, matière (0 route, 1 ballast, 2 rail), penchant. */
export const WAY_VERTEX = `${HEAD}
layout(location = 0) in vec3 a_place;
layout(location = 1) in vec3 a_more;
uniform mat4 u_look;
uniform float u_move;
out vec3 v_world;
out vec3 v_more;
void main() {
  v_world = a_place + vec3(u_move, 0.0, 0.0);
  v_more = a_more;
  gl_Position = u_look * vec4(v_world, 1.0);
}`;

export const WAY_FRAGMENT = `${HEAD}
in vec3 v_world;
in vec3 v_more;
out vec4 color;
uniform vec3 u_asphalt;
uniform vec3 u_mark;
uniform vec3 u_verge;
uniform vec3 u_ballast;
uniform vec3 u_railColor;
uniform vec3 u_wood;
uniform float u_lane;
uniform sampler2D u_mirror;
uniform float u_mirrored;
/** Où roule le véhicule (distance au milieu), demi-écart de ses roues. */
uniform vec2 u_track;
${LIGHTS}
void main() {
  vec3 to = u_eye - v_world;
  float far = length(to);
  vec3 eye = to / far;
  float d = v_more.x, side = abs(d), matter = floor(v_more.y + 0.5);
  vec2 at = vec2(v_world.x, d);
  float near = exp(-far / 38.0), mid = exp(-far / 190.0);
  vec4 big = texture(u_detail, at / 16.0), grain = texture(u_detail, at / 1.28), fine = texture(u_detail, at.yx * 2.0);
  float edge = fwidth(d) * 0.75 + 0.012;
  vec3 n = vec3(0.0, 1.0, 0.0), base;
  float gloss = 0.0, puddle = 0.0;
  if (matter < 0.5) {
    base = u_asphalt * (0.78 + 0.34 * big.a) * mix(1.0, 0.55 + 0.9 * fine.a, near);
    // Les bandes de roulement sont lustrées, le milieu plus sombre.
    float worn = exp(-sq((abs(side - u_lane * 0.5) - u_lane * 0.24) / 0.42));
    base *= 1.0 + 0.16 * worn;
    float line = 1.0 - smoothstep(-edge, edge, abs(side - u_lane + 0.28) - 0.075);
    float dash = (1.0 - smoothstep(-edge, edge, side - 0.075)) * smoothstep(0.0, 0.03, abs(fract(at.x / 8.0) - 0.5) - 0.17);
    float mark = max(line, dash) * smoothstep(0.24, 0.42, grain.a + 0.10);
    base = mix(base, u_mark, mark * 0.88);
    base = mix(base, u_verge, smoothstep(u_lane + 0.10, u_lane + 0.42, side + (fine.a - 0.5) * 0.22));
    gloss = 0.5;
    puddle = smoothstep(0.50, 0.62, big.a * 0.75 + texture(u_detail, at / 5.12 + 0.4).a * 0.28 + worn * 0.03) * (1.0 - smoothstep(u_lane - 0.5, u_lane + 0.3, side));
  } else if (matter < 1.5) {
    float stone = texture(u_detail, at).b * 0.5 + fine.a * 0.8;
    base = u_ballast * mix(1.0, 0.42 + 0.95 * stone, 0.25 + 0.75 * near);
    // Au loin, les traverses ne sont plus que des rayures.
    float bar = (1.0 - smoothstep(0.18, 0.30, abs(fract(at.x / 0.8 + 0.12) - 0.5))) * (1.0 - smoothstep(1.7, 1.85, side));
    base = mix(base, u_wood, bar * smoothstep(60.0, 160.0, far) * exp(-far / 320.0));
    n = normalize(vec3((fine.r - 0.5) * 0.8 * near, 1.0, v_more.z * 0.6 + (fine.g - 0.5) * 0.8 * near));
  } else {
    base = u_railColor * 0.55;
    n = normalize(vec3(0.0, 1.0, v_more.z));
    gloss = 1.0;
  }
  float wet = u_fall.x;
  base *= 1.0 - 0.42 * wet * step(matter, 1.5);
  float snow = 0.0;
  if (u_fall.y > 0.0 && matter < 1.5) {
    // Les roues ont dégagé deux traces.
    float ruts = matter < 0.5 ? exp(-sq((abs(d - u_track.x) - u_track.y) / 0.34)) + exp(-sq((abs(d + u_track.x) - u_track.y) / 0.34)) : 0.25 * step(side, 2.0);
    snow = u_fall.y * smoothstep(0.20, 0.55, big.a * 0.5 + grain.a * 0.35 + 0.22 - ruts * 0.62);
    base = mix(base, u_snowColor * (0.84 + 0.2 * grain.a), snow);
    puddle *= 1.0 - u_fall.y;
  }
  float shade = shadeAt(v_world, n) * cloudShade(v_world);
  vec3 seen = lit(base, n, shade, v_world);
  float wetness = max(wet * mix(0.45, 1.0, puddle), gloss * 0.10) * (1.0 - snow);
  if (matter > 1.5) wetness = 1.0;
  if (wetness > 0.01) {
    vec2 ripple = (grain.rg - 0.5) * mix(0.16, 0.010, puddle * wet) * mid;
    if (wet > 0.0) {
      vec2 g = at * 3.2, id = mod(floor(g), 4096.0), f = fract(g) - 0.5;
      float t = fract(u_time * 1.9 + hash(id)), r = length(f - (vec2(hash(id + 3.0), hash(id + 9.0)) - 0.5) * 0.5);
      ripple += normalize(f + 1e-4) * sin((r - t * 0.4) * 40.0) * exp(-abs(r - t * 0.4) * 22.0) * (1.0 - t) * 0.16 * wet * near;
    }
    vec3 m = normalize(n + vec3(ripple.x, 0.0, ripple.y));
    float f = mix(0.035, 0.55, step(1.5, matter)) + 0.965 * five(1.0 - max(dot(m, eye), 0.0)) * mix(0.55, 1.0, puddle);
    vec3 bounce = reflect(-eye, m); bounce.y = abs(bounce.y) + 0.01;
    vec3 mirror = aroundAt(bounce, mix(4.0, 0.8, puddle * wet)) * mix(0.72, 1.0, smoothstep(0.02, 0.25, bounce.y));
    if (u_mirrored > 0.0 && matter < 0.5) {
      vec2 spot = gl_FragCoord.xy / vec2(textureSize(u_mirror, 0)) * u_mirrored + m.xz * vec2(0.10, 0.22);
      vec4 car = texture(u_mirror, spot);
      mirror = mix(mirror, car.rgb, car.a * mix(0.75, 1.0, puddle));
      f = mix(f, max(f, 0.30), car.a);
    }
    seen = mix(seen, mirror, clamp(f * wetness * 1.15, 0.0, 0.92));
    vec3 h = normalize(u_light + eye);
    float rough = mix(0.09, 0.006, puddle * wet), k = max(dot(m, h), 0.0); k = k * k * (rough - 1.0) + 1.0;
    seen += u_lightColor * min(rough / (3.14159 * k * k), 16.0) * (0.04 + 0.96 * five(1.0 - max(dot(h, eye), 0.0))) * wetness * shade;
    // Les phares s'étirent dans la route mouillée.
    seen += lampsAt(v_world, n) * wet * 0.22 * (0.4 + puddle);
  }
  color = vec4(hazed(seen, -eye, far, v_world.y), 0.0);
}`;
