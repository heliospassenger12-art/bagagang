import { useState } from 'react';
import { StyleSheet, View } from 'react-native';

import type { FarPark } from '@/domain/farParks';
import { t } from '@/i18n';
import { Card, Icon, InfoButton, PressableScale, Text, useTheme } from '@/ui';

import { kindLabel } from './discoverDisplay';
import { PlaceThumb } from './PlaceThumb';

/**
 * « À une journée d'ici » : grands parcs de loisirs entre 25 et 150 km (hors du rayon des idées).
 * Distance à vol d'oiseau, toujours dite. Ni prix ni horaires : la fiche renvoie aux sources.
 */
export function FarParksBlock({ items, onOpen }: { items: readonly FarPark[]; onOpen: (placeId: string) => void }) {
  const { spacing, colors } = useTheme();
  const [open, setOpen] = useState(false);
  if (items.length === 0) return null;
  return (
    <View style={{ gap: spacing.sm }} testID="far-parks">
      <PressableScale
        onPress={() => setOpen(!open)}
        accessibilityRole="button"
        accessibilityState={{ expanded: open }}
        accessibilityLabel={t('discover.farParks.title')}
        testID="far-parks-toggle">
        <Card style={{ backgroundColor: colors.primarySoft }} elevated={false}>
          <View style={[styles.row, { gap: spacing.md }]}>
            <Icon name="balloon-outline" size={22} tone="primary" />
            <View style={styles.flex}>
              <Text variant="headline">{t('discover.farParks.title')}</Text>
              <Text variant="footnote" tone="secondary" numberOfLines={1}>
                {items.map((item) => item.place.name).join(' · ')}
              </Text>
            </View>
            <InfoButton title={t('discover.farParks.title')} lines={[t('discover.farParks.info')]} />
            <Icon name={open ? 'chevron-up' : 'chevron-down'} size={18} tone="tertiary" />
          </View>
        </Card>
      </PressableScale>
      {open ? (
      <Card padding="none">
        {items.map((item, index) => (
          <PressableScale
            key={item.place.id}
            onPress={() => onOpen(item.place.id)}
            accessibilityRole="button"
            accessibilityLabel={t('discover.farParks.a11y', { name: item.place.name, kind: kindLabel(item.place.kind), km: item.km })}
            testID={`far-park-${index}`}>
            <View
              style={[
                styles.row,
                { gap: spacing.md, padding: spacing.md, borderTopColor: colors.border, borderTopWidth: index === 0 ? 0 : StyleSheet.hairlineWidth },
              ]}>
              <PlaceThumb place={item.place} size={56} />
              <View style={styles.flex}>
                <Text variant="headline" numberOfLines={2}>
                  {item.place.name}
                </Text>
                <Text variant="footnote" tone="secondary">
                  {t('discover.farParks.line', { kind: kindLabel(item.place.kind), km: item.km })}
                </Text>
              </View>
              <Icon name="chevron-forward" size={18} tone="tertiary" />
            </View>
          </PressableScale>
        ))}
      </Card>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center' },
  flex: { flex: 1 },
});
