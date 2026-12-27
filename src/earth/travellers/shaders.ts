/** Ce que la carte graphique exécute pour les voyageurs : véhicules, points lumineux et nuages, traits, ciel, pluie. */

/** Les couleurs « signal » de la peinture : `docs/vehicules/fabriquer.cjs` peint les vitres, les phares et les feux exactement ainsi. */
const SIGNALS = `
const vec3 GLASS = vec3(0.043, 0.102, 0.173);
const vec3 LAMP = vec3(1.0, 0.886, 0.557);
const vec3 TAIL = vec3(0.839, 0.157, 0.157);
float is(vec3 seen, vec3 wanted) { return 1.0 - smoothstep(0.07, 0.17, distance(seen, wanted)); }`;

export const RIDE_VERTEX = `#version 300 es
precision highp float;
layout(location = 0) in vec3 a_place;
layout(location = 1) in float a_open;
layout(location = 2) in vec3 a_normal;
layout(location = 3) in vec2 a_paint;
layout(location = 4) in vec4 i_ahead;
layout(location = 5) in vec4 i_right;
layout(location = 6) in vec4 i_up;
layout(location = 7) in vec4 i_place;
layout(location = 8) in vec4 i_sun;
layout(location = 9) in vec4 i_eye;
layout(location = 10) in vec4 i_tint;
uniform float u_reach;
out vec3 v_normal;
out vec2 v_paint;
out float v_open;
out vec3 v_sun;
out vec3 v_eye;
out float v_alpha;
out float v_back;
out vec4 v_tint;
out vec3 v_place;
void main() {
  vec3 p = a_place * u_reach;
  v_place = p;
  v_normal = a_normal;
  v_paint = a_paint;
  v_open = a_open;
  v_sun = i_sun.xyz;
  v_eye = i_eye.xyz;
  v_alpha = i_eye.w;
  v_back = i_sun.w;
  v_tint = i_tint;
  gl_Position = i_ahead * p.x + i_right * p.y + i_up * p.z + i_place;
}`;

export const RIDE_FRAGMENT = `#version 300 es
precision highp float;
in vec3 v_normal;
in vec2 v_paint;
in float v_open;
in vec3 v_sun;
in vec3 v_eye;
in float v_alpha;
in float v_back;
/** Couleur de la carrosserie, et sa force (0 : celle du modèle ; −1 : pareil, sans notre nom). */
in vec4 v_tint;
in vec3 v_place;
uniform sampler2D u_image;
/** « BagaGang » sur chaque flanc, dans le bon sens (cinema/nameplate.ts) : milieu, largeur, hauteur ; largeur nulle : rien. */
uniform sampler2D u_plate;
uniform vec4 u_plateAt;
uniform vec3 u_sun;
uniform vec3 u_sky;
uniform vec3 u_ground;
/** Phares, puis vitres : 0 = éteints. */
uniform vec2 u_lit;
/** Ombre portée : une seule couleur. */
uniform vec4 u_shadow;
out vec4 color;
${SIGNALS}
void main() {
  if (u_shadow.a > 0.0) { color = vec4(u_shadow.rgb, 1.0) * u_shadow.a * v_alpha; return; }
  vec3 paint = texture(u_image, v_paint).rgb;
  float glass = is(paint, GLASS);
  float lamp = is(paint, LAMP);
  float tail = is(paint, TAIL);
  // En couleur, le blanc prend la teinte et la bande devient blanche.
  float white = smoothstep(0.62, 0.86, min(paint.r, min(paint.g, paint.b)));
  float stripe = smoothstep(0.30, 0.50, paint.r - paint.b) * (1.0 - lamp) * (1.0 - tail);
  paint = mix(paint, mix(mix(paint, vec3(0.98), stripe), v_tint.rgb, white), max(v_tint.a, 0.0));
  vec2 spot = vec2((v_place.x - u_plateAt.x) * sign(v_normal.y), u_plateAt.y - v_place.z) / max(u_plateAt.zw, vec2(0.001)) + 0.5;
  vec4 ink = texture(u_plate, spot);
  // Pas sur le bout des ailes, à la même hauteur mais loin du flanc.
  if (u_plateAt.z > 0.0 && v_tint.a == 0.0 && abs(v_place.y) < 0.32 && all(greaterThan(spot, vec2(0.0))) && all(lessThan(spot, vec2(1.0)))) {
    float name = ink.a * smoothstep(0.12, 0.3, abs(v_normal.y)) * (1.0 - max(lamp, tail));
    paint = mix(paint, ink.rgb / max(ink.a, 0.01), name);
    glass *= 1.0 - name;
  }
  vec3 base = pow(paint, vec3(2.2));
  vec3 n = normalize(v_normal);
  vec3 eye = normalize(v_eye);
  vec3 sun = normalize(v_sun);
  float open = 0.30 + 0.70 * v_open;
  float direct = smoothstep(-0.30, 0.95, dot(n, sun)) * mix(0.45, 1.0, v_open);
  float high = 0.5 + 0.5 * n.z;
  vec3 light = u_sun * direct * 0.92 + mix(u_ground, u_sky, high) * open * 0.74;
  float edge = pow(1.0 - max(dot(n, eye), 0.0), 3.0);
  float shine = pow(max(dot(n, normalize(sun + eye)), 0.0), 42.0);
  vec3 seen = base * light;
  // Le ciel se reflète dans les vitres et un peu sur la carrosserie.
  vec3 bounce = reflect(-eye, n);
  vec3 mirror = mix(u_ground * 0.5, u_sky, smoothstep(-0.2, 0.7, bounce.z));
  seen += mirror * mix(0.05 + 0.20 * edge, 0.16 + 0.55 * edge, glass) * v_open;
  seen += u_sun * shine * mix(0.13, 0.75, glass);
  vec3 warm = mix(vec3(1.0, 0.56, 0.16), vec3(1.0, 0.78, 0.40), 0.5 + 0.5 * n.z) * (0.95 + 0.25 * max(dot(n, eye), 0.0));
  seen = mix(seen, warm, glass * u_lit.y);
  vec3 front = v_back > 0.5 ? vec3(1.0, 0.05, 0.03) : vec3(1.0, 0.90, 0.62);
  seen = mix(seen, front, lamp * (0.25 + 0.75 * u_lit.x));
  seen = mix(seen, vec3(1.0, 0.04, 0.03), tail * (0.3 + 0.7 * u_lit.x));
  color = vec4(pow(clamp(seen, 0.0, 1.0), vec3(1.0 / 2.2)), 1.0) * v_alpha;
}`;

/** Un point lumineux ou un nuage : toujours face à nous. */
export const SPRITE_VERTEX = `#version 300 es
precision highp float;
layout(location = 0) in vec2 a_corner;
layout(location = 4) in vec4 i_place;
layout(location = 5) in vec4 i_shape;
layout(location = 6) in vec4 i_color;
uniform vec2 u_screen;
out vec2 v_spot;
out vec4 v_color;
flat out float v_image;
void main() {
  v_spot = a_corner;
  v_color = i_color;
  v_image = i_shape.w;
  float c = cos(i_shape.z), s = sin(i_shape.z);
  vec2 p = a_corner * i_shape.xy;
  p = vec2(p.x * c - p.y * s, p.x * s + p.y * c);
  gl_Position = i_place + vec4(p * 2.0 / u_screen * i_place.w, 0.0, 0.0);
}`;

/** `v_image` : 0 à 2 = nuage ; −1 = lueur. */
export const SPRITE_FRAGMENT = `#version 300 es
precision highp float;
precision highp sampler2DArray;
in vec2 v_spot;
in vec4 v_color;
flat in float v_image;
uniform sampler2DArray u_puffs;
out vec4 color;
void main() {
  float r = length(v_spot);
  if (v_image > -0.5) {
    vec4 puff = texture(u_puffs, vec3(v_spot.x * 0.5 + 0.5, 0.5 - v_spot.y * 0.5, v_image));
    float shape = puff.a * v_color.a;
    // Le dessous d'un nuage est plus sombre que son dessus.
    color = vec4(puff.rgb * v_color.rgb * (0.86 + 0.14 * smoothstep(-0.6, 0.5, v_spot.y)), 1.0) * shape;
  } else {
    float glow = max(0.0, 1.0 - r);
    float core = smoothstep(0.26, 0.10, r);
    // La lueur s'ajoute à ce qui est derrière : pas de bord noir.
    color = vec4(mix(v_color.rgb, vec3(1.0), core * 0.8) * (glow * glow * 0.75 + core), core * 0.6) * v_color.a;
  }
}`;

/** Un trait entre deux points de l'image, large d'un nombre de points à chaque bout. */
export const RIBBON_VERTEX = `#version 300 es
precision highp float;
layout(location = 0) in vec2 a_corner;
layout(location = 4) in vec4 i_from;
layout(location = 5) in vec4 i_to;
layout(location = 6) in vec4 i_color0;
layout(location = 7) in vec4 i_color1;
/** Largeur au début, à la fin ; bords flous (0 à 1) ; bouts prolongés (1 : traits qui se suivent). */
layout(location = 8) in vec4 i_wide;
uniform vec2 u_screen;
out float v_across;
out vec4 v_color;
flat out float v_soft;
flat out float v_half;
void main() {
  float along = a_corner.x * 0.5 + 0.5;
  vec2 a = i_from.xy / i_from.w * u_screen * 0.5;
  vec2 b = i_to.xy / i_to.w * u_screen * 0.5;
  vec2 way = b - a;
  way = length(way) > 0.001 ? normalize(way) : vec2(1.0, 0.0);
  float wide = mix(i_wide.x, i_wide.y, along);
  vec4 p = mix(i_from, i_to, along);
  // Un peu de marge autour du trait pour adoucir ses bords.
  float reach = wide * 0.5 + 1.0;
  vec2 push = vec2(-way.y, way.x) * a_corner.y * reach + way * a_corner.x * wide * 0.5 * i_wide.w;
  v_across = a_corner.y * reach;
  v_half = max(i_wide.x, i_wide.y) * 0.5;
  v_soft = i_wide.z;
  v_color = mix(i_color0, i_color1, along);
  gl_Position = p + vec4(push * 2.0 / u_screen * p.w, 0.0, 0.0);
}`;

export const RIBBON_FRAGMENT = `#version 300 es
precision highp float;
in float v_across;
in vec4 v_color;
flat in float v_soft;
flat in float v_half;
out vec4 color;
void main() {
  float r = abs(v_across);
  float crisp = 1.0 - smoothstep(v_half - 0.5, v_half + 0.5, r);
  float soft = max(0.0, 1.0 - r / max(v_half, 0.5));
  color = vec4(v_color.rgb, 1.0) * v_color.a * mix(crisp, soft * soft * (3.0 - 2.0 * soft), v_soft);
}`;

export const FULL_VERTEX = `#version 300 es
precision highp float;
layout(location = 0) in vec2 a_corner;
uniform vec3 u_middle;
uniform vec3 u_right;
uniform vec3 u_top;
out vec3 v_ray;
out vec2 v_screen;
void main() {
  vec2 p = a_corner;
  v_screen = p;
  v_ray = u_middle + u_right * p.x + u_top * p.y;
  gl_Position = vec4(p, 0.0, 1.0);
}`;

/** `u_pass` : 0 = le ciel, là où la carte est vide ; 1 = l'air entre nous et le sol. */
export const AIR_FRAGMENT = `#version 300 es
precision highp float;
in vec3 v_ray;
uniform int u_pass;
uniform float u_round;
uniform vec3 u_eye;
uniform float u_reach;
uniform vec3 u_sunWay;
uniform float u_sunHeight;
uniform vec3 u_zenith;
uniform vec3 u_halfway;
uniform vec3 u_horizon;
uniform vec3 u_glow;
uniform vec4 u_veil;
uniform float u_stars;
/** Brouillard, puis couverture nuageuse (0 à 1). */
uniform vec2 u_air;
uniform float u_pixel;
out vec4 color;
float hash(vec3 p) { p = fract(p * vec3(0.1031, 0.1030, 0.0973)); p += dot(p, p.yxz + 33.33); return fract((p.x + p.y) * p.z); }
void main() {
  vec3 ray = normalize(v_ray);
  vec3 up; float rise; float away; float limb;
  if (u_round > 0.5) {
    float far = length(u_eye);
    up = u_eye / far;
    rise = acos(clamp(dot(ray, -up), -1.0, 1.0)) - asin(1.0 / far);
    float b = dot(u_eye, ray);
    away = -b - sqrt(max(0.0, b * b - far * far + 1.0));
    limb = sqrt(far * far - 1.0);
  } else {
    up = vec3(0.0, 0.0, 1.0);
    rise = asin(clamp(ray.z, -1.0, 1.0));
    away = ray.z < 0.0 ? u_eye.z / -ray.z : 1e6;
    limb = 1e6;
  }
  vec3 flatRay = normalize(ray - up * dot(ray, up) + 1e-6);
  vec3 flatSun = normalize(u_sunWay - up * dot(u_sunWay, up) + 1e-6);
  float toSun = max(0.0, dot(flatRay, flatSun));
  float low = 1.0 - smoothstep(4.0, 26.0, abs(u_sunHeight + 1.0));
  vec3 edge = mix(u_horizon, u_glow, pow(toSun, 3.0) * mix(0.25, 0.95, low) * (1.0 - u_air.y * 0.8));
  float near = acos(clamp(dot(ray, u_sunWay), -1.0, 1.0));
  float clear = 1.0 - u_air.y;
  // La lueur du soleil éclaire le ciel ET la brume : sans cela, l'horizon se verrait comme un trait.
  vec3 shine = u_sunHeight > -3.0 ? u_glow * exp(-near * 7.0) * 0.55 * clear : vec3(0.0);
  if (u_pass == 0) {
    // Trois couleurs : au ras de l'horizon, à mi-hauteur (c'est elle qu'on voit surtout), puis tout en haut.
    vec3 sky = mix(edge, u_halfway, smoothstep(0.0, 0.17, rise));
    sky = mix(sky, u_zenith, smoothstep(0.1, 0.5, rise));
    // Un gros soleil dessiné, et sa lueur.
    sky += shine;
    if (u_sunHeight > -3.0) sky = mix(sky, mix(u_glow, vec3(1.0), 0.72), (1.0 - smoothstep(0.052, 0.052 + u_pixel * 1.5, near)) * clear);
    if (u_stars > 0.0) {
      vec3 cell = ray * 150.0;
      vec3 id = floor(cell);
      float pick = hash(id);
      float d = length(fract(cell) - 0.5 - (vec3(hash(id + 7.0), hash(id + 13.0), hash(id + 19.0)) - 0.5) * 0.5);
      sky += vec3(0.92, 0.95, 1.0) * smoothstep(0.20, 0.02, d) * step(0.84, pick) * (0.2 + 0.8 * fract(pick * 91.7)) * u_stars * clear * smoothstep(0.015, 0.09, rise);
    }
    sky = mix(sky, edge + shine, u_air.x * 0.9);
    color = vec4(sky, 1.0);
    return;
  }
  if (rise > 0.0) { color = vec4(0.0); return; }
  float x = away / u_reach;
  float haze = 1.0 - exp(-pow(x / mix(2.9, 1.15, u_air.x), 2.4));
  haze = max(haze * 0.94, pow(clamp(away / limb, 0.0, 1.0), 5.0) * 0.9);
  haze = max(haze, u_air.x * 0.5);
  float alpha = u_veil.a + haze * (1.0 - u_veil.a);
  vec3 tint = u_veil.rgb * u_veil.a * (1.0 - haze) + (edge + shine) * haze;
  color = vec4(tint, alpha);
}`;

/** La pluie ou la neige devant nous. `u_fall` : pluie, neige (0 à 1) ; `u_time` en secondes. */
export const FALL_FRAGMENT = `#version 300 es
precision highp float;
in vec2 v_screen;
uniform vec2 u_fall;
uniform vec2 u_size;
uniform float u_time;
uniform vec3 u_rain;
uniform vec3 u_snow;
uniform float u_flash;
out vec4 color;
float hash(vec2 p) { vec3 q = fract(vec3(p.xyx) * vec3(0.1031, 0.1030, 0.0973)); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
void main() {
  vec2 p = (v_screen * 0.5 + 0.5) * u_size;
  float wet = 0.0;
  if (u_fall.x > 0.0) {
    for (int i = 0; i < 3; i++) {
      float k = 1.0 + float(i) * 0.55;
      vec2 cell = vec2(15.0, 118.0) / k * 1.5;
      vec2 q = p; q.x += p.y * 0.17; q.y += u_time * (980.0 / k);
      q.x += float(i) * 37.0;
      vec2 id = floor(q / cell);
      q.y += hash(vec2(id.x, float(i))) * cell.y;
      id = floor(q / cell);
      vec2 f = fract(q / cell);
      float on = step(1.0 - 0.62 * u_fall.x, hash(id + float(i) * 17.0));
      float line = smoothstep(1.3 / cell.x, 0.0, abs(f.x - 0.5)) * smoothstep(0.0, 0.45, f.y) * smoothstep(0.62, 0.5, f.y);
      wet += on * line * (0.50 / k);
    }
  }
  float white = 0.0;
  if (u_fall.y > 0.0) {
    for (int i = 0; i < 4; i++) {
      float k = 1.0 + float(i) * 0.6;
      float cell = 74.0 / k;
      vec2 q = p; q.y += u_time * (62.0 / k + 14.0); q.x += sin(u_time * 0.6 + p.y * 0.012 + float(i)) * 15.0 + float(i) * 51.0;
      vec2 id = floor(q / cell);
      vec2 f = fract(q / cell) - 0.5 - (vec2(hash(id), hash(id + 9.0)) - 0.5) * 0.6;
      float on = step(1.0 - 0.75 * u_fall.y, hash(id + 3.0));
      float size = (0.050 + 0.045 * hash(id + 5.0));
      white += on * smoothstep(size, size * 0.35, length(f)) * (0.95 / (0.6 + 0.4 * k));
    }
  }
  float a = min(1.0, wet), b = min(1.0, white);
  color = vec4(u_rain * a, a) * (1.0 - b) + vec4(u_snow * b, b);
  color += vec4(vec3(0.85, 0.9, 1.0), 0.0) * u_flash;
}`;
