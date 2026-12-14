import { monthMarks } from './dailyAxis';

describe('monthMarks', () => {
  test('aucun jour : aucun mois', () => {
    expect(monthMarks([])).toEqual([]);
  });

  test('un seul mois : écrit sous le premier jour seulement', () => {
    expect(monthMarks(['2026-12-02', '2026-12-03', '2026-12-04'])).toEqual([{ index: 0, label: 'déc.' }]);
  });

  test('changement de mois (et d’année) : le nouveau mois est écrit sous son premier jour', () => {
    expect(monthMarks(['2026-12-30', '2026-12-31', '2027-01-01', '2027-01-02'])).toEqual([
      { index: 0, label: 'déc.' },
      { index: 2, label: 'janv.' },
    ]);
  });
});
