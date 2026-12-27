import { boxAddress, openLetter, sealLetter } from './keyBoxes';
import { fixAge, openShares, readFix, shareEnd, shareLengths, worthSending, writeFix, type Fix } from './livePosition';

const PARIS = 'Europe/Paris';
const TRIP = { startDate: '2027-01-15', endDate: '2027-01-18' };
const at = (iso: string) => Date.parse(iso);
const fix = (over: Partial<Fix> = {}): Fix => ({ latitude: 45.757814, longitude: 4.832011, accuracy: 12, at: at('2027-01-16T10:00:00Z'), ...over });

describe('position', () => {
  it('se lit comme elle a été écrite, au mètre près', () => {
    expect(readFix(writeFix(fix({ accuracy: 12.6 }), fix().at + 9_000))).toEqual({ ...fix({ latitude: 45.75781, longitude: 4.83201, accuracy: 13 }), late: 9_000 });
    expect(readFix(writeFix(fix({ accuracy: null }), fix().at))?.accuracy).toBeNull();
  });
  it('refuse tout ce qui n’en est pas une', () => {
    for (const text of [null, '', '{}', '[1,2]', '[91,4,5,1,0]', '["45",4,5,1,0]', '[45,4,5,null,0]', '[45,4,5,-1,0]', '[45,4,5,1]', '[45,4,5,1,-2]', 'x'.repeat(300)]) expect(readFix(text)).toBeNull();
    expect(readFix('[45,4,-3,1,0]')?.accuracy).toBeNull();
  });
  it('a l’âge dit par le serveur, sauf si elle est bien plus vieille', () => {
    const now = at('2027-01-16T10:10:00Z');
    expect(fixAge({ at: now + 60_000, late: 0 }, 30, now)).toBe(30_000);
    expect(fixAge({ at: now - 120_000, late: 0 }, 30, now)).toBe(30_000);
    // Quatre minutes au départ, trente secondes sur le serveur.
    expect(fixAge({ at: now - 270_000, late: 240_000 }, 30, now)).toBe(270_000);
    // Une horloge en avance ne rajeunit rien ; une vieille position renvoyée comme neuve est démasquée.
    expect(fixAge({ at: now - 3_600_000, late: 0 }, 5, now)).toBe(3_600_000);
  });
});

describe('durées', () => {
  it('une heure ; la journée finit à quatre heures du matin', () => {
    const now = at('2027-01-16T17:00:00Z');
    expect(shareEnd('hour', now, TRIP, PARIS)).toBe(now + 3_600_000);
    expect(shareEnd('day', now, TRIP, PARIS)).toBe(at('2027-01-17T03:00:00Z'));
    // À une heure du matin, la soirée n’est pas finie.
    expect(shareEnd('day', at('2027-01-17T00:00:00Z'), TRIP, PARIS)).toBe(at('2027-01-17T03:00:00Z'));
    expect(shareEnd('day', at('2027-01-17T02:30:00Z'), TRIP, PARIS)).toBe(at('2027-01-17T03:30:00Z'));
  });
  it('tout le voyage : de la veille à l’avant-dernier jour', () => {
    expect(shareEnd('trip', at('2027-01-16T10:00:00Z'), TRIP, PARIS)).toBe(at('2027-01-19T03:00:00Z'));
    expect(shareLengths(at('2027-01-10T10:00:00Z'), TRIP, PARIS)).toEqual(['hour', 'day']);
    expect(shareLengths(at('2027-01-14T10:00:00Z'), TRIP, PARIS)).toEqual(['hour', 'day', 'trip']);
    expect(shareLengths(at('2027-01-18T10:00:00Z'), TRIP, PARIS)).toEqual(['hour', 'day']);
  });
  it('jamais plus de 31 jours', () => {
    const now = at('2027-01-16T10:00:00Z');
    expect(shareEnd('trip', now, { startDate: '2027-01-15', endDate: '2027-06-01' }, PARIS)).toBe(now + 31 * 86_400_000);
  });
});

describe('envois', () => {
  const now = at('2027-01-16T10:00:00Z');
  const last = (ago: number) => ({ fix: fix(), sentAt: now - ago });
  it('pas trop souvent, pas pour un tremblement, mais on redit que l’on est là', () => {
    const moved = fix({ latitude: 45.7588 });
    expect(worthSending(fix(), null, now)).toBe(true);
    expect(worthSending(moved, last(10_000), now)).toBe(false);
    expect(worthSending(moved, last(20_000), now)).toBe(true);
    expect(worthSending(fix({ latitude: 45.75785 }), last(20_000), now)).toBe(false);
    expect(worthSending(fix({ latitude: 45.7588, accuracy: 500 }), last(20_000), now)).toBe(false);
    expect(worthSending(fix(), last(61_000), now)).toBe(true);
    expect(worthSending(fix({ at: fix().at - 1 }), last(61_000), now)).toBe(false);
  });
  it('un partage fini, ou avec quelqu’un parti, ne compte plus', () => {
    const later = '2027-01-16T11:00:00Z';
    const shares = { t1: { lea: later, tom: '2027-01-16T09:00:00Z', max: later }, t2: { tom: '2027-01-16T09:00:00Z' } };
    expect(openShares(shares, () => ['me', 'lea', 'tom'], now)).toEqual({ t1: { lea: later } });
  });
});

describe('enveloppe', () => {
  const random = (count: number) => new Uint8Array(count).map(() => Math.floor(Math.random() * 256));
  const [trip, lea, tom] = [random(32), random(32), random(32)];
  const route = { tripId: 't', from: 'me', to: 'lea' };
  // Assez long pour ne jamais apparaître par hasard dans du texte chiffré (« ici » y tombait une fois sur mille).
  const secret = 'ici, devant la gare';
  const box = sealLetter(secret, trip, boxAddress(lea), route, random);
  it('ne s’ouvre qu’avec la clé personnelle du destinataire ET celle du voyage', () => {
    expect(openLetter(box, trip, lea, route)).toBe(secret);
    expect(openLetter(box, trip, tom, route)).toBeNull();
    expect(openLetter(box, random(32), lea, route)).toBeNull();
  });
  it('ne se fait pas passer pour celle d’un autre, ni d’un autre voyage', () => {
    expect(openLetter(box, trip, lea, { ...route, from: 'tom' })).toBeNull();
    expect(openLetter(box, trip, lea, { ...route, tripId: 'u' })).toBeNull();
    expect(box).not.toContain(secret);
  });
});
