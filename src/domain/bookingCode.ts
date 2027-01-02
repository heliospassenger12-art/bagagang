/**
 * La « Référence » d'un billet ou d'une étape contient deux choses très différentes :
 * - un n° de vol ou de train (« AF 1234 », « TGV 6123 ») : tout le monde le connaît, il reste visible ;
 * - un n° de dossier (« QX7R2M ») : avec le nom du voyageur, il suffit souvent pour changer ou annuler la réservation.
 *   Il est masqué, et se montre d'un toucher.
 */
const FLIGHT = /^(?:[A-Z]{2}|[A-Z]\d|\d[A-Z])[\s-]?\d{1,4}$/;
const TRAIN = /^(?:(?:TGV|INOUI|TGV INOUI|OUIGO|TER|INTERCIT[ÉE]S?|TRAIN|EUROSTAR|EST|ICE|IC|EC|RJX?|AVE|FR|NJ)\s?)?\d{2,5}$/;

/** Vrai pour un numéro à protéger. Dans le doute, on protège. */
export function isBookingCode(reference: string): boolean {
  const text = reference.trim().toUpperCase().replace(/^(?:VOL|N°|Nº)\s?/, '');
  return text !== '' && !FLIGHT.test(text) && !TRAIN.test(text);
}

/** Toujours la même longueur : ne dit rien du vrai numéro. */
export const MASKED_CODE = '••••••';
