/** Pluie, neige et éclaboussures : chaque goutte est calculée par la carte graphique, dans une boîte qui suit l'œil. */
import { HASH, HEAD } from './common';

export const FALL_VERTEX = `${HEAD}
uniform mat4 u_look;
uniform vec3 u_eye;
uniform vec3 u_right;
uniform vec3 u_up;
/** Chemin déjà parcouru par ce qui tombe, puis sa vitesse vue de l'œil. */
uniform vec3 u_fallen;
uniform vec3 u_fast;
/** Côté de la boîte, taille d'une goutte, longueur d'un trait (secondes), taille d'un pixel à un mètre. */
uniform vec4 u_box;
/** 0 : pluie, 1 : neige, 2 : flocons tout près de l'objectif, 3 : éclaboussures. */
uniform float u_kind;
uniform float u_time;
uniform vec4 u_spot;
uniform vec4 u_path;
uniform vec3 u_front;
uniform vec3 u_frontWay;
uniform vec3 u_beam;
out vec2 v_corner;
out vec4 v_color;
uniform vec3 u_color;
uniform vec3 u_light;
uniform vec3 u_lightColor;
${HASH}
void main() {
  float id = float(gl_InstanceID);
  vec3 seed = vec3(hash(vec2(id, 1.7)), hash(vec2(id, 5.3)), hash(vec2(id, 9.1)));
  vec2 corner = vec2(float(gl_VertexID & 1), float(gl_VertexID >> 1)) * 2.0 - 1.0;
  v_corner = corner;
  float side = u_box.x;
  if (u_kind > 2.5) {
    // Une petite couronne là où la goutte tombe, sur la route ou sur l'eau.
    float life = u_time * 2.6 + seed.y * 7.0, beat = fract(life), turn = floor(life);
    vec2 s = vec2(hash(vec2(id, turn)), hash(vec2(id + 0.5, turn))) - 0.5;
    vec3 at = u_spot.xyz + vec3(s.x * u_path.x, 0.0, s.y * u_path.y);
    at.xz = u_spot.xz + vec2(u_path.z * s.x * u_path.x - u_path.w * s.y * u_path.y, u_path.w * s.x * u_path.x + u_path.z * s.y * u_path.y);
    float size = u_box.y * (0.4 + beat);
    at += u_right * corner.x * size + vec3(0.0, 1.0, 0.0) * (corner.y * 0.5 + 0.5) * size * 0.9;
    v_color = vec4(u_color, (1.0 - beat) * 0.55);
    gl_Position = u_look * vec4(at, 1.0);
    return;
  }
  vec3 at = seed * side + u_fallen * (u_kind > 0.5 ? 0.75 + 0.5 * seed.y : 0.9 + 0.2 * seed.y);
  if (u_kind > 0.5) at += vec3(sin(u_time * (0.6 + seed.x) + seed.z * 40.0), 0.0, cos(u_time * (0.5 + seed.z) + seed.x * 40.0)) * side * 0.022;
  at = mod(at - u_eye, side) - side * 0.5;
  float far = length(at);
  vec3 eye = -at / max(far, 1e-3);
  float edge = 1.0 - smoothstep(side * 0.34, side * 0.5, far);
  float size = u_box.y * (0.65 + 0.7 * seed.x), least = far * u_box.w, wide = max(size, least);
  float faint = size / wide;
  vec3 p = at + u_eye;
  if (u_kind < 0.5) {
    vec3 along = u_fast * u_box.z * (0.8 + 0.4 * seed.x);
    vec3 across = normalize(cross(normalize(along), eye) + 1e-5);
    p += along * corner.y * 0.5 + across * corner.x * wide;
    faint *= 0.55;
  } else {
    // Un flocon trop proche est flou : plus large et plus pâle.
    float blur = u_kind > 1.5 ? 1.0 : smoothstep(side * 0.09, side * 0.03, far);
    wide *= 1.0 + blur * 1.6;
    faint *= mix(1.0, 0.34, blur);
    p += (u_right * corner.x + u_up * corner.y) * wide;
  }
  vec3 q = p - u_front;
  float a = max(dot(q, u_frontWay), 0.0), s = length(q - u_frontWay * a);
  vec3 lit = u_beam * exp(-a / 22.0) * exp(-s * s / (1.0 + a * a * 0.07)) * step(0.0, dot(q, u_frontWay));
  float glow = 0.35 + 1.5 * pow(max(0.0, dot(-eye, u_light)), 5.0);
  v_color = vec4(u_color + u_lightColor * glow * 0.6 + lit * 0.8, faint * edge * smoothstep(side * 0.012, side * 0.05, far));
  gl_Position = u_look * vec4(p, 1.0);
}`;

export const FALL_FRAGMENT = `${HEAD}
in vec2 v_corner;
in vec4 v_color;
out vec4 color;
uniform float u_kind;
void main() {
  float body;
  if (u_kind < 0.5) body = (1.0 - v_corner.x * v_corner.x) * (1.0 - v_corner.y * v_corner.y);
  else if (u_kind < 1.5) body = 1.0 - smoothstep(0.35, 1.0, length(v_corner));
  else if (u_kind < 2.5) { float r = length(v_corner); body = (1.0 - smoothstep(0.82, 1.0, r)) * (0.62 + 0.38 * smoothstep(0.4, 0.95, r)); }
  else { vec2 p = vec2(v_corner.x, v_corner.y * 0.5 + 0.5); float bow = abs(p.y - 0.75 * p.x * p.x - 0.05); body = (1.0 - smoothstep(0.0, 0.22, bow)) * (1.0 - smoothstep(0.7, 1.0, abs(p.x))); }
  float a = body * v_color.a;
  if (a < 0.003) discard;
  color = vec4(v_color.rgb * a, a);
}`;
