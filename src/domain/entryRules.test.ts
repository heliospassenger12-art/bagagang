import { DESTINATIONS, DESTINATION_COUNTRIES } from '@/data/destinations';
import { ENTRY_ADVICE_SITE, ENTRY_RULES, ENTRY_RULES_CHECKED_ON, ENTRY_RULES_PENDING } from '@/data/entryRules';

import { destinationCountry, entryInfoFor, entryInfoForCountry, needsAuthorization } from './entryRules';

const OFFICIAL = [
  'https://www.diplomatie.gouv.fr/',
  'https://www.service-public.gouv.fr/',
  'https://www.gov.uk/',
  'https://esta.cbp.dhs.gov/',
  'https://www.canada.ca/',
  'https://tdac.immigration.go.th/',
];

describe('papiers d’entrée', () => {
  it('trouve les papiers du pays de la ville tapée', () => {
    const london = entryInfoFor('Londres', DESTINATIONS, ENTRY_RULES);
    expect(london?.country).toBe('GB');
    expect(london?.rule.document).toBe('passport');
    expect(london?.rule.authorization?.url).toBe('https://www.gov.uk/eta');
    expect(needsAuthorization(london)).toBe(true);

    const rome = entryInfoFor('Rome', DESTINATIONS, ENTRY_RULES);
    expect(rome?.rule.document).toBe('id-or-passport');
    expect(needsAuthorization(rome)).toBe(false);
  });

  it('ne montre rien pour une ville inconnue ou la France', () => {
    expect(entryInfoFor('Trifouilly-les-Oies', DESTINATIONS, ENTRY_RULES)).toBeNull();
    expect(entryInfoFor('Paris', DESTINATIONS, ENTRY_RULES)).toBeNull();
    expect(needsAuthorization(null)).toBe(false);
  });

  it('couvre chaque pays connu hors France, avec des liens officiels', () => {
    for (const code of Object.keys(DESTINATION_COUNTRIES)) {
      // Un pays a sa règle relevée, ou il est noté « pas encore relevé » : jamais les deux, jamais aucun.
      if (code === 'FR') expect(ENTRY_RULES[code]).toBeUndefined();
      else expect([code, Boolean(ENTRY_RULES[code]) !== ENTRY_RULES_PENDING.includes(code)]).toEqual([code, true]);
    }
    for (const code of ENTRY_RULES_PENDING) expect(DESTINATION_COUNTRIES[code]).toBeDefined();
    expect(new Set(ENTRY_RULES_PENDING).size).toBe(ENTRY_RULES_PENDING.length);
    expect(OFFICIAL.some((prefix) => ENTRY_ADVICE_SITE.startsWith(prefix))).toBe(true);
    for (const [code, rule] of Object.entries(ENTRY_RULES)) {
      expect(DESTINATION_COUNTRIES[code]).toBeDefined();
      for (const url of [rule.source, rule.authorization?.url].filter((u): u is string => Boolean(u))) {
        expect(OFFICIAL.some((prefix) => url.startsWith(prefix))).toBe(true);
      }
    }
    expect(ENTRY_RULES_CHECKED_ON).toMatch(/^\d{4}-\d{2}-\d{2}$/);
  });

  it('choix d’un autre pays à la main', () => {
    expect(destinationCountry('Lisbonne', DESTINATIONS)).toBe('PT');
    expect(destinationCountry('Trifouilly', DESTINATIONS)).toBeNull();
    expect(entryInfoForCountry('TH', ENTRY_RULES)?.rule.authorization?.name).toBe('TDAC');
    expect(entryInfoForCountry('FR', ENTRY_RULES)).toBeNull();
  });
});
