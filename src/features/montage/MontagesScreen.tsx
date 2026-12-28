import { router } from 'expo-router';
import { FlatList, StyleSheet, View } from 'react-native';

import { useTripContext, type TripContext } from '@/data/hooks';
import type { Montage } from '@/domain/types';
import { SoonRow } from '@/features/share/SoonRow';
import { MemoriesTop, TripUnavailable } from '@/features/trip';
import { t } from '@/i18n';
import { BrandTitle, Card, EmptyState, Fab, Icon, roundColor, Screen, Text, useTheme, type IconName } from '@/ui';

import { MontageCard } from './MontageCard';
import { montagePath, newMontagePath } from './montagePaths';
import { useVisibleMontages } from './useMontageData';

const HOW_STEPS: { icon: IconName; key: 'howChoose' | 'howPhotos' | 'howCapcut' | 'howBack' }[] = [
  { icon: 'images-outline', key: 'howChoose' },
  { icon: 'albums-outline', key: 'howPhotos' },
  { icon: 'cut-outline', key: 'howCapcut' },
  { icon: 'download-outline', key: 'howBack' },
];

/** Montages du voyage visibles par l'identité affichée (`/trip/[tripId]/montage`). */
export default function MontagesScreen() {
  const ctx = useTripContext();
  if (!ctx) return <TripUnavailable />;
  return <MontagesContent ctx={ctx} />;
}

function MontagesContent({ ctx }: { ctx: TripContext }) {
  const { tripId, trip, me, usersById } = ctx;
  const { colors, spacing, radius } = useTheme();
  // Règle privé / partagé : on ne montre que ce que l'identité affichée a le droit de voir.
  const montages = useVisibleMontages(trip, me);
  const openNew = () => router.push(newMontagePath(tripId));

  const renderMontage = ({ item }: { item: Montage }) => (
    <View style={{ marginBottom: spacing.sm, paddingHorizontal: spacing.lg }}>
      <MontageCard
        montage={item}
        trip={trip}
        me={me}
        ownerName={item.ownerId === me.id ? undefined : (usersById[item.ownerId]?.name ?? '?')}
        onPress={() => router.push(montagePath(tripId, item.id))}
      />
    </View>
  );

  // Sous la liste : le principe en quatre temps, puis ce qui n'est pas encore possible.
  const footer = (
    <View style={{ gap: spacing.md, marginTop: spacing.md, paddingHorizontal: spacing.lg }}>
      <Card elevated={false} padding="md" testID="montage-how">
        <BrandTitle size={20} color={colors.text}>
          {t('montage.list.howTitle')}
        </BrandTitle>
        <View style={{ gap: spacing.sm, marginTop: spacing.md }}>
          {HOW_STEPS.map((step, index) => (
            <View key={step.key} style={[styles.howRow, { gap: spacing.md }]}>
              <View style={[styles.howBubble, { backgroundColor: roundColor(index).fill, borderRadius: radius.md }]}>
                <Icon name={step.icon} size={18} color={roundColor(index).ink} />
              </View>
              <Text variant="subhead" style={styles.flex}>
                {`${index + 1}. ${t(`montage.list.${step.key}`)}`}
              </Text>
            </View>
          ))}
        </View>
      </Card>
      <Card elevated={false} padding="none">
        <SoonRow
          icon="sparkles-outline"
          title={t('montage.list.soonTitle')}
          description={t('montage.list.soonWhy')}
          testID="montage-soon-auto"
        />
      </Card>
    </View>
  );

  return (
    <Screen
      padded={false}
      edges={['bottom']}
      floating={<Fab icon="add" onPress={openNew} accessibilityLabel={t('montage.list.add')} testID="montage-add" />}
      testID="montages-screen">
      <FlatList
        data={montages}
        keyExtractor={(montage) => montage.id}
        renderItem={renderMontage}
        ListHeaderComponent={<MemoriesTop trip={trip} value="films" />}
        ListHeaderComponentStyle={{ marginBottom: spacing.lg }}
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{ paddingBottom: 104 }}
        ListEmptyComponent={
          <EmptyState
            sticker="clapper"
            title={t('montage.list.emptyTitle')}
            message={t('montage.list.emptyMessage')}
            actionLabel={t('montage.list.add')}
            onAction={openNew}
            testID="montages-empty"
          />
        }
        ListFooterComponent={footer}
      />
    </Screen>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  howRow: { flexDirection: 'row', alignItems: 'center' },
  howBubble: { width: 34, height: 34, alignItems: 'center', justifyContent: 'center' },
});
