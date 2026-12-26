import { ScrollView, StyleSheet, View } from 'react-native';

import { branchesOf, linesHere, type LiveLine, type LivePlan, type LiveStop } from '@/domain/liveTransit';
import { t, tn } from '@/i18n';
import { Button, Chip, Icon, IconButton, PressableScale, Text, useTheme } from '@/ui';

import { LineBadge } from './LineBadge';
import { endsLabel, lineTitle } from './liveDisplay';
import { LivePanel } from './LivePanel';
import { StopStrip } from './StopStrip';

interface PlanLineCardProps {
  plan: LivePlan;
  line: LiveLine;
  /** La direction montrée, parmi `branchesOf(line)`. */
  branch: number;
  stop: LiveStop | null;
  onBranch: (branch: number) => void;
  onStop: (index: number) => void;
  /** Une correspondance à l'arrêt choisi. */
  onLine: (line: LiveLine) => void;
  onGo: (stop: LiveStop) => void;
  onClose: () => void;
}

/** La ligne choisie, d'un bout à l'autre : ses arrêts et leurs correspondances. */
export function PlanLineCard({ plan, line, branch, stop, onBranch, onStop, onLine, onGo, onClose }: PlanLineCardProps) {
  const { spacing } = useTheme();
  const ways = branchesOf(line);
  const way = ways[branch] ?? ways[0];
  const changes = stop ? linesHere(plan, stop.index).filter((one) => one !== line) : [];
  // Une boucle repasse par son premier arrêt : il ne compte qu'une fois.
  const count = way.stops.length > 1 ? tn('linePlan.stops', new Set(way.stops).size) : t('linePlan.noStops');
  const ends = endsLabel(plan, way);
  return (
    <LivePanel
      onClose={onClose}
      testID="plan-line"
      head={
        <>
          <LineBadge line={line} size="lg" />
          <View style={styles.flex}>
            <Text variant="headline" numberOfLines={2} testID="plan-line-ends">
              {line.title || ends || lineTitle(plan, line)}
            </Text>
            <Text variant="footnote" tone="secondary" numberOfLines={1}>
              {`${line.title && ends ? ends : t(`live.kind.${line.kind}`)} · ${count}`}
            </Text>
          </View>
        </>
      }>
      {line.partial ? (
        <View style={[styles.row, { gap: spacing.xs }]} testID="plan-line-partial">
          <Icon name="alert-circle-outline" size={16} tone="secondary" />
          <Text variant="footnote" tone="secondary" style={styles.flex}>
            {t('linePlan.partial')}
          </Text>
        </View>
      ) : null}
      {ways.length > 1 ? (
        <ScrollView horizontal showsHorizontalScrollIndicator={false} style={[styles.still, { marginHorizontal: -spacing.md }]} contentContainerStyle={{ gap: spacing.xs, paddingHorizontal: spacing.md }}>
          {ways.map((one, i) => (
            <Chip key={one.id} label={endsLabel(plan, one) || lineTitle(plan, line)} selected={one === way} onPress={() => onBranch(i)} testID={`plan-branch-${i}`} />
          ))}
        </ScrollView>
      ) : null}
      {way.stops.length > 1 ? <StopStrip key={way.id} plan={plan} line={line} way={way} chosen={stop?.index ?? null} onStop={onStop} /> : null}
      {stop ? (
        <View style={[styles.row, { gap: spacing.sm }]}>
          <Icon name="location" size={18} tone="accent" />
          <Text variant="subhead" weight="semibold" numberOfLines={1} style={styles.flex} testID="plan-line-stop">
            {stop.name}
          </Text>
          {changes.length > 0 ? (
            <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.changes} contentContainerStyle={{ gap: spacing.xs, alignItems: 'center' }}>
              {changes.map((one) => (
                <PressableScale key={one.id} onPress={() => onLine(one)} haptic="selection" hitSlop={9} accessibilityRole="button" accessibilityLabel={t('linePlan.lineA11y', { name: lineTitle(plan, one) })} testID={`plan-change-${one.id}`}>
                  <LineBadge line={one} size="sm" />
                </PressableScale>
              ))}
            </ScrollView>
          ) : null}
          {changes.length > 0 ? (
            <IconButton icon="walk" size="sm" tone="primary" onPress={() => onGo(stop)} accessibilityLabel={t('linePlan.goThere')} testID="plan-go" />
          ) : (
            <Button title={t('linePlan.go')} icon="walk" size="sm" variant="tonal" onPress={() => onGo(stop)} accessibilityLabel={t('linePlan.goThere')} testID="plan-go" />
          )}
        </View>
      ) : null}
    </LivePanel>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  still: { flexGrow: 0 },
  row: { flexDirection: 'row', alignItems: 'center' },
  changes: { flexGrow: 0, flexShrink: 1, maxWidth: 150 },
});
