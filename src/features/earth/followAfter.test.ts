import { followAfter } from './followAfter';

const tram = { type: 'follow', id: 'tram', zoom: 16.3, pitch: 60 } as const;

describe('suivi à reprendre quand la carte est rouverte', () => {
  it('garde le dernier véhicule suivi, et de quelle hauteur', () => {
    expect(followAfter(null, tram)).toBe(tram);
    expect(followAfter(tram, { type: 'follow', id: 'bus' })).toEqual({ type: 'follow', id: 'bus' });
    // Un réglage ou une photo de la carte ne l'arrête pas.
    expect(followAfter(tram, { type: 'set', options: { theme: 'night' } })).toBe(tram);
    expect(followAfter(tram, { type: 'snapshot', key: 'still' })).toBe(tram);
  });

  it('l’oublie dès que la carte part ailleurs', () => {
    expect(followAfter(tram, { type: 'follow', id: null })).toBeNull();
    expect(followAfter(tram, { type: 'fly', camera: { lon: 0, lat: 0, zoom: 12 } })).toBeNull();
    expect(followAfter(tram, { type: 'fit', points: [[0, 0]] })).toBeNull();
    expect(followAfter(tram, { type: 'zoomBy', factor: 2 })).toBeNull();
    expect(followAfter(tram, { type: 'tilt' })).toBeNull();
  });
});
