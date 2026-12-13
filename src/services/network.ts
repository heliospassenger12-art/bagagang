/**
 * État du réseau (Wi-Fi / données mobiles). Sert uniquement à INFORMER : l'app garde tout sur le
 * téléphone et fonctionne sans réseau ; seules quelques actions en ont besoin (fond de carte,
 * recherche d'adresse, envoi d'un message…).
 */
import * as Network from 'expo-network';

/** Vrai seulement si le téléphone dit clairement qu'il n'a pas de connexion. */
function looksOffline(state: Network.NetworkState | null | undefined): boolean {
  if (!state) return false;
  return state.isConnected === false || state.isInternetReachable === false;
}

/**
 * Hook : `true` quand le téléphone est hors ligne. Se met à jour tout seul.
 * Tant que l'état n'est pas connu, on considère qu'il y a du réseau (pas de fausse alerte).
 */
export function useIsOffline(): boolean {
  return looksOffline(Network.useNetworkState());
}

/** Même question, posée une fois (hors d'un composant). Ne lève jamais d'erreur. */
export async function isOfflineNow(): Promise<boolean> {
  try {
    return looksOffline(await Network.getNetworkStateAsync());
  } catch {
    return false;
  }
}
