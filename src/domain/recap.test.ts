import { recapPhotoChoices, tripRecap } from './recap';
import type { Album, MediaItem, PlanEvent } from './types';

const AT = '2026-06-01T10:00:00.000Z';
const trip = { id: 't', startDate: '2026-06-01', endDate: '2026-06-03', memberIds: ['me', 'lea'] };
const album = (id: string, ownerId: string, visibility: 'private' | 'group'): Album =>
  ({ id, tripId: 't', ownerId, visibility, sharedWith: [], createdAt: AT, updatedAt: AT, name: id, coverMediaId: null }) as unknown as Album;
const media = (id: string, albumId: string, authorId: string, kind: 'photo' | 'video' = 'photo', takenAt = AT): MediaItem =>
  ({ id, tripId: 't', albumId, authorId, kind, takenAt, createdAt: AT, updatedAt: AT, file: `media/${id}.jpg`, thumbnailFile: null, favoriteBy: [] }) as unknown as MediaItem;
const event = (id: string, type: PlanEvent['type'], ownerId: string, visibility: 'private' | 'group'): PlanEvent =>
  ({ id, tripId: 't', type, ownerId, visibility, sharedWith: [], createdAt: AT, updatedAt: AT, title: id }) as unknown as PlanEvent;

const albums = [album('commun', 'lea', 'group'), album('secret', 'lea', 'private'), album('moi', 'me', 'private')];
const all = [media('a', 'commun', 'lea'), media('b', 'secret', 'lea'), media('c', 'moi', 'me', 'photo', '2026-06-02T10:00:00.000Z'), media('d', 'commun', 'me', 'video'), media('e', 'commun', 'me')];

describe('résumé du voyage', () => {
  it('ne compte que ce que je vois ; les transports et logements ne sont pas des étapes', () => {
    const recap = tripRecap({
      trip,
      viewerId: 'me',
      albums,
      media: all,
      events: [event('vol', 'flight', 'me', 'group'), event('colisée', 'activity', 'lea', 'group'), event('surprise', 'activity', 'lea', 'private'), event('resto', 'other', 'me', 'private')],
    });
    expect(recap).toEqual({ days: 3, travellers: 2, steps: 2, photos: 4 });
  });

  it('fond de l’image : mes photos seulement, jamais celle d’un autre ni une vidéo', () => {
    expect(recapPhotoChoices(all, albums, trip, 'me').map((item) => item.id)).toEqual(['c', 'e']);
    expect(recapPhotoChoices(all, albums, trip, 'stranger')).toEqual([]);
  });
});
