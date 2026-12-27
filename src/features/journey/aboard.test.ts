import type { Journey } from '@/domain/journey';
import { journeyTrack } from '@/domain/journeyPath';
import type { JourneySky } from '@/domain/journeySky';
import { DEFAULT_CINEMA } from '@/earth/cinema/protocol';

import { canBoard, choose, headingAt, MOMENTS, NO_CHOICE, sceneOf, shownChoice, WEATHERS } from './aboard';
import { readCinemaNews } from './cinemaNews';
import { cinemaChange } from './cinemaTypes';
import type { RideMoment } from './useJourneys';

const journey: Journey = {
  vehicle: 'plane',
  from: { name: 'Ajaccio', latitude: 41.92, longitude: 8.8, timezone: 'Europe/Paris' },
  to: { name: 'Luxembourg', latitude: 49.63, longitude: 6.21, timezone: 'Europe/Luxembourg' },
  departsAt: '2026-12-26T13:00:00.000Z',
  arrivesAt: '2026-12-26T14:40:00.000Z',
};
const [start, end] = [Date.parse(journey.departsAt), Date.parse('2026-12-26T14:40:00.000Z')];
const middle = (start + end) / 2;
const track = journeyTrack(journey);
const rain: JourneySky = { at: 0, clouds: 0.9, rain: 0.7, snow: 0, fog: 0, storm: 0 };
const real: RideMoment = { sun: 12.34, rising: false, sky: rain };

describe('la scène « À bord »', () => {
  it('un vrai trajet : son soleil et sa météo, rien de plus', () => {
    const scene = sceneOf(journey, track, middle, real);
    expect(scene).toMatchObject({ vehicle: 'plane', sun: 12.3, moving: true, above: 1 });
    expect(scene.sky!.rain).toBeCloseTo(0.7);
    expect(scene.sky!.clouds).toBeCloseTo(0.9);
    // Début d'après-midi d'hiver, cap au nord : le soleil est derrière.
    expect(Math.abs(scene.sunSide)).toBeGreaterThan(120);
  });

  it('pas de météo reçue : la scène le sait et n’en invente pas', () => {
    expect(sceneOf(journey, track, middle, { ...real, sky: null }).sky).toBeNull();
  });

  it('l’avion perce les nuages en montant ; les autres restent dessous', () => {
    const minutes = (value: number) => sceneOf(journey, track, start + value * 60_000, real).above;
    expect(minutes(0)).toBe(0);
    expect(minutes(50)).toBe(1);
    const climb = Array.from({ length: 50 }, (_, i) => minutes(i));
    expect(climb).toEqual([...climb].sort((a, b) => a - b));
    expect(sceneOf({ ...journey, vehicle: 'boat' }, track, middle, real).above).toBe(0);
  });

  it('animations réduites : la scène ne change que par paliers', () => {
    const scenes = new Set(Array.from({ length: 30 }, (_, i) => JSON.stringify(sceneOf(journey, track, middle + i * 1000, real, NO_CHOICE, true))));
    expect(scenes.size).toBeLessThan(3);
  });

  it('on monte à bord d’un trajet en cours, ou de l’exemple', () => {
    expect(canBoard(journey, middle, false)).toBe(true);
    expect(canBoard(journey, start - 1, false)).toBe(false);
    expect(canBoard(journey, end, false)).toBe(false);
    expect(canBoard({ ...journey, arrivedAt: journey.arrivesAt! }, middle, false)).toBe(false);
    expect(canBoard(journey, end, true)).toBe(true);
  });

  it('avance vers où il va', () => {
    // Ajaccio → Luxembourg : plein nord, un peu à l'ouest.
    for (const at of [start, middle, end]) {
      expect(headingAt(track, at)).toBeGreaterThan(325);
      expect(headingAt(track, at)).toBeLessThan(360);
    }
  });
});

describe('le ciel choisi dans l’exemple', () => {
  it('chaque bouton s’allume quand on l’a touché', () => {
    for (const moment of MOMENTS) for (const weather of WEATHERS) expect(shownChoice(choose(real, { moment, weather }))).toEqual({ moment, weather });
  });

  it('sans choix, c’est le ciel du trajet', () => {
    expect(choose(real, NO_CHOICE)).toEqual(real);
    expect(shownChoice(real)).toEqual({ moment: 'day', weather: 'rain' });
    expect(shownChoice({ ...real, sky: null }).weather).toBe('clear');
  });

  it('un avion sous la pluie choisie est dans les nuages', () => {
    expect(sceneOf(journey, track, middle, real, { moment: null, weather: 'snow' }).above).toBe(0);
    expect(sceneOf(journey, track, start, real, { moment: 'sunset', weather: null }).above).toBe(1);
  });
});

describe('la page de l’app iPhone', () => {
  it('ne croit que les nouvelles connues', () => {
    expect(readCinemaNews('{"type":"ready","plus":1}')).toEqual({ type: 'ready' });
    expect(readCinemaNews('{"type":"page","works":false}')).toEqual({ type: 'page', works: false });
    expect(readCinemaNews('{"type":"failed","reason":"webgl"}')).toEqual({ type: 'failed', reason: 'webgl' });
    for (const bad of ['', 'null', '3', '{"type":"open","url":"https://x"}', '{"type":"failed","reason":"x"}', '{"type":"page"}']) expect(readCinemaNews(bad)).toBeNull();
  });

  it('n’envoie que ce qui a changé', () => {
    const options = { ...DEFAULT_CINEMA, name: 'BagaGang' };
    expect(cinemaChange(options, { ...options, scene: { ...options.scene } })).toBeNull();
    expect(cinemaChange(options, { ...options, bottom: 99 })).toEqual({ bottom: 99 });
  });
});
