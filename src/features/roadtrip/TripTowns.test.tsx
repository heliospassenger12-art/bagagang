/** Un voyage d'avant le 31/12/2026, « Valence » à l'heure de Madrid, reste en Espagne ; un nouveau est dans la Drôme. */
import { readFileSync } from 'node:fs';
import { join } from 'node:path';

import { act, createElement } from 'react';
import { createRoot } from 'test-renderer';

import { knownDestination } from '@/data/destinations';
import { clearTowns, useTripTowns } from '@/services/towns';

const mockFile = (path: string): unknown => JSON.parse(readFileSync(join(process.cwd(), 'public', path), 'utf8'));
jest.mock('@/services/openFiles', () => ({
  siteFile: (path: string) => path,
  readOpen: async (path: string, _wait: number, _cache: string, read: (answer: { json: () => Promise<unknown> }) => unknown) => read({ json: async () => mockFile(path) }),
}));

const Probe = ({ destination, timezone }: { destination: string; timezone: string }) => {
  useTripTowns(destination, timezone);
  return null;
};
const countryIn = async (destination: string, timezone: string, name = destination) => {
  clearTowns();
  const root = createRoot();
  await act(async () => {
    root.render(createElement(Probe, { destination, timezone }));
    await new Promise((resolve) => setTimeout(resolve, 200));
  });
  return knownDestination(name)?.country ?? null;
};

it('garde le pays d’un voyage déjà écrit', async () => {
  expect(await countryIn('Valence', 'Europe/Madrid')).toBe('ES');
  expect(await countryIn('Valence', 'Europe/Paris')).toBe('FR');
  expect(await countryIn('Madrid → Lyon → Valence', 'Europe/Madrid', 'Valence')).toBe('FR');
});
