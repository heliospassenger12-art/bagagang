import { StyleSheet, View } from 'react-native';
import Svg, { Circle, Path, Rect } from 'react-native-svg';

import type { RecapMapDrawing } from '@/domain/recap';
import { globeColors } from '@/ui';

/** La carte du trajet, posée sur l'image comme un timbre. Même dessin que `services/recapImage.web.ts`. */
export function RecapMap({ map }: { map: RecapMapDrawing }) {
  const last = map.stops.length - 1;
  return (
    <View style={[styles.stamp, { width: map.width, height: map.height, borderColor: globeColors.routeCasing }]} testID="recap-map">
      <Svg width={map.width} height={map.height}>
        <Rect width={map.width} height={map.height} fill={globeColors.oceanLight} />
        {map.lands.map((d, index) => (d === '' ? null : <Path key={index} d={d} fill={globeColors.land[index] ?? globeColors.land[0]} fillRule="evenodd" />))}
        {map.border ? <Path d={map.border} fill="none" stroke={globeColors.border} strokeWidth={1} /> : null}
        {map.coast ? <Path d={map.coast} fill="none" stroke={globeColors.coast} strokeWidth={0.8} opacity={0.55} /> : null}
        {map.route ? (
          <>
            <Path d={map.route} fill="none" stroke={globeColors.routeCasing} strokeWidth={5} strokeLinecap="round" />
            <Path d={map.route} fill="none" stroke={globeColors.route} strokeWidth={2} strokeLinecap="round" strokeDasharray="1 5" />
          </>
        ) : null}
        {map.stops.map((stop, index) => (
          <Circle
            key={index}
            cx={stop.x}
            cy={stop.y}
            r={index === last ? 6 : 4.5}
            fill={index === last ? globeColors.pins.city : globeColors.route}
            stroke={globeColors.pinBorder}
            strokeWidth={2}
          />
        ))}
      </Svg>
    </View>
  );
}

const styles = StyleSheet.create({
  // Bordure blanche AUTOUR du dessin (`content-box` n'existe pas ici : la vue est légèrement rognée, sans effet visible).
  stamp: { borderWidth: 4, borderRadius: 14, overflow: 'hidden', transform: [{ rotate: '3deg' }] },
});
