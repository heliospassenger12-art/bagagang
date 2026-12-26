import { useMemo, useState } from 'react';
import { StyleSheet, View } from 'react-native';

import type { LiveLine, LivePlan, LiveVehicle } from '@/domain/liveTransit';
import { t, tn } from '@/i18n';
import { Icon, PressableScale, Sheet, Text, useTheme } from '@/ui';

import { LineBadge } from './LineBadge';
import { lineGroups, lineTitle } from './liveDisplay';

interface LinesSheetProps {
  visible: boolean;
  plan: LivePlan;
  /** Les véhicules en route, ceux que la carte montre. Absent : ville sans direct, toutes les lignes se valent. */
  vehicles?: readonly LiveVehicle[];
  onPick: (line: LiveLine) => void;
  onClose: () => void;
}

/** Les lignes du réseau. En direct : d'abord celles où quelque chose roule ; les autres se déplient. */
export function LinesSheet({ visible, plan, vehicles, onPick, onClose }: LinesSheetProps) {
  const { colors, radius, spacing } = useTheme();
  const [open, setOpen] = useState(false);
  const running = useMemo(() => {
    if (!vehicles) return null;
    const out = new Map<LiveLine, number>();
    for (const { line } of vehicles) if (line) out.set(line, (out.get(line) ?? 0) + 1);
    return out;
  }, [vehicles]);
  const idle = running ? plan.lines.filter((line) => !running.has(line)) : [];
  const all = open || running?.size === 0;

  const badges = (lines: readonly LiveLine[]) => (
    <View style={[styles.grid, { gap: spacing.sm }]}>
      {lines.map((line) => (
        <PressableScale
          key={line.id}
          onPress={() => onPick(line)}
          haptic="selection"
          hitSlop={5}
          accessibilityRole="button"
          accessibilityLabel={running ? t('live.lineA11y', { kind: t(`live.kind.${line.kind}`), name: line.name, count: running.get(line) ?? 0 }) : t('linePlan.lineA11y', { name: lineTitle(plan, line) })}
          style={line.name ? null : [styles.named, { gap: spacing.sm, backgroundColor: colors.surfaceAlt, borderRadius: radius.md, paddingRight: spacing.md }]}
          testID={`live-line-${line.id}`}>
          <LineBadge line={line} faded={!!running && !running.has(line)} />
          {line.name ? null : (
            <Text variant="footnote" weight="medium" numberOfLines={1} style={styles.shrink}>
              {lineTitle(plan, line)}
            </Text>
          )}
        </PressableScale>
      ))}
    </View>
  );

  return (
    <Sheet visible={visible} onClose={onClose} title={t('live.linesTitle')} scroll testID="live-lines">
      <View style={{ gap: spacing.lg, paddingBottom: spacing.lg }}>
        {lineGroups(plan).map(({ label, lines }) => {
          const shown = running ? lines.filter((line) => running.has(line)) : lines;
          if (shown.length === 0) return null;
          return (
            <View key={label} style={{ gap: spacing.sm }}>
              <Text variant="headline" accessibilityRole="header">
                {label}
              </Text>
              {badges(shown)}
            </View>
          );
        })}
        {idle.length > 0 ? (
          <View style={{ gap: spacing.md }}>
            <PressableScale
              onPress={() => setOpen(!open)}
              accessibilityRole="button"
              accessibilityState={{ expanded: all }}
              accessibilityLabel={tn('live.linesIdle', idle.length)}
              style={[styles.more, { gap: spacing.sm }]}
              testID="live-lines-idle">
              <Text variant="subhead" tone="secondary" style={styles.flex}>
                {tn('live.linesIdle', idle.length)}
              </Text>
              <Icon name={all ? 'chevron-up' : 'chevron-down'} size={18} tone="tertiary" />
            </PressableScale>
            {all ? badges(idle) : null}
          </View>
        ) : null}
      </View>
    </Sheet>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  shrink: { flexShrink: 1 },
  grid: { flexDirection: 'row', flexWrap: 'wrap' },
  named: { flexDirection: 'row', alignItems: 'center', maxWidth: '100%' },
  more: { flexDirection: 'row', alignItems: 'center', minHeight: 44 },
});
