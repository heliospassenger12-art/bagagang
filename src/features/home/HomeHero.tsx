import { StyleSheet, View } from 'react-native';

import { Gang } from '@/features/start/StartArt';
import { CurrentUserChip } from '@/features/trip/CurrentUserChip';
import { t } from '@/i18n';
import { Icon, KineticTitle, PlaneTrail, PressableScale, Text, useSafeInsets, useTheme, Wordmark } from '@/ui';
import { brand } from '@/ui/brand';

export interface HomeHeroProps {
  /** Prénom affiché dans le bonjour. */
  name: string | null;
  /** Aucun voyage encore : les voyageurs attendent à côté du bouton. */
  first?: boolean;
  onNewTrip: () => void;
  /** Revenir au carrousel des trois pochettes. */
  onBack: () => void;
}

/**
 * Haut de l'accueil, aux couleurs de la marque : le nom, son avatar (« Mon compte »), et un
 * seul bouton, « Nouveau voyage ». La destination se demande sur l'écran suivant, une seule fois.
 */
export function HomeHero({ name, first = false, onNewTrip, onBack }: HomeHeroProps) {
  const { colors, spacing, shadow } = useTheme();
  const insets = useSafeInsets();
  return (
    <View style={[styles.hero, { paddingTop: insets.top + spacing.sm, paddingHorizontal: spacing.xl, paddingBottom: spacing.xl + spacing.xs }]}>
      {/* Prolonge la couleur au-dessus quand on tire la liste vers le bas. */}
      <View style={styles.above} />
      {first ? null : (
        <View style={[styles.plane, { top: insets.top + 50 }]} pointerEvents="none">
          <PlaneTrail width={150} />
        </View>
      )}
      <View style={styles.row}>
        <View style={styles.brand}>
          <PressableScale onPress={onBack} haptic="light" accessibilityRole="button" accessibilityLabel={t('onboarding.backA11y')} style={styles.back} testID="home-back">
            <Icon name="chevron-back" size={26} color={brand.colors.sable} />
          </PressableScale>
          <Wordmark size={27} onDark />
        </View>
        <CurrentUserChip ringColor={brand.colors.sable} />
      </View>
      <View style={first ? styles.first : null}>
        <View style={{ marginTop: spacing.xl, marginBottom: first ? spacing.md : 0, gap: 2, flexShrink: 1 }}>
        <Text variant="callout" weight="medium" style={{ color: brand.colors.sable }}>
          {name ? t('home.hello', { name }) : t('home.helloAnyone')}
        </Text>
        <KineticTitle size={34} color={brand.colors.sable} delay={150}>
          {t('home.go')}
        </KineticTitle>
      </View>
        {first ? <Gang height={104} /> : null}
      </View>
      <PressableScale
        onPress={onNewTrip}
        haptic="light"
        accessibilityRole="button"
        testID="new-trip"
        style={[styles.start, shadow.lg, { backgroundColor: colors.accent, marginTop: first ? spacing.xs : spacing.lg, gap: spacing.sm }]}>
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
  first: { flexDirection: 'row', alignItems: 'flex-end', justifyContent: 'space-between' },
  row: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  brand: { flexDirection: 'row', alignItems: 'center' },
  // Le dessin s'aligne sur la marge, la zone à toucher garde ses 44 points.
  back: { width: 44, height: 44, marginLeft: -12, alignItems: 'center', justifyContent: 'center' },
  start: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', height: 60, borderRadius: 30, paddingHorizontal: 20 },
});
