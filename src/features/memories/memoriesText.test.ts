import { MEMORY_FILTERS, type MemoryCounts } from '@/domain/memories';
import { t } from '@/i18n';

import { albumPath, mediaPath, memoriesPath, tripOfflinePath } from './memoriesPaths';
import { countsLine, FILTER_META } from './memoriesText';

const ZERO: MemoryCounts = { postcards: 0, videos: 0, albums: 0, photos: 0, favorites: 0, all: 0 };

describe('textes de l’espace « Souvenirs »', () => {
  it('résume les compteurs en passant les zéros sous silence', () => {
    expect(countsLine({ ...ZERO, postcards: 2, videos: 1, albums: 2, photos: 5, all: 5 })).toBe(
      '2 cartes postales · 1 vidéo · 2 albums · 5 photos',
    );
    expect(countsLine({ ...ZERO, postcards: 1, all: 1 })).toBe('1 carte postale');
    // Les favoris sont déjà comptés dans leurs albums : ils ne sont pas répétés.
    expect(countsLine({ ...ZERO, albums: 1, photos: 1, favorites: 1, all: 1 })).toBe('1 album · 1 photo');
    expect(countsLine(ZERO)).toBe(t('memories.counts.none'));
  });

  it('chaque filtre a un libellé qui existe et une icône', () => {
    for (const filter of MEMORY_FILTERS) {
      const meta = FILTER_META[filter];
      expect(meta.icon).toBeTruthy();
      expect(t(meta.label)).not.toBe(meta.label);
    }
  });
});

describe('adresses de l’espace « Souvenirs »', () => {
  it('ouvre tous les voyages, un seul voyage ou un filtre', () => {
    expect(memoriesPath()).toBe('/memories');
    expect(memoriesPath({ filter: 'all' })).toBe('/memories');
    expect(memoriesPath({ tripId: 'trip 1' })).toBe('/memories?trip=trip%201');
    expect(memoriesPath({ tripId: 't1', filter: 'videos' })).toBe('/memories?trip=t1&filter=videos');
  });

  it('renvoie chaque souvenir à sa place dans son voyage', () => {
    expect(albumPath('t1', 'a1')).toBe('/trip/t1/album/a1');
    expect(mediaPath('t1', 'm1')).toBe('/trip/t1/media/m1');
    expect(mediaPath('t1', 'm1', true)).toBe('/trip/t1/media/m1?fav=1');
    expect(tripOfflinePath('t1')).toBe('/trip/t1/offline');
  });
});
