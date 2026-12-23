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
  onNewTrip: () => void;
}

/**
 * Haut de l'accueil, aux couleurs de la marque : le nom, son avatar (« Mon compte »), et un
 * seul bouton, « Nouveau voyage ». La destination se demande sur l'écran suivant, une seule fois.
 */
export function HomeHero({ name, caption, onNewTrip }: HomeHeroProps) {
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
          {t('home.go')}
        </BrandTitle>
      </View>
      <PressableScale
        onPress={onNewTrip}
        haptic="light"
        accessibilityRole="button"
        testID="new-trip"
        style={[styles.start, shadow.lg, { backgroundColor: colors.accent, marginTop: spacing.lg, gap: spacing.sm }]}>
        <Icon name="add" size={24} color={colors.onAccent} />
        <Text variant="headline" numberOfLines={1} style={{ color: colors.onAccent }}>
          {t('home.newTrip')}
        </Text>
      </PressableScale>
    </View>
  );
}

const styles = StyleSheet.create({
  hero: { backgroundColor: brand.colors.lagon, borderBottomLeftRadius: 32, borderBottomRightRadius: 32 },
  above: { position: 'absolute', left: 0, right: 0, top: -600, height: 600, backgroundColor: brand.colors.lagon },
  plane: { position: 'absolute', right: 18 },
  row: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  start: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', height: 60, borderRadius: 30, paddingHorizontal: 20 },
});
