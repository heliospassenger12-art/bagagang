import { darkTheme, lightTheme } from './theme';
import { face, FACES, HEADLINE_FONT, TITLE_FONT, withFace } from './typeface';

describe('typographies à comparer', () => {
  it('sert celle d’aujourd’hui à tout le monde', () => {
    expect(face).toBe(FACES.a);
    expect(withFace(lightTheme, FACES.a)).toBe(lightTheme);
  });

  it('n’habille que les titres : le texte courant et les couleurs ne changent pas', () => {
    for (const theme of [lightTheme, darkTheme]) {
      const dressed = withFace(theme, FACES.b);
      expect(dressed.typography.largeTitle).toMatchObject({ fontFamily: TITLE_FONT, fontWeight: '400', lineHeight: theme.typography.largeTitle.lineHeight });
      expect(dressed.typography.headline).toMatchObject({ fontFamily: HEADLINE_FONT });
      expect(dressed.typography.body).toBe(theme.typography.body);
      expect(dressed.colors).toBe(theme.colors);
    }
  });

  it('garde toujours une taille inférieure à la hauteur de ligne', () => {
    for (const option of Object.values(FACES)) {
      const { largeTitle, title, title2 } = withFace(lightTheme, option).typography;
      for (const style of [largeTitle, title, title2]) expect(style.fontSize).toBeLessThan(style.lineHeight);
    }
  });
});
