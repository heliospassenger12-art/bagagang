import type { ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';

import type { GuideStepState } from '@/domain/montage';
import { t, type TKey } from '@/i18n';
import { Icon, Text, tonePalette, useTheme, type Tone } from '@/ui';

export interface MontageGuideStepProps {
  /** Numéro affiché dans la pastille (1, 2, 3). */
  index: number;
  title: string;
  state: GuideStepState;
  /** Dernière étape : pas de trait vers la suivante. */
  last?: boolean;
  children?: ReactNode;
  testID?: string;
}

const STATE_LABELS: Record<GuideStepState, TKey> = {
  todo: 'montage.guide.state.todo',
  current: 'montage.guide.state.current',
  done: 'montage.guide.state.done',
};

const STATE_TONES: Record<GuideStepState, Tone> = {
  todo: 'neutral',
  current: 'primary',
  done: 'success',
};

const BUBBLE = 30;

/**
 * Une étape du guide « Monter dans CapCut » : pastille numérotée (cochée quand c'est fait), titre,
 * état écrit en toutes lettres, puis le contenu de l'étape. Un trait relie l'étape à la suivante.
 */
export function MontageGuideStep({ index, title, state, last = false, children, testID }: MontageGuideStepProps) {
  const theme = useTheme();
  const { colors, spacing } = theme;
  const palette = tonePalette(theme, STATE_TONES[state]);
  const stateLabel = t(STATE_LABELS[state]);
  const active = state !== 'todo';

  return (
    <View style={[styles.row, { gap: spacing.md }]} testID={testID}>
      <View style={styles.rail}>
        <View
          style={[
            styles.bubble,
            active
              ? { backgroundColor: palette.solid, borderColor: palette.solid }
              : { backgroundColor: colors.surface, borderColor: colors.border },
          ]}>
          {state === 'done' ? (
            <Icon name="checkmark" size={18} color={palette.onSolid} />
          ) : (
            <Text
              variant="subhead"
              weight="bold"
              maxFontSizeMultiplier={1.2}
              style={{ color: active ? palette.onSolid : colors.textSecondary }}>
              {index}
            </Text>
          )}
        </View>
        {last ? null : <View style={[styles.line, { backgroundColor: colors.border, marginTop: spacing.xs }]} />}
      </View>

      <View style={[styles.body, { gap: spacing.sm, paddingBottom: last ? 0 : spacing.xl }]}>
        <View
          accessible
          accessibilityRole="header"
          accessibilityLabel={t('montage.guide.a11y', { index, title, state: stateLabel })}
          style={styles.heading}>
          <Text variant="headline">{title}</Text>
          <Text
            variant="footnote"
            weight="semibold"
            style={{ color: state === 'todo' ? colors.textTertiary : palette.fg }}
            testID={testID ? `${testID}-state` : undefined}>
            {stateLabel}
          </Text>
        </View>
        {children}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'stretch' },
  rail: { width: BUBBLE, alignItems: 'center' },
  bubble: {
    width: BUBBLE,
    height: BUBBLE,
    borderRadius: BUBBLE / 2,
    borderWidth: 1.5,
    alignItems: 'center',
    justifyContent: 'center',
  },
  line: { flex: 1, width: 2, borderRadius: 1 },
  body: { flex: 1, minWidth: 0 },
  heading: { minHeight: BUBBLE, justifyContent: 'center' },
});
