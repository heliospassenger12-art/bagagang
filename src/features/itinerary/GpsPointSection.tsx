import { useMemo } from 'react';
import { View } from 'react-native';

import { haversineMeters, regionForPoints, type GeoPoint } from '@/domain/itinerary';
import type { ID, ISODate } from '@/domain/types';
import { t } from '@/i18n';
import { useIsOffline } from '@/services/network';
import { Card, Divider, Text, useTheme } from '@/ui';

import { AddressNote } from './AddressNote';
import { GpsPointField } from './GpsPointField';
import { ItineraryMap } from './ItineraryMap';
import type { PointSource } from './PointChooser';
import type { RouteMarker, RouteSegment } from './routeModel';

export interface GpsPointSectionProps {
  /** Transport (vol, train…) : un point de départ ET un point d'arrivée. */
  transport: boolean;
  /** Hébergement : le point sert aussi à proposer des idées autour. */
  stay?: boolean;
  start: GeoPoint | null;
  end: GeoPoint | null;
  onStartChange: (point: GeoPoint | null, source: PointSource) => void;
  onEndChange: (point: GeoPoint | null, source: PointSource) => void;
  /** Champs « Lieu » / « Lieu d'arrivée » du formulaire (recherche d'adresse). */
  location: string;
  endLocation: string;
  /** Un autre lieu du voyage, pour ouvrir la carte au bon endroit. */
  around: GeoPoint | null;
  /** Le jour choisi : dans un road trip, il dit la ville. */
  day: ISODate | null;
  /** L'étape déjà enregistrée, quand c'est un logement (voir `AddressNote`). */
  stepId?: ID | null;
}

/**
 * Section « Point GPS » du formulaire d'un événement : un point pour un lieu, deux pour un
 * transport, et un aperçu dès qu'un point est choisi. Rien n'est enregistré ici : le formulaire
 * envoie les points au service au moment de valider.
 */
export function GpsPointSection({
  transport,
  stay = false,
  start,
  end,
  onStartChange,
  onEndChange,
  location,
  endLocation,
  around,
  day,
  stepId = null,
}: GpsPointSectionProps) {
  const { spacing } = useTheme();
  const offline = useIsOffline();
  const shownEnd = transport ? end : null;

  const { markers, segments, region } = useMemo(() => {
    const list: RouteMarker[] = [];
    if (start) list.push({ key: 'draft-stop', stepId: 'draft', number: 1, role: 'stop', point: start, title: location, time: '' });
    if (shownEnd) {
      list.push({ key: 'draft-arrival', stepId: 'draft', number: 1, role: 'arrival', point: shownEnd, title: endLocation, time: '' });
    }
    const lines: RouteSegment[] =
      list.length === 2
        ? [
            {
              key: 'draft-leg',
              fromKey: list[0].key,
              toKey: list[1].key,
              from: list[0].point,
              to: list[1].point,
              kind: 'transport',
              meters: haversineMeters(list[0].point, list[1].point),
            },
          ]
        : [];
    return {
      markers: list,
      segments: lines,
      region: regionForPoints(
        list.map((marker) => marker.point),
        { minDelta: 0.008 },
      ),
    };
  }, [start, shownEnd, location, endLocation]);

  // Sans réseau, il ne reste que le plan simplifié : utile seulement avec deux points.
  const showPreview = markers.length > 0 && (!offline || markers.length > 1);

  return (
    <View style={{ gap: spacing.sm }}>
      <Text variant="headline">{t('planning.gps.section')}</Text>
      <Card elevated={false} padding="md">
        <GpsPointField
          label={transport ? t('planning.gps.start') : t('planning.gps.point')}
          value={start}
          onChange={onStartChange}
          placeText={location}
          around={start ?? shownEnd ?? around}
          day={day}
          stepId={stepId}
          testID="plan-form-gps-start"
        />
        {transport ? (
          <>
            <Divider />
            <GpsPointField
              label={t('planning.gps.end')}
              value={end}
              onChange={onEndChange}
              placeText={endLocation}
              around={end ?? start ?? around}
              day={day}
              testID="plan-form-gps-end"
            />
          </>
        ) : null}
        {showPreview ? (
          <View style={{ marginTop: spacing.sm }}>
            <ItineraryMap
              markers={markers}
              segments={segments}
              region={region}
              height={140}
              expandable={false}
              interactive={false}
              compact
              accessibilityLabel={t('itinerary.map.previewLabel')}
              testID="plan-form-gps-preview"
            />
          </View>
        ) : null}
      </Card>
      <Text variant="footnote" tone="secondary">
        {transport ? t('planning.gps.hintTransport') : stay ? t('planning.gps.hintStay') : t('planning.gps.hint')}
      </Text>
      <AddressNote texts={[start ? '' : location, !transport || end ? '' : endLocation]} day={day} stepId={stepId} />
    </View>
  );
}
