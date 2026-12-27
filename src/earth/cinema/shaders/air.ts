/** Le fond : ciel, soleil, lune, étoiles et voile de haute altitude ; puis les nuages posés dessus, et le ciel des reflets. */
import { HASH, HEAD, SKY } from './common';

export const TURN = `
vec2 turnOf(vec3 d) { return vec2(atan(d.z, d.x) * 0.15915494 + 0.5, asin(clamp(d.y, -1.0, 1.0)) * 0.31830989 + 0.5); }`;

const CIRRUS = `
uniform sampler2D u_detail;
uniform vec3 u_lightColor;
/** Voile de haute altitude : combien il y en a ; décalage. */
uniform vec3 u_veil;
vec3 withVeil(vec3 sky, vec3 ray) {
  if (u_veil.x <= 0.0 || ray.y < 0.015) return sky;
  vec2 at = ray.xz / (ray.y + 0.10) * 0.26 + u_veil.yz;
  float bend = textureLod(u_detail, at * 0.21, 0.0).a;
  float a = texture(u_detail, at * vec2(0.30, 1.25) + bend * 0.35).a;
  float b = texture(u_detail, at * vec2(0.9, 3.4) - bend * 0.5).a;
  float c = texture(u_detail, at * vec2(3.0, 9.0) + bend).a;
  float veil = smoothstep(0.50, 0.92, a * 0.62 + b * 0.30 + c * 0.16) * smoothstep(0.02, 0.22, ray.y);
  float mu = max(0.0, dot(ray, u_sunWay));
  vec3 lit = u_lightColor * (0.30 + 0.75 * pow(mu, 9.0)) + skyAt(vec3(ray.x, 0.12, ray.z)) * 0.55;
  return mix(sky, lit, veil * u_veil.x);
}`;

export const SKY_FRAGMENT = `${HEAD}
in vec3 v_ray;
out vec4 color;
${HASH}${SKY}${CIRRUS}
uniform vec3 u_disc;
uniform vec3 u_moonWay;
uniform vec3 u_moon;
uniform float u_time;
/** Un pixel, vu comme un angle. */
uniform float u_pixel;
float stars(vec3 ray, float cells, float share) {
  vec3 at = ray * cells, id = floor(at);
  float pick = hash3(id);
  if (pick < share) return 0.0;
  vec3 off = (vec3(hash3(id + 7.0), hash3(id + 13.0), hash3(id + 19.0)) - 0.5) * 0.7;
  float size = 0.10 + 0.16 * pow(fract(pick * 91.7), 5.0);
  float wide = max(size, u_pixel * cells * 0.75);
  float shine = 0.72 + 0.28 * sin(u_time * (0.6 + 2.0 * fract(pick * 37.0)) + pick * 400.0);
  return smoothstep(wide, wide * 0.15, length(fract(at) - 0.5 - off)) * (size * size) / (wide * wide) * (0.35 + 1.6 * pow(fract(pick * 17.3), 4.0)) * shine;
}
void main() {
  vec3 ray = normalize(v_ray);
  vec3 sky = skyAt(ray);
  float clear = 1.0 - u_air.y;
  if (u_air.w > 0.0 && ray.y > -0.02) {
    float night = u_air.w * clear * smoothstep(0.0, 0.16, ray.y);
    float band = exp(-pow(dot(ray, normalize(vec3(0.42, 0.55, -0.72))) * 3.4, 2.0));
    float dust = texture(u_detail, ray.xz * 0.9 + ray.y * 0.4).a * 0.6 + texture(u_detail, ray.zy * 2.3).a * 0.4;
    sky += vec3(0.30, 0.36, 0.62) * band * smoothstep(0.34, 0.86, dust) * 0.16 * night;
    sky += vec3(0.90, 0.94, 1.0) * (stars(ray, 95.0, 0.86) * 1.9 + stars(ray.zxy, 190.0, mix(0.92, 0.78, band)) * 0.9) * night;
  }
  vec4 seen = vec4(withVeil(sky, ray), 1.0);
  float near = acos(clamp(dot(ray, u_sunWay), -1.0, 1.0));
  // Un gros soleil de dessin animé, aplati au ras de l'horizon.
  float disc = 1.0 - smoothstep(0.021, 0.030, near);
  seen.rgb += u_disc * (disc + 0.09 * exp(-near * 18.0) + 0.016 * exp(-near * 5.0)) * clear;
  if (u_moon.r + u_moon.b > 0.0) {
    float far = acos(clamp(dot(ray, u_moonWay), -1.0, 1.0));
    float round_ = 1.0 - smoothstep(0.040, 0.040 + max(u_pixel * 1.5, 0.002), far);
    vec3 side = normalize(cross(u_moonWay, vec3(0.0, 1.0, 0.0)));
    vec2 at = vec2(dot(ray, side), dot(ray, cross(side, u_moonWay))) / 0.040;
    float spots = texture(u_detail, at * 0.16 + 0.37).a;
    float bulge = sqrt(max(0.0, 1.0 - dot(at, at)));
    seen.rgb = mix(seen.rgb, u_moon * (0.62 + 0.38 * bulge) * mix(1.0, 0.66, smoothstep(0.42, 0.62, spots)), round_ * clear);
    seen.rgb += u_moon * (0.09 * exp(-far * 13.0) + 0.05 * exp(-far * 3.5)) * clear;
  }
  color = seen;
}`;

/** Pose les nuages sur l'image. L'alpha de l'image dit combien de ciel on voit encore : c'est de là que partent les rayons. */
export const LAY_FRAGMENT = `${HEAD}
in vec2 v_spot;
in vec3 v_ray;
out vec4 color;
uniform sampler2D u_clouds;
uniform vec2 u_dot;
uniform vec2 u_haze;
/** Le brouillard posé au sol passe aussi devant les nuages. */
uniform float u_misty;
${SKY}void main() {
  // Agrandie en gardant les bords nets : l'image des nuages est petite, ses pixels ne doivent pas se voir.
  vec2 at = v_spot / u_dot - 0.5, i = floor(at), f = at - i;
  vec2 w0 = f * (-0.5 + f * (1.0 - 0.5 * f)), w1 = 1.0 + f * f * (-2.5 + 1.5 * f), w2 = f * (0.5 + f * (2.0 - 1.5 * f)), w3 = f * f * (-0.5 + 0.5 * f);
  vec2 w12 = w1 + w2, a = (i - 0.5) * u_dot, b = (i + 0.5 + w2 / w12) * u_dot, c = (i + 2.5) * u_dot;
  vec4 all_ = texture(u_clouds, b) * w12.x * w12.y + texture(u_clouds, vec2(a.x, b.y)) * w0.x * w12.y + texture(u_clouds, vec2(c.x, b.y)) * w3.x * w12.y
    + texture(u_clouds, vec2(b.x, a.y)) * w12.x * w0.y + texture(u_clouds, vec2(b.x, c.y)) * w12.x * w3.y;
  color = max(all_ / (w12.x * w12.y + (w0.x + w3.x) * w12.y + w12.x * (w0.y + w3.y)), 0.0);
  color.a = min(color.a, 1.0);
  if (u_misty > 0.0) {
    vec3 ray = normalize(v_ray);
    float veil = 1.0 - exp(-u_haze.y * 70.0 / (max(ray.y, 0.0) + 0.012));
    color = vec4(mix(color.rgb, skyAt(normalize(vec3(ray.x, max(ray.y, 0.0) * 0.6 + 0.035, ray.z))), veil), color.a * (1.0 - veil));
  }
}`;

/** Le ciel tout autour, rangé dans une image : reflets sur la carrosserie, l'eau et la route mouillée. */
export const AROUND_FRAGMENT = `${HEAD}
in vec2 v_spot;
out vec4 color;
${SKY}${CIRRUS}
uniform sampler2D u_clouds;
uniform vec3 u_disc;
/** Ce qu'il y a sous l'horizon. */
uniform vec4 u_floor;
void main() {
  float a = (v_spot.x - 0.5) * 6.2831853, h = (v_spot.y - 0.5) * 3.14159265;
  vec3 ray = vec3(cos(h) * cos(a), sin(h), cos(h) * sin(a));
  vec4 cloud = texture(u_clouds, v_spot);
  vec3 sky = withVeil(skyAt(ray), ray) + u_disc * 0.16 * exp(-acos(clamp(dot(ray, u_sunWay), -1.0, 1.0)) * 9.0) * (1.0 - u_air.y);
  sky = sky * cloud.a + cloud.rgb;
  color = vec4(mix(sky, u_floor.rgb, u_floor.a * smoothstep(0.02, -0.05, ray.y)), 1.0);
}`;

/** Le même nuage que la mer ou le ciel, mais vu tout autour : le rayon vient de la place dans l'image. */
export const aroundRay = (fragment: string) =>
  fragment
    .replace('in vec3 v_ray;', 'in vec2 v_spot;')
    .replace('vec3 ray = normalize(v_ray);', 'float turn_ = (v_spot.x - 0.5) * 6.2831853, rise_ = (v_spot.y - 0.5) * 3.14159265; vec3 ray = vec3(cos(rise_) * cos(turn_), sin(rise_), cos(rise_) * sin(turn_));');
