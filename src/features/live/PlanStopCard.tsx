import { ScrollView, StyleSheet, View } from 'react-native';

import { branchesOf, linesHere, samePlace, type LiveLine, type LivePlan, type LiveStop } from '@/domain/liveTransit';
import { t, tn } from '@/i18n';
import { Button, Icon, PressableScale, Text, useTheme } from '@/ui';

import { LineBadge } from './LineBadge';
import { endsLabel, lineTitle } from './liveDisplay';
import { LivePanel } from './LivePanel';

interface PlanStopCardProps {
  plan: LivePlan;
  stop: LiveStop;
  /** Hauteur que la liste peut prendre avant de défiler. */
  maxHeight: number;
  onLine: (line: LiveLine) => void;
  onGo: (stop: LiveStop) => void;
  onClose: () => void;
}

/** Un arrêt : les lignes qui y passent, et où elles vont. */
export function PlanStopCard({ plan, stop, maxHeight, onLine, onGo, onClose }: PlanStopCardProps) {
  const { colors, radius, spacing } = useTheme();
  const lines = linesHere(plan, stop.index);
  const place = samePlace(plan, stop.index);
  return (
    <LivePanel
      onClose={onClose}
      testID="plan-stop"
      head={
        <>
          <View style={[styles.sign, { backgroundColor: colors.primarySoft }]}>
            <Icon name="location" size={20} tone="primary" />
          </View>
          <View style={styles.flex}>
            <Text variant="headline" numberOfLines={2} testID="plan-stop-name">
              {stop.name}
            </Text>
            <Text variant="footnote" tone="secondary">
              {tn('linePlan.linesHere', lines.length)}
            </Text>
          </View>
          <Button title={t('linePlan.go')} icon="walk" size="sm" variant="tonal" onPress={() => onGo(stop)} accessibilityLabel={t('linePlan.goThere')} testID="plan-go" />
        </>
      }>
      <ScrollView style={{ maxHeight }} contentContainerStyle={{ gap: spacing.xs }} showsVerticalScrollIndicator={false}>
        {lines.map((line) => {
          const ways = branchesOf(line);
          const way = ways.find(({ stops }) => place.some((index) => stops.includes(index))) ?? ways[0];
          return (
            <PressableScale
              key={line.id}
              onPress={() => onLine(line)}
              haptic="selection"
              accessibilityRole="button"
              accessibilityLabel={t('linePlan.lineA11y', { name: `${lineTitle(plan, line)}, ${endsLabel(plan, way)}` })}
              style={[styles.row, { gap: spacing.md, borderRadius: radius.lg, backgroundColor: colors.surfaceAlt, paddingHorizontal: spacing.sm }]}
              testID={`plan-stop-line-${line.id}`}>
              <LineBadge line={line} />
              <Text variant="footnote" weight="medium" numberOfLines={2} style={styles.flex}>
                {endsLabel(plan, way) || lineTitle(plan, line)}
              </Text>
              <Icon name="chevron-forward" size={18} tone="tertiary" />
            </PressableScale>
          );
        })}
      </ScrollView>
    </LivePanel>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  row: { flexDirection: 'row', alignItems: 'center', minHeight: 48 },
  sign: { width: 40, height: 40, borderRadius: 13, alignItems: 'center', justifyContent: 'center' },
});
