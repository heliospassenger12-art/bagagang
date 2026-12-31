/**
 * « Tons » : des noms simples (primary, danger…) traduits en couleurs du thème.
 * Les composants reçoivent un ton plutôt qu'une couleur, ce qui garantit
 * qu'ils restent corrects en clair comme en sombre.
 */
import type { Theme } from './theme';

/** Tons de texte et d'icône. `inverse` = texte clair posé sur une photo ou un voile sombre. */
export type TextTone =
  | 'default'
  | 'secondary'
  | 'tertiary'
  | 'primary'
  | 'accent'
  | 'danger'
  | 'success'
  | 'warning'
  | 'onPrimary'
  | 'onAccent'
  | 'inverse';

export function textToneColor(theme: Theme, tone: TextTone): string {
  const { colors } = theme;
  switch (tone) {
    case 'secondary':
      return colors.textSecondary;
    case 'tertiary':
      return colors.textTertiary;
    case 'primary':
      return colors.primaryInk;
    case 'accent':
      return colors.accentInk;
    case 'danger':
      return colors.dangerInk;
    case 'success':
      return colors.successInk;
    case 'warning':
      return colors.warningInk;
    case 'onPrimary':
      return colors.onPrimary;
    case 'onAccent':
      return colors.onAccent;
    case 'inverse':
      return colors.onMedia;
    default:
      return colors.text;
  }
}

/** Tons des pastilles, badges et barres. */
export type Tone = 'neutral' | 'primary' | 'accent' | 'success' | 'warning' | 'danger' | 'private';

export interface TonePalette {
  /** Texte / icône sur le fond doux. */
  fg: string;
  /** Fond doux. */
  soft: string;
  /** Fond plein. */
  solid: string;
  /** Texte sur le fond plein. */
  onSolid: string;
}

export function tonePalette(theme: Theme, tone: Tone): TonePalette {
  const { colors } = theme;
  switch (tone) {
    case 'primary':
      return { fg: colors.primaryInk, soft: colors.primarySoft, solid: colors.primary, onSolid: colors.onPrimary };
    case 'accent':
      return { fg: colors.accentInk, soft: colors.accentSoft, solid: colors.accent, onSolid: colors.onAccent };
    case 'success':
      return { fg: colors.successInk, soft: colors.successSoft, solid: colors.success, onSolid: colors.onSuccess };
    case 'warning':
      return { fg: colors.warningInk, soft: colors.warningSoft, solid: colors.warning, onSolid: colors.onWarning };
    case 'danger':
      return { fg: colors.dangerInk, soft: colors.dangerSoft, solid: colors.danger, onSolid: colors.onDanger };
    case 'private':
      return { fg: colors.privateInk, soft: colors.privateSoft, solid: colors.private, onSolid: colors.onPrimary };
    default:
      return {
        fg: colors.textSecondary,
        soft: colors.surfaceAlt,
        solid: colors.inverseSurface,
        onSolid: colors.onInverseSurface,
      };
  }
}
