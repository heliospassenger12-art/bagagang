/** Lueurs des feux, traînées, fumée, embruns : de petites images toujours face à nous. */
import { HEAD } from './common';

export const PUFF_VERTEX = `${HEAD}
layout(location = 0) in vec4 a_place;
layout(location = 1) in vec4 a_color;
/** Sorte (0 : lueur, 1 : vapeur), hasard, étirement le long de \`a_along\`. */
layout(location = 2) in vec3 a_kind;
layout(location = 3) in vec3 a_along;
uniform mat4 u_look;
uniform vec3 u_eye;
uniform vec3 u_right;
uniform vec3 u_up;
/** Taille d'un pixel à un mètre de l'œil : une lueur ne descend jamais en dessous. */
uniform float u_least;
out vec2 v_corner;
out vec4 v_color;
flat out vec2 v_kind;
void main() {
  vec2 corner = vec2(float(gl_VertexID & 1), float(gl_VertexID >> 1)) * 2.0 - 1.0;
  v_corner = corner;
  v_kind = a_kind.xy;
  float far = distance(a_place.xyz, u_eye);
  float size = max(a_place.w, far * u_least);
  v_color = a_color;
  vec3 right = u_right, up = u_up;
  if (a_kind.z > 0.0) {
    vec3 eye = normalize(u_eye - a_place.xyz);
    right = normalize(a_along + 1e-5);
    up = normalize(cross(eye, right) + 1e-5);
    right *= a_kind.z;
  }
  // Une lueur se tient un peu en avant de son feu : la route ne la coupe pas en deux.
  vec3 place = a_place.xyz + (a_kind.x < 0.5 ? normalize(u_eye - a_place.xyz) * size * 0.7 : vec3(0.0));
  gl_Position = u_look * vec4(place + (right * corner.x + up * corner.y) * size, 1.0);
}`;

export const PUFF_FRAGMENT = `${HEAD}
in vec2 v_corner;
in vec4 v_color;
flat in vec2 v_kind;
out vec4 color;
uniform sampler2D u_detail;
uniform float u_time;
void main() {
  float r = length(v_corner);
  if (r > 1.0) discard;
  if (v_kind.x < 0.5) {
    float soft = 1.0 - r;
    float glow = soft * soft * soft * 0.55 + smoothstep(0.16, 0.0, r) * 1.6;
    color = vec4(v_color.rgb * glow * v_color.a, 0.0);
    return;
  }
  vec2 at = v_corner * 0.16 + v_kind.y;
  float a = texture(u_detail, at + u_time * 0.004).a, b = texture(u_detail, at * 2.7 - u_time * 0.007).a;
  float body = smoothstep(0.0, 0.62, (1.0 - r * r) * (0.35 + a * 0.75 + b * 0.35) - 0.28);
  color = vec4(v_color.rgb, 1.0) * body * v_color.a;
}`;
