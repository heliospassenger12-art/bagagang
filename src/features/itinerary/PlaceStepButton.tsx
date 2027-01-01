import { useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { zonedDayOf } from '@/domain/dates';
import type { ID, PlanEvent } from '@/domain/types';
import { t } from '@/i18n';
import { Button, useTheme } from '@/ui';

import { AddressNote } from './AddressNote';
import { StepPointChooser } from './StepPointChooser';

export interface PlaceStepButtonProps {
  /** Mon étape, avec une adresse écrite et pas encore de point. */
  event: PlanEvent;
  actorId: ID;
  testID?: string;
}

/** « Placer sur la carte », sous l'adresse d'un logement : jamais réclamé, proposé. La phrase dit où part l'adresse quand elle est cherchée. */
export function PlaceStepButton({ event, actorId, testID = 'place-step' }: PlaceStepButtonProps) {
  const { spacing } = useTheme();
  const [open, setOpen] = useState(false);
  return (
    <View style={[styles.block, { gap: spacing.xs, marginTop: spacing.sm }]}>
      <Button title={t('planning.detail.placePoint')} icon="location-outline" variant="tonal" size="sm" onPress={() => setOpen(true)} testID={testID} />
      <AddressNote texts={[event.location]} day={zonedDayOf(event.startsAt, event.startTimezone)} stepId={event.type === 'lodging' ? event.id : null} />
      <StepPointChooser event={event} which="start" visible={open} onClose={() => setOpen(false)} actorId={actorId} around={null} noted />
    </View>
  );
}

const styles = StyleSheet.create({ block: { alignItems: 'flex-start' } });
