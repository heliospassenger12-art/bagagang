import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';

import { catalogCityFor } from '@/data/catalog';
import { AREA_CENTERS } from '@/data/catalog/tops/around/centers';
import { ALL_COUNTRIES, atPlace, countryHint, fromPlace, DESTINATIONS, knownDestination, knownPlace, PLACES, placeLabel, tidyDestination, townOfZone, ZONES } from '@/data/destinations';
import { CITY_ZONES } from '@/data/zones';
import { namesOf, normalizeDestination, searchDestinations } from '@/domain/destinations';
import { haversineMeters } from '@/domain/itinerary';
import { shortPlaceName } from '@/domain/placeNames';
import { exactTown, joinTowns, readTowns, searchTowns, townShards, type Town } from '@/domain/towns';

const read = new Map<string, Town[]>();
const shard = (key: string): Town[] => {
  const path = join(process.cwd(), 'public/villes', `${key}.json`);
  const towns = read.get(key) ?? (existsSync(path) ? readTowns(JSON.parse(readFileSync(path, 'utf8'))) : []);
  read.set(key, towns);
  return towns;
};
const townsFor = (text: string) => joinTowns(townShards(text).map(shard));
/** Ce que l'app reconnaît d'un texte tapé, comme dans « Où allez-vous ? ». */
const reads = (text: string) => {
  const place = knownPlace(text) ?? exactTown(text, townsFor(text), countryHint);
  return place ? `${place.name} · ${place.country}` : null;
};
const offers = (text: string) => searchDestinations(text, PLACES, 4, countryHint).map((place) => place.name);

describe('régions, îles, pays et parcs', () => {
  it('ont chacun une clé et des noms à eux', () => {
    const keys = PLACES.map((place) => place.key);
    expect(new Set(keys).size).toBe(keys.length);
    const seen = new Map<string, string>();
    const twice: string[] = [];
    for (const place of PLACES) {
      for (const name of new Set(namesOf(place))) {
        if (seen.has(name)) twice.push(`${name} : ${seen.get(name)} et ${place.name}`);
        seen.set(name, place.name);
      }
      expect(new Set(namesOf(place)).size).toBe(namesOf(place).length);
    }
    expect(twice).toEqual([]);
  });

  it('ont un point, un pays, un fuseau et une phrase', () => {
    expect(ZONES.length).toBeGreaterThan(600);
    for (const zone of ZONES) {
      expect(ALL_COUNTRIES[zone.country]).toBeDefined();
      expect(Math.abs(zone.point.latitude) <= 90 && Math.abs(zone.point.longitude) <= 180).toBe(true);
      expect(zone.at).toMatch(/^(en|au|aux|à|à la|à l’|dans|dans l[ea]s?|dans l’|sur l[ea]s?|sur l’|au bord|au pied)/);
      // Deux îles ont leurs lieux dans les tops, mais aucune ville assez connue pour leur donner un centre.
      if (zone.area && !['FR:Guadeloupe', 'FR:Mayotte'].includes(zone.area)) expect(AREA_CENTERS[zone.area]).toBeDefined();
      if (zone.timezone) expect(() => new Intl.DateTimeFormat('fr', { timeZone: zone.timezone })).not.toThrow();
    }
    for (const key of Object.keys(CITY_ZONES)) expect(DESTINATIONS.some((city) => city.key === key)).toBe(true);
  });

  it('prennent leur point dans nos données : celui des tops, sinon celui de la ville citée', () => {
    const wrong = ZONES.flatMap((zone) => {
      const center = zone.area ? AREA_CENTERS[zone.area] : undefined;
      if (!zone.town || (center && haversineMeters({ latitude: center[1], longitude: center[2] }, zone.point) < 1000)) return [];
      const name = normalizeDestination(zone.town);
      const named = townsFor(zone.town).filter((town) => namesOf({ ...town, name: shortPlaceName(town.name) }).includes(name));
      const points = [...named.map(({ point }) => point), catalogCityFor(zone.town)?.center];
      const nearest = Math.min(...points.map((point) => (point ? haversineMeters(point, zone.point) / 1000 : Infinity)));
      return nearest < 10 ? [] : [`${zone.name} : ${zone.town}, ${Math.round(nearest)} km`];
    });
    expect(wrong).toEqual([]);
  });

  it('se disent avec la bonne préposition', () => {
    const said: Record<string, string> = {
      Bretagne: 'en Bretagne',
      Corse: 'en Corse',
      Italie: 'en Italie',
      Japon: 'au Japon',
      Maroc: 'au Maroc',
      'Pays-Bas': 'aux Pays-Bas',
      usa: 'aux États-Unis',
      Cuba: 'à Cuba',
      Alpes: 'dans les Alpes',
      Verdon: 'dans les gorges du Verdon',
      "cote d'azur": 'sur la Côte d’Azur',
      'île de Ré': 'sur l’île de Ré',
      Martinique: 'en Martinique',
      Réunion: 'à La Réunion',
      Bali: 'à Bali',
      Toscane: 'en Toscane',
      Laponie: 'en Laponie',
      Disneyland: 'à Disneyland Paris',
      Lyon: 'à Lyon',
      'Le Havre': 'au Havre',
      "Les Sables-d'Olonne": "aux Sables-d'Olonne",
      'La Rochelle': 'à La Rochelle',
      'Lagos, Portugal': 'à Lagos',
      'Sagres (Faro)': 'à Sagres',
      'Lisbonne (2 nuits) → Porto': 'à Lisbonne',
      'Ontario (Californie)': 'à Ontario',
    };
    expect(Object.fromEntries(Object.keys(said).map((text) => [text, atPlace(text)]))).toEqual(said);
  });

  it('une région, une île ou un pays : la ville d’où partent ses distances', () => {
    const towns = (texts: string[]) => texts.map((text) => townOfZone(knownDestination(text)));
    expect(towns(['Bretagne', 'Corse', 'Italie', 'Lyon', 'Annecy', 'Nulle-Part-sur-Mer', ''])).toEqual(['Brest', 'Ajaccio', 'Rome', null, null, null, null]);
    // Un lieu sans ville écrite (un parc, une île) : rien n'est inventé.
    expect(towns(['Grand Canyon', 'Disneyland Paris'])).toEqual([null, null]);
  });

  it('avec « de » dans un titre, étapes comprises', () => {
    const said: Record<string, string> = {
      Lyon: 'de Lyon',
      Annecy: 'd’Annecy',
      'Le Havre': 'du Havre',
      Italie: 'd’Italie',
      Corse: 'de Corse',
      Japon: 'du Japon',
      'Île de Ré': 'de l’île de Ré',
      'Rome, Italie': 'de Rome',
      'Lisbonne (2 nuits) → Porto (3 nuits)': 'de Lisbonne → Porto',
      '': '',
    };
    expect(Object.fromEntries(Object.keys(said).map((text) => [text, fromPlace(text)]))).toEqual(said);
  });
});

describe('ce que les gens tapent', () => {
  it('est reconnu tout de suite', () => {
    const typed: Record<string, string | null> = {
      Bretagne: 'Bretagne · FR',
      Corse: 'Corse · FR',
      'en Corse': 'Corse · FR',
      Normandie: 'Normandie · FR',
      Alsace: 'Alsace · FR',
      Provence: 'Provence · FR',
      "cote d'azur": 'Côte d’Azur · FR',
      'Pays basque': 'Pays basque · FR',
      'les Alpes': 'Alpes · FR',
      Verdon: 'Gorges du Verdon · FR',
      Ardeche: 'Ardèche · FR',
      'ile de re': 'Île de Ré · FR',
      Martinique: 'Martinique · FR',
      Guadeloupe: 'Guadeloupe · FR',
      'la réunion': 'La Réunion · FR',
      Italie: 'Italie · IT',
      'l’Italie': 'Italie · IT',
      thailande: 'Thaïlande · TH',
      Japon: 'Japon · JP',
      Maroc: 'Maroc · MA',
      Sicile: 'Sicile · IT',
      Sardaigne: 'Sardaigne · IT',
      Écosse: 'Écosse · GB',
      Crète: 'Crète · GR',
      Bali: 'Bali · ID',
      Disneyland: 'Disneyland Paris · FR',
      'st malo': 'Saint-Malo · FR',
      Strasbourg: 'Strasbourg · FR',
      'Strasbourg (Canada)': 'Strasbourg (Canada) · CA',
      Montreal: 'Montréal · CA',
      Sagres: 'Sagres (Faro) · PT',
      'Sagres, Portugal': 'Sagres (Faro) · PT',
      'Sagres Faro': 'Sagres (Faro) · PT',
      'Lagos, Portugal': 'Lagos (Faro) · PT',
      'Lagos Portugal': 'Lagos (Faro) · PT',
      Cherbourg: 'Cherbourg-en-Cotentin · FR',
      Banff: 'Banff · CA',
      Valence: 'Valence (Drôme) · FR',
      'Valence, Espagne': 'Valence · ES',
      Valencia: 'Valence · ES',
      'Valence (Drôme)': 'Valence (Drôme) · FR',
      'Valence, France': 'Valence (Drôme) · FR',
      'Vienne, Isère': 'Vienne (Isère) · FR',
      Salvador: 'Salvador · BR',
      'chez Mamie': null,
    };
    expect(Object.fromEntries(Object.keys(typed).map((text) => [text, reads(text)]))).toEqual(typed);
  });

  it('se propose pendant la saisie, même avec une faute', () => {
    expect(offers('bret')).toContain('Bretagne');
    expect(offers('la bret')).toContain('Bretagne');
    expect(offers('en cor')).toContain('Corse');
    expect(offers('les alp')).toContain('Alpes');
    expect(offers('ital')[0]).toBe('Italie');
    expect(offers('Marseile')).toEqual(['Marseille']);
    expect(offers('Bretange')).toEqual(['Bretagne']);
    expect(offers('Grenade')).toEqual(['La Grenade']);
    expect(searchDestinations('center parcs', PLACES, 6, countryHint)).toHaveLength(6);
    expect(offers('xyzzy')).toEqual([]);
    expect(searchTowns('Biaritz', townsFor('Biaritz')).map((town) => town.name)).toEqual(['Biarritz']);
  });

  it('s’enregistre avec son vrai nom, sans jamais corriger un endroit inconnu', () => {
    expect(tidyDestination('usa')).toBe('États-Unis');
    expect(tidyDestination("cote d'azur")).toBe('Côte d’Azur');
    expect(tidyDestination('lyon')).toBe('Lyon');
    expect(tidyDestination('Firenze')).toBe('Firenze');
    expect(tidyDestination('Marseile')).toBe('Marseile');
    expect(tidyDestination('Chez  Mamie ')).toBe('Chez Mamie');
    expect(tidyDestination('Lagos, Portugal')).toBe('Lagos, Portugal');
    expect(tidyDestination('lisbonne (2 nuits) → maroc')).toBe('Lisbonne (2 nuits) → Maroc');
  });

  it('se montre court', () => {
    expect(placeLabel('Sagres (Faro) (2 nuits) → Lagos, Portugal')).toBe('Sagres');
    expect(placeLabel('usa')).toBe('États-Unis');
    expect(placeLabel('Firenze', 'Florence')).toBe('Florence');
    expect(placeLabel('Faro', 'Algarve')).toBe('Faro');
    expect(placeLabel('Week-end à Lisboa', 'Lisbonne')).toBe('Lisbonne');
  });

  it('ne prend jamais les lieux d’une voisine ou d’un homonyme', () => {
    const cities: Record<string, string | undefined> = {
      Rome: 'Rome',
      'Rome, Italie': 'Rome',
      'Week-end à Lisboa': 'Lisbonne',
      'Lisbonne (2 nuits) → Porto': 'Lisbonne',
      'Paris-Londres': 'Paris',
      Faro: 'Algarve',
      Algarve: 'Algarve',
      'Lagos, Portugal': undefined,
      'Sagres (Faro)': undefined,
      'Porto-Vecchio': undefined,
      'Le Touquet-Paris-Plage': undefined,
      'Paris (Texas)': undefined,
      'London, Ontario': undefined,
      'Valence (Drôme)': undefined,
      Italie: undefined,
    };
    expect(Object.fromEntries(Object.keys(cities).map((text) => [text, catalogCityFor(text)?.name]))).toEqual(cities);
  });

  it('règle le bon fuseau et la bonne monnaie', () => {
    expect(knownDestination('Martinique')?.timezone).toBe('America/Martinique');
    expect(ALL_COUNTRIES.JP).toMatchObject({ timezone: 'Asia/Tokyo' });
    expect(knownDestination('Bali')?.timezone).toBe('Asia/Makassar');
  });
});
