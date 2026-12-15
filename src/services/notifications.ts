/**
 * Notifications LOCALES (rappels du planning) avec expo-notifications.
 *
 * - Rien ici ne touche aux notifications push (jetons, serveur) : elles ne
 *   fonctionnent pas dans Expo Go et feront l'objet d'une étape ultérieure.
 * - Chaque rappel est programmé avec un identifiant stable et sa clé rangée
 *   dans `content.data` : on peut donc relire ce que le téléphone a déjà en
 *   attente et ne changer que le nécessaire (synchronisation idempotente, qui
 *   survit aux redémarrages de l'app).
 * - Sur le web, tout renvoie « unavailable » sans rien faire : le module
 *   expo-notifications n'y est même pas chargé.
 */
import type * as ExpoNotifications from 'expo-notifications';
import { Platform } from 'react-native';

import {
  existingReminderFrom,
  mapNotificationPermission,
  planReminderSync,
  reminderIdentifier,
  reminderNotificationData,
  type ExistingReminder,
  type NotificationPermission,
  type ReminderToSchedule,
} from './serviceHelpers';

export {
  MAX_SCHEDULED_REMINDERS,
  REMINDER_KEY_FIELD,
  planReminderSync,
  type ExistingReminder,
  type NotificationPermission,
  type ReminderSyncPlan,
  type ReminderToSchedule,
} from './serviceHelpers';

type NotificationsModule = typeof ExpoNotifications;

/** Canal Android des rappels (sans effet sur iOS). */
const CHANNEL_ID = 'escale-reminders';
/** Nom du canal par défaut ; l'écran peut fournir un nom traduit. */
const DEFAULT_CHANNEL_NAME = 'BagaGang';
/** Marqueur de la notification de test dans `content.data`. */
export const TEST_NOTIFICATION_FIELD = 'escaleTest';

let loadedModule: NotificationsModule | null | undefined;

/**
 * Charge expo-notifications à la première utilisation, jamais sur le web
 * (son import y affiche des avertissements liés au push, inutiles ici).
 * Renvoie `null` si le module n'est pas disponible.
 */
function loadNotifications(): NotificationsModule | null {
  if (Platform.OS === 'web') return null;
  if (loadedModule === undefined) {
    try {
      // eslint-disable-next-line @typescript-eslint/no-require-imports
      loadedModule = require('expo-notifications') as NotificationsModule;
    } catch (error) {
      console.warn('[notifications] module indisponible', error);
      loadedModule = null;
    }
  }
  return loadedModule;
}

let handlerInstalled = false;
let channelName: string | null = null;

export interface ConfigureNotificationsOptions {
  /** Nom du canal affiché dans les réglages Android (texte traduit fourni par l'écran). */
  channelName?: string;
}

/**
 * À appeler au démarrage de l'app : affiche les notifications même quand
 * l'app est ouverte (bannière + son) et crée le canal Android.
 * Peut être appelée plusieurs fois sans effet de bord.
 */
export async function configureNotifications(options?: ConfigureNotificationsOptions): Promise<void> {
  const Notifications = loadNotifications();
  if (!Notifications) return;
  try {
    if (!handlerInstalled) {
      Notifications.setNotificationHandler({
        handleNotification: async () => ({
          shouldShowBanner: true,
          shouldShowList: true,
          shouldPlaySound: true,
          shouldSetBadge: false,
        }),
      });
      handlerInstalled = true;
    }
    if (Platform.OS === 'android') {
      const wantedName = options?.channelName ?? channelName ?? DEFAULT_CHANNEL_NAME;
      if (wantedName !== channelName) {
        await Notifications.setNotificationChannelAsync(CHANNEL_ID, {
          name: wantedName,
          importance: Notifications.AndroidImportance.HIGH,
        });
        channelName = wantedName;
      }
    }
  } catch (error) {
    console.warn('[notifications] configuration impossible', error);
  }
}

async function readPermission(ask: boolean): Promise<NotificationPermission> {
  const Notifications = loadNotifications();
  if (!Notifications) return 'unavailable';
  try {
    const status = ask
      ? await Notifications.requestPermissionsAsync({
          ios: { allowAlert: true, allowSound: true, allowBadge: false },
        })
      : await Notifications.getPermissionsAsync();
    return mapNotificationPermission({
      granted: status.granted,
      status: status.status,
      iosStatus: status.ios?.status ?? null,
    });
  } catch (error) {
    console.warn('[notifications] autorisation illisible', error);
    return 'unavailable';
  }
}

/** État de l'autorisation, sans rien demander à l'utilisateur. */
export async function getNotificationPermission(): Promise<NotificationPermission> {
  return readPermission(false);
}

/**
 * Demande l'autorisation (fenêtre système la première fois). Si l'utilisateur
 * a déjà refusé, renvoie `'denied'` : il faut alors l'envoyer dans les Réglages.
 */
export async function requestNotificationPermission(): Promise<NotificationPermission> {
  if (!loadNotifications()) return 'unavailable';
  // Android 13+ n'affiche la demande que si un canal existe déjà.
  await configureNotifications();
  const current = await readPermission(false);
  if (current === 'granted' || current === 'unavailable') return current;
  return readPermission(true);
}

/** Nos rappels actuellement en attente dans le téléphone. */
async function loadExistingReminders(Notifications: NotificationsModule): Promise<ExistingReminder[]> {
  const requests = await Notifications.getAllScheduledNotificationsAsync();
  const reminders: ExistingReminder[] = [];
  for (const request of requests) {
    const reminder = existingReminderFrom(request.identifier, request.content.data);
    if (reminder) reminders.push(reminder);
  }
  return reminders;
}

async function cancelQuietly(Notifications: NotificationsModule, identifier: string): Promise<boolean> {
  try {
    await Notifications.cancelScheduledNotificationAsync(identifier);
    return true;
  } catch (error) {
    console.warn('[notifications] annulation impossible', identifier, error);
    return false;
  }
}

export interface ReminderSyncResult {
  permission: NotificationPermission;
  /** Rappels programmés pendant cet appel (nouveaux ou modifiés). */
  scheduled: number;
  /** Rappels retirés ou remplacés pendant cet appel. */
  cancelled: number;
  /** Rappels voulus mais non programmés (date passée, doublon, au-delà de 60, autorisation absente, erreur). */
  skipped: number;
}

async function runSync(reminders: ReminderToSchedule[]): Promise<ReminderSyncResult> {
  const nothingDone = (permission: NotificationPermission): ReminderSyncResult => ({
    permission,
    scheduled: 0,
    cancelled: 0,
    skipped: reminders.length,
  });
  const Notifications = loadNotifications();
  if (!Notifications) return nothingDone('unavailable');
  const permission = await readPermission(false);
  if (permission === 'unavailable') return nothingDone(permission);

  try {
    await configureNotifications();
    const existing = await loadExistingReminders(Notifications);
    const plan = planReminderSync(existing, reminders, new Date());
    const canSchedule = permission === 'granted';

    // Sans autorisation on nettoie seulement : un rappel modifié est retiré lui aussi.
    const toCancel = canSchedule ? plan.cancel : [...plan.cancel, ...plan.replaced];
    let cancelled = 0;
    for (const identifier of toCancel) {
      if (await cancelQuietly(Notifications, identifier)) cancelled += 1;
    }

    let scheduled = 0;
    let skipped = plan.skipped;
    if (!canSchedule) {
      skipped += plan.schedule.length;
    } else {
      for (const reminder of plan.schedule) {
        const identifier = reminderIdentifier(reminder.key);
        const replaces = plan.replaced.includes(identifier);
        // Déclencheur « date » du SDK 58 ; le canal ne concerne qu'Android.
        const trigger: ExpoNotifications.DateTriggerInput = {
          type: Notifications.SchedulableTriggerInputTypes.DATE,
          date: reminder.fireAt,
        };
        if (Platform.OS === 'android') trigger.channelId = CHANNEL_ID;
        try {
          // Même identifiant qu'un éventuel rappel existant : le système le remplace.
          await Notifications.scheduleNotificationAsync({
            identifier,
            content: {
              title: reminder.title,
              body: reminder.body,
              sound: true,
              data: reminderNotificationData(reminder),
            },
            trigger,
          });
          scheduled += 1;
          if (replaces) cancelled += 1;
        } catch (error) {
          skipped += 1;
          console.warn('[notifications] programmation impossible', reminder.key, error);
          // L'ancienne version (périmée) ne doit pas rester en attente.
          if (replaces && (await cancelQuietly(Notifications, identifier))) cancelled += 1;
        }
      }
    }
    return { permission, scheduled, cancelled, skipped };
  } catch (error) {
    console.warn('[notifications] synchronisation impossible', error);
    return nothingDone(permission);
  }
}

// Les opérations sur les rappels s'exécutent l'une après l'autre, jamais en parallèle.
let queue: Promise<unknown> = Promise.resolve();

function enqueue<T>(task: () => Promise<T>): Promise<T> {
  const run = queue.then(task, task);
  queue = run.catch(() => undefined);
  return run;
}

/**
 * Fait correspondre les notifications en attente du téléphone à la liste
 * donnée (TOUS les rappels voulus, tous voyages confondus) :
 * annule ceux qui ne sont plus voulus, reprogramme ceux qui ont changé,
 * ignore les dates passées et ne garde que les 60 plus proches.
 * Ne demande jamais l'autorisation : sans elle, rien n'est programmé.
 */
export async function syncScheduledReminders(reminders: ReminderToSchedule[]): Promise<ReminderSyncResult> {
  return enqueue(() => runSync(reminders));
}

/** Annule tous les rappels d'Escale en attente (pas les autres notifications). */
export async function cancelAllReminders(): Promise<void> {
  const Notifications = loadNotifications();
  if (!Notifications) return;
  return enqueue(async () => {
    try {
      const existing = await loadExistingReminders(Notifications);
      for (const reminder of existing) await cancelQuietly(Notifications, reminder.identifier);
    } catch (error) {
      console.warn('[notifications] annulation des rappels impossible', error);
    }
  });
}

export interface TestNotificationContent {
  title: string;
  body: string;
}

/**
 * Programme une notification d'essai dans quelques secondes pour que
 * l'utilisateur vérifie que tout fonctionne. Demande l'autorisation si elle
 * n'a jamais été demandée. `content` = textes traduits fournis par l'écran.
 */
export async function scheduleTestNotification(
  seconds = 5,
  content?: TestNotificationContent,
): Promise<{ permission: NotificationPermission; ok: boolean }> {
  const Notifications = loadNotifications();
  if (!Notifications) return { permission: 'unavailable', ok: false };
  const permission = await requestNotificationPermission();
  if (permission !== 'granted') return { permission, ok: false };
  try {
    const trigger: ExpoNotifications.TimeIntervalTriggerInput = {
      type: Notifications.SchedulableTriggerInputTypes.TIME_INTERVAL,
      seconds: Number.isFinite(seconds) ? Math.max(1, Math.round(seconds)) : 5,
      repeats: false,
    };
    if (Platform.OS === 'android') trigger.channelId = CHANNEL_ID;
    await Notifications.scheduleNotificationAsync({
      content: {
        title: content?.title ?? 'BagaGang',
        body: content?.body ?? 'Test',
        sound: true,
        data: { [TEST_NOTIFICATION_FIELD]: '1' },
      },
      trigger,
    });
    return { permission, ok: true };
  } catch (error) {
    console.warn('[notifications] notification de test impossible', error);
    return { permission, ok: false };
  }
}

/** Réponse déjà transmise (évite de traiter deux fois l'ouverture de l'app). */
let lastHandledResponse: string | null = null;

/**
 * Appelle `handler` quand l'utilisateur touche une notification, y compris
 * celle qui a ouvert l'app. `data` contient les données du rappel plus
 * `escaleReminderKey` (sa clé). Renvoie la fonction de désabonnement.
 */
export function addNotificationResponseListener(
  handler: (data: Record<string, unknown>) => void,
): () => void {
  const Notifications = loadNotifications();
  if (!Notifications) return () => {};

  const deliver = (response: ExpoNotifications.NotificationResponse) => {
    const id = `${response.notification.request.identifier}@${response.notification.date}`;
    if (id === lastHandledResponse) return;
    lastHandledResponse = id;
    try {
      handler({ ...(response.notification.request.content.data ?? {}) });
    } catch (error) {
      console.warn('[notifications] erreur dans le gestionnaire de réponse', error);
    }
  };

  try {
    const subscription = Notifications.addNotificationResponseReceivedListener(deliver);
    let active = true;
    // Notification touchée alors que l'app était fermée : la réponse nous attend.
    const pending = setTimeout(() => {
      if (!active) return;
      try {
        const launch = Notifications.getLastNotificationResponse();
        if (launch) {
          deliver(launch);
          Notifications.clearLastNotificationResponse();
        }
      } catch (error) {
        console.warn('[notifications] dernière réponse illisible', error);
      }
    }, 0);
    return () => {
      active = false;
      clearTimeout(pending);
      subscription.remove();
    };
  } catch (error) {
    console.warn('[notifications] écoute des réponses impossible', error);
    return () => {};
  }
}
