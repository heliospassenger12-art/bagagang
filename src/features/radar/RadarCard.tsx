import { StyleSheet, View, type LayoutChangeEvent } from 'react-native';

import { VEHICLE_ICONS } from '@/features/journey/journeyDisplay';
import { TripLine } from '@/features/journey/TripLine';
import { t, type TKey } from '@/i18n';
import { Button, Icon, IconButton, InfoButton, PressableScale, Text, useTheme, type IconName, type TextTone } from '@/ui';

import type { Radar, RadarTint } from './radar';

interface RadarCardProps {
  radar: Radar;
  icon: IconName;
  /** Couleur de son chemin sur la carte. */
  color: string;
  /** À bord : la carte l'accompagne, dans son ciel. */
  aboard: boolean;
  /** Le ciel autour de lui, s'il est connu. */
  sky: { icon: IconName; label: TKey } | null;
  /** S'approcher, pour voir ceux que l'on ne montre pas encore. */
  onCloser: () => void;
  onBoard: () => void;
  onLeave: () => void;
  onLayout: (event: LayoutChangeEvent) => void;
}

function Fact({ icon, label, tone = 'secondary' }: { icon: IconName; label: string; tone?: TextTone }) {
  return (
    <View style={styles.fact}>
      <Icon name={icon} size={16} tone={tone} />
      <Text variant="footnote" weight="medium" tone={tone}>
        {label}
      </Text>
    </View>
  );
}

/** Une couleur de la carte ; « + » : à voir de plus près. */
function Tint({ label, color, closer, onCloser }: RadarTint & { onCloser: () => void }) {
  if (closer) {
    return (
      <PressableScale onPress={onCloser} hitSlop={14} style={styles.fact} accessibilityRole="button" accessibilityLabel={t('radar.closer', { name: label })} testID="radar-closer">
        <Icon name="add-circle" size={14} tone="primary" />
        <Text variant="footnote" weight="semibold" tone="primary">
          {label}
        </Text>
      </PressableScale>
    );
  }
  return (
    <View style={styles.fact}>
      <View style={[styles.tint, { backgroundColor: color }]} />
      <Text variant="footnote" tone="secondary">
        {label}
      </Text>
    </View>
  );
}

/** Fiche du bas, quand le globe montre ce qui roule : combien il y en a, ou le véhicule touché. */
export function RadarCard({ radar, icon, color, aboard, sky, onCloser, onBoard, onLeave, onLayout }: RadarCardProps) {
  const { colors, radius, spacing } = useTheme();
  const frame = [
    styles.card,
    { backgroundColor: colors.surface, borderRadius: radius.lg, borderColor: colors.border, padding: spacing.md, gap: spacing.sm, shadowColor: colors.text },
  ];
  const info = <InfoButton title={radar.infoTitle} lines={radar.info} testID="radar-info" />;

  if (!radar.chosen) {
    return (
      <View style={frame} onLayout={onLayout} testID="radar-card">
        <View style={[styles.row, { gap: spacing.sm }]}>
          <Icon name={icon} size={20} color={colors.primary} />
          <View style={styles.flex} accessibilityLiveRegion="polite">
            <Text variant="subhead" weight="semibold" testID="radar-headline">
              {radar.headline}
            </Text>
            {radar.caption ? (
              <Text variant="footnote" tone="secondary" testID="radar-caption">
                {radar.caption}
              </Text>
            ) : null}
            {radar.legend.length > 0 ? (
              <View style={[styles.facts, { columnGap: spacing.md }]} testID="radar-legend">
                {radar.legend.map((tint) => (
                  <Tint key={tint.label} {...tint} onCloser={onCloser} />
                ))}
              </View>
            ) : null}
          </View>
          {info}
        </View>
      </View>
    );
  }

  const { kind, track, facts } = radar.chosen;
  const { title, status, from, to, share, late, note } = facts;
  return (
    <View style={frame} onLayout={onLayout} testID="radar-chosen">
      <View style={[styles.row, { gap: spacing.sm }]}>
        <View
          style={styles.flex}
          accessible
          accessibilityRole="header"
          accessibilityLabel={t('radar.a11y', { title, status, from: from.name, departure: from.time, to: to.name, arrival: to.time })}>
          <Text variant="headline" numberOfLines={1} testID="radar-title">
            {title}
          </Text>
          <Text variant="subhead" weight="medium" tone="secondary" numberOfLines={2} testID="radar-status">
            {status}
          </Text>
        </View>
        {aboard ? null : <IconButton icon="close" size="sm" onPress={() => radar.choose(null)} accessibilityLabel={t('radar.close')} testID="radar-close" />}
      </View>
      <TripLine from={from} to={to} share={share} late={late} icon={VEHICLE_ICONS[kind]} color={color} />
      <View style={[styles.row, { gap: spacing.sm }]}>
        <View style={[styles.flex, { gap: 2 }]}>
          <View style={[styles.facts, { columnGap: spacing.lg }]}>
            {facts.facts.map((fact) => (
              <Fact key={fact.label} {...fact} />
            ))}
            {sky ? <Fact icon={sky.icon} label={t(sky.label)} /> : null}
          </View>
          <Text variant="caption" tone="secondary">
            {note}
          </Text>
        </View>
        {info}
      </View>
      {aboard ? (
        <Button title={t('radar.leave')} icon="exit-outline" size="sm" variant="secondary" onPress={onLeave} testID="radar-leave" />
      ) : track ? (
        <Button title={t('radar.board')} icon={VEHICLE_ICONS[kind]} size="sm" onPress={onBoard} testID="radar-board" />
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    borderWidth: StyleSheet.hairlineWidth,
    shadowOpacity: 0.12,
    shadowRadius: 10,
    shadowOffset: { width: 0, height: 4 },
    elevation: 4,
  },
  row: { flexDirection: 'row', alignItems: 'center' },
  flex: { flex: 1, minWidth: 0 },
  facts: { flexDirection: 'row', flexWrap: 'wrap', rowGap: 2 },
  fact: { flexDirection: 'row', alignItems: 'center', gap: 5 },
  tint: { width: 10, height: 10, borderRadius: 5 },
});
