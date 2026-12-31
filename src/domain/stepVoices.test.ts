import { attendeesOf, isAttending, matchingSubgroup } from './subgroups';
import {
  answerOf,
  authoredTimes,
  believable,
  canAnswer,
  canReschedule,
  lastMove,
  markPrints,
  marksOf,
  mergeVoices,
  movedTo,
  traceOf,
  withAnswer,
  withMove,
  withoutSameHours,
  withVoices,
} from './stepVoices';
import { makeEvent, makeTrip } from './testing';
import type { ID, PlanEvent, Subgroup, Trip } from './types';

const trip = makeTrip({ memberIds: ['lea', 'bruno', 'chloe', 'david'], createdBy: 'lea' });
const at = (day: number, hour: number, minute = 0) => new Date(Date.UTC(2027, 4, day, hour, minute)).toISOString();
const clock = (day: number, hour: number, minute = 0) => new Date(at(day, hour, minute));
/** Le lendemain de tout ce qui se dit ici. */
const LATER = clock(11, 12);

/** Le dîner de Léa, samedi 15 mai à 20 h, montré au gang. */
const dinner = (overrides: Partial<PlanEvent> = {}): PlanEvent =>
  makeEvent({
    id: 'dinner', type: 'activity', title: 'Dîner', ownerId: 'lea', visibility: 'group', startTimezone: 'UTC',
    startsAt: at(15, 20), endsAt: at(15, 22), endTimezone: 'UTC', createdAt: at(1, 9), ...overrides,
  });

const said = (event: PlanEvent, who: ID, going: boolean, now = clock(10, 9), group: Trip = trip) => withVoices(event, withAnswer(event, who, going, now), group, now);
const moved = (event: PlanEvent, who: ID, startsAt: string, now = clock(10, 9), group: Trip = trip) => withVoices(event, withMove(event, who, startsAt, now), group, now);

describe('« J’y vais », « Je n’y vais pas »', () => {
  it('chacun répond pour soi : sa réponse passe avant la liste de l’auteur', () => {
    const list = dinner({ attendeeMode: 'people', attendeeIds: ['lea', 'bruno'] });
    expect(attendeesOf(list, trip, [])).toEqual(['lea', 'bruno']);
    const answered = said(said(list, 'bruno', false), 'chloe', true);
    expect(attendeesOf(answered, trip, [])).toEqual(['lea', 'chloe']);
    expect(answerOf(answered, 'bruno')).toBe(false);
    expect(answerOf(answered, 'david')).toBeNull();
    // Il change d'avis.
    expect(isAttending(said(answered, 'bruno', true, clock(10, 10)), 'bruno', trip, [])).toBe(true);
  });

  it('l’auteur aussi peut ne pas y aller ; alors, peut-être plus personne', () => {
    const alone = dinner({ visibility: 'custom', sharedWith: ['bruno'], attendeeMode: 'people', attendeeIds: ['lea'] });
    expect(attendeesOf(said(alone, 'lea', false), trip, [])).toEqual([]);
    expect(matchingSubgroup(said(alone, 'lea', false), trip, [])).toBeNull();
  });

  it('étape privée : ni réponse, ni trace d’une ancienne', () => {
    const shared = said(dinner(), 'lea', false);
    const hidden = { ...shared, visibility: 'private' as const };
    expect(attendeesOf(hidden, trip, [])).toEqual(['lea']);
    expect(canAnswer(hidden, 'lea', trip)).toBe(false);
    expect(marksOf([hidden], 'lea', trip, clock(10, 9))).toEqual([]);
  });

  it('qui ne voit pas l’étape, ou n’est pas du voyage, ne compte pas', () => {
    const some = dinner({ visibility: 'custom', sharedWith: ['bruno'] });
    const answered = said(said(some, 'chloe', true), 'inconnu', true);
    expect(attendeesOf(answered, trip, [])).toEqual(['lea', 'bruno']);
    expect(canAnswer(some, 'chloe', trip)).toBe(false);
    // Une personne prévue, sans l'app, n'est pas un participant.
    const guests = { ...trip, plannedGuests: [{ id: 'theo', name: 'Théo' }] };
    expect(canAnswer(dinner(), 'theo', guests)).toBe(false);
    expect(attendeesOf(said(dinner(), 'theo', true), guests, [])).not.toContain('theo');
  });

  it('parti du voyage : sa réponse s’en va avec lui, et revient s’il revient', () => {
    const answered = said(dinner({ attendeeMode: 'people', attendeeIds: ['lea'] }), 'bruno', true);
    expect(attendeesOf(answered, { memberIds: ['lea', 'chloe'] }, [])).toEqual(['lea']);
    expect(attendeesOf(answered, trip, [])).toEqual(['lea', 'bruno']);
  });

  it('la pastille d’un sous-groupe ne reste pas si l’un de ses membres n’y va pas', () => {
    const boys: Subgroup = { id: 'boys', createdAt: 'x', updatedAt: 'x', tripId: trip.id, name: 'Les garçons', memberIds: ['bruno', 'david'], color: 'coral', createdBy: 'lea' };
    const match = dinner({ attendeeMode: 'subgroup', attendeeSubgroupId: 'boys', attendeeIds: ['bruno', 'david'] });
    expect(matchingSubgroup(match, trip, [boys])).toBe(boys);
    expect(matchingSubgroup(said(match, 'bruno', false), trip, [boys])).toBeNull();
    expect(matchingSubgroup(said(match, 'bruno', true), trip, [boys])).toBe(boys);
  });
});

describe('qui peut changer l’heure', () => {
  it('tout le gang, pour une étape partagée qu’il voit', () => {
    expect(['lea', 'bruno', 'chloe'].map((id) => canReschedule(dinner(), id, trip))).toEqual([true, true, true]);
    expect(canReschedule(dinner({ visibility: 'custom', sharedWith: ['bruno'] }), 'chloe', trip)).toBe(false);
    expect(canReschedule(dinner({ visibility: 'private' }), 'bruno', trip)).toBe(false);
    expect(canReschedule(dinner(), 'inconnu', trip)).toBe(false);
  });

  it('pas l’horaire d’un billet, ni « chez soi »', () => {
    expect(canReschedule(dinner({ type: 'train', ticketId: 'billet' }), 'bruno', trip)).toBe(false);
    expect(canReschedule(dinner({ type: 'lodging', ticketId: 'billet' }), 'bruno', trip)).toBe(true);
    const home = dinner({ type: 'lodging', reminders: [] });
    expect(canReschedule(home, 'bruno', trip)).toBe(false);
    expect(canReschedule(home, 'lea', trip)).toBe(true);
  });
});

describe('l’heure montrée', () => {
  it('change pour tout le monde, la fin suit ; celle de l’auteur reste connue', () => {
    const later = moved(dinner(), 'bruno', at(15, 21));
    expect(later).toMatchObject({ startsAt: at(15, 21), endsAt: at(15, 23), movedBy: 'bruno', movedFrom: at(15, 20) });
    expect(authoredTimes(later)).toMatchObject({ startsAt: at(15, 20), endsAt: at(15, 22), movedAt: null });
    expect(lastMove(later, 'chloe')).toEqual({ by: 'bruno', at: at(10, 9), from: at(15, 20) });
    // On ne m'annonce pas ce que j'ai fait moi-même.
    expect(lastMove(later, 'bruno')).toBeNull();
  });

  it('deux changements croisés : le dernier gagne, le même sur tous les téléphones', () => {
    const bruno = moved(dinner(), 'bruno', at(15, 21), clock(10, 9));
    const chloe = moved(dinner(), 'chloe', at(15, 19), clock(10, 9, 5));
    const onLea = withVoices(dinner(), mergeVoices(bruno.voices, chloe.voices, LATER), trip, LATER);
    const onDavid = withVoices(dinner(), mergeVoices(chloe.voices, bruno.voices, LATER), trip, LATER);
    expect(onLea).toMatchObject({ startsAt: at(15, 19), movedBy: 'chloe' });
    expect(onDavid).toEqual(onLea);
    // À la même seconde : toujours la même personne.
    const tie = moved(dinner(), 'chloe', at(15, 18), clock(10, 9));
    expect(withVoices(dinner(), mergeVoices(tie.voices, bruno.voices, LATER), trip, LATER).movedBy).toBe('chloe');
    expect(withVoices(dinner(), mergeVoices(bruno.voices, tie.voices, LATER), trip, LATER).movedBy).toBe('chloe');
  });

  it('l’auteur change l’heure ensuite : la sienne compte, même faite avec une ancienne version de l’app', () => {
    const { voices } = moved(dinner(), 'bruno', at(15, 21));
    const dated = dinner({ startsAt: at(16, 20), endsAt: at(16, 22), movedBy: 'lea', movedAt: at(10, 12), movedFrom: at(15, 20) });
    expect(withVoices(dated, voices, trip, LATER)).toMatchObject({ startsAt: at(16, 20), movedBy: 'lea' });
    // L'ancienne version ne date pas son changement : son horaire n'est plus celui que Bruno avait décalé.
    const undated = dinner({ startsAt: at(16, 20), endsAt: at(16, 22) });
    expect(withVoices(undated, voices, trip, LATER)).toMatchObject({ startsAt: at(16, 20) });
    // Elle n'a changé que le titre : le changement de Bruno reste.
    expect(withVoices(dinner({ title: 'Dîner au port' }), voices, trip, LATER)).toMatchObject({ title: 'Dîner au port', startsAt: at(15, 21) });
  });

  it('un changement par-dessus celui d’un autre compte aussi, même si l’auteur n’a rien repris', () => {
    const first = moved(dinner(), 'bruno', at(15, 21), clock(10, 9));
    const second = moved(first, 'chloe', at(15, 19), clock(10, 11));
    expect(second).toMatchObject({ startsAt: at(15, 19), movedBy: 'chloe', movedFrom: at(15, 21) });
    // Un téléphone qui n'a encore que l'étape de l'auteur et la carte de Chloé montre la même heure.
    expect(withVoices(dinner(), { chloe: second.voices!.chloe }, trip, LATER).startsAt).toBe(at(15, 19));
  });

  it('une montre en retard ne fait pas perdre le changement', () => {
    const first = moved(dinner(), 'bruno', at(15, 21), clock(10, 9));
    const late = moved(first, 'chloe', at(15, 19), clock(10, 6));
    expect(late).toMatchObject({ startsAt: at(15, 19), movedBy: 'chloe' });
    expect(late.movedAt! > first.movedAt!).toBe(true);
  });

  it('daté de l’an 2099 (montre fausse, ou carte fabriquée) : ne compte pas, et n’empêche personne de décaler l’étape', () => {
    const far = '2099-12-31T23:59:59.999Z';
    const forged = { chloe: { move: { startsAt: at(15, 3), base: at(15, 20), from: at(15, 20), at: far }, answer: { going: true, at: far } } };
    expect(believable(forged.chloe, LATER)).toEqual({});
    expect(mergeVoices(forged, forged, LATER)).toEqual({});
    // Déjà rangé ici par une montre fausse : le prochain changement a la bonne date, et gagne.
    const stuck = { ...dinner(), voices: forged };
    const freed = moved(stuck, 'bruno', at(15, 21), LATER);
    expect(freed.voices!.bruno.move!.at).toBe(at(11, 12));
    expect(withVoices(dinner(), mergeVoices(stuck.voices, freed.voices, LATER), trip, LATER)).toMatchObject({ startsAt: at(15, 21), movedBy: 'bruno' });
    expect(withAnswer(stuck, 'chloe', false, LATER).chloe.answer).toEqual({ going: false, at: at(11, 12) });
    // La montre de l'auteur aussi : son horaire reste celui que l'on décale.
    const byLea = dinner({ movedBy: 'lea', movedAt: far, movedFrom: at(15, 18) });
    expect(moved(byLea, 'bruno', at(15, 21), LATER)).toMatchObject({ startsAt: at(15, 21), movedBy: 'bruno', movedAt: at(11, 12) });
  });

  it('parti du voyage, étape redevenue privée, ou qu’on ne voit plus : le changement ne compte plus', () => {
    const { voices } = moved(dinner(), 'bruno', at(15, 21));
    expect(withVoices(dinner(), voices, { memberIds: ['lea', 'chloe'] }, LATER).startsAt).toBe(at(15, 20));
    expect(withVoices(dinner({ visibility: 'private' }), voices, trip, LATER).startsAt).toBe(at(15, 20));
    expect(withVoices(dinner({ visibility: 'custom', sharedWith: ['chloe'] }), voices, trip, LATER).startsAt).toBe(at(15, 20));
  });

  it('se corriger ne fait qu’un changement ; revenir à l’heure d’avant n’en annonce aucun', () => {
    const wrong = moved(dinner(), 'bruno', at(15, 9), clock(10, 9));
    const right = moved(wrong, 'bruno', at(15, 21), clock(10, 9, 2));
    expect(right).toMatchObject({ startsAt: at(15, 21), movedFrom: at(15, 20) });
    expect(lastMove(moved(right, 'bruno', at(15, 20), clock(10, 9, 4)), 'chloe')).toBeNull();
  });

  it('on n’en savait que le jour : l’heure arrive sans en inventer une pour la fin', () => {
    const nights = dinner({ type: 'lodging', ticketId: 'billet', startsAt: at(12, 0), endsAt: at(15, 0) });
    expect(movedTo(nights, at(12, 16))).toEqual({ startsAt: at(12, 16), endsAt: at(15, 0) });
    expect(movedTo(nights, at(13, 0))).toEqual({ startsAt: at(13, 0), endsAt: at(16, 0) });
    const visit = dinner({ startsAt: at(15, 0), endsAt: at(15, 18) });
    expect(movedTo(visit, at(15, 10))).toEqual({ startsAt: at(15, 10), endsAt: at(15, 18) });
    expect(movedTo(visit, at(15, 19))).toEqual({ startsAt: at(15, 19), endsAt: null });
    expect(movedTo(dinner({ endsAt: null }), at(15, 21)).endsAt).toBeNull();
  });
});

describe('ce qu’on en retient', () => {
  it('rien à annoncer d’une étape privée, ni d’une étape corrigée juste après l’avoir écrite', () => {
    expect(traceOf(dinner({ visibility: 'private' }), 'lea', clock(10, 9)).movedFrom).toBeNull();
    expect(traceOf(dinner(), 'lea', clock(1, 9, 5)).movedFrom).toBeNull();
    expect(traceOf(dinner(), 'lea', clock(10, 9))).toEqual({ movedBy: 'lea', movedAt: at(10, 9), movedFrom: at(15, 20) });
    expect(lastMove(dinner({ movedBy: 'lea', movedAt: at(10, 9), movedFrom: null }), 'bruno')).toBeNull();
  });

  it('un formulaire resté ouvert ne remet l’ancienne heure que si l’auteur y a touché', () => {
    const [opened, input] = [dinner(), { title: 'Dîner au port', startsAt: at(15, 20), endsAt: at(15, 22) }];
    expect(withoutSameHours(input, opened)).toEqual({ title: 'Dîner au port' });
    expect(withoutSameHours({ ...input, endsAt: null }, opened)).toEqual({ ...input, endsAt: null });
    expect(withoutSameHours({ ...input, startsAt: at(15, 19) }, opened)).toMatchObject({ startsAt: at(15, 19) });
  });

  it('pour chacun, le plus récent ; une vieille carte ne ramène pas en arrière', () => {
    const old = said(dinner(), 'bruno', true, clock(10, 9)).voices!;
    const recent = said(dinner(), 'bruno', false, clock(10, 10)).voices!;
    expect(mergeVoices(recent, old, LATER).bruno.answer?.going).toBe(false);
    expect(mergeVoices(old, recent, LATER).bruno.answer?.going).toBe(false);
    expect(mergeVoices(recent, undefined, LATER)).toEqual(recent);
    const both = mergeVoices(old, moved(dinner(), 'bruno', at(15, 21)).voices, LATER);
    expect(both.bruno).toMatchObject({ answer: { going: true }, move: { startsAt: at(15, 21) } });
  });

  it('à dire au gang : l’étape la plus proche d’abord, et pas un changement que l’auteur a repris', () => {
    const now = clock(14, 12);
    const step = (id: string, day: number) => said(dinner({ id, startsAt: at(day, 20), endsAt: null }), 'bruno', true);
    const marks = marksOf([step('hier', 12), step('loin', 20), step('proche', 15), step('avant', 5)], 'bruno', trip, now);
    expect(marks.map((mark) => mark.eventId)).toEqual(['proche', 'loin', 'hier', 'avant']);
    const pending = moved(dinner(), 'bruno', at(15, 21));
    expect(marksOf([pending], 'bruno', trip, now)[0].voice.move?.startsAt).toBe(at(15, 21));
    const taken = { ...pending, authored: undefined };
    expect(marksOf([taken], 'bruno', trip, now)).toEqual([]);
    expect(markPrints(marks[0])).toEqual([`proche|vient|${at(10, 9)}`]);
    expect(markPrints(marksOf([pending], 'bruno', trip, now)[0])).toEqual([`dinner|heure|${at(10, 9)}`]);
  });
});
