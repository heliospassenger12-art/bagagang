import { router } from 'expo-router';
import { useMemo, useState } from 'react';
import { StyleSheet, View } from 'react-native';

import type { TripContext } from '@/data/hooks';
import { zonedDayOf } from '@/domain/dates';
import {
  endPointOf,
  isTransport,
  missingPoints,
  sequenceSteps,
  startPointOf,
  type GeoPoint,
} from '@/domain/itinerary';
import type { PlanEvent } from '@/domain/types';
import { t } from '@/i18n';
import { useIsOffline } from '@/services/network';
import { Button, Card, Divider, Icon, Text, useTheme } from '@/ui';

import { AddressNote } from './AddressNote';
import { GoThereSheet } from './GoThereSheet';
import { goTargetsOf } from './goTargets';
import { ItineraryMap } from './ItineraryMap';
import { itineraryPath } from './itineraryPaths';
import { routeMarkers, routeSegments, stepRegion } from './routeModel';
import { StepPointChooser } from './StepPointChooser';

export interface PlacePreviewProps {
  ctx: TripContext;
  event: PlanEvent;
  /** L'identité affichée est propriétaire : elle seule peut placer ou déplacer le point. */
  mine: boolean;
  ownerName: string;
}

/**
 * Section « Sur la carte » de la fiche d'un événement : aperçu du lieu, ce qui reste à placer, bouton
 * « Y aller » (Plans ou Google Maps) et, pour le propriétaire, de quoi placer un point manquant.
 */
export function PlacePreview({ ctx, event, mine, ownerName }: PlacePreviewProps) {
  const { tripId, me } = ctx;
  const { spacing } = useTheme();
  const offline = useIsOffline();
  const [goOpen, setGoOpen] = useState(false);
  const [placeWhich, setPlaceWhich] = useState<'start' | 'end'>('start');
  const [placeMenu, setPlaceMenu] = useState(false);

  const transport = isTransport(event.type);
  const start = startPointOf(event);
  const end = endPointOf(event);
  const missing = missingPoints(event);
  const placed = start !== null || end !== null;

  const { markers, segments, region } = useMemo(() => {
    const sequence = sequenceSteps([event]);
    return {
      markers: routeMarkers(sequence),
      segments: routeSegments(sequence),
      region: sequence.steps[0] ? stepRegion(sequence.steps[0]) : null,
    };
  }, [event]);

  // Sans réseau, il ne reste que le plan simplifié : utile seulement avec deux points.
  const showPreview = placed && (!offline || markers.length > 1);
  const day = zonedDayOf(event.startsAt, event.startTimezone);

  const place = (which: 'start' | 'end') => {
    setPlaceWhich(which);
    setPlaceMenu(true);
  };

  // Le nom du lieu, jamais ses coordonnées : elles ne disent rien à personne (« Y aller » les donne à qui les veut).
  const pointRow = (label: string, point: GeoPoint | null, text: string, testID: string) => (
    <View style={[styles.row, { gap: spacing.md, paddingVertical: spacing.sm }]}>
      <Icon name={point ? 'location' : 'location-outline'} size={20} tone={point ? 'primary' : 'tertiary'} />
      <View style={styles.flex}>
        <Text variant="footnote" tone="secondary">
          {label}
        </Text>
        <Text variant="body" tone={point ? 'default' : 'secondary'} testID={testID}>
          {point ? text.trim() || t('planning.gps.placed') : t('planning.gps.none')}
        </Text>
      </View>
    </View>
  );

  return (
    <View style={{ gap: spacing.sm }}>
      <Text variant="headline">{t('planning.detail.gpsSection')}</Text>
      <Card elevated={false} padding="md" testID="plan-event-gps">
        {showPreview ? (
          <View style={{ marginBottom: spacing.sm }}>
            <ItineraryMap
              markers={markers}
              segments={segments}
              region={region}
              height={160}
              interactive={false}
              compact
              accessibilityLabel={t('planning.detail.previewLabel')}
              testID="plan-event-gps-preview"
            />
          </View>
        ) : null}

        {placed ? (
          // Tout est sur le plan juste au-dessus, avec les noms : ces lignes ne servent que s'il manque quelque chose.
          showPreview && !missing.start && !missing.end ? null : transport ? (
            <>
              {pointRow(t('planning.detail.from'), start, event.location, 'plan-event-gps-start')}
              <Divider />
              {pointRow(t('planning.detail.to'), end, event.endLocation, 'plan-event-gps-end')}
            </>
          ) : (
            pointRow(t('planning.detail.location'), start, event.location, 'plan-event-gps-start')
          )
        ) : (
          <Text variant="subhead" tone="secondary" testID="plan-event-gps-none">
            {mine ? t('planning.detail.noPointOwner') : t('planning.detail.noPointOther', { name: ownerName })}
          </Text>
        )}

        <View style={[styles.actions, { gap: spacing.sm, marginTop: spacing.md }]}>
          {placed ? (
            <Button
              title={t('planning.detail.goThere')}
              icon="navigate-outline"
              size="sm"
              onPress={() => setGoOpen(true)}
              testID="plan-event-go"
            />
          ) : null}
          {mine && missing.start ? (
            <Button
              title={transport ? t('planning.detail.placeStart') : t('planning.detail.placePoint')}
              icon="location-outline"
              variant="tonal"
              size="sm"
              onPress={() => place('start')}
              testID="plan-event-place"
            />
          ) : null}
          {mine && missing.end ? (
            <Button
              title={t('planning.detail.placeEnd')}
              icon="flag-outline"
              variant="tonal"
              size="sm"
              onPress={() => place('end')}
              testID="plan-event-place-end"
            />
          ) : null}
          <Button
            title={t('planning.detail.seeItinerary')}
            icon="map-outline"
            variant="secondary"
            size="sm"
            onPress={() => router.push(itineraryPath(tripId, { day, step: event.id }))}
            testID="plan-event-itinerary"
          />
        </View>
        {mine && (missing.start || missing.end) ? (
          <View style={{ marginTop: spacing.sm }}>
            <AddressNote texts={[missing.start ? event.location : '', missing.end ? event.endLocation : '']} day={day} stepId={event.type === 'lodging' ? event.id : null} />
          </View>
        ) : null}
      </Card>

      <GoThereSheet visible={goOpen} onClose={() => setGoOpen(false)} targets={goTargetsOf(event)} />
      <StepPointChooser
        event={event}
        which={placeWhich}
        visible={placeMenu}
        onClose={() => setPlaceMenu(false)}
        actorId={me.id}
        around={start ?? end}
        noted
      />
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center' },
  flex: { flex: 1 },
  actions: { flexDirection: 'row', flexWrap: 'wrap' },
});
