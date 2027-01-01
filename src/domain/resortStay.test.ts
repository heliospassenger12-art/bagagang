/** Un séjour au ski : on reste dans SA station, et tout près. */
import { catalogPoint } from './tripCatalog';
import { skiResortFor, skiResorts } from '@/data/ski';
import { mountainAsResort, resortAt, resortReachKm, RESORT_NEAR_KM, withoutResorts, withResorts } from './resortStay';
import { swipePool } from './swipe';
import type { Place } from './places';

const KM = 1 / 111.2;
const orcieres = skiResortFor('Orcières Merlette 1850')!;
const at = (km: number, more: Partial<Place> = {}): Place =>
  ({ id: `p${km}`, name: `Lieu ${km}`, kind: 'cinema', themes: ['nightlife'], latitude: orcieres.latitude + km * KM, longitude: orcieres.longitude, durationMin: null, price: null, escaleStars: null, source: 'osm', ...more }) as Place;
const many = (count: number, km: number) => Array.from({ length: count }, (_, index) => at(km + index / 1000));

describe('séjour en station', () => {
  it('aucune autre station, ni la sienne', () => {
    const kept = withoutResorts([at(1), at(2, { topKind: 'ski' }), at(3, { wikidata: skiResortFor('Val Thorens')!.id }), at(4, { wikidata: orcieres.id }), at(5, { wikidata: 'Q243' })], skiResorts());
    expect(kept.map((place) => place.id)).toEqual(['p1', 'p5']);
  });

  it('le plus petit cercle où il y a de quoi faire', () => {
    expect(resortReachKm(many(40, 1), orcieres)).toBe(3);
    expect(resortReachKm([...many(5, 1), ...many(12, 4)], orcieres)).toBe(5);
    expect(resortReachKm(many(3, 1), orcieres)).toBe(10);
    expect(resortReachKm([], orcieres)).toBe(10);
  });

  it('reconnaît la station au pied de laquelle on est, même par son point arrondi', () => {
    expect(resortAt(catalogPoint(orcieres), skiResorts())?.id).toBe(orcieres.id);
    expect(resortAt({ latitude: orcieres.latitude + (RESORT_NEAR_KM + 1) * KM, longitude: orcieres.longitude }, [orcieres])).toBeNull();
    expect(resortAt({ latitude: 48.85, longitude: 2.35 }, skiResorts())).toBeNull();
  });

  it('la dit comme on la dit', () => {
    for (const [said, id] of [['Chamonix', 'Q137031272'], ['Orcières', 'Q3355386'], ['Orcières Merlette, France', 'Q3355386'], ['Les 2 Alpes', 'Q974478'], ['L’Alpe d’Huez', 'Q214364'], ['St. Anton', 'Q659996']] as const) expect([said, skiResortFor(said)?.id]).toEqual([said, id]);
  });

  it('« Ça vous tente ? » reste tout près, sauf si l’on demande plus loin', () => {
    const center = { point: orcieres, kind: 'center' as const };
    const pool = (more: object) => swipePool([at(1), at(12)], { themes: [], profiles: [], center, ...more }).map(({ place }) => place.id);
    expect(pool({ closeKm: 5 })).toEqual(['p1']);
    expect(pool({ closeKm: 5, wide: true })).toEqual(['p1', 'p12']);
    expect(pool({})).toEqual(['p1', 'p12']);
  });
});

describe('les stations des environs d’une ville', () => {
  const queenstown = { latitude: -45.031, longitude: 168.661 };
  const coronet = skiResortFor('Coronet Peak')!;
  const mountain = at(0, { id: 'top-' + coronet.id, name: 'Coronet Peak', kind: 'viewpoint', topKind: 'mountain', themes: ['nature'], fame: 3, wikidata: coronet.id });

  it('s’ajoutent une seule fois, et rien à plus de trente kilomètres', () => {
    const found = withResorts([mountain], queenstown, skiResorts(), 30);
    expect(found.map((place) => place.name)).toEqual(expect.arrayContaining(['Coronet Peak', 'Remarkables', 'Cardrona']));
    expect(found.filter((place) => place.wikidata === coronet.id)).toHaveLength(1);
    expect(found.every((place) => place.topKind === 'ski' && place.themes.includes('snow'))).toBe(true);
    expect(found.some((place) => place.name === 'Mont Hutt')).toBe(false);
    expect(withResorts([], { latitude: 48.85, longitude: 2.35 }, skiResorts(), 30)).toEqual([]);
  });

  it('une montagne très connue reste une montagne', () => {
    const ids = new Set([coronet.id]);
    expect(mountainAsResort(mountain, ids).topKind).toBe('ski');
    expect(mountainAsResort({ ...mountain, fame: 60 }, ids).topKind).toBe('mountain');
    expect(mountainAsResort({ ...mountain, wikidata: 'Q1' }, ids).topKind).toBe('mountain');
  });
});
