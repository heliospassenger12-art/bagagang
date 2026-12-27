import { router, useIsFocused } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useState } from 'react';
import { View } from 'react-native';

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
import { Card, Divider, Icon, ListRow, SectionHeader, useBarColor, useTheme, useToast } from '@/ui';
import { brand } from '@/ui/brand';

import { HomeHero } from './HomeHero';
import { InstallRow } from './InstallRow';
import { TopsThumb } from './TopsThumb';
import { TripsBoard } from './TripsBoard';
import { useMyTrips } from './useMyTrips';

/**
 * Accueil, épuré (27/12) : « Nouveau voyage », mes futurs voyages, puis quelques lignes (rejoindre un ami, un exemple
 * avant le premier voyage, les tops, le globe). Importer, chercher des idées et les anciens voyages sont dans le
 * carrousel (`/start`, chevron en haut) ; réglages, profil et avis dans son avatar.
 */
export function HomeScreen() {
  const { spacing } = useTheme();
  const toast = useToast();
  const focused = useIsFocused();
  useBarColor(focused ? brand.colors.lagon : null);
  const mine = useMyTrips();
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
        <View style={{ paddingBottom: empty ? spacing.lg : 0 }}>
          <HomeHero
            name={me && !isUnnamed(me) ? me.name : null}
            first={empty}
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
        </View>
      {mine.current.length > 0 ? <SectionHeader title={t('onboarding.ways.future.title')} style={[side, { marginTop: spacing.md }]} /> : null}
    </>
  );
  const bottom = (
    <View style={side}>
          <SectionHeader title={t('home.more')} />
          <Card padding="none">
            <InstallRow hasTrips={!empty} />
            <ListRow
              title={t('account.join.entry')}
              subtitle={t('home.joinHint')}
              left={<Icon name="people-outline" tone="primary" />}
              onPress={() => router.push('/join')}
              accessibilityLabel={t('account.join.entryA11y')}
              chevron
              testID="open-join"
            />
            <Divider inset={56} />
            {/* L'exemple ne sert qu'avant le premier voyage (ensuite : Réglages). */}
            {empty ? (
              <>
                <ListRow
                  title={t('home.example')}
                  subtitle={t('home.exampleHint')}
                  left={<Icon name="sparkles-outline" tone="primary" />}
                  onPress={() => void loadDemo()}
                  disabled={loadingDemo}
                  chevron
                  testID="load-demo"
                />
                <Divider inset={56} />
              </>
            ) : null}
            <ListRow
              title={t('tops.entry')}
              subtitle={t('tops.entryHint')}
              left={<TopsThumb />}
              onPress={() => router.push('/tops')}
              chevron
              testID="open-tops"
            />
            <Divider inset={56} />
            <ListRow
              title={t('globe.title')}
              subtitle={t('globe.entryHint')}
              left={<Icon name="earth" tone="primary" />}
              onPress={() => router.push('/globe')}
              accessibilityLabel={t('globe.entryA11y')}
              chevron
              testID="open-globe"
            />
          </Card>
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
