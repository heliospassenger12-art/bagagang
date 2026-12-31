import { useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { webSearchUrl } from '@/data/transport/build';
import { photoCredit } from '@/domain/placePhotos';
import type { StayEvent } from '@/domain/seasonalEvents';
import type { ID } from '@/domain/types';
import { errorMessage } from '@/features/common/errorMessage';
import { t } from '@/i18n';
import { addIdeas } from '@/services/discover';
import { haptics } from '@/services/haptics';
import { openEventLink } from '@/services/localEvents';
import { catalogPhoto } from '@/services/placePhotos';
import { a11yState, Badge, Button, Card, Icon, PressableScale, RemoteImage, Text, useTheme, useToast } from '@/ui';

import { seasonalSearchQuery, seasonalWhen } from './seasonalDisplay';

/**
 * Un rendez-vous ÉPHÉMÈRE (fête, festival, marché…) : nom et période toujours visibles, le reste se déplie.
 * « Ajouter à mes envies » l'écrit dans SA liste d'envies ; « Vérifier les dates » ouvre une recherche web
 * neutre (l'app ne connaît que la règle habituelle, jamais la date d'une édition).
 */
export function SeasonalEventCard({
  item,
  cityName,
  tripId,
  meId,
  during,
  onWished,
}: {
  item: StayEvent;
  cityName: string;
  tripId: ID;
  meId: ID;
  /** Le rendez-vous croise les dates du séjour. */
  during: boolean;
  /** Ajouté à mes envies : l'écran dit qui les voit. */
  onWished: () => void;
}) {
  const { colors, radius, spacing } = useTheme();
  const toast = useToast();
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const { event, occurrence } = item;
  const when = seasonalWhen(event, occurrence);
  const kind = t(`discover.seasonal.kind.${event.kind}`);
  const hint = during && !occurrence.exact ? t('discover.seasonal.maybe') : t('discover.seasonal.verify');

  const wish = async () => {
    setBusy(true);
    try {
      const added = await addIdeas(tripId, event.name, meId);
      haptics.success();
      if (added > 0) onWished();
      else toast.show(t('discover.seasonal.alreadyWished'));
    } catch (error) {
      toast.show(errorMessage(error), { tone: 'danger' });
    } finally {
      setBusy(false);
    }
  };

  const search = async () => {
    const opened = await openEventLink(webSearchUrl(seasonalSearchQuery(event, cityName, occurrence)));
    if (!opened) toast.show(t('wishes.events.cannotOpen'), { tone: 'danger' });
  };

  const photo = catalogPhoto(`event-${event.id}`);
  const [photoFailed, setPhotoFailed] = useState(false);

  return (
    <Card padding="none">
      {photo && !photoFailed ? (
        <RemoteImage
          source={{ uri: photo.url }}
          style={[styles.photo, { borderTopLeftRadius: radius.lg, borderTopRightRadius: radius.lg, backgroundColor: colors.surfaceAlt }]}
          resizeMode="cover"
          onError={() => setPhotoFailed(true)}
          accessibilityIgnoresInvertColors
          testID={`seasonal-photo-${event.id}`}
        />
      ) : null}
      <PressableScale
        onPress={() => setOpen(!open)}
        scaleTo={0.98}
        accessibilityRole="button"
        accessibilityLabel={`${event.name}. ${t('discover.seasonal.badge')}, ${kind}. ${when}. ${hint}`}
        {...a11yState({ expanded: open })}
        style={{ gap: spacing.sm, padding: spacing.lg }}
        testID={`seasonal-${event.id}`}>
        <View style={[styles.row, { gap: spacing.sm }]}>
          <Badge text={t('discover.seasonal.badge')} tone="accent" />
          <Badge text={kind} />
          <View style={styles.flex} />
          <Icon name={open ? 'chevron-up' : 'chevron-down'} size={18} tone="tertiary" />
        </View>
        <Text variant="headline">{event.name}</Text>
        <View style={[styles.row, { gap: spacing.xs }]}>
          <Icon name="calendar-outline" size={16} tone="secondary" />
          <Text variant="subhead" weight="semibold" style={styles.flex} testID={`seasonal-when-${event.id}`}>
            {when}
          </Text>
        </View>
        <Text variant="footnote" tone="secondary">
          {hint}
        </Text>
      </PressableScale>
      {open ? (
        <View style={{ gap: spacing.sm, paddingHorizontal: spacing.lg, paddingBottom: spacing.lg }} testID={`seasonal-more-${event.id}`}>
          <Text tone="secondary">{event.description}</Text>
          {event.years ? (
            <Text variant="footnote" tone="secondary">
              {t(`discover.seasonal.years.${event.years}`)}
            </Text>
          ) : null}
          {event.join ? (
            <View style={[styles.row, { gap: spacing.xs }]} testID={`seasonal-join-${event.id}`}>
              <Icon name="walk-outline" size={16} tone="accent" />
              <Text variant="footnote" weight="medium" style={styles.flex}>
                {t('discover.seasonal.join')}
              </Text>
            </View>
          ) : null}
          <View style={[styles.row, styles.wrap, { gap: spacing.sm }]}>
            <Button
              title={t('discover.seasonal.wish')}
              icon="heart-outline"
              size="sm"
              onPress={() => void wish()}
              disabled={busy}
              accessibilityLabel={t('discover.seasonal.wishA11y', { name: event.name })}
              testID={`seasonal-wish-${event.id}`}
            />
            <Button
              title={t('discover.seasonal.search')}
              icon="search-outline"
              variant="ghost"
              size="sm"
              onPress={() => void search()}
              accessibilityLabel={t('discover.seasonal.searchA11y', { name: event.name })}
              testID={`seasonal-search-${event.id}`}
            />
          </View>
          <Text variant="caption" tone="tertiary">
            {t('discover.place.wikipediaText', { title: event.wikipedia })}
          </Text>
          {photo && !photoFailed ? (
            <Text variant="caption" tone="tertiary">
              {t('discover.place.photoCredit', { credit: photoCredit(photo) })}
            </Text>
          ) : null}
        </View>
      ) : null}
    </Card>
  );
}

const styles = StyleSheet.create({
  photo: { width: '100%', height: 140 },
  row: { flexDirection: 'row', alignItems: 'center' },
  wrap: { flexWrap: 'wrap' },
  flex: { flex: 1 },
});
