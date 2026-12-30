import { LinearGradient } from 'expo-linear-gradient';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { knownDestination } from '@/data/destinations';
import { townArt } from '@/services/townArt';
import { RemoteImage, Text, useTheme } from '@/ui';

/** Le nom de la ville sur son illustration ; ville pas dessinée : le nom seul. `place` : ce qu'écrit la destination (« Lagos, Portugal »). */
export function CityBanner({ name, place = name }: { name: string; place?: string }) {
  const { colors, radius, spacing } = useTheme();
  const known = knownDestination(place);
  const [failed, setFailed] = useState(false);
  const art = known ? townArt(known.name, known.country) : null;
  if (!art || failed) {
    return (
      <Text variant="title2" accessibilityRole="header" testID="transport-city-title">
        {name}
      </Text>
    );
  }
  return (
    <View style={[styles.banner, { borderRadius: radius.lg, backgroundColor: colors.surfaceAlt }]} testID="transport-city-banner">
      <RemoteImage source={art} resizeMode="cover" style={styles.image} accessible={false} onError={() => setFailed(true)} />
      <LinearGradient colors={['transparent', colors.overlay]} style={StyleSheet.absoluteFill} />
      <Text variant="title" accessibilityRole="header" style={{ color: colors.onMedia, padding: spacing.md }} testID="transport-city-title">
        {name}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  banner: { height: 132, overflow: 'hidden', justifyContent: 'flex-end' },
  image: { position: 'absolute', left: 0, top: 0, width: '100%', height: '100%' },
});
