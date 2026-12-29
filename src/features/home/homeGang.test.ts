import { STARTERS, writeAvatar } from '@/domain/avatar';
import type { Trip, User } from '@/domain/types';

import { homeGang } from './homeGang';

const stamp = { createdAt: 'x', updatedAt: 'x' };
const person = (id: string, starter: number | null, isSimulated = false): User => ({
  ...stamp,
  id,
  name: id,
  color: '#0A7E8C',
  isSimulated,
  avatar: starter === null ? null : writeAvatar(STARTERS[starter]!),
});
const trip = (...memberIds: string[]) => ({ ...stamp, id: memberIds.join(), memberIds }) as unknown as Trip;
const book = (...users: User[]) => Object.fromEntries(users.map((user) => [user.id, user]));
const ids = (users: readonly User[]) => users.map((user) => user.id);

describe('homeGang', () => {
  const me = person('moi', 0);
  const malik = person('malik', 1);
  const nora = person('nora', 2);
  const theo = person('théo', null);

  it("laisse les voyageurs des pochettes tant que personne n'a créé son avatar", () => {
    expect(homeGang(null, [], {})).toEqual([]);
    expect(homeGang(person('moi', null), [trip('moi', 'théo')], book(theo))).toEqual([]);
  });

  it('met mon avatar devant, même sans voyage', () => {
    expect(ids(homeGang(me, [], {}))).toEqual(['moi']);
    expect(ids(homeGang(me, [trip('malik', 'moi', 'nora')], book(me, malik, nora)))).toEqual(['moi', 'malik', 'nora']);
  });

  it("montre celui d'un ami même si je n'ai pas fait le mien, une seule fois par personne", () => {
    expect(ids(homeGang(person('moi', null), [trip('moi', 'théo', 'malik'), trip('moi', 'malik')], book(theo, malik)))).toEqual(['malik']);
  });

  it("garde quatre places, dans l'ordre des voyages", () => {
    const crowd = ['a', 'b', 'c', 'd', 'e'].map((id, index) => person(id, index));
    expect(ids(homeGang(me, [trip('a', 'b'), trip('c', 'd', 'e')], book(...crowd)))).toEqual(['moi', 'a', 'b', 'c']);
  });

  it("ne fait monter les personnages de l'exemple qu'avec quelqu'un de vrai, et derrière lui", () => {
    const lea = person('léa', 3, true);
    expect(homeGang(person('moi', null), [trip('moi', 'léa')], book(lea))).toEqual([]);
    expect(ids(homeGang(person('moi', null), [trip('moi', 'léa'), trip('moi', 'malik')], book(lea, malik)))).toEqual(['malik', 'léa']);
  });

  it('ignore une recette illisible ou une personne inconnue', () => {
    expect(homeGang({ ...me, avatar: 'n’importe quoi' }, [trip('moi', 'inconnu')], {})).toEqual([]);
  });
});
