import * as Notifications from 'expo-notifications';
import { Platform } from 'react-native';

import {
  REMINDER_KEY_FIELD,
  TEST_NOTIFICATION_FIELD,
  addNotificationResponseListener,
  cancelAllReminders,
  configureNotifications,
  getNotificationPermission,
  requestNotificationPermission,
  scheduleTestNotification,
  syncScheduledReminders,
  type ReminderToSchedule,
} from './notifications';

/** Faux téléphone : garde en mémoire les notifications programmées. */
interface MockRequest {
  identifier: string;
  content: { title?: string; body?: string; data?: Record<string, unknown> };
  trigger: Record<string, unknown> | null;
}
interface MockPhone {
  scheduled: Map<string, MockRequest>;
  permission: { granted: boolean; status: string; canAskAgain: boolean; ios?: { status: number } };
  afterRequest: { granted: boolean; status: string; canAskAgain: boolean; ios?: { status: number } } | null;
  failSchedulingFor: string | null;
  responseListeners: ((response: unknown) => void)[];
  lastResponse: unknown;
  counter: number;
}

const mockPhone: MockPhone = {
  scheduled: new Map(),
  permission: { granted: true, status: 'granted', canAskAgain: true },
  afterRequest: null,
  failSchedulingFor: null,
  responseListeners: [],
  lastResponse: null,
  counter: 0,
};

jest.mock('expo-notifications', () => ({
  SchedulableTriggerInputTypes: { DATE: 'date', TIME_INTERVAL: 'timeInterval' },
  AndroidImportance: { HIGH: 6 },
  setNotificationHandler: jest.fn(),
  setNotificationChannelAsync: jest.fn(async () => null),
  getPermissionsAsync: jest.fn(async () => mockPhone.permission),
  requestPermissionsAsync: jest.fn(async () => {
    if (mockPhone.afterRequest) mockPhone.permission = mockPhone.afterRequest;
    return mockPhone.permission;
  }),
  getAllScheduledNotificationsAsync: jest.fn(async () => Array.from(mockPhone.scheduled.values())),
  scheduleNotificationAsync: jest.fn(async (request: MockRequest & { identifier?: string }) => {
    mockPhone.counter += 1;
    const identifier = request.identifier ?? `auto-${mockPhone.counter}`;
    if (mockPhone.failSchedulingFor === identifier) throw new Error('refusé par le système');
    mockPhone.scheduled.set(identifier, { ...request, identifier });
    return identifier;
  }),
  cancelScheduledNotificationAsync: jest.fn(async (identifier: string) => {
    mockPhone.scheduled.delete(identifier);
  }),
  cancelAllScheduledNotificationsAsync: jest.fn(async () => {
    mockPhone.scheduled.clear();
  }),
  addNotificationResponseReceivedListener: jest.fn((listener: (response: unknown) => void) => {
    mockPhone.responseListeners.push(listener);
    return {
      remove: () => {
        mockPhone.responseListeners = mockPhone.responseListeners.filter((item) => item !== listener);
      },
    };
  }),
  getLastNotificationResponse: jest.fn(() => mockPhone.lastResponse),
  clearLastNotificationResponse: jest.fn(() => {
    mockPhone.lastResponse = null;
  }),
  // Présents pour vérifier qu'on n'y touche JAMAIS (push indisponible dans Expo Go).
  getExpoPushTokenAsync: jest.fn(),
  getDevicePushTokenAsync: jest.fn(),
  addPushTokenListener: jest.fn(),
}));

const mocked = jest.mocked(Notifications);

function inMinutes(minutes: number): Date {
  return new Date(Date.now() + minutes * 60_000);
}

function reminder(key: string, minutes: number, patch: Partial<ReminderToSchedule> = {}): ReminderToSchedule {
  return { key, fireAt: inMinutes(minutes), title: `Titre ${key}`, body: `Texte ${key}`, ...patch };
}

function response(identifier: string, data: Record<string, unknown>, date = 1000) {
  return { actionIdentifier: 'default', notification: { date, request: { identifier, content: { data } } } };
}

const originalOS = Platform.OS;

function setPlatform(os: typeof Platform.OS) {
  Object.defineProperty(Platform, 'OS', { configurable: true, get: () => os });
}

beforeEach(() => {
  jest.clearAllMocks();
  mockPhone.scheduled.clear();
  mockPhone.permission = { granted: true, status: 'granted', canAskAgain: true };
  mockPhone.afterRequest = null;
  mockPhone.failSchedulingFor = null;
  mockPhone.responseListeners = [];
  mockPhone.lastResponse = null;
  setPlatform(originalOS);
  jest.spyOn(console, 'warn').mockImplementation(() => {});
});

afterEach(() => {
  jest.restoreAllMocks();
  setPlatform(originalOS);
});

describe('configureNotifications', () => {
  // Premier test du fichier à toucher au module : le gestionnaire n'est pas encore installé.
  it('peut être appelée plusieurs fois et affiche bannière + son au premier plan', async () => {
    await configureNotifications();
    await configureNotifications();
    expect(mocked.setNotificationHandler).toHaveBeenCalledTimes(1);
    expect(mocked.setNotificationChannelAsync).not.toHaveBeenCalled();
    const handler = mocked.setNotificationHandler.mock.calls[0]?.[0];
    const behavior = await handler?.handleNotification({} as Notifications.Notification);
    expect(behavior).toEqual({
      shouldShowBanner: true,
      shouldShowList: true,
      shouldPlaySound: true,
      shouldSetBadge: false,
    });
  });

  it('crée le canal Android une seule fois, et le renomme si l’écran fournit un nom', async () => {
    setPlatform('android');
    await configureNotifications();
    await configureNotifications();
    expect(mocked.setNotificationChannelAsync).toHaveBeenCalledTimes(1);
    await configureNotifications({ channelName: 'Rappels du voyage' });
    expect(mocked.setNotificationChannelAsync).toHaveBeenCalledTimes(2);
    expect(mocked.setNotificationChannelAsync).toHaveBeenLastCalledWith(
      'escale-reminders',
      expect.objectContaining({ name: 'Rappels du voyage' }),
    );
  });
});

describe('autorisation', () => {
  it('lit l’état sans rien demander', async () => {
    expect(await getNotificationPermission()).toBe('granted');
    mockPhone.permission = { granted: false, status: 'undetermined', canAskAgain: true };
    expect(await getNotificationPermission()).toBe('undetermined');
    mockPhone.permission = { granted: false, status: 'denied', canAskAgain: false };
    expect(await getNotificationPermission()).toBe('denied');
    expect(mocked.requestPermissionsAsync).not.toHaveBeenCalled();
  });

  it('ne redemande pas quand c’est déjà accordé', async () => {
    expect(await requestNotificationPermission()).toBe('granted');
    expect(mocked.requestPermissionsAsync).not.toHaveBeenCalled();
  });

  it('demande quand ce n’est pas encore décidé', async () => {
    mockPhone.permission = { granted: false, status: 'undetermined', canAskAgain: true };
    mockPhone.afterRequest = { granted: true, status: 'granted', canAskAgain: true };
    expect(await requestNotificationPermission()).toBe('granted');
    expect(mocked.requestPermissionsAsync).toHaveBeenCalledTimes(1);
  });

  it('renvoie « unavailable » si le module échoue, sans lever d’erreur', async () => {
    mocked.getPermissionsAsync.mockRejectedValueOnce(new Error('module absent'));
    expect(await getNotificationPermission()).toBe('unavailable');
  });
});

describe('syncScheduledReminders', () => {
  it('programme les rappels avec un déclencheur « date », la clé dans les données et un identifiant stable', async () => {
    const wanted = [reminder('evt1:r1', 30, { data: { eventId: 'evt1' } }), reminder('evt2:r1', 90)];
    const result = await syncScheduledReminders(wanted);
    expect(result).toEqual({ permission: 'granted', scheduled: 2, cancelled: 0, skipped: 0 });

    const stored = mockPhone.scheduled.get('escale-reminder:evt1:r1');
    expect(stored?.content).toMatchObject({ title: 'Titre evt1:r1', body: 'Texte evt1:r1' });
    expect(stored?.content.data).toMatchObject({ eventId: 'evt1', [REMINDER_KEY_FIELD]: 'evt1:r1' });
    expect(stored?.trigger).toEqual({ type: 'date', date: wanted[0]?.fireAt });
  });

  it('est idempotent : un second appel identique ne programme ni n’annule rien', async () => {
    const wanted = [reminder('a', 30), reminder('b', 60)];
    await syncScheduledReminders(wanted);
    mocked.scheduleNotificationAsync.mockClear();
    const again = await syncScheduledReminders(wanted);
    expect(again).toEqual({ permission: 'granted', scheduled: 0, cancelled: 0, skipped: 0 });
    expect(mocked.scheduleNotificationAsync).not.toHaveBeenCalled();
    expect(mocked.cancelScheduledNotificationAsync).not.toHaveBeenCalled();
    expect(mockPhone.scheduled.size).toBe(2);
  });

  it('annule ce qui n’est plus voulu et remplace ce qui a changé', async () => {
    await syncScheduledReminders([reminder('a', 30), reminder('b', 60), reminder('c', 90)]);
    const result = await syncScheduledReminders([reminder('a', 30, { body: 'Nouveau texte' }), reminder('c', 90)]);
    // « c » peut différer de quelques ms entre les deux appels du test : seul « b » est garanti annulé
    expect(mockPhone.scheduled.has('escale-reminder:b')).toBe(false);
    expect(mockPhone.scheduled.get('escale-reminder:a')?.content.body).toBe('Nouveau texte');
    expect(mockPhone.scheduled.size).toBe(2);
    expect(result.cancelled).toBeGreaterThanOrEqual(2);
    expect(mocked.cancelScheduledNotificationAsync).toHaveBeenCalledWith('escale-reminder:b');
    expect(mocked.cancelScheduledNotificationAsync).not.toHaveBeenCalledWith('escale-reminder:a');
  });

  it('ne touche pas aux notifications qui ne sont pas des rappels', async () => {
    mockPhone.scheduled.set('autre', { identifier: 'autre', content: { data: { [TEST_NOTIFICATION_FIELD]: '1' } }, trigger: null });
    await syncScheduledReminders([]);
    expect(mockPhone.scheduled.has('autre')).toBe(true);
  });

  it('ignore les dates passées et ne garde que les 60 plus proches', async () => {
    const wanted = [
      reminder('passe', -10),
      ...Array.from({ length: 65 }, (_unused, index) => reminder(`r${index}`, 10 + index)),
    ];
    const result = await syncScheduledReminders(wanted);
    expect(result).toEqual({ permission: 'granted', scheduled: 60, cancelled: 0, skipped: 6 });
    expect(mockPhone.scheduled.size).toBe(60);
    expect(mockPhone.scheduled.has('escale-reminder:r59')).toBe(true);
    expect(mockPhone.scheduled.has('escale-reminder:r60')).toBe(false);
  });

  it('sans autorisation : ne programme rien, ne demande rien, mais nettoie', async () => {
    const fixed = reminder('a', 30);
    await syncScheduledReminders([fixed, reminder('b', 60)]);
    mockPhone.permission = { granted: false, status: 'denied', canAskAgain: false };
    mocked.scheduleNotificationAsync.mockClear();

    const result = await syncScheduledReminders([fixed, reminder('nouveau', 45)]);
    expect(result).toEqual({ permission: 'denied', scheduled: 0, cancelled: 1, skipped: 1 });
    expect(mocked.scheduleNotificationAsync).not.toHaveBeenCalled();
    expect(mocked.requestPermissionsAsync).not.toHaveBeenCalled();
    expect(Array.from(mockPhone.scheduled.keys())).toEqual(['escale-reminder:a']);
  });

  it('compte comme ignoré un rappel que le système refuse, et retire l’ancienne version', async () => {
    const first = reminder('a', 30);
    await syncScheduledReminders([first]);
    mockPhone.failSchedulingFor = 'escale-reminder:a';
    const result = await syncScheduledReminders([{ ...first, title: 'Titre modifié' }, reminder('b', 60)]);
    expect(result).toEqual({ permission: 'granted', scheduled: 1, cancelled: 1, skipped: 1 });
    expect(Array.from(mockPhone.scheduled.keys())).toEqual(['escale-reminder:b']);
  });

  it('enchaîne les appels simultanés sans doublon', async () => {
    const wanted = [reminder('a', 30), reminder('b', 60)];
    const [first, second] = await Promise.all([syncScheduledReminders(wanted), syncScheduledReminders(wanted)]);
    expect(first.scheduled).toBe(2);
    expect(second.scheduled).toBe(0);
    expect(mockPhone.scheduled.size).toBe(2);
  });

  it('ne fait rien sur le web', async () => {
    setPlatform('web');
    const result = await syncScheduledReminders([reminder('a', 30)]);
    expect(result).toEqual({ permission: 'unavailable', scheduled: 0, cancelled: 0, skipped: 1 });
    expect(mocked.getPermissionsAsync).not.toHaveBeenCalled();
    expect(mocked.scheduleNotificationAsync).not.toHaveBeenCalled();
  });

  it('renvoie un résultat même si le téléphone ne répond pas', async () => {
    mocked.getAllScheduledNotificationsAsync.mockRejectedValueOnce(new Error('panne'));
    const result = await syncScheduledReminders([reminder('a', 30)]);
    expect(result).toEqual({ permission: 'granted', scheduled: 0, cancelled: 0, skipped: 1 });
  });

  it('ne touche jamais aux jetons push', async () => {
    await configureNotifications();
    await requestNotificationPermission();
    await syncScheduledReminders([reminder('a', 30)]);
    await scheduleTestNotification(1);
    await cancelAllReminders();
    expect(mocked.getExpoPushTokenAsync).not.toHaveBeenCalled();
    expect(mocked.getDevicePushTokenAsync).not.toHaveBeenCalled();
    expect(mocked.addPushTokenListener).not.toHaveBeenCalled();
  });
});

describe('cancelAllReminders', () => {
  it('annule nos rappels et seulement eux', async () => {
    await syncScheduledReminders([reminder('a', 30), reminder('b', 60)]);
    mockPhone.scheduled.set('autre', { identifier: 'autre', content: { data: {} }, trigger: null });
    await cancelAllReminders();
    expect(Array.from(mockPhone.scheduled.keys())).toEqual(['autre']);
    expect(mocked.cancelAllScheduledNotificationsAsync).not.toHaveBeenCalled();
  });
});

describe('scheduleTestNotification', () => {
  it('programme une notification dans quelques secondes avec les textes fournis', async () => {
    const result = await scheduleTestNotification(3, { title: 'Ça marche', body: 'Les rappels sont actifs.' });
    expect(result).toEqual({ permission: 'granted', ok: true });
    const request = mocked.scheduleNotificationAsync.mock.calls[0]?.[0];
    expect(request?.content).toMatchObject({ title: 'Ça marche', body: 'Les rappels sont actifs.' });
    expect(request?.trigger).toEqual({ type: 'timeInterval', seconds: 3, repeats: false });
  });

  it('borne le délai à 1 seconde minimum et 5 secondes par défaut', async () => {
    await scheduleTestNotification(0);
    await scheduleTestNotification();
    expect(mocked.scheduleNotificationAsync.mock.calls[0]?.[0].trigger).toMatchObject({ seconds: 1 });
    expect(mocked.scheduleNotificationAsync.mock.calls[1]?.[0].trigger).toMatchObject({ seconds: 5 });
  });

  it('demande l’autorisation si besoin et s’arrête en cas de refus', async () => {
    mockPhone.permission = { granted: false, status: 'undetermined', canAskAgain: true };
    mockPhone.afterRequest = { granted: false, status: 'denied', canAskAgain: false };
    expect(await scheduleTestNotification()).toEqual({ permission: 'denied', ok: false });
    expect(mocked.scheduleNotificationAsync).not.toHaveBeenCalled();
  });

  it('n’est pas annulée par la synchronisation des rappels', async () => {
    await scheduleTestNotification(5);
    await syncScheduledReminders([]);
    expect(mockPhone.scheduled.size).toBe(1);
  });
});

describe('addNotificationResponseListener', () => {
  beforeEach(() => jest.useFakeTimers());
  afterEach(() => jest.useRealTimers());

  it('transmet les données de la notification touchée, puis se désabonne', () => {
    const handler = jest.fn();
    const unsubscribe = addNotificationResponseListener(handler);
    mockPhone.responseListeners[0]?.(response('escale-reminder:a', { [REMINDER_KEY_FIELD]: 'a', eventId: 'e1' }, 1));
    expect(handler).toHaveBeenCalledWith({ [REMINDER_KEY_FIELD]: 'a', eventId: 'e1' });
    unsubscribe();
    expect(mockPhone.responseListeners).toHaveLength(0);
  });

  it('transmet une seule fois la notification qui a ouvert l’app', () => {
    const launch = response('escale-reminder:b', { [REMINDER_KEY_FIELD]: 'b' }, 2);
    mockPhone.lastResponse = launch;
    const handler = jest.fn();
    addNotificationResponseListener(handler);
    // iOS la renvoie parfois aussi par l'écouteur : pas de doublon
    mockPhone.responseListeners[0]?.(launch);
    jest.runAllTimers();
    expect(handler).toHaveBeenCalledTimes(1);
    expect(handler).toHaveBeenCalledWith({ [REMINDER_KEY_FIELD]: 'b' });
    expect(mocked.clearLastNotificationResponse).toHaveBeenCalled();
  });

  it('ne plante pas si le gestionnaire lève une erreur, et donne {} sans données', () => {
    const handler = jest.fn(() => {
      throw new Error('boum');
    });
    addNotificationResponseListener(handler);
    expect(() =>
      mockPhone.responseListeners[0]?.({
        actionIdentifier: 'default',
        notification: { date: 3, request: { identifier: 'x', content: {} } },
      }),
    ).not.toThrow();
    expect(handler).toHaveBeenCalledWith({});
  });

  it('ne fait rien sur le web', () => {
    setPlatform('web');
    const unsubscribe = addNotificationResponseListener(jest.fn());
    expect(mocked.addNotificationResponseReceivedListener).not.toHaveBeenCalled();
    expect(() => unsubscribe()).not.toThrow();
  });
});
