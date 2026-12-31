import { revealOffset } from './revealOffset';

const frame = { top: 50, bottom: 730 };

it('déjà visible en entier : la page ne bouge pas', () => {
  expect(revealOffset(120, frame, { top: 100, bottom: 500 }, 16)).toBeNull();
});

it('le bas dépasse : on descend juste ce qu’il faut', () => {
  expect(revealOffset(0, frame, { top: 412, bottom: 812 }, 16)).toBe(98);
  expect(revealOffset(40, frame, { top: 412, bottom: 812 }, 16)).toBe(138);
});

it('trop grand pour l’écran : le début reste visible', () => {
  expect(revealOffset(0, frame, { top: 200, bottom: 1200 }, 16)).toBe(134);
});

it('le haut est caché : on remonte, jamais au-dessus de la page', () => {
  expect(revealOffset(300, frame, { top: -40, bottom: 360 }, 16)).toBe(194);
  expect(revealOffset(20, frame, { top: -40, bottom: 360 }, 16)).toBe(0);
});

it('rien de mesuré : on ne bouge pas', () => {
  expect(revealOffset(300, frame, { top: 0, bottom: 0 }, 16)).toBeNull();
  expect(revealOffset(300, { top: 0, bottom: 0 }, { top: 10, bottom: 20 }, 16)).toBeNull();
});
