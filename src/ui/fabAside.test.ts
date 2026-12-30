import { fabAsideAfter } from './fabAside';

describe('fabAsideAfter', () => {
  const end = 900;

  it('s’écarte en descendant, revient en remontant', () => {
    expect(fabAsideAfter(100, 140, end)).toBe(true);
    expect(fabAsideAfter(140, 100, end)).toBe(false);
  });

  it('revient tout en haut (rebond compris) et tout en bas, où la liste lui laisse sa place', () => {
    expect(fabAsideAfter(20, 0, end)).toBe(false);
    expect(fabAsideAfter(20, -30, end)).toBe(false);
    expect(fabAsideAfter(850, 897, end)).toBe(false);
    expect(fabAsideAfter(890, 940, end)).toBe(false);
  });

  it('une page plus courte que l’écran le laisse en place', () => {
    expect(fabAsideAfter(0, 12, 0)).toBe(false);
    expect(fabAsideAfter(0, 12, -40)).toBe(false);
  });

  it('un tremblement ne change rien, mais un défilement lent finit par compter', () => {
    expect(fabAsideAfter(100, 105, end)).toBeNull();
    expect(fabAsideAfter(100, 108, end)).toBe(true);
  });
});
