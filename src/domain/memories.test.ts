import {
  applyFilter,
  buildMemories,
  countForFilter,
  countMemories,
  featuredMemories,
  filterMemories,
  isMemoryFilter,
  sortTripsNewestFirst,
  suggestedTrip,
  tripMemoryCounts,
  type MemoryRows,
} from './memories';
import { createBlankDesign } from './postcards';
import { makeAlbum, makeTrip } from './testing';
import type { Album, MediaItem, Montage, Postcard, Trip } from './types';

const AT = '2027-05-12T10:00:00.000Z';
const TODAY = '2027-05-13';

function makeMedia(overrides: Partial<MediaItem> = {}): MediaItem {
  return {
    id: 'media-1',
    createdAt: AT,
    updatedAt: AT,
    tripId: 'trip-1',
    albumId: 'album-1',
    kind: 'photo',
    file: 'media/a.jpg',
    thumbnailFile: null,
    width: 1200,
    height: 800,
    durationMs: null,
    sizeBytes: 1000,
    authorId: 'me',
    takenAt: AT,
    favoriteBy: [],
    ...overrides,
  };
}

function makePostcard(overrides: Partial<Postcard> = {}): Postcard {
  return {
    id: 'card-1',
    createdAt: AT,
    updatedAt: AT,
    tripId: 'trip-1',
    title: 'Bons baisers de Rome',
    design: createBlankDesign(),
    frontFile: null,
    backFile: null,
    sends: [],
    ownerId: 'me',
    visibility: 'private',
    sharedWith: [],
    ...overrides,
  };
}

function makeMontage(overrides: Partial<Montage> = {}): Montage {
  return {
    id: 'montage-1',
    createdAt: AT,
    updatedAt: AT,
    tripId: 'trip-1',
    title: 'Souvenirs de Rome',
    mediaIds: [],
    format: '9:16',
    intro: '',
    status: 'done',
    exportedAt: null,
    resultFile: 'montages/final.mp4',
    resultThumbnailFile: 'montages/final.jpg',
    resultDurationMs: 42000,
    ownerId: 'me',
    visibility: 'private',
    sharedWith: [],
    ...overrides,
  };
}

function rowsOf(overrides: Partial<MemoryRows> = {}): MemoryRows {
  return { trips: [makeTrip()], albums: [], media: [], postcards: [], montages: [], ...overrides };
}

/** Un voyage complet : du privé de chacun, du partagé au groupe et du partagé à certains. */
function richRows(): MemoryRows {
  const trip = makeTrip(); // participants : me, lea, malik
  const albums: Album[] = [
    makeAlbum({ id: 'album-group', name: 'Tous ensemble', visibility: 'group' }),
    makeAlbum({ id: 'album-mine', name: 'Mes photos' }),
    makeAlbum({ id: 'album-lea', name: 'Secret de Léa', ownerId: 'lea' }),
    makeAlbum({ id: 'album-custom', name: 'Pour Malik', ownerId: 'lea', visibility: 'custom', sharedWith: ['malik'] }),
  ];
  const media: MediaItem[] = [
    makeMedia({ id: 'g-photo', albumId: 'album-group', favoriteBy: ['me', 'lea'] }),
    makeMedia({ id: 'g-video', albumId: 'album-group', kind: 'video', file: 'media/g.mp4', thumbnailFile: 'thumbnails/g.jpg', authorId: 'lea' }),
    makeMedia({ id: 'mine-photo', albumId: 'album-mine', favoriteBy: ['me'] }),
    makeMedia({ id: 'lea-photo', albumId: 'album-lea', authorId: 'lea', favoriteBy: ['lea'] }),
    makeMedia({ id: 'lea-video', albumId: 'album-lea', kind: 'video', file: 'media/l.mp4', thumbnailFile: 'thumbnails/l.jpg', authorId: 'lea' }),
    makeMedia({ id: 'custom-photo', albumId: 'album-custom', authorId: 'lea', favoriteBy: ['malik'] }),
  ];
  const postcards: Postcard[] = [
    makePostcard({ id: 'card-mine' }),
    makePostcard({ id: 'card-group', ownerId: 'lea', visibility: 'group' }),
    makePostcard({ id: 'card-lea', ownerId: 'lea' }),
    makePostcard({ id: 'card-custom', ownerId: 'lea', visibility: 'custom', sharedWith: ['malik'] }),
  ];
  const montages: Montage[] = [
    makeMontage({ id: 'montage-mine' }),
    makeMontage({ id: 'montage-group', ownerId: 'malik', visibility: 'group' }),
    makeMontage({ id: 'montage-lea', ownerId: 'lea' }),
    // Brouillon partagé : pas de vidéo terminée, donc pas un souvenir.
    makeMontage({ id: 'montage-draft', visibility: 'group', status: 'draft', resultFile: null, resultThumbnailFile: null }),
  ];
  return { trips: [trip], albums, media, postcards, montages };
}

const ids = <T extends { id: string }>(items: readonly T[]) => items.map((item) => item.id).sort();

describe('buildMemories — confidentialité', () => {
  it('ne renvoie rien sans identité', () => {
    expect(buildMemories(richRows(), null, TODAY)).toEqual([]);
    expect(buildMemories(richRows(), undefined, TODAY)).toEqual([]);
    expect(buildMemories(richRows(), '', TODAY)).toEqual([]);
  });

  it('montre à chacun ses éléments et ce qui est partagé avec lui', () => {
    const [mine] = buildMemories(richRows(), 'me', TODAY);
    expect(ids(mine.postcards)).toEqual(['card-group', 'card-mine']);
    expect(ids(mine.montages)).toEqual(['montage-group', 'montage-mine']);
    expect(ids(mine.albums.map((entry) => entry.album))).toEqual(['album-group', 'album-mine']);
    expect(ids(mine.videos)).toEqual(['g-video']);
    expect(ids(mine.favorites)).toEqual(['g-photo', 'mine-photo']);
  });

  it('ne laisse rien passer du privé des autres : ni élément, ni vidéo, ni compteur', () => {
    const [mine] = buildMemories(richRows(), 'me', TODAY);
    const everything = JSON.stringify(mine);
    for (const hidden of ['card-lea', 'card-custom', 'montage-lea', 'album-lea', 'album-custom', 'lea-photo', 'lea-video', 'custom-photo']) {
      expect(everything).not.toContain(hidden);
    }
    // 2 cartes + (2 montages + 1 vidéo d'album) + 2 albums : rien de caché n'est compté.
    expect(tripMemoryCounts(mine)).toEqual({ postcards: 2, videos: 3, albums: 2, photos: 2, favorites: 2, all: 7 });
  });

  it('respecte le partage « à certains »', () => {
    const [malik] = buildMemories(richRows(), 'malik', TODAY);
    expect(ids(malik.postcards)).toEqual(['card-custom', 'card-group']);
    expect(ids(malik.albums.map((entry) => entry.album))).toEqual(['album-custom', 'album-group']);
    expect(ids(malik.favorites)).toEqual(['custom-photo']);
    expect(ids(malik.montages)).toEqual(['montage-group']);

    const [lea] = buildMemories(richRows(), 'lea', TODAY);
    expect(ids(lea.postcards)).toEqual(['card-custom', 'card-group', 'card-lea']);
    expect(ids(lea.albums.map((entry) => entry.album))).toEqual(['album-custom', 'album-group', 'album-lea']);
    expect(ids(lea.videos)).toEqual(['g-video', 'lea-video']);
    expect(ids(lea.montages)).toEqual(['montage-group', 'montage-lea']);
  });

  it('ne garde que MES favoris, jamais ceux des autres', () => {
    const [lea] = buildMemories(richRows(), 'lea', TODAY);
    expect(ids(lea.favorites)).toEqual(['g-photo', 'lea-photo']);
  });

  it('ignore les voyages dont la personne ne fait pas partie, même pour ses propres éléments', () => {
    const rows = richRows();
    const other = makeTrip({ id: 'trip-2', name: 'Lisbonne', memberIds: ['lea', 'malik'] });
    const withOther: MemoryRows = {
      trips: [...rows.trips, other],
      albums: [...rows.albums, makeAlbum({ id: 'album-t2', tripId: 'trip-2', ownerId: 'lea', visibility: 'group' })],
      media: [...rows.media, makeMedia({ id: 't2-photo', tripId: 'trip-2', albumId: 'album-t2', favoriteBy: ['me'] })],
      // Carte restée au nom de « me » dans un voyage qu'il a quitté : elle ne ressort pas.
      postcards: [...rows.postcards, makePostcard({ id: 'card-t2', tripId: 'trip-2', ownerId: 'me' })],
      montages: [...rows.montages, makeMontage({ id: 'montage-t2', tripId: 'trip-2', ownerId: 'lea', visibility: 'group' })],
    };
    const mine = buildMemories(withOther, 'me', TODAY);
    expect(mine.map((group) => group.trip.id)).toEqual(['trip-1']);
    expect(JSON.stringify(mine)).not.toContain('t2');
    expect(buildMemories(withOther, 'lea', TODAY).map((group) => group.trip.id).sort()).toEqual(['trip-1', 'trip-2']);
  });

  it('ne donne rien à un inconnu', () => {
    expect(buildMemories(richRows(), 'intrus', TODAY)).toEqual([]);
  });

  it('un média suit son album : rangé dans un album d’un autre voyage ou introuvable, il est écarté', () => {
    const rows = rowsOf({
      albums: [makeAlbum({ id: 'album-1', visibility: 'group' })],
      media: [
        makeMedia({ id: 'ok' }),
        makeMedia({ id: 'orphan', albumId: 'album-gone' }),
        makeMedia({ id: 'wrong-trip', tripId: 'trip-9' }),
      ],
    });
    const [group] = buildMemories(rows, 'me', TODAY);
    expect(group.albums[0].photos).toBe(1);
    expect(JSON.stringify(group)).not.toContain('orphan');
    expect(JSON.stringify(group)).not.toContain('wrong-trip');
  });

  it('un album repassé en privé retire ses médias, ses vidéos et ses favoris aux autres', () => {
    const shared = rowsOf({
      albums: [makeAlbum({ id: 'album-1', ownerId: 'lea', visibility: 'group' })],
      media: [makeMedia({ id: 'v', kind: 'video', thumbnailFile: 'thumbnails/v.jpg', authorId: 'lea', favoriteBy: ['me'] })],
    });
    const [before] = buildMemories(shared, 'me', TODAY);
    expect(tripMemoryCounts(before)).toMatchObject({ videos: 1, albums: 1, favorites: 1 });

    const closed = { ...shared, albums: [makeAlbum({ id: 'album-1', ownerId: 'lea', visibility: 'private' })] };
    const [after] = buildMemories(closed, 'me', TODAY);
    expect(tripMemoryCounts(after)).toEqual({ postcards: 0, videos: 0, albums: 0, photos: 0, favorites: 0, all: 0 });
  });
});

describe('buildMemories — contenu et ordre', () => {
  it('garde les voyages terminés et le signale', () => {
    const past = makeTrip({ id: 'trip-old', startDate: '2026-08-01', endDate: '2026-08-10' });
    const rows = rowsOf({ trips: [past], postcards: [makePostcard({ id: 'old-card', tripId: 'trip-old' })] });
    const [group] = buildMemories(rows, 'me', TODAY);
    expect(group.finished).toBe(true);
    expect(ids(group.postcards)).toEqual(['old-card']);
    expect(buildMemories(rowsOf(), 'me', TODAY)[0].finished).toBe(false);
  });

  it('range les voyages du plus récent au plus ancien', () => {
    const trips: Trip[] = [
      makeTrip({ id: 'a', startDate: '2026-01-01', endDate: '2026-01-05' }),
      makeTrip({ id: 'c', startDate: '2027-09-01', endDate: '2027-09-05' }),
      makeTrip({ id: 'b', startDate: '2027-05-12', endDate: '2027-05-15' }),
    ];
    expect(buildMemories(rowsOf({ trips }), 'me', TODAY).map((group) => group.trip.id)).toEqual(['c', 'b', 'a']);
    expect(sortTripsNewestFirst(trips).map((trip) => trip.id)).toEqual(['c', 'b', 'a']);
  });

  it('garde un voyage sans souvenir (l’écran décide de le masquer)', () => {
    const [group] = buildMemories(rowsOf(), 'me', TODAY);
    expect(tripMemoryCounts(group).all).toBe(0);
  });

  it('compte photos et vidéos de chaque album et choisit sa couverture', () => {
    const rows = rowsOf({
      albums: [makeAlbum({ id: 'album-1', coverMediaId: 'old' })],
      media: [
        makeMedia({ id: 'old', takenAt: '2027-05-12T08:00:00.000Z' }),
        makeMedia({ id: 'new', takenAt: '2027-05-13T08:00:00.000Z' }),
        makeMedia({ id: 'clip', kind: 'video', thumbnailFile: 'thumbnails/c.jpg', takenAt: '2027-05-14T08:00:00.000Z' }),
      ],
    });
    const [entry] = buildMemories(rows, 'me', TODAY)[0].albums;
    expect(entry).toMatchObject({ photos: 2, videos: 1 });
    // Couverture choisie par le propriétaire…
    expect(entry.cover?.id).toBe('old');
    // …sinon le média le plus récent qui a une image.
    const noChoice = { ...rows, albums: [makeAlbum({ id: 'album-1' })] };
    expect(buildMemories(noChoice, 'me', TODAY)[0].albums[0].cover?.id).toBe('clip');
  });

  it('ne prend pas pour couverture une vidéo sans miniature', () => {
    const rows = rowsOf({
      albums: [makeAlbum({ id: 'album-1', coverMediaId: 'clip' })],
      media: [
        makeMedia({ id: 'clip', kind: 'video', thumbnailFile: null, takenAt: '2027-05-14T08:00:00.000Z' }),
        makeMedia({ id: 'photo', takenAt: '2027-05-12T08:00:00.000Z' }),
      ],
    });
    expect(buildMemories(rows, 'me', TODAY)[0].albums[0].cover?.id).toBe('photo');
    const onlyClip = { ...rows, media: [rows.media[0]] };
    expect(buildMemories(onlyClip, 'me', TODAY)[0].albums[0].cover).toBeUndefined();
  });

  it('place les albums remplis avant les albums vides', () => {
    const rows = rowsOf({
      albums: [
        makeAlbum({ id: 'empty', createdAt: '2027-05-13T00:00:00.000Z' }),
        makeAlbum({ id: 'full', createdAt: '2027-05-01T00:00:00.000Z' }),
      ],
      media: [makeMedia({ id: 'p', albumId: 'full' })],
    });
    expect(buildMemories(rows, 'me', TODAY)[0].albums.map((entry) => entry.album.id)).toEqual(['full', 'empty']);
  });

  it('range cartes, montages et vidéos du plus récent au plus ancien', () => {
    const rows = rowsOf({
      albums: [makeAlbum()],
      postcards: [
        makePostcard({ id: 'c-old', createdAt: '2027-05-10T10:00:00.000Z' }),
        makePostcard({ id: 'c-new', createdAt: '2027-05-12T10:00:00.000Z' }),
      ],
      montages: [
        makeMontage({ id: 'm-old', updatedAt: '2027-05-10T10:00:00.000Z' }),
        makeMontage({ id: 'm-new', updatedAt: '2027-05-12T10:00:00.000Z' }),
      ],
      media: [
        makeMedia({ id: 'v-old', kind: 'video', takenAt: '2027-05-10T10:00:00.000Z' }),
        makeMedia({ id: 'v-new', kind: 'video', takenAt: '2027-05-12T10:00:00.000Z' }),
      ],
    });
    const [group] = buildMemories(rows, 'me', TODAY);
    expect(group.postcards.map((item) => item.id)).toEqual(['c-new', 'c-old']);
    expect(group.montages.map((item) => item.id)).toEqual(['m-new', 'm-old']);
    expect(group.videos.map((item) => item.id)).toEqual(['v-new', 'v-old']);
  });

  it('ne compte pas un montage sans vidéo terminée', () => {
    const rows = rowsOf({ montages: [makeMontage({ id: 'draft', status: 'draft', resultFile: null })] });
    expect(buildMemories(rows, 'me', TODAY)[0].montages).toEqual([]);
  });
});

describe('compteurs et filtres', () => {
  const groups = buildMemories(richRows(), 'me', TODAY);

  it('additionne les voyages', () => {
    const two = buildMemories(
      {
        ...richRows(),
        trips: [makeTrip(), makeTrip({ id: 'trip-2', startDate: '2026-01-01', endDate: '2026-01-03' })],
        postcards: [...richRows().postcards, makePostcard({ id: 'card-t2', tripId: 'trip-2' })],
      },
      'me',
      TODAY,
    );
    expect(countMemories(two)).toEqual({ postcards: 3, videos: 3, albums: 2, photos: 2, favorites: 2, all: 8 });
    expect(countMemories([])).toEqual({ postcards: 0, videos: 0, albums: 0, photos: 0, favorites: 0, all: 0 });
  });

  it('donne le nombre d’un filtre', () => {
    const counts = countMemories(groups);
    expect(countForFilter(counts, 'all')).toBe(7);
    expect(countForFilter(counts, 'postcards')).toBe(2);
    expect(countForFilter(counts, 'videos')).toBe(3);
    expect(countForFilter(counts, 'albums')).toBe(2);
    expect(countForFilter(counts, 'favorites')).toBe(2);
  });

  it('vide les rubriques qui ne correspondent pas au filtre', () => {
    const [group] = groups;
    expect(tripMemoryCounts(applyFilter(group, 'postcards'))).toMatchObject({ postcards: 2, videos: 0, albums: 0, favorites: 0 });
    expect(tripMemoryCounts(applyFilter(group, 'videos'))).toMatchObject({ postcards: 0, videos: 3, albums: 0, favorites: 0 });
    expect(tripMemoryCounts(applyFilter(group, 'albums'))).toMatchObject({ postcards: 0, videos: 0, albums: 2, favorites: 0 });
    expect(tripMemoryCounts(applyFilter(group, 'favorites'))).toMatchObject({ postcards: 0, videos: 0, albums: 0, favorites: 2 });
    // « Tout » : les favoris ne sont pas répétés (ils sont déjà dans leurs albums).
    expect(tripMemoryCounts(applyFilter(group, 'all'))).toMatchObject({ postcards: 2, videos: 3, albums: 2, favorites: 0 });
  });

  it('masque les voyages sans souvenir pour le filtre choisi', () => {
    const empty = makeTrip({ id: 'trip-empty', startDate: '2028-01-01', endDate: '2028-01-02' });
    const all = buildMemories({ ...richRows(), trips: [makeTrip(), empty] }, 'me', TODAY);
    expect(all.map((group) => group.trip.id)).toEqual(['trip-empty', 'trip-1']);
    expect(filterMemories(all, 'all').map((group) => group.trip.id)).toEqual(['trip-1']);
    expect(filterMemories(all, 'favorites').map((group) => group.trip.id)).toEqual(['trip-1']);
    expect(filterMemories(buildMemories(rowsOf(), 'me', TODAY), 'all')).toEqual([]);
  });

  it('reconnaît un filtre valide', () => {
    expect(isMemoryFilter('videos')).toBe(true);
    expect(isMemoryFilter('favorites')).toBe(true);
    expect(isMemoryFilter('tickets')).toBe(false);
    expect(isMemoryFilter(undefined)).toBe(false);
  });
});

describe('featuredMemories', () => {
  it('mêle cartes et vidéos, les plus récentes d’abord, sans dépasser la limite', () => {
    const rows = rowsOf({
      albums: [makeAlbum({ visibility: 'group' })],
      postcards: [
        makePostcard({ id: 'card-a', createdAt: '2027-05-12T09:00:00.000Z' }),
        makePostcard({ id: 'card-b', createdAt: '2027-05-12T12:00:00.000Z' }),
      ],
      montages: [makeMontage({ id: 'film', updatedAt: '2027-05-12T11:00:00.000Z' })],
      media: [
        makeMedia({ id: 'clip', kind: 'video', createdAt: '2027-05-12T10:00:00.000Z' }),
        makeMedia({ id: 'photo', createdAt: '2027-05-12T13:00:00.000Z' }),
      ],
    });
    const featured = featuredMemories(buildMemories(rows, 'me', TODAY));
    // Les photos d'album ne sont pas « à la une » : seulement cartes et vidéos.
    expect(featured.map((item) => item.key)).toEqual(['postcard:card-b', 'montage:film', 'video:clip', 'postcard:card-a']);
    expect(featured.every((item) => item.trip.id === 'trip-1')).toBe(true);
    expect(featuredMemories(buildMemories(rows, 'me', TODAY), 2).map((item) => item.key)).toEqual(['postcard:card-b', 'montage:film']);
    expect(featuredMemories(buildMemories(rows, 'me', TODAY), 0)).toEqual([]);
  });

  it('ne met jamais « à la une » le privé d’un autre', () => {
    const keys = featuredMemories(buildMemories(richRows(), 'me', TODAY), 50).map((item) => item.key).sort();
    expect(keys).toEqual(['montage:montage-group', 'montage:montage-mine', 'postcard:card-group', 'postcard:card-mine', 'video:g-video']);
  });
});

describe('suggestedTrip', () => {
  const past = makeTrip({ id: 'past', startDate: '2027-01-01', endDate: '2027-01-05' });
  const older = makeTrip({ id: 'older', startDate: '2026-01-01', endDate: '2026-01-05' });
  const ongoing = makeTrip({ id: 'ongoing', startDate: '2027-05-12', endDate: '2027-05-15' });
  const soon = makeTrip({ id: 'soon', startDate: '2027-06-01', endDate: '2027-06-05' });
  const later = makeTrip({ id: 'later', startDate: '2027-09-01', endDate: '2027-09-05' });

  it('préfère le voyage en cours', () => {
    expect(suggestedTrip([past, later, ongoing, soon], TODAY)?.id).toBe('ongoing');
  });

  it('sinon le prochain départ', () => {
    expect(suggestedTrip([past, later, soon], TODAY)?.id).toBe('soon');
  });

  it('sinon le dernier voyage terminé', () => {
    expect(suggestedTrip([older, past], TODAY)?.id).toBe('past');
  });

  it('rien sans voyage', () => {
    expect(suggestedTrip([], TODAY)).toBeUndefined();
  });
});
