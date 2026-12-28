import { useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { TOP_COVERS } from '@/data/catalog/tops/covers';
import { photoCredit } from '@/domain/placePhotos';
import { TOP_GROUPS, TOP_KINDS } from '@/domain/tops';
import { t } from '@/i18n';
import { openOfficialLink } from '@/services/officialLinks';
import { Card, Icon, InfoButton, ListRow, Screen, ScreenHeader, SectionHeader, Sheet, useTheme } from '@/ui';

import { COVERS, KindTile } from './TopKindTile';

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

const styles = StyleSheet.create({ grid: { flexDirection: 'row', flexWrap: 'wrap' } });
