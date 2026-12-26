/** La lumière et l'air de la scène, d'après la hauteur du soleil et la météo : calcul pur, en lumière linéaire. */
import { cinemaColors } from '@/ui/cinemaColors';
import { mixHex, roughSky, skyMoodAt } from '@/ui/earthColors';

import { clamp01, smooth } from '../gl';
import { heading, mix, mix3, scale, type Vec3 } from './math';
import { DEFAULT_SKY, type CinemaScene } from './protocol';

/** Une couleur d'écran, en lumière vraie. */
export function lin(hex: string): Vec3 {
  const value = parseInt(hex.slice(1), 16);
  return [16, 8, 0].map((shift) => Math.pow(((value >> shift) & 255) / 255, 2.2)) as Vec3;
}

export interface Look {
  /** Vers le soleil, même couché. */
  sunWay: Vec3;
  /** Vers ce qui éclaire (soleil ou lune), et sa couleur. */
  light: Vec3;
  lightColor: Vec3;
  /** Force des ombres portées. */
  shadow: number;
  zenith: Vec3;
  middle: Vec3;
  horizon: Vec3;
  glow: Vec3;
  /** Soleil bas, ciel couvert, brouillard, étoiles. */
  air: [number, number, number, number];
  disc: Vec3;
  moonWay: Vec3;
  moon: Vec3;
  /** Lumière du ciel dans un nuage : creux, sommets. */
  deep: Vec3;
  high: Vec3;
  /** Part du ciel couverte de nuages, leur épaisseur, le voile tout en haut. */
  cover: number;
  thick: number;
  veil: number;
  lit: [number, number];
  fall: [number, number];
  storm: number;
  haze: [number, number];
  exposure: number;
  bloom: number;
  flare: Vec3;
  rays: Vec3;
  shadeTint: Vec3;
  lightTint: Vec3;
  /** Ce qu'il y a sous l'horizon, dans les reflets. */
  floor: Vec3;
  /** 0 = plein jour, 1 = nuit. */
  dark: number;
  snowy: number;
}

/** La lune, quand il fait nuit : toujours du même côté du soleil, assez haute pour éclairer. */
const MOON = { side: 148, height: 31 };

export function lookOf({ sun, sunSide, sky, above, vehicle }: CinemaScene): Look {
  const weather = sky ?? DEFAULT_SKY;
  const mood = skyMoodAt(sun);
  // Au-dessus des nuages, le ciel est toujours clair.
  const under = vehicle === 'plane' ? 1 - above : 1;
  const falling = Math.max(weather.rain, weather.snow * 0.9);
  const cover = smooth(0.42, 0.96, Math.max(weather.clouds, falling > 0.05 ? 0.74 + falling * 0.2 : 0)) * under;
  const fog = weather.fog * under;
  const rough = mixHex(roughSky.night, roughSky.day, smooth(-8, 7, sun));
  const grey = (hex: string, much: number) => lin(mixHex(hex, rough, clamp01(much * cover)));
  const low = 1 - smooth(5, 21, Math.abs(sun + 0.5));
  const dark = 1 - smooth(-9, 3, sun);

  // Le soleil s'éteint en passant sous l'horizon, la lune prend sa place un peu plus tard.
  const day = smooth(-5.2, 1.5, sun);
  const moon = smooth(-6, -11, sun);
  const sunWay = heading(sunSide, sun);
  const moonWay = heading(sunSide + MOON.side, MOON.height);
  const dim = 1 - cover * (0.80 - 0.10 * low);
  const sunLight = scale(lin(mood.sun), mix(1.25, 1.45, low) * day * dim);
  const byMoon = moon > 0 && day <= 0;
  const light = byMoon ? moonWay : heading(sunSide, Math.max(sun, vehicle === 'plane' ? 1.2 : 2.2));
  const lightColor: Vec3 = byMoon ? scale(lin(cinemaColors.moonlight), 0.34 * moon * (1 - cover * 0.75)) : sunLight;

  const zenith = grey(mood.zenith, 0.86);
  const middle = grey(mood.middle, 0.84);
  const horizon = grey(mood.horizon, 0.74);
  const glow = scale(grey(mood.glow, 0.80), 1 + 0.35 * low);
  const wet = Math.max(weather.rain, weather.storm * 0.8);
  const skyLight = grey(mood.sky, 0.45);
  const high = scale(mix3(skyLight, middle, 0.42), mix(0.84, 0.70, low));
  // Des creux bleus le jour, lavande au couchant : jamais gris.
  const deep = scale(mix3(mix3(zenith, middle, 0.55), skyLight, 0.4), (mix(0.50, 0.56, low) - 0.16 * wet) * mix(1, 0.8, dark));
  const visible = (1 - cover * 0.96) * (1 - fog * 0.9);
  const grade = cinemaColors.grade;
  const tint = (name: 'shade' | 'light') => {
    const warm = mix3(lin(grade.day[name]), lin(grade.low[name]), low * (1 - moon));
    return mix3(warm, lin(grade.night[name]), dark);
  };
  return {
    sunWay,
    light,
    lightColor,
    shadow: clamp01((byMoon ? 0.85 : 1) * (1 - cover * 0.86) * (1 - fog * 0.8)),
    zenith,
    middle,
    horizon,
    glow,
    air: [low, cover, fog, mood.stars * (1 - cover)],
    disc: scale(mix3(lin(mood.glow), [1, 1, 1], mix(0.75, 0.45, low)), mix(15, 9, low) * smooth(-3.5, 0, sun)),
    moonWay,
    moon: scale(lin(cinemaColors.moon), 1.5 * moon),
    deep,
    high,
    cover: weather.clouds,
    thick: 1 + wet * 0.8 + weather.storm * 0.4,
    veil: 0.75 * (1 - cover) * (1 - fog) * smooth(0.02, 0.3, 0.12 + weather.clouds),
    lit: [Math.max(mood.lit, 0.75 * Math.max(falling, fog) * under), Math.max(mood.lit, 0.35 * cover)],
    fall: [weather.rain * under, weather.snow * under],
    storm: weather.storm,
    haze: [mix(26000, 6500, Math.max(cover * 0.7, falling * under)), 0.00004 + fog * 0.011 + falling * under * 0.00035],
    exposure: mix(mix(1.02, 1.0, low), 1.32, dark),
    bloom: mix(0.15, 0.4, dark),
    flare: scale(mix3(lin(cinemaColors.flare.high), lin(cinemaColors.flare.low), low), visible * smooth(-1.5, 2.5, sun)),
    rays: scale(mix3(lin(cinemaColors.flare.high), lin(mood.glow), low), mix(0.10, 0.20, low) * (1 - fog * 0.6) * (1 - cover * 0.45) * smooth(-4, 1, sun)),
    shadeTint: tint('shade'),
    lightTint: tint('light'),
    floor: scale(lin(mixHex(cinemaColors.below.day, cinemaColors.below.night, dark)), 0.5),
    dark,
    snowy: smooth(0.08, 0.4, weather.snow) * under,
  };
}
