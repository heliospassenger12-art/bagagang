/** Si le téléphone peine, on allège le dessin petit à petit ; jamais l'inverse en plein geste. */
import type { CityQuality } from './city/layer';

export interface Quality extends CityQuality {
  /** Finesse maximale de l'image (2 = deux points par pixel). */
  ratio: number;
  terrain: boolean;
}

export const LEVELS: readonly Quality[] = [
  { ratio: 2, near: 10, far: 12, shadows: true, trees: true, terrain: true },
  { ratio: 1.6, near: 9, far: 9, shadows: true, trees: true, terrain: true },
  { ratio: 1.3, near: 7, far: 6, shadows: false, trees: true, terrain: true },
  { ratio: 1, near: 5, far: 4, shadows: false, trees: false, terrain: false },
];

const SLOW_MS = 30;
const SAMPLE = 45;

export class Governor {
  level = 0;
  private last = 0;
  private times: number[] = [];

  constructor(private readonly onChange: (quality: Quality) => void, start = 0) {
    this.level = start;
  }

  get quality(): Quality {
    return LEVELS[this.level];
  }

  /** Une image vient d'être dessinée pendant un mouvement. */
  frame(now: number, moving: boolean) {
    const gap = now - this.last;
    this.last = now;
    if (!moving || gap > 400) {
      this.times.length = 0;
      return;
    }
    this.times.push(gap);
    if (this.times.length < SAMPLE) return;
    // La moitié la plus lente ne compte pas : un à-coup de chargement n'est pas une lenteur.
    const typical = [...this.times].sort((a, b) => a - b)[Math.floor(SAMPLE * 0.6)];
    this.times.length = 0;
    if (typical > SLOW_MS && this.level < LEVELS.length - 1) {
      this.level++;
      this.onChange(this.quality);
    }
  }
}
