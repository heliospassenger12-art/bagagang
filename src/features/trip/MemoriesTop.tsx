import { router } from 'expo-router';
import type { ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';

import type { PictureStickerId } from '@/domain/postcardPictures';
import type { ID, Trip } from '@/domain/types';
import { goBackOr } from '@/features/planning/planDisplay';
import { t } from '@/i18n';
import { a11yState, Icon, memoryColors, PressableScale, StickerTop, Text, useTheme, type IconName } from '@/ui';

import { CurrentUserChip } from './CurrentUserChip';

export type MemoriesView = 'memories' | 'films' | 'postcards';

const VIEWS: readonly { value: MemoriesView; label: 'photos' | 'films' | 'postcards'; title: 'photosTitle' | 'filmsTitle' | 'postcardsTitle'; icon: IconName; sticker: PictureStickerId; path: (tripId: ID) => string }[] = [
  { value: 'memories', label: 'photos', title: 'photosTitle', icon: 'images', sticker: 'photographer', path: (id) => `/trip/${id}/albums` },
  { value: 'films', label: 'films', title: 'filmsTitle', icon: 'film', sticker: 'filmmaker', path: (id) => `/trip/${id}/montage` },
  { value: 'postcards', label: 'postcards', title: 'postcardsTitle', icon: 'mail', sticker: 'writer', path: (id) => `/trip/${id}/postcards` },
];

/**
 * « Souvenirs » d'un voyage = photos, films souvenirs et cartes postales réunis, chacun sa couleur :
 * une bascule en haut de la page passe de l'un à l'autre, sans empiler d'écran.
 */
export function MemoriesTop({ trip, value, right }: { trip: Trip; value: MemoriesView; right?: ReactNode }) {
  const { spacing, radius } = useTheme();
  const view = VIEWS.find((item) => item.value === value)!;
  const colors = memoryColors[value];
  return (
    <StickerTop
      title={t(`trip.sections.${view.title}`)}
      subtitle={trip.name}
      colors={colors}
      sticker={view.sticker}
      back={() => goBackOr(`/trip/${trip.id}`)}
      right={
        <>
          {right}
          <CurrentUserChip onPhoto ringColor="#FFFFFF" />
        </>
      }>
      <View style={[styles.row, { gap: spacing.sm }]} accessibilityRole="tablist" accessibilityLabel={t('trip.sections.memoriesLabel')} testID="memories-switch">
        {VIEWS.map((item) => {
          const selected = item.value === value;
          const ink = selected ? '#0B1418' : colors.ink;
          return (
            <PressableScale
              key={item.value}
              onPress={() => {
                if (!selected) router.replace(item.path(trip.id));
              }}
              haptic={selected ? undefined : 'selection'}
              accessibilityRole="tab"
              accessibilityLabel={t(`trip.sections.${item.label}`)}
              {...a11yState({ selected })}
              style={[styles.tab, { gap: spacing.xs + 2, borderRadius: radius.xl, backgroundColor: selected ? '#FFFFFF' : '#FFFFFF38' }]}>
              <Icon name={item.icon} size={19} color={ink} />
              <Text variant="subhead" weight="bold" numberOfLines={1} maxFontSizeMultiplier={1.3} style={{ color: ink }}>
                {t(`trip.sections.${item.label}`)}
              </Text>
            </PressableScale>
          );
        })}
      </View>
    </StickerTop>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row' },
  tab: { flex: 1, minHeight: 46, flexDirection: 'row', alignItems: 'center', justifyContent: 'center' },
});
