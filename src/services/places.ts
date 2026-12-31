/**
 * Lieux : position du téléphone, recherche d'adresse et ouverture de Plans / Google Maps.
 *
 * Tout passe par `expo-location` (inclus dans Expo Go, aucune clé à fournir) :
 * - la position demande l'autorisation « pendant l'utilisation de l'app » ; un refus est une
 *   réponse normale, pas une erreur ;
 * - la recherche d'adresse utilise le géocodeur du téléphone (Apple sur iPhone) : elle a besoin de
 *   réseau et rend simplement `null` hors ligne ou dans un navigateur.
 *
 * Aucune fonction de ce fichier ne lève d'erreur : l'écran reçoit toujours une réponse à afficher.
 * Rien n'est enregistré ici : la position sert à remplir un formulaire, c'est le service du
 * planning qui l'écrit, avec ses contrôles.
 */
import * as Location from 'expo-location';
import { Linking, Platform } from 'react-native';

import { appleMapsSearchUrl, googleMapsSearchUrl, toGeoPoint, type GeoPoint } from '@/domain/itinerary';

/**
 * La recherche d'adresse DU TÉLÉPHONE : elle n'existe pas dans un navigateur, où `services/addressSearch.ts` la remplace en France.
 * La position actuelle, elle, existe partout (celle du navigateur, avec son autorisation).
 */
export const ADDRESS_SEARCH_AVAILABLE = Platform.OS !== 'web';

export type CurrentPositionResult =
  | { status: 'ok'; point: GeoPoint; /** Précision annoncée par le téléphone, en mètres. */ accuracyMeters: number | null; /** Quand le téléphone l'a obtenue (ms) : elle peut dater un peu. */ at: number }
  /** Autorisation refusée. `canAskAgain` faux : il faut passer par les Réglages du téléphone. */
  | { status: 'denied'; canAskAgain: boolean }
  /** Le service de localisation du téléphone est coupé. */
  | { status: 'disabled' }
  /** Position introuvable à temps, ou erreur du téléphone. */
  | { status: 'unavailable' };

/** Au-delà, on arrête d'attendre : en intérieur le GPS peut chercher très longtemps. */
const POSITION_TIMEOUT_MS = 15_000;
const GEOCODE_TIMEOUT_MS = 12_000;
/** Longueur maximale du champ « Lieu » du formulaire. */
const MAX_ADDRESS_LENGTH = 120;

/** Attend la promesse, mais pas plus que `ms` : passé ce délai, la réponse est `null`. */
function withTimeout<T>(promise: Promise<T>, ms: number): Promise<T | null> {
  return new Promise((resolve) => {
    const timer = setTimeout(() => resolve(null), ms);
    promise.then(
      (value) => {
        clearTimeout(timer);
        resolve(value);
      },
      () => {
        clearTimeout(timer);
        resolve(null);
      },
    );
  });
}

function pointFrom(position: Location.LocationObject | null): { point: GeoPoint; accuracyMeters: number | null; at: number } | null {
  if (!position) return null;
  const point = toGeoPoint(position.coords.latitude, position.coords.longitude);
  if (!point) return null;
  const accuracy = position.coords.accuracy;
  return { point, accuracyMeters: typeof accuracy === 'number' && Number.isFinite(accuracy) ? Math.round(accuracy) : null, at: position.timestamp || Date.now() };
}

/** Position donnée par le navigateur (Safari demande lui-même l'autorisation). */
function browserPosition(): Promise<CurrentPositionResult> {
  const geolocation = typeof navigator === 'undefined' ? undefined : navigator.geolocation;
  if (!geolocation) return Promise.resolve({ status: 'unavailable' });
  return new Promise((resolve) => {
    geolocation.getCurrentPosition(
      ({ coords, timestamp }) => {
        const point = toGeoPoint(coords.latitude, coords.longitude);
        resolve(
          point
            ? { status: 'ok', point, accuracyMeters: Number.isFinite(coords.accuracy) ? Math.round(coords.accuracy) : null, at: timestamp || Date.now() }
            : { status: 'unavailable' },
        );
      },
      // 1 : refusée (par la personne, ou par les réglages de Safari).
      (error) => resolve(error.code === 1 ? { status: 'denied', canAskAgain: true } : { status: 'unavailable' }),
      { enableHighAccuracy: true, timeout: POSITION_TIMEOUT_MS, maximumAge: 60_000 },
    );
  });
}

/**
 * Position actuelle du téléphone. Demande l'autorisation la première fois (« pendant l'utilisation »).
 * `ask: false` : ne fait jamais apparaître la question du téléphone (rien n'a été touché).
 * Ne lève jamais d'erreur : voir `CurrentPositionResult`.
 */
export async function getCurrentPosition({ ask = true }: { ask?: boolean } = {}): Promise<CurrentPositionResult> {
  if (Platform.OS === 'web') return browserPosition();
  try {
    const permission = ask ? await Location.requestForegroundPermissionsAsync() : await Location.getForegroundPermissionsAsync();
    if (!permission.granted) return { status: 'denied', canAskAgain: permission.canAskAgain !== false };
    if (!(await Location.hasServicesEnabledAsync())) return { status: 'disabled' };

    const fresh = pointFrom(
      await withTimeout(Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.Balanced }), POSITION_TIMEOUT_MS),
    );
    if (fresh) return { status: 'ok', ...fresh };
    // Pas de position à temps : la dernière connue vaut mieux que rien (elle peut dater de quelques minutes).
    const last = pointFrom(await withTimeout(Location.getLastKnownPositionAsync(), 3000));
    return last ? { status: 'ok', ...last } : { status: 'unavailable' };
  } catch {
    return { status: 'unavailable' };
  }
}

/** Ce qui empêche de connaître la position, une fois le partage commencé. */
export type PositionTrouble = 'denied' | 'unavailable';

/**
 * Suit la position tant que l'app est ouverte (jamais en arrière-plan). L'autorisation a déjà été demandée par
 * `getCurrentPosition` : celle-ci n'est pas redemandée. Renvoie de quoi arrêter.
 */
export function followPosition(onPoint: (place: { point: GeoPoint; accuracyMeters: number | null; at: number }) => void, onTrouble: (why: PositionTrouble) => void): () => void {
  let stopped = false;
  let stop = () => {};
  if (Platform.OS === 'web') {
    const geolocation = typeof navigator === 'undefined' ? undefined : navigator.geolocation;
    if (!geolocation) {
      onTrouble('unavailable');
      return stop;
    }
    const id = geolocation.watchPosition(
      ({ coords, timestamp }) => {
        const point = toGeoPoint(coords.latitude, coords.longitude);
        if (point && !stopped) onPoint({ point, accuracyMeters: Number.isFinite(coords.accuracy) ? Math.round(coords.accuracy) : null, at: timestamp || Date.now() });
      },
      (error) => {
        if (!stopped) onTrouble(error.code === 1 ? 'denied' : 'unavailable');
      },
      { enableHighAccuracy: true, maximumAge: 10_000 },
    );
    stop = () => geolocation.clearWatch(id);
  } else {
    const start = async () => {
      if (!(await Location.getForegroundPermissionsAsync()).granted) {
        if (!stopped) onTrouble('denied');
        return;
      }
      if (stopped) return;
      const watch = await Location.watchPositionAsync({ accuracy: Location.Accuracy.High, distanceInterval: 10, timeInterval: 10_000 }, (position) => {
        const place = pointFrom(position);
        if (place && !stopped) onPoint(place);
      });
      // Arrêté pendant que le téléphone se préparait.
      if (stopped) watch.remove();
      else stop = () => watch.remove();
    };
    start().catch(() => {
      if (!stopped) onTrouble('unavailable');
    });
  }
  return () => {
    stopped = true;
    stop();
  };
}

/** Android exige l'autorisation de position pour chercher une adresse ; l'iPhone non. */
async function geocoderAllowed(): Promise<boolean> {
  if (Platform.OS !== 'android') return true;
  const current = await Location.getForegroundPermissionsAsync();
  if (current.granted) return true;
  if (current.canAskAgain === false) return false;
  return (await Location.requestForegroundPermissionsAsync()).granted;
}

/**
 * Adresse ou nom de lieu → point GPS (« Piazza del Colosseo, Rome » → 41,89 / 12,49).
 * `null` si rien n'est trouvé, sans réseau, ou dans un navigateur.
 */
export async function geocodeAddress(address: string): Promise<GeoPoint | null> {
  const query = typeof address === 'string' ? address.trim() : '';
  if (Platform.OS === 'web' || query.length === 0) return null;
  try {
    if (!(await geocoderAllowed())) return null;
    const results = await withTimeout(Location.geocodeAsync(query), GEOCODE_TIMEOUT_MS);
    for (const result of results ?? []) {
      const point = toGeoPoint(result.latitude, result.longitude);
      if (point) return point;
    }
    return null;
  } catch {
    return null;
  }
}

/** Morceaux d'adresse rendus par le téléphone dont on se sert pour écrire une ligne lisible. */
export type AddressParts = Partial<
  Pick<
    Location.LocationGeocodedAddress,
    'name' | 'street' | 'streetNumber' | 'city' | 'district' | 'subregion' | 'region' | 'country' | 'formattedAddress'
  >
>;

function clean(value: string | null | undefined): string {
  return typeof value === 'string' ? value.trim() : '';
}

/**
 * Écrit une adresse courte à partir des morceaux rendus par le téléphone :
 * « Colosseo, Piazza del Colosseo, Rome ». Chaîne vide si rien d'utilisable.
 */
export function formatAddress(parts: AddressParts): string {
  const name = clean(parts.name);
  const street = clean(parts.street);
  const number = clean(parts.streetNumber);
  const city = clean(parts.city) || clean(parts.district) || clean(parts.subregion) || clean(parts.region);
  const pieces: string[] = [];
  if (name) pieces.push(name);
  // Le « nom » est souvent déjà la rue (« Via della Scala 31 ») : on ne la répète pas.
  if (street && !name.toLowerCase().includes(street.toLowerCase())) {
    pieces.push(number ? `${street} ${number}` : street);
  }
  if (city && !pieces.some((piece) => piece.toLowerCase() === city.toLowerCase())) pieces.push(city);
  let line = pieces.join(', ');
  if (!line) line = clean(parts.formattedAddress) || clean(parts.country);
  return line.length > MAX_ADDRESS_LENGTH ? `${line.slice(0, MAX_ADDRESS_LENGTH - 1).trimEnd()}…` : line;
}

/**
 * Point GPS → adresse lisible. `null` si rien n'est trouvé, sans réseau, ou dans un navigateur.
 */
export async function reverseGeocode(point: GeoPoint): Promise<string | null> {
  if (Platform.OS === 'web') return null;
  const valid = toGeoPoint(point?.latitude, point?.longitude);
  if (!valid) return null;
  try {
    if (!(await geocoderAllowed())) return null;
    const results = await withTimeout(Location.reverseGeocodeAsync(valid), GEOCODE_TIMEOUT_MS);
    for (const result of results ?? []) {
      const line = formatAddress(result);
      if (line) return line;
    }
    return null;
  } catch {
    return null;
  }
}

/**
 * Ouvre un lien Plans d'Apple ou Google Maps (adresse `https://…`). Sur iPhone, le système passe la
 * main à l'app correspondante si elle est installée, sinon au navigateur. `false` si rien ne s'ouvre.
 * On n'interroge PAS `canOpenURL` : dans Expo Go il répond « non » même quand l'app est là.
 */
export async function openMapLink(url: string | null | undefined): Promise<boolean> {
  if (typeof url !== 'string' || !/^https:\/\//i.test(url)) return false;
  try {
    await Linking.openURL(url);
    return true;
  } catch {
    return false;
  }
}

/** Cherche ce que BagaGang n'a pas (« médecin ») dans l'appli de cartes : seuls ces mots et le nom de la VILLE partent. */
export function searchOnMap(words: string, city: string): Promise<boolean> {
  return openMapLink(Platform.OS === 'ios' ? appleMapsSearchUrl(words, city) : googleMapsSearchUrl(words, city));
}

/** Ouvre les Réglages du téléphone à la page de l'app (pour rétablir l'autorisation de position). */
export async function openAppSettings(): Promise<boolean> {
  if (Platform.OS === 'web') return false;
  try {
    await Linking.openSettings();
    return true;
  } catch {
    return false;
  }
}
