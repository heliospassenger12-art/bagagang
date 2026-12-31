import { DAILY_GROUPS, type Place, type PlaceKind } from './places';
import {
  nearbyFromCatalog,
  areaPlaces,
  areaGuides,
  areaVenues,
  catalogBlocks,
  catalogCounts,
  catalogDate,
  catalogKey,
  catalogPoint,
  catalogProgress,
  catalogSize,
  catalogTasks,
  dailyPlaces,
  dailySearchPoint,
  dailySpotFor,
  decodeCatalogPlace,
  EMPTY_CATALOG,
  encodeCatalogPlace,
  lackingDailyGroups,
  lodgingCenter,
  sanitizeCatalog,
  touchCatalog,
  trimCatalog,
  withCatalogResult,
  type CatalogState,
  type CatalogTarget,
  type CatalogTask,
} from './tripCatalog';

const ANNECY = { latitude: 45.899, longitude: 6.129 };
const CHAMONIX = { latitude: 45.924, longitude: 6.869 };

function place(id: number, name: string, kind: PlaceKind, dLat = 0, extra: Partial<Place> = {}): Place {
  return {
    id: `osm:node/${id}`,
    city: null,
    name,
    kind,
    themes: [],
    latitude: ANNECY.latitude + dLat,
    longitude: ANNECY.longitude,
    durationMin: null,
    price: null,
    priceNote: '',
    hours: '',
    description: '',
    address: '',
    brand: null,
    escaleStars: null,
    bookingAdvised: false,
    source: 'osm',
    wikidata: null,
    commonsFile: null,
    ...extra,
  };
}

const target = (center = ANNECY, daily = center, snow = false): CatalogTarget => ({ center: catalogPoint(center), daily: catalogPoint(daily), snow });
const NOW = Date.parse('2027-02-01T10:00:00.000Z');
const ISO = new Date(NOW).toISOString();

/** Range un résultat pour chaque demande en attente (comme le ferait le téléchargement). */
function fill(state: CatalogState, tasks: readonly CatalogTask[], places: (task: CatalogTask) => Place[] = () => [], at = ISO): CatalogState {
  return tasks.reduce((current, task) => withCatalogResult(current, task, places(task), at), state);
}

describe('catalogue du séjour : ce qu’on demande', () => {
  it('visites : quatre demandes légères ; loisirs, stades : une seule ; restaurants et commerces : par cercles', () => {
    expect([0, 1, 2, 3].map((round) => catalogBlocks('visit', round, [])?.length)).toEqual([1, 1, 1, 1]);
    expect(catalogBlocks('visit', 4, [])).toBeNull();
    expect(catalogBlocks('sport', 0, [])).toHaveLength(2);
    expect(catalogBlocks('sport', 1, [])).toBeNull();
    expect(catalogBlocks('fun', 1, [])).toBeNull();

    // Restaurants : à pied, puis le quartier ; plus loin seulement s'il y en a peu.
    expect(catalogBlocks('eat', 0, [])?.[0].radiusKm).toBe(0.6);
    expect(catalogBlocks('eat', 1, [])?.[0].radiusKm).toBe(2);
    const few = Array.from({ length: 12 }, (_, index) => place(index, `Resto ${index}`, 'restaurant'));
    const many = Array.from({ length: 40 }, (_, index) => place(index, `Resto ${index}`, 'restaurant'));
    expect(catalogBlocks('eat', 2, few)?.[0].radiusKm).toBe(6);
    expect(catalogBlocks('eat', 2, many)).toBeNull();
    expect(catalogBlocks('eat', 3, few)).toBeNull();
  });

  it('neige : loueurs, écoles et luge seulement pour un séjour au ski', () => {
    const plain = catalogBlocks('fun', 0, [])?.[0].filters.join('') ?? '';
    const snow = catalogBlocks('fun', 0, [], { snow: true })?.[0].filters.join('') ?? '';
    expect(plain).not.toContain('ski');
    expect(snow).toContain('ski');
    expect(snow.startsWith(plain)).toBe(true);
  });

  it('sensations fortes jusqu’à 25 km, puis aires de jeux et parcs à chiens du quartier : une partie à part', () => {
    const first = catalogBlocks('extra', 0, []);
    expect(first).toHaveLength(1);
    expect(first?.[0].radiusKm).toBe(25);
    expect(first?.[0].filters.join('')).toContain('zip_line');
    const second = catalogBlocks('extra', 1, []);
    expect(second?.map((block) => block.radiusKm)).toEqual([4, 8]);
    expect(second?.[0].filters.join('')).toContain('playground');
    expect(second?.[1].filters.join('')).toContain('dog_park');
    expect(catalogBlocks('extra', 2, [])).toBeNull();
    // Les autres parties ne grossissent pas.
    for (const job of ['visit', 'eat', 'fun', 'sport'] as const) {
      expect(JSON.stringify(catalogBlocks(job, 0, []))).not.toMatch(/zip_line|playground|dog_park/);
    }
    // Activités polaires : seulement avec la neige (station, voyage « Ski »).
    expect(JSON.stringify(catalogBlocks('fun', 0, []))).not.toContain('piste:type');
    expect(JSON.stringify(catalogBlocks('fun', 0, [], { snow: true }))).toContain('sleigh|nordic|hike');
  });

  it('un téléphone qui a déjà le catalogue ne redemande que ce qui est nouveau (partie « extra », animaux)', () => {
    const targets = [target(ANNECY)];
    const all = catalogTasks(EMPTY_CATALOG, targets, NOW);
    const old = fill(EMPTY_CATALOG, all.filter((task) => task.job !== 'extra' && task.job !== 'guide'));
    // Commerces téléchargés avant l'ajout des vétérinaires : sans la marque.
    const before = { ...old, daily: Object.fromEntries(Object.entries(old.daily).map(([key, entry]) => [key, { ...entry, pets: undefined }])) };
    const tasks = catalogTasks(sanitizeCatalog(JSON.parse(JSON.stringify(before))), targets, NOW);
    expect(tasks.map((task) => [task.job, task.refresh])).toEqual([['extra', false], ['guide', false], ['daily', true]]);
    const after = sanitizeCatalog(JSON.parse(JSON.stringify(fill(before, tasks))));
    expect(after.daily[catalogKey(ANNECY)].pets).toBe(true);
    expect(catalogTasks(after, targets, NOW)).toEqual([]);
  });

  it('commerces utiles : 2 km, puis 5 km, puis 15 km, seulement pour les familles qui manquent', () => {
    const first = catalogBlocks('daily', 0, []);
    expect(first?.map((block) => block.radiusKm)).toEqual(DAILY_GROUPS.map(() => 2));
    expect(first?.every((block) => block.unnamed === true)).toBe(true);

    // Trois boulangeries et trois supermarchés à pied : on ne cherche plus loin que la pharmacie.
    const found = [
      ...[1, 2, 3].map((id) => place(id, '', 'bakery')),
      ...[4, 5].map((id) => place(id, 'Marché', 'supermarket')),
      place(6, 'Épicerie', 'grocery'),
      place(7, 'Pharmacie', 'pharmacy'),
      ...[8, 9, 10].map((id) => place(id, 'Essai Vétérinaire', 'vet')),
    ];
    expect(lackingDailyGroups(found)).toEqual(['pharmacy']);
    const second = catalogBlocks('daily', 1, found);
    expect(second).toHaveLength(1);
    expect(second?.[0].radiusKm).toBe(5);
    expect(second?.[0].filters.join('')).toContain('pharmacy');
    expect(catalogBlocks('daily', 2, found)?.[0].radiusKm).toBe(15);
    expect(catalogBlocks('daily', 3, found)).toBeNull();
    // Tout est là : on s'arrête.
    expect(catalogBlocks('daily', 1, [...found, place(8, 'P2', 'pharmacy'), place(9, 'P3', 'pharmacy')])).toBeNull();
  });
});

describe('catalogue du séjour : où chercher', () => {
  it('point arrondi à ~100 m, même clé pour deux voyages au même endroit', () => {
    expect(catalogPoint({ latitude: 45.89912345, longitude: 6.12987654 })).toEqual({ latitude: 45.899, longitude: 6.13 });
    expect(catalogKey({ latitude: 45.8991, longitude: 6.1299 })).toBe(catalogKey({ latitude: 45.8994, longitude: 6.1302 }));
  });

  it('commerces utiles : autour du logement placé, sinon du centre', () => {
    const lodging = { type: 'lodging' as const, latitude: 45.91234, longitude: 6.14567, startsAt: '2027-02-10T15:00:00.000Z' };
    const later = { type: 'lodging' as const, latitude: 45.95, longitude: 6.2, startsAt: '2027-02-12T15:00:00.000Z' };
    const museum = { type: 'activity' as const, latitude: 45.9, longitude: 6.1, startsAt: '2027-02-09T10:00:00.000Z' };
    const unplaced = { type: 'lodging' as const, latitude: null, longitude: null, startsAt: '2027-02-01T15:00:00.000Z' };
    const paris = { type: 'lodging' as const, latitude: 48.85, longitude: 2.35, startsAt: '2027-02-08T15:00:00.000Z' };

    expect(dailySpotFor(ANNECY, [])).toEqual({ exact: ANNECY, search: ANNECY, lodging: false });
    // La place centrale mesure les distances ; le point demandé ne bouge pas, sinon les fichiers préparés ne seraient plus trouvés.
    const heart = { latitude: 45.9, longitude: 6.12 };
    expect(dailySpotFor(ANNECY, [], heart)).toEqual({ exact: heart, search: ANNECY, lodging: false });
    expect(dailySpotFor(ANNECY, [museum, unplaced]).lodging).toBe(false);
    // Le premier logement de l'étape : son point exact reste sur le téléphone, seul le quartier (~1 km) part.
    expect(dailySpotFor(ANNECY, [later, museum, lodging, unplaced])).toEqual({
      exact: { latitude: 45.91234, longitude: 6.14567 },
      search: { latitude: 45.91, longitude: 6.15 },
      lodging: true,
    });
    expect(dailySearchPoint({ latitude: 48.85837, longitude: 2.29448 })).toEqual({ latitude: 48.86, longitude: 2.29 });
    // Un logement à 400 km est celui d'une autre étape.
    expect(dailySpotFor(ANNECY, [paris])).toEqual({ exact: ANNECY, search: ANNECY, lodging: false });
  });
});

describe('catalogue du séjour : ce qui est gardé', () => {
  it('un lieu tient en une ligne courte et se relit à l’identique', () => {
    const stadium = place(42, 'Stade du Lac', 'stadium', 0.01, {
      id: 'osm:way/42',
      themes: ['sport'],
      hours: 'Mo-Su 09:00-18:00',
      address: 'Rue du Stade 1, Annecy',
      brand: null,
      wikidata: 'Q123',
      commonsFile: 'Stade.jpg',
      phone: '+33 4 50 00 00 00',
      website: 'https://exemple.fr/',
      sports: ['football', 'athletics'],
      capacity: 15000,
    });
    const other = { ...stadium, id: 'wikidata:Q428115', source: 'catalog' as const };
    expect(encodeCatalogPlace(other)[0]).toBe('q428115');
    expect(decodeCatalogPlace(encodeCatalogPlace(other))).toMatchObject({ id: 'wikidata:Q428115', source: 'catalog', capacity: 15000 });
    const row = encodeCatalogPlace(stadium);
    expect(row[0]).toBe('w42');
    const back = decodeCatalogPlace(JSON.parse(JSON.stringify(row)));
    expect(back).toMatchObject({
      id: 'osm:way/42',
      name: 'Stade du Lac',
      kind: 'stadium',
      themes: ['sport'],
      hours: 'Mo-Su 09:00-18:00',
      address: '1 rue du Stade, Annecy',
      wikidata: 'Q123',
      commonsFile: 'Stade.jpg',
      phone: '+33 4 50 00 00 00',
      website: 'https://exemple.fr/',
      sports: ['football', 'athletics'],
      capacity: 15000,
      source: 'osm',
      price: null,
    });

    // Faits écrits sur la carte (table à langer, chiens) : gardés tels quels, absents sinon.
    const cafe = decodeCatalogPlace(JSON.parse(JSON.stringify(encodeCatalogPlace(place(8, 'Essai Café', 'cafe', 0, { changingTable: true, dogs: 'leashed' })))));
    expect(cafe).toMatchObject({ changingTable: true, dogs: 'leashed' });
    const beach = decodeCatalogPlace(encodeCatalogPlace(place(9, 'Essai Plage', 'beach', 0, { dogs: 'no' })));
    expect(beach?.dogs).toBe('no');
    expect(beach?.changingTable).toBeUndefined();
    expect(back?.dogs).toBeUndefined();
    expect(back?.changingTable).toBeUndefined();
    // Le goût « Sensations fortes » a sa lettre.
    expect(decodeCatalogPlace(encodeCatalogPlace(place(10, 'Essai Tyrolienne', 'zipLine', 0, { themes: ['thrills', 'nature'] })))?.themes).toEqual(['thrills', 'nature']);

    // Boulangerie sans nom : cinq champs suffisent.
    // L'adresse la plus proche n'est jamais donnée pour la sienne ; une table reconnue garde sa source.
    const bouchon = encodeCatalogPlace(place(11, 'Essai Bouchon', 'restaurant', 0, { near: '12 rue Mercière, Lyon', address: '', label: 'bouchon' }));
    expect(bouchon[7]).toBe('~12 rue Mercière, Lyon');
    expect(decodeCatalogPlace(bouchon)).toMatchObject({ address: '', near: '12 rue Mercière, Lyon', label: 'bouchon' });
    const bakery = encodeCatalogPlace(place(7, '', 'bakery'));
    expect(bakery).toEqual(['n7', '', 'bakery', 45.899, 6.129]);
    expect(decodeCatalogPlace(bakery)?.kind).toBe('bakery');
    expect(decodeCatalogPlace(bakery)?.sports).toBeUndefined();
  });

  it('ligne abîmée : jamais un lieu à moitié lu', () => {
    for (const bad of [null, 'n1', [], ['n1', 'A', 'museum', 45], ['n1', 'A', 'château fort', 45, 6], ['n1', 'A', 'museum', 95, 6], ['x1', 'A', 'museum', 45, 6], [1, 'A', 'museum', 45, 6]]) {
      expect(decodeCatalogPlace(bad)).toBeNull();
    }
    // Un site douteux gardé par erreur n'est jamais rendu.
    expect(decodeCatalogPlace(['n1', 'A', 'museum', 45, 6, '', '', '', '', '', '', '', 'javascript:alert(1)'])?.website).toBeUndefined();
  });

  it('d’abord ce qui manque, étape par étape, les commerces utiles en dernier', () => {
    const targets = [target(ANNECY), target(CHAMONIX, CHAMONIX, true)];
    const tasks = catalogTasks(EMPTY_CATALOG, targets, NOW);
    expect(tasks.map((task) => `${task.job}@${task.key === catalogKey(ANNECY) ? 'A' : 'C'}`)).toEqual([
      'visit@A', 'eat@A', 'fun@A', 'sport@A', 'extra@A', 'guide@A', 'visit@C', 'eat@C', 'fun@C', 'sport@C', 'extra@C', 'guide@C', 'daily@A', 'daily@C',
    ]);
    expect(tasks.every((task) => !task.refresh)).toBe(true);
    expect(tasks.find((task) => task.job === 'fun' && task.key === catalogKey(CHAMONIX))?.snow).toBe(true);
    expect(catalogProgress(EMPTY_CATALOG, targets)).toEqual({ total: 14, done: 0 });

    // Deux étapes au même endroit : une seule fois.
    expect(catalogTasks(EMPTY_CATALOG, [target(ANNECY), target(ANNECY)], NOW)).toHaveLength(7);

    const half = fill(EMPTY_CATALOG, tasks.slice(0, 3));
    expect(catalogProgress(half, targets)).toEqual({ total: 14, done: 3 });
    expect(catalogTasks(half, targets, NOW).map((task) => task.job)).toEqual(['sport', 'extra', 'guide', 'visit', 'eat', 'fun', 'sport', 'extra', 'guide', 'daily', 'daily']);

    const full = fill(EMPTY_CATALOG, tasks);
    expect(catalogProgress(full, targets)).toEqual({ total: 14, done: 14 });
    expect(catalogTasks(full, targets, NOW)).toEqual([]);
  });

  it('rafraîchit après 30 jours, à la demande, ou quand le séjour devient un séjour au ski', () => {
    const targets = [target(ANNECY)];
    const full = fill(EMPTY_CATALOG, catalogTasks(EMPTY_CATALOG, targets, NOW));
    expect(catalogTasks(full, targets, NOW + 29 * 86_400_000)).toEqual([]);
    const stale = catalogTasks(full, targets, NOW + 31 * 86_400_000);
    expect(stale).toHaveLength(7);
    expect(stale.every((task) => task.refresh)).toBe(true);
    expect(catalogTasks(full, targets, NOW, true)).toHaveLength(7);

    // Les loisirs avaient été demandés sans la neige.
    const snowy = catalogTasks(full, [target(ANNECY, ANNECY, true)], NOW);
    expect(snowy.map((task) => task.job)).toEqual(['fun']);
    const done = fill(full, snowy);
    expect(done.areas[catalogKey(ANNECY)].parts.fun?.snow).toBe(true);
    expect(catalogTasks(done, [target(ANNECY, ANNECY, true)], NOW)).toEqual([]);
  });

  it('une liste de stades gardée avant l’arrivée de ceux de Wikidata est relue', () => {
    const targets = [target(ANNECY)];
    const early = Date.parse('2026-12-27T10:00:00Z');
    const full = fill(EMPTY_CATALOG, catalogTasks(EMPTY_CATALOG, targets, early));
    full.areas[catalogKey(ANNECY)].parts.sport!.at = new Date(early).toISOString();
    expect(catalogTasks(full, targets, NOW).map((task) => task.job)).toEqual(['sport']);
  });

  it('partie incomplète : montrée tout de suite, redemandée dix minutes plus tard', () => {
    const targets = [target(ANNECY)];
    const tasks = catalogTasks(EMPTY_CATALOG, targets, NOW);
    const daily = tasks[tasks.length - 1];
    const state = withCatalogResult(fill(EMPTY_CATALOG, tasks.slice(0, 6)), daily, [place(1, 'Pharmacie', 'pharmacy')], ISO, true);
    expect(state.daily[daily.key].partial).toBe(true);
    // Elle compte comme arrivée (l'écran la montre)…
    expect(catalogProgress(state, targets)).toEqual({ total: 7, done: 7 });
    expect(catalogTasks(state, targets, NOW + 60_000)).toEqual([]);
    // …et elle est complétée plus tard.
    const again = catalogTasks(state, targets, NOW + 11 * 60_000);
    expect(again.map((task) => [task.job, task.refresh])).toEqual([['daily', true]]);
    expect(withCatalogResult(state, daily, [], ISO).daily[daily.key].partial).toBeUndefined();
  });

  it('lecture : idées de sortie sans doublon, stades à part (les plus grands d’abord), commerces du plus proche au plus loin', () => {
    const targets = [target(ANNECY)];
    const state = fill(EMPTY_CATALOG, catalogTasks(EMPTY_CATALOG, targets, NOW), (task) => {
      if (task.job === 'visit') return [place(1, 'Château', 'monument'), place(2, 'Jardins', 'park')];
      if (task.job === 'eat') return [place(3, 'Chez Lise', 'restaurant')];
      // Le même château revu par une autre demande : un seul lieu.
      if (task.job === 'fun') return [place(4, 'Bowling', 'bowling'), place(1, 'Château', 'monument')];
      if (task.job === 'sport')
        return [
          place(5, 'Petit stade', 'stadium', 0.001, { sports: [], capacity: null }),
          place(6, 'Grand stade', 'stadium', 0.05, { sports: ['football'], capacity: 20000 }),
          place(7, 'Stade connu', 'stadium', 0.02, { sports: [], capacity: null, wikidata: 'Q9' }),
        ];
      // Sensations fortes, aires de jeux : avec les idées de sortie, avant les restaurants.
      if (task.job === 'guide') return [place(13, 'Essai Agence', 'travelAgency', 0.001), place(14, 'Essai Guides', 'guide', 0.1)];
      if (task.job === 'extra') return [place(12, 'Essai Tyrolienne', 'zipLine', 0.1)];
      return [
        place(8, 'Pharmacie loin', 'pharmacy', 0.1),
        place(9, 'Pharmacie près', 'pharmacy', 0.002),
        place(10, 'Trop loin', 'pharmacy', 0.2),
        place(11, '', 'bakery', 0.001),
      ];
    });
    const area = state.areas[catalogKey(ANNECY)];
    expect(areaPlaces(area).map((item) => item.name)).toEqual(['Château', 'Jardins', 'Bowling', 'Essai Tyrolienne', 'Chez Lise']);
    expect(areaVenues(area).map((item) => item.place.name)).toEqual(['Grand stade', 'Stade connu', 'Petit stade']);
    // Guides et agences : à part eux aussi, les guides d'abord.
    expect(areaGuides(area).map((item) => item.place.name)).toEqual(['Essai Guides', 'Essai Agence']);
    const pharmacies = dailyPlaces(state.daily[catalogKey(ANNECY)], 'pharmacy');
    // À plus de 15 km : pas montrée.
    expect(pharmacies.map((item) => item.place.name)).toEqual(['Pharmacie près', 'Pharmacie loin']);
    expect(Math.round(pharmacies[0].distanceMeters / 10) * 10).toBe(220);
    expect(dailyPlaces(state.daily[catalogKey(ANNECY)], 'bakery')).toHaveLength(1);
    // Mesuré depuis le logement exact (connu du téléphone seul) : l'ordre et les distances changent.
    const fromLodging = dailyPlaces(state.daily[catalogKey(ANNECY)], 'pharmacy', { latitude: ANNECY.latitude + 0.1, longitude: ANNECY.longitude });
    expect(fromLodging.map((item) => item.place.name)).toEqual(['Pharmacie loin', 'Pharmacie près', 'Trop loin']);
    expect(Math.round(fromLodging[0].distanceMeters)).toBe(0);
    expect(dailyPlaces(undefined, 'bakery')).toEqual([]);
    expect(areaPlaces(undefined)).toEqual([]);
    expect(catalogCounts(state, targets)).toEqual({ places: 5, venues: 3, daily: 4 });
    expect(catalogDate(state, targets)).toBe(ISO);
    expect(catalogDate(EMPTY_CATALOG, targets)).toBeNull();
    // 2 visites + 1 restaurant + 2 loisirs + 3 stades + 1 tyrolienne + 2 guides et agences + 4 commerces (le doublon n'est écarté qu'à la lecture).
    expect(catalogSize(state)).toBe(15);
  });

  it('mémoire : les étapes les plus anciennes sont oubliées d’abord, jamais celles du voyage en cours', () => {
    const old = fill(EMPTY_CATALOG, catalogTasks(EMPTY_CATALOG, [target(ANNECY)], NOW), (task) => (task.job === 'visit' ? [place(1, 'A', 'museum'), place(2, 'B', 'museum')] : []), '2027-01-01T00:00:00.000Z');
    const both = fill(old, catalogTasks(old, [target(CHAMONIX)], NOW), (task) => (task.job === 'visit' ? [place(3, 'C', 'museum'), place(4, 'D', 'museum')] : []), ISO);
    expect(catalogSize(both)).toBe(4);
    expect(trimCatalog(both, new Set(), 10)).toBe(both);
    const trimmed = trimCatalog(both, new Set(), 3);
    expect(Object.keys(trimmed.areas)).toEqual([catalogKey(CHAMONIX)]);
    // Annecy sert encore (voyage ouvert) : c'est Chamonix qui part.
    const touched = touchCatalog(both, [target(ANNECY)], '2027-03-01T00:00:00.000Z');
    expect(Object.keys(trimCatalog(touched, new Set(), 3).areas)).toEqual([catalogKey(ANNECY)]);
    expect(Object.keys(trimCatalog(both, new Set([catalogKey(ANNECY)]), 3).areas)).toEqual([catalogKey(ANNECY)]);
  });

  it('relecture du téléphone : données abîmées écartées sans plantage', () => {
    const targets = [target(ANNECY)];
    const good = fill(EMPTY_CATALOG, catalogTasks(EMPTY_CATALOG, targets, NOW), (task) => (task.job === 'visit' ? [place(1, 'A', 'museum')] : []));
    expect(sanitizeCatalog(JSON.parse(JSON.stringify(good)))).toEqual(good);
    expect(sanitizeCatalog(null)).toEqual(EMPTY_CATALOG);
    expect(sanitizeCatalog('n’importe quoi')).toEqual(EMPTY_CATALOG);
    const broken = sanitizeCatalog({
      areas: {
        a: { center: { latitude: 200, longitude: 0 }, usedAt: ISO, parts: {} },
        b: { center: ANNECY, usedAt: ISO, parts: { visit: { at: ISO, rows: [['n1', 'A', 'museum', 45, 6], ['abîmée'], 12] }, eat: { rows: [] }, inconnu: { at: ISO, rows: [] } } },
      },
      daily: { c: { point: ANNECY, usedAt: ISO, rows: [] }, d: { point: ANNECY, usedAt: ISO, at: ISO, rows: 'non', partial: true } },
    });
    expect(Object.keys(broken.areas)).toEqual(['b']);
    expect(broken.areas.b.parts).toEqual({ visit: { at: ISO, rows: [['n1', 'A', 'museum', 45, 6]] } });
    expect(broken.daily).toEqual({ d: { point: ANNECY, usedAt: ISO, at: ISO, rows: [], partial: true } });
  });
});

describe('ce qu’il y a vraiment autour du séjour', () => {
  const only = (part: string, ...places: Place[]) => (task: CatalogTask) => (task.job === part ? places : []);

  it('rien n’est dit tant qu’une partie manque ou n’est arrivée qu’à moitié', () => {
    const tasks = catalogTasks(EMPTY_CATALOG, [target()], NOW);
    expect(nearbyFromCatalog(EMPTY_CATALOG, [])).toBeNull();
    expect(nearbyFromCatalog(fill(EMPTY_CATALOG, tasks.slice(0, 2)), [target()])).toBeNull();
    const visit = tasks.find((task) => task.job === 'visit')!;
    expect(nearbyFromCatalog(withCatalogResult(fill(EMPTY_CATALOG, tasks), visit, [], ISO, true), [target()])).toBeNull();
  });

  it('15 km ; au-delà, seulement les sensations fortes et les parcs de loisirs', () => {
    const state = fill(EMPTY_CATALOG, catalogTasks(EMPTY_CATALOG, [target()], NOW), only('visit',
      place(1, 'Essai panorama', 'viewpoint', 0.05, { themes: ['viewpoints'] }),
      place(2, 'Essai musée lointain', 'museum', 0.18, { themes: ['museums'] }),
      place(3, 'Essai parc lointain', 'themePark', 0.18, { themes: ['funParks', 'family'] }),
    ));
    const around = nearbyFromCatalog(state, [target()])!;
    // La neige n'a pas été demandée : on ne peut pas dire qu'il n'y en a pas.
    expect([...around.themes].sort()).toEqual(['funParks', 'snow', 'viewpoints']);
    expect([...around.kinds]).toEqual(['viewpoint']);
  });
});

describe('catalogue du séjour : petits garde-fous', () => {
  it('ne note l’usage qu’une fois par jour (rien à réécrire sinon)', () => {
    const targets = [target(ANNECY)];
    const filled = fill(EMPTY_CATALOG, catalogTasks(EMPTY_CATALOG, targets, NOW), () => []);
    const sameDay = new Date(NOW + 3_600_000).toISOString();
    expect(touchCatalog(filled, targets, sameDay)).toBe(filled);
    const nextDay = touchCatalog(filled, targets, new Date(NOW + 30 * 3_600_000).toISOString());
    expect(nextDay).not.toBe(filled);
    expect(touchCatalog(EMPTY_CATALOG, targets, sameDay)).toBe(EMPTY_CATALOG);
  });

  it('destination introuvable : le logement placé sert de centre, arrondi à ~1 km', () => {
    const lodging = { type: 'lodging' as const, latitude: 43.12345, longitude: 6.04567, startsAt: '2027-07-02T15:00:00.000Z' };
    const earlier = { type: 'lodging' as const, latitude: 43.5, longitude: 6.5, startsAt: '2027-07-01T15:00:00.000Z' };
    expect(lodgingCenter([lodging])).toEqual({ latitude: 43.12, longitude: 6.05 });
    expect(lodgingCenter([lodging, earlier])).toEqual({ latitude: 43.5, longitude: 6.5 });
    // Ni une activité, ni un logement sans point.
    expect(lodgingCenter([{ ...lodging, type: 'activity' as const }])).toBeNull();
    expect(lodgingCenter([{ ...lodging, latitude: null, longitude: null }])).toBeNull();
    expect(lodgingCenter([])).toBeNull();
  });
});
