import { AIRPORTS } from '@/data/airports';

import {
  airportInText,
  airportNear,
  departureAirportOf,
  estimateRoad,
  fuelCostMinor,
  parkingDays,
  planAccess,
  taxiCostMinor,
  tollRangeMinor,
  type AccessSettings,
} from './airportAccess';

const TOULON = { latitude: 43.1242, longitude: 5.928 };
const MRS = AIRPORTS.find((a) => a.code === 'MRS')!;
const base: AccessSettings = {
  mode: 'car',
  bufferMinutes: 120,
  consumptionL100: 6,
  fuelPriceMinor: 180,
  parkingDays: 5,
  parkingDayMinor: 1500,
};

describe('trouver l’aéroport de départ', () => {
  it('par le point GPS du vol', () => {
    expect(airportNear({ latitude: 43.44, longitude: 5.22 }, AIRPORTS)?.code).toBe('MRS');
    expect(airportNear(TOULON, AIRPORTS)).toBeNull();
    expect(airportNear(null, AIRPORTS)).toBeNull();
  });
  it('par le code ou le nom, le premier cité étant le départ', () => {
    expect(airportInText('Vol AF 7663 MRS → FCO', AIRPORTS)?.code).toBe('MRS');
    expect(airportInText('Aéroport de Marseille-Provence, terminal 1', AIRPORTS)?.code).toBe('MRS');
    expect(airportInText('Paris Orly puis Rome', AIRPORTS)?.code).toBe('ORY');
    // Un mot en minuscules n'est pas un code ; un sigle inconnu non plus.
    expect(airportInText('rendez-vous mrs dupont, SNCF', AIRPORTS)).toBeNull();
    expect(airportInText('Vol CDG → VIE', AIRPORTS)?.code).toBe('CDG');
    expect(airportInText('Soirée LA VIE EN ROSE', AIRPORTS)).toBeNull();
    expect(airportInText('Départ de Varsovie', AIRPORTS)?.code).toBe('WAW');
    expect(airportInText('Week-end à Nicosie', AIRPORTS)?.code).toBe('LCA');
    expect(airportInText('Vol Milan Linate → Nice', AIRPORTS)?.code).toBe('LIN');
    expect(airportInText('Vol Milan → Nice', AIRPORTS)?.code).toBe('MXP');
    expect(airportInText('Bruxelles-Charleroi puis Porto', AIRPORTS)?.code).toBe('CRL');
    expect(airportInText('Plage de Porto-Vecchio', AIRPORTS)).toBeNull();
  });
  it('point, puis lieu, puis titre', () => {
    expect(departureAirportOf({ latitude: null, longitude: null, location: '', title: 'Vol Nice → Rome' }, AIRPORTS)?.code).toBe('NCE');
    expect(departureAirportOf({ latitude: 49.01, longitude: 2.55, location: 'Marseille', title: '' }, AIRPORTS)?.code).toBe('CDG');
    expect(departureAirportOf({ latitude: null, longitude: null, location: '', title: 'Vol pour Rome' }, AIRPORTS)).toBeNull();
  });
});

describe('estimations', () => {
  it('Toulon → Marseille Provence : ordre de grandeur réaliste', () => {
    const road = estimateRoad(TOULON, MRS.point);
    expect(road.km).toBeGreaterThan(70);
    expect(road.km).toBeLessThan(100);
    expect(road.minutes % 5).toBe(0);
    expect(road.minutes).toBeGreaterThanOrEqual(55);
    expect(road.minutes).toBeLessThanOrEqual(80);
  });
  it('essence : km × L/100 × prix', () => {
    expect(fuelCostMinor(100, 6, 180)).toBe(1080);
    expect(fuelCostMinor(0, 6, 180)).toBe(0);
    expect(fuelCostMinor(100, Number.NaN, 180)).toBe(0);
  });
  it('péages : fourchette, rien pour un court trajet', () => {
    expect(tollRangeMinor(10)).toEqual({ min: 0, max: 0 });
    expect(tollRangeMinor(80)).toEqual({ min: 400, max: 800 });
  });
  it('taxi et jours de parking', () => {
    expect(taxiCostMinor(20)).toBe(4700);
    expect(parkingDays('2027-05-01', '2027-05-05')).toBe(5);
    expect(parkingDays('2027-05-01', '2027-05-01')).toBe(1);
    expect(parkingDays('2027-05-01', null)).toBe(1);
    expect(parkingDays('2027-05-05', '2027-05-01')).toBe(1);
  });
});

describe('planAccess', () => {
  const takeoff = '2027-05-01T08:00:00.000Z';

  it('voiture : aller-retour, péages, parking, départ conseillé', () => {
    const plan = planAccess(TOULON, MRS, takeoff, base);
    expect(plan.arriveAt).toBe('2027-05-01T06:00:00.000Z');
    const travel = (Date.parse(plan.arriveAt) - Date.parse(plan.leaveAt)) / 60_000;
    expect(travel).toBe(plan.road.minutes + 15);
    expect(plan.fuelMinor).toBe(fuelCostMinor(plan.road.km * 2, 6, 180));
    expect(plan.parkingMinor).toBe(7500);
    expect(plan.taxiMinor).toBeNull();
    expect(plan.tolls!.max).toBeGreaterThan(plan.tolls!.min);
    expect(plan.totalMinor).toBe(plan.fuelMinor! + (plan.tolls!.min + plan.tolls!.max) / 2 + 7500);
  });

  it('déposé : quatre trajets pour le conducteur, pas de parking', () => {
    const plan = planAccess(TOULON, MRS, takeoff, { ...base, mode: 'dropoff' });
    expect(plan.fuelMinor).toBe(fuelCostMinor(plan.road.km * 4, 6, 180));
    expect(plan.parkingMinor).toBeNull();
  });

  it('taxi : un trajet ; transports : pas de prix, plus de marge', () => {
    const taxi = planAccess(TOULON, MRS, takeoff, { ...base, mode: 'taxi' });
    expect(taxi.totalMinor).toBe(taxi.taxiMinor);
    expect(taxi.fuelMinor).toBeNull();
    const transit = planAccess(TOULON, MRS, takeoff, { ...base, mode: 'transit' });
    expect(transit.totalMinor).toBeNull();
    expect((Date.parse(transit.arriveAt) - Date.parse(transit.leaveAt)) / 60_000).toBe(transit.road.minutes + 30);
  });
});
