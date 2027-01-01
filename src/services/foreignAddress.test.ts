/** La demande à OpenStreetMap : l'interrupteur, le rythme, ce qui part, ce qui est gardé. */
import { Platform } from 'react-native';

import { foreignQuestions } from '@/domain/foreignAddress';

import { findForeignAddress } from './foreignAddress';

jest.mock('./siteUrl', () => ({ siteUrl: (path: string) => `https://site.test/${path}` }));
const reply = (body: unknown) => ({ ok: true, headers: { get: () => null }, arrayBuffer: async () => new TextEncoder().encode(JSON.stringify(body)).buffer, json: async () => body });
const found = (road: string) => [{ lat: '38.71', lon: '-9.13', place_rank: 30, category: 'place', address: { house_number: '100', road, city: 'Lisboa' } }];
const fetcher = jest.fn();
let on: unknown;
let results: unknown[];
const calls: { url: URL; init: RequestInit; at: number }[] = [];
const ask = (text: string) => findForeignAddress(foreignQuestions(text, 'Lisbonne')!, 'PT');

beforeEach(() => {
  jest.replaceProperty(Platform, 'OS', 'web');
  on = { etranger: true };
  results = [];
  calls.length = 0;
  fetcher.mockImplementation(async (url: string, init: RequestInit) => {
    if (url.startsWith('https://site.test/')) return reply(on);
    calls.push({ url: new URL(url), init, at: Date.now() });
    return reply(results.shift() ?? []);
  });
  global.fetch = fetcher as unknown as typeof fetch;
});
afterEach(() => jest.restoreAllMocks());

it('la rue et la ville, avec le nom du site et sans cookie ; la deuxième fois, rien ne repart', async () => {
  results = [found('Rua Augusta')];
  expect(await ask('Rua Augusta 100, João Silva, Lisbonne')).toMatchObject({ label: 'Rua Augusta 100, Lisboa', exact: true });
  const { url, init } = calls[0]!;
  expect(url.host).toBe('nominatim.openstreetmap.org');
  expect(url.searchParams.get('q')).toBe('Rua Augusta 100, Lisbonne');
  expect(url.searchParams.get('countrycodes')).toBe('pt');
  expect(init).toMatchObject({ credentials: 'omit', referrerPolicy: 'origin', cache: 'no-store' });
  await ask('Rua Augusta 100, João Silva, Lisbonne');
  expect(calls).toHaveLength(1);
});

it('deux demandes au plus, à plus d’une seconde l’une de l’autre, même lancées ensemble', async () => {
  await Promise.all([ask('Hotel Azul, Rua Nova 3, Lisbonne'), ask('Rua Velha 4, Lisbonne')]);
  expect(calls).toHaveLength(3);
  for (let i = 1; i < calls.length; i += 1) expect(calls[i]!.at - calls[i - 1]!.at).toBeGreaterThanOrEqual(1_000);
}, 10_000);

it('interrupteur éteint ou illisible : rien ne part', async () => {
  for (const value of [{ etranger: false }, {}, null, { etranger: 'oui' }]) {
    on = value;
    expect(await ask('Rua do Ouro 9, Lisbonne')).toBe('down');
  }
  expect(calls).toHaveLength(0);
});

it('service en panne : on le dit, et on ne le garde pas', async () => {
  fetcher.mockImplementation(async (url: string) => {
    if (url.startsWith('https://site.test/')) return reply(on);
    throw new TypeError('Failed to fetch');
  });
  expect(await ask('Rua da Prata 9, Lisbonne')).toBe('down');
});
