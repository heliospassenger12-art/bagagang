/**
 * Le relais des avions (`supabase/functions/avions`), essayé ici tel quel : il est écrit pour le serveur (Deno), on lui donne
 * donc de fausses pièces pour le faire tourner sans rien mettre en ligne.
 */
import { readFileSync } from 'fs';
import { join } from 'path';

import * as ts from 'typescript';

const SOURCE = readFileSync(join(__dirname, '../../supabase/functions/avions/index.ts'), 'utf8');
const SITE = 'https://heliospassenger12-art.github.io';
const LUXAIR = {
  hex: '4d00dc', type: 'adsb_icao', flight: 'LGL3783 ', r: 'LX-LEB', t: 'E295', alt_baro: 7775, gs: 273.1, track: 271.89, baro_rate: 3136, squawk: '1000', emergency: 'none', category: 'A3', lat: 49.60099, lon: 5.947018, seen_pos: 0.135, messages: 4212, rssi: -9.1,
};

type Handler = (request: Request) => Promise<Response>;
const fetchMock = jest.fn();

/** Un relais tout neuf, comme au démarrage du serveur. */
function relay(): Handler {
  const { outputText } = ts.transpileModule(SOURCE, { compilerOptions: { target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.None } });
  let handler: Handler | null = null;
  const Deno = { serve: (given: Handler) => (handler = given) };
  // C'est notre propre fichier, lu à côté.
  new Function('Deno', 'fetch', outputText)(Deno, fetchMock);
  return handler!;
}
const ask = (cell: string, origin: string | null = SITE, method = 'GET') =>
  new Request(`https://relais.test/functions/v1/avions?cell=${cell}`, { method, headers: origin === null ? {} : { Origin: origin } });
const report = (ac: unknown[]) => new Response(JSON.stringify({ now: 1, ac }));

let clock = 0;
beforeEach(() => {
  clock = Date.parse('2026-12-26T10:00:00.000Z');
  jest.spyOn(Date, 'now').mockImplementation(() => clock);
  fetchMock.mockReset();
  fetchMock.mockImplementation(async () => report([LUXAIR]));
});
afterEach(() => jest.restoreAllMocks());

describe('le relais des avions', () => {
  it('connaît les mêmes avions de ligne que l’app', () => {
    const listed = /new Set\(\s*`([^`]+)`/.exec(SOURCE)![1].trim().split(/\s+/);
    const { types } = JSON.parse(readFileSync(join(__dirname, '../../public/radar/planes.json'), 'utf8')) as { types: Record<string, string> };
    expect([...listed].sort()).toEqual(Object.keys(types).sort());
  });

  it('demande la case, et ne rend que l’utile', async () => {
    const answer = await relay()(ask('25.2'));
    expect(String(fetchMock.mock.calls[0][0])).toBe('https://api.adsb.lol/v2/point/50/6/250');
    expect(answer.status).toBe(200);
    expect(answer.headers.get('Access-Control-Allow-Origin')).toBe(SITE);
    expect(await answer.json()).toEqual({ age: 0, ac: [{ hex: '4d00dc', flight: 'LGL3783', t: 'E295', alt_baro: 7775, lat: 49.601, lon: 5.947, gs: 273.1, track: 271.9, baro_rate: 3136, seen_pos: 0.1 }] });
  });

  it('écarte les avions privés, militaires, au sol, ou qui demandent la discrétion', async () => {
    const others = [{ t: 'GLF6' }, { flight: 'FGKXY' }, { flight: 'LXLEB', r: 'LXLEB' }, { dbFlags: 8 }, { dbFlags: 1 }, { alt_baro: 'ground' }, { lat: undefined }, { hex: '~abcde' }];
    fetchMock.mockImplementation(async () => report([...others.map((row) => ({ ...LUXAIR, ...row })), null, 'oups', LUXAIR]));
    expect(((await (await relay()(ask('25.2'))).json()) as { ac: unknown[] }).ac).toHaveLength(1);
  });

  it('plusieurs personnes devant le même ciel : une seule demande par minute', async () => {
    const handler = relay();
    await Promise.all([handler(ask('25.2')), handler(ask('25.2')), handler(ask('25.2'))]);
    clock += 30_000;
    expect(((await (await handler(ask('25.2'))).json()) as { age: number }).age).toBe(30_000);
    expect(fetchMock).toHaveBeenCalledTimes(1);
    clock += 29_000;
    await handler(ask('25.2'));
    await handler(ask('26.2'));
    expect(fetchMock).toHaveBeenCalledTimes(3);
  });

  it('jamais plus de douze demandes par minute, quoi qu’on lui demande', async () => {
    const handler = relay();
    const statuses = [];
    for (let column = 0; column < 20; column++) statuses.push((await handler(ask(`20.${column}`))).status);
    expect(statuses).toEqual([...Array(12).fill(200), ...Array(8).fill(503)]);
    expect(fetchMock).toHaveBeenCalledTimes(12);
    // Ce qu'il sait déjà, il le redonne.
    expect((await handler(ask('20.3'))).status).toBe(200);
    clock += 60_000;
    expect((await handler(ask('20.19'))).status).toBe(200);
  });

  it('refuse un autre site, une autre demande, une case qui n’existe pas', async () => {
    const handler = relay();
    for (const origin of [null, 'https://ailleurs.test', 'null']) expect((await handler(ask('25.2', origin))).status).toBe(403);
    expect((await handler(ask('25.2', SITE, 'POST'))).status).toBe(405);
    for (const cell of ['', '25', '25.2.1', '99.0', '0.60', '0.-61', '-43.0', '1e1.2', '../x']) expect([cell, (await handler(ask(cell))).status]).toEqual([cell, 400]);
    expect(fetchMock).not.toHaveBeenCalled();
    expect((await handler(ask('25.2', SITE, 'OPTIONS'))).status).toBe(204);
  });

  it('« trop de demandes » : il laisse le service tranquille le temps demandé', async () => {
    const handler = relay();
    fetchMock.mockImplementation(async () => new Response('', { status: 429, headers: { 'Retry-After': '120' } }));
    expect((await handler(ask('25.2'))).status).toBe(503);
    clock += 100_000;
    expect((await handler(ask('26.2'))).status).toBe(503);
    expect(fetchMock).toHaveBeenCalledTimes(1);
    clock += 30_000;
    fetchMock.mockImplementation(async () => report([LUXAIR]));
    expect((await handler(ask('26.2'))).status).toBe(200);
  });

  it('panne ou réponse abîmée : « rien », sans planter, puis il réessaie', async () => {
    const handler = relay();
    for (const bad of [() => Promise.reject(new Error('réseau')), async () => new Response('<html>'), async () => new Response('{}'), async () => new Response('', { status: 500 })]) {
      fetchMock.mockImplementation(bad);
      expect((await handler(ask('25.2'))).status).toBe(503);
    }
    fetchMock.mockImplementation(async () => report([]));
    expect(await (await handler(ask('25.2'))).json()).toEqual({ age: 0, ac: [] });
  });
});
