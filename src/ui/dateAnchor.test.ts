import { anchorTime, closeDateScope, lastPickedDate, openDateScope, rememberDate } from './dateAnchor';

const day = (d: number, m = 4) => new Date(2028, m, d);

describe('repartir de la dernière date', () => {
  afterEach(() => closeDateScope('essai'));

  it('premier jour du voyage, puis dernière date choisie, même après être sorti du voyage', () => {
    openDateScope('essai', day(3));
    expect(anchorTime()).toBe(day(3).getTime());
    rememberDate(day(5));
    expect(anchorTime()).toBe(day(5).getTime());
    closeDateScope('essai');
    expect(anchorTime()).toBeNull();
    openDateScope('essai', day(3));
    expect(lastPickedDate('essai')).toEqual(day(5));
  });

  it('chaque voyage a la sienne, et changer les dates du voyage l’oublie', () => {
    openDateScope('essai-2', day(20, 7));
    expect(anchorTime()).toBe(day(20, 7).getTime());
    openDateScope('essai', day(3));
    rememberDate(day(6));
    openDateScope('essai', day(10));
    expect(anchorTime()).toBe(day(10).getTime());
  });

  it('hors d’un voyage, rien n’est retenu', () => {
    rememberDate(day(1));
    expect(anchorTime()).toBeNull();
  });
});
