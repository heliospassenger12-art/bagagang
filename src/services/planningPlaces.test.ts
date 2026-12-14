/**
 * Points GPS des événements du planning : validation (toujours par paire, dans les bornes),
 * droits (seul le propriétaire place ou déplace une étape), et indépendance vis-à-vis des billets.
 */
import { db } from '@/data/db';
import { session } from '@/data/session';
import { buildItinerary, formatCoordinates, startPointOf } from '@/domain/itinerary';
import { makeTrip } from '@/domain/testing';
import type { ID, User } from '@/domain/types';

import { ServiceError } from './errors';
import * as planning from './planning';
import * as tickets from './tickets';

jest.mock('@react-native-async-storage/async-storage', () =>
  // eslint-disable-next-line @typescript-eslint/no-require-imports -- forme imposée par jest.mock
  require('@react-native-async-storage/async-storage/jest/async-storage-mock'),
);
jest.mock('./files', () => ({ deleteFile: jest.fn(async () => undefined) }));
jest.mock('./notifications', () => ({
  syncScheduledReminders: jest.fn(async () => ({ permission: 'granted', scheduled: 0, cancelled: 0, skipped: 0 })),
  cancelAllReminders: jest.fn(async () => undefined),
}));

const TRIP = 'trip-1';
const GROUP = { visibility: 'group' as const, sharedWith: [] };
const PRIVATE = { visibility: 'private' as const, sharedWith: [] };

const COLISEE = { latitude: 41.8902, longitude: 12.4922 };
const TREVI = { latitude: 41.9009, longitude: 12.4833 };
const CDG = { latitude: 49.0097, longitude: 2.5479 };
const FIUMICINO = { latitude: 41.8003, longitude: 12.2389 };

function user(id: ID, isSimulated: boolean): User {
  return { id, createdAt: 'x', updatedAt: 'x', name: id, color: '#000000', isSimulated };
}

async function expectError(promise: Promise<unknown>, code: ServiceError['code']) {
  await expect(promise).rejects.toMatchObject({ name: 'ServiceError', code });
}

const visit = {
  type: 'activity' as const,
  title: 'Visite du Colisée',
  startsAt: '2027-05-13T08:00:00.000Z',
  startTimezone: 'Europe/Rome',
  location: 'Piazza del Colosseo',
};
const flight = {
  type: 'flight' as const,
  title: 'Vol Paris → Rome',
  startsAt: '2027-05-12T05:10:00.000Z',
  startTimezone: 'Europe/Paris',
  location: 'Paris CDG',
  endLocation: 'Rome FCO',
};

beforeEach(() => {
  jest.clearAllMocks();
  db.reset();
  session.reset();
  session.set({ deviceUserId: 'me', currentUserId: 'me', onboardingDone: true, simulateReplies: false });
  db.insert('users', user('me', false));
  db.insert('users', user('lea', true));
  db.insert('users', user('malik', true));
  db.insert('users', user('intrus', false));
  db.insert('trips', makeTrip({ id: TRIP, memberIds: ['me', 'lea', 'malik'] }));
});

describe('point GPS à la création', () => {
  it('un événement sans coordonnées reste valide (point vide)', async () => {
    const event = await planning.createPlanEvent(TRIP, visit, 'me');
    expect(event).toMatchObject({ latitude: null, longitude: null, endLatitude: null, endLongitude: null });
    expect(event.visibility).toBe('private');
  });

  it('enregistre le point, arrondi à 6 décimales, sur une étape PRIVÉE par défaut', async () => {
    const event = await planning.createPlanEvent(
      TRIP,
      { ...visit, latitude: 41.89021234567, longitude: 12.49223456789 },
      'me',
    );
    expect(event).toMatchObject({ latitude: 41.890212, longitude: 12.492235, visibility: 'private', ownerId: 'me' });
    expect(db.get('planEvents', event.id)).toMatchObject({ latitude: 41.890212, longitude: 12.492235 });
  });

  it('un transport garde son départ ET son arrivée', async () => {
    const event = await planning.createPlanEvent(
      TRIP,
      { ...flight, ...CDG, endLatitude: FIUMICINO.latitude, endLongitude: FIUMICINO.longitude },
      'me',
    );
    expect(event).toMatchObject({ ...CDG, endLatitude: 41.8003, endLongitude: 12.2389 });
  });

  it('une activité n’a pas de point d’arrivée : il n’est pas gardé', async () => {
    const event = await planning.createPlanEvent(
      TRIP,
      { ...visit, ...COLISEE, endLatitude: TREVI.latitude, endLongitude: TREVI.longitude },
      'me',
    );
    expect(event).toMatchObject({ ...COLISEE, endLatitude: null, endLongitude: null });
  });

  it('accepte les bornes exactes et le point (0, 0)', async () => {
    await expect(planning.createPlanEvent(TRIP, { ...visit, latitude: 90, longitude: -180 }, 'me')).resolves.toMatchObject({
      latitude: 90,
      longitude: -180,
    });
    await expect(planning.createPlanEvent(TRIP, { ...visit, latitude: 0, longitude: 0 }, 'me')).resolves.toMatchObject({
      latitude: 0,
      longitude: 0,
    });
  });

  it.each([
    ['latitude seule', { latitude: 41.9 }],
    ['longitude seule', { longitude: 12.5 }],
    ['latitude vide et longitude remplie', { latitude: null, longitude: 12.5 }],
    ['latitude trop grande', { latitude: 90.01, longitude: 12.5 }],
    ['latitude trop petite', { latitude: -91, longitude: 12.5 }],
    ['longitude trop grande', { latitude: 41.9, longitude: 180.5 }],
    ['longitude trop petite', { latitude: 41.9, longitude: -181 }],
    ['valeur qui n’est pas un nombre', { latitude: Number.NaN, longitude: 12.5 }],
    ['valeur infinie', { latitude: 41.9, longitude: Number.POSITIVE_INFINITY }],
    ['arrivée à moitié remplie', { endLatitude: 41.8 }],
    ['arrivée hors bornes', { endLatitude: 41.8, endLongitude: 400 }],
  ])('refuse %s', async (_label, bad) => {
    await expectError(planning.createPlanEvent(TRIP, { ...flight, ...bad }, 'me'), 'invalid');
    expect(db.list('planEvents')).toHaveLength(0);
  });

  it('refuse un texte à la place d’un nombre (donnée venue d’un écran mal branché)', async () => {
    const bad = { ...visit, latitude: '41.9' as unknown as number, longitude: 12.5 };
    await expectError(planning.createPlanEvent(TRIP, bad, 'me'), 'invalid');
  });

  it('une personne extérieure au voyage ne crée pas d’étape, même avec un point valable', async () => {
    await expectError(planning.createPlanEvent(TRIP, { ...visit, ...COLISEE }, 'intrus'), 'forbidden');
  });
});

describe('placer, déplacer, retirer le point', () => {
  it('place une étape existante, puis la déplace', async () => {
    const event = await planning.createPlanEvent(TRIP, visit, 'me');
    const placed = await planning.updatePlanEvent(event.id, COLISEE, 'me');
    expect(placed).toMatchObject(COLISEE);
    const moved = await planning.updatePlanEvent(event.id, TREVI, 'me');
    expect(moved).toMatchObject(TREVI);
    // Le reste de l'événement n'a pas bougé.
    expect(moved).toMatchObject({ title: visit.title, startsAt: visit.startsAt, location: visit.location });
  });

  it('retire le point avec (null, null)', async () => {
    const event = await planning.createPlanEvent(TRIP, { ...visit, ...COLISEE }, 'me');
    const cleared = await planning.updatePlanEvent(event.id, { latitude: null, longitude: null }, 'me');
    expect(cleared).toMatchObject({ latitude: null, longitude: null });
  });

  it('une modification qui ne parle pas du point le laisse en place', async () => {
    const event = await planning.createPlanEvent(TRIP, { ...visit, ...COLISEE }, 'me');
    const renamed = await planning.updatePlanEvent(event.id, { title: 'Colisée et forum' }, 'me');
    expect(renamed).toMatchObject({ title: 'Colisée et forum', ...COLISEE });
  });

  it('refuse une moitié de point ou une valeur hors bornes, sans rien modifier', async () => {
    const event = await planning.createPlanEvent(TRIP, { ...visit, ...COLISEE }, 'me');
    await expectError(planning.updatePlanEvent(event.id, { latitude: 41.9 }, 'me'), 'invalid');
    await expectError(planning.updatePlanEvent(event.id, { longitude: null }, 'me'), 'invalid');
    await expectError(planning.updatePlanEvent(event.id, { latitude: 100, longitude: 12 }, 'me'), 'invalid');
    await expectError(planning.updatePlanEvent(event.id, { title: 'Autre', latitude: 41.9, longitude: 999 }, 'me'), 'invalid');
    expect(db.get('planEvents', event.id)).toMatchObject({ title: visit.title, ...COLISEE });
  });

  it('place l’arrivée d’un transport sans toucher au départ', async () => {
    const event = await planning.createPlanEvent(TRIP, { ...flight, ...CDG }, 'me');
    const updated = await planning.updatePlanEvent(
      event.id,
      { endLatitude: FIUMICINO.latitude, endLongitude: FIUMICINO.longitude },
      'me',
    );
    expect(updated).toMatchObject({ ...CDG, endLatitude: 41.8003, endLongitude: 12.2389 });
  });

  it('un transport qui devient une activité perd son point d’arrivée, pas son point de départ', async () => {
    const event = await planning.createPlanEvent(
      TRIP,
      { ...flight, ...CDG, endLatitude: FIUMICINO.latitude, endLongitude: FIUMICINO.longitude },
      'me',
    );
    const updated = await planning.updatePlanEvent(event.id, { type: 'activity' }, 'me');
    expect(updated).toMatchObject({ ...CDG, endLatitude: null, endLongitude: null });
    // Et une arrivée envoyée pour une activité est ignorée.
    const again = await planning.updatePlanEvent(event.id, { endLatitude: 41.8, endLongitude: 12.2 }, 'me');
    expect(again).toMatchObject({ endLatitude: null, endLongitude: null });
  });

  it('seul le propriétaire place ou déplace une étape, même partagée avec le groupe', async () => {
    const event = await planning.createPlanEvent(TRIP, { ...visit, share: GROUP }, 'me');
    await expectError(planning.updatePlanEvent(event.id, COLISEE, 'lea'), 'forbidden');
    await expectError(planning.updatePlanEvent(event.id, { latitude: null, longitude: null }, 'lea'), 'forbidden');
    await expectError(planning.updatePlanEvent(event.id, COLISEE, 'intrus'), 'forbidden');
    expect(db.get('planEvents', event.id)).toMatchObject({ latitude: null, longitude: null });
  });

  it('une étape supprimée ne peut plus être placée', async () => {
    const event = await planning.createPlanEvent(TRIP, visit, 'me');
    await planning.deletePlanEvent(event.id, 'me');
    await expectError(planning.updatePlanEvent(event.id, COLISEE, 'me'), 'not-found');
  });
});

describe('itinéraire vu par chaque participant', () => {
  it('le point d’une étape privée n’apparaît que chez son propriétaire, puis chez tous une fois partagée', async () => {
    const trip = db.get('trips', TRIP);
    if (!trip) throw new Error('voyage de test absent');
    const mine = await planning.createPlanEvent(TRIP, { ...visit, ...COLISEE }, 'me');
    const leas = await planning.createPlanEvent(
      TRIP,
      { ...visit, title: 'Surprise de Léa', startsAt: '2027-05-13T12:00:00.000Z', ...TREVI },
      'lea',
    );
    const pointsFor = (viewer: ID) =>
      buildItinerary(db.list('planEvents'), trip, viewer).all.steps.map((step) => {
        const point = startPointOf(step.event);
        return point ? formatCoordinates(point) : null;
      });

    expect(pointsFor('me')).toEqual([formatCoordinates(COLISEE)]);
    expect(pointsFor('lea')).toEqual([formatCoordinates(TREVI)]);
    expect(pointsFor('malik')).toEqual([]);

    await planning.setPlanEventShare(mine.id, GROUP, 'me');
    expect(pointsFor('lea')).toEqual([formatCoordinates(COLISEE), formatCoordinates(TREVI)]);
    expect(pointsFor('malik')).toEqual([formatCoordinates(COLISEE)]);

    await planning.setPlanEventShare(leas.id, { visibility: 'custom', sharedWith: ['me'] }, 'lea');
    expect(pointsFor('me')).toEqual([formatCoordinates(COLISEE), formatCoordinates(TREVI)]);
    expect(pointsFor('malik')).toEqual([formatCoordinates(COLISEE)]);

    await planning.setPlanEventShare(mine.id, PRIVATE, 'me');
    expect(pointsFor('malik')).toEqual([]);
    expect(pointsFor('lea')).toEqual([formatCoordinates(TREVI)]);
  });
});

describe('billet ↔ événement : les points GPS ne concernent que l’événement', () => {
  const boardingPass = {
    type: 'flight' as const,
    title: 'Vol AF1204',
    startsAt: '2027-05-12T06:30:00.000Z',
    timezone: 'Europe/Paris',
    location: 'Paris CDG',
    reference: 'AF1204',
  };

  async function ticketWithEvent() {
    const ticket = await tickets.createTicket(TRIP, boardingPass, 'me');
    const event = await tickets.addTicketToPlanning(ticket.id, 'me');
    return { ticket: db.get('tickets', ticket.id) ?? ticket, event };
  }

  it('l’événement créé depuis un billet n’a pas de point, et peut en recevoir un', async () => {
    const { ticket, event } = await ticketWithEvent();
    expect(event).toMatchObject({ ticketId: ticket.id, latitude: null, longitude: null });
    const placed = await planning.updatePlanEvent(
      event.id,
      { ...CDG, endLatitude: FIUMICINO.latitude, endLongitude: FIUMICINO.longitude },
      'me',
    );
    expect(placed).toMatchObject({ ...CDG, endLatitude: 41.8003 });
  });

  it('placer l’événement ne modifie pas le billet', async () => {
    const { ticket, event } = await ticketWithEvent();
    const before = db.get('tickets', ticket.id);
    await planning.updatePlanEvent(event.id, CDG, 'me');
    expect(db.get('tickets', ticket.id)).toEqual(before);
    expect(db.get('tickets', ticket.id)).not.toHaveProperty('latitude');
  });

  it('la synchronisation existante continue : le planning corrige le billet, le point reste', async () => {
    const { ticket, event } = await ticketWithEvent();
    await planning.updatePlanEvent(event.id, CDG, 'me');
    await planning.updatePlanEvent(
      event.id,
      { title: 'Vol AF1204 (retardé)', startsAt: '2027-05-12T07:15:00.000Z', location: 'Paris CDG 2F', reference: 'AF1204B' },
      'me',
    );
    expect(db.get('tickets', ticket.id)).toMatchObject({
      title: 'Vol AF1204 (retardé)',
      startsAt: '2027-05-12T07:15:00.000Z',
      location: 'Paris CDG 2F',
      reference: 'AF1204B',
    });
    expect(db.get('planEvents', event.id)).toMatchObject(CDG);
  });

  it('modifier le billet met l’événement à jour sans effacer son point', async () => {
    const { ticket, event } = await ticketWithEvent();
    await planning.updatePlanEvent(
      event.id,
      { ...CDG, endLatitude: FIUMICINO.latitude, endLongitude: FIUMICINO.longitude },
      'me',
    );
    await tickets.updateTicket(ticket.id, { title: 'Vol AF1204 · porte K42', location: 'Paris CDG, porte K42' }, 'me');
    expect(db.get('planEvents', event.id)).toMatchObject({
      title: 'Vol AF1204 · porte K42',
      location: 'Paris CDG, porte K42',
      ...CDG,
      endLatitude: 41.8003,
      endLongitude: 12.2389,
    });
  });

  it('partager le billet partage l’événement et son point avec le groupe', async () => {
    const trip = db.get('trips', TRIP);
    if (!trip) throw new Error('voyage de test absent');
    const { ticket, event } = await ticketWithEvent();
    await planning.updatePlanEvent(event.id, CDG, 'me');
    expect(buildItinerary(db.list('planEvents'), trip, 'lea').all.steps).toHaveLength(0);
    await tickets.setTicketShare(ticket.id, GROUP, 'me');
    const forLea = buildItinerary(db.list('planEvents'), trip, 'lea').all.steps;
    expect(forLea).toHaveLength(1);
    expect(forLea[0].start).toEqual(CDG);
  });
});
