import { StyleSheet, View } from 'react-native';

import { t } from '@/i18n';
import { Button, elevation, Text, useTheme } from '@/ui';

import { LiveDot } from './LiveDot';

interface LiveStatusProps {
  /** « Bordeaux en direct », « Lyon ». */
  title: string;
  /** Ce qu'on en sait à l'instant : « 52 en route · TBM », « Pas de connexion »… */
  status: string;
  /** Le point du direct, qui bat tant que les positions arrivent. Absent : pas de direct dans cette ville. */
  live?: boolean;
  /** Absent tant que le plan des lignes n'est pas arrivé. */
  onLines?: () => void;
}

/** En haut de la carte : la ville, ce qu'on y voit, et le bouton des lignes. */
export function LiveStatus({ title, status, live, onLines }: LiveStatusProps) {
  const theme = useTheme();
  const { colors, radius, spacing } = theme;
  return (
    <View style={[styles.pill, elevation(theme, 'md'), { gap: spacing.sm, backgroundColor: colors.surface, borderRadius: radius.xl, paddingLeft: spacing.lg, paddingRight: spacing.sm }]} testID="live-status">
      <View style={styles.flex} accessible accessibilityRole="header" accessibilityLabel={`${title}. ${status}`}>
        <Text variant="headline" numberOfLines={1} maxFontSizeMultiplier={1.3}>
          {title}
        </Text>
        <View style={styles.row}>
          {live === undefined ? null : <LiveDot beating={live} />}
          <Text variant="caption" weight="medium" tone={live ? 'success' : 'secondary'} numberOfLines={1} maxFontSizeMultiplier={1.3} style={styles.flex} testID="live-status-text">
            {status}
          </Text>
        </View>
      </View>
      {onLines ? <Button title={t('live.lines')} icon="git-branch-outline" size="sm" variant="tonal" onPress={onLines} testID="live-lines-open" /> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  pill: { flex: 1, minHeight: 48, flexDirection: 'row', alignItems: 'center', paddingVertical: 5 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  flex: { flex: 1 },
});
