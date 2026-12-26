/** La lumière et le temps qu'il fait autour d'un voyageur : heure du soleil, nuages, pluie, neige. */
import { mixHex, roughSky, skyMoodAt } from '@/ui/earthColors';

import { rgb } from '../city/palette';
import { clamp01, smooth } from '../gl';
import type { EarthSky } from '../protocol';

export type Tint = [number, number, number];

export const CLEAR: Omit<EarthSky, 'at'> = { clouds: 0.12, rain: 0, snow: 0, fog: 0, storm: 0 };

/** Le temps à cet instant, entre deux heures connues ; sans relevé, un ciel dégagé. */
export function skyAt(list: readonly EarthSky[] | undefined, ms: number): Omit<EarthSky, 'at'> {
  if (!list?.length) return CLEAR;
  const next = list.findIndex((sky) => sky.at >= ms);
  if (next === 0) return list[0];
  if (next < 0) return list[list.length - 1];
  const [a, b] = [list[next - 1], list[next]];
  const t = b.at > a.at ? (ms - a.at) / (b.at - a.at) : 1;
  const mix = (name: keyof typeof CLEAR) => a[name] + (b[name] - a[name]) * t;
  return { clouds: mix('clouds'), rain: mix('rain'), snow: mix('snow'), fog: mix('fog'), storm: mix('storm') };
}

export interface SceneLight {
  zenith: Tint;
  middle: Tint;
  horizon: Tint;
  glow: Tint;
  sun: Tint;
  sky: Tint;
  ground: Tint;
  veil: Tint;
  veiled: number;
  cloud: Tint;
  lit: number;
  stars: number;
  /** Ce qui cache le ciel au-dessus de lui : 0 = dégagé, ou il vole au-dessus des nuages. */
  cover: number;
}

/** `above` : 1 = il vole au-dessus des nuages, le ciel est donc clair pour lui. */
export function sceneLight(height: number, weather: Omit<EarthSky, 'at'>, above: number): SceneLight {
  const mood = skyMoodAt(height);
  const cover = smooth(0.35, 0.95, Math.max(weather.clouds, weather.rain * 1.1, weather.snow)) * (1 - above);
  const rough = mixHex(roughSky.night, roughSky.day, smooth(-8, 6, height));
  const grey = (hex: string, much: number) => rgb(mixHex(hex, rough, clamp01(much * cover)));
  const dim = (tint: Tint, much: number): Tint => tint.map((v) => v * (1 - much * cover)) as Tint;
  return {
    zenith: grey(mood.zenith, 0.82),
    middle: grey(mood.middle, 0.82),
    horizon: grey(mood.horizon, 0.78),
    glow: grey(mood.glow, 0.85),
    sun: dim(rgb(mood.sun), 0.42),
    sky: grey(mood.sky, 0.55),
    ground: dim(rgb(mood.ground), 0.12),
    veil: grey(mood.veil, 0.8),
    veiled: Math.min(0.6, mood.veiled + cover * 0.14 + weather.rain * (1 - above) * 0.1),
    cloud: rgb(mixHex(mood.cloud, rough, clamp01(0.55 * Math.max(weather.rain, weather.storm)))),
    // Par temps de pluie, on allume plus tôt.
    lit: Math.max(mood.lit, 0.55 * Math.max(weather.rain, weather.fog) * (1 - above)),
    stars: mood.stars,
    cover,
  };
}
