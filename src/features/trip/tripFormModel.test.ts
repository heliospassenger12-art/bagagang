import type { Trip, User } from '@/domain/types';

import {
  addParticipant,
  autoTripName,
  defaultTripValues,
  hasErrors,
  removeParticipant,
  sameName,
  splitNames,
  suggestedTravelers,
  tripToStartValues,
  tripToValues,
  validateTripForm,
  type TripFormValues,
  endAfterStart,
} from './tripFormModel';

function user(id: string, name: string, isSimulated: boolean, createdAt = '2026-01-01T00:00:00.000Z'): User {
  return { id, name, color: '#0A7E8C', isSimulated, createdAt, updatedAt: createdAt };
}

const me = user('me', 'Camille', false);
const lea = user('lea', 'Léa', true, '2026-01-02T00:00:00.000Z');
const malik = user('malik', 'Malik', true, '2026-01-03T00:00:00.000Z');

function valid(overrides: Partial<TripFormValues> = {}): TripFormValues {
  return { ...defaultTripValues(me, [me, lea]), name: 'Rome', destination: 'Italie', startDate: '2027-05-12', endDate: '2027-05-15', ...overrides };
}

describe('valeurs de départ', () => {
  it('propose l’utilisateur courant et les trois voyageurs simulés, en réutilisant ceux qui existent', () => {
    const values = defaultTripValues(me, [me, lea]);
    expect(values.participants.map((draft) => draft.name)).toEqual(['Camille', 'Léa', 'Malik', 'Chloé']);
    expect(values.participants.map((draft) => draft.userId)).toEqual(['me', 'lea', null, null]);
    expect(new Set(values.participants.map((draft) => draft.key)).size).toBe(4);
    expect(values.baseCurrency).toBe('EUR');
    expect(values.timezone.length).toBeGreaterThan(0);
  });

  it('connecté à un compte : aucun voyageur simulé, le voyage reste partageable', () => {
    const values = defaultTripValues(me, [me, lea], 'EUR', false);
    expect(values.participants.map((draft) => draft.name)).toEqual(['Camille']);
  });

  it('ne propose jamais un voyageur simulé qui porte le prénom d’un vrai utilisateur', () => {
    // La propriétaire du téléphone s'appelle Léa : la voyageuse simulée prend un prénom de rechange.
    const owner = user('owner', 'Léa', false);
    expect(defaultTripValues(owner, [owner]).participants.map((draft) => draft.name)).toEqual([
      'Léa',
      'Nora',
      'Malik',
      'Chloé',
    ]);
    // Même chose quand elle crée le voyage « en tant que » Malik, et sans accent sur son prénom.
    const chloe = user('owner', 'chloe', false);
    const simMalik = user('malik', 'Malik', true);
    expect(defaultTripValues(simMalik, [chloe, simMalik]).participants.map((draft) => draft.name)).toEqual([
      'Malik',
      'chloe',
      'Léa',
      'Nora',
    ]);
  });

  it('un ami connu par un autre voyage n’est jamais ajouté en silence', () => {
    const bob = user('bob', 'Bob', false);
    expect(defaultTripValues(me, [me, bob], 'EUR', false).participants.map((draft) => draft.userId)).toEqual(['me']);
  });

  it('reprend un voyage existant', () => {
    const values = tripToValues(
      {
        id: 't',
        createdAt: 'x',
        updatedAt: 'x',
        name: 'Rome',
        destination: 'Italie',
        startDate: '2027-05-12',
        endDate: '2027-05-15',
        type: 'city',
        coverKey: 'food',
        baseCurrency: 'USD',
        timezone: 'Europe/Rome',
        memberIds: ['me', 'lea'],
        createdBy: 'me',
      },
      [me, lea],
    );
    expect(values).toMatchObject({ name: 'Rome', coverKey: 'food', baseCurrency: 'USD', startDate: '2027-05-12' });
    expect(values.participants).toEqual([
      { key: 'me', userId: 'me', name: 'Camille' },
      { key: 'lea', userId: 'lea', name: 'Léa' },
    ]);
  });
});

describe('vérification du formulaire', () => {
  it('accepte un formulaire complet', () => {
    expect(validateTripForm(valid())).toEqual({});
    expect(hasErrors(validateTripForm(valid({ endDate: '2027-05-12' })))).toBe(false);
  });

  it('signale chaque champ manquant avec son message', () => {
    expect(validateTripForm(valid({ name: '  ', destination: '', startDate: null, endDate: null }))).toEqual({
      name: 'trip.form.errors.name',
      destination: 'trip.form.errors.destination',
      startDate: 'trip.form.errors.startDate',
      endDate: 'trip.form.errors.endDate',
    });
  });

  it('refuse une fin avant le début', () => {
    expect(validateTripForm(valid({ endDate: '2027-05-11' }))).toEqual({ endDate: 'trip.form.errors.endBeforeStart' });
  });
});

describe('participants', () => {
  const start = defaultTripValues(me, [me, lea, malik]).participants;

  it('compare les prénoms sans accents ni majuscules', () => {
    expect(sameName(' LEA ', 'Léa')).toBe(true);
    expect(sameName('Léa', 'Léo')).toBe(false);
  });

  it('ajoute un nouveau voyageur, refuse le vide et les doublons', () => {
    const added = addParticipant(start, '  Inès  ', [me, lea, malik]);
    expect(added).toMatchObject({ ok: true });
    if (added.ok) expect(added.participants.at(-1)).toEqual({ key: 'new:Inès', userId: null, name: 'Inès' });
    expect(addParticipant(start, '   ', [])).toEqual({ ok: false, reason: 'empty' });
    expect(addParticipant(start, 'lea', [])).toEqual({ ok: false, reason: 'duplicate' });
    expect(addParticipant(start, 'camille', [])).toEqual({ ok: false, reason: 'duplicate' });
  });

  it('réutilise un voyageur simulé connu quand on le remet dans le voyage', () => {
    const without = removeParticipant(start, 'lea', ['me']);
    expect(without.map((draft) => draft.name)).toEqual(['Camille', 'Malik', 'Chloé']);
    expect(suggestedTravelers(without, [me, lea, malik]).map((known) => known.name)).toEqual(['Léa']);
    const again = addParticipant(without, 'léa', [me, lea, malik]);
    expect(again.ok && again.participants.at(-1)).toEqual({ key: 'lea', userId: 'lea', name: 'Léa' });
  });

  it('ne retire jamais un participant verrouillé', () => {
    expect(removeParticipant(start, 'me', ['me'])).toHaveLength(start.length);
    expect(removeParticipant(start, 'new:Chloé', ['me']).map((draft) => draft.name)).toEqual(['Camille', 'Léa', 'Malik']);
  });
});

describe('fin du voyage proposée', () => {
  it('le lendemain du début, tant que la personne n’a pas choisi de fin', () => {
    expect(endAfterStart('2027-01-03', null, false)).toBe('2027-01-04');
    expect(endAfterStart('2027-01-31', '2027-01-04', false)).toBe('2027-02-01');
  });
  it('garde la fin choisie, sauf si elle tombe avant le nouveau début', () => {
    expect(endAfterStart('2027-01-03', '2027-01-10', true)).toBe('2027-01-10');
    expect(endAfterStart('2027-01-03', '2027-01-03', true)).toBe('2027-01-03');
    expect(endAfterStart('2027-01-12', '2027-01-10', true)).toBe('2027-01-13');
  });
});

describe('création en trois questions', () => {
  const trip = {
    id: 'essai',
    name: 'Essai → Porto',
    destination: 'Essai (2 nuits) → Porto',
    startDate: '2027-05-12',
    endDate: '2027-05-15',
    type: 'ski',
    coverKey: 'ski',
    baseCurrency: 'EUR',
    timezone: 'Europe/Lisbon',
  } as unknown as Trip;

  it('revenir à « Où et quand ? » : le nom et le type donnés d’office suivront la nouvelle destination', () => {
    expect(autoTripName(trip.destination)).toBe('Essai → Porto');
    expect(tripToStartValues(trip, [me])).toMatchObject({ name: '', type: 'city', coverKey: 'city', destination: trip.destination, startDate: '2027-05-12' });
  });

  it('un nom choisi par la personne est gardé', () => {
    expect(tripToStartValues({ ...trip, name: 'Essai entre amis' }, [me]).name).toBe('Essai entre amis');
  });

  it('plusieurs prénoms d’un coup', () => {
    expect(splitNames(' Essai Léa, Essai  Malik;\nEssai Zoé , ')).toEqual(['Essai Léa', 'Essai Malik', 'Essai Zoé']);
    expect(splitNames('  ')).toEqual([]);
  });
});
