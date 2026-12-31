import { DESTINATIONS } from '@/data/destinations';
import { AMBIENCE_ART, destinationArt } from '@/data/destinationArt';
import { COVERS } from '@/ui/covers';

import { coverChoice, tripCover, wantsTownArt } from './tripCover';

const city = { type: 'city', coverKey: 'city' } as const;

describe('illustration du voyage', () => {
  it('montre la ville du voyage quand elle est dessinée', () => {
    expect(tripCover({ ...city, destination: 'Strasbourg, France' })).toBe(destinationArt('strasbourg'));
    expect(tripCover({ type: 'weekend', coverKey: 'nature', destination: 'Lisbonne' })).toBe(destinationArt('lisbonne'));
  });

  it('respecte une illustration choisie à la main', () => {
    expect(tripCover({ ...city, coverKey: 'food', destination: 'Strasbourg' })).toBe(COVERS.food);
    expect(coverChoice('party', { type: 'city', destination: 'Strasbourg' })).toBe(COVERS.party);
  });

  it('ne montre jamais une autre ville pour un lieu inconnu', () => {
    expect(tripCover({ ...city, destination: 'Essai-sur-Mer' })).toBe(AMBIENCE_ART.village);
  });

  it('« ville », choisie à la main ou par un album, est celle du voyage : jamais Rome à Lyon', () => {
    const covers = (['weekend', 'beach', 'ski', 'other'] as const).map((type) => tripCover({ type, coverKey: 'city', destination: 'Lyon' }));
    expect(new Set(covers)).toEqual(new Set([destinationArt('lyon')]));
    expect(tripCover({ type: 'weekend', coverKey: 'city', destination: 'Rome, Italie' })).toBe(destinationArt('rome'));
    expect(tripCover({ type: 'weekend', coverKey: 'city', destination: 'Essai-sur-Mer' })).toBe(AMBIENCE_ART.village);
    expect(wantsTownArt({ type: 'ski', coverKey: 'city', destination: 'Annecy' })).toBe(true);
    expect(wantsTownArt({ type: 'ski', coverKey: 'mountain', destination: 'Annecy' })).toBe(false);
    expect(wantsTownArt({ type: 'city', coverKey: 'city', destination: 'Lisbonne (2 nuits) → Porto' })).toBe(false);
  });

  it('raconte la route, le bivouac, le bateau et le ski avant la ville', () => {
    expect(tripCover({ ...city, destination: 'Lisbonne (2 nuits) → Porto' })).toBe(AMBIENCE_ART.roadTrip);
    expect(tripCover({ type: 'trek', coverKey: 'nature', destination: 'Annecy' })).toBe(AMBIENCE_ART.bivouac);
    expect(tripCover({ type: 'boat', coverKey: 'beach', destination: 'Split' })).toBe(AMBIENCE_ART.boat);
    expect(tripCover({ type: 'ski', coverKey: 'mountain', destination: 'Innsbruck' })).toBe(COVERS.mountain);
  });

  it('la Laponie a son dessin, pas un village au soleil', () => {
    expect(destinationArt('laponie')).not.toBeNull();
    expect(tripCover({ ...city, destination: 'Laponie' })).toBe(destinationArt('laponie'));
    expect(tripCover({ ...city, destination: 'Rovaniemi, Finlande' })).toBe(destinationArt('laponie'));
  });

  it('dessine presque toutes les villes connues', () => {
    expect(DESTINATIONS.filter((destination) => destinationArt(destination.key) === null).length).toBeLessThan(20);
  });
});
