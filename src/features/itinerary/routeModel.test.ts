import { buildItinerary, sequenceSteps } from '@/domain/itinerary';
import { makeEvent, makeTrip } from '@/domain/testing';

import { routeMarkers, routeSegments, sameRegion, stepRegion } from './routeModel';

const trip = makeTrip({ id: 'trip-1', startDate: '2027-05-12', endDate: '2027-05-14', memberIds: ['me', 'lea'] });

const flight = makeEvent({
  id: 'vol',
  type: 'flight',
  title: 'Vol Paris → Rome',
  startsAt: '2027-05-12T06:30:00.000Z',
  latitude: 49.0097,
  longitude: 2.5479,
  endLatitude: 41.8003,
  endLongitude: 12.2389,
});
const colosseum = makeEvent({
  id: 'colisee',
  type: 'activity',
  title: 'Colisée',
  startsAt: '2027-05-12T12:00:00.000Z',
  startTimezone: 'Europe/Rome',
  latitude: 41.8902,
  longitude: 12.4922,
});
const lunch = makeEvent({
  id: 'dejeuner',
  type: 'activity',
  title: 'Déjeuner',
  startsAt: '2027-05-12T13:00:00.000Z',
  startTimezone: 'Europe/Rome',
});
const trevi = makeEvent({
  id: 'trevi',
  type: 'activity',
  title: 'Fontaine de Trevi',
  startsAt: '2027-05-12T15:00:00.000Z',
  startTimezone: 'Europe/Rome',
  latitude: 41.9009,
  longitude: 12.4833,
});

describe('pastilles de la carte', () => {
  it('donne une pastille par lieu, deux pour un transport, aucune pour une étape non placée', () => {
    const markers = routeMarkers(sequenceSteps([flight, colosseum, lunch, trevi]));
    expect(markers.map((marker) => `${marker.number}:${marker.role}`)).toEqual([
      '1:stop',
      '1:arrival',
      '2:stop',
      '4:stop',
    ]);
    expect(markers.map((marker) => marker.key)).toEqual(['vol-stop', 'vol-arrival', 'colisee-stop', 'trevi-stop']);
    expect(markers[2].title).toBe('Colisée');
  });

  it('ne dessine rien pour une suite vide', () => {
    expect(routeMarkers(sequenceSteps([]))).toEqual([]);
    expect(routeSegments(sequenceSteps([]))).toEqual([]);
  });
});

describe('traits de la carte', () => {
  it('relie les étapes dans l’ordre et marque le trajet à bord', () => {
    const segments = routeSegments(sequenceSteps([flight, colosseum, lunch, trevi]));
    expect(segments.map((segment) => `${segment.fromKey}>${segment.toKey}:${segment.kind}`)).toEqual([
      'vol-stop>vol-arrival:transport',
      'vol-arrival>colisee-stop:link',
      'colisee-stop>trevi-stop:link',
    ]);
  });

  it('ne relie pas deux pastilles posées au même endroit', () => {
    const station = makeEvent({
      id: 'gare',
      type: 'activity',
      title: 'Consigne à bagages',
      startsAt: '2027-05-12T09:00:00.000Z',
      latitude: 41.8003,
      longitude: 12.2389,
    });
    const segments = routeSegments(sequenceSteps([flight, station, colosseum]));
    expect(segments.map((segment) => segment.key)).toEqual(['vol-stop>vol-arrival', 'gare-stop>colisee-stop']);
  });

  it('un transport dont seule l’arrivée est placée est relié à l’étape précédente', () => {
    const train = makeEvent({
      id: 'train',
      type: 'train',
      title: 'Train',
      startsAt: '2027-05-12T16:00:00.000Z',
      endLatitude: 41.9009,
      endLongitude: 12.502,
    });
    const segments = routeSegments(sequenceSteps([colosseum, train]));
    expect(segments).toHaveLength(1);
    expect(segments[0].kind).toBe('link');
    expect(segments[0].toKey).toBe('train-arrival');
  });
});

describe('confidentialité', () => {
  it('l’étape privée d’un autre participant ne laisse ni pastille ni trait', () => {
    const secret = makeEvent({
      id: 'surprise',
      title: 'Dîner surprise',
      type: 'activity',
      ownerId: 'lea',
      visibility: 'private',
      startsAt: '2027-05-12T13:30:00.000Z',
      startTimezone: 'Europe/Rome',
      latitude: 41.8896,
      longitude: 12.47,
    });
    const shared = [colosseum, trevi].map((event) => ({ ...event, visibility: 'group' as const }));
    const mine = buildItinerary([...shared, secret], trip, 'me').all;
    const hers = buildItinerary([...shared, secret], trip, 'lea').all;

    expect(routeMarkers(mine).map((marker) => marker.stepId)).toEqual(['colisee', 'trevi']);
    expect(routeSegments(mine).map((segment) => segment.key)).toEqual(['colisee-stop>trevi-stop']);
    expect(JSON.stringify([routeMarkers(mine), routeSegments(mine)])).not.toContain('surprise');
    // Léa, elle, voit sa propre étape entre les deux autres.
    expect(routeMarkers(hers).map((marker) => marker.stepId)).toEqual(['colisee', 'surprise', 'trevi']);
    expect(routeSegments(hers)).toHaveLength(2);
  });
});

describe('zone d’une étape', () => {
  it('rend `null` pour une étape non placée', () => {
    expect(stepRegion({ start: null, end: null })).toBeNull();
  });

  it('centre sur le lieu, de près', () => {
    const region = stepRegion({ start: { latitude: 41.8902, longitude: 12.4922 }, end: null });
    expect(region?.latitude).toBeCloseTo(41.8902, 4);
    expect(region?.longitude).toBeCloseTo(12.4922, 4);
    expect(region?.latitudeDelta).toBeLessThan(0.02);
  });

  it('montre les deux bouts d’un transport', () => {
    const region = stepRegion({
      start: { latitude: 49.0097, longitude: 2.5479 },
      end: { latitude: 41.8003, longitude: 12.2389 },
    });
    expect(region).not.toBeNull();
    expect(region?.latitudeDelta).toBeGreaterThan(7);
    expect(region?.longitudeDelta).toBeGreaterThan(9);
  });

  it('compare deux zones', () => {
    const a = { latitude: 41.89, longitude: 12.49, latitudeDelta: 0.02, longitudeDelta: 0.02 };
    expect(sameRegion(a, { ...a })).toBe(true);
    expect(sameRegion(a, { ...a, latitude: 41.9 })).toBe(false);
    expect(sameRegion(null, null)).toBe(true);
    expect(sameRegion(a, null)).toBe(false);
  });
});
