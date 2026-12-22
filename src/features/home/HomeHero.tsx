import { StyleSheet, View } from 'react-native';

import { CurrentUserChip } from '@/features/trip/CurrentUserChip';
import { t } from '@/i18n';
import { BrandTitle, Icon, PlaneTrail, PressableScale, Text, useSafeInsets, useTheme, Wordmark } from '@/ui';
import { brand } from '@/ui/brand';

export interface HomeHeroProps {
  /** Prénom affiché dans le bonjour. */
  name: string;
  /** Phrase à la place du bonjour (« Voyages de Léa », quand on regarde l'app comme quelqu'un d'autre). */
  caption?: string;
  onWhere: () => void;
}

/**
 * Haut de l'accueil, aux couleurs de la marque : le nom, son avatar (« Mon compte »), et LA question
 * de l'app, « Où allez-vous ? ». Toucher la barre ouvre « Nouveau voyage », prêt à écrire.
 */
export function HomeHero({ name, caption, onWhere }: HomeHeroProps) {
  const { colors, spacing, shadow } = useTheme();
  const insets = useSafeInsets();
  return (
    <View style={[styles.hero, { paddingTop: insets.top + spacing.sm, paddingHorizontal: spacing.xl, paddingBottom: spacing.xl + spacing.xs }]}>
      {/* Prolonge la couleur au-dessus quand on tire la liste vers le bas. */}
      <View style={styles.above} />
      <View style={[styles.plane, { top: insets.top + 50 }]} pointerEvents="none">
        <PlaneTrail width={150} />
      </View>
      <View style={styles.row}>
        <Wordmark size={27} onDark />
        <CurrentUserChip ringColor={brand.colors.sable} />
      </View>
      <View style={{ marginTop: spacing.xl, gap: 2 }}>
        <Text variant="callout" weight="medium" style={{ color: brand.colors.sable }}>
          {caption ?? t('home.hello', { name })}
        </Text>
        <BrandTitle size={34} color={brand.colors.sable}>
          {t('home.where')}
        </BrandTitle>
      </View>
      <PressableScale
        onPress={onWhere}
        haptic="light"
        accessibilityRole="button"
        accessibilityLabel={t('home.whereA11y')}
        testID="new-trip"
        style={[styles.search, shadow.lg, { backgroundColor: colors.surface, marginTop: spacing.lg, paddingLeft: spacing.lg, gap: spacing.sm }]}>
        <Icon name="search" size={20} tone="primary" />
        <Text variant="body" tone="secondary" numberOfLines={1} style={styles.flex}>
          {t('home.wherePlaceholder')}
        </Text>
        <View style={[styles.go, { backgroundColor: colors.accent }]}>
          <Icon name="arrow-forward" size={22} color={colors.onAccent} />
        </View>
      </PressableScale>
    </View>
  );
}

const styles = StyleSheet.create({
  hero: { backgroundColor: brand.colors.lagon, borderBottomLeftRadius: 32, borderBottomRightRadius: 32 },
  above: { position: 'absolute', left: 0, right: 0, top: -600, height: 600, backgroundColor: brand.colors.lagon },
  plane: { position: 'absolute', right: 18 },
  row: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  search: { flexDirection: 'row', alignItems: 'center', height: 60, borderRadius: 30, paddingRight: 7 },
  go: { width: 46, height: 46, borderRadius: 23, alignItems: 'center', justifyContent: 'center' },
  flex: { flex: 1 },
});
