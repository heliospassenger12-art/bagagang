import { familyColors, homeColors, memoryColors, outingColors, roundColor, stayColors } from './familyColors';

const channel = (value: number) => (value <= 0.03928 ? value / 12.92 : Math.pow((value + 0.055) / 1.055, 2.4));
const light = (hex: string) => [1, 3, 5].map((at) => channel(parseInt(hex.slice(at, at + 2), 16) / 255)).reduce((sum, value, i) => sum + value * [0.2126, 0.7152, 0.0722][i]!, 0);

it('le nom de chaque famille reste lisible sur sa couleur (gros titre : 3 au moins)', () => {
  for (const [key, { fill, ink }] of [...Object.entries(familyColors), ...Object.entries(outingColors), ...Object.entries(homeColors), ...Object.entries(memoryColors), ...Object.entries(stayColors), ...Array.from({ length: 12 }, (_, i) => [`${i}`, roundColor(i)] as const)]) {
    const [a, b] = [light(fill), light(ink)];
    expect([key, (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05) > 3.4]).toEqual([key, true]);
  }
});

it('deux familles n’ont jamais la même couleur', () => {
  const fills = Object.values(familyColors).map(({ fill }) => fill);
  expect(new Set(fills).size).toBe(fills.length);
});
