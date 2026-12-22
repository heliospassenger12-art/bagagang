import { router } from 'expo-router';
import { StyleSheet, View } from 'react-native';

import type { TripContext } from '@/data/hooks';
import type { TripStatus } from '@/domain/dates';
import { wantsTransportIdeas } from '@/domain/transport';
import { tripTileGroups, type TripTile } from '@/domain/tripTiles';
import { useListsRemaining } from '@/features/checklists/useListsRemaining';
import { t, tn } from '@/i18n';
import { Card, Icon, PressableScale, Text, tileColors, useTheme, type TileColor } from '@/ui';

/** Chaque icône existe en version pleine et en contour (`-outline`). `fill` : couleur de l'intérieur. */
type TileIcon = 'ticket' | 'checkbox' | 'navigate' | 'document-text' | 'images' | 'film' | 'mail' | 'cloud-done';

const TILES: Record<TripTile, { icon: TileIcon; fill: TileColor; title: () => string; hint: () => string; path: string; testID: string }> = {
  tickets: { icon: 'ticket', fill: 'orange', title: () => t('trip.overview.tickets'), hint: () => t('trip.overview.ticketsHint'), path: 'tickets', testID: 'open-tickets' },
  lists: { icon: 'checkbox', fill: 'yellow', title: () => t('trip.overview.lists'), hint: () => t('trip.overview.listsHint'), path: 'lists', testID: 'open-lists' },
  transport: { icon: 'navigate', fill: 'paleYellow', title: () => t('trip.overview.transport'), hint: () => t('transport.entryA11y'), path: 'transport', testID: 'open-transport' },
  papers: { icon: 'document-text', fill: 'white', title: () => t('trip.overview.papers'), hint: () => t('trip.overview.papersHint'), path: 'documents', testID: 'open-papers' },
  photos: { icon: 'images', fill: 'yellow', title: () => t('trip.overview.photos'), hint: () => t('trip.overview.photosHint'), path: 'albums', testID: 'open-photos' },
  films: { icon: 'film', fill: 'white', title: () => t('trip.overview.films'), hint: () => t('trip.overview.montageHint'), path: 'montage', testID: 'open-films' },
  postcards: { icon: 'mail', fill: 'orange', title: () => t('trip.overview.postcards'), hint: () => t('trip.overview.postcardsHint'), path: 'postcards', testID: 'open-postcards' },
  offline: { icon: 'cloud-done', fill: 'white', title: () => t('trip.overview.offline'), hint: () => t('trip.overview.offlineHint'), path: 'offline', testID: 'open-offline' },
};

/** Raccourcis du voyage : deux groupes, une icône et un mot. L'explication reste dans l'annonce VoiceOver. */
export function TripTiles({ ctx, status }: { ctx: TripContext; status: TripStatus }) {
  const { colors, radius, spacing } = useTheme();
  const remaining = useListsRemaining(ctx.tripId);
  return (
    <View style={{ gap: spacing.lg }} testID="trip-shortcuts">
      {tripTileGroups(status, wantsTransportIdeas(ctx.trip)).map((group) => (
        <View key={group.key} style={{ gap: spacing.sm }}>
          <Text variant="title2" accessibilityRole="header">
            {t(`trip.overview.${group.key}`)}
          </Text>
          <Card padding="sm">
            <View style={styles.row}>
              {group.tiles.map((key) => {
                const tile = TILES[key];
                const badge = key === 'lists' && remaining > 0 ? remaining : 0;
                return (
                  <PressableScale
                    key={key}
                    haptic="light"
                    onPress={() => router.push(`/trip/${ctx.tripId}/${tile.path}`)}
                    accessibilityRole="button"
                    accessibilityLabel={`${tile.title()}. ${badge > 0 ? tn('checklists.tabA11y', badge) : tile.hint()}`}
                    style={[styles.tile, { gap: spacing.xs + 2, paddingVertical: spacing.sm }]}
                    testID={tile.testID}>
                    <View style={[styles.icon, { backgroundColor: colors.primarySoft, borderRadius: radius.lg }]}>
                      {/* Icône pleine colorée, puis son contour par-dessus dans la couleur principale. */}
                      <View style={styles.glyph}>
                        <Icon name={tile.icon} size={26} color={tileColors[tile.fill]} />
                        <Icon name={`${tile.icon}-outline`} size={26} tone="primary" style={StyleSheet.absoluteFill} />
                      </View>
                      {badge > 0 ? (
                        <View style={[styles.badge, { backgroundColor: colors.accent, borderColor: colors.surface }]}>
                          <Text variant="caption" weight="bold" style={{ color: colors.onAccent }}>
                            {badge > 99 ? '99+' : badge}
                          </Text>
                        </View>
                      ) : null}
                    </View>
                    <Text variant="footnote" weight="semibold" align="center" numberOfLines={1} adjustsFontSizeToFit>
                      {tile.title()}
                    </Text>
                  </PressableScale>
                );
              })}
            </View>
          </Card>
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row' },
  tile: { flex: 1, alignItems: 'center' },
  icon: { width: 56, height: 56, alignItems: 'center', justifyContent: 'center' },
  glyph: { width: 26, height: 26 },
  badge: { position: 'absolute', top: -6, right: -8, minWidth: 24, height: 22, paddingHorizontal: 5, borderRadius: 11, borderWidth: 2, alignItems: 'center', justifyContent: 'center' },
});
