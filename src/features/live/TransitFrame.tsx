import { router } from 'expo-router';
import type { ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, { FadeInDown } from 'react-native-reanimated';

import { MapButtons } from '@/features/earth/MapButtons';
import { t } from '@/i18n';
import { elevation, IconButton, useSafeInsets, useTheme } from '@/ui';

import type { TransitStage } from './useTransitStage';

interface TransitFrameProps {
  stage: TransitStage;
  /** La carte, qui prend tout l'écran sous le reste. */
  map: ReactNode;
  onZoom: (factor: number) => void;
  /** Revient au logement s'il y en a un, sinon au centre-ville. */
  onHome: () => void;
  hasLodging: boolean;
  onLocate: () => void;
  /** En haut, à côté du retour : la ville et ce qu'on en sait. */
  status: ReactNode;
  /** Le tri par genre de transport (rien s'il n'y en a qu'un). */
  filters: ReactNode;
  card: ReactNode;
  /** Ce que montre la fiche : la suivante arrive en glissant. */
  shown: string;
  /** Feuilles qui s'ouvrent par-dessus. */
  children?: ReactNode;
  testID: string;
}

/** Le cadre commun à « En direct » et au plan des lignes : la carte, ses boutons, la barre du haut, la fiche du bas. */
export function TransitFrame({ stage, map, onZoom, onHome, hasLodging, onLocate, status, filters, card, shown, children, testID }: TransitFrameProps) {
  const theme = useTheme();
  const { colors, spacing } = theme;
  const insets = useSafeInsets();
  const { night, toggleNight, flat, topHeight, onTopLayout, onCardLayout } = stage;
  return (
    <View style={[styles.fill, { backgroundColor: colors.background }]} testID={testID}>
      {map}
      {flat ? null : (
        <View style={[styles.floating, { right: spacing.md, top: topHeight + spacing.xs, gap: spacing.sm }]} pointerEvents="box-none">
          <MapButtons
            buttons={[
              { icon: 'add', label: t('live.zoomIn'), onPress: () => onZoom(2), testID: 'live-zoom-in' },
              { icon: 'remove', label: t('live.zoomOut'), onPress: () => onZoom(1 / 2), testID: 'live-zoom-out' },
              { icon: hasLodging ? 'home-outline' : 'business-outline', label: t(hasLodging ? 'live.home' : 'live.center'), onPress: onHome, testID: 'live-home' },
            ]}
          />
          <MapButtons
            buttons={[
              { icon: 'locate', label: t('live.locate'), onPress: onLocate, testID: 'live-locate' },
              { icon: night ? 'sunny' : 'moon', label: t(night ? 'live.toDay' : 'live.toNight'), onPress: toggleNight, testID: 'live-night' },
            ]}
          />
        </View>
      )}
      <View style={[styles.floating, { left: spacing.md, right: spacing.md, bottom: spacing.sm + insets.bottom }]} onLayout={onCardLayout} pointerEvents="box-none">
        <Animated.View key={shown} entering={FadeInDown.duration(200)}>
          {card}
        </Animated.View>
      </View>
      <View style={[styles.top, { paddingTop: insets.top + spacing.sm, paddingHorizontal: spacing.lg }]} onLayout={onTopLayout} pointerEvents="box-none">
        <View style={[styles.row, { gap: spacing.sm }]} pointerEvents="box-none">
          <IconButton
            icon="chevron-back"
            size="lg"
            onPress={() => (router.canGoBack() ? router.back() : router.replace('/'))}
            accessibilityLabel={t('common.back')}
            style={[elevation(theme, 'md'), { backgroundColor: colors.surface }]}
            testID="live-back"
          />
          {status}
        </View>
        <View style={{ paddingVertical: filters ? spacing.sm : spacing.xs }}>{filters}</View>
      </View>
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1, overflow: 'hidden' },
  floating: { position: 'absolute' },
  top: { position: 'absolute', top: 0, left: 0, right: 0 },
  row: { flexDirection: 'row', alignItems: 'center' },
});
