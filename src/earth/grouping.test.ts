import { groupPins, groupText, pickLabels, type PinGroup } from './grouping';
import type { EarthPin } from './protocol';

const pin = (id: string, extra: Partial<EarthPin> = {}): EarthPin => ({ id, lon: 0, lat: 0, color: '#112233', label: id, ...extra });
const steps = (...numbers: number[]) => numbers.map((n) => pin(`s${n}`, { text: String(n) }));

describe('ce qui est écrit sur un groupe d’épingles', () => {
  it('des lieux : leur nombre', () => {
    expect(groupText([pin('a'), pin('b'), pin('c')])).toBe('3');
    // Un numéro d'étape et un lieu sans numéro : on compte.
    expect(groupText([...steps(4), pin('b')])).toBe('2');
  });

  it('des étapes : leurs numéros, jamais un nombre qui ressemblerait à une étape', () => {
    expect(groupText(steps(2, 3, 4, 5))).toBe('2–5');
    expect(groupText(steps(4, 1))).toBe('1·4');
    expect(groupText(steps(1, 1))).toBe('1');
    expect(groupText(steps(1, 4, 9, 12))).toBe('1…');
  });
});

describe('noms des épingles', () => {
  const group = (id: string, x: number, y: number, weight = 1): PinGroup => ({ lead: pin(id, { weight }), x, y, members: [pin(id)] });

  it('un nom ne recouvre pas une autre épingle', () => {
    // Vu du dessus, le nom est sous l'épingle : l'épingle du dessous le gêne.
    expect([...pickLabels([group('haut', 100, 100), group('bas', 100, 130)], 9, null, 390).keys()]).toEqual(['bas']);
    // Vu de biais, le nom passe au-dessus : c'est l'épingle du dessus qui gêne.
    expect([...pickLabels([group('haut', 100, 100), group('bas', 100, 130)], 9, null, 390, 30).keys()]).toEqual(['haut']);
  });

  it('l’épingle choisie garde son nom et reste seule', () => {
    const placed = [pin('a', { weight: 5 }), pin('b')].map((p, i) => ({ pin: p, x: 100 + i * 6, y: 100 }));
    expect(groupPins(placed, 44, null, 70)).toHaveLength(1);
    expect(groupPins(placed, 44, 'b', 70)).toHaveLength(2);
  });

  it('sur le globe, une épingle sans place attend au lieu d’être comptée', () => {
    const placed = [pin('grande', { weight: 5 }), pin('petite', { soft: true })].map((p, i) => ({ pin: p, x: 100 + i * 6, y: 100 }));
    expect(groupPins(placed, 44, null, 70, true).map(({ members }) => members.length)).toEqual([1]);
    expect(groupPins(placed, 44, null, 70).map(({ members }) => members.length)).toEqual([2]);
    expect(groupPins(placed, 44, 'petite', 70, true)).toHaveLength(2);
  });
});
