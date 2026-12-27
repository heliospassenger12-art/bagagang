/** Le véhicule : peinture laquée, vitres, reflets du ciel, lumière de contour, neige sur le toit, feux de nuit. */
import { HASH, HEAD, HAZE, SKY } from './common';
import { TURN } from './air';

export const SHADOW = `
uniform sampler2DShadow u_shadows;
/** De la scène vers la carte des ombres : de près (le véhicule), puis de loin (le décor). */
uniform mat4 u_shade0;
uniform mat4 u_shade1;
/** Combien les ombres comptent (le soleil derrière les nuages n'en fait presque plus). */
uniform float u_shadow;
float shadeIn(mat4 way, float tile, vec3 p, float soft) {
  vec3 q = (way * vec4(p, 1.0)).xyz * 0.5 + 0.5;
  if (q.x < 0.01 || q.y < 0.01 || q.x > 0.99 || q.y > 0.99 || q.z > 1.0) return 1.0;
  float e = soft / float(textureSize(u_shadows, 0).y), lit = 0.0;
  float turn = fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715)))) * 6.283;
  mat2 spin = mat2(cos(turn), sin(turn), -sin(turn), cos(turn));
  for (int i = 0; i < 5; i++) {
    float a = float(i) * 2.399963, r = sqrt((float(i) + 0.4) / 5.0) * e;
    vec2 o = spin * vec2(cos(a), sin(a)) * r;
    vec2 at = clamp(q.xy + o, 0.002, 0.998);
    lit += texture(u_shadows, vec3((at.x + tile) * 0.5, at.y, q.z));
  }
  return lit / 5.0;
}
float shadeAt(vec3 p, vec3 n) {
  if (u_shadow <= 0.0) return 1.0;
  float near = shadeIn(u_shade0, 0.0, p + n * 0.03, 2.2), wide = shadeIn(u_shade1, 1.0, p + n * 0.12, 1.6);
  return mix(1.0, min(near, wide), u_shadow);
}`;

/** Le ciel des reflets. \`blur\` : 0 = net, 7 = une seule lueur. */
export const ENV = `
uniform sampler2D u_around;
${TURN}
vec3 aroundAt(vec3 d, float blur) { return textureLod(u_around, turnOf(d), blur).rgb; }`;

export const RIDE_VERTEX = `${HEAD}
layout(location = 0) in vec3 a_place;
layout(location = 1) in float a_open;
layout(location = 2) in vec3 a_normal;
layout(location = 3) in vec2 a_paint;
uniform float u_reach;
uniform mat4 u_model;
uniform mat4 u_look;
out vec3 v_place;
out vec3 v_world;
out vec3 v_normal;
out vec2 v_paint;
out float v_open;
out float v_flank;
void main() {
  // Le modèle a son avant en x, sa droite en y et son haut en z.
  v_place = a_place * u_reach;
  vec4 at = u_model * vec4(v_place.xzy, 1.0);
  v_world = at.xyz;
  v_normal = mat3(u_model) * a_normal.xzy;
  v_paint = a_paint;
  v_flank = a_normal.y;
  v_open = a_open;
  gl_Position = u_look * at;
}`;

export const RIDE_FRAGMENT = `${HEAD}
in vec3 v_place;
in vec3 v_world;
in vec3 v_normal;
in vec2 v_paint;
in float v_open;
/** De quel côté regarde cette tôle : 1 = à droite, −1 = à gauche. */
in float v_flank;
out vec4 color;
uniform sampler2D u_image;
/** Le nom, projeté à plat sur chaque flanc : milieu (avant, haut), largeur, hauteur ; largeur nulle : pas de nom. */
uniform sampler2D u_plate;
uniform vec4 u_plateAt;
uniform sampler2D u_detail;
uniform vec3 u_eye;
uniform vec3 u_light;
uniform vec3 u_lightColor;
/** Phares, vitres allumées. */
uniform vec2 u_lit;
uniform float u_headed;
/** Pluie, neige. */
uniform vec2 u_fall;
uniform float u_time;
uniform float u_back;
/** Longueur du véhicule, en mètres. */
uniform float u_size;
uniform vec2 u_top;
/** La nuit, une clarté venue de l'œil : on lit encore les couleurs du flanc à l'ombre de la lune. */
uniform vec3 u_fill;
uniform float u_clip;
/** Dessiné à part pour un reflet : l'alpha dit où il est. */
uniform float u_solid;
uniform vec3 u_snowColor;
${HASH}${SKY}${HAZE}${SHADOW}${ENV}
const vec3 GLASS = vec3(0.043, 0.102, 0.173);
const vec3 LAMP = vec3(1.0, 0.886, 0.557);
const vec3 TAIL = vec3(0.839, 0.157, 0.157);
const vec3 METAL = vec3(0.525, 0.557, 0.573);
const vec3 RUBBER = vec3(0.227, 0.208, 0.196);
float is(vec3 seen, vec3 wanted) { return 1.0 - smoothstep(0.07, 0.17, distance(seen, wanted)); }
void main() {
  if (v_world.y < u_clip) discard;
  vec3 paint = texture(u_image, v_paint).rgb;
  float glass = is(paint, GLASS), lamp = is(paint, LAMP), tail = is(paint, TAIL), metal = is(paint, METAL), rubber = is(paint, RUBBER);
  if (v_place.z > u_top.x) glass = lamp = tail = 0.0;
  lamp *= u_top.y * u_headed;
  vec3 base = pow(paint, vec3(2.2));
  float name = 0.0, spot = 0.0;
  // Pas sur le bout des ailes, à la même hauteur mais loin du flanc.
  if (u_plateAt.z > 0.0 && abs(v_flank) > 0.12 && abs(v_place.y) < 0.32) {
    // Lu dans le bon sens des deux côtés : à droite l'avant est à droite du mot, à gauche il est à sa gauche.
    vec2 at = vec2((v_place.x - u_plateAt.x) / u_plateAt.z * sign(v_flank), -(v_place.z - u_plateAt.y) / u_plateAt.w) + 0.5;
    // La nuit, une petite lampe éclaire le nom, comme sur les vrais avions.
    vec2 off = (at - 0.5) * vec2(1.7, 1.15);
    spot = exp(-dot(off, off) * 2.6) * smoothstep(0.12, 0.4, abs(v_flank));
    if (all(greaterThan(at, vec2(0.0))) && all(lessThan(at, vec2(1.0)))) {
      vec4 ink = texture(u_plate, at);
      float on = ink.a * smoothstep(0.12, 0.3, abs(v_flank)) * (1.0 - max(max(lamp, tail), rubber));
      base = mix(base, pow(ink.rgb / max(ink.a, 0.01), vec3(2.2)), on);
      glass *= 1.0 - on; metal *= 1.0 - on;
      name = on;
    }
  }
  vec3 n = normalize(v_normal);
  vec3 to = u_eye - v_world;
  float far = length(to);
  vec3 eye = to / far;
  if (dot(n, eye) < 0.0) n = normalize(n - eye * dot(n, eye) * 1.02);
  // La pluie ruisselle : de petites gouttes déforment les reflets.
  float wet = u_fall.x;
  if (wet > 0.0) {
    vec2 at = v_place.xz * 9.0 + vec2(u_time * 0.10 * sign(v_place.x), u_time * 0.25);
    vec2 bead = texture(u_detail, at).rg - 0.5;
    n = normalize(n + vec3(bead.x, 0.0, bead.y) * 0.30 * wet);
  }
  float rough = mix(mix(0.30, 0.05, glass), 0.85, rubber);
  rough = mix(rough, 0.34, metal);
  rough = mix(rough, rough * 0.6, wet);
  // La neige se pose sur ce qui regarde le ciel.
  float cap = u_fall.y * smoothstep(0.42, 0.86, n.y + (texture(u_detail, v_place.xy * 5.0).a - 0.5) * 0.7) * (1.0 - glass * 0.7) * v_open * (1.0 - name);
  base = mix(base, u_snowColor, cap * 0.92);
  glass *= 1.0 - cap; rough = mix(rough, 0.9, cap);

  float open = 0.22 + 0.78 * v_open;
  float shade = shadeAt(v_world, n);
  float facing = dot(n, u_light);
  float direct = smoothstep(-0.10, 1.0, facing) * mix(0.55, 1.0, v_open) * shade;
  vec3 ambient = aroundAt(normalize(n + vec3(0.0, 0.12, 0.0)), 5.4) * open;
  vec3 seen = base * (u_lightColor * direct + ambient * 1.05 + u_fill * (0.35 + 0.65 * max(dot(n, eye), 0.0)) * (1.0 + 2.2 * name));
  seen += base * vec3(1.0, 0.90, 0.74) * spot * u_lit.y * 0.55 * (1.0 - glass);
  // Laque : le ciel s'y reflète, surtout de biais.
  float ndv = max(dot(n, eye), 0.0);
  float edge = pow(1.0 - ndv, 5.0);
  float shine = mix(mix(0.045, 0.11, glass), 0.42, metal);
  float fresnel = (shine + (1.0 - shine) * edge * (1.0 - rough * 0.72));
  vec3 bounce = reflect(-eye, n);
  vec3 mirror = aroundAt(bounce, 0.6 + rough * 5.0);
  seen = mix(seen, seen * mix(1.0, 0.35, glass), fresnel) + mirror * fresnel * mix(open, 1.0, glass * 0.6) * (1.0 - rubber * 0.8);
  vec3 h = normalize(u_light + eye);
  float a2 = max(rough * rough, 0.012); a2 *= a2;
  float k = max(dot(n, h), 0.0); k = k * k * (a2 - 1.0) + 1.0;
  float spark = a2 / (3.14159 * k * k) * step(0.0, facing);
  seen += u_lightColor * min(spark, 14.0) * (shine + (1.0 - shine) * pow(1.0 - max(dot(h, eye), 0.0), 5.0)) * shade * mix(1.0, 0.2, rubber);
  // Lumière de contour quand on regarde vers le soleil.
  float rim = pow(1.0 - ndv, 3.2) * max(0.0, dot(-eye, u_light) * 0.75 + 0.25) * smoothstep(-0.55, 0.45, facing);
  seen += u_lightColor * rim * 0.55 * v_open * shade;

  // La nuit : vitres chaudes, une par une un peu différentes ; phares et feux.
  float cell = floor(v_place.x * 29.0) + (v_place.z > 0.33 ? 40.0 : 0.0);
  // Un pare-brise est d'un seul tenant, et moins éclairé que les places.
  float front_ = 1.0 - smoothstep(0.35, 0.7, abs(v_flank));
  float mood = mix(0.55 + 0.45 * hash(vec2(cell, step(0.0, v_place.y))), 0.35, front_);
  vec3 warm = mix(vec3(1.0, 0.44, 0.12), vec3(1.0, 0.70, 0.34), 0.5 + 0.5 * mood) * (0.9 + 0.9 * mood) * (0.78 + 0.22 * ndv);
  seen += warm * glass * u_lit.y * mix(1.0, 0.45, front_);
  vec3 front = u_back > 0.5 ? vec3(2.6, 0.10, 0.06) : vec3(5.0, 4.2, 2.7);
  seen = mix(seen, mix(base * 1.2, front, u_lit.x), lamp * (0.35 + 0.65 * u_lit.x));
  seen = mix(seen, vec3(2.4, 0.08, 0.05), tail * (0.18 + 0.82 * u_lit.x));
  color = vec4(hazed(seen, -eye, far, v_world.y), u_solid);
}`;

/** Pour les ombres : la forme seule. */
export const DARK_VERTEX = `${HEAD}
layout(location = 0) in vec3 a_place;
uniform float u_reach;
uniform mat4 u_model;
uniform mat4 u_look;
void main() { gl_Position = u_look * (u_model * vec4((a_place * u_reach).xzy, 1.0)); }`;
export const DARK_FRAGMENT = `${HEAD}
void main() {}`;
