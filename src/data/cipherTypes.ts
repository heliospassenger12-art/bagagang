/**
 * Chiffrement sur l'appareil : ce que l'app enregistre (voyages, dépenses, messages, papiers) est
 * rendu illisible sans une clé gardée à part.
 *
 * - iPhone / Android : clé dans le coffre du téléphone (Trousseau iOS, Keystore Android).
 * - Navigateur : clé « non exportable » gardée par le navigateur (le site peut s'en servir, pas la lire).
 *
 * Algorithme : AES-256-GCM (celui du coffre lui-même), un tirage au sort neuf à chaque écriture.
 * Format d'un texte chiffré : `bg1:` + base64(12 octets tirés au sort, données chiffrées, 16 octets de contrôle).
 */

/** Deux clés : les données de l'app, et « Mes papiers » (cette clé-là ne quitte jamais ce téléphone). */
export type CipherName = 'data' | 'papers';

export interface Cipher {
  /** Texte → texte chiffré (commence par `SEALED_PREFIX`). */
  seal(text: string): Promise<string>;
  /** Texte chiffré → texte. Lève une erreur si la clé n'est pas la bonne ou si le contenu a été modifié. */
  open(sealed: string): Promise<string>;
  /** Fichier → fichier chiffré. */
  sealBytes(bytes: Uint8Array): Promise<Uint8Array>;
  /** Fichier chiffré → fichier. Lève une erreur comme `open`. */
  openBytes(sealed: Uint8Array): Promise<Uint8Array>;
}

export type CipherLookup =
  /** La clé est là. */
  | { status: 'ready'; cipher: Cipher }
  /** Le coffre répond, mais il n'y a pas de clé (jamais créée, ou autre appareil). */
  | { status: 'missing' }
  /** Le coffre n'a pas répondu (téléphone pas encore déverrouillé, navigateur qui bloque…) : réessayer. */
  | { status: 'unavailable' }
  /** Cet appareil ne sait pas chiffrer (très vieux navigateur, tests automatiques). */
  | { status: 'off' };

export const SEALED_PREFIX = 'bg1:';

export function isSealed(value: string): boolean {
  return value.startsWith(SEALED_PREFIX);
}
