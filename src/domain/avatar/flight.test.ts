import { drawAvatar } from './draw';
import { drawFlight, FLIGHT_SEATS } from './flight';
import { groupsOf } from './kit';
import { AVATAR_PARTS, choicesOf, type AvatarLook } from './options';
import { STARTERS } from './starters';
import { avatarUri, svgBody } from './svg';

const crew = (count: number, from = 0): AvatarLook[] => Array.from({ length: count }, (_, index) => STARTERS[(from + index) % STARTERS.length]!);
const numbers = (d: string) => (d.match(/-?\d+(?:\.\d+)?(?:e[-+]?\d+)?/g) ?? []).map(Number);
const plane = drawFlight([]).shapes.length;

describe('l’avion du gang', () => {
  it('garde l’échelle et le bas du dessin des pochettes (800 sur 741), quel que soit l’équipage', () => {
    for (let count = 0; count <= FLIGHT_SEATS; count++) {
      const [left, top, width, height] = drawFlight(crew(count)).view;
      expect([left, width, top + height]).toEqual([-4, 808, 745]);
      expect(top).toBeLessThan(300);
      expect(top).toBeGreaterThan(-60);
    }
  });

  it('fait monter quatre personnes au plus, les premières de la liste', () => {
    expect(drawFlight(crew(1)).shapes.length).toBeGreaterThan(plane + 10);
    expect(drawFlight(crew(FLIGHT_SEATS + 3))).toEqual(drawFlight(crew(FLIGHT_SEATS)));
  });

  it('dessine chaque choix possible sans tracé cassé, et n’alourdit pas l’accueil', () => {
    for (const part of AVATAR_PARTS) {
      for (const choice of choicesOf(part)) {
        const look = { ...STARTERS[0]!, [part]: choice } as AvatarLook;
        const { shapes } = drawFlight([look, STARTERS[1]!]);
        for (const { d, clip, within, width = 0 } of shapes) {
          for (const path of [d, clip, within]) if (path !== undefined) expect([part, choice, /^M/.test(path), /NaN|undefined|Infinity/.test(path)]).toEqual([part, choice, true, false]);
          expect(Number.isFinite(width)).toBe(true);
        }
      }
    }
    for (let from = 0; from < STARTERS.length; from++) expect(avatarUri(drawFlight(crew(FLIGHT_SEATS, from))).length).toBeLessThan(400_000);
  });

  it('range les passagers derrière l’aile : seule une découpe commune les coupe, et rien ne descend sous l’avion', () => {
    const { shapes } = drawFlight(crew(3));
    const people = shapes.filter(({ within }) => within !== undefined);
    expect(people.length).toBeGreaterThan(30);
    // Deux découpes en tout (le bord blanc, les passagers), et l'aile avant dessinée après eux.
    expect(groupsOf(shapes).filter(({ within }) => within !== undefined)).toHaveLength(2);
    expect(shapes.at(-1)!.within).toBeUndefined();
    for (const { d, within } of shapes) if (within === undefined) expect(Math.max(...numbers(d).filter((_, index) => index % 2 === 1))).toBeLessThanOrEqual(745);
  });
});

it('des tracés qui se suivent partagent leur découpe ; un dessin sans découpe reste d’un seul tenant', () => {
  const line = (within?: string) => ({ d: 'M0,0L1,1', fill: '#000000', ...(within ? { within } : {}) });
  expect(groupsOf([line(), line('a'), line('a'), line('b'), line()]).map(({ within, shapes }) => [within, shapes.length])).toEqual([[undefined, 1], ['a', 2], ['b', 1], [undefined, 1]]);
  expect(groupsOf(drawAvatar(STARTERS[0]!).shapes)).toHaveLength(1);
  const svg = svgBody([line(), line('M5,5L6,6'), line('M5,5L6,6')], 'x');
  expect(svg.match(/<g clip-path/g)).toHaveLength(1);
  expect(svg.match(/<clipPath/g)).toHaveLength(1);
});
