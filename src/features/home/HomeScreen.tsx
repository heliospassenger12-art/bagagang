import { router, useIsFocused } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useState } from 'react';
import { View } from 'react-native';

import { useTable } from '@/data/db';
import { useSession } from '@/data/session';
import { isUnnamed } from '@/domain/users';
import { ArrivalsCard } from '@/features/account/ArrivalsCard';
import { NewDeviceCard } from '@/features/account/Devices';
import { LoginCodeRow } from '@/features/account/LoginCodeRow';
import { RecoveryRow } from '@/features/account/RecoveryRow';
import { errorMessage } from '@/features/common/errorMessage';
import { OfflineBanner } from '@/features/offline';
import { t } from '@/i18n';
import { createDemoTrip } from '@/services/demo';
import { BrandTitle, useBarColor, useTheme, useToast } from '@/ui';
import { brand } from '@/ui/brand';

import { homeGang } from './homeGang';
import { HomeHero } from './HomeHero';
import { HomeTiles } from './HomeTiles';
import { TripsBoard } from './TripsBoard';
import { useMyTrips } from './useMyTrips';

/**
 * Accueil, épuré (27/12), dans le style des pochettes et d'Explorer (29/12) : « Nouveau voyage » sous l'avion du gang, mes
 * futurs voyages, puis quelques grandes tuiles (`HomeTiles`). Importer, chercher des idées et les anciens voyages sont
 * dans le carrousel (`/start`, chevron en haut) ; réglages, profil et avis dans son avatar.
 */
export function HomeScreen() {
  const { colors, spacing } = useTheme();
  const toast = useToast();
  const focused = useIsFocused();
  useBarColor(focused ? brand.colors.lagon : null);
  const mine = useMyTrips();
  const usersById = useTable('users');
  const { me, myId, empty } = mine;
  const deviceUserId = useSession((state) => state.deviceUserId);
  const [loadingDemo, setLoadingDemo] = useState(false);

  const loadDemo = async () => {
    const ownerId = deviceUserId ?? myId;
    if (!ownerId || loadingDemo) return;
    setLoadingDemo(true);
    try {
      const trip = await createDemoTrip(ownerId);
      toast.show(t('home.demoLoaded'), { tone: 'success' });
      router.push(`/trip/${trip.id}`);
    } catch (error) {
      toast.show(errorMessage(error), { tone: 'danger' });
    } finally {
      setLoadingDemo(false);
    }
  };

  const side = { paddingHorizontal: spacing.lg };
  const top = (
    <>
      <HomeHero
        name={me && !isUnnamed(me) ? me.name : null}
        gang={homeGang(me, mine.current, usersById)}
        compact={mine.current.length > 0}
        onNewTrip={() => router.push('/trip/new')}
        onBack={() => router.push('/start')}
      />
      <View style={[side, { gap: spacing.sm, marginTop: spacing.sm }]}>
        <OfflineBanner />
        <LoginCodeRow />
        <NewDeviceCard />
        <ArrivalsCard />
        <RecoveryRow kind="locked" />
      </View>
      {mine.current.length > 0 ? (
        <BrandTitle size={23} color={colors.text} style={[side, { marginTop: spacing.md, marginBottom: spacing.sm }]}>
          {t('onboarding.ways.future.title')}
        </BrandTitle>
      ) : null}
    </>
  );
  const bottom = (
    <View style={[side, { marginTop: mine.current.length > 0 ? spacing.xs : spacing.md }]}>
      <HomeTiles hasTrips={!empty} onExample={empty ? () => void loadDemo() : null} loadingExample={loadingDemo} />
    </View>
  );

  return (
    <>
      {/* Heure et batterie en clair sur le bandeau ; rendu aux autres écrans dès qu'on quitte l'accueil. */}
      {focused ? <StatusBar style="light" /> : null}
      <TripsBoard when="current" mine={mine} edges={[]} testID="home" top={top} bottom={bottom} />
    </>
  );
}
