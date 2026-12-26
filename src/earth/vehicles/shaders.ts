/** Le dessin des véhicules par la carte graphique : même lumière que la ville, vitres et phares allumés la nuit. */
import { LIGHT } from '../city/shaders';
import { PART, PARTS } from './models';

/** Place d'une caisse : `x, y, z` en mètres depuis le centre de l'écran (est, sud, haut) et grossissement. */
const PLACE = `
layout(location = 3) in vec4 i_place;
/** Sinus et cosinus du cap, pente du sol, âge (0 = position fraîche, 1 = ancienne). */
layout(location = 4) in vec4 i_turn;
layout(location = 5) in vec4 i_color;
uniform mat4 u_matrix;
vec2 turned(vec2 v) { return vec2(i_turn.x * v.x + i_turn.y * v.y, i_turn.x * v.y - i_turn.y * v.x); }`;

export const VEHICLE_VERTEX = `#version 300 es
precision highp float;
layout(location = 0) in vec3 a_pos;
layout(location = 1) in vec3 a_normal;
layout(location = 2) in float a_part;
${PLACE}
uniform float u_far;
uniform float u_lift;
out vec3 v_normal;
out vec3 v_color;
out float v_haze;
out float v_old;
out float v_up;
flat out float v_part;
void main() {
  float z = a_pos.z + i_turn.z * a_pos.x + u_lift;
  gl_Position = u_matrix * vec4(i_place.xy + turned(a_pos.xy) * i_place.w, i_place.z + z * i_place.w, 1.0);
  v_normal = vec3(turned(a_normal.xy), a_normal.z);
  v_color = i_color.rgb;
  v_part = a_part;
  v_old = i_turn.w;
  v_up = a_pos.z;
  v_haze = gl_Position.w / u_far;
}`;

export const VEHICLE_FRAGMENT = `#version 300 es
precision highp float;
in vec3 v_normal;
in vec3 v_color;
in float v_haze;
in float v_old;
in float v_up;
flat in float v_part;
uniform vec3 u_parts[${PARTS}];
/** Silhouette vue à travers un immeuble : une couleur plate, transparente ; 0 = dessin normal. */
uniform float u_ghost;
out vec4 color;
${LIGHT}
void main() {
  int part = int(v_part + 0.5);
  vec3 paint = v_color;
  // Position ancienne : le véhicule perd sa couleur.
  paint = mix(paint, vec3(dot(paint, vec3(0.3, 0.59, 0.11))) * 0.5 + 0.32, v_old * 0.85);
  if (u_ghost > 0.0) {
    color = vec4(paint, 1.0) * u_ghost;
    return;
  }
  vec3 n = normalize(v_normal);
  vec3 base = part == ${PART.body} ? paint : part == ${PART.skirt} ? paint * 0.62 : u_parts[part];
  vec3 glow = vec3(0.0);
  if (part == ${PART.glass}) {
    base *= 0.86 + 0.34 * smoothstep(1.2, 2.8, v_up);
    glow = u_parts[${PART.front}] * 0.72 * u_night * (1.0 - v_old);
  } else if (part >= ${PART.front}) {
    glow = base * mix(0.35, 0.8, u_night) * (1.0 - v_old * 0.8);
  } else if (part == ${PART.body}) {
    // La nuit, la couleur de la ligne reste vive : on doit la reconnaître de loin.
    glow = paint * 0.46 * u_night;
  }
  vec3 shaded = lit(base, n) + glow;
  // Une arête plus claire sur le dessus, comme un jouet verni.
  shaded += vec3(1.0) * 0.07 * smoothstep(0.55, 0.95, n.z) * (1.0 - u_night);
  color = vec4(hazy(min(shaded, vec3(1.0)), v_haze * 0.7), 1.0);
}`;

/** Ce qui est peint au sol autour d'un véhicule. */
export const DECAL = { shadow: 0, halo: 1, beam: 2, neon: 3 } as const;

export const DECAL_VERTEX = `#version 300 es
precision highp float;
layout(location = 0) in vec2 a_corner;
/** Demi-longueur, demi-largeur, avancée vers l'avant (mètres), genre. */
layout(location = 6) in vec4 i_shape;
${PLACE}
out vec2 v_at;
out vec2 v_half;
out vec4 v_color;
flat out float v_kind;
void main() {
  vec2 p = a_corner * i_shape.xy + vec2(i_shape.z, 0.0);
  gl_Position = u_matrix * vec4(i_place.xy + turned(p), i_place.z + 0.35 + i_turn.z * p.x, 1.0);
  v_at = a_corner * i_shape.xy;
  v_half = i_shape.xy;
  v_color = i_color;
  v_kind = i_shape.w;
}`;

export const DECAL_FRAGMENT = `#version 300 es
precision highp float;
in vec2 v_at;
in vec2 v_half;
in vec4 v_color;
flat in float v_kind;
/** Battement du halo, de 0 à 1. */
uniform float u_beat;
out vec4 color;
void main() {
  int kind = int(v_kind + 0.5);
  vec2 unit = v_at / v_half;
  if (kind == ${DECAL.shadow}) {
    // Un rectangle aux bords fondus.
    float soft = v_half.y * 0.55;
    vec2 d = abs(v_at) - (v_half - soft);
    float away = length(max(d, 0.0)) / soft;
    float a = v_color.a * (1.0 - smoothstep(0.0, 1.0, away));
    color = vec4(v_color.rgb * a, a);
  } else if (kind == ${DECAL.halo}) {
    float r = length(unit);
    float ring = smoothstep(0.62, 0.68, r) * (1.0 - smoothstep(0.72, 0.78, r));
    float wave = 0.78 + 0.2 * u_beat;
    float echo = smoothstep(wave - 0.10, wave, r) * (1.0 - smoothstep(wave, wave + 0.025, r)) * (1.0 - u_beat);
    float fill = (1.0 - smoothstep(0.60, 0.70, r)) * 0.22;
    float a = clamp(ring * 0.95 + echo * 0.8 + fill, 0.0, 1.0) * v_color.a;
    color = vec4(mix(v_color.rgb, vec3(1.0), ring * 0.55) * a, a);
  } else if (kind == ${DECAL.beam}) {
    // Phares : la lumière s'élargit et faiblit en s'éloignant ; elle s'ajoute à l'image.
    float t = unit.x * 0.5 + 0.5;
    float wide = mix(0.30, 1.0, t);
    float a = (1.0 - smoothstep(wide * 0.35, wide, abs(unit.y))) * pow(1.0 - t, 1.6) * v_color.a;
    color = vec4(v_color.rgb * a, 0.0);
  } else {
    float a = pow(max(0.0, 1.0 - length(unit)), 1.5) * v_color.a;
    color = vec4(v_color.rgb * a, 0.0);
  }
}`;
