import { ALL_COUNTRIES, DESTINATIONS, DESTINATION_COUNTRIES } from '@/data/destinations';
import { ENTRY_ADVICE_SITE, ENTRY_RULES, ENTRY_RULES_CHECKED_ON } from '@/data/entryRules';

import { entryCountryOf, entryInfoFor, entryInfoForCountry, needsAuthorization } from './entryRules';

const SOURCES = ['https://www.diplomatie.gouv.fr/fr/information-par-pays/', 'https://www.service-public.gouv.fr/particuliers/'];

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

  it('couvre chaque pays connu hors France, avec la page officielle', () => {
    for (const code of Object.keys(DESTINATION_COUNTRIES)) expect([code, Boolean(ENTRY_RULES[code])]).toEqual([code, code !== 'FR']);
    // Sans relevé, l'écran renvoie au site officiel : Afghanistan, Vatican et de petites îles seulement.
    const without = Object.keys(ALL_COUNTRIES).filter((code) => code !== 'FR' && !ENTRY_RULES[code]);
    expect(without.length).toBeLessThanOrEqual(30);
    expect(ENTRY_ADVICE_SITE).toBe('https://www.diplomatie.gouv.fr/');
    expect(ENTRY_RULES_CHECKED_ON).toMatch(/^\d{4}-\d{2}-\d{2}$/);
  });

  it('chaque règle est courte, sourcée et sans prix', () => {
    for (const [code, rule] of Object.entries(ENTRY_RULES)) {
      expect(ALL_COUNTRIES[code]).toBeDefined();
      expect([code, SOURCES.some((prefix) => rule.source.startsWith(prefix))]).toEqual([code, true]);
      if (rule.authorization?.url) expect(rule.authorization.url).toMatch(/^https:\/\//);
      expect(rule.notes.length).toBeLessThanOrEqual(6);
      for (const text of [...rule.notes, rule.authorization?.note ?? '']) {
        expect(text.length).toBeLessThanOrEqual(140);
        expect(text).not.toMatch(/[€$£]|euros|dollars/);
      }
    }
  });

  it('un visa rangé pour un pays ne vaut pas pour un autre', () => {
    const shared = new Map<string, string[]>();
    for (const [code, rule] of Object.entries(ENTRY_RULES)) {
      const name = rule.authorization?.name;
      if (name) shared.set(name, [...(shared.get(name) ?? []), code]);
    }
    const several = [...shared.values()].filter((codes) => codes.length > 1).map((codes) => codes.sort().join(' '));
    // L'ETA britannique vaut pour Jersey, Guernesey et l'île de Man ; l'ETA-IL pour Israël et les Territoires palestiniens.
    expect(several.sort()).toEqual(['GB GG IM JE', 'IL PS']);
  });

  it('outre-mer : carte d’identité, sauf Saint-Martin ; dispense de K-ETA', () => {
    for (const code of ['GP', 'MQ', 'GF', 'RE', 'YT', 'NC', 'PF']) expect(ENTRY_RULES[code].document).toBe('id-or-passport');
    expect(ENTRY_RULES.MF.document).toBe('passport');
    expect(ENTRY_RULES.KR.authorization).toBeUndefined();
  });

  it('une ville d’outre-mer, rangée en France, prend les papiers de sa terre', () => {
    const at = (latitude: number, longitude: number) => entryCountryOf('FR', { latitude, longitude });
    expect([at(16.24, -61.53), at(14.6, -61.07), at(-20.88, 55.45), at(-17.54, -149.57), at(-22.27, 166.46), at(4.93, -52.33)]).toEqual(['GP', 'MQ', 'RE', 'PF', 'NC', 'GF']);
    expect(at(45.9, 6.13)).toBe('FR');
    expect(at(41.92, 8.74)).toBe('FR');
    expect(entryCountryOf('FR', null)).toBe('FR');
    expect(entryCountryOf('DM', { latitude: 15.9, longitude: -61.4 })).toBe('DM');
  });

  it('choix d’un autre pays à la main', () => {
    expect(entryInfoForCountry('TH', ENTRY_RULES)?.rule.authorization?.name).toBe('TDAC');
    expect(entryInfoForCountry('FR', ENTRY_RULES)).toBeNull();
  });
});
