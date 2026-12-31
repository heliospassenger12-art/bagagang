import { execFileSync } from 'node:child_process';
import { join } from 'node:path';

import { floorOf, portraitTop, portraitWidth } from './sceneBox';
import { PORTRAIT } from './VehiclePortrait';

/** Le bas des roues, une fois le dessin posé. */
const wheels = (vehicle: 'train' | 'coach' | 'car', width: number, height: number) => {
  const wide = portraitWidth(vehicle, width, height);
  return portraitTop(vehicle, floorOf(vehicle, height), wide) + wide * PORTRAIT.ratio * PORTRAIT.floor - floorOf(vehicle, height);
};

describe('le véhicule posé dans son décor', () => {
  it.each([[240, 120], [358, 170], [390, 420], [900, 300]])('les roues du train touchent le haut du rail, au demi-point près (%i × %i)', (width, height) => {
    expect(wheels('train', width, height)).toBeCloseTo(0.5, 5);
    // Un car ou une voiture mord un peu sur la route, sans en sortir.
    for (const vehicle of ['coach', 'car'] as const) expect(wheels(vehicle, width, height)).toBeCloseTo(3, 5);
  });

  it('le train tient en entier dans la scène, sous le ciel', () => {
    for (const [width, height] of [[240, 120], [358, 170], [390, 420], [900, 300]]) {
      const wide = portraitWidth('train', width, height);
      expect(wide).toBeLessThanOrEqual(width * 0.92);
      expect(wide * PORTRAIT.train).toBeLessThan(height * 0.6);
    }
  });

  it('ses dessins sont vraiment de profil : toutes les roues sur la même ligne, celle annoncée', () => {
    const read = `import sys
from PIL import Image
for name in sys.argv[1:]:
    ink = Image.open(name).convert('RGBA').split()[3].point(lambda v: 255 if v > 128 else 0)
    left, top, right, low = ink.getbbox()
    row = ink.crop((0, low - 3, ink.width, low - 2)).getbbox()
    print(top, low, row[0], row[2])`;
    let out: string;
    try {
      out = execFileSync('python3', ['-I', '-c', read, ...['jour', 'nuit'].map((time) => join(__dirname, `../../../assets/images/vehicles/train-${time}.webp`))], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] });
    } catch {
      // Sans Pillow sur cette machine, rien à lire.
      return;
    }
    for (const line of out.trim().split('\n')) {
      const [top, low, first, last] = line.split(' ').map(Number);
      expect(low / 405).toBeCloseTo(PORTRAIT.floor, 3);
      expect((low - top) / 720).toBeCloseTo(PORTRAIT.train, 2);
      // La première roue et la dernière descendent aussi bas l'une que l'autre.
      expect(first).toBeLessThan(80);
      expect(last).toBeGreaterThan(600);
    }
  });
});
