import { StyleSheet, View } from 'react-native';

import { formatDayShort } from '@/domain/dates';
import type { LocalEvent } from '@/domain/localEvents';
import type { DraftWish } from '@/domain/programDraft';
import { t } from '@/i18n';
import { Badge, Button, Card, CheckCircle, Divider, InfoButton, Text, useTheme } from '@/ui';

/**
 * « Pendant votre séjour » : événements locaux trouvés (Ticketmaster) ou, sans compte ni service,
 * une recherche web neutre. Cocher un événement le met au brouillon à son heure ; rien n'est
 * enregistré avant « Ajouter au planning ».
 */
export function LocalEventsSection({
  available,
  events,
  busy,
  chosen,
  matches,
  onFind,
  onToggle,
  onOpen,
  onSearchWeb,
}: {
  /** Recherche intégrée proposée (compte relié, voyage en ligne). */
  available: boolean;
  /** `null` tant qu'on n'a pas cherché. */
  events: readonly LocalEvent[] | null;
  busy: boolean;
  chosen: ReadonlySet<string>;
  /** Envie réalisée par chaque événement (id → envie). */
  matches: ReadonlyMap<string, DraftWish>;
  onFind: () => void;
  onToggle: (event: LocalEvent, next: boolean) => void;
  onOpen: (event: LocalEvent) => void;
  onSearchWeb: () => void;
}) {
  const { spacing } = useTheme();
  return (
    <View style={{ gap: spacing.sm }} testID="organize-events">
      <View style={[styles.row, styles.between]}>
        <Text variant="headline" accessibilityRole="header" style={styles.flex}>
          {t('wishes.events.title')}
        </Text>
        <InfoButton title={t('wishes.events.title')} lines={[t('wishes.events.info')]} testID="organize-events-info" />
      </View>

      {available && events === null ? (
        <View style={styles.row}>
          <Button
            title={busy ? t('wishes.events.busy') : t('wishes.events.find')}
            icon="ticket-outline"
            variant="secondary"
            size="sm"
            accessibilityLabel={t('wishes.events.findA11y')}
            onPress={onFind}
            disabled={busy}
            testID="organize-events-find"
          />
        </View>
      ) : null}

      {events && events.length === 0 ? (
        <Text tone="secondary" testID="organize-events-empty">
          {t('wishes.events.none')}
        </Text>
      ) : null}

      {events && events.length > 0 ? (
        <Card padding="none" testID="organize-events-list">
          {events.map((event, index) => {
            const match = matches.get(event.id);
            const when = `${formatDayShort(event.day)}${event.time ? ` · ${event.time}` : ''}`;
            return (
              <View key={event.id}>
                {index > 0 ? <Divider inset={spacing.lg} /> : null}
                <View style={[styles.row, { gap: spacing.md, paddingHorizontal: spacing.lg, paddingVertical: spacing.sm }]}>
                  <CheckCircle
                    checked={chosen.has(event.id)}
                    onToggle={(next) => onToggle(event, next)}
                    disabled={!event.time}
                    accessibilityLabel={t(event.time ? 'wishes.events.toggleA11y' : 'wishes.events.noTimeA11y', {
                      title: event.title,
                      when,
                    })}
                    testID={`organize-event-${event.id}`}
                  />
                  <View style={[styles.flex, { gap: 2 }]}>
                    <Text variant="footnote" tone="secondary">
                      {when}
                    </Text>
                    <Text variant="body" weight="semibold">
                      {event.title}
                    </Text>
                    {event.venue ? (
                      <Text variant="footnote" tone="secondary">
                        {event.venue}
                      </Text>
                    ) : null}
                    {match ? (
                      <View style={styles.row}>
                        <Badge text={t('wishes.events.forWish', { title: match.title })} tone="success" />
                      </View>
                    ) : null}
                  </View>
                  <Button
                    title={t('wishes.events.open')}
                    variant="ghost"
                    size="sm"
                    accessibilityLabel={t('wishes.events.openA11y', { title: event.title })}
                    onPress={() => onOpen(event)}
                    testID={`organize-event-open-${event.id}`}
                  />
                </View>
              </View>
            );
          })}
        </Card>
      ) : null}

      {events && events.length > 0 ? (
        <Text variant="caption" tone="tertiary" testID="organize-events-source">
          {t('wishes.events.source')}
        </Text>
      ) : null}

      <View style={styles.row}>
        <Button
          title={t('wishes.events.searchWeb')}
          icon="search-outline"
          variant="ghost"
          size="sm"
          accessibilityLabel={t('wishes.events.searchWebA11y')}
          onPress={onSearchWeb}
          testID="organize-events-web"
        />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center' },
  between: { justifyContent: 'space-between' },
  flex: { flex: 1 },
});
