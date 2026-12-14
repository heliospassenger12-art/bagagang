import { visibleSlotCount } from './postcardEdit';
import { defaultPostcardPhotoIds, fillEmptySlots } from './postcardDefaults';
import { createBlankDesign } from './postcards';
import { makeAlbum, makeTrip } from './testing';
import type { MediaItem } from './types';

const trip = makeTrip({ id: 'trip-1', memberIds: ['me', 'lea', 'malik'] });

function photo(id: string, albumId: string, authorId: string, overrides: Partial<MediaItem> = {}): MediaItem {
  return {
    id,
    createdAt: '2027-05-12T10:00:00.000Z',
    updatedAt: '2027-05-12T10:00:00.000Z',
    tripId: 'trip-1',
    albumId,
    kind: 'photo',
    file: `media/${id}.jpg`,
    thumbnailFile: null,
    width: 1600,
    height: 1200,
    durationMs: null,
    sizeBytes: null,
    authorId,
    takenAt: '2027-05-12T10:00:00.000Z',
    favoriteBy: [],
    ...overrides,
  };
}

const albums = [
  makeAlbum({ id: 'mien', ownerId: 'me', visibility: 'private' }),
  makeAlbum({ id: 'commun', ownerId: 'lea', visibility: 'group', coverMediaId: 'couverture' }),
  makeAlbum({ id: 'prive-lea', ownerId: 'lea', visibility: 'private' }),
  makeAlbum({ id: 'lea-malik', ownerId: 'lea', visibility: 'custom', sharedWith: ['malik'] }),
];

const media = [
  photo('ancienne', 'mien', 'me', { takenAt: '2027-05-12T08:00:00.000Z' }),
  photo('recente', 'mien', 'me', { takenAt: '2027-05-13T08:00:00.000Z' }),
  photo('favorite', 'mien', 'me', { takenAt: '2027-05-12T07:00:00.000Z', favoriteBy: ['me'] }),
  photo('couverture', 'commun', 'me', { takenAt: '2027-05-12T06:00:00.000Z' }),
  photo('de-lea', 'commun', 'lea', { takenAt: '2027-05-14T08:00:00.000Z' }),
  photo('prive-de-lea', 'prive-lea', 'lea'),
  photo('video', 'mien', 'me', { kind: 'video', takenAt: '2027-05-15T08:00:00.000Z' }),
  photo('autre-voyage', 'mien', 'me', { tripId: 'trip-2' }),
  photo('orpheline', 'album-disparu', 'me'),
];

describe('defaultPostcardPhotoIds', () => {
  it('ne prend que ses propres photos visibles : couverture, favoris, puis les plus récentes', () => {
    expect(defaultPostcardPhotoIds({ albums, media }, 'me', trip, 10)).toEqual(['couverture', 'favorite', 'recente', 'ancienne']);
    expect(defaultPostcardPhotoIds({ albums, media }, 'me', trip, 2)).toEqual(['couverture', 'favorite']);
  });

  it('ne choisit jamais d’office la photo d’un autre (accord nécessaire), ni une photo privée d’un autre', () => {
    // Léa : sa photo de l'album commun et sa photo privée, jamais celles de « me ».
    expect(defaultPostcardPhotoIds({ albums, media }, 'lea', trip, 10)).toEqual(['de-lea', 'prive-de-lea']);
    // Malik n'a aucune photo : la carte reste comme avant.
    expect(defaultPostcardPhotoIds({ albums, media }, 'malik', trip, 10)).toEqual([]);
  });

  it('rien pour une personne hors du voyage, sans identité ou sans place', () => {
    expect(defaultPostcardPhotoIds({ albums, media }, 'intrus', trip, 10)).toEqual([]);
    expect(defaultPostcardPhotoIds({ albums, media }, null, trip, 10)).toEqual([]);
    expect(defaultPostcardPhotoIds({ albums, media }, 'me', null, 10)).toEqual([]);
    expect(defaultPostcardPhotoIds({ albums, media }, 'me', trip, 0)).toEqual([]);
  });

  it('une ancienne participante ne retrouve pas ses photos d’un album partagé', () => {
    const left = makeTrip({ id: 'trip-1', memberIds: ['lea', 'malik'] });
    expect(defaultPostcardPhotoIds({ albums, media }, 'me', left, 10)).toEqual(['favorite', 'recente', 'ancienne']);
  });
});

describe('fillEmptySlots', () => {
  const pic = (file: string) => ({ file, width: 100, height: 100 });

  it('remplit les emplacements visibles vides, dans l’ordre, sans dépasser', () => {
    const design = createBlankDesign();
    const count = visibleSlotCount(design);
    const filled = fillEmptySlots(design, [pic('a'), pic('b'), pic('c'), pic('d'), pic('e'), pic('f'), pic('g')]);
    const files = filled.front.photos.map((slot) => slot.photo?.file ?? null);
    expect(files.slice(0, count)).toEqual(['a', 'b', 'c', 'd', 'e', 'f', 'g'].slice(0, count));
    expect(files.slice(count).every((file) => file === null)).toBe(true);
  });

  it('ne remplace pas une photo déjà posée et ne change rien sans photo', () => {
    const design = fillEmptySlots(createBlankDesign(), [pic('deja')]);
    expect(fillEmptySlots(design, [])).toBe(design);
    expect(fillEmptySlots(design, [pic('nouvelle')]).front.photos[0].photo?.file).toBe('deja');
  });

  it('ne pose pas deux fois la même photo', () => {
    const design = { ...createBlankDesign(), front: { ...createBlankDesign().front, layout: 'duo' as const } };
    const once = fillEmptySlots(design, [pic('a')]);
    const again = fillEmptySlots(once, [pic('a'), pic('b')]);
    expect(again.front.photos.slice(0, 2).map((slot) => slot.photo?.file)).toEqual(['a', 'b']);
  });
});
