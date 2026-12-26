import { readCallFeed, readTripFeed, readVehicleFeed } from './gtfsRealtime';
import { TRAINS } from './__fixtures__/trains';

/** Vrai relevé de TBM (Bordeaux), 25/12/2026 à 22 h 58 UTC, réduit à un bus et deux trams (Licence Ouverte). */
const SAMPLE =
  'Cg0KAzIuMBAAGKDqu9kGEoYBChVSVFZQOlQ6Yl8yNjg0MzYwNTdfMjUibQoWCg5iXzI2ODQzNjA1N18yNSoCMDcwARIdDQCVM0IVmtoCvx0AAIdDIQAAAAAALMRALRzHsUAYHSACKJTqu9kGOgQyMTY4QiQKDWluZW8tYnVzOjE3MjMSE0MuQ0lBTCBCT1JERUFVWCBMQUMStAEKLVJUVlA6VDo1NTk4NDM5NS0yMDI3X0hJVkVSLVRSX0MwMS1EaW1hbmNoZS0xMSKCAQouCiY1NTk4NDM5NS0yMDI3X0hJVkVSLVRSX0MwMS1EaW1hbmNoZS0xMSoCNjAwARIdDXR3M0IVcnUMvx0AAD9DIQAAAAAADJRALVVV1UAYBCABKJ7qu9kGOgQ1NTI5QiEKDmluZW8tdHJhbToxMzA4Eg9GcmFuY2UgQWxvdWV0dGUSswEKLVJUVlA6VDo1NTk4NDA4My0yMDI3X0hJVkVSLVRSX0MwMS1EaW1hbmNoZS0xMSKBAQouCiY1NTk4NDA4My0yMDI3X0hJVkVSLVRSX0MwMS1EaW1hbmNoZS0xMSoCNjEwARIdDZpaM0IVQDkRvx0AABpDIQAAAAAA/rtALXIcl0AYDyACKIrqu9kGOgQzNzczQiAKDmluZW8tdHJhbToyNTE5Eg5MZXMgUHlyw6luw6llcw==';
/** Vrai fichier de passages de Bibus (Brest), 26/12/2026 à 3 h 38 UTC, réduit à deux courses du tram B (Licence Ouverte). */
const CALLS =
  'Cg0KAzIuMBAAGJ3tvNkGEokDCg10cmlwOjE4MDg3NjgzGvcCCg0KCDE4MDg3NjgzKgFCEhwIARIGEM2CvdkGGgYQzYK92QYiCENIVV9DX1RBEhwIAhIGEOyDvdkGGgYQ7IO92QYiCFJJVkVTX1RBEhwIAxIGENqEvdkGGgYQ2oS92QYiCEJFUkdPX1RBEhwIBBIGENKFvdkGGgYQ0oW92QYiCFBBVElOX1RBEhwIBRIGEMCGvdkGGgYQwIa92QYiCEtFUkdPX1RBEhwIBhIGEMKHvdkGGgYQwoe92QYiCFVOSVZFX1RBEhwIBxIGELqIvdkGGgYQuoi92QYiCENJVEVVX1RBEhwICBIGELyJvdkGGgYQvIm92QYiCEFMQjFFX1RBEhwICRIGEKCKvdkGGgYQoIq92QYiCENIVV9NX1RBEhwIChIGEPKKvdkGGgYQ8oq92QYiCEZJQ19MSUIyEhwICxIGEJiLvdkGGgYQmIu92QYiCExJQlFaX1RBEhwIDBIGELiMvdkGGgYQuIy92QYiCEdBUl9HX1RSEokDCg10cmlwOjE4MDg3NjQ1GvcCCg0KCDE4MDg3NjQ1KgFCEhwIARIGELb8vNkGGgYQiP682QYiCEdBUl9HX1RSEhwIAhIGEID/vNkGGgYQgP+82QYiCExJQlFaX1RSEhwIAxIGEKb/vNkGGgYQpv+82QYiCEZJQ19MSUIyEhwIBBIGEPj/vNkGGgYQ+P+82QYiCENIVV9NX1RSEhwIBRIGENyAvdkGGgYQ3IC92QYiCEFMQjFFX1RSEhwIBhIGEN6BvdkGGgYQ3oG92QYiCENJVEVVX1RSEhwIBxIGENaCvdkGGgYQ1oK92QYiCFVOSVZFX1RSEhwICBIGENiDvdkGGgYQ2IO92QYiCEtFUkdPX1RSEhwICRIGEMaEvdkGGgYQxoS92QYiCFBBVElOX1RSEhwIChIGEL6FvdkGGgYQvoW92QYiCEJFUkdPX1RSEhwICxIGEKyGvdkGGgYQrIa92QYiCFJJVkVTX1RSEhwIDBIGEPSHvdkGGgYQ9Ie92QYiCENIVV9DX1RB';
const bytes = (sample = SAMPLE) => Uint8Array.from(atob(sample), (c) => c.charCodeAt(0));

// De quoi écrire un petit fichier à la main.
const varint = (value: number): number[] => (value < 128 ? [value] : [(value % 128) + 128, ...varint(Math.floor(value / 128))]);
const block = (field: number, inside: number[]) => [field * 8 + 2, ...varint(inside.length), ...inside];
const text = (field: number, value: string) => block(field, [...value].map((c) => c.charCodeAt(0)));
const number = (field: number, value: number) => [field * 8, ...varint(value)];
const float = (field: number, value: number) => [field * 8 + 5, ...new Uint8Array(new Float32Array([value]).buffer)];
const HEADER = block(1, text(1, '2.0'));

describe('positions en direct (GTFS-Realtime)', () => {
  it('lit un vrai relevé du réseau', () => {
    const { at, vehicles } = readVehicleFeed(bytes());
    expect(new Date(at! * 1000).toISOString()).toBe('2026-12-25T22:58:40.000Z');
    expect(vehicles.map(({ id, routeId, direction, status, stopId, label }) => ({ id, routeId, direction, status, stopId, label }))).toEqual([
      { id: 'ineo-bus:1723', routeId: '07', direction: 1, status: 'moving', stopId: '2168', label: 'C.CIAL BORDEAUX LAC' },
      { id: 'ineo-tram:1308', routeId: '60', direction: 1, status: 'stopped', stopId: '5529', label: 'France Alouette' },
      { id: 'ineo-tram:2519', routeId: '61', direction: 1, status: 'moving', stopId: '3773', label: 'Les Pyrénées' },
    ]);
    expect(vehicles[1].lat).toBeCloseTo(44.8667, 3);
    expect(vehicles[1].lon).toBeCloseTo(-0.5487, 3);
    expect(vehicles[1].bearing).toBe(191);
    expect(at! - vehicles[1].at!).toBeLessThan(60);
  });

  it('refuse un fichier coupé ou qui n’est pas un relevé', () => {
    const all = bytes();
    expect(() => readVehicleFeed(all.slice(0, 200))).toThrow('gtfs-rt');
    expect(() => readVehicleFeed(new TextEncoder().encode('<html>Service indisponible</html>'))).toThrow();
    expect(() => readVehicleFeed(new Uint8Array(0))).toThrow('fichier inattendu');
    expect(() => readVehicleFeed(new Uint8Array(4_000_001))).toThrow('trop gros');
  });

  it('une heure impossible (fichier abîmé) reste sans heure', () => {
    const vehicle = block(2, [...text(1, 'e'), ...block(4, [...block(2, [...float(1, 44.8), ...float(2, -0.5)]), ...number(5, 2 ** 52), ...block(8, text(1, 'A'))])]);
    const { at, vehicles } = readVehicleFeed(Uint8Array.from([...block(1, [...text(1, '2.0'), ...number(3, 9e12)]), ...vehicle]));
    expect(at).toBeNull();
    expect(vehicles.map(({ id, at: when }) => [id, when])).toEqual([['A', null]]);
    const trip = block(2, [...text(1, 'e'), ...block(3, [...block(1, text(1, 't')), ...block(2, [...text(4, 'Q'), ...block(2, number(2, 9e12))]), ...block(2, text(4, 'Z'))])]);
    expect(readCallFeed(Uint8Array.from([...HEADER, ...trip]), new Set(['Q']), { has: () => true }).calls).toEqual([]);
  });

  it('écarte un véhicule sans vraie position et garde l’annonce la plus récente', () => {
    const vehicle = (id: string, lat: number, lon: number, at: number) =>
      block(2, [...text(1, `e${id}${at}`), ...block(4, [...block(2, [...float(1, lat), ...float(2, lon)]), ...number(5, at), ...block(8, text(1, id))])]);
    const feed = Uint8Array.from([...HEADER, ...vehicle('A', 0, 0, 1), ...vehicle('B', 44.8, -0.5, 9), ...vehicle('B', 44.9, -0.5, 3)]);
    const { at, vehicles } = readVehicleFeed(feed);
    expect(at).toBeNull();
    expect(vehicles.map(({ id, at: when }) => [id, when])).toEqual([['B', 9]]);
    expect(vehicles[0]).toMatchObject({ bearing: null, routeId: null, direction: null, stopId: null, label: null, status: 'moving' });
  });
});

describe('passages de tout un réseau (GTFS-Realtime)', () => {
  const ANY = { has: () => true };

  it('lit un vrai fichier : les heures aux quais demandés, et où va chaque course', () => {
    const { at, calls, ends } = readCallFeed(bytes(CALLS), new Set(['LIBQZ_TA', 'LIBQZ_TR']), ANY);
    expect(new Date(at! * 1000).toISOString()).toMatch(/^2026-12-26T03:38/);
    expect(calls.map(({ tripId, routeId, quay, end, at: when }) => [tripId, routeId, quay, end, new Date(when * 1000).toISOString().slice(11, 16)])).toEqual([
      ['18087683', 'B', 'LIBQZ_TA', 'GAR_G_TR', '04:42'],
      ['18087645', 'B', 'LIBQZ_TR', 'CHU_C_TA', '04:16'],
    ]);
    // Le bout de chaque course, et l'heure où elle doit y arriver.
    expect([...ends].map(([trip, { quay, at: when }]) => [trip, quay, new Date(when! * 1000).toISOString().slice(11, 16)])).toEqual([['18087683', 'GAR_G_TR', '04:44'], ['18087645', 'CHU_C_TA', '04:35']]);
  });

  it('au terminus on descend : ce n’est pas un départ', () => {
    const { calls } = readCallFeed(bytes(CALLS), new Set(['GAR_G_TR', 'CHU_C_TA']), ANY);
    expect(calls.map(({ tripId, quay }) => [tripId, quay])).toEqual([['18087683', 'CHU_C_TA'], ['18087645', 'GAR_G_TR']]);
  });

  it('un bus qui va faire demi-tour plus loin finit au dernier arrêt où l’on descend', () => {
    const { calls, ends } = readCallFeed(bytes(CALLS), new Set(['LIBQZ_TA']), { has: (quay) => quay !== 'GAR_G_TR' });
    expect([...ends].map(([trip, { quay }]) => [trip, quay])).toEqual([['18087683', 'LIBQZ_TA'], ['18087645', 'CHU_C_TA']]);
    // Tout le monde descend à « Liberté Quartz » : pour cette course, ce n'est donc plus un départ.
    expect(calls).toEqual([]);
  });

  it('oublie une course supprimée, un arrêt sauté et un retard sans heure', () => {
    const call = (quay: string, time: number, skipped = false) => block(2, [...block(2, time ? number(2, time) : number(1, 60)), ...text(4, quay), ...(skipped ? number(5, 1) : [])]);
    const trip = (id: string, calls: number[], relation = 0) => block(2, [...text(1, id), ...block(3, [...block(1, [...text(1, id), ...(relation ? number(4, relation) : [])]), ...calls])]);
    const feed = Uint8Array.from([
      ...HEADER,
      ...trip('bonne', [...call('Q', 5000), ...call('Z', 6000)]),
      ...trip('supprimée', [...call('Q', 5100), ...call('Z', 6100)], 3),
      ...trip('saute', [...call('Q', 5200, true), ...call('Z', 6200)]),
      ...trip('retard', [...call('Q', 0), ...call('Z', 6300)]),
    ]);
    const { calls, ends } = readCallFeed(feed, new Set(['Q']), ANY);
    expect(calls).toEqual([{ tripId: 'bonne', routeId: null, quay: 'Q', at: 5000, end: 'Z', direction: null }]);
    expect([...ends]).toEqual([['bonne', { quay: 'Z', at: 6000 }], ['saute', { quay: 'Z', at: 6200, alone: true }], ['retard', { quay: 'Z', at: 6300 }]]);
  });

  it('une course dont on ne cite qu’un arrêt : on ne dit pas qu’elle y finit, si son sens est connu', () => {
    const call = (quay: string, time: number) => block(2, [...block(2, number(2, time)), ...text(4, quay)]);
    const trip = (id: string, way: number[]) => block(2, [...text(1, id), ...block(3, [...block(1, [...text(1, id), ...way]), ...call('Q', 5000)])]);
    const { calls, ends } = readCallFeed(Uint8Array.from([...HEADER, ...trip('avec', number(6, 1)), ...trip('sans', [])]), new Set(['Q']), ANY);
    expect(calls).toEqual([{ tripId: 'avec', routeId: null, quay: 'Q', at: 5000, end: null, direction: 1 }]);
    expect([...ends]).toEqual(['avec', 'sans'].map((id) => [id, { quay: 'Q', at: 5000, alone: true }]));
  });

  it('refuse un fichier coupé ou inattendu', () => {
    expect(() => readCallFeed(bytes(CALLS).slice(0, 300), new Set(), ANY)).toThrow('gtfs-rt');
    expect(() => readCallFeed(new Uint8Array(0), new Set(), ANY)).toThrow('fichier inattendu');
  });
});

describe('courses entières, arrêt par arrêt (GTFS-Realtime)', () => {
  const clock = (at: number) => new Date(at * 1000).toISOString().slice(11, 16);

  it('lit un vrai fichier de la SNCF', () => {
    const { at, trips } = readTripFeed(bytes(TRAINS));
    expect(new Date(at! * 1000).toISOString()).toBe('2026-12-26T10:09:40.000Z');
    // Le car TER supprimé n'y est plus.
    expect(trips.map(({ id, day }) => [id.slice(0, 26), day])).toEqual([
      ['OCESN6964F1187_F:OUI:FR:Li', '20261226'],
      ['OCESN3634F1187_F:IC:FR:Lin', '20261226'],
      ['OCESN56262R', '20261226'],
      ['OCESN136843F', '20261226'],
    ]);
    const [tgv, intercites] = trips;
    expect(tgv.stops.map(({ arrival, departure }) => [arrival && clock(arrival.at), departure && clock(departure.at), (arrival ?? departure)!.delay])).toEqual([
      [null, '07:29', 0],
      ['07:55', '07:58', 0],
      ['08:09', '08:23', 0],
      ['09:46', '09:49', 600],
      ['11:25', null, 600],
    ]);
    // Onze gares prévues, deux qu'il ne dessert pas ce jour-là.
    expect(intercites.stops).toHaveLength(9);
    expect(intercites.stops.some(({ stopId }) => stopId.endsWith('87613141'))).toBe(false);
  });

  it('comprend un train en avance', () => {
    const negative = (value: number): number[] => {
      let left = BigInt.asUintN(64, BigInt(value));
      const out: number[] = [];
      for (; left > BigInt(127); left >>= BigInt(7)) out.push(Number(left & BigInt(127)) | 128);
      return [...out, Number(left)];
    };
    const stop = (id: string, time: number, delay: number) => block(2, [...block(2, [8, ...negative(delay), ...number(2, time)]), ...text(4, id)]);
    const trip = block(2, [...text(1, 'x'), ...block(3, [...block(1, text(1, 'x')), ...stop('A', 5000, -90), ...stop('B', 6000, 2 ** 31 - 1)])]);
    const [{ stops }] = readTripFeed(Uint8Array.from([...HEADER, ...trip])).trips;
    expect(stops.map(({ arrival }) => arrival?.delay)).toEqual([-90, 2 ** 31 - 1]);
  });

  it('refuse un fichier coupé ou inattendu', () => {
    expect(() => readTripFeed(bytes(TRAINS).slice(0, 300))).toThrow('gtfs-rt');
    expect(() => readTripFeed(new TextEncoder().encode('<html>Service indisponible</html>'))).toThrow();
  });
});
