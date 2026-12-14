/**
 * Repérer une image « vide » après la capture d'une vue (logique pure, testée).
 *
 * Sur iPhone, photographier une grande vue posée hors de l'écran peut rendre une image toute blanche
 * sans signaler d'erreur. Une image unie se compresse énormément : son poids par pixel la trahit.
 * Le service `capture.ts` s'en sert pour réessayer avec l'autre méthode de dessin d'iOS.
 */

export type CaptureFormat = 'jpg' | 'png';

/**
 * Octets par pixel en dessous desquels une image est sans doute unie.
 * Un JPEG tout blanc pèse entre 0,016 et 0,027 octet par pixel ; une carte avec du texte ou une photo
 * pèse nettement plus. Un PNG uni est presque gratuit.
 */
const BLANK_BYTES_PER_PIXEL: Record<CaptureFormat, number> = { jpg: 0.035, png: 0.004 };

/** La seconde capture ne remplace la première que si elle est franchement plus riche. */
const RICHER_RATIO = 1.3;

/** Vrai si une image de `bytes` octets pour `pixels` pixels a toutes les chances d'être vide. */
export function looksBlankCapture(bytes: number, pixels: number, format: CaptureFormat): boolean {
  if (!Number.isFinite(bytes) || bytes <= 0) return true;
  // Taille attendue inconnue : on ne peut rien conclure, on garde l'image.
  if (!Number.isFinite(pixels) || pixels <= 0) return false;
  return bytes / pixels < BLANK_BYTES_PER_PIXEL[format];
}

/**
 * Faut-il garder la seconde capture plutôt que la première ? Seulement si elle contient nettement
 * plus de détails : une carte réellement dépouillée donne deux images de poids voisin, et on garde
 * alors la première (méthode de dessin la plus fidèle).
 */
export function preferSecondCapture(firstBytes: number, secondBytes: number): boolean {
  if (!Number.isFinite(secondBytes) || secondBytes <= 0) return false;
  if (!Number.isFinite(firstBytes) || firstBytes <= 0) return true;
  return secondBytes >= firstBytes * RICHER_RATIO;
}
