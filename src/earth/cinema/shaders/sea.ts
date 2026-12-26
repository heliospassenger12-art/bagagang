/** L'océan : houle, rides, écume, reflet du ciel, chemin de soleil, sillage. */
import { HASH, HAZE, HEAD, SKY } from './common';
import { ENV, SHADOW } from './ride';

/** Les vagues, aussi calculées par l'app pour faire flotter le bateau (`sea.ts`). \`u_waves\` : direction (x, z), hauteur, longueur. */
export const WAVES = 9;
const SWELL = `
uniform vec4 u_waves[${WAVES}];
uniform float u_time;
/** Rend le déplacement ; \`n\` : pentes ; \`tight\` : là où la crête se resserre et mousse. */
vec3 swell(vec2 at, float far, out vec2 slope, out float tight) {
  vec3 p = vec3(0.0); slope = vec2(0.0); tight = 0.0;
  for (int i = 0; i < ${WAVES}; i++) {
    vec4 w = u_waves[i];
    // Au loin, les petites vagues se perdent dans l'image : on les laisse au bruit.
    float keep = 1.0 - smoothstep(w.w * 9.0, w.w * 34.0, far);
    if (keep <= 0.0) continue;
    float k = 6.2831853 / w.w, a = w.z * keep;
    float f = k * dot(w.xy, at) - sqrt(9.81 * k) * u_time;
    float s = sin(f), c = cos(f);
    p += vec3(w.x * a * c * 0.78, a * s, w.y * a * c * 0.78);
    slope += w.xy * k * a * c;
    tight += k * a * s;
  }
  return p;
}`;

export const SEA_VERTEX = `${HEAD}
layout(location = 0) in vec2 a_ring;
uniform vec3 u_eye;
uniform mat4 u_look;
uniform vec2 u_flow;
out vec3 v_world;
out vec2 v_flat;
${SWELL}
void main() {
  // Un disque de mailles serrées sous l'œil, de plus en plus larges vers l'horizon.
  vec2 at = u_eye.xz * 0.0 + a_ring;
  float far = length(at - u_eye.xz);
  vec2 slope; float tight;
  vec3 p = swell(at + u_flow, far, slope, tight);
  v_flat = at;
  v_world = vec3(at.x, 0.0, at.y) + p;
  gl_Position = u_look * vec4(v_world, 1.0);
}`;

export const SEA_FRAGMENT = `${HEAD}
in vec3 v_world;
in vec2 v_flat;
out vec4 color;
uniform vec3 u_eye;
uniform vec2 u_flow;
uniform vec3 u_light;
uniform vec3 u_lightColor;
uniform vec3 u_deepSea;
uniform vec3 u_shallow;
uniform vec3 u_foam;
uniform sampler2D u_detail;
uniform sampler2D u_mirror;
uniform float u_mirrored;
uniform vec2 u_fall;
/** Longueur du bateau, sa vitesse (0 à 1). */
uniform vec2 u_boat;
uniform vec4 u_lamps;
${HASH}${SKY}${HAZE}${SHADOW}${ENV}${SWELL}
float sq(float x) { return x * x; }
float five(float x) { x = clamp(x, 0.0, 1.0); return x * x * x * x * x; }
void main() {
  vec2 at = v_flat + u_flow;
  vec3 to = u_eye - v_world;
  float far = length(to);
  vec3 eye = to / far;
  vec2 slope; float tight;
  swell(at, far, slope, tight);
  float crest = v_world.y;

  // Le sillage, dans le repère du bateau : il avance vers les x.
  vec2 b = v_flat / u_boat.x;
  float back = -0.38 - b.x, side = abs(b.y);
  float spread = 0.10 + max(back, 0.0) * 0.17;
  float churn = back > -0.10 ? exp(-sq(side / spread) * 1.6) * smoothstep(-0.10, 0.05, back) * exp(-max(back, 0.0) * 0.34) : 0.0;
  float from = 0.47 - b.x;
  float arm = from > 0.0 ? exp(-sq((side - 0.025 - from * 0.30 - 0.10 * sqrt(max(from, 0.0))) / (0.020 + max(from, 0.0) * 0.055))) * exp(-from * 0.62) * smoothstep(0.0, 0.10, from) : 0.0;
  float hull = smoothstep(0.075, 0.0, length(vec2(max(abs(b.x) - 0.24, 0.0) * 0.72, side)) - 0.185);
  float wake = (churn * 0.95 + arm * 0.85) * u_boat.y + hull * (0.30 + 0.50 * u_boat.y);
  float herring = sin((from * 1.6 + side * 2.6) * 17.0) * exp(-side * 0.7) * smoothstep(0.32, 0.10, side / (from + 0.12)) * step(0.0, from) * exp(-max(from, 0.0) * 0.35) * u_boat.y;

  // Rides fines, à trois tailles qui glissent l'une sur l'autre.
  float near = exp(-far / 90.0), wideNear = exp(-far / 620.0);
  vec2 r1 = texture(u_detail, at / 41.0 + u_time * vec2(0.011, 0.007)).rg - 0.5;
  vec2 r2 = texture(u_detail, at.yx / 13.5 - u_time * vec2(0.017, 0.023)).rg - 0.5;
  vec2 r3 = texture(u_detail, at / 4.1 + u_time * vec2(0.05, -0.04)).rg - 0.5;
  vec2 fine = r1 * 0.34 * mix(0.45, 1.0, wideNear) + r2 * 0.30 * wideNear + r3 * 0.22 * near;
  slope += fine * mix(1.0, 0.6, wake) + herring * 0.05;
  if (u_fall.x > 0.0) {
    // Les gouttes font des ronds.
    for (int i = 0; i < 2; i++) {
      vec2 g = at * (1.15 + float(i) * 0.7) + float(i) * 7.3, id = floor(g), f = fract(g) - 0.5;
      float t = fract(u_time * 1.4 + hash(id)), d = length(f - (vec2(hash(id + 3.0), hash(id + 9.0)) - 0.5) * 0.4);
      slope += normalize(f + 1e-4) * sin((d - t * 0.42) * 46.0) * exp(-abs(d - t * 0.42) * 26.0) * (1.0 - t) * 0.55 * u_fall.x * near;
    }
  }
  vec3 n = normalize(vec3(-slope.x, 1.0, -slope.y));
  float ndv = max(dot(n, eye), 0.0);

  // De loin, la surface est faite de mille facettes : le reflet s'étale.
  float rough = mix(0.16, 0.055, wideNear);
  float fresnel = 0.022 + 0.978 * five(1.0 - max(dot(normalize(mix(n, vec3(0.0, 1.0, 0.0), 0.25)), eye), 0.0));
  fresnel = min(fresnel, mix(0.62, 0.86, wideNear));
  vec3 bounce = reflect(-eye, n);
  bounce.y = abs(bounce.y) + 0.02;
  vec3 mirror = aroundAt(normalize(bounce), 1.0 + rough * 12.0);
  float shade = shadeAt(v_world, n);

  // La lumière traverse les crêtes : turquoise à contre-jour.
  float tall = smoothstep(-0.7, 1.5, crest);
  vec3 body = mix(u_deepSea, u_shallow, 0.12 + 0.30 * tall * tall);
  vec3 above = aroundAt(vec3(0.0, 1.0, 0.0), 5.4);
  float through = pow(max(dot(-eye, normalize(u_light + vec3(0.0, -0.15, 0.0))), 0.0), 3.0) * smoothstep(-0.2, 1.4, crest) * (1.0 - ndv);
  vec3 seen = body * (above * 1.15 + u_lightColor * (0.20 + 0.60 * max(u_light.y, 0.0)) * mix(0.45, 1.0, shade));
  seen += u_shallow * u_lightColor * (through * 1.3 + 0.10 * tall * max(0.0, dot(n, u_light)));
  seen += u_shallow * churn * u_boat.y * 0.30 * (above + u_lightColor * 0.4);

  if (u_mirrored > 0.0) {
    vec2 spot = gl_FragCoord.xy / vec2(textureSize(u_mirror, 0)) * u_mirrored + n.xz * vec2(0.05, 0.10);
    vec4 boat = texture(u_mirror, spot);
    mirror = mix(mirror, boat.rgb, boat.a * 0.92 * (1.0 - wake * 0.7));
  }
  seen = mix(seen, mirror, fresnel);

  // Le chemin de soleil : une nappe douce, et des éclats qui scintillent.
  vec3 h = normalize(u_light + eye);
  float nh = max(dot(n, h), 0.0);
  float a2 = rough * rough;
  float k = nh * nh * (a2 - 1.0) + 1.0;
  float sheet = a2 / (3.14159 * k * k);
  float facet = pow(max(0.0, texture(u_detail, at / 2.3 + u_time * vec2(0.03, 0.05)).b), 2.0) + pow(max(0.0, texture(u_detail, at.yx / 7.9 - u_time * 0.021).b), 2.0);
  float f = 0.022 + 0.978 * five(1.0 - max(dot(h, eye), 0.0));
  seen += u_lightColor * f * min(sheet * 0.5, 26.0) * (0.55 + facet * 1.5) * mix(0.15, 1.0, shade) * (1.0 - wake * 0.6);

  // L'écume : en filets sur les crêtes, en nappe derrière le bateau.
  float net1 = texture(u_detail, at / 11.0 + slope * 0.05).b, net2 = texture(u_detail, at.yx / 4.3 + 0.31).b, soft = texture(u_detail, at / 37.0).a;
  float lace = net1 * 0.62 + net2 * 0.5;
  float caps = smoothstep(0.42, 0.95, tight + (soft - 0.5) * 0.9) * mix(0.4, 1.0, wideNear);
  float want = clamp(max(wake * (0.75 + soft * 0.6), caps * 0.85), 0.0, 1.0);
  float foam = smoothstep(1.0 - want, 1.0 - want * 0.35 + 0.02, lace * 0.72 + want * 0.42) * smoothstep(0.02, 0.2, want);
  vec3 white = u_foam * (above * 0.95 + u_lightColor * (0.35 + 0.65 * max(dot(n, u_light), 0.0)) * mix(0.35, 1.0, shade));
  seen = mix(seen, white, foam * mix(0.55, 0.94, near));

  // La nuit, les hublots et les feux posent leur couleur sur l'eau.
  seen += u_lamps.rgb * u_lamps.a * exp(-dot(b, b) * 5.0) * (0.10 + foam * 0.5 + 0.5 * pow(ndv, 0.5) * max(0.0, fine.x + 0.12) * 4.0);
  color = vec4(hazed(seen, -eye, far, 3.0), 0.0);
}`;
