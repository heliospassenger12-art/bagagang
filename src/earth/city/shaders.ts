/**
 * Le dessin de la ville par la carte graphique : lumière du soleil, fenêtres, toits, nuit.
 * Les fenêtres ne sont pas des triangles : elles sont peintes sur le mur, à la bonne taille.
 */
import { PALETTE_SIZE } from './palette';

/** Pose un point sur le relief : la hauteur du sol est lue dans une petite grille (33 × 33). */
const GROUND = `
uniform highp sampler2D u_ground;
uniform float u_groundOn;
float groundAt(vec2 at) {
  if (u_groundOn < 0.5) return 0.0;
  vec2 p = clamp(at / 8192.0, 0.0, 1.0) * 32.0;
  ivec2 i = ivec2(min(floor(p), 31.0));
  vec2 f = p - vec2(i);
  float a = texelFetch(u_ground, i, 0).r;
  float b = texelFetch(u_ground, i + ivec2(1, 0), 0).r;
  float c = texelFetch(u_ground, i + ivec2(0, 1), 0).r;
  float d = texelFetch(u_ground, i + ivec2(1, 1), 0).r;
  return mix(mix(a, b, f.x), mix(c, d, f.x), f.y);
}`;

export const BUILDING_VERTEX = `#version 300 es
precision highp float;
layout(location = 0) in vec2 a_pos;
layout(location = 1) in vec2 a_rise;
layout(location = 2) in vec2 a_foot;
layout(location = 3) in vec4 a_face;
layout(location = 4) in vec4 a_paint;
layout(location = 5) in vec2 a_wall;
uniform mat4 u_matrix;
uniform float u_grow;
uniform float u_far;
uniform vec3 u_palette[${PALETTE_SIZE}];
${GROUND}
out vec3 v_color;
out vec3 v_roof;
out vec3 v_spot;
out vec3 v_normal;
out vec2 v_at;
out vec2 v_wall;
out float v_haze;
flat out float v_surface;
flat out float v_seed;
void main() {
  // Chaque immeuble sort de terre à son tour, avec un petit rebond.
  float turn = clamp(u_grow * 1.7 - a_paint.w * 0.7, 0.0, 1.0);
  float up = turn >= 1.0 ? 1.0 : 1.0 - pow(1.0 - turn, 3.0) * cos(turn * 7.0);
  float z = a_rise.x * 0.1 * up;
  gl_Position = u_matrix * vec4(a_pos, groundAt(a_foot) + z, 1.0);
  v_haze = gl_Position.w / u_far;
  int color = int(a_paint.x * 255.0 + 0.5);
  float shade = 0.92 + 0.15 * a_paint.y;
  v_color = u_palette[color] * shade;
  v_roof = u_palette[int(a_paint.z * 255.0 + 0.5)] * shade;
  v_spot = vec3(a_pos, z * 8.0);
  v_normal = a_face.xyz;
  v_surface = a_face.w * 127.0;
  v_at = vec2(a_rise.y, a_rise.x) * 0.1;
  v_wall = a_wall * 0.1;
  v_seed = floor(a_paint.w * 255.0 + 0.5);
}`;

/** La même lumière pour tout ce qui est dans la ville. */
export const LIGHT = `
uniform vec3 u_sun;
uniform vec3 u_sunColor;
uniform vec3 u_sky;
uniform vec3 u_haze;
uniform float u_night;
uniform float u_hazeAmount;
vec3 lit(vec3 color, vec3 n) {
  float direct = max(dot(n, u_sun), 0.0);
  float dome = 0.62 + 0.38 * n.z;
  // Un peu de lumière chaude renvoyée par le sol sur les murs.
  vec3 bounce = u_sunColor * 0.10 * (1.0 - n.z);
  return color * (u_sky * dome * 0.72 + u_sunColor * direct * 0.74 + bounce);
}
vec3 hazy(vec3 color, float away) {
  float amount = clamp((away - 1.5) / 5.5, 0.0, 1.0);
  return mix(color, u_haze, amount * amount * (3.0 - 2.0 * amount) * u_hazeAmount);
}`;

export const BUILDING_FRAGMENT = `#version 300 es
precision highp float;
in vec3 v_color;
in vec3 v_roof;
in vec3 v_spot;
in vec3 v_normal;
in vec2 v_at;
in vec2 v_wall;
in float v_haze;
flat in float v_surface;
flat in float v_seed;
uniform vec3 u_palette[${PALETTE_SIZE}];
uniform float u_alpha;
/** Direction du regard au sol. */
uniform vec3 u_view;
out vec4 color;
${LIGHT}
float hash(vec2 p) {
  vec3 q = fract(vec3(p.xyx) * 0.1031);
  q += dot(q, q.yzx + 33.33);
  return fract((q.x + q.y) * q.z);
}
/** 1 à l'intérieur du rectangle centré, 0 dehors, bord adouci. */
float pane(vec2 p, vec2 half_, vec2 soft) {
  vec2 d = smoothstep(half_ + soft, half_ - soft, abs(p));
  return d.x * d.y;
}
void main() {
  vec3 n = normalize(v_normal);
  vec3 base = v_color;
  vec3 glow = vec3(0.0);
  int surface = int(v_surface + 0.5);
  if (surface == 6) {
    // Bloc lointain : la direction de la face se déduit de l'image elle-même.
    n = normalize(cross(dFdx(v_spot), dFdy(v_spot)));
    if (n.z < 0.0) n = -n;
    if (n.z < 0.35) {
      n = normalize(vec3(n.xy, 0.0));
      if (dot(n, u_view) > 0.0) n = -n;
      base = mix(base, u_palette[29], 0.24);
      glow = u_palette[30] * 0.15 * u_night;
    } else {
      n = vec3(0.0, 0.0, 1.0);
      base = v_roof;
    }
  }
  vec2 px = max(fwidth(v_at), vec2(0.0001));
  float blur = max(px.x, px.y);
  if (surface == 0 || surface == 4) {
    float len = v_wall.x;
    float high = v_wall.y;
    bool curtain = surface == 4;
    float wide = curtain ? 1.9 : 2.75;
    float cols = floor((len - 0.5) / wide);
    if (cols >= 1.0 && high > 2.5) {
      float rows = max(1.0, floor((high + 0.35) / (curtain ? 3.4 : 3.1)));
      vec2 cell = vec2(len / cols, high / rows);
      vec2 id = clamp(floor(v_at / cell), vec2(0.0), vec2(cols - 1.0, rows - 1.0));
      vec2 at = v_at - (id + 0.5) * cell;
      vec2 soft = px * 0.75;
      float sharp = 1.0 - smoothstep(0.28, 0.95, blur);
      float key = hash(id + vec2(v_seed * 1.7, v_seed * 0.37 + len));
      vec3 glass = u_palette[29];
      bool ground = id.y < 0.5;
      bool shop = ground && !curtain && rows > 2.0 && fract(v_seed * 0.137) < 0.5;
      vec2 opening = curtain ? vec2(cell.x * 0.44, cell.y * 0.40) : vec2(0.52, min(0.86, cell.y * 0.31));
      if (shop) opening = vec2(cell.x * 0.42, cell.y * 0.36);
      float share = (opening.x * opening.y * 4.0) / (cell.x * cell.y);
      float window_ = mix(share, pane(at, opening, soft), sharp);
      if (!curtain && !shop) {
        // Encadrement clair, puis volets sur une partie des façades.
        float frame = pane(at, opening + 0.13, soft) * sharp;
        base = mix(base, base * 1.05 + 0.035, frame * (1.0 - 0.5 * u_night));
        float style = fract(v_seed * 0.2571);
        if (style < 0.42 && cell.x > 2.5) {
          vec3 paint = u_palette[40 + int(style * 9.5)];
          float leaf = pane(vec2(abs(at.x) - opening.x - 0.27, at.y), vec2(0.22, opening.y), soft) * sharp;
          base = mix(base, paint, leaf * 0.9);
        }
      }
      // Le reflet du ciel : les vitres sont plus claires en haut.
      vec3 mirror = glass * (0.82 + 0.45 * smoothstep(-opening.y, opening.y, at.y) * sharp);
      if (curtain) mirror = mix(mirror, u_sky * 0.75, 0.28 + 0.2 * fract(key * 7.0));
      if (shop) mirror = mix(mirror, u_palette[33], 0.55);
      if (curtain) base = mix(base, glass, 0.35);
      base = mix(base, mirror, window_ * (curtain ? 0.92 : 0.88));
      if (shop) {
        float awning = smoothstep(px.y, 0.0, abs(at.y - cell.y * 0.40) - 0.22) * sharp;
        vec3 cloth = u_palette[44 + int(fract(v_seed * 0.391) * 3.0)];
        base = mix(base, cloth, awning * 0.85);
      }
      if (u_night > 0.0) {
        float on = shop ? 0.72 : curtain ? 0.42 : 0.40;
        float lamp = step(1.0 - on, key);
        vec3 warm = u_palette[30 + int(mod(key * 97.0, 3.0))];
        vec3 average = u_palette[30] * on * 1.7;
        glow += mix(average, warm * lamp, sharp) * window_ * (0.75 + 0.35 * fract(key * 31.0)) * u_night;
      }
    }
    // Corniche sous le toit, soubassement un peu plus sombre.
    base *= 1.0 + 0.07 * smoothstep(0.5, 0.2, abs(high - v_at.y - 0.3)) * (1.0 - smoothstep(0.2, 0.8, blur));
  } else if (surface == 2) {
    // Rangs de tuiles.
    float fine = 1.0 - smoothstep(0.12, 0.5, blur);
    base *= 1.0 + 0.055 * sin(v_at.x * 9.0) * fine + 0.05 * sin(v_at.y * 14.0) * fine;
  } else if (surface == 5) {
    float fine = 1.0 - smoothstep(0.25, 1.0, blur);
    base *= 1.0 + 0.045 * sin(v_at.x * 4.2) * fine;
  }
  vec3 shaded = lit(base, n);
  if (n.z < 0.5) shaded *= mix(0.74, 1.0, smoothstep(0.0, 7.5, v_at.y));
  // La nuit, les réverbères éclairent le bas des murs.
  if (n.z < 0.5) shaded += u_night * vec3(1.0, 0.56, 0.30) * 0.30 * exp(-v_at.y / 3.2);
  color = vec4(hazy(shaded + glow, v_haze), 1.0) * u_alpha;
}`;

export const SHADOW_VERTEX = `#version 300 es
precision highp float;
layout(location = 0) in vec2 a_pos;
layout(location = 1) in vec2 a_rise;
layout(location = 2) in vec2 a_foot;
layout(location = 4) in vec4 a_paint;
uniform mat4 u_matrix;
uniform float u_grow;
uniform vec2 u_cast;
${GROUND}
void main() {
  float turn = clamp(u_grow * 1.7 - a_paint.w * 0.7, 0.0, 1.0);
  float z = a_rise.x * 0.1 * turn;
  gl_Position = u_matrix * vec4(a_pos + u_cast * z, groundAt(a_foot) + 0.25, 1.0);
}`;

export const SHADOW_FRAGMENT = `#version 300 es
precision mediump float;
uniform vec4 u_color;
out vec4 color;
void main() { color = u_color; }`;

export const TREE_VERTEX = `#version 300 es
precision highp float;
layout(location = 0) in vec4 a_shape;
layout(location = 1) in vec3 a_normal;
layout(location = 2) in vec2 a_pos;
layout(location = 3) in vec4 a_tree;
uniform mat4 u_matrix;
uniform float u_scale;
uniform float u_grow;
uniform float u_far;
uniform float u_time;
uniform vec3 u_palette[${PALETTE_SIZE}];
${GROUND}
out vec3 v_color;
out vec3 v_normal;
out float v_haze;
out float v_up;
void main() {
  float kind = a_tree.z;
  // a_shape.w : 0 tronc commun, 1 feuillage rond, 2 sapin ; on replie ce qui ne sert pas.
  float shown = a_shape.w < 0.5 ? 1.0 : (kind > 0.5 ? step(1.5, a_shape.w) : 1.0 - step(1.5, a_shape.w));
  float size = a_tree.x * 0.1 * shown * clamp(u_grow * 2.0 - fract(a_tree.w * 0.013), 0.0, 1.0);
  float angle = a_tree.w * 0.02454;
  mat2 spin = mat2(cos(angle), sin(angle), -sin(angle), cos(angle));
  vec3 p = a_shape.xyz * size;
  p.xy = spin * p.xy;
  p.x += sin(u_time * 1.1 + a_pos.x * 0.01) * 0.05 * p.z;
  gl_Position = u_matrix * vec4(a_pos + p.xy * u_scale, groundAt(a_pos) + p.z, 1.0);
  v_haze = gl_Position.w / u_far;
  v_normal = vec3(spin * a_normal.xy, a_normal.z);
  v_up = a_shape.z;
  float tint = 0.9 + 0.2 * fract(a_tree.w * 0.377);
  v_color = (a_shape.w < 0.5 ? u_palette[39] : u_palette[34 + int(a_tree.y)] * (kind > 0.5 ? vec3(0.62, 0.80, 0.78) : vec3(1.0))) * tint;
}`;

export const TREE_FRAGMENT = `#version 300 es
precision highp float;
in vec3 v_color;
in vec3 v_normal;
in float v_haze;
in float v_up;
uniform float u_alpha;
out vec4 color;
${LIGHT}
void main() {
  vec3 shaded = lit(v_color * mix(0.72, 1.08, smoothstep(0.5, 2.3, v_up)), normalize(v_normal));
  color = vec4(hazy(shaded, v_haze), 1.0) * u_alpha;
}`;
