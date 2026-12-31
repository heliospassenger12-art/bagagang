import { a11yState } from './a11y';
import { initialsOf } from './initials';
import { contrastDarkTheme, contrastLightTheme, darkColors, darkTheme, elevation, lightColors, lightTheme, readableOn, spacing, typography } from './theme';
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
    expect(textToneColor(darkTheme, 'danger')).toBe(darkColors.dangerInk);
    expect(textToneColor(darkTheme, 'inverse')).toBe(darkColors.onMedia);
    expect(tonePalette(lightTheme, 'private')).toMatchObject({ fg: lightColors.privateInk, soft: lightColors.privateSoft });
    expect(tonePalette(darkTheme, 'neutral').soft).toBe(darkColors.surfaceAlt);
  });
});

describe('lisible par tout le monde', () => {
  const light = (hex: string) => {
    const [r, g, b] = [1, 3, 5].map((at) => parseInt(hex.slice(at, at + 2), 16) / 255).map((c) => (c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4));
    return 0.2126 * r! + 0.7152 * g! + 0.0722 * b!;
  };
  const ratio = (one: string, two: string) => {
    const [high, low] = [light(one), light(two)].sort((x, y) => y - x);
    return (high! + 0.05) / (low! + 0.05);
  };
  const TONES = ['neutral', 'primary', 'success', 'warning', 'danger', 'private'] as const;

  it('un texte de couleur se lit sur une carte, sur la page et sur son fond doux (4,5 pour 1)', () => {
    for (const theme of [lightTheme, darkTheme, contrastLightTheme, contrastDarkTheme]) {
      const { surface, background, primarySoft, accentSoft, accentInk, textTertiary } = theme.colors;
      expect(ratio(accentInk, accentSoft)).toBeGreaterThanOrEqual(4.5);
      expect(ratio(textTertiary, primarySoft)).toBeGreaterThanOrEqual(4.5);
      for (const tone of ['default', 'secondary', 'tertiary', 'primary', 'accent', 'success', 'warning', 'danger'] as const)
        for (const paper of [surface, background]) expect([theme.scheme, tone, ratio(textToneColor(theme, tone), paper) >= 4.5]).toEqual([theme.scheme, tone, true]);
      for (const tone of TONES) {
        const { fg, soft } = tonePalette(theme, tone);
        expect([theme.scheme, tone, ratio(fg, soft) >= 4.5]).toEqual([theme.scheme, tone, true]);
      }
    }
  });

  it('« Plus de contraste » rend aussi les boutons pleins et les bords plus nets', () => {
    for (const { colors } of [contrastLightTheme, contrastDarkTheme]) {
      for (const [ink, paper] of [[colors.onAccent, colors.accent], [colors.onPrimary, colors.primary], [colors.onDanger, colors.danger]] as const) expect(ratio(ink, paper)).toBeGreaterThanOrEqual(4.5);
      expect(ratio(colors.textSecondary, colors.surface)).toBeGreaterThanOrEqual(7);
      expect(ratio(colors.border, colors.surface)).toBeGreaterThanOrEqual(3);
    }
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
