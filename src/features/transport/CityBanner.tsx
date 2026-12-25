import { LinearGradient } from 'expo-linear-gradient';
import { Image, StyleSheet, View } from 'react-native';

import { destinationArt } from '@/data/destinationArt';
import { knownDestination } from '@/data/destinations';
import { Text, useTheme } from '@/ui';

/** Le nom de la ville sur son illustration ; ville pas dessinée : le nom seul. */
export function CityBanner({ name }: { name: string }) {
  const { colors, radius, spacing } = useTheme();
  const known = knownDestination(name);
  const art = known ? destinationArt(known.key) : null;
  if (!art) {
    return (
      <Text variant="title2" accessibilityRole="header" testID="transport-city-title">
        {name}
      </Text>
    );
  }
  return (
    <View style={[styles.banner, { borderRadius: radius.lg, backgroundColor: colors.surfaceAlt }]} testID="transport-city-banner">
      <Image source={art} resizeMode="cover" style={styles.image} accessible={false} />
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
