/**
 * Noms approchés des couleurs : VoiceOver doit lire « bleu foncé », pas « #1D3FA6 ».
 * Le nuancier est calculé en HSL : on vérifie des couleurs fixes ET toutes les pastilles calculées.
 */
import { COLOR_HUES, COLOR_SHADES, colorNameOf, type ColorName } from './colorNames';
import { POSTCARD_COLORS, POSTCARD_INKS, POSTCARD_SHADES, hexToHsl, hslToHex } from './postcardPalette';

const name = (hue: ColorName['hue'], shade: ColorName['shade'] = 'normal'): ColorName => ({ hue, shade });
const key = ({ hue, shade }: ColorName) => `${hue}/${shade}`;

describe('hexToHsl', () => {
  it('retrouve la teinte, la saturation et la luminosité données à hslToHex', () => {
    for (const [hue, saturation, lightness] of [
      [0, 72, 46],
      [140, 85, 88],
      [230, 72, 32],
      [335, 72, 60],
    ]) {
      const back = hexToHsl(hslToHex(hue, saturation, lightness));
      expect(back.hue).toBeCloseTo(hue, -0.5);
      expect(back.saturation).toBeCloseTo(saturation, -0.5);
      expect(back.lightness).toBeCloseTo(lightness, -0.5);
    }
  });

  it('donne une saturation nulle pour un gris', () => {
    expect(hexToHsl('#808080')).toEqual({ hue: 0, saturation: 0, lightness: expect.closeTo(50.2, 1) });
  });
});

describe('colorNameOf', () => {
  it('nomme les neutres : blanc, noir, gris clair ou foncé', () => {
    expect(colorNameOf('#FFFFFF')).toEqual(name('white'));
    expect(colorNameOf('#000000')).toEqual(name('black'));
    expect(colorNameOf('#111111')).toEqual(name('black'));
    expect(colorNameOf('#CCCCCC')).toEqual(name('gray', 'light'));
    expect(colorNameOf('#808080')).toEqual(name('gray'));
    expect(colorNameOf('#4D4D4D')).toEqual(name('gray', 'dark'));
    // Gris légèrement bleutés : restent des gris.
    expect(colorNameOf('#9AA5AD')).toEqual(name('gray'));
    expect(colorNameOf('#3A4750')).toEqual(name('gray', 'dark'));
  });

  it('nomme les couleurs rapides de l’éditeur', () => {
    expect(POSTCARD_COLORS.map(colorNameOf)).toEqual([
      name('white'), // #FFFFFF
      name('black'), // #1F2A33, encre presque noire
      name('orange'), // #F2603F
      name('gold'), // #F5B700
      name('green', 'dark'), // #1E9E6A
      name('turquoise', 'dark'), // #0A7E8C
      name('blue', 'vivid'), // #2D6CDF
      name('purple'), // #6B5BD2
      name('pink'), // #E0457B
      name('brown'), // #8A5A2B
      name('cream'), // #FBF3E0
      name('gray'), // #9AA5AD
    ]);
  });

  it('nomme les encres du verso', () => {
    expect(POSTCARD_INKS.map(colorNameOf)).toEqual([
      name('black'), // #1F2A33
      name('blue', 'dark'), // #1D3FA6
      name('turquoise', 'dark'), // #0A7E8C
      name('green', 'dark'), // #1E7A4F
      name('red', 'dark'), // #8C1D2F
      name('brown'), // #6B4A2B
      name('purple'), // #5B3FA6
      name('gray'), // #6A737B
      name('white'), // #F4F1E8
    ]);
  });

  it('donne un nom différent à chaque couleur d’une même rangée', () => {
    for (const palette of [POSTCARD_COLORS, POSTCARD_INKS]) {
      const names = palette.map((color) => key(colorNameOf(color)));
      expect(new Set(names).size).toBe(palette.length);
    }
  });

  it('distingue les nuances d’une même teinte du nuancier (calculées en HSL)', () => {
    // Le nuancier montre une ligne par teinte : un gris puis cinq nuances, de la plus claire à la plus foncée.
    const rows = POSTCARD_SHADES[0].map((_, column) => POSTCARD_SHADES.map((row) => row[column]));
    for (const row of rows) {
      const names = row.map((color) => key(colorNameOf(color)));
      expect(new Set(names).size).toBe(row.length);
    }
    // Colonne du rouge (teinte 0°) : du rose très pâle au rouge foncé.
    expect(rows[0].slice(1).map(colorNameOf)).toEqual([
      name('pink', 'veryLight'),
      name('pink', 'light'),
      name('red'),
      name('red', 'vivid'),
      name('red', 'dark'),
    ]);
    // Colonne de l’or (teinte 42°) : crème, jaune, doré, marron.
    expect(rows[2].slice(1).map(colorNameOf)).toEqual([
      name('cream'),
      name('yellow', 'light'),
      name('yellow'),
      name('gold'),
      name('brown'),
    ]);
  });

  it('nomme n’importe quelle teinte, pas seulement celles des palettes', () => {
    for (let hue = 0; hue < 360; hue += 7) {
      for (const lightness of [15, 30, 45, 60, 75, 90]) {
        for (const saturation of [0, 20, 50, 90]) {
          const result = colorNameOf(hslToHex(hue, saturation, lightness));
          expect(COLOR_HUES).toContain(result.hue);
          expect(COLOR_SHADES).toContain(result.shade);
        }
      }
    }
    expect(colorNameOf('#0000FF')).toEqual(name('blue', 'vivid'));
    expect(colorNameOf('#00A000')).toEqual(name('green', 'dark'));
    expect(colorNameOf('#C9A26B')).toEqual(name('beige'));
    expect(colorNameOf('#FF00FF')).toEqual(name('magenta', 'vivid'));
  });

  it('accepte les minuscules et la forme courte #RGB', () => {
    expect(colorNameOf('#2d6cdf')).toEqual(colorNameOf('#2D6CDF'));
    expect(colorNameOf('#fff')).toEqual(name('white'));
  });
});
