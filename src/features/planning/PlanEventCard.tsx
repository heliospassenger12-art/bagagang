import { StyleSheet, View } from 'react-native';

import type { PlanEvent, TimeZone } from '@/domain/types';
import { t, tn } from '@/i18n';
import { Card, Icon, Text, useTheme, VisibilityBadge } from '@/ui';

import { PLAN_TYPE_ICONS, planTypeLabel } from './planDisplay';
import { eventTimeRange, routeLabel } from './planModel';

export interface PlanEventCardProps {
  event: PlanEvent;
  /** Fuseau du téléphone : sert à savoir s'il faut préciser le fuseau du lieu. */
  deviceTz: TimeZone;
  /** Nom du propriétaire quand ce n'est pas l'identité affichée (« Événement de Léa »). */
  ownerName?: string;
  /** Événement terminé : carte atténuée. */
  past?: boolean;
  onPress: () => void;
}

/**
 * Carte d'un événement dans la frise du planning : type, titre, heure LOCALE
 * du lieu, trajet, référence, puis l'état privé / partagé, le nombre de rappels
 * et un petit billet quand l'événement vient d'un billet.
 */
export function PlanEventCard({ event, deviceTz, ownerName, past = false, onPress }: PlanEventCardProps) {
  const { colors, radius, spacing } = useTheme();
  const when = eventTimeRange(event, deviceTz);
  const route = routeLabel(event);
  const reminderCount = event.reminders.length;

  return (
    <Card
      onPress={onPress}
      accessibilityLabel={t('planning.list.cardLabel', { type: planTypeLabel(event.type), title: event.title, when })}
      style={past ? styles.past : undefined}
      testID={`plan-event-card-${event.id}`}>
      <View style={[styles.row, { gap: spacing.md }]}>
        <View style={[styles.bubble, { backgroundColor: colors.primarySoft, borderRadius: radius.md }]}>
          <Icon name={PLAN_TYPE_ICONS[event.type]} size={22} tone="primary" />
        </View>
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
});
