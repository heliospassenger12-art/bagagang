import { AIRPORTS } from '@/data/airports';
import { ARRIVAL_PHRASES } from '@/data/phrases';

import {
  arrivalAirportOf,
  arrivalPointOf,
  canReachLodging,
  emergencyNumbers,
  has112,
  lastAirportInText,
  lodgingAfter,
  offersArrivalHelp,
  PHRASE_LANGUAGES,
  phraseLanguageFor,
  sharedEmergencyNumbers,
  speaksFrench,
} from './arrival';
import { makeEvent } from './testing';

const numbers = (country: string | null) => emergencyNumbers(country).map(({ number }) => number);

describe('arrivée', () => {
  it('« Je suis arrivé » : vols, trains et bateaux seulement', () => {
    expect(offersArrivalHelp('flight')).toBe(true);
    expect(offersArrivalHelp('train')).toBe(true);
    expect(offersArrivalHelp('car')).toBe(false);
    expect(offersArrivalHelp('lodging')).toBe(false);
  });

  it('aéroport d’arrivée : le DERNIER cité, sinon le point d’arrivée', () => {
    expect(lastAirportInText('Vol MRS → FCO', AIRPORTS)?.code).toBe('FCO');
    expect(lastAirportInText('Marseille - Lisbonne', AIRPORTS)?.code).toBe('LIS');
    expect(lastAirportInText('Vol du matin', AIRPORTS)).toBeNull();
    expect(lastAirportInText('Vol Nice → Milan Linate', AIRPORTS)?.code).toBe('LIN');
    expect(lastAirportInText('Vol Nice → Bruxelles-Charleroi', AIRPORTS)?.code).toBe('CRL');
    expect(lastAirportInText('Porto → Porto-Vecchio en bateau', AIRPORTS)?.code).toBe('OPO');
    expect(arrivalAirportOf({ title: 'Vol', endLocation: 'Aéroport de Barcelone', endLatitude: null, endLongitude: null }, AIRPORTS)?.code).toBe('BCN');
    expect(arrivalAirportOf({ title: 'Vol', endLocation: '', endLatitude: 41.8, endLongitude: 12.24 }, AIRPORTS)?.code).toBe('FCO');
    const fco = AIRPORTS.find((item) => item.code === 'FCO')!;
    expect(arrivalPointOf({ endLatitude: null, endLongitude: null }, fco)).toEqual(fco.point);
    expect(arrivalPointOf({ endLatitude: 1, endLongitude: 2 }, fco)).toEqual({ latitude: 1, longitude: 2 });
  });

  it('langue des phrases : celle du pays, l’anglais sinon', () => {
    expect(phraseLanguageFor('IT')).toBe('it');
    expect(phraseLanguageFor('PT')).toBe('pt');
    expect(phraseLanguageFor('FR')).toBe('en');
    expect(phraseLanguageFor('PL')).toBe('pl');
    expect(phraseLanguageFor('SK')).toBe('cs');
    expect(phraseLanguageFor('CY')).toBe('el');
    expect(phraseLanguageFor('RS')).toBe('hr');
    expect(phraseLanguageFor('NO')).toBe('nb');
    expect(phraseLanguageFor('LV')).toBe('en');
    expect(phraseLanguageFor(null)).toBe('en');
    expect(speaksFrench('BE')).toBe(true);
    expect(speaksFrench('ES')).toBe(false);
  });

  it('chaque phrase existe dans toutes les langues', () => {
    for (const phrase of ARRIVAL_PHRASES) {
      for (const language of PHRASE_LANGUAGES) expect(phrase.translations[language].trim()).not.toBe('');
      expect(Object.keys(phrase.translations).sort()).toEqual([...PHRASE_LANGUAGES].sort());
    }
  });

  it('112 : seulement là où il répond', () => {
    expect(has112('IT')).toBe(true);
    expect(has112('ch')).toBe(true);
    expect(has112('US')).toBe(false);
    expect(has112(undefined)).toBe(false);
    expect(numbers('fr')).toEqual(['112', '15', '17', '18', '114']);
    expect(numbers('CH')).toEqual(['112']);
    expect(numbers(null)).toEqual([]);
  });

  it('Amérique : le numéro du pays quand deux sources s’accordent, rien sinon ; la France d’outre-mer comme la France', () => {
    expect(numbers('US')).toEqual(['911']);
    expect(numbers('BR')).toEqual(['192', '190', '193']);
    expect(numbers('MQ')).toEqual(numbers('FR'));
    expect(numbers('BO')).toEqual([]);
  });

  it('pays pas sûr : le numéro unique seulement, et le même partout', () => {
    expect(sharedEmergencyNumbers(['FR', 'CH']).map(({ number }) => number)).toEqual(['112']);
    expect(sharedEmergencyNumbers(['US', 'CA']).map(({ number }) => number)).toEqual(['911']);
    expect(sharedEmergencyNumbers(['US', 'FR'])).toEqual([]);
    expect(sharedEmergencyNumbers(['BR'])).toEqual([]);
    expect(sharedEmergencyNumbers([])).toEqual([]);
  });

  it('logement à rejoindre : celui de la nuit d’arrivée, sinon le prochain', () => {
    const hotel = makeEvent({ id: 'h1', type: 'lodging', startsAt: '2027-05-01T14:00:00.000Z', endsAt: '2027-05-03T10:00:00.000Z', latitude: 41.9, longitude: 12.5 });
    const later = makeEvent({ id: 'h2', type: 'lodging', startsAt: '2027-05-03T14:00:00.000Z', endsAt: null, latitude: 43.7, longitude: 11.2 });
    const events = [later, makeEvent({ id: 'visite', type: 'activity', startsAt: '2027-05-01T12:00:00.000Z', endsAt: null }), hotel];
    expect(lodgingAfter(events, '2027-05-01T11:00:00.000Z')?.id).toBe('h1');
    expect(lodgingAfter(events, '2027-05-02T20:00:00.000Z')?.id).toBe('h1');
    expect(lodgingAfter(events, '2027-05-03T12:00:00.000Z')?.id).toBe('h2');
    expect(lodgingAfter(events, '2027-06-01T12:00:00.000Z')).toBeNull();
    // On sait y aller avec son point, ou avec son adresse écrite.
    expect(canReachLodging(hotel)).toBe(true);
    const bare = makeEvent({ id: 'h0', type: 'lodging', location: '' });
    expect(canReachLodging(bare)).toBe(false);
    expect(canReachLodging({ ...bare, location: 'Chez Malik' })).toBe(false);
    expect(canReachLodging({ ...bare, location: '12 rue des Lilas, Strasbourg' })).toBe(true);
    expect(canReachLodging({ ...bare, type: 'activity', location: '12 rue des Lilas, Strasbourg' })).toBe(false);
  });
});
