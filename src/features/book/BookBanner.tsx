import { router } from 'expo-router';
import { Image, StyleSheet, View } from 'react-native';

import type { ID } from '@/domain/types';
import { t } from '@/i18n';
import { BrandTitle, Icon, memoryColors, PressableScale, Text, useTheme } from '@/ui';
import { STICKER_PICTURES } from '@/ui/stickers';

/** L'entrée du livre : un grand bouton de couleur, là où sont les photos du voyage. */
export function BookBanner({ tripId }: { tripId: ID }) {
  const { spacing, radius } = useTheme();
  const { fill, ink } = memoryColors.all;
  return (
    <PressableScale
      onPress={() => router.push(`/trip/${tripId}/book`)}
      accessibilityRole="button"
      accessibilityLabel={`${t('book.entry')}. ${t('book.entryHint')}`}
      style={[styles.row, { backgroundColor: fill, borderRadius: radius.xl, padding: spacing.md, gap: spacing.md }]}
      testID="book-banner">
      <Image source={STICKER_PICTURES.scrapbook} resizeMode="contain" style={styles.art} />
      <View style={styles.flex}>
        <BrandTitle size={20} color={ink}>
          {t('book.entry')}
        </BrandTitle>
        <Text variant="footnote" weight="semibold" style={{ color: ink }}>
          {t('book.entryHint')}
        </Text>
      </View>
      <Icon name="chevron-forward" size={20} color={ink} />
    </PressableScale>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center' },
  flex: { flex: 1 },
  art: { width: 84, height: 66 },
});
