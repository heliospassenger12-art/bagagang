/**
 * Le point d'une adresse, sur le site : le service d'adresses de l'État (Géoplateforme de l'IGN), sans clé ni compte. Rien ne part tout seul :
 * l'écran n'appelle ceci que lorsque la personne touche « Placer sur la carte », à côté d'une phrase qui dit où va l'adresse. (Dans l'app, le
 * téléphone a sa propre recherche : `geocodeAddress`.)
 */
import { askedAddress, bestAddress, MOST_ANSWERS, namesTown, type AddressQuestion, type FoundAddress } from '@/domain/addressSearch';

import { readOpen } from './openFiles';

const SEARCH_URL = 'https://data.geopf.fr/geocodage/search';
const SEARCH_MS = 9_000;

/** `none` : cette adresse n'existe pas pour lui ; `down` : pas de réseau, ou pas de réponse. */
export type AddressAnswer = FoundAddress | 'none' | 'down';

async function ask({ text, index }: AddressQuestion): Promise<AddressAnswer> {
  const url = `${SEARCH_URL}?q=${encodeURIComponent(text)}&index=${index}&limit=${MOST_ANSWERS}`;
  // `no-store` : le navigateur ne garde pas l'adresse.
  return (await readOpen(url, SEARCH_MS, 'no-store', async (answer): Promise<AddressAnswer> => bestAddress(await answer.json(), text) ?? 'none')) ?? 'down';
}

/** `town` : la ville du voyage ce jour-là. « 10 rue de la République » existe partout : si l'adresse seule ne suffit pas, on la redemande avec elle. */
export async function findAddress(written: string, town: string | null): Promise<AddressAnswer> {
  const question = askedAddress(written, town);
  if (!question) return 'none';
  const answer = await ask(question);
  if (answer !== 'none' || !town?.trim() || namesTown(question.text, town)) return answer;
  return ask({ ...question, text: `${question.text}, ${town.trim()}` });
}
