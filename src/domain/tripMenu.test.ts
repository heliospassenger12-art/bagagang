import { tripMenu } from './tripMenu';

describe('menu de la page Voyage', () => {
  it('avant le départ : les souvenirs repliés dans une ligne, tout en bas', () => {
    expect(tripMenu('upcoming', true)).toEqual({ memoriesFirst: false, rows: ['tickets', 'lists', 'transport', 'daily', 'offline', 'memories'] });
  });

  it('pendant et après : les souvenirs en tête, dépliés, et pas répétés plus bas', () => {
    for (const status of ['ongoing', 'past'] as const) {
      const menu = tripMenu(status, true);
      expect(menu.memoriesFirst).toBe(true);
      expect(menu.rows).toEqual(['tickets', 'lists', 'transport', 'daily', 'offline']);
    }
  });

  it('seuls les transports dépendent du voyage', () => {
    for (const status of ['upcoming', 'ongoing', 'past'] as const) {
      expect(tripMenu(status, false).rows).toEqual(tripMenu(status, true).rows.filter((row) => row !== 'transport'));
    }
  });
});
