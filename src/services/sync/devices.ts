/** « Nouvel appareil connecté » : chaque appareil du compte surveille l'arrivée des autres. */
import { syncState } from '@/data/syncState';

import type { Remote } from './remote';

const EVERY_MS = 5 * 60_000;
let lastCheck = 0;

/** La toute première lecture sert de point de départ : elle ne signale rien. */
export async function checkDevices(remote: Remote, force = false): Promise<void> {
  if (!force && Date.now() - lastCheck < EVERY_MS) return;
  const devices = await remote.myDevices();
  lastCheck = Date.now();
  // Base pas encore à jour, ou appareil courant introuvable : on ne conclut rien.
  if (!devices?.some((device) => device.current)) return;
  const { knownDeviceIds, newDevices } = syncState.get();
  const still = new Set(devices.map((device) => device.id));
  const fresh = knownDeviceIds ? devices.filter((device) => !device.current && !knownDeviceIds.includes(device.id)) : [];
  syncState.set({
    knownDeviceIds: devices.map((device) => device.id),
    newDevices: [...newDevices.filter((device) => still.has(device.id)), ...fresh],
  });
}

export function resetDevicesForTests(): void {
  lastCheck = 0;
}
