/**
 * Fiche personnelle PRIVÉE (`UserProfile`) : devise habituelle et goûts par défaut. Toutes les écritures.
 *
 * Règles (décrites par profile.test.ts) :
 * - chacun n'écrit QUE sa propre fiche (`forbidden` sinon, même pour un voyageur simulé : ses goûts
 *   ne regardent que lui) ;
 * - la fiche n'est lue que par son titulaire : aucun écran d'un autre participant ne la consulte ;
 * - une devise inconnue de l'app est refusée (`invalid`).
 *
 * Le nom de famille et l'e-mail, eux, sont sur `User` (voir `setUserLastName`, `setUserEmail`).
 */
import { db } from '@/data/db';
import { newEntity } from '@/data/ids';
import { isValidLatitude, isValidLongitude, roundCoordinate } from '@/domain/itinerary';
import { knownCurrency, profileOf, validateProfile, type ProfileInput } from '@/domain/profile';
import { normalizeThemes } from '@/domain/interests';
import type { CurrencyCode, ID, InterestTheme, UserProfile } from '@/domain/types';

import { ServiceError } from './errors';
import { renameUser, setUserEmail, setUserLastName, setUserPhone } from './users';

/** Fiche de la personne qui agit, créée vide si elle n'existe pas encore. */
function ensureOwnProfile(userId: ID, actorId: ID): UserProfile {
  if (userId !== actorId) throw new ServiceError('forbidden', 'cannot edit the profile of someone else');
  if (!db.get('users', actorId)) throw new ServiceError('not-found', `users/${actorId}`);
  const existing = profileOf(db.list('profiles'), actorId);
  if (existing) return existing;
  return db.insert('profiles', { ...newEntity(), userId: actorId, homeCurrency: null, themes: [] });
}

function save(profile: UserProfile, patch: Partial<UserProfile>): UserProfile {
  const updated = db.update('profiles', profile.id, patch);
  if (!updated) throw new ServiceError('not-found', `profiles/${profile.id}`);
  return updated;
}

/** Règle (ou efface avec `null`) la devise habituelle, proposée pour chaque nouveau voyage. */
export async function setHomeCurrency(userId: ID, code: CurrencyCode | null, actorId: ID): Promise<UserProfile> {
  const profile = ensureOwnProfile(userId, actorId);
  if (code === null) return save(profile, { homeCurrency: null });
  const known = knownCurrency(code);
  if (!known) throw new ServiceError('invalid', 'currency');
  return save(profile, { homeCurrency: known });
}

/** Remplace les goûts par défaut. */
export async function setFavoriteThemes(
  userId: ID,
  themes: readonly InterestTheme[],
  actorId: ID,
): Promise<UserProfile> {
  const profile = ensureOwnProfile(userId, actorId);
  return save(profile, { themes: normalizeThemes(themes) });
}

/** Ajoute ou retire un goût par défaut. */
export async function toggleFavoriteTheme(userId: ID, theme: InterestTheme, actorId: ID): Promise<UserProfile> {
  const profile = ensureOwnProfile(userId, actorId);
  const next = profile.themes.includes(theme)
    ? profile.themes.filter((item) => item !== theme)
    : [...profile.themes, theme];
  return save(profile, { themes: normalizeThemes(next) });
}

/**
 * Enregistre toute la fiche d'un coup (accueil, « Mon profil ») : prénom, nom, devise, numéro,
 * e-mail. Tout est vérifié AVANT d'écrire : une erreur (`invalid`) ne laisse pas une fiche à moitié
 * enregistrée. Seule la personne elle-même enregistre sa fiche.
 */
export async function saveMyProfile(userId: ID, input: ProfileInput, actorId: ID): Promise<void> {
  if (userId !== actorId) throw new ServiceError('forbidden', 'cannot edit the profile of someone else');
  if (Object.keys(validateProfile(input)).length > 0) throw new ServiceError('invalid', 'profile');
  await renameUser(userId, input.name, actorId);
  await setUserLastName(userId, input.lastName, actorId);
  await setUserPhone(userId, input.phone.trim() === '' ? null : input.phone, actorId);
  await setUserEmail(userId, input.email.trim() === '' ? null : input.email, actorId);
  await setHomeCurrency(userId, input.homeCurrency, actorId);
}

export interface TravelDefaults {
  /** Point de départ habituel ; `null` = l'oublier. Absent = ne rien changer. */
  home?: { label: string; latitude: number; longitude: number } | null;
  carConsumptionL100?: number | null;
  fuelPriceMinor?: number | null;
  /** `true` = ne plus proposer « Aller à l'aéroport » (on connaît le trajet). */
  airportAccessOff?: boolean;
}

/**
 * Retient (en privé) le point de départ et la voiture utilisés par « Aller à l'aéroport », pour ne
 * pas les redemander au prochain vol. Valeurs hors bornes refusées (`invalid`).
 */
export async function setTravelDefaults(userId: ID, input: TravelDefaults, actorId: ID): Promise<UserProfile> {
  const profile = ensureOwnProfile(userId, actorId);
  const patch: Partial<UserProfile> = {};
  if (input.home !== undefined) {
    if (input.home === null) Object.assign(patch, { homeLabel: null, homeLatitude: null, homeLongitude: null });
    else {
      const { latitude, longitude } = input.home;
      if (!isValidLatitude(latitude) || !isValidLongitude(longitude)) throw new ServiceError('invalid', 'home point');
      Object.assign(patch, {
        homeLabel: input.home.label.trim().slice(0, 120) || null,
        homeLatitude: roundCoordinate(latitude),
        homeLongitude: roundCoordinate(longitude),
      });
    }
  }
  if (input.carConsumptionL100 !== undefined) {
    const value = input.carConsumptionL100;
    if (value !== null && !(value >= 1 && value <= 40)) throw new ServiceError('invalid', 'consumption');
    patch.carConsumptionL100 = value === null ? null : Math.round(value * 10) / 10;
  }
  if (input.fuelPriceMinor !== undefined) {
    const value = input.fuelPriceMinor;
    if (value !== null && !(Number.isInteger(value) && value >= 1 && value <= 10000)) throw new ServiceError('invalid', 'fuel price');
    patch.fuelPriceMinor = value;
  }
  if (input.airportAccessOff !== undefined) patch.airportAccessOff = input.airportAccessOff;
  return save(profile, patch);
}
