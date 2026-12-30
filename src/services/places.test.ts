/**
 * Service « lieux » : position, recherche d'adresse, ouverture de Plans / Google Maps.
 * Le module natif est remplacé par un faux : on vérifie surtout que RIEN ne lève d'erreur
 * (refus d'autorisation, pas de réseau, navigateur) et que les réponses sont propres.
 */
import * as Location from 'expo-location';
import { Linking, Platform } from 'react-native';

import {
  followPosition,
  formatAddress,
  geocodeAddress,
  getCurrentPosition,
  openAppSettings,
  openMapLink,
  reverseGeocode,
  searchOnMap,
} from './places';

jest.mock('expo-location', () => ({
  Accuracy: { Balanced: 3, High: 4 },
  watchPositionAsync: jest.fn(),
  requestForegroundPermissionsAsync: jest.fn(),
  getForegroundPermissionsAsync: jest.fn(),
  hasServicesEnabledAsync: jest.fn(),
  getCurrentPositionAsync: jest.fn(),
  getLastKnownPositionAsync: jest.fn(),
  geocodeAsync: jest.fn(),
  reverseGeocodeAsync: jest.fn(),
}));

const location = jest.mocked(Location);
const originalOS = Platform.OS;

function setPlatform(os: typeof Platform.OS) {
  Object.defineProperty(Platform, 'OS', { configurable: true, get: () => os });
}

function permission(granted: boolean, canAskAgain = true): Location.LocationPermissionResponse {
  return {
    granted,
    canAskAgain,
    status: (granted ? 'granted' : 'denied') as Location.PermissionStatus,
    expires: 'never',
  };
}

function position(latitude: number, longitude: number, accuracy: number | null = 12.4): Location.LocationObject {
  return {
    timestamp: 1_800_000_000_000,
    coords: { latitude, longitude, accuracy, altitude: null, altitudeAccuracy: null, heading: null, speed: null },
  };
}

let openURL: jest.SpyInstance;
let openSettings: jest.SpyInstance;

beforeEach(() => {
  jest.resetAllMocks();
  jest.useRealTimers();
  setPlatform('ios');
  location.requestForegroundPermissionsAsync.mockResolvedValue(permission(true));
  location.getForegroundPermissionsAsync.mockResolvedValue(permission(true));
  location.hasServicesEnabledAsync.mockResolvedValue(true);
  location.getLastKnownPositionAsync.mockResolvedValue(null);
  openURL = jest.spyOn(Linking, 'openURL').mockResolvedValue(undefined);
  openSettings = jest.spyOn(Linking, 'openSettings').mockResolvedValue(undefined);
});

afterAll(() => {
  setPlatform(originalOS);
});

describe('suivre la position (partage en cours)', () => {
  afterEach(() => setPlatform(originalOS));
  const settle = () => new Promise((resolve) => setTimeout(resolve, 0));
  it('donne chaque position, puis plus rien une fois arrêté', async () => {
    const remove = jest.fn();
    let tell: (value: Location.LocationObject) => void = () => {};
    location.getForegroundPermissionsAsync.mockResolvedValue(permission(true));
    location.watchPositionAsync.mockImplementation(async (_options, callback) => {
      tell = callback;
      return { remove };
    });
    const seen = jest.fn();
    const stop = followPosition(seen, jest.fn());
    await settle();
    tell(position(48.58, 7.75));
    expect(seen).toHaveBeenCalledWith({ point: { latitude: 48.58, longitude: 7.75 }, accuracyMeters: 12, at: 1_800_000_000_000 });
    stop();
    expect(remove).toHaveBeenCalledTimes(1);
    tell(position(48.6, 7.75));
    expect(seen).toHaveBeenCalledTimes(1);
  });
  it('arrêté pendant que le téléphone se prépare : la surveillance est quand même coupée', async () => {
    const remove = jest.fn();
    location.getForegroundPermissionsAsync.mockResolvedValue(permission(true));
    let ready: (watch: { remove: () => void }) => void = () => {};
    location.watchPositionAsync.mockImplementation(() => new Promise((resolve) => (ready = resolve)));
    const stop = followPosition(jest.fn(), jest.fn());
    await settle();
    stop();
    ready({ remove });
    await settle();
    expect(remove).toHaveBeenCalledTimes(1);
    // Arrêté encore plus tôt : elle ne commence même pas.
    location.watchPositionAsync.mockClear();
    followPosition(jest.fn(), jest.fn())();
    await settle();
    expect(location.watchPositionAsync).not.toHaveBeenCalled();
  });
  it('sans autorisation : ne la redemande pas, le dit', async () => {
    location.requestForegroundPermissionsAsync.mockClear();
    location.getForegroundPermissionsAsync.mockResolvedValue(permission(false));
    const trouble = jest.fn();
    followPosition(jest.fn(), trouble);
    await settle();
    expect(trouble).toHaveBeenCalledWith('denied');
    expect(location.requestForegroundPermissionsAsync).not.toHaveBeenCalled();
  });
});

describe('position actuelle', () => {
  it('rend le point, arrondi, avec la précision annoncée', async () => {
    location.getCurrentPositionAsync.mockResolvedValue(position(41.89021234567, 12.49223456789));
    await expect(getCurrentPosition()).resolves.toEqual({
      status: 'ok',
      point: { latitude: 41.890212, longitude: 12.492235 },
      accuracyMeters: 12,
      at: 1_800_000_000_000,
    });
    expect(location.requestForegroundPermissionsAsync).toHaveBeenCalledTimes(1);
  });

  it('un refus est une réponse normale : aucune position n’est demandée', async () => {
    location.requestForegroundPermissionsAsync.mockResolvedValue(permission(false, true));
    await expect(getCurrentPosition()).resolves.toEqual({ status: 'denied', canAskAgain: true });
    location.requestForegroundPermissionsAsync.mockResolvedValue(permission(false, false));
    await expect(getCurrentPosition()).resolves.toEqual({ status: 'denied', canAskAgain: false });
    expect(location.getCurrentPositionAsync).not.toHaveBeenCalled();
  });

  it('signale le service de localisation coupé', async () => {
    location.hasServicesEnabledAsync.mockResolvedValue(false);
    await expect(getCurrentPosition()).resolves.toEqual({ status: 'disabled' });
  });

  it('se rabat sur la dernière position connue si le GPS échoue', async () => {
    location.getCurrentPositionAsync.mockRejectedValue(new Error('kCLErrorDomain 0'));
    location.getLastKnownPositionAsync.mockResolvedValue(position(48.8566, 2.3522, null));
    await expect(getCurrentPosition()).resolves.toEqual({
      status: 'ok',
      point: { latitude: 48.8566, longitude: 2.3522 },
      accuracyMeters: null,
      at: 1_800_000_000_000,
    });
  });

  it('n’attend pas indéfiniment une position qui ne vient pas', async () => {
    jest.useFakeTimers();
    location.getCurrentPositionAsync.mockReturnValue(new Promise(() => undefined));
    const pending = getCurrentPosition();
    await jest.advanceTimersByTimeAsync(20_000);
    await expect(pending).resolves.toEqual({ status: 'unavailable' });
  });

  it('ne lève jamais d’erreur, même si le module natif plante', async () => {
    location.requestForegroundPermissionsAsync.mockRejectedValue(new Error('module absent'));
    await expect(getCurrentPosition()).resolves.toEqual({ status: 'unavailable' });
    location.requestForegroundPermissionsAsync.mockResolvedValue(permission(true));
    location.getCurrentPositionAsync.mockResolvedValue(position(Number.NaN, 400));
    await expect(getCurrentPosition()).resolves.toEqual({ status: 'unavailable' });
  });

  describe('dans un navigateur : la position de Safari, sans toucher au module natif', () => {
    const before = Object.getOwnPropertyDescriptor(globalThis, 'navigator');
    const browser = (geolocation: unknown) => Object.defineProperty(globalThis, 'navigator', { configurable: true, value: { geolocation } });
    beforeEach(() => setPlatform('web'));
    afterEach(() => {
      if (before) Object.defineProperty(globalThis, 'navigator', before);
      else Reflect.deleteProperty(globalThis, 'navigator');
      expect(location.requestForegroundPermissionsAsync).not.toHaveBeenCalled();
    });

    it('trouvée, refusée, introuvable, ou absente', async () => {
      browser({ getCurrentPosition: (ok: (value: unknown) => void) => ok({ timestamp: 5, coords: { latitude: 48.58, longitude: 7.75, accuracy: 24.4 } }) });
      await expect(getCurrentPosition()).resolves.toEqual({ status: 'ok', point: { latitude: 48.58, longitude: 7.75 }, accuracyMeters: 24, at: 5 });
      browser({ getCurrentPosition: (_ok: unknown, fail: (value: unknown) => void) => fail({ code: 1 }) });
      await expect(getCurrentPosition()).resolves.toEqual({ status: 'denied', canAskAgain: true });
      browser({ getCurrentPosition: (_ok: unknown, fail: (value: unknown) => void) => fail({ code: 3 }) });
      await expect(getCurrentPosition()).resolves.toEqual({ status: 'unavailable' });
      browser(undefined);
      await expect(getCurrentPosition()).resolves.toEqual({ status: 'unavailable' });
    });
  });
});

describe('adresse → coordonnées', () => {
  it('rend le premier résultat valable', async () => {
    location.geocodeAsync.mockResolvedValue([
      { latitude: 999, longitude: 0 },
      { latitude: 41.8902, longitude: 12.4922 },
    ]);
    await expect(geocodeAddress('  Piazza del Colosseo, Rome ')).resolves.toEqual({ latitude: 41.8902, longitude: 12.4922 });
    expect(location.geocodeAsync).toHaveBeenCalledWith('Piazza del Colosseo, Rome');
  });

  it('rend null quand rien n’est trouvé ou que le texte est vide', async () => {
    location.geocodeAsync.mockResolvedValue([]);
    await expect(geocodeAddress('zzzz')).resolves.toBeNull();
    await expect(geocodeAddress('   ')).resolves.toBeNull();
    await expect(geocodeAddress(undefined as unknown as string)).resolves.toBeNull();
    expect(location.geocodeAsync).toHaveBeenCalledTimes(1);
  });

  it('rend null hors ligne (le géocodeur du téléphone échoue) au lieu de planter', async () => {
    location.geocodeAsync.mockRejectedValue(new Error('kCLErrorDomain error 2 (network)'));
    await expect(geocodeAddress('Rome')).resolves.toBeNull();
  });

  it('rend null dans un navigateur', async () => {
    setPlatform('web');
    await expect(geocodeAddress('Rome')).resolves.toBeNull();
    expect(location.geocodeAsync).not.toHaveBeenCalled();
  });

  it('sur Android, demande d’abord l’autorisation de position et s’arrête si elle est refusée', async () => {
    setPlatform('android');
    location.getForegroundPermissionsAsync.mockResolvedValue(permission(false, true));
    location.requestForegroundPermissionsAsync.mockResolvedValue(permission(false, false));
    await expect(geocodeAddress('Rome')).resolves.toBeNull();
    expect(location.geocodeAsync).not.toHaveBeenCalled();

    location.requestForegroundPermissionsAsync.mockResolvedValue(permission(true));
    location.geocodeAsync.mockResolvedValue([{ latitude: 41.9, longitude: 12.5 }]);
    await expect(geocodeAddress('Rome')).resolves.toEqual({ latitude: 41.9, longitude: 12.5 });
  });

  it('sur iPhone, ne demande aucune autorisation pour chercher une adresse', async () => {
    location.geocodeAsync.mockResolvedValue([{ latitude: 41.9, longitude: 12.5 }]);
    await geocodeAddress('Rome');
    expect(location.requestForegroundPermissionsAsync).not.toHaveBeenCalled();
    expect(location.getForegroundPermissionsAsync).not.toHaveBeenCalled();
  });
});

describe('coordonnées → adresse', () => {
  const colisee = { latitude: 41.8902, longitude: 12.4922 };

  it('écrit une adresse courte', async () => {
    location.reverseGeocodeAsync.mockResolvedValue([
      {
        name: 'Colosseo',
        street: 'Piazza del Colosseo',
        streetNumber: '1',
        city: 'Rome',
        district: null,
        region: 'Latium',
        subregion: null,
        country: 'Italie',
        postalCode: '00184',
        isoCountryCode: 'IT',
        timezone: 'Europe/Rome',
        formattedAddress: null,
      },
    ]);
    await expect(reverseGeocode(colisee)).resolves.toBe('Colosseo, Piazza del Colosseo 1, Rome');
  });

  it('rend null sans résultat, hors ligne, dans un navigateur ou pour un point invalide', async () => {
    location.reverseGeocodeAsync.mockResolvedValue([]);
    await expect(reverseGeocode(colisee)).resolves.toBeNull();
    location.reverseGeocodeAsync.mockRejectedValue(new Error('réseau'));
    await expect(reverseGeocode(colisee)).resolves.toBeNull();
    await expect(reverseGeocode({ latitude: 120, longitude: 0 })).resolves.toBeNull();
    setPlatform('web');
    await expect(reverseGeocode(colisee)).resolves.toBeNull();
  });

  it('compose l’adresse sans répéter la rue ni la ville', () => {
    expect(formatAddress({ name: 'Via della Scala 31', street: 'Via della Scala', streetNumber: '31', city: 'Rome' })).toBe(
      'Via della Scala 31, Rome',
    );
    expect(formatAddress({ name: 'Rome', city: 'Rome' })).toBe('Rome');
    expect(formatAddress({ street: 'Rue de Rivoli', streetNumber: '10', city: 'Paris' })).toBe('Rue de Rivoli 10, Paris');
    expect(formatAddress({ name: null, street: null, city: null, region: 'Latium' })).toBe('Latium');
    expect(formatAddress({ formattedAddress: '111 8th Avenue, New York, NY' })).toBe('111 8th Avenue, New York, NY');
    expect(formatAddress({ country: 'Italie' })).toBe('Italie');
    expect(formatAddress({})).toBe('');
  });

  it('coupe une adresse trop longue pour le champ « Lieu »', () => {
    const line = formatAddress({ name: 'A'.repeat(200), city: 'Rome' });
    expect(line.length).toBeLessThanOrEqual(120);
    expect(line.endsWith('…')).toBe(true);
  });
});

describe('ouverture de Plans / Google Maps', () => {
  it('ouvre un lien https et dit si cela a marché', async () => {
    await expect(openMapLink('https://maps.apple.com/?daddr=41.8902,12.4922&dirflg=w')).resolves.toBe(true);
    expect(openURL).toHaveBeenCalledWith('https://maps.apple.com/?daddr=41.8902,12.4922&dirflg=w');
  });

  it('rend false si le téléphone refuse, sans lever d’erreur', async () => {
    openURL.mockRejectedValue(new Error('Unable to open URL'));
    await expect(openMapLink('https://www.google.com/maps/dir/?api=1&destination=41,12')).resolves.toBe(false);
  });

  it('n’ouvre que des adresses https', async () => {
    await expect(openMapLink(null)).resolves.toBe(false);
    await expect(openMapLink('')).resolves.toBe(false);
    await expect(openMapLink('javascript:alert(1)')).resolves.toBe(false);
    await expect(openMapLink('comgooglemaps://?q=41,12')).resolves.toBe(false);
    expect(openURL).not.toHaveBeenCalled();
  });

  it('cherche ce que BagaGang n’a pas : seuls les mots et le nom de la ville partent', async () => {
    await expect(searchOnMap('médecin', 'Annecy')).resolves.toBe(true);
    expect(openURL).toHaveBeenLastCalledWith('https://maps.apple.com/?q=m%C3%A9decin%20Annecy');
    setPlatform('web');
    await searchOnMap('médecin', 'Annecy');
    expect(openURL).toHaveBeenLastCalledWith('https://www.google.com/maps/search/?api=1&query=m%C3%A9decin%20Annecy');
  });

  it('ouvre les réglages du téléphone, sauf dans un navigateur', async () => {
    await expect(openAppSettings()).resolves.toBe(true);
    openSettings.mockRejectedValue(new Error('impossible'));
    await expect(openAppSettings()).resolves.toBe(false);
    setPlatform('web');
    openSettings.mockClear();
    await expect(openAppSettings()).resolves.toBe(false);
    expect(openSettings).not.toHaveBeenCalled();
  });
});
