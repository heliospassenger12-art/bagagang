import { LinearGradient } from 'expo-linear-gradient';
import { useMemo, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import Svg, { Polyline } from 'react-native-svg';

import type { CityNetwork } from '@/data/transport/liveNetworks';
import type { LivePlan } from '@/domain/liveTransit';
import { useTheme } from '@/ui';
import { earthColors } from '@/ui/earthColors';

import { networkArt } from './networkArt';

/** Traits superposés, du halo au cœur : [largeur, transparence]. */
const NEON = [[11, 0.16], [6, 0.32], [2.6, 1]] as const;

/** Le vrai réseau d'une ville, dessiné par l'app, vu de biais : néons la nuit, traits bordés le jour. */
export function NetworkPicture({ network, plan, height }: { network: CityNetwork; plan: LivePlan | null; height: number }) {
  const { dark } = useTheme();
  const [width, setWidth] = useState(0);
  const { center } = network;
  const lines = useMemo(() => (plan ? networkArt(plan, [center.longitude, center.latitude], width, height) : []), [plan, center, width, height]);
  const palette = earthColors[dark ? 'night' : 'day'];
  return (
    <View
      style={[StyleSheet.absoluteFill, { backgroundColor: palette.ground }]}
      onLayout={({ nativeEvent }) => setWidth(Math.round(nativeEvent.layout.width))}
      pointerEvents="none"
      accessible={false}>
      <Svg width={width} height={height}>
        {dark
          ? NEON.flatMap(([wide, opacity]) => lines.map((line) => <Polyline key={`${wide}/${line.id}`} points={line.points} fill="none" stroke={line.color} strokeWidth={wide} strokeOpacity={opacity} strokeLinejoin="round" strokeLinecap="round" />))
          : [palette.road, null].flatMap((edge) => lines.map((line) => <Polyline key={`${edge ?? ''}/${line.id}`} points={line.points} fill="none" stroke={edge ?? line.color} strokeWidth={edge ? 6 : 3.2} strokeLinejoin="round" strokeLinecap="round" />))}
      </Svg>
      {/* Au loin, les lignes se perdent dans le ciel. */}
      <LinearGradient colors={[palette.ground, 'transparent']} style={styles.sky} />
    </View>
  );
}

const styles = StyleSheet.create({
  sky: { position: 'absolute', left: 0, right: 0, top: 0, height: 46 },
});
