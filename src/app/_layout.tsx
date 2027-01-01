import { ThemeProvider, usePathname } from 'expo-router';
import { Stack } from 'expo-router/stack';
import * as SplashScreen from 'expo-splash-screen';
import { useCallback, useEffect, useState } from 'react';
import { Platform, StyleSheet, View } from 'react-native';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { KeyboardProvider } from 'react-native-keyboard-controller';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import { useStorageLocked, useStoresHydrated } from '@/data/hydration';
import { useSession } from '@/data/session';
import { AppLockGate } from '@/features/common/AppLockGate';
import { InAppGate } from '@/features/common/InAppGate';
import { WebLockGate } from '@/features/common/WebLockGate';
import { StorageLockedScreen } from '@/features/common/StorageLockedScreen';
import { useBackgroundTasks } from '@/features/common/useBackgroundTasks';
import { PositionSender } from '@/features/position/usePositions';
import { LaunchVideo } from '@/features/launch/LaunchVideo';
import { noteOpening } from '@/features/start/opening';
import { StartVeil } from '@/features/start/StartVeil';
import { AppThemeProvider, navigationTheme, ToastProvider, useTheme } from '@/ui';

// Écran de secours si un écran plante : jamais de page blanche, les données restent en place.
export { AppErrorScreen as ErrorBoundary } from '@/features/common/AppErrorScreen';

// L'écran de démarrage reste affiché tant que les données enregistrées ne sont pas relues.
SplashScreen.preventAutoHideAsync().catch(() => {
  // Déjà masqué ou indisponible (navigateur) : sans conséquence.
});

/**
 * Navigation principale, une fois le thème disponible.
 * Tant que l'accueil n'est pas terminé, toutes les routes de l'app renvoient
 * vers `/onboarding` ; dès qu'il l'est (ou après une réinitialisation), la
 * bascule se fait toute seule.
 */
function RootNavigator() {
  const theme = useTheme();
  const hydrated = useStoresHydrated();
  // Données chiffrées que l'appareil ne rend pas encore : on le dit, on n'écrit rien par-dessus.
  const storageLocked = useStorageLocked();
  const pathname = usePathname();
  const onboardingDone = useSession((state) => state.onboardingDone);
  // Le film d'ouverture par-dessus l'app, une fois par lancement. Sur le site, il a commencé avant elle : ici, on attend qu'il s'efface.
  const [launching, setLaunching] = useState(true);
  const launched = useCallback(() => setLaunching(false), []);

  // Notifications, rappels du planning, messages en attente (ne fait rien avant la relecture des données).
  useBackgroundTasks();

  useEffect(() => {
    if (hydrated || storageLocked) SplashScreen.hide();
  }, [hydrated, storageLocked]);

  if (storageLocked && !hydrated) return <StorageLockedScreen />;

  // Avant la relecture, on ne sait pas encore si l'accueil a été fait : on n'affiche aucune route.
  if (!hydrated) return <View style={[styles.root, { backgroundColor: theme.colors.background }]} />;

  // Avant le premier écran : lui saura s'il s'agit de l'ouverture de l'app.
  noteOpening(pathname, onboardingDone);

  return (
    <ThemeProvider value={navigationTheme(theme)}>
      <ToastProvider>
        <PositionSender />
        <Stack
          screenOptions={{
            // Chaque écran affiche son propre en-tête (`ScreenHeader`).
            headerShown: false,
            contentStyle: { backgroundColor: theme.colors.background },
          }}>
          <Stack.Protected guard={onboardingDone} redirectTo="onboarding">
            <Stack.Screen name="index" />
            <Stack.Screen name="settings" />
            <Stack.Screen name="tutorial" />
            {/* Vient de la gauche, comme un retour. Pas de geste du bord : glisser fait tourner le carrousel. */}
            <Stack.Screen name="start" options={{ animation: 'slide_from_left', gestureEnabled: false }} />
            <Stack.Screen name="past" />
            <Stack.Screen name="profile" />
            <Stack.Screen name="avatar" />
            <Stack.Screen name="memories" />
            <Stack.Screen name="suggestions" />
            <Stack.Screen name="account" />
            <Stack.Screen name="join" />
            <Stack.Screen name="feedback" />
            <Stack.Screen name="inspiration" />
            <Stack.Screen name="tops" />
            <Stack.Screen name="trails" />
            {/* Pas de présentation « modale » : sur iPhone, les messages (toasts) seraient cachés dessous. */}
            <Stack.Screen name="trip/new" />
            <Stack.Screen name="trip/[tripId]" />
          </Stack.Protected>
          <Stack.Screen name="onboarding" options={{ animation: 'fade', gestureEnabled: false }} />
          {/* Lien d'invitation : ouvert même avant l'accueil, pour garder le code. */}
          <Stack.Screen name="rejoindre/[code]" />
          <Stack.Screen name="dev/ui" />
        </Stack>
        <StartVeil />
        <InAppGate />
        {launching ? <LaunchVideo onDone={launched} /> : null}
        {/* Verrou de l'app (Réglages › Sécurité) : par-dessus tout le reste. */}
        {Platform.OS === 'web' ? <WebLockGate /> : <AppLockGate />}
      </ToastProvider>
    </ThemeProvider>
  );
}

/** Mise en page racine : installe, dans l'ordre, les gestes, les marges de sécurité, le clavier et le thème. */
export default function RootLayout() {
  return (
    <GestureHandlerRootView style={styles.root}>
      <SafeAreaProvider>
        <KeyboardProvider>
          {/* `AppThemeProvider` règle aussi la couleur de la barre d'état (heure, batterie). */}
          <AppThemeProvider>
            <RootNavigator />
          </AppThemeProvider>
        </KeyboardProvider>
      </SafeAreaProvider>
    </GestureHandlerRootView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
});
