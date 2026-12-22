import { router } from 'expo-router';
import { useMemo, type ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';

import { useRows } from '@/data/db';
import type { TripContext } from '@/data/hooks';
import { session, useSession } from '@/data/session';
import { newsSince, tripNews, type NewsEntry, type NewsKind } from '@/domain/news';
import { canView, canViewMedia } from '@/domain/permissions';
import { t, tn } from '@/i18n';
import { Avatar, Button, Card, Icon, PressableScale, Text, useTheme } from '@/ui';

function newsHref(kind: NewsKind, tripId: string): string {
  switch (kind) {
    case 'wish':
      return `/trip/${tripId}/wishes`;
    case 'event':
      return `/trip/${tripId}/planning`;
    case 'expense':
      return `/trip/${tripId}/expenses`;
    case 'photo':
      return `/trip/${tripId}/albums`;
    case 'ticket':
      return `/trip/${tripId}/tickets`;
  }
}

/**
 * « Quoi de neuf » : ce que les autres ont ajouté depuis ma dernière lecture (« Léa a ajouté 2 envies »).
 * Ne montre que ce que l'identité affichée a le droit de voir. « Vu » range la carte jusqu'aux
 * prochaines nouveautés. La date de lecture reste sur ce téléphone.
 */
export function NewsCard({ ctx, fallback = null }: { ctx: TripContext; /** Affiché quand il n'y a rien de neuf. */ fallback?: ReactNode }) {
  const { trip, tripId, me, members } = ctx;
  const { spacing } = useTheme();
  const seenAt = useSession((state) => state.newsSeenByKey?.[`${tripId}:${me.id}`]);
  const interests = useRows('tripInterests', (row) => row.tripId === tripId, [tripId]);
  const events = useRows('planEvents', (row) => row.tripId === tripId, [tripId]);
  const expenses = useRows('expenses', (row) => row.tripId === tripId, [tripId]);
  const tickets = useRows('tickets', (row) => row.tripId === tripId, [tripId]);
  const albums = useRows('albums', (row) => row.tripId === tripId, [tripId]);
  const media = useRows('media', (row) => row.tripId === tripId, [tripId]);

  const news = useMemo(() => {
    const entries: NewsEntry[] = [];
    for (const row of interests) {
      if (!canView(row, me.id, trip)) continue;
      for (const wish of row.wishes) entries.push({ kind: 'wish', authorId: row.ownerId, at: wish.addedAt, title: wish.name });
      for (const idea of row.ideas ?? []) entries.push({ kind: 'wish', authorId: row.ownerId, at: idea.addedAt, title: idea.title });
    }
    for (const event of events) {
      if (canView(event, me.id, trip)) entries.push({ kind: 'event', authorId: event.ownerId, at: event.createdAt, title: event.title });
    }
    for (const expense of expenses) {
      if (canView(expense, me.id, trip)) entries.push({ kind: 'expense', authorId: expense.ownerId, at: expense.createdAt, title: expense.title });
    }
    for (const ticket of tickets) {
      if (canView(ticket, me.id, trip)) entries.push({ kind: 'ticket', authorId: ticket.ownerId, at: ticket.createdAt, title: ticket.title });
    }
    const albumsById = new Map(albums.map((album) => [album.id, album]));
    for (const item of media) {
      if (canViewMedia(item, albumsById.get(item.albumId), me.id, trip)) entries.push({ kind: 'photo', authorId: item.authorId, at: item.createdAt });
    }
    return tripNews(entries, { me: me.id, since: newsSince(seenAt, new Date()) });
  }, [interests, events, expenses, tickets, albums, media, me.id, trip, seenAt]);

  const usersById = new Map(members.map((member) => [member.id, member]));
  const lines = news.lines.filter((line) => usersById.has(line.authorId));
  if (lines.length === 0) return <>{fallback}</>;

  return (
    <Card testID="trip-news" style={{ gap: spacing.sm }}>
      <View style={[styles.row, { gap: spacing.sm }]}>
        <Icon name="sparkles-outline" size={18} tone="primary" />
        <Text variant="headline" style={styles.flex} accessibilityRole="header">
          {t('trip.news.title')}
        </Text>
        <Button
          title={t('trip.news.seen')}
          variant="ghost"
          size="sm"
          onPress={() => session.markNewsSeen(tripId, me.id, new Date().toISOString())}
          accessibilityLabel={t('trip.news.seenA11y')}
          testID="trip-news-seen"
        />
      </View>
      {lines.map((line) => {
        const author = usersById.get(line.authorId)!;
        const what = tn(`trip.news.${line.kind}`, line.count, { name: author.name });
        const text = line.title ? `${what} : ${line.title}` : what;
        return (
          <PressableScale
            key={`${line.authorId}:${line.kind}`}
            onPress={() => router.push(newsHref(line.kind, tripId))}
            accessibilityRole="button"
            accessibilityLabel={text}
            style={[styles.row, { gap: spacing.sm, paddingVertical: spacing.xs }]}
            testID={`trip-news-${line.kind}`}>
            <Avatar name={author.name} color={author.color} size={28} />
            <Text variant="subhead" style={styles.flex} numberOfLines={2}>
              {text}
            </Text>
            <Icon name="chevron-forward" size={16} tone="tertiary" />
          </PressableScale>
        );
      })}
    </Card>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center' },
  flex: { flex: 1 },
});
