import type { Album, MediaItem, Trip } from '@/domain/types';

import {
  buildShareSelection,
  canShareNow,
  consentKey,
  consentMediaIds,
  parseIdList,
  resolveRequestedIds,
  sourceAlbums,
  summarizeExcluded,
} from './shareSelection';

const NOW = '2026-12-13T10:00:00.000Z';
const trip: Pick<Trip, 'id' | 'memberIds'> = { id: 'trip', memberIds: ['camille', 'lea', 'malik'] };

function album(id: string, ownerId: string, visibility: Album['visibility'], sharedWith: string[] = []): Album {
  return {
    id,
    createdAt: NOW,
    updatedAt: NOW,
    tripId: 'trip',
    name: id,
    description: '',
    coverMediaId: null,
    coverKey: 'city',
    ownerId,
    visibility,
    sharedWith,
  } as Album;
}

function media(id: string, albumId: string, authorId: string, extra: Partial<MediaItem> = {}): MediaItem {
  return {
    id,
    createdAt: NOW,
    updatedAt: NOW,
    tripId: 'trip',
    albumId,
    kind: 'photo',
    file: `media/${id}.jpg`,
    thumbnailFile: null,
    width: 1200,
    height: 800,
    durationMs: null,
    sizeBytes: null,
    authorId,
    takenAt: NOW,
    favoriteBy: [],
    ...extra,
  } as MediaItem;
}

const albums = [
  album('mine', 'camille', 'private'),
  album('group', 'lea', 'group'),
  album('lea-private', 'lea', 'private'),
  album('custom-without-me', 'lea', 'custom', ['malik']),
];

describe('parseIdList', () => {
  it('découpe, nettoie et dédoublonne', () => {
    expect(parseIdList('a, b,,a')).toEqual(['a', 'b']);
    expect(parseIdList(['a,b', 'c'])).toEqual(['a', 'b', 'c']);
    expect(parseIdList(undefined)).toEqual([]);
  });
});

describe('resolveRequestedIds', () => {
  const rows = [
    media('old', 'mine', 'camille', { takenAt: '2026-12-01T10:00:00.000Z' }),
    media('new', 'mine', 'camille', { takenAt: '2026-12-05T10:00:00.000Z' }),
    media('other', 'group', 'lea'),
  ];

  it('garde l’ordre des identifiants de l’URL', () => {
    expect(resolveRequestedIds({ mediaIds: ['old', 'new'], albumId: 'group', media: rows })).toEqual(['old', 'new']);
  });

  it('prend tout l’album, du plus récent au plus ancien', () => {
    expect(resolveRequestedIds({ mediaIds: [], albumId: 'mine', media: rows })).toEqual(['new', 'old']);
  });

  it('ne propose rien sans paramètre', () => {
    expect(resolveRequestedIds({ mediaIds: [], albumId: null, media: rows })).toEqual([]);
  });
});

describe('buildShareSelection', () => {
  it('laisse passer mes médias sans demander d’accord', () => {
    const rows = [media('a', 'mine', 'camille'), media('b', 'group', 'camille')];
    const selection = buildShareSelection({ requestedIds: ['a', 'b'], media: rows, albums, userId: 'camille', trip });
    expect(selection.shareable.map((item) => item.id)).toEqual(['a', 'b']);
    expect(selection.needsConsentFrom).toEqual([]);
    expect(selection.excluded).toEqual([]);
    expect(selection.overLimit).toBe(0);
  });

  it('exclut le média d’un album privé d’un autre, et dit pourquoi', () => {
    const rows = [media('a', 'mine', 'camille'), media('secret', 'lea-private', 'lea')];
    const selection = buildShareSelection({
      requestedIds: ['a', 'secret'],
      media: rows,
      albums,
      userId: 'camille',
      trip,
    });
    expect(selection.shareable.map((item) => item.id)).toEqual(['a']);
    expect(selection.excluded).toEqual([{ mediaId: 'secret', reason: 'private-of-other' }]);
  });

  it('exclut même MA photo rangée dans l’album privé d’un autre (je ne le vois plus)', () => {
    const rows = [media('mine-there', 'lea-private', 'camille')];
    const selection = buildShareSelection({ requestedIds: ['mine-there'], media: rows, albums, userId: 'camille', trip });
    expect(selection.shareable).toEqual([]);
    expect(selection.excluded).toEqual([{ mediaId: 'mine-there', reason: 'private-of-other' }]);
  });

  it('exclut un album partagé à d’autres que moi, un média supprimé et un album introuvable', () => {
    const rows = [media('x', 'custom-without-me', 'lea'), media('orphan', 'gone', 'camille')];
    const selection = buildShareSelection({
      requestedIds: ['x', 'deleted', 'orphan'],
      media: rows,
      albums,
      userId: 'camille',
      trip,
    });
    expect(selection.shareable).toEqual([]);
    expect(selection.excluded).toEqual([
      { mediaId: 'x', reason: 'not-visible' },
      { mediaId: 'deleted', reason: 'missing' },
      { mediaId: 'orphan', reason: 'not-visible' },
    ]);
    expect(summarizeExcluded(selection.excluded)).toEqual({ total: 3, missing: 1, notVisible: 2, privateOfOther: 0 });
  });

  it('refuse un média d’un autre voyage glissé dans l’URL', () => {
    const rows = [media('elsewhere', 'mine', 'camille', { tripId: 'other-trip' })];
    const selection = buildShareSelection({ requestedIds: ['elsewhere'], media: rows, albums, userId: 'camille', trip });
    expect(selection.shareable).toEqual([]);
    expect(selection.excluded).toEqual([{ mediaId: 'elsewhere', reason: 'not-visible' }]);
  });

  it('n’autorise rien à une identité qui ne participe pas au voyage', () => {
    const rows = [media('a', 'group', 'lea')];
    const selection = buildShareSelection({ requestedIds: ['a'], media: rows, albums, userId: 'intrus', trip });
    expect(selection.shareable).toEqual([]);
    expect(selection.excluded).toEqual([{ mediaId: 'a', reason: 'not-visible' }]);
  });

  it('regroupe par auteur les médias des autres qui demandent un accord', () => {
    const rows = [
      media('a', 'group', 'camille'),
      media('b', 'group', 'lea'),
      media('c', 'group', 'malik', { kind: 'video' }),
      media('d', 'group', 'lea'),
    ];
    const selection = buildShareSelection({
      requestedIds: ['a', 'b', 'c', 'd'],
      media: rows,
      albums,
      userId: 'camille',
      trip,
    });
    expect(selection.shareable).toHaveLength(4);
    expect(selection.needsConsentFrom).toEqual([
      { authorId: 'lea', mediaIds: ['b', 'd'], photos: 2, videos: 0 },
      { authorId: 'malik', mediaIds: ['c'], photos: 0, videos: 1 },
    ]);
    expect(consentMediaIds(selection)).toEqual(['b', 'd', 'c']);
  });

  it('dépend de l’identité affichée : Léa n’a besoin d’aucun accord pour ses propres photos', () => {
    const rows = [media('b', 'group', 'lea'), media('secret', 'lea-private', 'lea')];
    const selection = buildShareSelection({ requestedIds: ['b', 'secret'], media: rows, albums, userId: 'lea', trip });
    expect(selection.shareable.map((item) => item.id)).toEqual(['b', 'secret']);
    expect(selection.needsConsentFrom).toEqual([]);
  });

  it('garde les 10 premiers et compte le surplus', () => {
    const rows = Array.from({ length: 13 }, (_, index) => media(`m${index}`, 'mine', 'camille'));
    const ids = rows.map((item) => item.id);
    const selection = buildShareSelection({ requestedIds: ids, media: rows, albums, userId: 'camille', trip });
    expect(selection.shareable.map((item) => item.id)).toEqual(ids.slice(0, 10));
    expect(selection.overLimit).toBe(3);
  });

  it('retire les médias écartés à la main avant d’appliquer la limite', () => {
    const rows = [media('a', 'group', 'camille'), media('b', 'group', 'lea'), media('c', 'group', 'camille')];
    const selection = buildShareSelection({
      requestedIds: ['a', 'b', 'c'],
      media: rows,
      albums,
      userId: 'camille',
      trip,
      removedIds: new Set(['b']),
      max: 2,
    });
    expect(selection.shareable.map((item) => item.id)).toEqual(['a', 'c']);
    expect(selection.needsConsentFrom).toEqual([]);
    expect(selection.overLimit).toBe(0);
    // Un retrait volontaire n'est pas une exclusion.
    expect(selection.excluded).toEqual([]);
  });

  it('ignore les doublons de l’URL', () => {
    const rows = [media('a', 'mine', 'camille')];
    const selection = buildShareSelection({ requestedIds: ['a', 'a'], media: rows, albums, userId: 'camille', trip });
    expect(selection.shareable).toHaveLength(1);
  });
});

describe('canShareNow', () => {
  const rows = [media('a', 'group', 'camille'), media('b', 'group', 'lea')];
  const withConsent = buildShareSelection({ requestedIds: ['a', 'b'], media: rows, albums, userId: 'camille', trip });

  it('refuse une sélection vide', () => {
    expect(canShareNow({ shareable: [], needsConsentFrom: [] }, null)).toBe(false);
  });

  it('accepte directement quand tout est à moi', () => {
    const mine = buildShareSelection({ requestedIds: ['a'], media: rows, albums, userId: 'camille', trip });
    expect(canShareNow(mine, null)).toBe(true);
  });

  it('exige la confirmation de l’accord, pour exactement ces médias', () => {
    expect(canShareNow(withConsent, null)).toBe(false);
    expect(canShareNow(withConsent, consentKey(withConsent))).toBe(true);
  });

  it('annule la confirmation si les médias concernés changent', () => {
    const confirmed = consentKey(withConsent);
    const more = [...rows, media('c', 'group', 'malik')];
    const changed = buildShareSelection({ requestedIds: ['a', 'b', 'c'], media: more, albums, userId: 'camille', trip });
    expect(canShareNow(changed, confirmed)).toBe(false);
  });
});

describe('sourceAlbums', () => {
  it('liste les albums d’origine sans doublon', () => {
    const rows = [media('a', 'group', 'camille'), media('b', 'mine', 'camille'), media('c', 'group', 'lea')];
    expect(sourceAlbums(rows, albums).map((item) => item.id)).toEqual(['group', 'mine']);
  });
});
