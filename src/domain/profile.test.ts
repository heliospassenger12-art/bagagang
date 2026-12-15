import { interestsOf, profilesForViewer, groupAgreement } from './interests';
import {
  checkEmail,
  cleanLastName,
  defaultTripCurrency,
  fullNameOf,
  isFromProfile,
  knownCurrency,
  profileInputOf,
  validateProfile,
  withProfileThemes,
  type ProfileInput,
} from './profile';
import { makeTrip } from './testing';
import type { TripInterests } from './types';

const base: ProfileInput = { name: 'Camille', lastName: '', homeCurrency: null, phone: '', email: '' };

describe('cleanLastName / fullNameOf', () => {
  it('nettoie les espaces, vide = null', () => {
    expect(cleanLastName('  Martin   Durand ')).toBe('Martin Durand');
    expect(cleanLastName('   ')).toBeNull();
    expect(cleanLastName(null)).toBeNull();
    expect(cleanLastName('x'.repeat(60))).toHaveLength(40);
  });
  it('prénom + nom, ou prénom seul', () => {
    expect(fullNameOf({ name: 'Camille', lastName: 'Martin' })).toBe('Camille Martin');
    expect(fullNameOf({ name: 'Camille', lastName: null })).toBe('Camille');
  });
});

describe('checkEmail', () => {
  it('accepte une adresse et la met en minuscules sans espace', () => {
    expect(checkEmail(' Camille.Martin@Exemple.FR ')).toEqual({ ok: true, email: 'camille.martin@exemple.fr' });
  });
  it('refuse vide, mal écrite ou trop longue', () => {
    expect(checkEmail('')).toEqual({ ok: false, problem: 'empty' });
    expect(checkEmail('camille@')).toEqual({ ok: false, problem: 'format' });
    expect(checkEmail('camille.exemple.fr')).toEqual({ ok: false, problem: 'format' });
    expect(checkEmail('a@b.c')).toEqual({ ok: false, problem: 'format' });
    expect(checkEmail(`${'a'.repeat(250)}@b.fr`)).toEqual({ ok: false, problem: 'too-long' });
  });
});

describe('devise', () => {
  it('ne garde que les devises connues de l’app', () => {
    expect(knownCurrency(' chf ')).toBe('CHF');
    expect(knownCurrency('XYZ')).toBeNull();
    expect(knownCurrency(null)).toBeNull();
  });
  it('nouveau voyage : fiche, sinon téléphone, sinon euro', () => {
    expect(defaultTripCurrency({ homeCurrency: 'GBP' }, 'CHF')).toBe('GBP');
    expect(defaultTripCurrency(null, 'chf')).toBe('CHF');
    expect(defaultTripCurrency({ homeCurrency: null }, 'XYZ')).toBe('EUR');
    expect(defaultTripCurrency(undefined)).toBe('EUR');
  });
});

describe('profileInputOf', () => {
  it('reprend la fiche ; numéro lisible, revalidable tel quel', () => {
    const input = profileInputOf({ name: 'Camille', lastName: null, phone: '+33612345678', email: 'c@exemple.fr' }, { homeCurrency: 'CHF' });
    expect(input).toMatchObject({ lastName: '', homeCurrency: 'CHF', email: 'c@exemple.fr' });
    expect(input.phone).not.toBe('+33612345678');
    expect(validateProfile(input)).toEqual({});
    expect(profileInputOf({ name: 'C' }, null, 'gbp').homeCurrency).toBe('GBP');
  });
});

describe('validateProfile', () => {
  it('seul le prénom est obligatoire', () => {
    expect(validateProfile(base)).toEqual({});
    expect(validateProfile({ ...base, name: '  ' })).toEqual({ name: 'empty' });
  });
  it('vérifie numéro, e-mail et devise s’ils sont remplis', () => {
    expect(validateProfile({ ...base, phone: '12', email: 'x@', homeCurrency: 'XYZ' })).toEqual({
      phone: 'too-short',
      email: 'format',
      homeCurrency: 'unknown',
    });
    expect(validateProfile({ ...base, phone: '06 12 34 56 78', email: 'c@exemple.fr', homeCurrency: 'EUR' })).toEqual({});
  });
});

describe('withProfileThemes : goûts de la fiche dans un voyage', () => {
  const trip = makeTrip({ id: 't1', memberIds: ['me', 'lea'] });
  const leaRow: TripInterests = {
    id: 'r-lea', createdAt: 'x', updatedAt: 'x', tripId: 't1', themes: ['art'], wishes: [], ownerId: 'lea',
    visibility: 'group', sharedWith: [],
  };

  it('sans réglage pour ce voyage : ligne provisoire PRIVÉE avec les goûts de la fiche', () => {
    const rows = withProfileThemes([leaRow], 't1', 'me', { themes: ['museums', 'museums', 'nope' as never] }, 'now');
    const mine = interestsOf(rows, 't1', 'me');
    expect(mine?.themes).toEqual(['museums']);
    expect(mine?.visibility).toBe('private');
    expect(isFromProfile(mine)).toBe(true);
    // Elle sert à SES suggestions…
    expect(profilesForViewer(rows, trip, 'me').map((p) => p.userId)).toEqual(['me', 'lea']);
    // … jamais à celles de Léa, ni à l'accord du groupe.
    expect(profilesForViewer(rows, trip, 'lea').map((p) => p.userId)).toEqual(['lea']);
    expect(groupAgreement(rows, trip, 'lea').contributors).toEqual(['lea']);
  });

  it('dès que la personne a réglé ce voyage, la fiche n’est plus lue', () => {
    const own: TripInterests = { ...leaRow, id: 'r-me', ownerId: 'me', themes: ['beaches'], visibility: 'private' };
    const rows = withProfileThemes([leaRow, own], 't1', 'me', { themes: ['museums'] }, 'now');
    expect(interestsOf(rows, 't1', 'me')?.themes).toEqual(['beaches']);
    expect(rows).toHaveLength(2);
  });

  it('fiche sans goûts : rien n’est ajouté', () => {
    expect(withProfileThemes([leaRow], 't1', 'me', { themes: [] }, 'now')).toHaveLength(1);
    expect(withProfileThemes([leaRow], 't1', 'me', undefined, 'now')).toHaveLength(1);
  });
});
