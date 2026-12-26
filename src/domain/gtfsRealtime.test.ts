import { readVehicleFeed } from './gtfsRealtime';

/** Vrai relevé de TBM (Bordeaux), 25/12/2026 à 22 h 58 UTC, réduit à un bus et deux trams (Licence Ouverte). */
const SAMPLE =
  'Cg0KAzIuMBAAGKDqu9kGEoYBChVSVFZQOlQ6Yl8yNjg0MzYwNTdfMjUibQoWCg5iXzI2ODQzNjA1N18yNSoCMDcwARIdDQCVM0IVmtoCvx0AAIdDIQAAAAAALMRALRzHsUAYHSACKJTqu9kGOgQyMTY4QiQKDWluZW8tYnVzOjE3MjMSE0MuQ0lBTCBCT1JERUFVWCBMQUMStAEKLVJUVlA6VDo1NTk4NDM5NS0yMDI3X0hJVkVSLVRSX0MwMS1EaW1hbmNoZS0xMSKCAQouCiY1NTk4NDM5NS0yMDI3X0hJVkVSLVRSX0MwMS1EaW1hbmNoZS0xMSoCNjAwARIdDXR3M0IVcnUMvx0AAD9DIQAAAAAADJRALVVV1UAYBCABKJ7qu9kGOgQ1NTI5QiEKDmluZW8tdHJhbToxMzA4Eg9GcmFuY2UgQWxvdWV0dGUSswEKLVJUVlA6VDo1NTk4NDA4My0yMDI3X0hJVkVSLVRSX0MwMS1EaW1hbmNoZS0xMSKBAQouCiY1NTk4NDA4My0yMDI3X0hJVkVSLVRSX0MwMS1EaW1hbmNoZS0xMSoCNjEwARIdDZpaM0IVQDkRvx0AABpDIQAAAAAA/rtALXIcl0AYDyACKIrqu9kGOgQzNzczQiAKDmluZW8tdHJhbToyNTE5Eg5MZXMgUHlyw6luw6llcw==';
const bytes = () => Uint8Array.from(atob(SAMPLE), (c) => c.charCodeAt(0));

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

  it('écarte un véhicule sans vraie position et garde l’annonce la plus récente', () => {
    const text = (field: number, value: string) => [field * 8 + 2, value.length, ...[...value].map((c) => c.charCodeAt(0))];
    const block = (field: number, inside: number[]) => [field * 8 + 2, inside.length, ...inside];
    const float = (field: number, value: number) => [field * 8 + 5, ...new Uint8Array(new Float32Array([value]).buffer)];
    const vehicle = (id: string, lat: number, lon: number, at: number) =>
      block(2, [...text(1, `e${id}${at}`), ...block(4, [...block(2, [...float(1, lat), ...float(2, lon)]), 5 * 8, at, ...block(8, text(1, id))])]);
    const feed = Uint8Array.from([...block(1, [...text(1, '2.0')]), ...vehicle('A', 0, 0, 1), ...vehicle('B', 44.8, -0.5, 9), ...vehicle('B', 44.9, -0.5, 3)]);
    const { at, vehicles } = readVehicleFeed(feed);
    expect(at).toBeNull();
    expect(vehicles.map(({ id, at: when }) => [id, when])).toEqual([['B', 9]]);
    expect(vehicles[0]).toMatchObject({ bearing: null, routeId: null, direction: null, stopId: null, label: null, status: 'moving' });
  });
});
