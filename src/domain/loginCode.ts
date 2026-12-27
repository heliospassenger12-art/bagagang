/** Le code de connexion reçu par e-mail : encore attendu ici, ou trop vieux ? */

/** Durée de vie du code, réglée sur le serveur (10 minutes) et écrite dans l'e-mail. */
export const LOGIN_CODE_TTL_MS = 10 * 60_000;

/** Temps pendant lequel le code demandé sur cet appareil marche encore, en ms ; 0 s'il n'y en a plus. */
export function loginCodeTimeLeft(pending: { at: string } | null | undefined, now: number): number {
  const age = pending ? now - Date.parse(pending.at) : NaN;
  // Une heure « à venir » (montre reculée) ou illisible : on ne sait plus, la personne en redemande un.
  return age >= 0 && age < LOGIN_CODE_TTL_MS ? LOGIN_CODE_TTL_MS - age : 0;
}
