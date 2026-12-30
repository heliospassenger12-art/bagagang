import { checkPaypalMe, isStoredPaypalMe, pasteAmount, paypalMeUrl, plainAmount, readRepaidAmount, weroAvailable } from './payments';

describe('checkPaypalMe', () => {
  it.each([
    ['camille', 'camille'],
    ['  @Camille_R  ', 'Camille_R'],
    ['paypal.me/camille', 'camille'],
    ['https://www.paypal.me/camille/10', 'camille'],
    ['https://paypal.me/camille.r?locale.x=fr_FR', 'camille.r'],
    ['https://www.paypal.com/paypalme/camille42', 'camille42'],
  ])('lit « %s »', (input, handle) => {
    expect(checkPaypalMe(input)).toEqual({ ok: true, handle });
  });

  it.each(['', '   ', 'camille durand', 'paypal.me/', 'camille@mail.fr', 'a'.repeat(31), 'javascript:alert(1)'])(
    'refuse « %s »',
    (input) => {
      expect(checkPaypalMe(input)).toEqual({ ok: false });
    },
  );
});

describe('isStoredPaypalMe', () => {
  it('accepte un identifiant propre, refuse le reste', () => {
    expect(isStoredPaypalMe('camille')).toBe(true);
    expect(isStoredPaypalMe('paypal.me/camille')).toBe(false);
    expect(isStoredPaypalMe(null)).toBe(false);
    expect(isStoredPaypalMe(42)).toBe(false);
  });
});

describe('montants', () => {
  it('écrit les centimes avec un point, ou sans décimale pour le yen', () => {
    expect(plainAmount(1250, 'EUR')).toBe('12.50');
    expect(plainAmount(5, 'EUR')).toBe('0.05');
    expect(plainAmount(100000, 'EUR')).toBe('1000.00');
    expect(plainAmount(1500, 'JPY')).toBe('1500');
  });

  it('donne la forme française à coller dans une appli bancaire', () => {
    expect(pasteAmount(1250, 'EUR')).toBe('12,50');
  });
});

describe('paypalMeUrl', () => {
  it('prépare le lien avec le montant et la devise', () => {
    expect(paypalMeUrl('camille', 1250, 'EUR')).toBe('https://paypal.me/camille/12.50EUR');
    expect(paypalMeUrl('camille', 1500, 'JPY')).toBe('https://paypal.me/camille/1500JPY');
  });

  it('refuse un identifiant douteux ou un montant nul, négatif ou non entier', () => {
    expect(paypalMeUrl('paypal.me/camille', 1250, 'EUR')).toBeNull();
    expect(paypalMeUrl('camille', 0, 'EUR')).toBeNull();
    expect(paypalMeUrl('camille', -100, 'EUR')).toBeNull();
    expect(paypalMeUrl('camille', 12.5, 'EUR')).toBeNull();
  });
});

describe('readRepaidAmount', () => {
  it('tout, une partie ou un peu plus : dit ce qui reste dû', () => {
    expect(readRepaidAmount('24,13', 2413, 'EUR')).toEqual({ amountMinor: 2413, restMinor: 0 });
    expect(readRepaidAmount('10', 2413, 'EUR')).toEqual({ amountMinor: 1000, restMinor: 1413 });
    expect(readRepaidAmount('25', 2413, 'EUR')).toEqual({ amountMinor: 2500, restMinor: -87 });
    expect(readRepaidAmount('1500', 2000, 'JPY')).toEqual({ amountMinor: 1500, restMinor: 500 });
  });

  it('case vide, zéro ou illisible : rien à enregistrer, tout reste dû', () => {
    ['', '0', '0,00', 'dix', '-5', '1,234'].forEach((text) =>
      expect(readRepaidAmount(text, 2413, 'EUR')).toEqual({ amountMinor: null, restMinor: 2413 }),
    );
  });
});

describe('weroAvailable', () => {
  it('Wero ne sert qu’en euros', () => {
    expect(weroAvailable('EUR')).toBe(true);
    expect(weroAvailable('USD')).toBe(false);
  });
});
