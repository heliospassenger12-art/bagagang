import { router, type Href } from 'expo-router';
import { useMemo } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { journeyPhase } from '@/domain/journey';
import { journeyTrack } from '@/domain/journeyPath';
import type { ID, JourneyAttachment } from '@/domain/types';
import { useNow, useWatching } from '@/features/live/useLiveTransit';
import { Text, useTheme } from '@/ui';

import { journeyPath, rideLabel, rideStatus, rideTimes, rideTitle } from './journeyDisplay';
import { SkyScene } from './SkyScene';
import { momentOf } from './useJourneys';

const SCENE = 104;

export interface JourneyMessageCardProps {
  attachment: JourneyAttachment;
  tripId: ID;
  messageId: ID;
  /** Qui voyage : « Vous », ou son prénom. */
  name: string;
  width: number;
  /** Carte posée dans une de MES bulles (fond de couleur). */
  onPrimary: boolean;
  onLongPress: () => void;
}

/** Un trajet montré dans le chat : le véhicule sous son ciel, image fixe ; toucher ouvre « Qui est en route ? ». */
export function JourneyMessageCard({ attachment: { journey }, tripId, messageId, name, width, onPrimary, onLongPress }: JourneyMessageCardProps) {
  const { colors, radius, spacing } = useTheme();
  const { looking } = useWatching();
  const now = useNow(60_000, looking);
  const track = useMemo(() => journeyTrack(journey), [journey]);
  const phase = journeyPhase(journey, now);
  const { sun } = momentOf(journey, track, undefined, now);
  const { departure, arrival } = rideTimes(journey);
  const tone = onPrimary ? 'onPrimary' : 'default';
  return (
    <Pressable
      onPress={() => router.push(journeyPath(tripId, messageId) as Href)}
      onLongPress={onLongPress}
      delayLongPress={350}
      accessibilityRole="button"
      accessibilityLabel={phase === 'over' ? `${name}, ${rideTitle(journey)}` : rideLabel(name, journey, now)}
      testID="chat-attachment-journey"
      style={[styles.card, { width, borderRadius: radius.lg, backgroundColor: onPrimary ? undefined : colors.surfaceAlt }]}>
      {onPrimary ? <View style={[StyleSheet.absoluteFill, styles.veil, { backgroundColor: colors.onPrimary }]} /> : null}
      <SkyScene vehicle={journey.vehicle} sun={sun} rolling={phase === 'moving'} frozen height={SCENE} />
      <View style={{ padding: spacing.md, gap: 2 }}>
        <Text variant="subhead" weight="semibold" tone={tone} numberOfLines={2}>
          {rideTitle(journey)}
        </Text>
        <Text variant="footnote" tone={tone} style={styles.soft}>
          {phase === 'over' ? `${departure} – ${arrival}` : rideStatus(journey, now)}
        </Text>
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: { overflow: 'hidden' },
  veil: { opacity: 0.14 },
  soft: { opacity: 0.85 },
});
