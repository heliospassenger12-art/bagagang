/** Sous le nom d'un lieu : d'où part la distance, le temps passé SUR PLACE, la cuisine écrite par OpenStreetMap, et la renommée sans étoiles. */
import type { Place } from '@/domain/places';
import { closedLabel } from '@/features/stay/stayDisplay';

import { awayLabel, cuisineNames, durationLabel, namesWithMe, placeLine, reasonOf } from './discoverDisplay';
import { fameOf, starsLegend } from './EscaleStars';

jest.mock('@react-native-async-storage/async-storage', () => jest.requireActual('@react-native-async-storage/async-storage/jest/async-storage-mock'));

jest.mock('@/ui', () => ({ Icon: () => null, Text: () => null, tonePalette: () => ({}), useTheme: () => ({}) }));

const place = (extra: Partial<Place>) => ({ id: 'osm:node/1', name: 'Ici', kind: 'museum', durationMin: null, price: null, hours: '', escaleStars: null, source: 'osm', ...extra }) as unknown as Place;
const plain = (text: string) => text.replace(/[\u202f\u00a0]/g, ' ');
const line = (extra: Partial<Place>, meters: number | null, from?: Parameters<typeof placeLine>[1]) => plain(placeLine({ place: place(extra), distanceMeters: meters }, from).join(' · '));

it('« 0 m » se dit « tout près », et une distance dit d’où elle part', () => {
  expect(awayLabel(0)).toBe('tout près');
  expect(awayLabel(0, 'me')).toBe('tout près');
  expect(awayLabel(70, 'center')).toBe('au centre');
  expect(plain(awayLabel(300, 'center'))).toBe('300 m du centre');
  expect(plain(awayLabel(28_000, 'lodging'))).toBe('28 km du logement');
  expect(plain(awayLabel(120, 'me'))).toBe('120 m de vous');
  expect(plain(awayLabel(1240))).toBe('1,2 km');
});

it('le temps se lit « sur place », et ne se dit pas pour un repas', () => {
  expect(line({ durationMin: 30 }, 170, 'center')).toBe('Musée · 170 m du centre · 30 min sur place');
  // Jamais « 1 » en bout de ligne et « h 30 » à la suivante.
  expect(durationLabel(90)).toBe('1\u00a0h\u00a030');
  expect(line({ kind: 'restaurant', durationMin: 75, cuisines: ['french', 'fondue', 'grill'] }, 170, 'center')).toBe('Restaurant · 170 m du centre · Français, fondue, fromage');
  expect(line({ kind: 'pizzeria', cuisines: ['pizza', 'italian'] }, null)).toBe('Pizzeria · Italien');
  expect(cuisineNames([], 2)).toBe('');
});

it('« Très connu » vient de Wikidata, les étoiles de la rédaction : jamais l’un pour l’autre', () => {
  const known = (escaleStars: Place['escaleStars'], wikidata?: string) => place({ escaleStars, wikidata, source: 'catalog' });
  expect([5, 4, 3, 2].map((stars) => fameOf(known(stars as Place['escaleStars'], 'Q1')))).toEqual(['very', 'very', 'known', null]);
  expect(fameOf(known(5))).toBeNull();
  expect(starsLegend([known(2, 'Q1'), place({})])).toBeNull();
  expect(starsLegend([known(5, 'Q1')])).toMatch(/^« Connu », « Très connu »/);
  expect(starsLegend([known(4)])).toMatch(/^Les étoiles/);
});

it('« Fermé le lundi » : pour ce jour-là, et seulement d’après les horaires d’OpenStreetMap', () => {
  expect(closedLabel(place({ hours: 'Tu-Su 12:00-14:00' }), '2027-01-04')).toBe('Fermé le lundi');
  expect(closedLabel(place({ hours: 'Tu-Su 12:00-14:00' }), '2027-01-05')).toBeNull();
  expect(closedLabel(place({ hours: 'Tu-Su 12:00-14:00' }), null)).toBeNull();
  expect(closedLabel(place({ id: 'rome-colosseum', hours: 'Tu-Su 12:00-14:00' }), '2027-01-04')).toBeNull();
});

it('« Fermé le 1er janvier » : une date écrite dans ses horaires', () => {
  const hours = 'Tu-Su 10:00-18:00; Jan 01,May 01,Dec 25 off';
  expect(closedLabel(place({ hours }), '2027-01-01')).toBe('Fermé le 1er janvier');
  expect(closedLabel(place({ hours }), '2027-01-02')).toBeNull();
  expect(closedLabel(place({ hours }), '2027-01-04')).toBe('Fermé le lundi');
});

describe('ce qui fait proposer un lieu', () => {
  const usersById = { camille: { name: 'Camille' }, ines: { name: 'Inès' }, moi: { name: 'Moi' } };
  const why = (found: Partial<Parameters<typeof reasonOf>[0]>, gangSize = 4) => reasonOf({ likedBy: [], wishedBy: [], mustBy: [], ...found }, { meId: 'moi', usersById, gangSize });

  it('les autres d’abord, « vous » à la fin', () => {
    expect(namesWithMe(['moi', 'camille'], 'moi', usersById)).toBe('Camille et vous');
    expect(namesWithMe(['parti'], 'moi', usersById)).toBe('?');
  });

  it('jamais « Plaît à » pour des thèmes : ce sont des goûts, pas un avis sur le lieu', () => {
    expect(why({ likedBy: ['moi'] })).toBe('Dans vos goûts');
    expect(why({ likedBy: ['moi', 'camille'] })).toBe('Dans les goûts de Camille et vous');
    expect(why({ likedBy: ['ines'] })).toBe('Dans les goûts d’Inès');
    expect(why({})).toBeNull();
  });

  it('« tout le gang » seulement s’ils y sont tous', () => {
    expect(why({ likedBy: ['moi', 'camille'] }, 2)).toBe('Dans les goûts de tout le gang');
    expect(why({ likedBy: ['moi'] }, 1)).toBe('Dans vos goûts');
  });

  it('un incontournable passe devant une envie, une envie devant les goûts', () => {
    expect(why({ likedBy: ['moi'], wishedBy: ['ines'], mustBy: ['moi'] })).toBe('Votre incontournable');
    expect(why({ mustBy: ['ines', 'moi'] })).toBe('Incontournable d’Inès et vous');
    expect(why({ likedBy: ['moi'], wishedBy: ['camille'] })).toBe('Envie de Camille');
    expect(why({ wishedBy: ['moi'] })).toBe('Votre envie');
  });
});
