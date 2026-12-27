import { INSPIRATION } from '@/data/inspiration';

import { brand } from './brand';
import { envieColors } from './envieColors';

const channel = (value: number) => (value <= 0.03928 ? value / 12.92 : Math.pow((value + 0.055) / 1.055, 2.4));
const light = (hex: string) => [1, 3, 5].map((at) => channel(parseInt(hex.slice(at, at + 2), 16) / 255)).reduce((sum, value, i) => sum + value * [0.2126, 0.7152, 0.0722][i]!, 0);
const contrast = (a: string, b: string) => (Math.max(light(a), light(b)) + 0.05) / (Math.min(light(a), light(b)) + 0.05);

describe('couleurs des envies', () => {
  it('chaque envie a les siennes', () => {
    expect(INSPIRATION.map(({ key }) => key).sort()).toEqual(Object.keys(envieColors).sort());
  });

  it('les textes restent lisibles', () => {
    for (const { deep, pop } of Object.values(envieColors)) {
      expect(contrast(deep, brand.colors.sable)).toBeGreaterThan(5.5);
      expect(contrast(pop, brand.colors.nuit)).toBeGreaterThan(7);
      expect(contrast(pop, deep)).toBeGreaterThan(3.5);
    }
  });
});
