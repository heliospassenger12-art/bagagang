import type { Town } from '@/domain/towns';

import { areaFor } from './aroundAreas';
import { rememberTown } from './townBook';

const town = (name: string, country: string, population: number): Town => ({ key: name, name, country, aliases: [], region: '', point: { latitude: 1, longitude: 1 }, population });

describe('région ou ville du même nom', () => {
  it('une ville lue qui porte le nom de sa région est une ville', () => {
    expect(areaFor('Québec')?.key).toBe('CA:Québec');
    rememberTown('Québec', town('Québec', 'CA', 531902));
    expect(areaFor('Québec')).toBeNull();
    rememberTown('Canterbury', town('Canterbury', 'GB', 55087));
    expect(areaFor('Canterbury')).toBeNull();
  });

  it('un village lointain ne cache pas la région, ni une ville un pays', () => {
    rememberTown('Hesse', town('Hesse', 'FR', 600));
    expect(areaFor('Hesse')?.country).toBe('DE');
    rememberTown('Islande', town('Islande', 'XX', 900000));
    expect(areaFor('Islande')?.country).toBe('IS');
  });
});
