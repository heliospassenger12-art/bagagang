import { router } from 'expo-router';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { TOP_COVERS } from '@/data/catalog/tops/covers';
import { pairs } from '@/domain/pairs';
import { photoCredit } from '@/domain/placePhotos';
import { TOP_GROUPS, TOP_KINDS, type TopGroup, type TopKind } from '@/domain/tops';
import { t } from '@/i18n';
import { openOfficialLink } from '@/services/officialLinks';
import { Card, CategoryTiles, Icon, InfoButton, ListRow, Screen, ScreenHeader, Sheet, SurpriseTile, useTheme } from '@/ui';

import { COVERS, KindTile } from './TopKindTile';
import { GROUP_ICONS } from './topKinds';

type Shown = 'all' | TopGroup;

/** « Les tops » : comme « Quelle carte postale ? », une question, « Surprends-moi », puis de grandes images encadrées, deux par ligne. */
export function TopKindsScreen() {
  const { spacing } = useTheme();
  const [credits, setCredits] = useState(false);
  const [shown, setShown] = useState<Shown>('all');
  const kinds: readonly TopKind[] = shown === 'all' ? TOP_KINDS : (TOP_GROUPS.find((group) => group.key === shown)?.kinds ?? TOP_KINDS);
  return (
    <Screen
      scroll
      header={
        <ScreenHeader
          look="tops"
          sticker="sunsetIsle"
          large
          title={t('tops.pick')}
          subtitle={t('tops.pickHint')}
          back
          right={<InfoButton title={t('tops.title')} lines={[t('tops.info'), t('tops.infoAdvice')]} testID="tops-info" />}
        />
      }
      testID="top-kinds-screen">
      <View style={{ gap: spacing.md, paddingTop: spacing.sm, paddingBottom: spacing.xl }}>
        <CategoryTiles<Shown>
          options={[
            { value: 'all', label: t('tops.all'), icon: 'grid-outline', testID: 'tops-group-all' },
            ...TOP_GROUPS.map(({ key }) => ({ value: key, label: t(`tops.groups.${key}`), icon: GROUP_ICONS[key], testID: `tops-group-${key}` })),
          ]}
          value={shown}
          onChange={setShown}
          accessibilityLabel={t('tops.title')}
        />
        <SurpriseTile
          title={t('tops.surprise')}
          hint={t('tops.surpriseHint')}
          sticker="hotAir"
          onPress={() => router.push(`/tops/${kinds[Math.floor(Math.random() * kinds.length)]}`)}
          testID="tops-surprise"
        />
        {pairs(kinds).map(([left, right]) => (
          <View key={left} style={[styles.row, { gap: spacing.md }]}>
            <KindTile kind={left} />
            {right ? <KindTile kind={right} /> : <View style={styles.hole} />}
          </View>
        ))}
        <Card padding="none">
          <ListRow title={t('tops.credits')} left={<Icon name="camera-outline" tone="primary" />} onPress={() => setCredits(true)} chevron testID="tops-credits" />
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

const styles = StyleSheet.create({ row: { flexDirection: 'row' }, hole: { flex: 1 } });
