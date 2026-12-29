import type { Journey } from '@/domain/journey';
import type { Ride, SharedJourney } from '@/domain/onTheWay';
import type { ID, User } from '@/domain/types';
import type { AvatarStackUser } from '@/ui';

import { rideNames } from './journeyDisplay';

/** Un véhicule sur la carte 3D, et ceux qui sont dedans. */
export interface StageRide {
  id: ID;
  journey: Journey;
  /** « Léa et vous ». */
  names: string;
  people: readonly AvatarStackUser[];
  color: string;
  /** Mon trajet, si je suis dans ce véhicule : moi seul peux en changer. */
  mine: Pick<SharedJourney, 'id' | 'journey'> | null;
  /** Les messages du chat qui le montrent : toucher l'un d'eux ouvre ce véhicule. */
  messageIds: readonly ID[];
}

/** Les mêmes trajets, montrés pareil : la carte n'a rien à refaire. */
export function sameStage(a: readonly StageRide[], b: readonly StageRide[]): boolean {
  const same = (one: StageRide, other: StageRide) =>
    one.id === other.id &&
    one.journey === other.journey &&
    one.names === other.names &&
    one.color === other.color &&
    one.mine?.id === other.mine?.id &&
    one.mine?.journey === other.mine?.journey &&
    one.messageIds.join() === other.messageIds.join() &&
    one.people.every(({ id, name, color, avatar }, i) => other.people[i]?.id === id && other.people[i].name === name && other.people[i].color === color && other.people[i].avatar === avatar);
  return a.length === b.length && a.every((one, i) => same(one, b[i]));
}

export function stageRides(rides: readonly Ride[], usersById: Record<ID, User>, me: User): StageRide[] {
  return rides.map(({ lead, people }) => {
    const users = people.flatMap(({ userId }) => (usersById[userId] ? [usersById[userId]] : []));
    return {
      id: lead.id,
      journey: lead.journey,
      names: rideNames(people, usersById, me.id),
      people: users.map(({ id, name, color, avatar }) => ({ id, name, color, avatar })),
      color: (usersById[lead.userId] ?? me).color,
      mine: people.find(({ userId }) => userId === me.id) ?? null,
      messageIds: people.map(({ id }) => id),
    };
  });
}
