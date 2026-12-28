import { frontOf, nearest, poseAt, ringOffset, seatsOf, settle } from './ring';

describe('le manège des pochettes', () => {
  it('a toujours une pochette de chaque côté', () => {
    for (const position of [0, 1, 2, 3, -1, -7, 12]) {
      expect([0, 1, 2].map((index) => ringOffset(index, position, 3)).sort((a, b) => a - b)).toEqual([-1, 0, 1]);
    }
    expect(frontOf(-1, 3)).toBe(2);
    expect(frontOf(4, 3)).toBe(1);
  });

  it('à deux pochettes, l’autre est de chaque côté', () => {
    const seats = seatsOf(['a', 'b']);
    for (const front of [0, 1, 2, 3]) {
      const beside = seats.filter((_, index) => Math.abs(ringOffset(index, front, seats.length)) === 1);
      expect(beside).toEqual(seats[front] === 'a' ? ['b', 'b'] : ['a', 'a']);
    }
    expect(seatsOf(['a', 'b', 'c'])).toHaveLength(3);
  });

  it('avance d’une pochette au plus, même lancé fort', () => {
    expect(settle(0, 0.1, 6)).toBe(1);
    expect(settle(0, 0.4, 0)).toBe(1);
    expect(settle(0, 0.2, 0)).toBe(0);
    expect(settle(2, 1.6, 0)).toBe(1);
    expect(settle(0, 0.3, -4)).toBe(0);
  });

  it('rejoint une pochette par le plus court', () => {
    expect(nearest(2, 0, 3)).toBe(-1);
    expect(nearest(1, 0, 3)).toBe(1);
    expect(nearest(0, 5, 3)).toBe(6);
  });

  it('la pochette de devant est droite et entière ; au dos, on ne la voit pas', () => {
    expect(poseAt(0, 200)).toEqual({ x: 0, turn: -0, scale: 1, opacity: 1 });
    expect(poseAt(1, 200).x).toBeCloseTo(200);
    expect(poseAt(-1, 200).x).toBeCloseTo(-200);
    expect(poseAt(1.5, 200).opacity).toBe(0);
  });
});
