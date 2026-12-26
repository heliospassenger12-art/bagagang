import type { ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';

import type { IconName } from '@/ui';
import { t } from '@/i18n';
import type { WayKind } from '@/services/journeyWays';
import { AvatarStack, elevation, Icon, IconButton, InfoButton, Text, useTheme } from '@/ui';

import { rideLabel, rideStatus, VEHICLE_ICONS } from './journeyDisplay';
import { RideLine } from './RideLine';
import { skyLabel } from './sceneLook';
import type { StageRide } from './stageRide';
import type { RideMoment } from './useJourneys';

interface RideCardProps {
  ride: StageRide;
  /** L'heure montrée (la vraie, ou celle du film). */
  now: number;
  moment: RideMoment;
  /** D'où vient son chemin ; `null` : pas encore connu. */
  way: WayKind | null;
  /** Sous le trajet : d'où vient la position, ou « exemple ». */
  note: string;
  /** Plusieurs véhicules : on passe de l'un à l'autre. */
  onStep?: (by: 1 | -1) => void;
  actions?: ReactNode;
}

/** Une explication pour qui la veut : rien n'est suivi, tout est calculé, chacun choisit. */
function infoLines(way: WayKind | null): string[] {
  const lines = [t('journey.infoChoice'), t('journey.infoPlace'), t('journey.infoShown')];
  if (way) lines.push(t(`journey.infoWay.${way}`));
  return [...lines, t('journey.infoSky'), t('journey.infoEnd'), t('journey.infoCredit')];
}

function Fact({ icon, label }: { icon: IconName; label: string }) {
  return (
    <View style={styles.fact}>
      <Icon name={icon} size={16} tone="secondary" />
      <Text variant="footnote" weight="medium" tone="secondary">
        {label}
      </Text>
    </View>
  );
}

/** La fiche d'un trajet, en bas de la carte : qui, où il en est, et le ciel autour de lui. */
export function RideCard({ ride, now, moment, way, note, onStep, actions }: RideCardProps) {
  const theme = useTheme();
  const { colors, radius, spacing } = theme;
  const { journey, names, people, color } = ride;
  const sky = skyLabel(moment.sun, moment.rising, moment.sky);
  const vehicle = t(`journey.vehicle.${journey.vehicle}`);
  return (
    <View style={[elevation(theme, 'lg'), { backgroundColor: colors.surface, borderRadius: radius.xl, padding: spacing.lg, gap: spacing.md }]} testID="journey-ride">
      <View style={[styles.row, { gap: spacing.md }]}>
        <AvatarStack users={people} max={3} size={36} />
        <View style={styles.flex} accessible accessibilityRole="header" accessibilityLabel={rideLabel(names, journey, now)}>
          <Text variant="headline" numberOfLines={1}>
            {names}
          </Text>
          <Text variant="subhead" weight="medium" tone="secondary" numberOfLines={1} testID="journey-ride-status">
            {rideStatus(journey, now)}
          </Text>
        </View>
        {onStep ? (
          <View style={styles.row}>
            <IconButton icon="chevron-back" tone="secondary" onPress={() => onStep(-1)} accessibilityLabel={t('journey.map.previous')} testID="journey-previous" />
            <IconButton icon="chevron-forward" tone="secondary" onPress={() => onStep(1)} accessibilityLabel={t('journey.map.next')} testID="journey-next" />
          </View>
        ) : null}
      </View>
      <RideLine journey={journey} now={now} color={color} />
      <View style={[styles.row, { gap: spacing.sm }]}>
        <View style={[styles.flex, { gap: 2 }]}>
          <View style={[styles.facts, { columnGap: spacing.lg }]}>
            <Fact icon={VEHICLE_ICONS[journey.vehicle]} label={journey.number ? `${vehicle} · ${journey.number}` : vehicle} />
            {sky ? <Fact icon={sky.icon} label={t(sky.label)} /> : null}
          </View>
          <Text variant="caption" tone="secondary">
            {note}
          </Text>
        </View>
        <InfoButton title={t('journey.infoTitle')} lines={infoLines(way)} testID="journey-info" />
      </View>
      {actions}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center' },
  flex: { flex: 1, minWidth: 0 },
  facts: { flexDirection: 'row', flexWrap: 'wrap', rowGap: 2 },
  fact: { flexDirection: 'row', alignItems: 'center', gap: 5 },
});
