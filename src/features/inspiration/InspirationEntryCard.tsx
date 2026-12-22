import { router } from 'expo-router';
import { Image, StyleSheet, View } from 'react-native';

import { INSPIRATION } from '@/data/inspirationThemes';
import { t } from '@/i18n';
import { Icon, PressableScale, Text, useTheme } from '@/ui';

/** Entrée « Où partir ? » de l'accueil : une grande photo qui donne envie, même sans aucun voyage. */
export function InspirationEntryCard() {
  const { colors, spacing, radius } = useTheme();
  const cover = INSPIRATION.find((theme) => theme.cover)?.cover ?? null;
  return (
    <PressableScale
      onPress={() => router.push('/inspiration')}
      accessibilityRole="button"
      accessibilityLabel={t('inspiration.entryA11y')}
      style={[styles.card, { borderRadius: radius.lg, backgroundColor: colors.primary }]}
      testID="open-inspiration">
      {cover ? <Image source={{ uri: cover.url }} style={StyleSheet.absoluteFill} resizeMode="cover" accessibilityIgnoresInvertColors /> : null}
      <View style={[styles.caption, { backgroundColor: colors.overlay, padding: spacing.lg, gap: 2 }]}>
        <View style={[styles.row, { gap: spacing.sm }]}>
          <Icon name="compass" size={22} color={colors.onMedia} />
          <Text variant="title2" style={{ color: colors.onMedia }}>
            {t('inspiration.title')}
          </Text>
          <View style={styles.flex} />
          <Icon name="chevron-forward" size={20} color={colors.onMedia} />
        </View>
        <Text variant="subhead" style={{ color: colors.onMedia }}>
          {t('inspiration.entryHint')}
        </Text>
      </View>
    </PressableScale>
  );
}

const styles = StyleSheet.create({
  card: { height: 132, overflow: 'hidden', justifyContent: 'flex-end', alignSelf: 'stretch' },
  caption: {},
  row: { flexDirection: 'row', alignItems: 'center' },
  flex: { flex: 1 },
});
