import { StyleSheet, useWindowDimensions, View } from 'react-native';

import { t } from '@/i18n';
import { Button, elevation, Text, useTheme } from '@/ui';

import { LiveDot } from './LiveDot';

/** Plus grand, le texte ne tiendrait plus dans la barre. */
const MOST_SCALE = 1.3;

interface LiveStatusProps {
  city: string;
  /** « Bordeaux en direct ». Absent : la ville toute seule. */
  title?: string;
  /** Ce qu'on en sait à l'instant : « 52 en route · TBM », « Pas de connexion »… */
  status: string;
  /** Le point du direct, qui bat tant que les positions arrivent. Absent : pas de direct dans cette ville. */
  live?: boolean;
  /** Absent tant que le plan des lignes n'est pas arrivé. */
  onLines?: () => void;
}

/** En haut de la carte : la ville, ce qu'on y voit, et le bouton des lignes. */
export function LiveStatus({ city, title = city, status, live, onLines }: LiveStatusProps) {
  const theme = useTheme();
  const { colors, radius, spacing, typography } = theme;
  const { fontScale } = useWindowDimensions();
  const [name, rest] = title.startsWith(`${city} `) ? [city, title.slice(city.length + 1)] : [title, null];
  return (
    <View style={[styles.pill, elevation(theme, 'md'), { gap: spacing.sm, backgroundColor: colors.surface, borderRadius: radius.xl, paddingLeft: spacing.lg, paddingRight: spacing.sm }]} testID="live-status">
      <View style={styles.flex} accessible accessibilityRole="header" accessibilityLabel={`${title}. ${status}`}>
        {/* Un nom long (« Saint-Pierre ») reste entier : la suite passe à la ligne, où on ne la voit pas. */}
        <View style={[styles.title, { height: typography.headline.lineHeight * Math.min(fontScale, MOST_SCALE) }]}>
          {[name, rest].map((words) =>
            words === null ? null : (
              <Text key={words} variant="headline" numberOfLines={1} maxFontSizeMultiplier={MOST_SCALE}>
                {words}
              </Text>
            ),
          )}
        </View>
        <View style={styles.row}>
          {live === undefined ? null : <LiveDot beating={live} />}
          <Text variant="caption" weight="medium" tone={live ? 'success' : 'secondary'} numberOfLines={1} maxFontSizeMultiplier={MOST_SCALE} style={styles.flex} testID="live-status-text">
            {status}
          </Text>
        </View>
      </View>
      {onLines ? <Button title={t('live.lines')} accessibilityLabel={t('live.searchA11y')} icon="search" size="sm" variant="tonal" onPress={onLines} testID="live-lines-open" /> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  pill: { flex: 1, minHeight: 48, flexDirection: 'row', alignItems: 'center', paddingVertical: 5 },
  title: { flexDirection: 'row', flexWrap: 'wrap', columnGap: 5, overflow: 'hidden' },
  row: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  flex: { flex: 1 },
});
