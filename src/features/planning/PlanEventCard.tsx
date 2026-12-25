import type { ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';

import { formatTime } from '@/domain/dates';
import type { Place } from '@/domain/places';
import type { PlanEvent, TimeZone } from '@/domain/types';
import { PlaceThumb } from '@/features/discover/PlaceThumb';
import { t, tn } from '@/i18n';
import { Card, Icon, Text, useTheme, VisibilityBadge } from '@/ui';

import { planEventIcon, planEventLabel, planEventWhen } from './excursionDisplay';
import { eventTimeRange, routeLabel } from './planModel';
import { useIsRoadTrip } from './useIsRoadTrip';

export interface PlanEventCardProps {
  event: PlanEvent;
  /** Fuseau du téléphone : sert à savoir s'il faut préciser le fuseau du lieu. */
  deviceTz: TimeZone;
  /** Nom du propriétaire quand ce n'est pas l'identité affichée (« Événement de Léa »). */
  ownerName?: string;
  /** Événement terminé : carte atténuée. */
  past?: boolean;
  /** Ligne « Qui y va ? » (pastille de sous-groupe ou prénoms). */
  attendees?: ReactNode;
  /** Version étroite, pour deux activités affichées côte à côte. */
  compact?: boolean;
  /** Lieu connu de l'étape : sa photo remplace l'icône. */
  place?: Place | null;
  onPress: () => void;
}

/**
 * Carte d'un événement dans la frise du planning : type, titre, heure LOCALE
 * du lieu, trajet, référence, puis l'état privé / partagé, le nombre de rappels
 * et un petit billet quand l'événement vient d'un billet.
 */
export function PlanEventCard({ event, deviceTz, ownerName, past = false, attendees, compact = false, place = null, onPress }: PlanEventCardProps) {
  const { colors, radius, spacing } = useTheme();
  const road = useIsRoadTrip();
  const when = planEventWhen(event, eventTimeRange(event, deviceTz), road);
  const route = routeLabel(event);
  const reminderCount = event.reminders.length;

  if (compact) {
    // Côte à côte : l'essentiel seulement (heure, titre, lieu, qui y va, partage). Les deux activités
    // ont lieu au même endroit et au même moment : l'heure seule, sans le fuseau, suffit.
    const endTz = event.endTimezone ?? event.startTimezone;
    const shortWhen = event.endsAt
      ? `${formatTime(event.startsAt, event.startTimezone)} → ${formatTime(event.endsAt, endTz)}`
      : formatTime(event.startsAt, event.startTimezone);
    return (
      <Card
        onPress={onPress}
        padding="sm"
        accessibilityLabel={t('planning.list.cardLabel', { type: planEventLabel(event), title: event.title, when })}
        style={[styles.compact, past ? styles.past : undefined]}
        testID={`plan-event-card-${event.id}`}>
        <View style={{ gap: spacing.xs }}>
          <View style={[styles.metaItem, { gap: spacing.xs }]}>
            <Icon name={planEventIcon(event)} size={15} tone="primary" />
            <Text variant="footnote" weight="semibold" tone="primary" numberOfLines={2} style={styles.owner} testID={`plan-event-time-${event.id}`}>
              {planEventWhen(event, shortWhen, road)}
            </Text>
          </View>
          <Text variant="subhead" weight="semibold" numberOfLines={3}>
            {event.title}
          </Text>
          {route ? (
            <Text variant="caption" tone="secondary" numberOfLines={2}>
              {route}
            </Text>
          ) : null}
          {attendees}
          <VisibilityBadge
            visibility={event.visibility}
            sharedWithCount={event.sharedWith.length}
            testID={`plan-event-badge-${event.visibility}`}
          />
        </View>
      </Card>
    );
  }

  return (
    <Card
      onPress={onPress}
      accessibilityLabel={t('planning.list.cardLabel', { type: planEventLabel(event), title: event.title, when })}
      style={past ? styles.past : undefined}
      testID={`plan-event-card-${event.id}`}>
      <View style={[styles.row, { gap: spacing.md }]}>
        {place ? (
          <PlaceThumb place={place} size={84} />
        ) : (
          <View style={[styles.bubble, { backgroundColor: colors.primarySoft, borderRadius: radius.md }]}>
            <Icon name={planEventIcon(event)} size={22} tone="primary" />
          </View>
        )}
        <View style={[styles.flex, { gap: 2 }]}>
          <Text variant="headline" numberOfLines={2}>
            {event.title}
          </Text>
          <Text variant="subhead" weight="semibold" tone="primary" testID={`plan-event-time-${event.id}`}>
            {when}
          </Text>
          {route ? (
            <Text variant="footnote" tone="secondary" numberOfLines={2}>
              {route}
            </Text>
          ) : null}
          {event.reference ? (
            <Text variant="footnote" tone="tertiary" numberOfLines={1}>
              {event.reference}
            </Text>
          ) : null}
          {attendees ? <View style={{ marginTop: spacing.xs }}>{attendees}</View> : null}
          <View style={[styles.meta, { gap: spacing.sm, marginTop: spacing.sm }]}>
            <VisibilityBadge
              visibility={event.visibility}
              sharedWithCount={event.sharedWith.length}
              testID={`plan-event-badge-${event.visibility}`}
            />
            {reminderCount > 0 ? (
              <View
                style={[styles.metaItem, { gap: spacing.xs }]}
                accessible
                accessibilityLabel={tn('planning.list.reminders', reminderCount)}>
                <Icon name="notifications-outline" size={16} tone="secondary" />
                <Text variant="footnote" tone="secondary">
                  {reminderCount}
                </Text>
              </View>
            ) : null}
            {event.ticketId ? (
              <Icon name="ticket-outline" size={16} tone="secondary" accessibilityLabel={t('planning.list.linkedTicket')} />
            ) : null}
            {ownerName ? (
              <Text variant="footnote" tone="secondary" numberOfLines={1} style={styles.owner}>
                {t('planning.list.ownerLine', { name: ownerName })}
              </Text>
            ) : null}
          </View>
        </View>
      </View>
    </Card>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'flex-start' },
  flex: { flex: 1 },
  bubble: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center' },
  meta: { flexDirection: 'row', alignItems: 'center', flexWrap: 'wrap' },
  metaItem: { flexDirection: 'row', alignItems: 'center' },
  owner: { flexShrink: 1 },
  past: { opacity: 0.65 },
  compact: { flex: 1 },
});
