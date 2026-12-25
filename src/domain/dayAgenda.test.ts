import { AGENDA_HEIGHT, AGENDA_HOUR_HEIGHT, AGENDA_MIN_HEIGHT, layoutAgenda, moveSpan, nowOffset } from './dayAgenda';
import { slotInstant } from './places';

const DAY = '2027-05-14';
const TZ = 'Europe/Paris';
const item = (key: string, from: number, to: number, day = DAY) => ({ key, startsAt: slotInstant(day, from * 60, TZ), endsAt: slotInstant(day, to * 60, TZ) });
const layout = (...items: ReturnType<typeof item>[]) => Object.fromEntries(layoutAgenda(items, DAY, TZ).map((box) => [box.key, box]));

it('un bloc est à son heure et à sa durée', () => {
  const { visite } = layout(item('visite', 9.5, 12.5));
  expect(visite.top).toBe(3.5 * AGENDA_HOUR_HEIGHT);
  expect(visite.height).toBe(3 * AGENDA_HOUR_HEIGHT - 2);
  expect(visite).toMatchObject({ column: 0, columns: 1 });
});

it('deux blocs qui se suivent restent en pleine largeur ; s’ils se chevauchent, ils se mettent côte à côte', () => {
  expect(layout(item('a', 9, 12), item('b', 12, 14)).b.columns).toBe(1);
  const boxes = layout(item('a', 9, 12), item('b', 10, 11), item('c', 11, 13), item('d', 15, 16));
  expect(boxes.a).toMatchObject({ column: 0, columns: 2 });
  expect(boxes.b).toMatchObject({ column: 1, columns: 2 });
  // La colonne libérée par b sert à c.
  expect(boxes.c).toMatchObject({ column: 1, columns: 2 });
  expect(boxes.d).toMatchObject({ column: 0, columns: 1 });
});

it('un bloc de dix minutes reste touchable, et pousse son voisin à côté plutôt que dessous', () => {
  const boxes = layout(item('court', 10, 10 + 1 / 6), item('suite', 10.25, 12));
  expect(boxes.court.height).toBe(AGENDA_MIN_HEIGHT);
  expect(boxes.court.columns).toBe(2);
  expect(boxes.suite.column).toBe(1);
});

it('avant 6 h, après minuit ou sur plusieurs jours : coupé aux bords, jamais perdu', () => {
  const boxes = layout(item('vol', 4, 5), item('fete', 23, 26), { ...item('voiture', 8, 9), startsAt: slotInstant('2027-05-12', 600, TZ), endsAt: slotInstant('2027-05-17', 600, TZ) });
  expect(boxes.vol).toMatchObject({ top: 0, height: AGENDA_MIN_HEIGHT });
  expect(boxes.fete.top + boxes.fete.height).toBeLessThanOrEqual(AGENDA_HEIGHT);
  expect(boxes.voiture).toMatchObject({ top: 0, height: AGENDA_HEIGHT - 2 });
});

it('ligne « maintenant » : aujourd’hui seulement, et dans la grille', () => {
  const noon = new Date(slotInstant(DAY, 12 * 60, TZ));
  expect(nowOffset(noon, DAY, DAY, TZ)).toBe(6 * AGENDA_HOUR_HEIGHT);
  expect(nowOffset(noon, DAY, '2027-05-13', TZ)).toBeNull();
  expect(nowOffset(new Date(slotInstant(DAY, 3 * 60, TZ)), DAY, DAY, TZ)).toBeNull();
});

describe('moveSpan : un bloc déplacé à la main', () => {
  const visite = item('visite', 9.5, 11.5);
  const hours = (span: { startsAt: string; endsAt: string }, day = DAY) => [span.startsAt === slotInstant(day, 0, TZ) ? 0 : (Date.parse(span.startsAt) - Date.parse(slotInstant(day, 0, TZ))) / 3_600_000, (Date.parse(span.endsAt) - Date.parse(slotInstant(day, 0, TZ))) / 3_600_000];

  it('glissé vers le bas : plus tard, par pas de 15 min, même durée', () => {
    expect(hours(moveSpan(visite, DAY, AGENDA_HOUR_HEIGHT * 1.6, TZ))).toEqual([11, 13]);
  });
  it('posé un autre jour sans décalage : mêmes heures', () => {
    expect(hours(moveSpan(visite, '2027-05-15', 0, TZ), '2027-05-15')).toEqual([9.5, 11.5]);
  });
  it('reste dans la grille : pas avant 6 h, fini à minuit au plus tard', () => {
    expect(hours(moveSpan(visite, DAY, -10_000, TZ))).toEqual([6, 8]);
    expect(hours(moveSpan(visite, DAY, 10_000, TZ))).toEqual([22, 24]);
  });
});
