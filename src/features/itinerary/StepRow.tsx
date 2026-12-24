import type { ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';

import { formatDistance, isPlaced, missingPoints, isTransport, type ItineraryStep } from '@/domain/itinerary';
import type { TimeZone } from '@/domain/types';
import { planEventIcon, planEventLabel, planEventWhen } from '@/features/planning/excursionDisplay';
import { eventTimeRange, routeLabel } from '@/features/planning/planModel';
import { t, tn } from '@/i18n';
import { Button, Card, Icon, Text, useTheme, VisibilityBadge } from '@/ui';

import { MapBubble } from './MapBubble';
import { useIsRoadTrip } from '@/features/planning/useIsRoadTrip';

export interface StepRowProps {
  step: ItineraryStep;
  /** Fuseau du téléphone : sert à préciser le fuseau du lieu quand il diffère. */
  deviceTz: TimeZone;
  selected: boolean;
  /** L'identité affichée est propriétaire de l'étape (elle seule peut la placer). */
  mine: boolean;
  ownerName: string;
  /** Dernière étape de la liste : pas de trait vers la suivante. */
  last: boolean;
  /** Toucher la carte de l'étape : la montrer sur la carte, puis ouvrir sa fiche au second toucher. */
  onPress: () => void;
  onOpen: () => void;
  onGoThere: () => void;
  onPlace: (which: 'start' | 'end') => void;
  /** Numéros des étapes qui ont lieu en même temps (deux programmes). */
  sameTime?: number[];
  /** Ligne « Qui y va ? » (pastille du sous-groupe ou prénoms). */
  attendees?: ReactNode;
}

/** En dessous, on ne parle plus de distance : l'étape est au même endroit que la précédente (ex. la gare d'arrivée). */
const SAME_PLACE_METERS = 25;

/**
 * Une étape dans la liste de l'itinéraire : numéro (le même que sur la carte), heure du lieu,
 * type, titre, lieu, badge privé / partagé, et la distance depuis l'étape précédente.
 * Une étape sans point GPS est signalée, avec le bouton « Placer sur la carte ».
 */
export function StepRow({
  step,
  deviceTz,
  selected,
  mine,
  ownerName,
  last,
  onPress,
  onOpen,
  onGoThere,
  onPlace,
  sameTime = [],
  attendees,
}: StepRowProps) {
  const { colors, spacing } = useTheme();
  const { event } = step;
  const road = useIsRoadTrip();
  const when = planEventWhen(event, eventTimeRange(event, deviceTz), road);
  const place = routeLabel(event);
  const missing = missingPoints(event);
  const transport = isTransport(event.type);
  const placed = isPlaced(event);
  const incomplete = missing.start || missing.end;

  return (
    <View testID={`itinerary-step-${event.id}`}>
      {/* Distance depuis la dernière étape placée (calculée sur les seules étapes visibles). */}
      {step.distanceFromPrevious !== null && step.previousNumber !== null ? (
        <View style={[styles.row, { gap: spacing.md, paddingBottom: spacing.sm }]}>
          <View style={styles.rail}>
            <View style={[styles.line, { backgroundColor: colors.border }]} />
          </View>
          <Text variant="footnote" tone="secondary" style={styles.flex} testID={`itinerary-step-distance-${step.number}`}>
            {step.distanceFromPrevious < SAME_PLACE_METERS
              ? t('itinerary.step.samePlace', { number: step.previousNumber })
              : t('itinerary.step.fromPrevious', {
                  distance: formatDistance(step.distanceFromPrevious),
                  number: step.previousNumber,
                })}
          </Text>
        </View>
      ) : null}

      <View style={[styles.row, { gap: spacing.md }]}>
        <View style={styles.rail}>
          {placed ? (
            <MapBubble number={step.number} selected={selected} />
          ) : (
            <View style={[styles.ghost, { borderColor: colors.textTertiary }]}>
              <Text variant="footnote" weight="bold" tone="secondary" maxFontSizeMultiplier={1.2}>
                {step.number}
              </Text>
            </View>
          )}
          {last ? null : <View style={[styles.line, styles.flex, { backgroundColor: colors.border, marginTop: spacing.xs }]} />}
        </View>

        <View style={[styles.flex, { gap: spacing.sm, paddingBottom: last ? 0 : spacing.md }]}>
          <Card
            onPress={onPress}
            padding="sm"
            elevated={false}
            accessibilityLabel={`${t('itinerary.step.label', {
              number: step.number,
              when,
              type: planEventLabel(event),
              title: event.title,
            })}. ${selected ? t('itinerary.step.openHint') : t('itinerary.step.selectHint')}`}
            style={selected ? { borderColor: colors.accent, borderWidth: 1.5 } : undefined}
            testID={`itinerary-step-card-${step.number}`}>
            <View style={{ gap: 2 }}>
              <View style={[styles.row, styles.center, { gap: spacing.sm }]}>
                <Text variant="subhead" weight="semibold" tone="primary" style={styles.flex} testID={`itinerary-step-time-${step.number}`}>
                  {when}
                </Text>
                <View style={[styles.row, styles.center, { gap: spacing.xs }]}>
                  <Icon name={planEventIcon(event)} size={16} tone="secondary" />
                  <Text variant="footnote" tone="secondary">
                    {planEventLabel(event)}
                  </Text>
                </View>
              </View>
              <Text variant="headline" numberOfLines={2} testID={`itinerary-step-title-${step.number}`}>
                {event.title}
              </Text>
              {place ? (
                <Text variant="footnote" tone="secondary" numberOfLines={2}>
                  {place}
                </Text>
              ) : null}
              {step.legMeters !== null ? (
                <Text variant="footnote" tone="secondary">
                  {t('itinerary.step.leg', { distance: formatDistance(step.legMeters) })}
                </Text>
              ) : null}
              {sameTime.length > 0 ? (
                <View style={[styles.row, styles.center, { gap: spacing.xs }]} testID={`itinerary-step-same-time-${step.number}`}>
                  <Icon name="git-compare-outline" size={15} tone="warning" />
                  <Text variant="footnote" tone="secondary" style={styles.shrink}>
                    {tn('itinerary.step.sameTime', sameTime.length, { numbers: sameTime.join(', ') })}
                  </Text>
                </View>
              ) : null}
              {attendees ? <View style={{ marginTop: spacing.xs }}>{attendees}</View> : null}
              <View style={[styles.row, styles.center, styles.wrap, { gap: spacing.sm, marginTop: spacing.xs + 2 }]}>
                <VisibilityBadge
                  visibility={event.visibility}
                  sharedWithCount={event.sharedWith.length}
                  testID={`itinerary-step-badge-${event.visibility}`}
                />
                {mine ? null : (
                  <Text variant="footnote" tone="secondary" numberOfLines={1} style={styles.shrink}>
                    {t('itinerary.step.ownerLine', { name: ownerName })}
                  </Text>
                )}
              </View>
            </View>
          </Card>

          {/* Étape (ou bout de trajet) sans point GPS : on le dit, et on propose de la placer. */}
          {incomplete ? (
            <View style={{ gap: spacing.sm }} testID={`itinerary-step-unplaced-${step.number}`}>
              <View style={[styles.row, styles.center, { gap: spacing.xs + 2 }]}>
                <Icon name="alert-circle-outline" size={18} tone="warning" />
                <Text variant="footnote" tone="secondary" style={styles.flex}>
                  {!transport || (missing.start && missing.end)
                    ? t('itinerary.step.notPlaced')
                    : missing.start
                      ? t('itinerary.step.startNotPlaced')
                      : t('itinerary.step.endNotPlaced')}
                </Text>
              </View>
              {mine ? (
                <View style={[styles.row, styles.wrap, { gap: spacing.sm }]}>
                  {missing.start ? (
                    <Button
                      title={transport ? t('itinerary.step.placeStart') : t('itinerary.step.place')}
                      icon="location-outline"
                      variant="tonal"
                      size="sm"
                      onPress={() => onPlace('start')}
                      testID={`itinerary-step-place-${step.number}`}
                    />
                  ) : null}
                  {missing.end ? (
                    <Button
                      title={t('itinerary.step.placeEnd')}
                      icon="flag-outline"
                      variant="tonal"
                      size="sm"
                      onPress={() => onPlace('end')}
                      testID={`itinerary-step-place-end-${step.number}`}
                    />
                  ) : null}
                </View>
              ) : (
                <Text variant="footnote" tone="tertiary">
                  {t('itinerary.step.onlyOwner', { name: ownerName })}
                </Text>
              )}
            </View>
          ) : null}

          {/* Étape sélectionnée : les actions apparaissent (elles restent hors de la carte tactile pour VoiceOver). */}
          {selected ? (
            <View style={[styles.row, styles.wrap, { gap: spacing.sm }]}>
              {placed ? (
                <Button
                  title={t('itinerary.step.goThere')}
                  icon="navigate-outline"
                  size="sm"
                  onPress={onGoThere}
                  testID={`itinerary-step-go-${step.number}`}
                />
              ) : null}
              <Button
                title={t('itinerary.step.open')}
                icon="open-outline"
                variant="secondary"
                size="sm"
                onPress={onOpen}
                testID={`itinerary-step-open-${step.number}`}
              />
            </View>
          ) : null}
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row' },
  center: { alignItems: 'center' },
  wrap: { flexWrap: 'wrap' },
  flex: { flex: 1 },
  shrink: { flexShrink: 1 },
  rail: { width: 30, alignItems: 'center' },
  line: { width: 2, minHeight: 14, borderRadius: 1 },
  ghost: {
    width: 30,
    height: 30,
    borderRadius: 15,
    borderWidth: 1.5,
    borderStyle: 'dashed',
    alignItems: 'center',
    justifyContent: 'center',
  },
});
