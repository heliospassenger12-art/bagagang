import { router } from 'expo-router';
import type { ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';

import type { TripContext } from '@/data/hooks';
import { session } from '@/data/session';
import type { NewsLine } from '@/domain/news';
import { placePath } from '@/features/discover/discoverDisplay';
import { planEventPath, planningPath, ticketPath, ticketsPath } from '@/features/planning/planDisplay';
import { t, tn } from '@/i18n';
import { Avatar, Button, Card, Icon, PressableScale, Text, useTheme } from '@/ui';

import { useTripNews } from './useTripNews';

/** La nouveauté elle-même quand il n'y en a qu'une ; sinon leur liste, au bon jour. */
function newsHref({ kind, opens, day }: NewsLine, tripId: string): string {
  switch (kind) {
    case 'wish':
      return opens ? placePath(tripId, opens) : `/trip/${tripId}/wishes`;
    case 'move':
    case 'event':
      return opens ? planEventPath(tripId, opens) : `${planningPath(tripId)}${day ? `?day=${day}` : ''}`;
    case 'expense':
    case 'edit':
      return opens ? `/trip/${tripId}/expense/${opens}` : `/trip/${tripId}/expenses`;
    case 'repayment':
      return `/trip/${tripId}/balances`;
    case 'photo':
      return opens ? `/trip/${tripId}/album/${opens}` : `/trip/${tripId}/albums`;
    case 'ticket':
      return opens ? ticketPath(tripId, opens) : ticketsPath(tripId);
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
  const news = useTripNews(trip, me.id);

  const usersById = new Map(members.map((member) => [member.id, member]));
  const { lines } = news;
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
        const author = usersById.get(line.authorId);
        if (!author) return null;
        const what = tn(`trip.news.${line.kind}`, line.count, { name: author.name, title: line.title ?? '' });
        const text = line.title && line.kind !== 'move' ? `${what} : ${line.title}` : what;
        return (
          <PressableScale
            key={`${line.authorId}:${line.kind}`}
            onPress={() => router.push(newsHref(line, tripId))}
            accessibilityRole="button"
            accessibilityLabel={line.detail ? `${text} : ${line.detail}` : text}
            style={[styles.row, { gap: spacing.sm, paddingVertical: spacing.xs, minHeight: 44 }]}
            testID={`trip-news-${line.kind}`}>
            <Avatar name={author.name} color={author.color} avatar={author.avatar} size={28} />
            <View style={styles.flex}>
              <Text variant="subhead" numberOfLines={2}>
                {text}
              </Text>
              {line.detail ? (
                <Text variant="subhead" weight="semibold">
                  {line.detail}
                </Text>
              ) : null}
            </View>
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
