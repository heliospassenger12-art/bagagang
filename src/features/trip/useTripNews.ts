import { useMemo } from 'react';

import { useRows } from '@/data/db';
import { useSession } from '@/data/session';
import { editedExpenseNews, newsSince, tripNews, type NewsEntry, type NewsLine } from '@/domain/news';
import { canView, canViewMedia } from '@/domain/permissions';
import type { ID, Trip } from '@/domain/types';

/** Ce que les AUTRES ont ajouté depuis ma dernière lecture, seulement ce que j'ai le droit de voir. */
export function useTripNews(trip: Trip, meId: ID): { lines: NewsLine[]; total: number } {
  const seenAt = useSession((state) => state.newsSeenByKey?.[`${trip.id}:${meId}`]);
  const interests = useRows('tripInterests', (row) => row.tripId === trip.id, [trip.id]);
  const events = useRows('planEvents', (row) => row.tripId === trip.id, [trip.id]);
  const expenses = useRows('expenses', (row) => row.tripId === trip.id, [trip.id]);
  const tickets = useRows('tickets', (row) => row.tripId === trip.id, [trip.id]);
  const albums = useRows('albums', (row) => row.tripId === trip.id, [trip.id]);
  const media = useRows('media', (row) => row.tripId === trip.id, [trip.id]);

  return useMemo(() => {
    const since = newsSince(seenAt, new Date());
    const entries: NewsEntry[] = editedExpenseNews(expenses.filter((expense) => canView(expense, meId, trip)), { me: meId, since });
    for (const row of interests) {
      if (!canView(row, meId, trip)) continue;
      for (const wish of row.wishes) entries.push({ kind: 'wish', authorId: row.ownerId, at: wish.addedAt, title: wish.name });
      for (const idea of row.ideas ?? []) entries.push({ kind: 'wish', authorId: row.ownerId, at: idea.addedAt, title: idea.title });
    }
    for (const event of events) {
      if (canView(event, meId, trip)) entries.push({ kind: 'event', authorId: event.ownerId, at: event.createdAt, title: event.title });
    }
    for (const expense of expenses) {
      if (canView(expense, meId, trip)) entries.push({ kind: 'expense', authorId: expense.ownerId, at: expense.createdAt, title: expense.title });
    }
    for (const ticket of tickets) {
      if (canView(ticket, meId, trip)) entries.push({ kind: 'ticket', authorId: ticket.ownerId, at: ticket.createdAt, title: ticket.title });
    }
    const albumsById = new Map(albums.map((album) => [album.id, album]));
    for (const item of media) {
      if (canViewMedia(item, albumsById.get(item.albumId), meId, trip)) entries.push({ kind: 'photo', authorId: item.authorId, at: item.createdAt });
    }
    // Quelqu'un qui n'est plus du voyage n'a plus de nouvelles à donner.
    return tripNews(entries.filter((entry) => trip.memberIds.includes(entry.authorId)), { me: meId, since });
  }, [interests, events, expenses, tickets, albums, media, meId, trip, seenAt]);
}
