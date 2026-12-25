import { router } from 'expo-router';
import type { ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';

import { INSPIRATION } from '@/data/inspirationThemes';
import { StartArt } from '@/features/start/StartArt';
import { START_PATHS } from '@/features/start/startPaths';
import { t } from '@/i18n';
import { PressableScale, RemoteImage, Text, useTheme } from '@/ui';

const PICTURE = 116;

/** Les deux autres façons de commencer, à côté de « Nouveau voyage » : importer ses réservations, chercher des idées. */
export function StartTiles() {
  const { spacing } = useTheme();
  const cover = INSPIRATION.find((theme) => theme.cover)?.cover ?? null;
  return (
    <View style={[styles.row, { gap: spacing.md }]}>
      <Tile title={t('home.booked')} hint={t('home.bookedHint')} onPress={() => router.push(START_PATHS.import)} testID="open-import">
        <StartArt art="import" height={PICTURE} />
      </Tile>
      <Tile
        title={t('inspiration.title')}
        hint={t('inspiration.entryHint')}
        label={t('inspiration.entryA11y')}
        onPress={() => router.push(START_PATHS.ideas)}
        testID="open-inspiration">
        {/* Illustration embarquée dessous : sans réseau, la tuile n'est jamais vide. */}
        <StartArt art="ideas" height={PICTURE} />
        {cover ? <RemoteImage source={{ uri: cover.url }} style={styles.image} resizeMode="cover" accessibilityIgnoresInvertColors /> : null}
      </Tile>
    </View>
  );
}

function Tile({ title, hint, label, onPress, testID, children }: {
  title: string;
  hint: string;
  /** Lu par VoiceOver ; par défaut le titre et la phrase. */
  label?: string;
  onPress: () => void;
  testID: string;
  children: ReactNode;
}) {
  const { colors, spacing, radius, shadow } = useTheme();
  return (
    <PressableScale
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={label ?? `${title}. ${hint}`}
      testID={testID}
      style={[styles.tile, shadow.md, { borderRadius: radius.xl, backgroundColor: colors.surface }]}>
      <View style={[styles.picture, { borderTopLeftRadius: radius.xl, borderTopRightRadius: radius.xl }]}>{children}</View>
      <View style={{ padding: spacing.md }}>
        <Text variant="headline" numberOfLines={2}>
          {title}
        </Text>
        <Text variant="footnote" tone="secondary" numberOfLines={2}>
          {hint}
        </Text>
      </View>
    </PressableScale>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row' },
  tile: { flex: 1 },
  picture: { height: PICTURE, overflow: 'hidden' },
  image: { position: 'absolute', left: 0, top: 0, width: '100%', height: '100%' },
});
