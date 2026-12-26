import { router, type Href } from 'expo-router';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { journeyPhase, type Journey } from '@/domain/journey';
import type { ID } from '@/domain/types';
import { durationLabel } from '@/features/airport/airportModel';
import { errorMessage } from '@/features/common/errorMessage';
import { t, type TKey } from '@/i18n';
import { haptics } from '@/services/haptics';
import { arriveJourney, delayJourney, stopJourney } from '@/services/journeys';
import { ActionSheet, Button, IconButton, useTheme, useToast, type ActionSheetAction } from '@/ui';

import { journeySharePath } from './journeyDisplay';

/** Un retard s'annonce à la louche ; il s'ajoute à celui déjà dit. */
const DELAYS = [15, 30, 60, 120] as const;

export interface MyRideActionsProps {
  /** Mon message qui montre ce trajet. */
  mine: { id: ID; journey: Journey };
  tripId: ID;
  meId: ID;
  now: number;
  /** « Voir » : pas sur la carte 3D, on y est déjà. */
  onSee?: () => void;
  /** Sur la fiche du billet : l'interrupteur juste au-dessus fait déjà « Ne plus montrer », et le reste est sur la carte. */
  brief?: boolean;
}

/** Ce que je dis moi-même au gang : un retard, mon arrivée, ou plus rien. Personne ne le fait à ma place. */
export function MyRideActions({ mine: { id, journey }, tripId, meId, now, onSee, brief = false }: MyRideActionsProps) {
  const { spacing } = useTheme();
  const toast = useToast();
  const [menu, setMenu] = useState<'delay' | 'more' | null>(null);
  const phase = journeyPhase(journey, now);
  const done = phase === 'arrived' || phase === 'over';

  const act = async (work: () => Promise<unknown>, said: TKey) => {
    try {
      await work();
      haptics.success();
      toast.show(t(said), { tone: 'success', icon: 'checkmark-circle' });
    } catch (error) {
      toast.show(errorMessage(error, { invalid: t('journey.form.over'), 'not-found': t('journey.form.gone') }), { tone: 'danger' });
    }
  };
  const delays: ActionSheetAction[] = DELAYS.map((minutes) => ({
    key: String(minutes),
    label: t('journey.delay.add', { time: durationLabel(minutes) }),
    icon: 'time-outline',
    onPress: () => void act(() => delayJourney(id, minutes, meId), 'journey.own.delayed'),
  }));
  // Une fois parti, un retard ne se rattrape pas d'un mot : le véhicule reculerait.
  if (journey.delay && (phase === 'planned' || phase === 'soon')) {
    delays.push({ key: 'none', label: t('journey.delay.none'), icon: 'checkmark-circle-outline', onPress: () => void act(() => delayJourney(id, 0, meId), 'journey.own.onTime') });
  }
  const stop = () => void act(() => stopJourney(id, meId), 'journey.own.stopped');
  const more: ActionSheetAction[] = [
    { key: 'edit', label: t('journey.own.edit'), icon: 'create-outline', onPress: () => router.push(journeySharePath(tripId, { messageId: id }) as Href) },
    { key: 'stop', label: t('journey.own.stop'), icon: 'eye-off-outline', destructive: true, onPress: stop },
  ];

  return (
    <View style={[styles.row, { gap: spacing.sm }]}>
      {onSee ? <Button title={t('journey.own.see')} icon="cube-outline" size="sm" onPress={onSee} testID="journey-see" /> : null}
      {done ? null : <Button title={t('journey.own.late')} icon="time-outline" size="sm" variant="tonal" onPress={() => setMenu('delay')} testID="journey-late" />}
      {phase === 'moving' || phase === 'due' ? (
        <Button title={t('journey.own.arrivedShort')} icon="flag-outline" size="sm" variant="tonal" onPress={() => void act(() => arriveJourney(id, meId), 'journey.own.welcome')} accessibilityLabel={t('journey.own.arrived')} testID="journey-arrived" />
      ) : null}
      {brief ? null : done ? (
        <Button title={t('journey.own.stop')} icon="eye-off-outline" size="sm" variant="tonal" onPress={stop} testID="journey-stop" />
      ) : (
        <IconButton icon="ellipsis-horizontal" tone="secondary" onPress={() => setMenu('more')} accessibilityLabel={t('journey.own.more')} testID="journey-more" />
      )}
      <ActionSheet visible={menu === 'delay'} onClose={() => setMenu(null)} title={t('journey.delay.title')} actions={delays} />
      <ActionSheet visible={menu === 'more'} onClose={() => setMenu(null)} title={t('journey.own.more')} actions={more} />
    </View>
  );
}

const styles = StyleSheet.create({ row: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center' } });
