import { isThatCity } from '@/data/destinations';
import { genericTransportCity, stopTransportCity, TRANSPORT_CITIES } from '@/data/transport';

import { makeEvent, makeTrip } from './testing';
import {
  arrivalOptions,
  CATEGORY_OF_KIND,
  CATEGORY_ORDER,
  cityFromText,
  cityNearPoint,
  cityOptions,
  destinationCityName,
  eventCity,
  groupByCategory,
  hintStepOf,
  hubForArrival,
  isAppUrl,
  isSafeWebUrl,
  legBand,
  legOptions,
  linkCandidates,
  normalizeMobility,
  normalizeTransportText,
  transportHintAfterLast,
  transportHintBefore,
  TRANSPORT_KINDS,
  tripArrivals,
  tripTransportCities,
  walkingMinutes,
  worksDuring,
  wantsTransportIdeas,
  type TransportCity,
} from './transport';

const ROME = TRANSPORT_CITIES.find((city) => city.key === 'rome') as TransportCity;
const PARIS = TRANSPORT_CITIES.find((city) => city.key === 'paris') as TransportCity;

const flightToRome = makeEvent({
  id: 'flight',
  type: 'flight',
  title: 'Vol Paris → Rome',
  startsAt: '2027-05-12T05:10:00.000Z',
  endsAt: '2027-05-12T07:15:00.000Z',
  location: 'Paris-Charles-de-Gaulle (CDG)',
  endLocation: 'Rome-Fiumicino (FCO)',
  latitude: 49.0097,
  longitude: 2.5479,
  endLatitude: 41.8003,
  endLongitude: 12.2389,
});

describe('réglage « Comment vous déplacez-vous ? »', () => {
  it('propose des idées par défaut, rien avec un propre véhicule', () => {
    expect(wantsTransportIdeas(makeTrip())).toBe(true);
    expect(wantsTransportIdeas(makeTrip({ mobility: 'ideas' }))).toBe(true);
    expect(wantsTransportIdeas(makeTrip({ mobility: 'own' }))).toBe(false);
    expect(wantsTransportIdeas(null)).toBe(false);
  });

  it('toute valeur inconnue redevient « idées »', () => {
    expect(normalizeMobility('own')).toBe('own');
    expect(normalizeMobility('bateau')).toBe('ideas');
    expect(normalizeMobility(undefined)).toBe('ideas');
  });
});

describe('textes et villes', () => {
  it('normalise accents et ponctuation', () => {
    expect(normalizeTransportText('Rome-Fiumicino (FCO)')).toBe('rome fiumicino fco');
    expect(normalizeTransportText('  Lisbonne, Portugal ')).toBe('lisbonne portugal');
  });

  it('reconnaît une ville par son nom, en mots entiers seulement', () => {
    expect(cityFromText('Rome, Italie', TRANSPORT_CITIES)?.key).toBe('rome');
    expect(cityFromText('Roma Termini', TRANSPORT_CITIES)?.key).toBe('rome');
    expect(cityFromText('Barcelona', TRANSPORT_CITIES)?.key).toBe('barcelona');
    // « Romeo » ne doit pas devenir Rome.
    expect(cityFromText('Chez Romeo', TRANSPORT_CITIES)).toBeNull();
    expect(cityFromText('', TRANSPORT_CITIES)).toBeNull();
  });

  it('reconnaît une ville par un aéroport cité', () => {
    expect(cityFromText('Arrivée à Fiumicino', TRANSPORT_CITIES)?.key).toBe('rome');
    expect(cityFromText('Gatwick', TRANSPORT_CITIES)?.key).toBe('london');
  });

  it('trouve la ville la plus proche d’un point (40 km au plus)', () => {
    expect(cityNearPoint({ latitude: 41.89, longitude: 12.49 }, TRANSPORT_CITIES)?.key).toBe('rome');
    expect(cityNearPoint({ latitude: 41.8003, longitude: 12.2389 }, TRANSPORT_CITIES)?.key).toBe('rome');
    expect(cityNearPoint({ latitude: 45.76, longitude: 4.84 }, TRANSPORT_CITIES)?.key).toBe('lyon');
    expect(cityNearPoint({ latitude: 43.6, longitude: 1.44 }, TRANSPORT_CITIES)).toBeNull(); // Toulouse
  });

  it('extrait le nom de ville d’une destination', () => {
    expect(destinationCityName('Naples, Italie')).toBe('Naples');
    expect(destinationCityName('  Porto  ')).toBe('Porto');
    // Un tiret dans un nom ne le coupe pas ; entre deux espaces, il sépare deux villes.
    expect(destinationCityName('Saint-Malo')).toBe('Saint-Malo');
    expect(destinationCityName('Aix-en-Provence, France')).toBe('Aix-en-Provence');
    expect(destinationCityName('Minneapolis-Saint Paul')).toBe('Minneapolis-Saint Paul');
    expect(destinationCityName('Lisbonne - Porto')).toBe('Lisbonne');
    expect(destinationCityName('Lisbonne – Porto')).toBe('Lisbonne');
    expect(destinationCityName('Sagres (Faro) (2 nuits) → Lagos, Portugal')).toBe('Sagres');
  });

  it('ne prend pas un homonyme, et garde ce que dit la destination', () => {
    const named = (text: string) => tripTransportCities(text, [], TRANSPORT_CITIES, stopTransportCity, isThatCity).map(({ key, name, place }) => [key, name, place]);
    expect(named('Paris, France')).toEqual([['paris', 'Paris', undefined]]);
    expect(named('Paris (Texas)')).toEqual([['generic-paris', 'Paris', 'Paris (Texas)']]);
    expect(named('Saint-Malo')).toEqual([['generic-saint-malo', 'Saint-Malo', 'Saint-Malo']]);
    expect(named('Sagres (Faro) (2 nuits) → Lagos, Portugal')).toEqual([
      ['generic-sagres', 'Sagres', 'Sagres (Faro)'],
      ['generic-lagos', 'Lagos', 'Lagos, Portugal'],
    ]);
  });

  it('liste les villes du voyage : destination puis étapes, sans doublon', () => {
    const events = [
      flightToRome,
      makeEvent({ id: 'louvre', type: 'activity', startsAt: '2027-05-14T08:00:00.000Z', location: 'Musée du Louvre, Paris' }),
      makeEvent({ id: 'colisee', type: 'activity', startsAt: '2027-05-13T08:00:00.000Z', location: 'Colisée', latitude: 41.89, longitude: 12.49 }),
    ];
    const keys = tripTransportCities('Rome, Italie', events, TRANSPORT_CITIES, stopTransportCity).map((city) => city.key);
    // Le vol compte pour sa ville d'ARRIVÉE : Paris n'apparaît que grâce au Louvre.
    expect(keys).toEqual(['rome', 'paris']);
  });

  it('une destination hors catalogue donne une ville générique', () => {
    const cities = tripTransportCities('Naples, Italie', [], TRANSPORT_CITIES, stopTransportCity);
    expect(cities).toHaveLength(1);
    expect(cities[0].generic).toBe(true);
    expect(cities[0].name).toBe('Naples');
    expect(tripTransportCities('', [], TRANSPORT_CITIES, stopTransportCity)).toEqual([]);
  });

  it('la ville d’une étape est celle de son arrivée pour un transport', () => {
    expect(eventCity(flightToRome, TRANSPORT_CITIES)?.key).toBe('rome');
    expect(eventCity(makeEvent({ type: 'lodging', location: 'Hôtel à Lisbonne' }), TRANSPORT_CITIES)?.key).toBe('lisbon');
  });
});

describe('arrivées', () => {
  it('reconnaît l’aéroport par son nom, puis par son point GPS', () => {
    expect(hubForArrival(flightToRome, ROME)?.id).toBe('rome-fco');
    const byPoint = { ...flightToRome, endLocation: 'Aéroport', endLatitude: 41.7994, endLongitude: 12.5949 };
    expect(hubForArrival(byPoint, ROME)?.id).toBe('rome-cia');
    expect(hubForArrival({ ...flightToRome, endLocation: '', endLatitude: null, endLongitude: null }, ROME)).toBeNull();
  });

  it('liste les arrivées du planning dans les villes du voyage, sans doublon', () => {
    const train = makeEvent({
      id: 'train',
      type: 'train',
      startsAt: '2027-05-13T07:00:00.000Z',
      endsAt: null,
      endLocation: 'Roma Termini',
    });
    const again = { ...flightToRome, id: 'flight-2', startsAt: '2027-05-12T06:00:00.000Z' };
    const visit = makeEvent({ id: 'visit', type: 'activity', location: 'Rome' });
    const arrivals = tripArrivals([train, again, flightToRome, visit], [ROME]);
    expect(arrivals.map((arrival) => [arrival.eventId, arrival.hub?.id])).toEqual([
      ['flight', 'rome-fco'],
      ['train', 'rome-termini'],
    ]);
    expect(arrivals[0].at).toBe(flightToRome.endsAt);
    // Heure d'arrivée inconnue : jamais celle du départ à la place.
    expect(arrivals[1].at).toBeNull();
  });

  it('ignore les arrivées hors des villes données', () => {
    expect(tripArrivals([flightToRome], [PARIS])).toEqual([]);
    // Lieu d'arrivée vide : le DERNIER aéroport cité dans le titre fait l'arrivée.
    const titleOnly = { ...flightToRome, title: 'Vol CDG → FCO', endLocation: '', endLatitude: null, endLongitude: null };
    const [byTitle] = tripArrivals([titleOnly], [PARIS, ROME]);
    expect(byTitle?.city.key).toBe('rome');
    expect(byTitle?.hub?.id).toBe('rome-fco');
  });

  it('depuis Fiumicino : Leonardo Express, navettes, taxi forfaitaire en tête ; VTC à part', () => {
    const fco = ROME.hubs.find((hub) => hub.id === 'rome-fco') ?? null;
    const { fromHub, anywhere } = arrivalOptions(ROME, fco);
    const ids = fromHub.map((option) => option.id);
    expect(ids[0]).toBe('rome-leonardo-express');
    expect(ids).toEqual(expect.arrayContaining(['rome-fl1', 'rome-fco-bus', 'rome-fco-taxi']));
    expect(ids).not.toContain('rome-cia-train');
    expect(anywhere.map((option) => option.kind).every((kind) => kind === 'taxi' || kind === 'rideHailing' || kind === 'carRental')).toBe(true);
    expect(anywhere.map((option) => option.id)).toContain('rome-uber');
  });

  it('sans lieu reconnu : toutes les options d’arrivée de la ville', () => {
    const { fromHub } = arrivalOptions(ROME, null);
    expect(fromHub.map((option) => option.id)).toEqual(expect.arrayContaining(['rome-leonardo-express', 'rome-cia-train']));
  });

  it('une ville générique propose une recherche de navette', () => {
    const naples = genericTransportCity('Naples');
    expect(arrivalOptions(naples, null).fromHub.map((option) => option.kind)).toEqual(['airportBus']);
    expect(cityOptions(naples).some((option) => option.kind === 'airportBus')).toBe(false);
  });
});

describe('options de la ville', () => {
  it('les navettes d’aéroport ne sont pas mélangées aux transports de la ville', () => {
    const ids = cityOptions(ROME).map((option) => option.id);
    expect(ids).not.toContain('rome-leonardo-express');
    expect(ids).toContain('rome-atac-metro');
    // Taxi officiel et location : présents à l'arrivée ET en ville.
    expect(ids).toEqual(expect.arrayContaining(['rome-taxi', 'rome-car-rental']));
  });

  it('range par famille dans l’ordre prévu, sans section vide', () => {
    const sections = groupByCategory(cityOptions(ROME));
    const order = sections.map((section) => section.category);
    expect(order).toEqual([...order].sort((a, b) => CATEGORY_ORDER.indexOf(a) - CATEGORY_ORDER.indexOf(b)));
    expect(order).toEqual(['transit', 'taxi', 'micro', 'walk', 'car', 'longDistance', 'water']);
    expect(sections.every((section) => section.options.length > 0)).toBe(true);
  });

  it('chaque moyen de transport a une famille', () => {
    for (const kind of TRANSPORT_KINDS) expect(CATEGORY_ORDER).toContain(CATEGORY_OF_KIND[kind]);
  });
});

describe('trajet entre deux étapes', () => {
  it('classe la distance', () => {
    expect(legBand(800)).toBe('walk');
    expect(legBand(1500)).toBe('short');
    expect(legBand(8000)).toBe('city');
    expect(legBand(45_000)).toBe('long');
  });

  it('estime le temps de marche', () => {
    expect(walkingMinutes(800)).toBe(13);
    expect(walkingMinutes(0)).toBe(1);
  });

  it('conseille la marche pour un trajet court, le train pour une excursion', () => {
    expect(legOptions(ROME, 900)[0].kind).toBe('walk');
    expect(legOptions(ROME, 900).some((option) => option.kind === 'carRental')).toBe(false);
    expect(legOptions(ROME, 3000)[0].kind).toBe('metro');
    expect(legOptions(ROME, 60_000)[0].kind).toBe('train');
    expect(legOptions(ROME, 60_000).some((option) => option.kind === 'scooter')).toBe(false);
  });
});

describe('rappels dans l’itinéraire', () => {
  const step = (id: string, type: 'flight' | 'activity' | 'train', distance: number | null) =>
    hintStepOf({ event: { id, type }, distanceFromPrevious: distance });

  it('après un vol : « Comment se déplacer en arrivant ? »', () => {
    expect(transportHintBefore(step('visit', 'activity', 25_000), step('flight', 'flight', null), makeTrip())).toEqual({
      kind: 'arrival',
      eventId: 'flight',
    });
  });

  it('entre deux étapes éloignées : le trajet, sinon rien', () => {
    expect(transportHintBefore(step('b', 'activity', 2400), step('a', 'activity', null), makeTrip())).toEqual({
      kind: 'leg',
      fromId: 'a',
      toId: 'b',
      meters: 2400,
    });
    expect(transportHintBefore(step('b', 'activity', 600), step('a', 'activity', null), makeTrip())).toBeNull();
    expect(transportHintBefore(step('b', 'activity', null), step('a', 'activity', null), makeTrip())).toBeNull();
    expect(transportHintBefore(step('a', 'activity', 5000), null, makeTrip())).toBeNull();
  });

  it('pas de conseil pour aller… à un autre vol', () => {
    expect(transportHintBefore(step('t', 'train', 900), step('f', 'flight', null), makeTrip())).toBeNull();
  });

  it('après la dernière étape seulement si c’est une arrivée', () => {
    expect(transportHintAfterLast(step('f', 'flight', null), makeTrip())).toEqual({ kind: 'arrival', eventId: 'f' });
    expect(transportHintAfterLast(step('v', 'activity', null), makeTrip())).toBeNull();
    expect(transportHintAfterLast(null, makeTrip())).toBeNull();
  });

  it('propre véhicule : aucun rappel, nulle part', () => {
    const own = makeTrip({ mobility: 'own' });
    expect(transportHintBefore(step('v', 'activity', 25_000), step('f', 'flight', null), own)).toBeNull();
    expect(transportHintBefore(step('b', 'activity', 5000), step('a', 'activity', null), own)).toBeNull();
    expect(transportHintAfterLast(step('f', 'flight', null), own)).toBeNull();
  });
});

describe('liens', () => {
  it('accepte seulement https pour un site, et un schéma d’app inoffensif', () => {
    expect(isSafeWebUrl('https://www.uber.com/fr/')).toBe(true);
    expect(isSafeWebUrl('http://www.uber.com/')).toBe(false);
    expect(isSafeWebUrl('javascript:alert(1)')).toBe(false);
    expect(isAppUrl('uber://')).toBe(true);
    expect(isAppUrl('https://www.uber.com')).toBe(false);
    expect(isAppUrl('javascript://x')).toBe(false);
    expect(isAppUrl(undefined)).toBe(false);
  });

  it('tente l’app puis le site ; jamais l’app dans un navigateur', () => {
    const option = { url: 'https://www.uber.com/fr/fr/ride/', appUrl: 'uber://' };
    expect(linkCandidates(option, false)).toEqual(['uber://', 'https://www.uber.com/fr/fr/ride/']);
    expect(linkCandidates(option, true)).toEqual(['https://www.uber.com/fr/fr/ride/']);
    expect(linkCandidates({ url: 'http://pas-sur.example' }, false)).toEqual([]);
  });
});

describe('catalogue', () => {
  const all = [...TRANSPORT_CITIES, genericTransportCity('Naples')];

  it('chaque option a un lien officiel en https, un résumé et des identifiants uniques', () => {
    const ids = new Set<string>();
    for (const city of all) {
      for (const option of city.options) {
        expect(isSafeWebUrl(option.url)).toBe(true);
        if (option.appUrl) expect(isAppUrl(option.appUrl)).toBe(true);
        expect(option.summary.length).toBeGreaterThan(10);
        expect(ids.has(option.id)).toBe(false);
        ids.add(option.id);
        for (const hub of option.hubs ?? []) {
          if (!city.generic) expect(city.hubs.map((candidate) => candidate.id)).toContain(hub);
        }
      }
    }
  });

  it('Rome est complète : aéroports, métro, bus, tram, taxis, VTC, trottinettes, vélos, marche, location, ferries', () => {
    const kinds = new Set(ROME.options.map((option) => option.kind));
    for (const kind of ['airportTrain', 'airportBus', 'metro', 'bus', 'tram', 'transitPass', 'taxi', 'rideHailing', 'scooter', 'bike', 'moped', 'walk', 'carRental', 'carSharing', 'train', 'carpool', 'coach', 'ferry'] as const) {
      expect(kinds.has(kind)).toBe(true);
    }
    expect(ROME.hubs.map((hub) => hub.id)).toEqual(expect.arrayContaining(['rome-fco', 'rome-cia', 'rome-termini']));
  });

  it('chaque ville du catalogue a de quoi venir de l’aéroport, des transports, des taxis et la marche', () => {
    for (const city of TRANSPORT_CITIES) {
      const kinds = new Set(city.options.map((option) => option.kind));
      expect(city.hubs.some((hub) => hub.kind === 'airport')).toBe(true);
      expect(arrivalOptions(city, city.hubs[0]).fromHub.length).toBeGreaterThan(0);
      expect(kinds.has('metro') || kinds.has('tram')).toBe(true);
      expect(kinds.has('taxi')).toBe(true);
      expect(kinds.has('walk')).toBe(true);
    }
  });
});

describe('travaux annoncés', () => {
  const lyon = TRANSPORT_CITIES.find((city) => city.key === 'lyon') as TransportCity;
  const ids = (start: string, end: string) => worksDuring(lyon, start, end).map((one) => one.id);
  it('seulement ceux qui tombent pendant le voyage', () => {
    expect(ids('2027-01-15', '2027-01-18')).toEqual(['lyon-metro-c', 'lyon-f1', 'lyon-metro-d-hiver']);
    expect(ids('2027-03-31', '2027-04-02')).toEqual(['lyon-metro-c', 'lyon-metro-d-printemps']);
    expect(ids('2027-06-10', '2027-06-12')).toEqual([]);
    expect(worksDuring(ROME, '2027-01-15', '2027-01-18')).toEqual([]);
  });
  it('des dates dans l’ordre, un lien en https', () => {
    for (const one of TRANSPORT_CITIES.flatMap((city) => city.works ?? [])) expect([one.id, one.from <= one.until, one.url.startsWith('https://')]).toEqual([one.id, true, true]);
  });
});
