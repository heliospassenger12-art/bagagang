import { normalizePlannedGuests, plannedGuestsOf, tripHeadcount } from './plannedGuests';

describe('personnes prévues', () => {
  let n = 0;
  const makeId = () => `g${++n}`;

  it('nettoie la saisie : espaces, vides, doublons (casse ignorée), noms trop longs', () => {
    const guests = normalizePlannedGuests(['  Léa ', '', 'léa', 'Malik   Ben', 'x'.repeat(60)], [], makeId);
    expect(guests.map((guest) => guest.name)).toEqual(['Léa', 'Malik Ben', 'x'.repeat(40)]);
  });

  it('un nom déjà prévu garde sa place (même identifiant)', () => {
    const before = [{ id: 'keep', name: 'Zoé' }];
    const after = normalizePlannedGuests(['Sam', 'zoé'], before, makeId);
    expect(after.find((guest) => guest.name === 'zoé')?.id).toBe('keep');
  });

  it('compte participants + personnes prévues, en ignorant une valeur abîmée', () => {
    expect(tripHeadcount({ memberIds: ['a', 'b'], plannedGuests: [{ id: 'g', name: 'Léa' }] })).toBe(3);
    expect(tripHeadcount({ memberIds: ['a'] })).toBe(1);
    expect(plannedGuestsOf({ plannedGuests: [{ id: 'g', name: ' ' }, null as never] })).toEqual([]);
  });
});
