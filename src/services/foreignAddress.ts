/**
 * L'adresse d'un hôtel ou d'une location hors de France, sur le site : Nominatim, le service gratuit d'OpenStreetMap. Accord du propriétaire
 * le 1er janvier 2027, pour les locations SEULEMENT (jamais « chez des proches »), et seulement quand la personne touche « Placer sur la carte ».
 *
 * Ses règles (https://operations.osmfoundation.org/policies/nominatim/), à relire avant de toucher à ce fichier : une demande par seconde au
 * plus pour TOUS les utilisateurs réunis, jamais pendant la saisie, ni en série ; dire quel site demande (`origin`) ; citer OpenStreetMap ;
 * garder les réponses ; pouvoir s'arrêter aussitôt s'il le demande : `public/app/adresses.json`, relu avant chaque recherche.
 */
import { bestForeign, type ForeignQuestion, type ForeignQuestions } from '@/domain/foreignAddress';

import type { AddressAnswer } from './addressSearch';
import { readOpen, siteFile } from './openFiles';

const SEARCH_URL = 'https://nominatim.openstreetmap.org/search';
const SEARCH_MS = 9_000;
/** Un peu plus d'une seconde entre deux demandes de cet appareil. */
const PAUSE_MS = 1_200;
/** Gardées le temps de la page seulement : une adresse où l'on dort ne reste pas dans le navigateur. */
const MOST_KEPT = 30;

const kept = new Map<string, AddressAnswer>();
let queue: Promise<unknown> = Promise.resolve();
let last = 0;

/** L'interrupteur, posé avec le site. Illisible : on ne demande rien. */
async function isOn(): Promise<boolean> {
  const url = siteFile('app/adresses.json');
  if (!url) return false;
  return (await readOpen(url, 5_000, 'no-store', async (answer) => ((await answer.json()) as { etranger?: unknown } | null)?.etranger === true)) ?? false;
}

/** Chacune attend la précédente, puis la pause. */
function inTurn<T>(job: () => Promise<T>): Promise<T> {
  const run = queue.then(async () => {
    const wait = last + PAUSE_MS - Date.now();
    if (wait > 0) await new Promise((done) => setTimeout(done, Math.min(wait, PAUSE_MS)));
    last = Date.now();
    return job();
  });
  queue = run.catch(() => undefined);
  return run;
}

async function ask(question: ForeignQuestion, doubt: string | null, country: string): Promise<AddressAnswer> {
  const key = `${country}\n${doubt ?? ''}\n${question.text}`;
  const known = kept.get(key);
  if (known) return known;
  const url = `${SEARCH_URL}?q=${encodeURIComponent(question.text)}&format=jsonv2&addressdetails=1&limit=3&layer=address,poi&countrycodes=${country.toLowerCase()}&accept-language=und`;
  const answer =
    (await inTurn(() =>
      readOpen(url, SEARCH_MS, 'no-store', async (reply): Promise<AddressAnswer> => bestForeign(await reply.json(), question, doubt) ?? 'none', undefined, null, { referrerPolicy: 'origin' }),
    )) ?? 'down';
  if (answer !== 'down') {
    if (kept.size >= MOST_KEPT) kept.clear();
    kept.set(key, answer);
  }
  return answer;
}

/** La rue d'abord ; introuvable, le nom de l'hôtel. Deux demandes au plus. */
export async function findForeignAddress({ asked, doubt }: ForeignQuestions, country: string): Promise<AddressAnswer> {
  if (!/^[A-Z]{2}$/.test(country) || !(await isOn())) return 'down';
  let answer: AddressAnswer = 'none';
  for (const question of asked.slice(0, 2)) {
    answer = await ask(question, doubt, country);
    if (answer !== 'none') return answer;
  }
  return answer;
}
