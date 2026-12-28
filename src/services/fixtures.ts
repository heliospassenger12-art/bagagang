/** Matchs à venir autour d'un point : une à quatre cases posées avec le site (`public/matchs/`). Rien n'est demandé à un tiers. */
import { fixtureTiles, readFixtures, type Fixture } from '@/domain/fixtures';
import type { GeoPoint } from '@/domain/itinerary';

import { readOpen, siteFile } from './openFiles';

const WAIT_MS = 15_000;

/** `null` : pas de réponse (sans réseau). Une case absente veut dire « aucun match par ici ». */
export async function loadFixtures(center: GeoPoint, signal?: AbortSignal): Promise<Fixture[] | null> {
  const read = await Promise.all(
    fixtureTiles(center).map((tile) => {
      const url = siteFile(`matchs/${tile}.json`);
      return url ? readOpen<Fixture[]>(url, WAIT_MS, 'default', async (answer) => readFixtures(await answer.json()), signal, []) : null;
    }),
  );
  return read.every((rows) => rows === null) ? null : read.flatMap((rows) => rows ?? []);
}
