import { ALL_CATALOG_PLACES, CATALOG_CITIES, catalogPlacesOf } from '@/data/catalog';

import type { InterestProfile } from './interests';
import { haversineMeters } from './itinerary';
import {
  balancedPicks,
  brandsOf,
  buildExtrasQuery,
  buildLeisureQuery,
  dailyGroupsFor,
  EXTRA_KINDS,
  isThrillKind,
  needsOnSiteCheck,
  POLAR_KINDS,
  THRILL_KINDS,
  THRILL_RADIUS_KM,
  SNOW_KINDS,
  buildOverpassQuery,
  CATALOG_FILTERS,
  closestDuration,
  DAILY_FILTERS,
  DAILY_GROUPS,
  dailyGroupOf,
  isDailyKind,
  hasBrand,
  LEISURE_KINDS,
  mergePlaces,
  mealMoment,
  mealSuggestions,
  matchCity,
  nextMealStart,
  osmCacheKey,
  overpassBlocksQuery,
  placesFromOverpass,
  safeWebsite,
  VENUE_FILTERS,
  FUN_PARK_KINDS,
  rankPlaces,
  scorePlace,
  type Place,
  searchPlaces,
  SLOT_MINUTES,
  slotInstant,
  slotLabel,
  slotOf,
  tripDayList,
} from './places';

const COLISEE = { latitude: 41.8902, longitude: 12.4922 };
const camille: InterestProfile = { userId: 'camille', themes: ['monuments', 'museums', 'history'], wishes: [], shared: true };
const pierre: InterestProfile = { userId: 'pierre', themes: ['localFood', 'streetFood'], wishes: [], shared: true };
const rome = catalogPlacesOf('rome');

describe('catalogue', () => {
  it('Rome est très complet (au moins 60 lieux) et chaque ville en a', () => {
    expect(rome.length).toBeGreaterThanOrEqual(60);
    // Une petite ville (San Gimignano, Cortone…) n'a que quelques lieux connus : jamais de remplissage.
    for (const city of CATALOG_CITIES) expect(catalogPlacesOf(city.key).length).toBeGreaterThanOrEqual(3);
  });

  it('identifiants uniques, coordonnées dans leur ville, étoiles de 1 à 3, thèmes présents', () => {
    const ids = new Set(ALL_CATALOG_PLACES.map((place) => place.id));
    expect(ids.size).toBe(ALL_CATALOG_PLACES.length);
    for (const city of CATALOG_CITIES) {
      for (const place of catalogPlacesOf(city.key)) {
        // Ostie (plage et site antique) est la plus lointaine : environ 25 km du centre de Rome.
        // Une île ou une région générée (Crète, Toscane…) est bien plus large qu'une ville.
        expect(haversineMeters(city.center, place)).toBeLessThan(place.wikidata ? 170_000 : 30_000);
        expect([1, 2, 3, 4, 5]).toContain(place.escaleStars);
        expect(place.themes.length).toBeGreaterThan(0);
        expect(place.description.length).toBeGreaterThan(20);
      }
    }
  });
});

describe('destinations générées (Wikidata + Wikipédia)', () => {
  const generated = ALL_CATALOG_PLACES.filter((place) => place.wikidata);

  it('les 10 villes du lot 1 ont des lieux', () => {
    for (const key of ['paris', 'london', 'rome', 'barcelona', 'madrid', 'amsterdam', 'istanbul', 'milan', 'berlin', 'vienna']) {
      expect(catalogPlacesOf(key).length).toBeGreaterThanOrEqual(20);
    }
    // Chaque destination générée a au moins quelques lieux, et un nom reconnu dans la destination du voyage.
    for (const city of CATALOG_CITIES) {
      expect(catalogPlacesOf(city.key).length).toBeGreaterThanOrEqual(3);
      expect(matchCity(city.name, CATALOG_CITIES)).not.toBeNull();
    }
    expect(matchCity('Madrid, Espagne', CATALOG_CITIES)?.key).toBe('madrid');
    expect(matchCity('Wien', CATALOG_CITIES)?.key).toBe('vienna');
    // Toscane : la ville citée gagne ; « Toscane » seule réunit les lieux les plus connus de toute la région.
    expect(matchCity('Sienne, Toscane', CATALOG_CITIES)?.key).toBe('siena');
    expect(matchCity('Road trip en Toscane', CATALOG_CITIES)?.key).toBe('tuscany');
    expect(catalogPlacesOf('tuscany').length).toBeGreaterThanOrEqual(40);
  });

  it('rien d’inventé : ni prix, ni horaires, ni adresse, ni durée ; fiche Wikidata et texte présents', () => {
    expect(generated.length).toBeGreaterThan(100);
    for (const place of generated) {
      expect(place.wikidata).toMatch(/^Q\d+$/);
      expect(place.id).toBe(`${place.city}-${place.wikidata!.toLowerCase()}`);
      expect(place.price).toBeNull();
      expect(place.hours).toBe('');
      expect(place.address).toBe('');
      expect(place.durationMin).toBeNull();
      expect(place.bookingAdvised).toBe(false);
    }
  });

  it('les lieux écrits à la main passent d’abord et ne sont pas doublés', () => {
    const paris = catalogPlacesOf('paris');
    expect(paris[0].wikidata).toBeUndefined();
    expect(paris.filter((place) => /tour eiffel/i.test(place.name)).length).toBe(1);
  });
});

describe('matchCity / searchPlaces', () => {
  it('retrouve la ville dans la destination, avec ou sans accents', () => {
    expect(matchCity('Rome, Italie', CATALOG_CITIES)?.key).toBe('rome');
    expect(matchCity('Roma', CATALOG_CITIES)?.key).toBe('rome');
    expect(matchCity('Week-end à Lisboa', CATALOG_CITIES)?.key).toBe('lisbon');
    expect(matchCity('New York City', CATALOG_CITIES)?.key).toBe('new-york');
    expect(matchCity('Romainville', CATALOG_CITIES)).toBeNull();
    expect(matchCity('', CATALOG_CITIES)).toBeNull();
  });

  it('cherche sans tenir compte des accents', () => {
    expect(searchPlaces(rome, 'colisee').map((place) => place.id)).toContain('rome-colosseum');
  });
});

describe('score et classement', () => {
  it('un lieu très connu à dix kilomètres passe devant un lieu moyen du centre, un stade derrière une mosquée', () => {
    const base = rome.find((place) => place.id === 'rome-pantheon')!;
    const score = (change: Partial<Place>, meters: number) => scorePlace({ ...base, themes: [], ...change }, [], meters, 30).score;
    expect(score({ fame: 80 }, 10_000)).toBeGreaterThan(score({ fame: 40 }, 500));
    expect(score({ fame: 61, kind: 'stadium' }, 1000)).toBeLessThan(score({ fame: 50 }, 1000));
  });

  it('entre deux tables égales, celle dont on sait lire le nom passe devant', () => {
    const base = { ...rome.find((place) => place.id === 'rome-roscioli')!, fame: undefined, escaleStars: null };
    const score = (name: string) => scorePlace({ ...base, name }, [], 300, 30).score;
    expect(score('Hashiya (はしや)')).toBeGreaterThan(score('はしや'));
  });

  it('un lieu au goût de tout le groupe passe devant', () => {
    const pantheon = rome.find((place) => place.id === 'rome-pantheon')!;
    const roscioli = rome.find((place) => place.id === 'rome-roscioli')!;
    const both = { ...camille, themes: [...camille.themes, 'localFood' as const] };
    expect(scorePlace(roscioli, [both, pierre], 500).score).toBeGreaterThan(scorePlace(pantheon, [both, pierre], 500).score - 30);
    const ranked = scorePlace(pantheon, [camille, pierre], 500);
    expect(ranked.likedBy).toEqual(['camille']);
    expect(ranked.matchedThemes).toEqual(expect.arrayContaining(['monuments', 'history']));
  });

  it('un lieu que j’ai refusé n’est plus dans mes goûts, sauf s’il est dans mes envies ; les goûts des autres comptent toujours', () => {
    const pantheon = rome.find((place) => place.id === 'rome-pantheon')!;
    const refused = { ...camille, passed: ['rome-pantheon'] };
    expect(scorePlace(pantheon, [refused], 500)).toMatchObject({ likedBy: [], matchedThemes: [] });
    expect(scorePlace(pantheon, [refused], 500).score).toBeLessThan(scorePlace(pantheon, [camille], 500).score);
    expect(scorePlace(pantheon, [refused, { ...camille, userId: 'pierre' }], 500).likedBy).toEqual(['pierre']);
    const wish = { placeId: 'rome-pantheon', name: 'Panthéon', latitude: 41.9, longitude: 12.48, addedAt: '2027-05-01T10:00:00.000Z' };
    expect(scorePlace(pantheon, [{ ...refused, wishes: [wish] }], 500).wishedBy).toEqual(['camille']);
  });

  it('filtre par rayon autour du Colisée (3 km) et par thème', () => {
    const ranked = rankPlaces(rome, { profiles: [camille], anchor: COLISEE, radiusKm: 3, themes: ['museums'] });
    expect(ranked.length).toBeGreaterThan(3);
    for (const entry of ranked) {
      expect(entry.distanceMeters!).toBeLessThanOrEqual(3000);
      expect(entry.place.themes).toContain('museums');
    }
    // Le Vatican est à plus de 3 km du Colisée.
    expect(ranked.some((entry) => entry.place.id === 'rome-vatican-museums')).toBe(false);
  });

  it('une envie donne un bonus', () => {
    const fontaine = rome.find((place) => place.id === 'rome-trevi')!;
    const wisher = { ...camille, wishes: [{ placeId: 'rome-trevi', name: 'Trevi', latitude: 0, longitude: 0, addedAt: '' }] };
    expect(scorePlace(fontaine, [wisher], 100).score).toBeGreaterThan(scorePlace(fontaine, [camille], 100).score);
    expect(scorePlace(fontaine, [wisher], 100).wishedBy).toEqual(['camille']);
  });

  it('équilibre : un thème partagé par tous ne vole pas la place des goûts propres à chacun', () => {
    const malik: InterestProfile = { userId: 'malik', themes: ['localFood', 'monuments'], wishes: [], shared: true };
    const ranked = rankPlaces(rome, { profiles: [camille, malik], anchor: COLISEE, radiusKm: 3 });
    const [, forMalik] = balancedPicks(ranked, [camille, malik], 2);
    expect(forMalik.userId).toBe('malik');
    expect(forMalik.ranked.place.themes).toContain('localFood');
  });

  it('équilibre : Camille (visites) et Pierre (plats typiques) ont chacun leurs idées', () => {
    const ranked = rankPlaces(rome, { profiles: [camille, pierre], anchor: COLISEE, radiusKm: 3 });
    const picks = balancedPicks(ranked, [camille, pierre], 4);
    expect(picks.map((pick) => pick.userId)).toEqual(['camille', 'pierre', 'camille', 'pierre']);
    // Pierre reçoit bien des adresses « à manger », Camille des visites.
    expect(picks[1].ranked.place.themes.some((theme) => pierre.themes.includes(theme))).toBe(true);
    expect(picks[0].ranked.place.themes.some((theme) => camille.themes.includes(theme))).toBe(true);
    expect(new Set(picks.map((pick) => pick.ranked.place.id)).size).toBe(4);
  });
});

describe('lieu écrit à la main et popularité mesurée', () => {
  it('un lieu très visité passe devant, sans perdre ses étoiles ni porter de pastille', () => {
    const plain: Place = { ...rome.find((place) => place.id === 'rome-pantheon')!, themes: [], fame: undefined, renown: undefined, escaleStars: 3 };
    const known = { ...plain, renown: 95 };
    expect(scorePlace(known, [], 5000, 30).score).toBeGreaterThan(scorePlace(plain, [], 5000, 30).score);
    // Peu connue, une adresse choisie garde toute sa place.
    expect(scorePlace({ ...plain, renown: 1 }, [], 5000, 30).score).toBe(scorePlace(plain, [], 5000, 30).score);
  });
});

describe('Où manger ensuite ?', () => {
  it('moment de la journée', () => {
    expect(mealMoment(12)).toBe('lunch');
    expect(mealMoment(20)).toBe('dinner');
    expect(mealMoment(16)).toBe('snack');
  });

  it('heure du repas : fin de l’activité arrondie au quart d’heure', () => {
    expect(nextMealStart({ startsAt: '2027-05-13T08:00:00.000Z', endsAt: '2027-05-13T10:05:00.000Z' })).toBe(
      '2027-05-13T10:15:00.000Z',
    );
    expect(nextMealStart({ startsAt: '2027-05-13T08:00:00.000Z', endsAt: null })).toBe('2027-05-13T09:30:00.000Z');
  });

  it('3 restaurants proches du Colisée, les mieux notés, jamais un musée', () => {
    const meals = mealSuggestions(COLISEE, rome, [pierre], 'lunch');
    expect(meals).toHaveLength(3);
    for (const entry of meals) {
      expect(['restaurant', 'pizzeria', 'streetFood']).toContain(entry.place.kind);
      expect(entry.distanceMeters!).toBeLessThanOrEqual(6000);
    }
  });

  it('hors des heures de repas : glaces et cafés', () => {
    const snacks = mealSuggestions({ latitude: 41.8986, longitude: 12.4769 }, rome, [], 'snack');
    for (const entry of snacks) expect(['gelateria', 'cafe', 'streetFood']).toContain(entry.place.kind);
  });
});

describe('OpenStreetMap', () => {
  it('fabrique une requête bornée autour du point', () => {
    const query = buildOverpassQuery(COLISEE, 3);
    expect(query).toContain('around:3000,41.89020,12.49220');
    expect(query.startsWith('[out:json]')).toBe(true);
    expect(buildOverpassQuery(COLISEE, 500)).toContain('around:25000');
  });

  it('lit une réponse : lieux nommés, types reconnus, sans note, sans doublon', () => {
    const places = placesFromOverpass({
      elements: [
        { type: 'node', id: 1, lat: 45.76, lon: 4.83, tags: { name: 'Musée des Confluences', tourism: 'museum' } },
        { type: 'way', id: 2, center: { lat: 45.77, lon: 4.84 }, tags: { name: 'Bouchon Lyonnais', amenity: 'restaurant', cuisine: 'french;regional' } },
        { type: 'node', id: 7, lat: 45.78, lon: 4.85, tags: { name: 'Sushi du coin', amenity: 'restaurant', cuisine: 'sushi;japanese' } },
        { type: 'node', id: 3, lat: 45.77, lon: 4.84, tags: { amenity: 'restaurant' } },
        { type: 'node', id: 4, lat: 45.77, lon: 4.84, tags: { name: 'Banque', amenity: 'bank' } },
        { type: 'node', id: 5, lat: 45.77, lon: 4.84, tags: { name: 'Bouchon Lyonnais', amenity: 'restaurant' } },
        { type: 'node', id: 6, tags: { name: 'Sans point', tourism: 'museum' } },
      ],
    });
    expect(places.map((place) => place.id)).toEqual(['osm:node/1', 'osm:way/2', 'osm:node/7']);
    expect(places[0]).toMatchObject({ kind: 'museum', escaleStars: null, source: 'osm', city: null });
    // « Plats typiques » : seulement la cuisine du coin écrite dans OpenStreetMap, jamais devinée d'après le nom.
    expect(places[1]).toMatchObject({ kind: 'restaurant', themes: ['localFood'] });
    expect(places[2]).toMatchObject({ kind: 'restaurant', themes: [] });
  });

  it('range les parcs de loisirs par genre : attractions, aquatique, zoo, aquarium', () => {
    const at = { lat: 48.87, lon: 2.78 };
    const places = placesFromOverpass({
      elements: [
        { type: 'way', id: 1, center: at, tags: { name: 'Parc à thème', tourism: 'theme_park' } },
        { type: 'way', id: 2, center: at, tags: { name: 'Toboggans', leisure: 'water_park' } },
        { type: 'way', id: 3, center: at, tags: { name: 'Zoo', tourism: 'zoo' } },
        { type: 'node', id: 4, ...at, tags: { name: 'Aquarium', tourism: 'aquarium' } },
      ],
    });
    expect(places.map((place) => place.kind)).toEqual(['themePark', 'waterPark', 'zoo', 'aquarium']);
    // Tous portent le goût « Parcs de loisirs » : c'est lui qui les fait remonter ou les filtre.
    for (const place of places) expect(place.themes).toContain('funParks');
    expect(places[1]?.themes).toContain('water');
    expect(FUN_PARK_KINDS).toEqual(['themePark', 'waterPark', 'zoo', 'aquarium']);
  });

  it('reconnaît l’eau : baignade, sports nautiques, ports, lacs ; une piscine n’est pas une baignade', () => {
    expect(buildOverpassQuery(COLISEE, 3)).toContain('kayak');
    const at = { lat: 42.5, lon: 8.7 };
    const places = placesFromOverpass({
      elements: [
        { type: 'node', id: 1, ...at, tags: { name: 'Club de plongée', amenity: 'dive_centre' } },
        { type: 'node', id: 2, ...at, tags: { name: 'Location de kayaks', amenity: 'boat_rental' } },
        { type: 'node', id: 3, ...at, tags: { name: 'École de voile', sport: 'sailing', leisure: 'sports_centre' } },
        { type: 'way', id: 4, center: at, tags: { name: 'Coin baignade', leisure: 'swimming_area' } },
        { type: 'way', id: 5, center: at, tags: { name: 'Lac de Tolla', natural: 'water', water: 'lake' } },
        { type: 'way', id: 6, center: at, tags: { name: 'Port de plaisance', leisure: 'marina' } },
        { type: 'way', id: 7, center: at, tags: { name: 'Piscine municipale', sport: 'swimming', leisure: 'sports_centre' } },
        { type: 'way', id: 8, center: at, tags: { name: 'Spot de surf', natural: 'beach', sport: 'surfing' } },
      ],
    });
    const byName = Object.fromEntries(places.map((place) => [place.name, place]));
    expect(byName['Club de plongée']).toMatchObject({ kind: 'waterSport', themes: ['water', 'sport'] });
    expect(byName['Location de kayaks'].kind).toBe('waterSport');
    expect(byName['École de voile'].kind).toBe('waterSport');
    expect(byName['Coin baignade']).toMatchObject({ kind: 'swimming', themes: ['water', 'nature'] });
    // Un lac se regarde : on n’y nage que si la carte le dit.
    expect(byName['Lac de Tolla']).toMatchObject({ kind: 'lake', themes: ['nature'] });
    expect(byName['Port de plaisance'].kind).toBe('harbor');
    expect(byName['Piscine municipale']).toMatchObject({ kind: 'pool', themes: ['sport', 'family'] });
    expect(byName['Spot de surf']).toMatchObject({ kind: 'beach', themes: ['beaches', 'water', 'nature'] });
  });

  it('reconnaît les loisirs : bowling, mini-golf, escape game, arcade, golf, spa, boutique à thème, salle de sport', () => {
    const at = { lat: 48.85, lon: 2.35 };
    const places = placesFromOverpass({
      elements: [
        { type: 'node', id: 1, ...at, tags: { name: 'Bowling du Centre', leisure: 'bowling_alley', amenity: 'bar' } },
        { type: 'way', id: 2, center: at, tags: { name: 'Mini-golf du Lac', leisure: 'miniature_golf' } },
        { type: 'node', id: 3, ...at, tags: { name: 'La Chambre Close', leisure: 'escape_game' } },
        { type: 'node', id: 4, ...at, tags: { name: 'Salle des Bornes', leisure: 'amusement_arcade' } },
        { type: 'way', id: 5, center: at, tags: { name: 'Golf des Collines', leisure: 'golf_course' } },
        { type: 'node', id: 6, ...at, tags: { name: 'Hammam de la Médina', amenity: 'public_bath', 'bath:type': 'hammam' } },
        { type: 'node', id: 7, ...at, tags: { name: 'Sauna du Port', leisure: 'sauna' } },
        { type: 'node', id: 8, ...at, tags: { name: 'Figurines & Cie', shop: 'collector' } },
        { type: 'node', id: 9, ...at, tags: { name: 'Boutique des Briques', shop: 'toys', brand: 'LEGO' } },
        { type: 'node', id: 10, ...at, tags: { name: 'Pokémon Center Exemple', shop: 'gift' } },
        { type: 'node', id: 11, ...at, tags: { name: 'Jouets du Coin', shop: 'toys' } },
        { type: 'node', id: 12, ...at, tags: { name: 'Allegoria', shop: 'clothes' } },
        { type: 'node', id: 13, ...at, tags: { name: 'Salle de la Gare', leisure: 'fitness_centre', brand: 'Basic-Fit' } },
        { type: 'node', id: 14, ...at, tags: { name: 'Essai Cinéma du Port', amenity: 'cinema' } },
      ],
    });
    const byName = Object.fromEntries(places.map((place) => [place.name, place]));
    // Un bowling qui sert à boire reste un bowling.
    expect(byName['Bowling du Centre']).toMatchObject({ kind: 'bowling', themes: ['games', 'family'] });
    expect(byName['Mini-golf du Lac'].kind).toBe('miniGolf');
    expect(byName['La Chambre Close']).toMatchObject({ kind: 'escapeGame', themes: ['games'] });
    expect(byName['Salle des Bornes'].kind).toBe('arcade');
    expect(byName['Essai Cinéma du Port']).toMatchObject({ kind: 'cinema', themes: ['localCulture', 'family'] });
    expect(byName['Golf des Collines']).toMatchObject({ kind: 'golf', themes: ['sport', 'nature'] });
    expect(byName['Hammam de la Médina']).toMatchObject({ kind: 'spa', themes: ['wellness'] });
    expect(byName['Sauna du Port'].kind).toBe('spa');
    expect(byName['Figurines & Cie']).toMatchObject({ kind: 'themedShop', themes: ['shopping'] });
    // Une boutique ordinaire n'est gardée que si son enseigne ou son nom cite un univers connu.
    expect(byName['Boutique des Briques']).toMatchObject({ kind: 'themedShop', brand: 'LEGO' });
    expect(byName['Pokémon Center Exemple'].kind).toBe('themedShop');
    expect(byName['Jouets du Coin']).toBeUndefined();
    // « Allegoria » contient « lego » sans être l'enseigne : mot entier exigé.
    expect(byName['Allegoria']).toBeUndefined();
    // La salle de sport garde son enseigne, pour retrouver la sienne à l'étranger.
    expect(byName['Salle de la Gare']).toMatchObject({ kind: 'gym', themes: ['fitness'], brand: 'Basic-Fit' });
    expect(byName['Bowling du Centre'].brand).toBeNull();
    for (const place of places) expect(LEISURE_KINDS).toContain(place.kind);
  });

  it('salles de spectacle : théâtre, et opéra seulement si l’étiquette le dit', () => {
    const at = { lat: 48.85, lon: 2.35 };
    const places = placesFromOverpass({
      elements: [
        { type: 'node', id: 21, ...at, tags: { name: 'Essai Théâtre du Quai', amenity: 'theatre' } },
        { type: 'way', id: 22, center: at, tags: { name: 'Essai Grande Salle', amenity: 'theatre', 'theatre:genre': 'opera;ballet' } },
        { type: 'node', id: 23, ...at, tags: { name: 'Essai Opéra Bar', amenity: 'theatre', 'theatre:genre': 'comedy' } },
      ],
    });
    const byName = Object.fromEntries(places.map((place) => [place.name, place]));
    expect(byName['Essai Théâtre du Quai']).toMatchObject({ kind: 'theatre', themes: ['localCulture', 'art'] });
    expect(byName['Essai Grande Salle'].kind).toBe('opera');
    // « Opéra » dans le nom ne suffit pas : rien n'est deviné.
    expect(byName['Essai Opéra Bar'].kind).toBe('theatre');
  });

  it('cherche les loisirs dans une requête À PART de celle des visites', () => {
    const leisure = buildLeisureQuery(COLISEE, 3);
    expect(leisure.startsWith('[out:json]')).toBe(true);
    expect(leisure).toContain('around:3000,41.89020,12.49220');
    for (const tag of ['bowling_alley', 'miniature_golf', 'escape_game', 'amusement_arcade', 'golf_course', 'fitness_centre', 'public_bath', 'cinema', 'video_games']) {
      expect(leisure).toContain(tag);
    }
    expect(leisure).toContain('["shop"]["brand"~"LEGO|');
    expect(leisure.endsWith('out center 120;')).toBe(true);
    // La requête des visites ne change pas : les loisirs n'y prennent aucune place.
    expect(buildOverpassQuery(COLISEE, 3)).not.toContain('bowling_alley');
    expect(buildOverpassQuery(COLISEE, 3)).not.toContain('fitness_centre');
  });

  it('neige : patinoire partout ; loueurs, écoles de ski et luge seulement si on les demande', () => {
    const snow = buildLeisureQuery(COLISEE, 3, { snow: true });
    for (const tag of ['ice_rink', 'ski_rental|ski_school', '["shop"="ski"]', '["shop"="sports"]["sport"~"ski"]', '["piste:type"~"^(sled|sleigh|nordic|hike|skitour|ice_skate|snow_park)$"]']) {
      expect(snow).toContain(tag);
    }
    // Sans station ni voyage « Ski » : la patinoire reste un loisir, pas les magasins de sport.
    const plain = buildLeisureQuery(COLISEE, 3);
    expect(plain).toContain('ice_rink');
    expect(plain).not.toContain('ski_school');
    expect(plain).not.toContain('piste:type');
    expect(buildLeisureQuery(COLISEE, 3, { snow: true, limit: 40 }).endsWith('out center 40;')).toBe(true);

    const at = { lat: 45.3, lon: 6.58 };
    const places = placesFromOverpass({
      elements: [
        { type: 'way', id: 1, center: at, tags: { name: 'Patinoire du Village', leisure: 'ice_rink' } },
        { type: 'node', id: 2, ...at, tags: { name: 'Skis du Front de Neige', shop: 'ski' } },
        { type: 'node', id: 3, ...at, tags: { name: 'Location des Cimes', amenity: 'ski_rental', brand: 'Skiset' } },
        { type: 'node', id: 4, ...at, tags: { name: 'Sport des Pistes', shop: 'sports', sport: 'skiing;snowboard' } },
        { type: 'node', id: 5, ...at, tags: { name: 'Loueur du Télécabine', shop: 'rental', rental: 'ski' } },
        { type: 'node', id: 6, ...at, tags: { name: 'École des Flocons', amenity: 'ski_school' } },
        { type: 'way', id: 7, center: at, tags: { name: 'Luge des Marmottes', 'piste:type': 'sled' } },
        { type: 'node', id: 8, ...at, tags: { name: 'Sport du Stade', shop: 'sports', sport: 'soccer' } },
        { type: 'way', id: 9, center: at, tags: { name: 'Piste des Écureuils', 'piste:type': 'downhill' } },
      ],
    });
    const byName = Object.fromEntries(places.map((place) => [place.name, place]));
    expect(byName['Patinoire du Village']).toMatchObject({ kind: 'iceRink', themes: ['snow', 'family'] });
    expect(byName['Skis du Front de Neige']).toMatchObject({ kind: 'skiShop', themes: ['snow'] });
    expect(byName['Location des Cimes']).toMatchObject({ kind: 'skiShop', brand: 'Skiset' });
    expect(byName['Sport des Pistes'].kind).toBe('skiShop');
    expect(byName['Loueur du Télécabine'].kind).toBe('skiShop');
    expect(byName['École des Flocons']).toMatchObject({ kind: 'skiSchool', themes: ['snow'] });
    expect(byName['Luge des Marmottes']).toMatchObject({ kind: 'sledRun', themes: ['snow', 'family'] });
    // Un magasin de foot et une piste de ski alpin ne sont pas des activités à proposer ici.
    expect(byName['Sport du Stade']).toBeUndefined();
    expect(byName['Piste des Écureuils']).toBeUndefined();
    for (const place of places) expect(SNOW_KINDS).toContain(place.kind);
  });

  it('activités polaires : traîneau, ski de fond, raquettes… d’après `piste:type`, jamais d’après le nom', () => {
    const at = { lat: 68.42, lon: 27.41 };
    const places = placesFromOverpass({
      elements: [
        { type: 'way', id: 1, center: at, tags: { name: 'Essai Piste des Huskies', 'piste:type': 'sleigh' } },
        { type: 'way', id: 2, center: at, tags: { name: 'Essai Boucle du Lac', 'piste:type': 'nordic' } },
        { type: 'way', id: 3, center: at, tags: { name: 'Essai Sentier des Raquettes', 'piste:type': 'hike' } },
        { type: 'way', id: 4, center: at, tags: { name: 'Essai Montée du Col', 'piste:type': 'skitour' } },
        { type: 'way', id: 5, center: at, tags: { name: 'Essai Anneau de Glace', 'piste:type': 'ice_skate' } },
        { type: 'way', id: 6, center: at, tags: { name: 'Essai Snowpark', 'piste:type': 'snow_park' } },
        // Un chemin ouvert aux motoneiges n'est pas une activité à proposer ; un nom ne suffit jamais.
        { type: 'way', id: 7, center: at, tags: { name: 'Essai Route des Motoneiges', highway: 'track', snowmobile: 'yes' } },
        { type: 'node', id: 8, ...at, tags: { name: 'Essai Safari Motoneige et Traîneau' } },
        { type: 'node', id: 9, ...at, tags: { name: 'Essai Motos des Neiges', shop: 'snowmobile' } },
      ],
    });
    const byName = Object.fromEntries(places.map((place) => [place.name, place]));
    expect(byName['Essai Piste des Huskies']).toMatchObject({ kind: 'sleighRide', themes: ['snow', 'nature'] });
    expect(byName['Essai Boucle du Lac'].kind).toBe('nordicSki');
    expect(byName['Essai Sentier des Raquettes'].kind).toBe('snowshoe');
    expect(byName['Essai Montée du Col'].kind).toBe('skiTour');
    expect(byName['Essai Anneau de Glace'].kind).toBe('iceSkating');
    expect(byName['Essai Snowpark'].kind).toBe('snowPark');
    expect(places).toHaveLength(6);
    for (const place of places) {
      expect(SNOW_KINDS).toContain(place.kind);
      expect(place.themes).toContain('snow');
      expect(needsOnSiteCheck(place.kind)).toBe(true);
    }
    expect(POLAR_KINDS).toContain('sledRun');
    expect(needsOnSiteCheck('iceRink')).toBe(false);
    expect(needsOnSiteCheck('museum')).toBe(false);
  });

  it('une piste dessinée en plusieurs tronçons du même nom : un seul lieu', () => {
    const places = placesFromOverpass({
      elements: [
        { type: 'way', id: 1, center: { lat: 68.42, lon: 27.41 }, tags: { name: 'Essai Boucle du Lac', 'piste:type': 'nordic' } },
        { type: 'way', id: 2, center: { lat: 68.425, lon: 27.41 }, tags: { name: 'Essai Boucle du Lac', 'piste:type': 'nordic' } },
        // Même nom à 20 km : une autre piste.
        { type: 'way', id: 3, center: { lat: 68.6, lon: 27.41 }, tags: { name: 'Essai Boucle du Lac', 'piste:type': 'nordic' } },
      ],
    });
    expect(places.map((place) => place.id)).toEqual(['osm:way/1', 'osm:way/3']);
  });

  it('sensations fortes : le genre vient des étiquettes, jamais du nom', () => {
    const at = { lat: 45.9, lon: 6.13 };
    const places = placesFromOverpass({
      elements: [
        { type: 'way', id: 1, center: at, tags: { name: 'Essai Tyrolienne Géante', aerialway: 'zip_line' } },
        { type: 'node', id: 2, ...at, tags: { name: 'Essai Décollage du Col', sport: 'free_flying' } },
        { type: 'node', id: 3, ...at, tags: { name: 'Essai École de Parapente', sport: 'paragliding' } },
        { type: 'node', id: 4, ...at, tags: { name: 'Essai Centre de Saut', sport: 'parachuting' } },
        { type: 'node', id: 5, ...at, tags: { name: 'Essai Pont du Vide', sport: 'bungee_jumping' } },
        { type: 'way', id: 6, center: at, tags: { name: 'Essai Via Ferrata du Roc', highway: 'via_ferrata' } },
        { type: 'way', id: 7, center: at, tags: { name: 'Essai Forêt Suspendue', leisure: 'sports_centre', sport: 'climbing_adventure' } },
        { type: 'way', id: 8, center: at, tags: { name: 'Essai Salle de Grimpe', leisure: 'sports_centre', sport: 'climbing; fitness' } },
        { type: 'node', id: 9, ...at, tags: { name: 'Essai Falaise des Aigles', sport: 'climbing', climbing: 'crag' } },
        { type: 'way', id: 10, center: at, tags: { name: 'Essai Circuit du Lac', leisure: 'track', sport: 'karting' } },
        // Rien de deviné : un bar « Parapente », une voie d'escalade isolée, un magasin de matériel.
        { type: 'node', id: 11, ...at, tags: { name: 'Essai Bar du Parapente', amenity: 'bar' } },
        { type: 'node', id: 12, ...at, tags: { name: 'Essai Voie 6a', sport: 'climbing', climbing: 'route_bottom' } },
        { type: 'node', id: 13, ...at, tags: { name: 'Essai Boutique du Grimpeur', shop: 'sports', sport: 'climbing_adventure' } },
        { type: 'node', id: 14, ...at, tags: { name: 'Essai Saut à l’élastique Parachute', tourism: 'attraction' } },
      ],
    });
    const byName = Object.fromEntries(places.map((place) => [place.name, place]));
    expect(byName['Essai Tyrolienne Géante']).toMatchObject({ kind: 'zipLine', themes: ['thrills', 'nature'] });
    expect(byName['Essai Décollage du Col'].kind).toBe('paragliding');
    expect(byName['Essai École de Parapente'].kind).toBe('paragliding');
    expect(byName['Essai Centre de Saut']).toMatchObject({ kind: 'skydiving', themes: ['thrills', 'sport'] });
    expect(byName['Essai Pont du Vide'].kind).toBe('bungee');
    expect(byName['Essai Via Ferrata du Roc'].kind).toBe('viaFerrata');
    expect(byName['Essai Forêt Suspendue'].kind).toBe('adventurePark');
    expect(byName['Essai Salle de Grimpe'].kind).toBe('climbing');
    expect(byName['Essai Falaise des Aigles'].kind).toBe('climbing');
    expect(byName['Essai Circuit du Lac'].kind).toBe('karting');
    expect(byName['Essai Bar du Parapente'].kind).toBe('bar');
    expect(byName['Essai Voie 6a']).toBeUndefined();
    expect(byName['Essai Boutique du Grimpeur']).toBeUndefined();
    expect(byName['Essai Saut à l’élastique Parachute'].kind).toBe('monument');
    const thrills = places.filter((place) => isThrillKind(place.kind));
    expect(thrills).toHaveLength(10);
    for (const place of thrills) {
      expect(place.themes).toContain('thrills');
      expect(needsOnSiteCheck(place.kind)).toBe(true);
      // Ni prix ni réservation inventés.
      expect(place).toMatchObject({ price: null, priceNote: '', bookingAdvised: false, escaleStars: null });
    }
    expect(new Set(thrills.map((place) => place.kind))).toEqual(new Set(THRILL_KINDS));
  });

  it('enfants et animaux : aires de jeux, jeux d’intérieur, parcs à chiens ; table à langer et chiens seulement si la carte l’écrit', () => {
    const at = { lat: 45.9, lon: 6.13 };
    const places = placesFromOverpass({
      elements: [
        { type: 'way', id: 1, center: at, tags: { name: 'Essai Aire du Pâquier', leisure: 'playground' } },
        { type: 'node', id: 2, ...at, tags: { name: 'Essai Royaume des Petits', leisure: 'indoor_play', changing_table: 'yes' } },
        { type: 'way', id: 3, center: at, tags: { name: 'Essai Enclos des Toutous', leisure: 'dog_park' } },
        { type: 'way', id: 4, center: at, tags: { name: 'Essai Jardin Public', leisure: 'park', dog: 'leashed' } },
        { type: 'node', id: 5, ...at, tags: { name: 'Essai Plage Nord', natural: 'beach', dog: 'no' } },
        { type: 'node', id: 6, ...at, tags: { name: 'Essai Café du Coin', amenity: 'cafe', dog: 'yes', changing_table: 'no' } },
        { type: 'node', id: 7, ...at, tags: { name: 'Essai Musée Bébé Chien', tourism: 'museum', dog: 'outside', changing_table: 'limited' } },
        // Vétérinaires et animaleries ne sont pas des idées de sortie.
        { type: 'node', id: 8, ...at, tags: { name: 'Essai Clinique Vétérinaire', amenity: 'veterinary' } },
        { type: 'node', id: 9, ...at, tags: { name: 'Essai Animalerie', shop: 'pet' } },
      ],
    });
    const byName = Object.fromEntries(places.map((place) => [place.name, place]));
    expect(byName['Essai Aire du Pâquier']).toMatchObject({ kind: 'playground', themes: ['family'] });
    expect(byName['Essai Royaume des Petits']).toMatchObject({ kind: 'indoorPlay', changingTable: true });
    expect(byName['Essai Enclos des Toutous']).toMatchObject({ kind: 'dogPark', themes: [] });
    expect(byName['Essai Jardin Public']).toMatchObject({ kind: 'park', dogs: 'leashed' });
    expect(byName['Essai Plage Nord'].dogs).toBe('no');
    expect(byName['Essai Café du Coin'].dogs).toBe('yes');
    // « changing_table=no », « limited », « dog=outside » : rien n'est affiché, rien n'est déduit.
    expect(byName['Essai Café du Coin'].changingTable).toBeUndefined();
    expect(byName['Essai Musée Bébé Chien'].changingTable).toBeUndefined();
    expect(byName['Essai Musée Bébé Chien'].dogs).toBeUndefined();
    expect(byName['Essai Aire du Pâquier'].dogs).toBeUndefined();
    expect(byName['Essai Clinique Vétérinaire']).toBeUndefined();
    expect(byName['Essai Animalerie']).toBeUndefined();
  });

  it('animaux « Sur place » : vétérinaires et animaleries, montrés seulement à qui voyage avec un animal', () => {
    const at = { lat: 45.9, lon: 6.13 };
    const places = placesFromOverpass(
      {
        elements: [
          { type: 'node', id: 1, ...at, tags: { name: 'Essai Clinique Vétérinaire', amenity: 'veterinary', phone: '+33 4 50 00 00 01' } },
          { type: 'node', id: 2, ...at, tags: { shop: 'pet' } },
          { type: 'node', id: 3, ...at, tags: { name: 'Essai Toiletteur', shop: 'pet_grooming' } },
        ],
      },
      'daily',
    );
    expect(places.map((place) => place.kind)).toEqual(['vet', 'petShop']);
    expect(places[0].phone).toBe('+33 4 50 00 00 01');
    expect(places.every((place) => dailyGroupOf(place.kind) === 'pets' && place.themes.length === 0)).toBe(true);
    expect(DAILY_FILTERS.pets.join('')).toContain('"amenity"="veterinary"');
    expect(DAILY_FILTERS.pets.join('')).toContain('"shop"="pet"');
    expect(dailyGroupsFor(false)).toEqual(['groceries', 'bakery', 'pharmacy']);
    expect(dailyGroupsFor(true)).toEqual(['groceries', 'bakery', 'pharmacy', 'pets']);
    expect(dailyGroupsFor(false, true)).toEqual(['groceries', 'bakery', 'pharmacy', 'toilets', 'medical']);
  });

  it('mobilité réduite : toilettes adaptées et ouvertes à tous, magasins de matériel médical', () => {
    const at = { lat: 45.9, lon: 6.12 };
    const found = placesFromOverpass(
      {
        elements: [
          { type: 'node', id: 1, ...at, tags: { amenity: 'toilets', wheelchair: 'yes' } },
          { type: 'node', id: 2, ...at, tags: { amenity: 'toilets' } },
          { type: 'node', id: 3, ...at, tags: { amenity: 'toilets', wheelchair: 'yes', access: 'customers' } },
          { type: 'node', id: 4, ...at, tags: { shop: 'medical_supply', name: 'Santé Plus' } },
        ],
      },
      'daily',
    );
    expect(found.map((place) => [place.id, place.kind])).toEqual([['osm:node/1', 'adaptedToilets'], ['osm:node/4', 'medicalShop']]);
  });

  it('la vie d’une petite commune : piscine, bibliothèque, chevaux, vigne, ferme, moulin ; jamais le bassin d’un hôtel', () => {
    const at = { lat: 43.7, lon: 2.1 };
    const found = placesFromOverpass({
      elements: [
        { type: 'way', id: 1, center: at, tags: { name: 'Centre aquatique', leisure: 'sports_centre', sport: 'swimming;fitness' } },
        { type: 'way', id: 2, center: at, tags: { name: 'Bassin de l’hôtel', leisure: 'swimming_pool' } },
        { type: 'way', id: 3, center: at, tags: { name: 'Piscine d’été', leisure: 'swimming_pool', access: 'yes' } },
        { type: 'node', id: 4, ...at, tags: { name: 'Médiathèque', amenity: 'library' } },
        { type: 'node', id: 5, ...at, tags: { name: 'Les Crins', leisure: 'horse_riding' } },
        { type: 'node', id: 6, ...at, tags: { name: 'Domaine du Coteau', craft: 'winery' } },
        { type: 'node', id: 7, ...at, tags: { name: 'La Ferme', shop: 'farm' } },
        { type: 'node', id: 8, ...at, tags: { name: 'Vieux moulin', man_made: 'windmill' } },
        { type: 'node', id: 9, ...at, tags: { name: 'Espace culturel', amenity: 'arts_centre' } },
      ],
    });
    expect(Object.fromEntries(found.map((place) => [place.id.replace(/^osm:\w+\//, ''), place.kind]))).toEqual({ 1: 'pool', 3: 'pool', 4: 'library', 5: 'horseRiding', 6: 'winery', 7: 'farmShop', 8: 'monument', 9: 'artsCentre' });
  });

  it('sensations fortes, aires de jeux, parcs à chiens : une requête À PART, jusqu’à 25 km pour les premières', () => {
    const query = buildExtrasQuery(COLISEE, 3);
    expect(query.startsWith('[out:json]')).toBe(true);
    for (const tag of ['"aerialway"="zip_line"', '"highway"="via_ferrata"', 'free_flying|paragliding|parachuting|bungee_jumping|climbing_adventure|karting', '["leisure"="sports_centre"]', 'crag|area']) {
      expect(query).toContain(tag);
    }
    expect(query).toContain(`around:${THRILL_RADIUS_KM * 1000},41.89020,12.49220`);
    // Aires de jeux et parcs à chiens : dans le rayon choisi.
    expect(query).toContain('["leisure"~"^(playground|indoor_play|trampoline_park)$"]["name"](around:3000,');
    expect(query).toContain('["leisure"="dog_park"]["name"](around:3000,');
    // Un rayon déjà plus large est gardé.
    expect(buildExtrasQuery(COLISEE, 10)).toContain('playground|indoor_play|trampoline_park)$"]["name"](around:10000,');
    // Les deux autres requêtes ne grossissent pas.
    for (const other of [buildOverpassQuery(COLISEE, 3), buildLeisureQuery(COLISEE, 3)]) {
      expect(other).not.toContain('zip_line');
      expect(other).not.toContain('playground');
      expect(other).not.toContain('dog_park');
    }
    // Étiquettes écartées par doute : aucune requête ne les demande.
    for (const doubtful of ['rafting', 'canyoning', 'snowmobile', 'ice_fishing']) expect(query + buildLeisureQuery(COLISEE, 3, { snow: true })).not.toContain(doubtful);
    expect(EXTRA_KINDS).toEqual(expect.arrayContaining(['zipLine', 'karting', 'playground', 'indoorPlay', 'dogPark']));
    expect(CATALOG_FILTERS.thrills.join('')).toContain('zip_line');
  });

  it('enseignes : comptées sans accents ni majuscules, la plus fréquente d’abord', () => {
    const gyms = [{ brand: 'Basic-Fit' }, { brand: 'Salle Exemple' }, { brand: 'basic fit' }, { brand: null }, {}];
    expect(brandsOf(gyms)).toEqual([
      { brand: 'Basic-Fit', count: 2 },
      { brand: 'Salle Exemple', count: 1 },
    ]);
    expect(hasBrand({ brand: 'BASIC-FIT' }, 'Basic-Fit')).toBe(true);
    expect(hasBrand({ brand: null }, 'Basic-Fit')).toBe(false);
    expect(hasBrand({}, 'Basic-Fit')).toBe(false);
  });

  it('réunit deux recherches sans doublon', () => {
    const [museum, restaurant] = placesFromOverpass({
      elements: [
        { type: 'node', id: 1, lat: 45.76, lon: 4.83, tags: { name: 'Musée Exemple', tourism: 'museum' } },
        { type: 'node', id: 2, lat: 45.76, lon: 4.83, tags: { name: 'Table Exemple', amenity: 'restaurant' } },
      ],
    });
    const [bowling, sameMuseum] = placesFromOverpass({
      elements: [
        { type: 'node', id: 3, lat: 45.76, lon: 4.83, tags: { name: 'Bowling Exemple', leisure: 'bowling_alley' } },
        { type: 'way', id: 9, center: { lat: 45.76, lon: 4.83 }, tags: { name: 'Musée Exemple', tourism: 'museum' } },
      ],
    });
    expect(mergePlaces([museum, restaurant], [bowling, sameMuseum, museum]).map((place) => place.id)).toEqual([
      'osm:node/1',
      'osm:node/2',
      'osm:node/3',
    ]);
  });

  it('un parc animalier dessiné et son entrée, à 150 m : un seul lieu ; deux cafés, non', () => {
    const at = (id: number, tags: Record<string, string>, lon: number) => ({ type: 'node', id, lat: 44.6853, lon, tags });
    const zoo = { name: 'Parc Exemple', tourism: 'zoo' };
    const cafe = { name: 'Café Exemple', amenity: 'cafe' };
    expect(placesFromOverpass({ elements: [at(1, zoo, 6.319), at(2, zoo, 6.317), at(3, cafe, 6.319), at(4, cafe, 6.315)] }).map((place) => place.id)).toEqual([
      'osm:node/1',
      'osm:node/3',
      'osm:node/4',
    ]);
  });

  it('réponse illisible : aucun lieu', () => {
    expect(placesFromOverpass(null)).toEqual([]);
    expect(placesFromOverpass({ elements: 'x' })).toEqual([]);
  });

  it('clé de cache arrondie', () => {
    expect(osmCacheKey({ latitude: 45.7641, longitude: 4.8357 }, 3)).toBe('45.76,4.84,3');
  });
});

describe('OpenStreetMap : commerces utiles, stades, plusieurs familles dans une demande', () => {
  it('une demande par famille, chacune avec son rayon et sa limite', () => {
    const query = overpassBlocksQuery(COLISEE, [
      { filters: CATALOG_FILTERS.gardens, radiusKm: 4, limit: 80 },
      { filters: DAILY_FILTERS.bakery, radiusKm: 1, limit: 40, unnamed: true },
    ]);
    expect(query.startsWith('[out:json][timeout:25];(')).toBe(true);
    // Deux blocs, deux « out » : une famille ne prend pas la place de l'autre.
    expect(query.match(/out center/g)).toHaveLength(2);
    expect(query).toContain('node["leisure"~"^(park|garden)$"]["name"](around:4000,41.89020,12.49220);');
    expect(query).toContain(');out center 80;(');
    // Commerce utile : pas besoin de nom.
    expect(query).toContain('node["shop"="bakery"](around:1000,41.89020,12.49220);');
    expect(query).toContain('way["shop"="bakery"](around:1000,41.89020,12.49220);');
    expect(query.endsWith('out center 40;')).toBe(true);
    // Jamais plus de 25 km, même si on en demande 80.
    expect(overpassBlocksQuery(COLISEE, [{ filters: DAILY_FILTERS.pharmacy, radiusKm: 80, limit: 5 }])).toContain('(around:25000,');
  });

  it('commerces utiles : supermarché, épicerie, boulangerie, pharmacie ; sans nom acceptés ; jamais des activités', () => {
    const json = {
      elements: [
        { type: 'node', id: 1, lat: 45.9, lon: 6.12, tags: { shop: 'supermarket', name: 'Carrefour Market', brand: 'Carrefour Market', opening_hours: 'Mo-Sa 08:30-20:00', phone: '+33 4 50 00 00 00', website: 'http://www.exemple.fr/magasin', 'addr:street': 'Rue du Lac', 'addr:housenumber': '12', 'addr:city': 'Annecy' } },
        { type: 'node', id: 2, lat: 45.901, lon: 6.121, tags: { shop: 'convenience', name: 'Épicerie du Port' } },
        // Boulangerie sans nom : gardée (l'écran écrira « Boulangerie »).
        { type: 'way', id: 3, center: { lat: 45.902, lon: 6.122 }, tags: { shop: 'bakery' } },
        // Sans nom mais avec une enseigne : l'enseigne sert de nom.
        { type: 'node', id: 4, lat: 45.903, lon: 6.123, tags: { shop: 'bakery', brand: 'Paul' } },
        { type: 'node', id: 5, lat: 45.904, lon: 6.124, tags: { amenity: 'pharmacy', name: 'Pharmacie du Lac', 'contact:phone': '04 50 11 22 33;04 50 11 22 34' } },
        // Deux magasins de la même enseigne dans deux rues : deux lieux.
        { type: 'node', id: 6, lat: 45.92, lon: 6.14, tags: { shop: 'supermarket', name: 'Carrefour Market' } },
        // Parapharmacie, restaurant : pas des commerces utiles.
        { type: 'node', id: 7, lat: 45.9, lon: 6.12, tags: { shop: 'chemist', name: 'Parashop' } },
        { type: 'node', id: 8, lat: 45.9, lon: 6.12, tags: { amenity: 'restaurant', name: 'Chez Lise' } },
      ],
    };
    const places = placesFromOverpass(json, 'daily');
    expect(places.map((place) => [place.name, place.kind])).toEqual([
      ['Carrefour Market', 'supermarket'],
      ['Épicerie du Port', 'grocery'],
      ['', 'bakery'],
      ['Paul', 'bakery'],
      ['Pharmacie du Lac', 'pharmacy'],
      ['Carrefour Market', 'supermarket'],
    ]);
    const market = places[0];
    expect(market.address).toBe('12 rue du Lac, Annecy');
    expect(market.hours).toBe('Mo-Sa 08:30-20:00');
    expect(market.phone).toBe('+33 4 50 00 00 00');
    // Un site en « http » est ouvert en https, jamais autrement.
    expect(market.website).toBe('https://www.exemple.fr/magasin');
    // Plusieurs numéros : le premier, tel qu'il est écrit.
    expect(places[4].phone).toBe('04 50 11 22 33');
    expect(places.every((place) => place.themes.length === 0 && isDailyKind(place.kind))).toBe(true);
    expect(DAILY_GROUPS.map((group) => places.filter((place) => dailyGroupOf(place.kind) === group).length)).toEqual([3, 2, 1, 0, 0, 0]);
    // La même réponse lue comme des idées de sortie : aucun commerce utile n'y entre.
    expect(placesFromOverpass(json).map((place) => place.name)).toEqual(['Chez Lise']);
    expect(dailyGroupOf('museum')).toBeNull();
  });

  it('site web : https seulement, rien de douteux', () => {
    expect(safeWebsite('https://exemple.fr/a')).toBe('https://exemple.fr/a');
    expect(safeWebsite('exemple.fr')).toBe('https://exemple.fr/');
    expect(safeWebsite('https://exemple.fr/?L=lea%40mail.test')).toBeNull();
    expect(safeWebsite('https://exemple.fr/@lea')).toBe('https://exemple.fr/@lea');
    expect(safeWebsite('http://exemple.fr;https://autre.fr')).toBe('https://exemple.fr/');
    for (const bad of ['javascript:alert(1)', 'ftp://exemple.fr', 'https://moi:secret@exemple.fr', 'https://leahotmail.com', 'un site', 'localhost', '', 42, null]) {
      expect(safeWebsite(bad)).toBeNull();
    }
    expect(safeWebsite(`https://exemple.fr/${'a'.repeat(200)}`)).toBeNull();
  });

  it('stades et salles : sports et nombre de places écrits, jamais devinés', () => {
    const json = {
      elements: [
        { type: 'way', id: 10, center: { lat: 43.27, lon: 5.396 }, tags: { leisure: 'stadium', name: 'Orange Vélodrome', sport: 'soccer;rugby_union', capacity: '67 394', wikidata: 'Q210071', website: 'https://www.exemple.fr/stade' } },
        // Grande salle : comptée à partir de 1 000 places écrites.
        { type: 'way', id: 11, center: { lat: 43.3, lon: 5.4 }, tags: { leisure: 'sports_centre', name: 'Palais des Sports', sport: 'handball;basketball', capacity: '5800' } },
        // Gymnase de quartier (pas de places écrites) et terrain : pas des salles de match.
        { type: 'way', id: 12, center: { lat: 43.31, lon: 5.41 }, tags: { leisure: 'sports_centre', name: 'Gymnase Jean-Moulin', sport: 'basketball' } },
        { type: 'way', id: 13, center: { lat: 43.32, lon: 5.42 }, tags: { leisure: 'pitch', name: 'Terrain A', sport: 'soccer' } },
        // « hockey » seul : glace ou gazon ? On ne devine pas.
        { type: 'way', id: 14, center: { lat: 43.33, lon: 5.43 }, tags: { leisure: 'stadium', name: 'Stade du Parc', sport: 'hockey', capacity: 'environ 2000' } },
      ],
    };
    const venues = placesFromOverpass(json, 'venues');
    expect(venues.map((place) => place.name)).toEqual(['Orange Vélodrome', 'Palais des Sports', 'Stade du Parc']);
    expect(venues.every((place) => place.kind === 'stadium')).toBe(true);
    expect(venues[0].sports).toEqual(['football', 'rugby']);
    expect(venues[0].capacity).toBe(67394);
    expect(venues[0].wikidata).toBe('Q210071');
    expect(venues[1].sports).toEqual(['basketball', 'handball']);
    expect(venues[2].sports).toEqual([]);
    expect(venues[2].capacity).toBeNull();
    // Dans les idées de sortie, un stade n'est pas proposé (il a son bloc à lui).
    expect(placesFromOverpass(json)).toEqual([]);
    expect(VENUE_FILTERS.known.some((filter) => filter.includes('"capacity"'))).toBe(true);
  });
});

describe('guides et agences', () => {
  const element = (id: number, tags: Record<string, string>) => ({ type: 'node', id, lat: 45.9, lon: 6.1 + id / 100, tags });
  const answer = {
    elements: [
      element(1, { name: 'Essai Guides', office: 'guide', website: 'http://exemple.test' }),
      element(2, { name: 'Essai Voyages', shop: 'travel_agency' }),
      element(3, { name: 'Essai Safari Tours', office: 'company' }),
      element(4, { name: 'Essai Agence des excursions', shop: 'gift' }),
    ],
  };
  it('seulement quand l’étiquette le dit, jamais d’après le nom, et sans aucun goût', () => {
    expect(placesFromOverpass(answer, 'guides').map(({ name, kind, themes }) => [name, kind, themes])).toEqual([
      ['Essai Guides', 'guide', []],
      ['Essai Voyages', 'travelAgency', []],
    ]);
  });
  it('n’entrent pas dans les idées de sortie', () => {
    expect(placesFromOverpass(answer)).toEqual([]);
  });
});

describe('ajouter au programme : jours et heures', () => {
  it('liste les jours du voyage', () => {
    expect(tripDayList('2027-05-14', '2027-05-16')).toEqual(['2027-05-14', '2027-05-15', '2027-05-16']);
    expect(tripDayList('2027-05-16', '2027-05-14')).toEqual([]);
  });

  it('propose des heures de 8 h à 22 h et la durée la plus proche', () => {
    expect(SLOT_MINUTES[0]).toBe(480);
    expect(SLOT_MINUTES[SLOT_MINUTES.length - 1]).toBe(22 * 60);
    expect(slotLabel(630)).toBe('10:30');
    expect(closestDuration(75)).toBe(60);
    expect(closestDuration(null)).toBe(90);
  });

  it('heure au mur de Rome ↔ instant UTC, aller-retour', () => {
    const iso = slotInstant('2027-05-15', 10 * 60, 'Europe/Rome');
    expect(iso).toBe('2027-05-15T08:00:00.000Z');
    expect(slotOf(iso, 'Europe/Rome')).toEqual({ day: '2027-05-15', minutes: 600 });
  });
});
