/**
 * Erreurs « prévues » des services. Les écrans les attrapent pour afficher un
 * message clair (ex. « Seul le propriétaire peut modifier le partage »).
 *
 * - `not-found`    : l'élément n'existe plus (supprimé entre-temps)
 * - `forbidden`    : l'utilisateur n'a pas le droit de faire cette action
 * - `invalid`      : données incohérentes (montant nul, titre vide…)
 * - `needs-author` : seul l'auteur d'un média peut le rendre visible par plus de monde
 * - `needs-account`: il faut être connecté à son compte (partage en ligne)
 * - `network`      : le serveur n'a pas répondu (pas de réseau) ; réessayer plus tard
 * - `needs-link`   : voyage chiffré, le code seul ne suffit pas : il faut le lien complet
 */
export type ServiceErrorCode = 'not-found' | 'forbidden' | 'invalid' | 'needs-author' | 'needs-account' | 'network' | 'needs-link';

export class ServiceError extends Error {
  readonly code: ServiceErrorCode;

  constructor(code: ServiceErrorCode, detail?: string) {
    super(detail ? `${code}: ${detail}` : code);
    this.name = 'ServiceError';
    this.code = code;
  }
}

export function isServiceError(error: unknown): error is ServiceError {
  return error instanceof ServiceError;
}

/** Code d'erreur d'un service, ou `null` si c'est une erreur imprévue. */
export function serviceErrorCode(error: unknown): ServiceErrorCode | null {
  return isServiceError(error) ? error.code : null;
}
