import { router } from 'expo-router';
import { StyleSheet, View } from 'react-native';

import { INSPIRATION } from '@/data/inspirationThemes';
import { useCurrentUser } from '@/data/hooks';
import { useSession } from '@/data/session';
import { likedCount } from '@/domain/inspiration';
import { t, tn } from '@/i18n';
import { Badge, Button, Icon, InfoButton, PressableScale, RemoteImage, Screen, ScreenHeader, Text, useTheme, type IconName } from '@/ui';

const NONE: readonly string[] = [];

/** « Où partir ? » : dix envies en grandes vignettes ; on touche celle qui attire. */
export function InspirationScreen() {
  const { colors, spacing, radius } = useTheme();
  const me = useCurrentUser();
  const liked = useSession((state) => (me ? state.inspirationLikedByUser?.[me.id] : undefined)) ?? NONE;

  return (
    <Screen
      scroll
      header={
        <ScreenHeader
          title={t('inspiration.title')}
          subtitle={t('inspiration.pick')}
          back
          right={<InfoButton title={t('inspiration.title')} lines={[t('inspiration.help')]} testID="inspiration-info" />}
        />
      }
      testID="inspiration-screen">
      <View style={{ gap: spacing.md, paddingBottom: spacing.xl }}>
        <Button
          title={liked.length > 0 ? `${t('inspiration.ideas')} (${liked.length})` : t('inspiration.ideas')}
          icon="heart-outline"
          variant="secondary"
          onPress={() => router.push('/inspiration/ideas')}
          testID="inspiration-ideas"
        />
        <View style={[styles.grid, { gap: spacing.md }]}>
          {INSPIRATION.map((theme) => {
            const mine = likedCount(theme, liked);
            return (
              <PressableScale
                key={theme.key}
                onPress={() => router.push(`/inspiration/${theme.key}`)}
                accessibilityRole="button"
                accessibilityLabel={t('inspiration.themeA11y', { title: theme.title, count: theme.destinations.length })}
                style={[styles.tile, { borderRadius: radius.lg, backgroundColor: colors.primary }]}
                testID={`inspiration-theme-${theme.key}`}>
                {theme.cover ? (
                  <RemoteImage source={{ uri: theme.cover.url }} style={StyleSheet.absoluteFill} resizeMode="cover" accessibilityIgnoresInvertColors />
                ) : null}
                {mine > 0 ? (
                  <View style={[styles.badge, { top: spacing.sm, right: spacing.sm }]}>
                    <Badge text={tn('inspiration.likedBadge', mine)} tone="accent" />
                  </View>
                ) : null}
                <View style={[styles.caption, { backgroundColor: colors.overlay, padding: spacing.md, gap: spacing.xs }]}>
                  <Icon name={theme.icon as IconName} size={18} color={colors.onMedia} />
                  <Text variant="headline" numberOfLines={2} style={{ color: colors.onMedia }}>
                    {theme.title}
                  </Text>
                </View>
              </PressableScale>
            );
          })}
        </View>
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  grid: { flexDirection: 'row', flexWrap: 'wrap' },
  // Deux vignettes par ligne (l'espace entre elles est retiré de la largeur).
  tile: { width: '47%', flexGrow: 1, height: 170, overflow: 'hidden', justifyContent: 'flex-end' },
  caption: {},
  badge: { position: 'absolute', zIndex: 1 },
});
