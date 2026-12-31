import { useMemo } from 'react';

import { useRows } from '@/data/db';
import { useSession } from '@/data/session';
import { eventDay } from '@/domain/eventTime';
import { addedExpenseNews, editedExpenseNews, movedEventNews, newsSince, tripNews, type NewsEntry, type NewsLine } from '@/domain/news';
import { canView, canViewMedia } from '@/domain/permissions';
import type { ID, Trip } from '@/domain/types';
import { findPlace } from '@/features/discover/discoverDisplay';
import { moveLine } from '@/features/planning/planModel';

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
    const [seenEvents, seenExpenses] = [events.filter((event) => canView(event, meId, trip)), expenses.filter((expense) => canView(expense, meId, trip))];
    const entries: NewsEntry[] = [
      ...movedEventNews(seenEvents, { me: meId, since, describe: moveLine }),
      ...editedExpenseNews(seenExpenses, { me: meId, since }),
      ...addedExpenseNews(seenExpenses, meId),
    ];
    for (const row of interests) {
      if (!canView(row, meId, trip)) continue;
      // Une envie d'une ancienne version, sur un lieu que ce téléphone n'a jamais chargé, n'a pas de fiche : on ouvre la liste.
      for (const wish of row.wishes) entries.push({ kind: 'wish', authorId: row.ownerId, at: wish.addedAt, title: wish.name, opens: wish.kind || findPlace(wish.placeId) ? wish.placeId : undefined });
      for (const idea of row.ideas ?? []) entries.push({ kind: 'wish', authorId: row.ownerId, at: idea.addedAt, title: idea.title });
    }
    for (const event of seenEvents) {
      entries.push({ kind: 'event', authorId: event.ownerId, at: event.createdAt, title: event.title, opens: event.id, day: eventDay(event) });
    }
    for (const ticket of tickets) {
      if (canView(ticket, meId, trip)) entries.push({ kind: 'ticket', authorId: ticket.ownerId, at: ticket.createdAt, title: ticket.title, opens: ticket.id });
    }
    const albumsById = new Map(albums.map((album) => [album.id, album]));
    for (const item of media) {
      if (canViewMedia(item, albumsById.get(item.albumId), meId, trip)) entries.push({ kind: 'photo', authorId: item.authorId, at: item.createdAt, opens: item.albumId });
    }
    // Quelqu'un qui n'est plus du voyage n'a plus de nouvelles à donner.
    return tripNews(entries.filter((entry) => trip.memberIds.includes(entry.authorId)), { me: meId, since });
  }, [interests, events, expenses, tickets, albums, media, meId, trip, seenAt]);
}
