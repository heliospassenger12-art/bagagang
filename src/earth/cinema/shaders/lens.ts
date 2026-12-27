/** L'objectif : lueur, rayons du soleil, reflets de lentille, gouttes, puis l'étalonnage de l'image finale. */
import { HASH, HEAD } from './common';

export const HALVE_FRAGMENT = `${HEAD}
in vec2 v_spot;
out vec4 color;
uniform sampler2D u_image;
uniform vec2 u_dot;
/** Au-dessus de quelle force la lumière déborde ; zéro : tout. */
uniform float u_over1;
vec3 read(vec2 at) {
  vec3 c = min(texture(u_image, at).rgb, vec3(24.0));
  if (u_over1 <= 0.0) return c;
  float top = max(c.r, max(c.g, c.b));
  return c * smoothstep(u_over1 * 0.72, u_over1 * 1.9, top) / (1.0 + top * 0.12);
}
void main() {
  vec2 e = u_dot;
  vec3 c = read(v_spot) * 0.28;
  c += (read(v_spot + e) + read(v_spot - e) + read(v_spot + vec2(e.x, -e.y)) + read(v_spot + vec2(-e.x, e.y))) * 0.18;
  color = vec4(c, 1.0);
}`;

export const SWELL_FRAGMENT = `${HEAD}
in vec2 v_spot;
out vec4 color;
uniform sampler2D u_image;
uniform vec2 u_dot;
uniform float u_force;
void main() {
  vec2 e = u_dot;
  vec3 c = texture(u_image, v_spot).rgb * 4.0;
  c += (texture(u_image, v_spot + vec2(e.x, 0.0)).rgb + texture(u_image, v_spot - vec2(e.x, 0.0)).rgb + texture(u_image, v_spot + vec2(0.0, e.y)).rgb + texture(u_image, v_spot - vec2(0.0, e.y)).rgb) * 2.0;
  c += texture(u_image, v_spot + e).rgb + texture(u_image, v_spot - e).rgb + texture(u_image, v_spot + vec2(e.x, -e.y)).rgb + texture(u_image, v_spot + vec2(-e.x, e.y)).rgb;
  color = vec4(c / 16.0 * u_force, 1.0);
}`;

/** Rayons : la clarté du ciel autour du soleil, étirée depuis lui. Ce qui la cache (nuages, arbres, véhicule) y dessine des ombres. */
export const RAYS_FRAGMENT = `${HEAD}
in vec2 v_spot;
in vec3 v_ray;
out vec4 color;
uniform sampler2D u_image;
uniform vec2 u_sunSpot;
uniform vec3 u_sunWay;
uniform float u_first;
uniform float u_stride;
uniform float u_frame;
uniform float u_wide;
${HASH}
float bright(vec2 at) {
  if (u_first < 0.5) return texture(u_image, at).r;
  vec4 c = texture(u_image, at);
  vec2 p = (at - u_sunSpot) * vec2(u_wide, 1.0);
  float sky = c.a * smoothstep(0.75, 0.05, length(p));
  return sky * min(1.0, max(c.r, c.g) * 0.8);
}
void main() {
  vec2 way = (u_sunSpot - v_spot) * u_stride / 14.0;
  vec2 at = v_spot + way * speckle(gl_FragCoord.xy, u_frame) * u_first;
  float sum = 0.0, weight = 1.0, total = 0.0;
  for (int i = 0; i < 14; i++) {
    sum += bright(clamp(at, 0.001, 0.999)) * weight;
    total += weight;
    weight *= 0.965;
    at += way;
  }
  color = vec4(vec3(sum / total), 1.0);
}`;

export const FINAL_VERTEX = `${HEAD}
uniform sampler2D u_image;
uniform vec2 u_sunSpot;
uniform float u_wide;
out vec2 v_spot;
/** Part du soleil que l'on voit : un nuage ou l'aile le cache peu à peu. */
flat out float v_seen;
void main() {
  vec2 p = vec2(gl_VertexID == 1 ? 3.0 : -1.0, gl_VertexID == 2 ? 3.0 : -1.0);
  v_spot = p * 0.5 + 0.5;
  float seen = 0.0;
  for (int i = 0; i < 12; i++) {
    float a = float(i) * 2.399963, r = sqrt(float(i) / 12.0) * 0.016;
    vec2 at = u_sunSpot + vec2(cos(a) / u_wide, sin(a)) * r;
    if (at.x > 0.0 && at.x < 1.0 && at.y > 0.0 && at.y < 1.0) seen += textureLod(u_image, at, 0.0).a;
  }
  v_seen = seen / 12.0;
  gl_Position = vec4(p, 0.0, 1.0);
}`;

export const FINAL_FRAGMENT = `${HEAD}
in vec2 v_spot;
flat in float v_seen;
out vec4 color;
uniform sampler2D u_image;
uniform sampler2D u_bloom;
uniform sampler2D u_raysImage;
uniform vec2 u_sunSpot;
uniform float u_wide;
uniform vec3 u_flareColor;
uniform vec3 u_raysColor;
uniform float u_exposure;
uniform float u_bloomForce;
/** Teinte des ombres, puis des lumières. */
uniform vec3 u_shadowTint;
uniform vec3 u_lightTint;
/** Gouttes sur l'objectif, flocons fondus. */
uniform float u_drops;
uniform float u_time;
uniform float u_frame;
/** Apparition : 0 = noir, 1 = tout est là. */
uniform vec2 u_dot;
${HASH}
/** Des gouttes posées, et quelques-unes qui glissent. Rend le décalage, et la netteté de la goutte. */
vec3 beads(vec2 at, float cells, float share, float slide) {
  vec2 p = at * cells;
  float column = floor(p.x);
  p.y += slide * u_time * (0.25 + 0.5 * hash(vec2(column, 3.0))) + hash(vec2(column, 1.0)) * 9.0;
  vec2 id = floor(p), f = fract(p) - 0.5;
  float pick = hash(id + 11.0);
  // Le véhicule reste net : pas de goutte à sa hauteur.
  share *= smoothstep(0.17, 0.27, abs(v_spot.y - 0.52));
  if (pick > share) return vec3(0.0);
  vec2 off = (vec2(hash(id + 2.0), hash(id + 5.0)) - 0.5) * 0.5;
  vec2 d = (f - off) * vec2(1.0, 0.82);
  float life = 0.65 + 0.35 * sin(u_time * (0.25 + pick) + pick * 60.0);
  float size = (0.09 + 0.15 * fract(pick * 57.0)) * life;
  float r = length(d) / size;
  float body = smoothstep(1.0, 0.72, r);
  return vec3(d / size * body * (0.35 + 0.65 * r * r), body);
}
float ghost(vec2 p, vec2 at, float size, float ring) {
  float r = length(p - at) / size;
  return smoothstep(1.0, 0.86, r) * mix(1.0, smoothstep(0.30, 0.98, r), ring);
}
/** Courbe de cinéma : les couleurs de la palette restent telles quelles, seuls les blancs s'arrondissent. */
float soften(float x) { return x < 0.58 ? x : 0.58 + 0.42 * (1.0 - exp(-(x - 0.58) / 0.42)); }
vec3 film(vec3 x) {
  float top = max(x.r, max(x.g, x.b));
  vec3 kept = x * soften(top) / max(top, 1e-4);
  return mix(vec3(soften(x.r), soften(x.g), soften(x.b)), kept, 0.45);
}
void main() {
  vec2 at = v_spot;
  float bead = 0.0;
  if (u_drops > 0.0) {
    vec2 p = vec2(v_spot.x * u_wide, v_spot.y);
    vec3 a = beads(p, 11.0, 0.17 * u_drops, 0.06), b = beads(p + 3.7, 19.0, 0.15 * u_drops, 0.0), c = beads(p + 8.1, 34.0, 0.13 * u_drops, 0.0);
    vec2 push = a.xy + b.xy * 0.6 + c.xy * 0.4;
    bead = clamp(a.z + b.z + c.z, 0.0, 1.0);
    at = clamp(at - push * vec2(1.0 / u_wide, 1.0) * 0.085, 0.001, 0.999);
  }
  vec3 seen = texture(u_image, at).rgb;
  vec3 bloom = texture(u_bloom, at).rgb;
  if (bead > 0.0) seen = mix(seen, texture(u_bloom, at).rgb * 0.35 + seen * 0.85, bead * 0.6);
  seen += bloom * u_bloomForce;
  seen += u_raysColor * texture(u_raysImage, at).r;
  vec2 wide = vec2(u_wide, 1.0);
  if (v_seen > 0.0 && u_flareColor.r > 0.0) {
    vec2 p = (v_spot - 0.5) * wide, sun = (u_sunSpot - 0.5) * wide, d = p - sun;
    float force = v_seen * smoothstep(0.95, 0.35, length(sun));
    float star = 0.0;
    float turn = atan(d.y, d.x), r = length(d);
    for (int i = 0; i < 3; i++) star += pow(abs(cos(turn * 0.5 + float(i) * 1.0471976 + 0.35)), 260.0);
    vec3 flare = u_flareColor * (0.20 * exp(-r * 7.5) + star * 0.16 * exp(-r * 5.0) + 0.10 * exp(-abs(d.y) * 130.0) * exp(-abs(d.x) * 3.2));
    // Les reflets de la lentille, alignés de l'autre côté du centre.
    flare += vec3(1.0, 0.56, 0.36) * 0.030 * ghost(p, -sun * 0.42, 0.050, 0.35);
    flare += vec3(0.36, 0.86, 0.86) * 0.022 * ghost(p, -sun * 0.78, 0.105, 0.85);
    flare += vec3(1.0, 0.80, 0.42) * 0.036 * ghost(p, sun * 0.34, 0.026, 0.2);
    flare += vec3(0.62, 0.55, 1.0) * 0.018 * ghost(p, -sun * 1.25, 0.165, 0.92);
    flare += vec3(0.40, 0.90, 0.95) * 0.026 * ghost(p, sun * 0.62, 0.014, 0.0);
    float halo = abs(length(p + sun * 0.18) - 0.36);
    flare += vec3(1.0, 0.72, 0.5) * 0.012 * exp(-halo * 34.0) * smoothstep(0.1, 0.5, length(sun) + 0.2);
    seen += flare * force * max(u_flareColor.r, 0.5);
  }
  seen *= u_exposure;
  vec3 c = film(seen);
  float light = dot(c, vec3(0.2126, 0.7152, 0.0722));
  c = mix(c * u_shadowTint, c * u_lightTint, smoothstep(0.08, 0.72, light));
  c = mix(vec3(dot(c, vec3(0.2126, 0.7152, 0.0722))), c, 1.09);
  vec2 v = (v_spot - 0.5) * vec2(0.86, 1.0);
  c *= 1.0 - 0.34 * smoothstep(0.30, 0.86, length(v));
  c = pow(clamp(c, 0.0, 1.0), vec3(1.0 / 2.2));
  // Un grain très fin : sans lui, le ciel aurait des marches.
  float grain = hash(gl_FragCoord.xy + fract(u_frame * 0.618) * 61.0) + hash(gl_FragCoord.yx + fract(u_frame * 0.377) * 97.0) - 1.0;
  c += grain * (1.6 / 255.0 + 0.010 * (1.0 - abs(light * 2.0 - 1.0)));
  color = vec4(c, 1.0);
}`;
