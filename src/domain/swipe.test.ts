import type { RankedPlace } from './places';
import { swipeDeck, swipeKey } from './swipe';

const entry = (id: string): RankedPlace =>
  ({ place: { id, name: id }, distanceMeters: null, score: 50, likedBy: [], matchedThemes: [], wishedBy: [] }) as unknown as RankedPlace;

describe('swipeDeck', () => {
  const ranked = ['a', 'b', 'c', 'd', 'e'].map(entry);

  it('garde l’ordre et écarte les lieux aimés, passés ou sans photo', () => {
    const deck = swipeDeck(ranked, { wishedIds: ['a'], skippedIds: ['c'], hasPhoto: (item) => item.place.id !== 'e' });
    expect(deck.map((item) => item.place.id)).toEqual(['b', 'd']);
  });

  it('limite la taille du paquet', () => {
    const deck = swipeDeck(ranked, { wishedIds: [], skippedIds: [], hasPhoto: () => true, max: 2 });
    expect(deck.map((item) => item.place.id)).toEqual(['a', 'b']);
  });

  it('ne propose pas deux fois le même lieu', () => {
    const deck = swipeDeck([entry('a'), entry('a')], { wishedIds: [], skippedIds: [], hasPhoto: () => true });
    expect(deck).toHaveLength(1);
  });

  it('sépare les personnes et les voyages', () => {
    expect(swipeKey('t1', 'u1')).not.toBe(swipeKey('t1', 'u2'));
  });
});
