import { a11yState } from './a11y';
import { initialsOf } from './initials';
import { darkColors, darkTheme, elevation, lightColors, lightTheme, readableOn, spacing, typography } from './theme';
import { textToneColor, tonePalette } from './tones';

describe('thème', () => {
  it('définit exactement les mêmes couleurs en clair et en sombre', () => {
    expect(Object.keys(darkColors).sort()).toEqual(Object.keys(lightColors).sort());
  });

  it('n’a aucune couleur vide', () => {
    for (const palette of [lightColors, darkColors]) {
      for (const value of Object.values(palette)) {
        expect(value).toMatch(/^(#[0-9A-Fa-f]{6}|rgba\(.+\))$/);
      }
    }
  });

  it('respecte les jetons du cahier des charges', () => {
    expect(spacing).toEqual({ xs: 4, sm: 8, md: 12, lg: 16, xl: 24, xxl: 32 });
    expect(typography.largeTitle).toMatchObject({ fontSize: 34, fontWeight: '700' });
    expect(typography.caption).toMatchObject({ fontSize: 12, fontWeight: '500' });
    expect(lightTheme.colors.primary).toBe('#0A7E8C');
    expect(darkTheme.colors.primary).toBe('#35B8C6');
  });

  it('donne une ombre en clair et un filet en sombre', () => {
    expect(elevation(lightTheme, 'md')).toHaveProperty('boxShadow');
    expect(elevation(lightTheme, 'md')).not.toHaveProperty('borderWidth');
    expect(elevation(darkTheme, 'md')).toHaveProperty('borderColor', darkColors.border);
    expect(elevation(darkTheme, 'md')).not.toHaveProperty('boxShadow');
  });

  it('choisit un texte lisible sur une couleur d’avatar', () => {
    expect(readableOn('#0A7E8C')).toBe('#FFFFFF');
    expect(readableOn('#F2B84B')).toBe('#12222B');
    expect(readableOn('#fff')).toBe('#12222B');
    expect(readableOn('pas-une-couleur')).toBe('#FFFFFF');
  });
});

describe('tons', () => {
  it('traduit un ton en couleur du thème', () => {
    expect(textToneColor(lightTheme, 'default')).toBe(lightColors.text);
    expect(textToneColor(darkTheme, 'danger')).toBe(darkColors.danger);
    expect(textToneColor(darkTheme, 'inverse')).toBe(darkColors.onMedia);
    expect(tonePalette(lightTheme, 'private')).toMatchObject({ fg: lightColors.private, soft: lightColors.privateSoft });
    expect(tonePalette(darkTheme, 'neutral').soft).toBe(darkColors.surfaceAlt);
  });
});

describe('initialsOf', () => {
  it('prend la première lettre du prénom et du nom', () => {
    expect(initialsOf('Marie Dupont')).toBe('MD');
    expect(initialsOf('  jean-luc   de la fontaine ')).toBe('JF');
    expect(initialsOf('Léa')).toBe('L');
    expect(initialsOf('')).toBe('?');
  });
});

describe('a11yState', () => {
  it('fournit l’état pour le téléphone et pour le navigateur', () => {
    expect(a11yState({ checked: true, disabled: false })).toEqual({
      accessibilityState: { checked: true, disabled: false },
      'aria-checked': true,
      'aria-disabled': false,
    });
    expect(a11yState({})).toEqual({ accessibilityState: {} });
  });
});
