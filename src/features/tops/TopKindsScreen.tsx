import { router } from 'expo-router';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { TOP_COVERS } from '@/data/catalog/tops/covers';
import { decodeCommonsPhoto, photoCredit, thumbUrl, type PlacePhoto } from '@/domain/placePhotos';
import { TOP_GROUPS, TOP_KINDS, type TopKind } from '@/domain/tops';
import { t } from '@/i18n';
import { openOfficialLink } from '@/services/officialLinks';
import { Card, Icon, InfoButton, ListRow, PressableScale, RemoteImage, Screen, ScreenHeader, SectionHeader, Sheet, Text, useTheme } from '@/ui';

import { TOP_ICONS } from './topKinds';

const COVERS = Object.fromEntries(
  TOP_KINDS.map((kind) => {
    const { photo } = TOP_COVERS[kind];
    return [kind, photo ? decodeCommonsPhoto(photo) : null];
  }),
) as Record<TopKind, PlacePhoto | null>;

/** « Les tops » : toutes les catégories en tuiles photo, rangées par famille. On touche celle qui attire. */
export function TopKindsScreen() {
  const { spacing } = useTheme();
  const [credits, setCredits] = useState(false);
  return (
    <Screen
      scroll
      header={
        <ScreenHeader
          title={t('tops.title')}
          subtitle={t('tops.pick')}
          back
          right={<InfoButton title={t('tops.title')} lines={[t('tops.info'), t('tops.infoAdvice')]} testID="tops-info" />}
        />
      }
      testID="top-kinds-screen">
      <View style={{ paddingBottom: spacing.xl }}>
        {TOP_GROUPS.map((group, index) => (
          <View key={group.key}>
            <SectionHeader title={t(`tops.groups.${group.key}`)} style={index === 0 ? { marginTop: spacing.sm } : undefined} />
            <View style={[styles.grid, { gap: spacing.md }]}>
              {group.kinds.map((kind) => (
                <KindTile key={kind} kind={kind} />
              ))}
            </View>
          </View>
        ))}
        <Card padding="none" style={{ marginTop: spacing.xl }}>
          <ListRow
            title={t('tops.credits')}
            left={<Icon name="camera-outline" tone="primary" />}
            onPress={() => setCredits(true)}
            chevron
            testID="tops-credits"
          />
        </Card>
      </View>
      <Sheet visible={credits} onClose={() => setCredits(false)} title={t('tops.credits')} scroll testID="tops-credits-sheet">
        <Card padding="none" elevated={false}>
          {TOP_KINDS.map((kind) => {
            const cover = COVERS[kind];
            return cover ? (
              <ListRow
                key={kind}
                title={TOP_COVERS[kind].name}
                subtitle={photoCredit(cover)}
                onPress={() => void openOfficialLink(cover.pageUrl)}
              />
            ) : null;
          })}
        </Card>
      </Sheet>
    </Screen>
  );
}

function KindTile({ kind }: { kind: TopKind }) {
  const { colors, radius, spacing } = useTheme();
  const cover = COVERS[kind];
  const label = t(`tops.kinds.${kind}`);
  return (
    <PressableScale
      onPress={() => router.push(`/tops/${kind}`)}
      accessibilityRole="button"
      accessibilityLabel={label}
      style={[styles.tile, { borderRadius: radius.lg, backgroundColor: colors.primary }]}
      testID={`top-kind-${kind}`}>
      {cover ? <RemoteImage source={{ uri: thumbUrl(cover, 500) }} style={StyleSheet.absoluteFill} resizeMode="cover" accessibilityIgnoresInvertColors /> : null}
      <View style={[styles.caption, { backgroundColor: colors.overlay, paddingHorizontal: spacing.md, paddingVertical: spacing.sm, gap: spacing.sm }]}>
        <Icon name={TOP_ICONS[kind]} size={18} color={colors.onMedia} />
        <Text variant="subhead" weight="semibold" numberOfLines={2} style={[styles.label, { color: colors.onMedia }]}>
          {label}
        </Text>
      </View>
    </PressableScale>
  );
}

const styles = StyleSheet.create({
  grid: { flexDirection: 'row', flexWrap: 'wrap' },
  tile: { width: '47%', flexGrow: 1, height: 128, overflow: 'hidden', justifyContent: 'flex-end' },
  caption: { flexDirection: 'row', alignItems: 'center' },
  label: { flex: 1 },
});
