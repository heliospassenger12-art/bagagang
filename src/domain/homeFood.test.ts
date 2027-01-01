import { readFileSync } from 'fs';

import { countryIn, readCountryGrid, withHomeFood } from './homeFood';
import type { Place } from './places';

const table = (kind: Place['kind'], cuisines?: Place['cuisines']) => ({ id: 'osm:node/1', name: 'X', kind, themes: [], cuisines }) as unknown as Place;

describe('la cuisine du pays, dans ce pays', () => {
  const grid = readCountryGrid(JSON.parse(readFileSync('public/monde/pays.json', 'utf8')))!;
  const at = (latitude: number, longitude: number) => countryIn(grid, { latitude, longitude });

  it('un resto japonais est « typique » à Tokyo, pas à Berlin ; un café ou une cuisine inconnue ne change pas', () => {
    expect(withHomeFood([table('restaurant', ['japanese'])], 'JP')[0].themes).toEqual(['localFood']);
    expect(withHomeFood([table('restaurant', ['japanese'])], 'DE')[0].themes).toEqual([]);
    expect(withHomeFood([table('restaurant')], 'JP')[0].themes).toEqual([]);
    expect(withHomeFood([table('cafe', ['japanese'])], 'JP')[0].themes).toEqual([]);
    expect(withHomeFood([table('pizzeria', ['pizza'])], 'IT')[0].themes).toEqual(['localFood']);
    expect(withHomeFood([table('restaurant', ['french'])], 'FR')[0].themes).toEqual([]);
  });

  it('sait de quel pays est un point', () => {
    expect(at(35.68, 139.76)).toBe('JP');
    expect(at(13.75, 100.5)).toBe('TH');
    expect(at(41.01, 28.97)).toBe('TR');
    expect(at(22.3, 114.17)).toBe('HK');
    expect(at(1.29, 103.85)).toBe('SG');
    expect(at(19.43, -99.13)).toBe('MX');
    expect(at(48.85, 2.35)).toBeNull();
    expect(readCountryGrid({ size: 0 })).toBeNull();
    expect(readCountryGrid(null)).toBeNull();
  });
});
