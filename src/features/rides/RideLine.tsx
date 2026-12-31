import { Fragment, useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { appleMapsRouteUrl, googleMapsRouteUrl, haversineMeters, type GeoPoint } from '@/domain/itinerary';
import { lookOf, readable, type LineLook } from '@/domain/liveTransit';
import { legAccess, type RideLeg, type RideOption } from '@/domain/rides';
import { MapAppButtons } from '@/features/itinerary/MapAppButtons';
import { LineBadge } from '@/features/live/LineBadge';
import { t, tn } from '@/i18n';
import { haptics } from '@/services/haptics';
import type { RideAnswer } from '@/services/rides';
import { Icon, PressableScale, Sheet, Text, useTheme } from '@/ui';

/** Un endroit du séjour : `home`, le logement. */
export interface RidePlace {
  name: string;
  point: GeoPoint & { home?: boolean };
}
export interface RideStep {
  key: string;
  from: RidePlace;
  to: RidePlace;
  answer: RideAnswer;
}

function look({ line }: RideLeg): LineLook {
  const plain = lookOf(null, line.name);
  return line.color ? { name: line.name, kind: line.kind, color: line.color, textColor: readable(line.color, '#FFFFFF', 3) } : { ...plain, kind: line.kind };
}

const word = ({ line }: RideLeg) => t(`live.kind.${line.kind}`);

/** « Métro A puis Tram T1 », « à pied 12 min » : pour les blocs de l'agenda et les lecteurs d'écran. */
function optionText(option: RideOption): string {
  if (option.kind === 'walk') return t('rides.walk', { count: option.minutes });
  if (option.kind === 'car') return t('rides.car');
  return option.legs.map((leg) => `${word(leg)} ${leg.line.name}`).join(` ${t('rides.then')} `);
}

export function rideText({ options }: RideAnswer): string {
  return options.length > 0 ? options.map(optionText).join(` ${t('rides.or')} `) : t('rides.see');
}

/** Entre deux lignes de la journée : « Métro A ou Bus 68 ou à pied 12 min ». Toucher ouvre le détail. */
export function RideLine({ step, onPress, alone = false }: { step: RideStep; onPress: () => void; /** Entre deux cartes, et non dans une carte. */ alone?: boolean }) {
  const { colors, radius, spacing } = useTheme();
  const { options } = step.answer;
  const first = options[0];
  return (
    <PressableScale
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={t('rides.a11y', { from: step.from.name, to: step.to.name, ways: rideText(step.answer) })}
      testID={`ride-${step.key}`}>
      <View style={[styles.line, { gap: spacing.md, paddingHorizontal: spacing.lg, backgroundColor: colors.surfaceAlt, borderRadius: alone ? radius.lg : 0 }]}>
        <View style={styles.lead}>
          <Icon name={!first ? 'navigate-outline' : first.kind === 'walk' ? 'walk' : first.kind === 'car' ? 'car-outline' : 'arrow-down'} size={18} tone="secondary" />
        </View>
        <View style={[styles.ways, { columnGap: 5, rowGap: 4 }]}>
          {step.from.point.home ? <Text variant="footnote" tone="secondary">{t('rides.fromHome')}</Text> : null}
          {first ? options.map((option, index) => (
            <Fragment key={optionText(option)}>
              {index > 0 ? <Text variant="footnote" tone="tertiary">{t('rides.or')}</Text> : null}
              {option.kind === 'transit' ? <Legs legs={option.legs} /> : <Text variant="footnote" weight="semibold">{optionText(option)}</Text>}
            </Fragment>
          )) : <Text variant="footnote" weight="semibold">{t('rides.see')}</Text>}
        </View>
        <Icon name="chevron-forward" size={14} tone="tertiary" />
      </View>
    </PressableScale>
  );
}

function Legs({ legs }: { legs: readonly RideLeg[] }) {
  return (
    <>
      {legs.map((leg, index) => (
        <View key={`${leg.line.kind}-${leg.line.name}`} style={styles.leg}>
          {index > 0 ? <Icon name="add" size={12} tone="tertiary" /> : null}
          <Text variant="footnote" weight="semibold">{word(leg)}</Text>
          <LineBadge line={look(leg)} size="xs" />
        </View>
      ))}
    </>
  );
}

/** Le détail : où monter, dans quelle direction, où descendre. Aucun horaire : on ne les connaît pas. */
function RideSheet({ step, needsAccess, onClose }: { step: RideStep | null; needsAccess: boolean; onClose: () => void }) {
  const { spacing } = useTheme();
  // Garde le dernier trajet le temps que la feuille se ferme.
  const [last, setLast] = useState(step);
  if (step && step !== last) setLast(step);
  const shown = step ?? last;
  if (!shown) return null;
  const { from, to, answer } = shown;
  const path = [from.point, to.point];
  const transit = answer.options.some((option) => option.kind === 'transit');
  const mode = transit ? 'transit' : answer.options[0]?.kind === 'walk' ? 'walking' : answer.options.length > 0 ? 'driving' : 'transit';
  const km = haversineMeters(from.point, to.point) / 1000;
  return (
    <Sheet visible={step !== null} onClose={onClose} title={t('rides.title')} scroll testID="ride-sheet">
      <View style={{ gap: spacing.lg }}>
        <View style={{ gap: 2 }}>
          <Text variant="headline">{`${from.name} → ${to.name}`}</Text>
          <Text variant="footnote" tone="secondary">
            {km < 1 ? t('rides.meters', { count: Math.max(10, Math.round(km * 100) * 10) }) : t('rides.km', { count: km.toFixed(1).replace('.', ',') })}
          </Text>
        </View>
        {answer.options.map((option) => <Way key={optionText(option)} option={option} to={to.name} needsAccess={needsAccess} />)}
        {answer.known ? null : <Text variant="footnote" tone="secondary" testID="ride-unknown">{t('rides.unknown')}</Text>}
        <MapAppButtons appleUrl={appleMapsRouteUrl(path, mode)} googleUrl={googleMapsRouteUrl(path, mode)} onOpened={onClose} testID="ride-open" />
        <Text variant="caption" tone="secondary">{t(transit ? 'rides.noteTransit' : needsAccess ? 'rides.noteRoll' : 'rides.note')}</Text>
      </View>
    </Sheet>
  );
}

function Way({ option, to, needsAccess }: { option: RideOption; to: string; needsAccess: boolean }) {
  const { colors, radius, spacing } = useTheme();
  const box = [{ gap: spacing.sm, padding: spacing.md, borderRadius: radius.lg, backgroundColor: colors.surfaceAlt }];
  if (option.kind !== 'transit') {
    return (
      <View style={[box, styles.row]}>
        <Icon name={option.kind === 'walk' ? 'walk' : 'car-outline'} size={22} tone="primary" />
        <Text variant="body" weight="semibold">{option.kind === 'walk' ? t(needsAccess ? 'rides.rollWhole' : 'rides.walkWhole', { count: option.minutes }) : t('rides.carWhole')}</Text>
      </View>
    );
  }
  return (
    <View style={box}>
      {option.legs.map((leg, index) => (
        <View key={`${leg.line.kind}-${leg.line.name}`} style={{ gap: spacing.xs }}>
          <Step icon="walk">{t(index === 0 ? 'rides.toStop' : 'rides.change', { count: option.before, stop: leg.from.name })}</Step>
          <View style={[styles.row, { gap: spacing.sm }]}>
            <LineBadge line={look(leg)} size="sm" />
            <View style={styles.flex}>
              <Text variant="body" weight="semibold">{`${word(leg)} ${leg.line.name}`}</Text>
              <Text variant="footnote" tone="secondary">{t('rides.direction', { to: leg.line.to })}</Text>
            </View>
          </View>
          <Step icon="flag-outline">{tn('rides.getOff', leg.count, { stop: leg.to.name })}</Step>
          {needsAccess ? <Step icon="accessibility">{t(`rides.stops.${legAccess(leg)}`)}</Step> : null}
        </View>
      ))}
      <Step icon="walk">{t('rides.toPlace', { count: option.after, place: to })}</Step>
    </View>
  );
}

function Step({ icon, children }: { icon: 'walk' | 'flag-outline' | 'accessibility'; children: string }) {
  const { spacing } = useTheme();
  return (
    <View style={[styles.row, { gap: spacing.sm }]}>
      <View style={styles.stepIcon}><Icon name={icon} size={16} tone="secondary" /></View>
      <Text variant="subhead" style={styles.flex}>{children}</Text>
    </View>
  );
}

/** Ouvre une feuille à la fois, avec sa petite vibration. `needsAccess` : elle dit aussi l'accès en fauteuil des arrêts. */
export function useRideSheet(needsAccess = false) {
  const [step, setStep] = useState<RideStep | null>(null);
  return {
    open: (next: RideStep) => {
      haptics.selection();
      setStep(next);
    },
    sheet: <RideSheet step={step} needsAccess={needsAccess} onClose={() => setStep(null)} />,
  };
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center' },
  flex: { flex: 1, minWidth: 0 },
  line: { flexDirection: 'row', alignItems: 'center', minHeight: 44, paddingVertical: 8 },
  lead: { width: 28, alignItems: 'center' },
  ways: { flex: 1, flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center' },
  leg: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  stepIcon: { width: 30, alignItems: 'center' },
});
