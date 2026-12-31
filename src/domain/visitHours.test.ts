import type { Place, PlaceKind } from './places';
import { visitStarts } from './visitHours';

const MONDAY = '2027-01-04';
const TUESDAY = '2027-01-05';
const h = (hours: number) => hours * 60;

const starts = (kind: PlaceKind, more: Partial<Pick<Place, 'hours' | 'topKind'>> = {}, day = TUESDAY, minutes = 90) =>
  visitStarts({ kind, hours: '', ...more }, day, minutes).map(({ from, to }) => [from / 60, to / 60]);

describe('à quelle heure on va dans ce genre d’endroit', () => {
  it('sans horaires connus : l’heure habituelle, la plus courante d’abord', () => {
    expect(starts('restaurant')).toEqual([[12.5, 13.5], [19.5, 20.5]]);
    expect(starts('bar')).toEqual([[18.5, 21.5]]);
    expect(starts('zoo')).toEqual([[10, 14]]);
    expect(starts('museum')).toEqual([[10, 16]]);
    expect(starts('market')).toEqual([[9, 11.5]]);
  });

  it('un sommet se commence le matin, même rangé avec les points de vue', () => {
    expect(starts('viewpoint')).toEqual([[10, 18]]);
    expect(starts('viewpoint', { topKind: 'mountain' })).toEqual([[9, 14]]);
  });

  it('ouvert le soir seulement : le dîner, pas le déjeuner', () => {
    expect(starts('restaurant', { hours: 'Mo-Su 19:00-23:00' })).toEqual([[19.5, 20.5]]);
    expect(starts('restaurant', { hours: 'Mo-Su 12:00-14:00' })).toEqual([[12.5, 13]]);
  });

  it('fermé ce jour-là : rien ; le lendemain, si', () => {
    expect(starts('museum', { hours: 'We-Mo 10:00-18:00' })).toEqual([]);
    expect(starts('museum', { hours: 'We-Mo 10:00-18:00' }, MONDAY)).toEqual([[10, 16]]);
  });

  it('on n’arrive pas une demi-heure avant la fermeture, sauf pour une visite d’une demi-heure', () => {
    expect(starts('museum', { hours: 'Tu-Su 10:00-16:00' })).toEqual([[10, 15]]);
    expect(starts('museum', { hours: 'Tu-Su 10:00-16:00' }, TUESDAY, 30)).toEqual([[10, 15.5]]);
  });

  it('une heure d’ouverture inhabituelle : au plus près de son heure', () => {
    expect(starts('bar', { hours: 'Mo-Su 08:00-17:00' })).toEqual([[16, 16]]);
    expect(starts('gelateria', { hours: 'Mo-Su 19:00-02:00' })).toEqual([[19, 23.5]]);
  });

  it('des horaires douteux ne changent rien', () => {
    expect(starts('museum', { hours: 'Apr-Oct: Tu-Su 09:00-18:00' })).toEqual([[10, 16]]);
  });
});
