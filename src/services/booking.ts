/**
 * Ouverture des liens « Réserver » (site d'un partenaire ou recherche neutre).
 * Rien ne part du téléphone avant que la personne touche le bouton. Ne lève jamais d'erreur :
 * renvoie `false` si rien ne s'ouvre (l'écran affiche alors un message).
 */
import type { BookingLink } from '@/domain/partners';
import { isHttpsUrl } from '@/domain/partners';

import { openTransportOption } from './transport';

export async function openBookingLink(link: BookingLink): Promise<boolean> {
  if (!isHttpsUrl(link.url)) return false;
  return openTransportOption({ url: link.url });
}
