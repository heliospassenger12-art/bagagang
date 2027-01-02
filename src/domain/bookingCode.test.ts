import { isBookingCode } from './bookingCode';

describe('numéro de dossier à masquer', () => {
  it.each(['QX7R2M', 'abcdef', 'ABC123', 'HMXK2T9Q8P', '4012.338.921', 'R-1', '123456789', 'Dossier QX7R2M', 'AF1234 QX7R2M'])('« %s » est masqué', (reference) => {
    expect(isBookingCode(reference)).toBe(true);
  });

  it.each(['AF 1234', 'af1234', 'U2 4567', '9W 12', 'Vol AF 1234', 'TGV 6123', 'TGV INOUI 6123', '6123', 'Eurostar 9031', 'FR 9642'])('« %s » (vol ou train) reste visible', (reference) => {
    expect(isBookingCode(reference)).toBe(false);
  });

  it('rien d’écrit : rien à masquer', () => {
    expect(isBookingCode('  ')).toBe(false);
  });
});
