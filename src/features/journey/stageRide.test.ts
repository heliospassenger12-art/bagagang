import type { Journey } from '@/domain/journey';
import type { SharedJourney } from '@/domain/onTheWay';
import type { JourneyAttachment, User } from '@/domain/types';

import { meetPlaceUrl } from './meetPlace';
import { sameStage, stageRides } from './stageRide';

const user = (id: string, name: string, color: string): User => ({ id, createdAt: 'x', updatedAt: 'x', name, color, isSimulated: false });
const me = user('me', 'Alice', '#111111');
const lea = user('lea', 'Léa', '#222222');
const usersById = { me, lea };

const journey: Journey = {
  vehicle: 'plane',
  from: { name: 'Ajaccio', latitude: 41.92, longitude: 8.8, timezone: 'Europe/Paris' },
  to: { name: 'Luxembourg', latitude: 49.63, longitude: 6.21, timezone: 'Europe/Luxembourg' },
  departsAt: '2026-12-26T13:00:00.000Z',
  arrivesAt: '2026-12-26T14:40:00.000Z',
};
const share = (id: string, userId: string): SharedJourney => ({ id, userId, journey, phase: 'moving', attachment: { type: 'journey', refId: '', journey } as JourneyAttachment });

describe('un véhicule sur la carte', () => {
  it('les personnes dedans, la couleur de celle qui parle, et mon trajet à moi seul', () => {
    const [ride] = stageRides([{ lead: share('a', 'lea'), people: [share('a', 'lea'), share('b', 'me')] }], usersById, me);
    expect(ride).toMatchObject({ id: 'a', names: 'Léa et vous', color: '#222222', messageIds: ['a', 'b'], mine: { id: 'b' } });
    expect(stageRides([{ lead: share('a', 'lea'), people: [share('a', 'lea')] }], usersById, me)[0].mine).toBeNull();
  });

  it('rien à refaire quand rien n’a changé', () => {
    const build = () => stageRides([{ lead: share('a', 'lea'), people: [share('a', 'lea')] }], usersById, me);
    expect(sameStage(build(), build())).toBe(true);
    expect(sameStage(build(), [])).toBe(false);
    expect(sameStage(build(), build().map((ride) => ({ ...ride, journey: { ...journey } })))).toBe(false);
    expect(sameStage(build(), build().map((ride) => ({ ...ride, people: [{ ...ride.people[0], name: 'Léa B.' }] })))).toBe(false);
  });
});

describe('« Aller à sa rencontre »', () => {
  it('cherche le lieu par son nom, sans rien dire de la personne', () => {
    expect(decodeURIComponent(meetPlaceUrl(journey, 'ios'))).toBe('https://maps.apple.com/?q=Aéroport Luxembourg&sll=49.63,6.21');
    expect(decodeURIComponent(meetPlaceUrl(journey, 'web'))).toBe('https://www.google.com/maps/search/?api=1&query=Aéroport Luxembourg');
    expect(decodeURIComponent(meetPlaceUrl({ ...journey, vehicle: 'car' }, 'web'))).toContain('query=Luxembourg');
  });
});
