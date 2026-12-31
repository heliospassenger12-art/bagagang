import { Text as RNText, type TextProps as RNTextProps } from 'react-native';

import { brand } from './brand';
import { useBrandFont } from './BrandText';
import { glued } from './glued';
import type { FontWeight, TypographyVariant } from './theme';
import { useTheme } from './ThemeProvider';
import { textToneColor, type TextTone } from './tones';

export type TextVariant = TypographyVariant;
export type TextWeight = 'regular' | 'medium' | 'semibold' | 'bold';

const WEIGHTS: Record<TextWeight, FontWeight> = {
  regular: '400',
  medium: '500',
  semibold: '600',
  bold: '700',
};

export interface TextProps extends RNTextProps {
  /** Taille et graisse prédéfinies (par défaut `body`). */
  variant?: TextVariant;
  /** Couleur prise dans le thème (par défaut `default`). */
  tone?: TextTone;
  /** Force une graisse différente de celle de la variante. */
  weight?: TextWeight;
  align?: 'left' | 'center' | 'right';
  /** Texte barré (élément effectué). */
  strike?: boolean;
}

/**
 * Texte de l'app. Remplace le `Text` de React Native pour que tailles et
 * couleurs viennent toujours du thème. La taille suit le réglage
 * « Taille du texte » du téléphone.
 */
export function Text(props: TextProps) {
  return props.variant === 'largeTitle' || props.variant === 'title' || props.variant === 'title2' ? <TitleText {...props} /> : <PlainText {...props} />;
}

/** Les titres portent la police ronde du logo, comme `BrandTitle`. */
function TitleText({ style, weight, ...props }: TextProps) {
  const loaded = useBrandFont();
  return <PlainText {...props} weight={loaded ? 'regular' : weight} style={[loaded ? BRAND : null, style]} />;
}

const BRAND = { fontFamily: brand.fontFamily, letterSpacing: 0 } as const;

function PlainText({ variant = 'body', tone = 'default', weight, align, strike, style, children, ...rest }: TextProps) {
  const theme = useTheme();
  return (
    <RNText
      {...rest}
      style={[
        theme.typography[variant],
        { color: textToneColor(theme, tone) },
        weight ? { fontWeight: WEIGHTS[weight] } : null,
        // Un nom écrit en arabe ou en hébreu garde son sens de lecture, mais reste rangé à gauche comme le reste de la page.
        { textAlign: align ?? 'left' },
        strike ? { textDecorationLine: 'line-through' } : null,
        style,
      ]}>
      {glued(children)}
    </RNText>
  );
}
