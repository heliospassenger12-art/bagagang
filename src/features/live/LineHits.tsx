import { StyleSheet, View } from 'react-native';

import type { LiveLine, LivePlan } from '@/domain/liveTransit';
import type { TransitHits } from '@/domain/transitSearch';
import { t, tn } from '@/i18n';
import { PressableScale, Text, useTheme } from '@/ui';

import { LineBadge } from './LineBadge';
import { lineRoute, lineTitle } from './liveDisplay';

/** Un arrêt montre ses premières lignes ; sa fiche les a toutes. */
const MOST_BADGES = 7;

interface LineHitsProps {
  plan: LivePlan;
  hits: TransitHits;
  /** Combien de véhicules roulent sur chaque ligne ; `null` : ville sans direct. */
  running: ReadonlyMap<LiveLine, number> | null;
  onPick: (line: LiveLine) => void;
  onStop: (index: number) => void;
}

/** Ce que la recherche a trouvé : des lignes, et des arrêts avec ce qui y passe. */
export function LineHits({ plan, hits, running, onPick, onStop }: LineHitsProps) {
  const { spacing } = useTheme();
  if (hits.lines.length === 0 && hits.stops.length === 0) {
    return (
      <Text variant="subhead" tone="secondary" accessibilityLiveRegion="polite" testID="live-search-none">
        {t(running ? 'live.searchNone' : 'linePlan.searchNone')}
      </Text>
    );
  }

  const more = (
    <Text variant="footnote" tone="secondary" style={{ paddingTop: spacing.xs }}>
      {t('live.searchMore')}
    </Text>
  );
  const lines = hits.lines.length > 0 && (
    <View key="lines">
      <Text variant="headline" accessibilityRole="header">
        {t('live.searchLines')}
      </Text>
      {hits.lines.map(({ line, to }) => {
        const route = to ? t('live.searchTo', { name: to }) : lineRoute(plan, line);
        const count = running && tn('live.running', running.get(line) ?? 0);
        return (
          <PressableScale
            key={line.id}
            onPress={() => onPick(line)}
            haptic="selection"
            accessibilityRole="button"
            accessibilityLabel={[lineTitle(plan, line), route, count].filter(Boolean).join(', ')}
            style={[styles.row, { gap: spacing.md, paddingVertical: spacing.xs }]}
            testID={`live-hit-line-${line.id}`}>
            <View style={styles.badge}>
              <LineBadge line={line} />
            </View>
            <View style={styles.flex}>
              <Text variant="callout" weight="medium" numberOfLines={2}>
                {route}
              </Text>
              {running?.has(line) ? (
                <Text variant="caption" weight="medium" tone="success">
                  {count}
                </Text>
              ) : null}
            </View>
          </PressableScale>
        );
      })}
      {hits.moreLines ? more : null}
    </View>
  );
  const stops = hits.stops.length > 0 && (
    <View key="stops">
      <Text variant="headline" accessibilityRole="header">
        {t('live.searchStops')}
      </Text>
      {hits.stops.map(({ stop, lines: here }) => (
        <PressableScale
          key={stop.index}
          onPress={() => onStop(stop.index)}
          haptic="selection"
          accessibilityRole="button"
          accessibilityLabel={t('linePlan.stopA11y', { name: stop.name })}
          style={[styles.stop, { gap: spacing.xs, paddingVertical: spacing.sm }]}
          testID={`live-hit-stop-${stop.index}`}>
          <Text variant="callout" weight="medium" numberOfLines={2}>
            {stop.name}
          </Text>
          <View style={[styles.lines, { gap: spacing.xs }]}>
            {here.slice(0, MOST_BADGES).map((line) => (
              <LineBadge key={line.id} line={line} size="xs" />
            ))}
            {here.length > MOST_BADGES ? (
              <Text variant="caption" tone="secondary">
                +{here.length - MOST_BADGES}
              </Text>
            ) : null}
          </View>
        </PressableScale>
      ))}
      {hits.moreStops ? more : null}
    </View>
  );

  return <View style={{ gap: spacing.lg, paddingBottom: spacing.lg }}>{hits.stopsFirst ? [stops, lines] : [lines, stops]}</View>;
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  row: { flexDirection: 'row', alignItems: 'center', minHeight: 52 },
  badge: { minWidth: 58, alignItems: 'flex-start' },
  stop: { minHeight: 52, justifyContent: 'center' },
  lines: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center' },
});
