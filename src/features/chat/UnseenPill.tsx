import { StyleSheet } from 'react-native';
import Animated, { FadeIn, FadeOut } from 'react-native-reanimated';

import { t, tn } from '@/i18n';
import { elevation, Icon, motion, PressableScale, Text, useTheme } from '@/ui';

import type { ReaderPill } from './chatReader';

/**
 * Petit bouton posé sur la liste : « 2 nouveaux », ou une simple flèche quand on relit loin en arrière. Il se tient du côté où il
 * mène : en haut, il ne cache pas le dernier message, que l'on vient de rejoindre.
 */
export function UnseenPill({ pill: { count, side }, onPress }: { pill: ReaderPill; onPress: () => void }) {
  const theme = useTheme();
  const { colors, spacing } = theme;
  const news = count > 0;
  return (
    <Animated.View
      entering={FadeIn.duration(motion.base)}
      exiting={FadeOut.duration(motion.fast)}
      style={[styles.place, { right: spacing.md }, side === 'above' ? { top: spacing.sm } : { bottom: spacing.sm }]}>
      <PressableScale
        onPress={onPress}
        haptic="selection"
        accessibilityRole="button"
        accessibilityLabel={news ? tn('chat.unseen.go', count) : t('chat.unseen.latest')}
        testID="chat-unseen"
        style={[
          styles.pill,
          elevation(theme, 'md'),
          { gap: spacing.xs, paddingHorizontal: news ? spacing.md : 0, backgroundColor: news ? colors.primary : colors.surface },
        ]}>
        {news ? (
          <Text variant="subhead" weight="semibold" tone="onPrimary">
            {tn('chat.unseen.count', count)}
          </Text>
        ) : null}
        <Icon name={side === 'above' ? 'arrow-up' : 'arrow-down'} size={18} color={news ? colors.onPrimary : colors.textSecondary} />
      </PressableScale>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  place: { position: 'absolute' },
  pill: { minWidth: 44, height: 44, borderRadius: 22, flexDirection: 'row', alignItems: 'center', justifyContent: 'center' },
});
