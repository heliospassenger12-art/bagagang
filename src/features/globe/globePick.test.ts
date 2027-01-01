import { givePick, listenForPick } from './globePick';

it('donne l’endroit à la question ouverte, et à elle seule', () => {
  expect(givePick('Rome')).toBe(false);
  const first = jest.fn();
  const second = jest.fn();
  const stopFirst = listenForPick(first);
  const stopSecond = listenForPick(second);
  // La première se ferme après coup : elle ne coupe pas la seconde.
  stopFirst();
  expect(givePick('Rome')).toBe(true);
  expect(first).not.toHaveBeenCalled();
  expect(second).toHaveBeenCalledWith('Rome');
  stopSecond();
  expect(givePick('Rome')).toBe(false);
});
