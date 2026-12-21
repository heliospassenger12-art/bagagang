import { router } from 'expo-router';
import { StyleSheet, View } from 'react-native';

import type { MemoryFilter } from '@/domain/memories';
import type { Trip } from '@/domain/types';
import { newMontagePath } from '@/features/montage';
import { newPostcardPath } from '@/features/postcards';
import { t, type TKey } from '@/i18n';
import { Card, Divider, Icon, ListRow, Text, useTheme, type IconName } from '@/ui';

import { tripAlbumsPath, tripPath } from './memoriesPaths';

export interface MemoryShortcutsProps {
  /** Voyage proposé (en cours, sinon le prochain, sinon le dernier). */
  trip: Pick<Trip, 'id' | 'name'>;
  /** Filtre affiché : le raccourci qui lui correspond passe en premier. */
  filter: MemoryFilter;
}

type ShortcutId = 'recap' | 'postcard' | 'montage' | 'albums' | 'trip';

interface Shortcut {
  id: ShortcutId;
  icon: IconName;
  title: TKey;
  hint: TKey;
  href: (tripId: string) => string;
}

const SHORTCUTS: Record<ShortcutId, Shortcut> = {
  recap: {
    id: 'recap',
    icon: 'sparkles-outline',
    title: 'recap.entry',
    hint: 'recap.entryHint',
    href: (tripId) => `/trip/${tripId}/recap`,
  },
  postcard: {
    id: 'postcard',
    icon: 'mail-outline',
    title: 'memories.shortcuts.postcard',
    hint: 'memories.shortcuts.postcardHint',
    href: (tripId) => newPostcardPath(tripId),
  },
  montage: {
    id: 'montage',
    icon: 'film-outline',
    title: 'memories.shortcuts.montage',
    hint: 'memories.shortcuts.montageHint',
    href: (tripId) => newMontagePath(tripId),
  },
  albums: {
    id: 'albums',
    icon: 'images-outline',
    title: 'memories.shortcuts.albums',
    hint: 'memories.shortcuts.albumsHint',
    href: tripAlbumsPath,
  },
  trip: {
    id: 'trip',
    icon: 'airplane-outline',
    title: 'memories.shortcuts.trip',
    hint: 'memories.shortcuts.tripHint',
    href: tripPath,
  },
};

/** Raccourcis proposés selon le filtre vide : ce qui permet de créer CE type de souvenir d'abord. */
const ORDER: Record<MemoryFilter, readonly ShortcutId[]> = {
  all: ['recap', 'albums', 'postcard', 'montage', 'trip'],
  postcards: ['postcard', 'albums'],
  videos: ['montage', 'albums'],
  albums: ['albums', 'trip'],
  favorites: ['albums'],
};

/** Raccourcis d'un état vide : créer une carte, un montage, ouvrir les albums ou le voyage. */
export function MemoryShortcuts({ trip, filter }: MemoryShortcutsProps) {
  const { colors, spacing, radius } = useTheme();
  const shortcuts = ORDER[filter].map((id) => SHORTCUTS[id]);

  return (
    <View style={{ gap: spacing.sm }} testID="memories-shortcuts">
      <Text variant="footnote" weight="semibold" tone="secondary" style={{ paddingHorizontal: spacing.xs }}>
        {t('memories.shortcuts.inTrip', { trip: trip.name })}
      </Text>
      <Card padding="none">
        {shortcuts.map((shortcut, index) => (
          <View key={shortcut.id}>
            {index > 0 ? <Divider inset={spacing.lg + 40 + spacing.md} /> : null}
            <ListRow
              title={t(shortcut.title)}
              subtitle={t(shortcut.hint)}
              left={
                <View style={[styles.icon, { backgroundColor: colors.primarySoft, borderRadius: radius.md }]}>
                  <Icon name={shortcut.icon} size={22} tone="primary" />
                </View>
              }
              chevron
              onPress={() => router.push(shortcut.href(trip.id))}
              testID={`memories-shortcut-${shortcut.id}`}
            />
          </View>
        ))}
      </Card>
    </View>
  );
}

const styles = StyleSheet.create({
  icon: { width: 40, height: 40, alignItems: 'center', justifyContent: 'center' },
});
