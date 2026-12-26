/** Les nuages que l'on traverse pendant la descente : des images qui grossissent et s'écartent. */
import { clamp01, smooth } from './gl';
import { make } from './dom';

/** Zooms entre lesquels on est dans les nuages. */
const BAND = [5.6, 11.4] as const;
const COUNT = 11;

export class Puffs {
  private box: HTMLDivElement | null = null;
  private veil: HTMLDivElement | null = null;
  private clouds: { image: HTMLImageElement; delay: number; angle: number; size: number }[] = [];

  constructor(private readonly parent: HTMLElement, private readonly assets: string) {}

  /** À appeler au départ : les images ont le temps d'arriver. */
  load() {
    if (this.box) return;
    this.box = make('div', 'bge-puffs', this.parent);
    this.veil = make('div', '', this.box);
    for (let i = 0; i < COUNT; i++) {
      const image = make('img', '', this.box);
      image.alt = '';
      image.decoding = 'async';
      image.src = `${this.assets}/puffs/${i % 3}.webp`;
      this.clouds.push({ image, delay: (i / COUNT) * 0.56, angle: i * 2.4 + 0.6, size: 0.8 + ((i * 7) % 5) * 0.13 });
    }
  }

  frame(zoom: number, width: number, height: number, haze: string) {
    if (!this.box || !this.veil) return;
    const p = (zoom - BAND[0]) / (BAND[1] - BAND[0]);
    if (p <= 0 || p >= 1) {
      this.hide();
      return;
    }
    this.box.style.display = 'block';
    this.veil.style.background = haze;
    this.veil.style.opacity = String(0.82 * smooth(0.22, 0.46, p) * (1 - smooth(0.56, 0.92, p)));
    for (const { image, delay, angle, size } of this.clouds) {
      const t = clamp01((p - delay) / 0.42);
      const open = t * t;
      const x = Math.cos(angle) * (30 + open * width * 1.25);
      const y = Math.sin(angle) * (20 + open * height * 0.62);
      image.style.transform = `translate3d(${x.toFixed(0)}px,${y.toFixed(0)}px,0) scale(${(size * (0.35 + 3.1 * open)).toFixed(3)}) rotate(${((angle % 1) * 40 - 20).toFixed(0)}deg)`;
      image.style.opacity = String(t <= 0 || t >= 1 ? 0 : Math.min(1, smooth(0, 0.3, t) * 1.1) * (1 - smooth(0.62, 1, t)));
    }
  }

  hide() {
    if (this.box) this.box.style.display = 'none';
  }
}
