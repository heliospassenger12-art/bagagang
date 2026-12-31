/** « Quitter le voyage » : ce qui n'est que chez moi est compté et annoncé ; rien d'un autre n'est deviné. */
import { makeAlbum, makeTrip } from '@/domain/testing';
import type { Checklist, MediaItem, Montage, Postcard, Ticket } from '@/domain/types';

import { tripLeaveMessage, type LeaveRows } from './tripLeaveMessage';

const trip = makeTrip({ id: 'lyon', memberIds: ['ines', 'camille'], createdBy: 'camille' });
const none: LeaveRows = { albums: [], media: [], postcards: [], montages: [], tickets: [], checklists: [], uploaded: [] };
const photo = (id: string, albumId: string, authorId = 'ines', kind: 'photo' | 'video' = 'photo') =>
  ({ id, tripId: 'lyon', albumId, authorId, kind, file: `media/${id}.jpg` }) as MediaItem;
const own = <T,>(id: string, ownerId = 'ines', visibility = 'private') => ({ id, tripId: 'lyon', ownerId, visibility, sharedWith: [] }) as unknown as T;
const mine = makeAlbum({ id: 'secret', tripId: 'lyon', ownerId: 'ines', visibility: 'private' });
const ours = makeAlbum({ id: 'groupe', tripId: 'lyon', ownerId: 'camille', visibility: 'group' });

it('rien de privé : la phrase simple, sans liste vide', () => {
  const text = tripLeaveMessage(trip, 'ines', none);
  expect(text).toContain('Vous ne verrez plus ce voyage.');
  expect(text).not.toContain('Vous perdrez');
  expect(text).not.toContain('Enregistrez');
});

it('l’album privé, les billets et les cartes privés sont annoncés, avec le conseil d’enregistrer', () => {
  const text = tripLeaveMessage(trip, 'ines', {
    ...none,
    albums: [mine, ours],
    media: [photo('a', 'secret'), photo('b', 'secret'), photo('c', 'groupe'), photo('d', 'secret', 'ines', 'video')],
    tickets: [own<Ticket>('t')],
    postcards: [own<Postcard>('p')],
    // Partie en ligne ou non, une photo privée n'est visible que par moi : elle disparaît avec le voyage.
    uploaded: ['lyon/media/a.jpg', 'lyon/media/c.jpg'],
  });
  expect(text).toContain('Vous perdrez ce qui n’est que chez vous : 2 photos, 1 vidéo, 1 carte postale et 1 billet.');
  expect(text).toContain('Enregistrez d’abord dans Photos');
});

it('une photo partagée mais jamais partie de cet appareil est comptée', () => {
  const text = tripLeaveMessage(trip, 'ines', { ...none, albums: [ours], media: [photo('c', 'groupe'), photo('v', 'groupe', 'ines', 'video')], uploaded: ['lyon/media/c.jpg'] });
  expect(text).toContain('chez vous : 1 vidéo.');
});

it('seulement un billet ou une liste : pas de conseil sur Photos', () => {
  const text = tripLeaveMessage(trip, 'ines', { ...none, tickets: [own<Ticket>('t')], checklists: [own<Checklist>('l'), own<Checklist>('m')] });
  expect(text).toContain('chez vous : 1 billet et 2 listes.');
  expect(text).not.toContain('Enregistrez');
});

it('ce qui est à un autre, partagé, ou d’un autre voyage n’est jamais compté', () => {
  const text = tripLeaveMessage(trip, 'ines', {
    ...none,
    albums: [mine, ours],
    media: [photo('x', 'groupe', 'camille')],
    montages: [own<Montage>('f', 'camille')],
    postcards: [own<Postcard>('p', 'ines', 'group')],
    tickets: [{ ...own<Ticket>('t'), tripId: 'rome' }],
  });
  expect(text).not.toContain('Vous perdrez');
});
