import { ALL_CATALOG_PLACES } from '@/data/catalog';

import { TWINS } from './twins';

describe('lieux écrits à la main et leur fiche', () => {
  it('une fiche par lieu, et un lieu qui existe', () => {
    const ids = new Set(ALL_CATALOG_PLACES.map((place) => place.id));
    for (const [id, item] of Object.entries(TWINS)) expect([id, ids.has(id), /^Q\d+$/.test(item)]).toEqual([id, true, true]);
  });
});
