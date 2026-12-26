/** Si le téléphone peine, l'image s'allège petit à petit ; jamais l'inverse. */
export interface CinemaLevel {
  /** Points dessinés par point d'écran, au plus. */
  ratio: number;
  /** Bords lisses. */
  samples: number;
  /** Taille de l'image des nuages, en part de l'image entière. */
  clouds: number;
  steps: number;
  lightSteps: number;
  /** Côté de la carte des ombres. */
  shadows: number;
  /** Part des arbres, gouttes et flocons dessinés. */
  crowd: number;
  /** Reflet du véhicule sur l'eau et la route mouillée. */
  mirror: boolean;
}

export const CINEMA_LEVELS: readonly CinemaLevel[] = [
  { ratio: 2, samples: 4, clouds: 0.46, steps: 76, lightSteps: 5, shadows: 1024, crowd: 1, mirror: true },
  { ratio: 1.6, samples: 4, clouds: 0.42, steps: 64, lightSteps: 4, shadows: 1024, crowd: 0.8, mirror: true },
  { ratio: 1.3, samples: 2, clouds: 0.4, steps: 50, lightSteps: 4, shadows: 768, crowd: 0.6, mirror: true },
  { ratio: 1, samples: 0, clouds: 0.38, steps: 40, lightSteps: 3, shadows: 512, crowd: 0.4, mirror: false },
];

/** Une image plus grande que cela n'apporte rien sur un téléphone, et coûte cher sur un grand écran. */
export const MOST_PIXELS = 1_500_000;

/** Taille de l'image dessinée, pour une place et une finesse d'écran données. */
export function sizeOf(width: number, height: number, density: number, { ratio }: CinemaLevel): { width: number; height: number } {
  const wanted = Math.min(ratio, Math.max(1, density));
  const k = Math.min(wanted, Math.sqrt(MOST_PIXELS / Math.max(1, width * height)));
  return { width: Math.max(16, Math.round(width * k)), height: Math.max(16, Math.round(height * k)) };
}

/** Au-delà, une image sur deux manque : on s'allège tout de suite. Tout en bas, on accepte 30 images par seconde. */
const SLOW_MS = [24, 24, 36] as const;
const SAMPLE = 24;
/** Les premières images préparent les programmes : elles ne disent rien du téléphone. */
const SKIP = 12;

/** Un téléphone commence un cran sous le mieux : il vaut mieux être fluide d'emblée que descendre sous les yeux. */
export const firstLevel = (touch: boolean) => (touch ? 1 : 0);

export class CinemaGovernor {
  private last = 0;
  private skip = SKIP;
  private times: number[] = [];

  constructor(public level = 0) {}

  /** Une image vient d'être dessinée ; vrai : il faut passer au niveau suivant. */
  frame(now: number): boolean {
    const gap = now - this.last;
    this.last = now;
    if (this.skip > 0) {
      this.skip--;
      return false;
    }
    // Un trou : l'écran était caché, cela ne compte pas.
    if (gap > 500) {
      this.times.length = 0;
      return false;
    }
    this.times.push(gap);
    if (this.times.length < SAMPLE) return false;
    const typical = [...this.times].sort((a, b) => a - b)[Math.floor(SAMPLE * 0.6)];
    this.times.length = 0;
    if (this.level >= CINEMA_LEVELS.length - 1 || typical <= SLOW_MS[this.level]) return false;
    // Beaucoup trop lent : on descend de deux marches d'un coup.
    this.level = Math.min(CINEMA_LEVELS.length - 1, this.level + (typical > 60 ? 2 : 1));
    this.skip = SKIP;
    return true;
  }
}
