import {
  clampIndex,
  countMedia,
  coverMediaOf,
  dePrefix,
  firstParam,
  formatDuration,
  groupByAlbum,
  parseSort,
  previewFile,
  selectMedia,
  sortMedia,
  toggleId,
} from './albumModel';

interface TestMedia {
  id: string;
  albumId: string;
  kind: 'photo' | 'video';
  file: string;
  thumbnailFile: string | null;
  takenAt: string;
  createdAt: string;
  favoriteBy: string[];
}

function media(id: string, takenAt: string, extra: Partial<TestMedia> = {}): TestMedia {
  return {
    id,
    albumId: 'album-1',
    kind: 'photo',
    file: `media/${id}.jpg`,
    thumbnailFile: null,
    takenAt,
    createdAt: '2027-01-10T10:00:00.000Z',
    favoriteBy: [],
    ...extra,
  };
}

describe('albumModel', () => {
  const a = media('a', '2027-01-08T09:00:00.000Z');
  const b = media('b', '2027-01-09T09:00:00.000Z', { favoriteBy: ['me'] });
  const c = media('c', '2027-01-07T09:00:00.000Z', { kind: 'video', file: 'media/c.mp4', favoriteBy: ['lea'] });

  it('compte les photos et les vidéos', () => {
    expect(countMedia([a, b, c])).toEqual({ photos: 2, videos: 1, total: 3 });
    expect(countMedia([])).toEqual({ photos: 0, videos: 0, total: 0 });
  });

  it('trie par date de prise de vue, dans les deux sens, sans modifier la liste reçue', () => {
    const input = [a, b, c];
    expect(sortMedia(input, 'newest').map((item) => item.id)).toEqual(['b', 'a', 'c']);
    expect(sortMedia(input, 'oldest').map((item) => item.id)).toEqual(['c', 'a', 'b']);
    expect(input.map((item) => item.id)).toEqual(['a', 'b', 'c']);
  });

  it('départage les dates égales de façon stable (date d’ajout puis identifiant)', () => {
    const same = '2027-01-08T09:00:00.000Z';
    const x = media('x', same, { createdAt: '2027-01-10T10:00:02.000Z' });
    const y = media('y', same, { createdAt: '2027-01-10T10:00:01.000Z' });
    const z = media('z', same, { createdAt: '2027-01-10T10:00:01.000Z' });
    expect(sortMedia([x, y, z], 'oldest').map((item) => item.id)).toEqual(['y', 'z', 'x']);
    expect(sortMedia([z, x, y], 'newest').map((item) => item.id)).toEqual(['x', 'z', 'y']);
  });

  it('ne garde que MES favoris quand le filtre est actif', () => {
    const ids = (favoritesOnly: boolean, userId: string) =>
      selectMedia([a, b, c], { sort: 'newest', favoritesOnly, userId }).map((item) => item.id);
    expect(ids(false, 'me')).toEqual(['b', 'a', 'c']);
    expect(ids(true, 'me')).toEqual(['b']);
    expect(ids(true, 'lea')).toEqual(['c']);
    expect(ids(true, 'malik')).toEqual([]);
  });

  it('range les médias par album', () => {
    const other = media('d', '2027-01-08T09:00:00.000Z', { albumId: 'album-2' });
    const groups = groupByAlbum([a, other, b]);
    expect(groups['album-1']?.map((item) => item.id)).toEqual(['a', 'b']);
    expect(groups['album-2']?.map((item) => item.id)).toEqual(['d']);
  });

  it('choisit la couverture : média choisi, sinon le plus récent qui a une image', () => {
    expect(previewFile(a)).toBe('media/a.jpg');
    expect(previewFile(c)).toBeNull();
    expect(coverMediaOf({ coverMediaId: 'a' }, [a, b, c])?.id).toBe('a');
    // Couverture supprimée ou déplacée : on retombe sur la plus récente.
    expect(coverMediaOf({ coverMediaId: 'gone' }, [a, b, c])?.id).toBe('b');
    expect(coverMediaOf({ coverMediaId: null }, [a, c])?.id).toBe('a');
    // Une vidéo sans miniature ne peut pas servir d'image de couverture.
    expect(coverMediaOf({ coverMediaId: 'c' }, [c])).toBeUndefined();
    expect(coverMediaOf({ coverMediaId: null }, [])).toBeUndefined();
    const withThumb = media('v', '2027-01-10T09:00:00.000Z', { kind: 'video', thumbnailFile: 'thumbnails/v.jpg' });
    expect(coverMediaOf({ coverMediaId: null }, [a, withThumb])?.id).toBe('v');
  });

  it('écrit la durée d’une vidéo', () => {
    expect(formatDuration(7000)).toBe('0:07');
    expect(formatDuration(65400)).toBe('1:05');
    expect(formatDuration(3723000)).toBe('1:02:03');
    expect(formatDuration(0)).toBe('0:00');
    expect(formatDuration(null)).toBe('');
    expect(formatDuration(undefined)).toBe('');
    expect(formatDuration(-5)).toBe('');
  });

  it('choisit « de » ou « d’ » devant un prénom', () => {
    expect(dePrefix('Léa')).toBe('de ');
    expect(dePrefix('Hugo')).toBe('d’');
    expect(dePrefix('Élise')).toBe('d’');
    expect(dePrefix(' Alice')).toBe('d’');
    expect(dePrefix('')).toBe('de ');
  });

  it('lit les paramètres d’adresse', () => {
    expect(firstParam(['x', 'y'])).toBe('x');
    expect(firstParam('x')).toBe('x');
    expect(firstParam(undefined)).toBeUndefined();
    expect(parseSort('oldest')).toBe('oldest');
    expect(parseSort(['oldest', 'newest'])).toBe('oldest');
    expect(parseSort('n’importe quoi')).toBe('newest');
    expect(parseSort(undefined)).toBe('newest');
  });

  it('gère la sélection et les numéros de page', () => {
    expect(toggleId(['a'], 'b')).toEqual(['a', 'b']);
    expect(toggleId(['a', 'b'], 'a')).toEqual(['b']);
    expect(clampIndex(5, 3)).toBe(2);
    expect(clampIndex(-1, 3)).toBe(0);
    expect(clampIndex(1.4, 3)).toBe(1);
    expect(clampIndex(2, 0)).toBe(0);
  });
});
