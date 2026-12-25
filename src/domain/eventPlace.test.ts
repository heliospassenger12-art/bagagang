import { catalogPlacesOf } from '@/data/catalog';

import { placeOfEvent } from './eventPlace';

const rome = catalogPlacesOf('rome');
const colosseum = { type: 'activity' as const, title: 'Visite du Colisée', location: 'Piazza del Colosseo', latitude: 41.8902, longitude: 12.4922 };

describe('lieu d’une étape', () => {
  it('reconnaît un lieu par son nom et son point', () => {
    expect(placeOfEvent(colosseum, rome)?.name).toBe('Colisée');
  });

  it('jamais sur le nom seul, ni sur le point seul', () => {
    expect(placeOfEvent({ ...colosseum, latitude: 48.85, longitude: 2.35 }, rome)).toBeNull();
    expect(placeOfEvent({ ...colosseum, latitude: null, longitude: null }, rome)).toBeNull();
    expect(placeOfEvent({ ...colosseum, title: 'Déjeuner', location: 'Via Labicana' }, rome)).toBeNull();
  });

  it('un transport ou un logement n’a pas de photo de lieu', () => {
    expect(placeOfEvent({ ...colosseum, type: 'lodging' }, rome)).toBeNull();
    expect(placeOfEvent({ ...colosseum, type: 'bus' }, rome)).toBeNull();
  });
});
