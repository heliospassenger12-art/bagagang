import { tidyAddress } from './addressText';

describe('tidyAddress', () => {
  it('le numéro devant une rue française ou anglaise', () => {
    expect(tidyAddress('Rue de la Thumenau 28, Strasbourg')).toBe('28 rue de la Thumenau, Strasbourg');
    expect(tidyAddress('Place Bellecour 12 bis, Lyon')).toBe('12 bis place Bellecour, Lyon');
    expect(tidyAddress("Grand' Rue 106, Haguenau")).toBe("106 grand' Rue, Haguenau");
    expect(tidyAddress('Baker Street 221B, London')).toBe('221B Baker Street, London');
  });
  it('derrière partout ailleurs, et rien sans numéro', () => {
    for (const same of ['Hauptstraße 5, Kehl', 'Via Roma 12, Torino', 'Place de la Cathédrale, Strasbourg', '12 rue Mercière, Lyon', 'Annecy', '']) expect(tidyAddress(same)).toBe(same);
  });
});
