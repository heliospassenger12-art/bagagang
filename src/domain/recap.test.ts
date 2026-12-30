import { GLOBE_WORLD } from '@/data/globe/world';

import { buildGlobeLayer } from './globe';
import { NO_COMPANIONS } from './companions';
import { recapDeparture, recapMap, recapPhotoChoices, tripRecap } from './recap';
import type { Album, MediaItem, PlanEvent, Trip } from './types';

const AT = '2026-06-01T10:00:00.000Z';
const trip = { id: 't', destination: 'Rome', startDate: '2026-06-01', endDate: '2026-06-03', memberIds: ['me', 'lea'], plannedGuests: [] };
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
      companions: NO_COMPANIONS,
      albums,
      media: all,
      events: [event('vol', 'flight', 'me', 'group'), event('colisée', 'activity', 'lea', 'group'), event('surprise', 'activity', 'lea', 'private'), event('resto', 'other', 'me', 'private')],
    });
    expect(recap).toEqual({ days: 3, travellers: 2, steps: 2, photos: 4 });
  });

  it('compte tout le monde : personnes prévues et enfants, sans compter deux fois les mêmes', () => {
    const count = (alone: Pick<Trip, 'plannedGuests'> & Partial<Pick<Trip, 'memberIds'>>, said: Partial<typeof NO_COMPANIONS> = {}) =>
      tripRecap({ trip: { ...trip, memberIds: ['me'], ...alone }, viewerId: 'me', companions: { ...NO_COMPANIONS, ...said }, events: [], media: [], albums: [] }).travellers;
    const chloe = [{ id: 'g1', name: 'Chloé' }];
    expect(count({ plannedGuests: [] })).toBe(1);
    expect(count({ plannedGuests: chloe })).toBe(2);
    expect(count({ plannedGuests: chloe }, { adult: 2 })).toBe(2);
    expect(count({ plannedGuests: chloe }, { adult: 2, child: 1, baby: 1, dog: 1 })).toBe(4);
    expect(count({ plannedGuests: [], memberIds: ['me', 'lea', 'tom'] }, { adult: 2 })).toBe(3);
  });

  it('road trip : ses étapes, comme sur l’accueil', () => {
    const recap = tripRecap({ trip: { ...trip, destination: 'Lisbonne (3 nuits) → Evora → Sagres (Faro) → Lagos' }, viewerId: 'me', companions: NO_COMPANIONS, events: [event('visite', 'activity', 'me', 'group')], media: [], albums: [] });
    expect(recap.steps).toBe(4);
  });

  it('fond de l’image : mes photos seulement, jamais celle d’un autre ni une vidéo', () => {
    expect(recapPhotoChoices(all, albums, trip, 'me').map((item) => item.id)).toEqual(['c', 'e']);
    expect(recapPhotoChoices(all, albums, trip, 'stranger')).toEqual([]);
  });
});

describe('carte du trajet', () => {
  const ROME = { latitude: 41.9, longitude: 12.5 };
  const flight = (id: string, ownerId: string, visibility: 'private' | 'group', extra: Partial<PlanEvent> = {}): PlanEvent =>
    ({ ...event(id, 'flight', ownerId, visibility), startsAt: AT, latitude: 49.0097, longitude: 2.5479, ...extra }) as PlanEvent;
  const from = (events: PlanEvent[]) => recapDeparture({ trip, viewerId: 'me', events, subgroups: [], firstStop: ROME });

  it('part du premier trajet où je vais, arrondi à une dizaine de kilomètres', () => {
    const point = from([flight('retour', 'me', 'group', { startsAt: '2026-06-03T10:00:00.000Z', latitude: 41.8 }), flight('aller', 'lea', 'group')]);
    expect(point?.latitude).toBeCloseTo(49, 5);
    expect(point?.longitude).toBeCloseTo(2.5, 5);
  });

  it('jamais le trajet privé d’un autre, ni celui où je ne vais pas, ni un petit trajet sur place', () => {
    expect(from([flight('secret', 'lea', 'private')])).toBeNull();
    expect(from([flight('sans moi', 'lea', 'group', { attendeeMode: 'people', attendeeIds: ['lea'] })])).toBeNull();
    expect(from([flight('navette', 'me', 'group', { latitude: 41.8, longitude: 12.24 })])).toBeNull();
    expect(from([flight('pas placé', 'me', 'group', { latitude: null, longitude: null })])).toBeNull();
  });

  it('dessine les étapes dans le cadre ; un trait seulement s’il y en a plusieurs', () => {
    const layer = buildGlobeLayer(GLOBE_WORLD.low);
    const map = recapMap([{ latitude: 49, longitude: 2.5 }, ROME], layer, 160, 150);
    expect(map?.route).toMatch(/^M/);
    expect(map?.lands.join('')).not.toBe('');
    for (const stop of map?.stops ?? []) {
      expect(stop.x).toBeGreaterThan(8);
      expect(stop.x).toBeLessThan(152);
      expect(stop.y).toBeGreaterThan(8);
      expect(stop.y).toBeLessThan(142);
    }
    expect(recapMap([ROME], layer, 160, 150)?.route).toBe('');
    expect(recapMap([], layer, 160, 150)).toBeNull();
  });
});
