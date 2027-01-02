import { router } from 'expo-router';
import { useMemo, useState } from 'react';
import { View } from 'react-native';

import { viewAround, type Happening } from '@/domain/agenda';
import { todayISO } from '@/domain/dates';
import type { GeoPoint } from '@/domain/itinerary';
import type { ID, ISODate } from '@/domain/types';
import { t, tn } from '@/i18n';
import { Button, Card, Divider, Text, useTheme } from '@/ui';

import { HappeningRow } from './HappeningRow';
import { useHappenings } from './useHappenings';

/** Lignes montrées d'abord. */
const FIRST = 4;
const AROUND_KM = 50;
/** Un concert ou un marché, on y va à pied ou en bus ; un match, on fait le trajet. */
const CLOSE_KM = 25;

export const globeAgendaPath = (tripId: ID, show?: Happening['kind']): string => `/globe?trip=${tripId}${show ? `&show=${show}` : ''}`;

/** « Pendant votre séjour » : les matchs (`matches`), ou tout le reste, près de la ville et aux dates du voyage. Rien du tout quand il n'y en a pas. */
export function StayHappenings({ tripId, center, start, end, timezone, matches }: { tripId: ID; center: GeoPoint; start: ISODate; end: ISODate; timezone: string; matches: boolean }) {
  const { spacing } = useTheme();
  const [all, setAll] = useState(false);
  const { latitude, longitude } = center;
  const today = todayISO(new Date(), timezone);
  const from = start < today ? today : start;
  const view = useMemo(() => (end < from ? null : viewAround({ latitude, longitude }, matches ? AROUND_KM : CLOSE_KM)), [latitude, longitude, matches, end, from]);
  // Les grands rendez-vous de l'année ont déjà leurs cartes sur cette page.
  const { list } = useHappenings(view, { start: from, end }, false);
  const items = list.filter(({ kind }) => (kind === 'match') === matches);
  if (items.length === 0) return null;
  const shown = all ? items.slice(0, 60) : items.slice(0, FIRST);
  const id = matches ? 'matches-stay' : 'events-stay';

  return (
    <View style={{ gap: spacing.sm }} testID={id}>
      <Text variant="title2" accessibilityRole="header">
        {t(matches ? 'stay.matches.during' : 'agenda.during')}
      </Text>
      <Card padding="none">
        {shown.map((item, index) => (
          <View key={item.id}>
            {index > 0 ? <Divider inset={spacing.md} /> : null}
            <HappeningRow item={item} start={from} near={center} testID={`${id}-${index}`} />
          </View>
        ))}
      </Card>
      {items.length > FIRST && !all ? (
        <Button title={tn('agenda.showMore', items.length - FIRST)} variant="ghost" icon="chevron-down" onPress={() => setAll(true)} testID={`${id}-more`} />
      ) : null}
      <Button title={t('agenda.onGlobe')} icon="earth" variant="tonal" onPress={() => router.push(globeAgendaPath(tripId, matches ? 'match' : undefined))} testID={`${id}-globe`} />
      <Text variant="caption" tone="tertiary" align="center">
        {matches ? t('agenda.creditMatches') : t('agenda.credit')}
      </Text>
    </View>
  );
}
