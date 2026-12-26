/** Le ciel étoilé derrière le globe : une image peinte une seule fois, sous la carte. */
import { earthColors } from '@/ui/earthColors';

import type { EarthTheme } from './protocol';

export function paintStars(canvas: HTMLCanvasElement, theme: EarthTheme, width: number, height: number) {
  const ratio = Math.min(2, window.devicePixelRatio || 1);
  canvas.width = Math.max(1, Math.round(width * ratio));
  canvas.height = Math.max(1, Math.round(height * ratio));
  const ink = canvas.getContext('2d');
  if (!ink) return;
  ink.scale(ratio, ratio);
  const { space, star } = earthColors[theme];
  const sky = ink.createLinearGradient(0, 0, width * 0.35, height);
  space.forEach((color, i) => sky.addColorStop(i / (space.length - 1), color));
  ink.fillStyle = sky;
  ink.fillRect(0, 0, width, height);
  let seed = 7;
  const random = () => {
    seed = (seed * 16807) % 2147483647;
    return seed / 2147483647;
  };
  ink.fillStyle = star;
  const count = Math.round((width * height) / 1500);
  for (let i = 0; i < count; i++) {
    const big = random() < 0.07;
    // Un léger ruban plus dense, en diagonale.
    const t = random();
    const band = random() < 0.45;
    const x = band ? t * width : random() * width;
    const y = band ? height * (0.15 + 0.7 * t) + (random() - 0.5) * height * 0.3 : random() * height;
    ink.globalAlpha = (big ? 0.75 : 0.22) + random() * 0.25;
    ink.beginPath();
    ink.arc(x, y, big ? 0.9 + random() * 0.6 : 0.4 + random() * 0.4, 0, Math.PI * 2);
    ink.fill();
  }
  ink.globalAlpha = 1;
}
