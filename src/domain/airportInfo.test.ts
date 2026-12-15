import { AIRPORT_INFO } from '@/data/airportInfo';
import { AIRPORTS } from '@/data/airports';

import { airportInfoOf, hasAccessInfo } from './airportInfo';
import { isStoredPhone } from './phone';

describe('infos officielles des aéroports', () => {
  it('chaque fiche correspond à un aéroport connu, une seule fois', () => {
    const codes = AIRPORT_INFO.map((info) => info.code);
    expect(new Set(codes).size).toBe(codes.length);
    for (const code of codes) expect(AIRPORTS.some((airport) => airport.code === code)).toBe(true);
  });

  it('liens en https, numéros composables, date et sources présentes', () => {
    for (const info of AIRPORT_INFO) {
      const urls = [info.website, info.parkingUrl, ...info.transfers.map((transfer) => transfer.url), ...info.sources];
      for (const url of urls) if (url !== null) expect(url).toMatch(/^https:\/\/[^\s]+$/);
      for (const dial of [info.phoneDial, info.taxi?.phoneDial ?? null]) {
        if (dial === null) continue;
        expect(isStoredPhone(dial)).toBe(true);
        // Jamais de « 0 » après l'indicatif (« +33 (0)3… » se compose +333…).
        // Sauf l'Italie (+39) : ses numéros fixes gardent le 0 (+39 051…).
        expect(dial).not.toMatch(/^\+(33|41|34|32|351|49|44|43|31|30|48|46)0/);
      }
      expect(info.checkedAt).toMatch(/^\d{4}-\d{2}-\d{2}$/);
      expect(info.sources.length).toBeGreaterThan(0);
      for (const transfer of info.transfers) {
        expect(transfer.name.trim()).not.toBe('');
        expect(transfer.summary.length).toBeLessThan(400);
      }
    }
  });

  it('retrouve une fiche par code ; rien pour un aéroport sans fiche', () => {
    const first = AIRPORT_INFO[0];
    if (first) expect(airportInfoOf(first.code, AIRPORT_INFO)).toBe(first);
    expect(airportInfoOf('XXX', AIRPORT_INFO)).toBeNull();
    expect(airportInfoOf(null, AIRPORT_INFO)).toBeNull();
    expect(hasAccessInfo(null)).toBe(false);
  });
});
