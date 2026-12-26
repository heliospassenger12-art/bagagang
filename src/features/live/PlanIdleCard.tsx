import { ScrollView, StyleSheet, View } from 'react-native';

import { formatDistance } from '@/domain/itinerary';
import type { LiveLine, LivePlan, LiveStop } from '@/domain/liveTransit';
import { t } from '@/i18n';
import { Icon, InfoButton, PressableScale, Text, useTheme } from '@/ui';

import { LineBadge } from './LineBadge';
import { lineTitle } from './liveDisplay';
import { LivePanel } from './LivePanel';

interface PlanIdleCardProps {
  plan: LivePlan | null;
  lines: readonly LiveLine[];
  /** Les arrêts proches du logement ou de moi, quand on sait d'où compter : ils passent avant les lignes. */
  near: { place: string; stops: readonly { stop: LiveStop; metres: number }[] } | null;
  info: { title: string; lines: readonly string[] };
  onLine: (line: LiveLine) => void;
  onStop: (index: number) => void;
}

/** Rien n'est choisi : quoi toucher, et UNE rangée, les arrêts proches ou les lignes de la ville. */
export function PlanIdleCard({ plan, lines, near, info, onLine, onStop }: PlanIdleCardProps) {
  const { colors, radius, spacing } = useTheme();
  const row = { style: [styles.still, { marginHorizontal: -spacing.md }], contentContainerStyle: { gap: spacing.sm, paddingHorizontal: spacing.md } };
  return (
    <LivePanel
      testID="plan-idle"
      head={
        <>
          <Icon name="hand-left-outline" size={18} tone="primary" />
          <Text variant="subhead" weight="medium" style={styles.flex} numberOfLines={2}>
            {t('linePlan.hint')}
          </Text>
          <InfoButton title={info.title} lines={info.lines} testID="plan-info" />
        </>
      }>
      {near && near.stops.length > 0 ? (
        <View style={{ gap: spacing.xs }}>
          <Text variant="caption" tone="secondary" weight="semibold" accessibilityRole="header">
            {near.place}
          </Text>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} {...row}>
            {near.stops.map(({ stop, metres }) => (
              <PressableScale
                key={stop.index}
                onPress={() => onStop(stop.index)}
                haptic="selection"
                accessibilityRole="button"
                accessibilityLabel={t('live.stopA11y', { name: stop.name, distance: formatDistance(metres) })}
                style={[styles.chip, { gap: spacing.xs, borderRadius: radius.pill, backgroundColor: colors.surfaceAlt, paddingHorizontal: spacing.md }]}
                testID={`live-near-${stop.index}`}>
                <Icon name="location" size={15} tone="primary" />
                <Text variant="footnote" weight="semibold" numberOfLines={1}>
                  {stop.name}
                </Text>
                <Text variant="footnote" tone="secondary">
                  {formatDistance(metres)}
                </Text>
              </PressableScale>
            ))}
          </ScrollView>
        </View>
      ) : plan && lines.length > 0 ? (
        <ScrollView horizontal showsHorizontalScrollIndicator={false} {...row}>
          {lines.map((line) => (
            <PressableScale key={line.id} onPress={() => onLine(line)} haptic="selection" hitSlop={5} accessibilityRole="button" accessibilityLabel={t('linePlan.lineA11y', { name: lineTitle(plan, line) })} testID={`plan-line-${line.id}`}>
              <LineBadge line={line} />
            </PressableScale>
          ))}
        </ScrollView>
      ) : null}
    </LivePanel>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  still: { flexGrow: 0 },
  chip: { flexDirection: 'row', alignItems: 'center', height: 44 },
});
