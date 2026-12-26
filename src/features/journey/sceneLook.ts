import { skyWord, type JourneySky } from '@/domain/journeySky';
import type { TKey } from '@/i18n';
import type { IconName } from '@/ui';
import { mixHex, roughSky, skyMoodAt } from '@/ui/earthColors';
import { sceneColors } from '@/ui/sceneColors';

/** Le ciel dessiné autour d'un véhicule, pour une hauteur du soleil et une météo données. */
export interface SceneLook {
  /** Ciel, du haut vers l'horizon. */
  sky: readonly [string, string, string];
  glow: string;
  cloud: string;
  /** Part de nuages, de 0 à 1. */
  cover: number;
  stars: number;
  /** Feux allumés : le portrait de nuit. */
  lit: boolean;
  /** Place du soleil (0 : tout en haut, 1 : à l'horizon) ; `null` : il est couché, la lune le remplace. */
  sun: number | null;
  rain: number;
  snow: number;
  fog: number;
  land: { far: string; near: string; road: string; mark: string; rail: string; sea: string; deep: string; foam: string };
}

const part = (value: number, from: number, to: number) => {
  const t = Math.max(0, Math.min(1, (value - from) / (to - from)));
  return t * t * (3 - 2 * t);
};

export function sceneLook(height: number, sky: JourneySky | null): SceneLook {
  const mood = skyMoodAt(height);
  // Il ne pleut pas d'un ciel bleu : sous la pluie ou la neige, on ne voit plus le soleil.
  const falling = sky && (sky.rain > 0.05 || sky.snow > 0.05) ? 0.9 : 0;
  const cover = sky ? Math.max(sky.clouds, sky.rain * 1.1, sky.storm, falling) : 0.15;
  const grey = part(cover, 0.35, 0.95) * 0.85;
  const rough = mixHex(roughSky.night, roughSky.day, part(height, -8, 6));
  const dark = 1 - part(height, -9, 7);
  const snowy = sky ? part(sky.snow, 0.1, 0.5) * 0.85 : 0;
  const tint = (name: keyof typeof sceneColors.day, white = 0) => {
    const base = mixHex(sceneColors.day[name], sceneColors.night[name], dark);
    // Au couchant, le décor prend un peu de la couleur du ciel.
    const warm = mixHex(base, mood.glow, (1 - Math.abs(dark * 2 - 1)) * 0.22);
    return white > 0 ? mixHex(warm, mixHex(sceneColors.snow, mood.sky, dark * 0.75), white) : warm;
  };
  return {
    sky: [mixHex(mood.zenith, rough, grey * 0.8), mixHex(mood.middle, rough, grey * 0.85), mixHex(mood.horizon, rough, grey * 0.7)],
    glow: mood.glow,
    cloud: mixHex(mood.cloud, rough, grey * 0.5),
    cover: Math.min(1, cover),
    stars: mood.stars * (1 - part(cover, 0.3, 0.8)),
    lit: height < 3,
    sun: height > -3 ? 1 - part(height, -3, 34) : null,
    rain: sky?.rain ?? 0,
    snow: sky?.snow ?? 0,
    fog: sky?.fog ?? 0,
    land: {
      far: tint('far', snowy),
      near: tint('near', snowy),
      road: tint('road'),
      mark: tint('mark'),
      rail: tint('rail'),
      sea: tint('sea'),
      deep: tint('deep'),
      foam: tint('foam'),
    },
  };
}

/**
 * Le temps en deux mots. `rising` : le soleil monte. Sans relevé (`null`), on ne dit que ce qui est sûr : l'heure du jour.
 */
export function skyLabel(height: number, rising: boolean, sky: JourneySky | null): { icon: IconName; label: TKey } | null {
  const word = sky && skyWord(sky);
  const night = height < -4;
  if (word === 'storm') return { icon: 'thunderstorm-outline', label: 'journey.sky.storm' };
  if (word === 'snow') return { icon: 'snow-outline', label: 'journey.sky.snow' };
  if (word === 'rain') return { icon: 'rainy-outline', label: 'journey.sky.rain' };
  if (word === 'fog') return { icon: 'cloud-outline', label: 'journey.sky.fog' };
  if (word === 'cloudy') return { icon: 'cloud-outline', label: 'journey.sky.cloudy' };
  if (height > -4 && height < 4) return { icon: 'partly-sunny-outline', label: rising ? 'journey.sky.sunrise' : 'journey.sky.sunset' };
  if (word === null) return null;
  if (word === 'veiled') return { icon: night ? 'cloudy-night-outline' : 'partly-sunny-outline', label: 'journey.sky.veiled' };
  return night ? { icon: 'moon-outline', label: 'journey.sky.night' } : { icon: 'sunny-outline', label: 'journey.sky.day' };
}
