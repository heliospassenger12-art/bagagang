import { useRef } from 'react';
import { StyleSheet, View } from 'react-native';

import type { FarPark } from '@/domain/farParks';
import { t } from '@/i18n';
import { Card, Icon, InfoButton, PressableScale, Sheet, Text, useTheme } from '@/ui';

import { kindLabel } from './discoverDisplay';
import { PlaceThumb } from './PlaceThumb';

export interface FarParksSheetProps {
  visible: boolean;
  onClose: () => void;
  items: readonly FarPark[];
  onOpen: (placeId: string) => void;
}

/**
 * « À une journée d'ici » : grands parcs de loisirs entre 25 et 150 km (hors du rayon des idées).
 * Distance à vol d'oiseau, toujours dite. Ni prix ni horaires : la fiche renvoie aux sources.
 */
export function FarParksSheet({ visible, onClose, items, onOpen }: FarParksSheetProps) {
  const { spacing, colors } = useTheme();
  // La fiche s'ouvre une fois la feuille vraiment fermée : sinon elle resterait par-dessus sur iPhone.
  const chosen = useRef<string | null>(null);
  const openChosen = () => {
    const placeId = chosen.current;
    chosen.current = null;
    if (placeId) onOpen(placeId);
  };
  return (
    <Sheet visible={visible} onClose={onClose} onClosed={openChosen} title={t('discover.farParks.title')} scroll testID="far-parks">
      <View style={{ gap: spacing.sm }}>
        <View style={[styles.row, { gap: spacing.sm }]}>
          <Text variant="footnote" tone="secondary" style={styles.flex}>
            {t('discover.farParks.hint')}
          </Text>
          <InfoButton title={t('discover.farParks.title')} lines={[t('discover.farParks.info')]} testID="far-parks-info" />
        </View>
        <Card padding="none" elevated={false}>
          {items.map((item, index) => (
            <PressableScale
              key={item.place.id}
              onPress={() => {
                chosen.current = item.place.id;
                onClose();
              }}
              accessibilityRole="button"
              accessibilityLabel={t('discover.farParks.a11y', { name: item.place.name, kind: kindLabel(item.place.kind, item.place.topKind, item.place.name), km: item.km })}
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
                    {t('discover.farParks.line', { kind: kindLabel(item.place.kind, item.place.topKind, item.place.name), km: item.km })}
                  </Text>
                </View>
                <Icon name="chevron-forward" size={18} tone="tertiary" />
              </View>
            </PressableScale>
          ))}
        </Card>
      </View>
    </Sheet>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center' },
  flex: { flex: 1 },
});
