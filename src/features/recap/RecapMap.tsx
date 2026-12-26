import { Image, StyleSheet, View } from 'react-native';
import Svg, { Circle, Path, Rect } from 'react-native-svg';

import { RECAP_BORDER, RECAP_CREDIT, type RecapEarth, type RecapMapDrawing } from '@/domain/recap';
import { EarthMap } from '@/features/earth/EarthMap';
import { globeColors, Text } from '@/ui';

import { insideStamp, RECAP_SCALE, recapEarth, type RecapView } from './recapView';

interface RecapMapProps {
  map: RecapMapDrawing;
  /** Ce que la Terre en 3D doit montrer ; `null` : elle a déjà répondu. */
  view: RecapView | null;
  onEarth: (earth: RecapEarth | null) => void;
}

/**
 * La carte du trajet, posée sur l'image comme un timbre. Même dessin que `services/recapImage.web.ts`.
 * Le dessin de l'app s'affiche tout de suite ; la Terre en 3D se prépare DESSOUS, puis son image prend sa place.
 */
export function RecapMap({ map, view, onEarth }: RecapMapProps) {
  const inner = insideStamp(map);
  const { earth } = map;
  return (
    <View style={[styles.stamp, { width: map.width, height: map.height, borderColor: globeColors.routeCasing }]} testID={earth ? 'recap-map-earth' : 'recap-map'}>
      {view ? (
        <View style={[styles.live, { width: inner.width * RECAP_SCALE, height: inner.height * RECAP_SCALE }]} pointerEvents="none" aria-hidden>
          <EarthMap
            // Une étape de plus (son point vient d'être trouvé) : une autre carte, donc une autre image.
            key={JSON.stringify([view.initial, view.spots])}
            initial={view.initial}
            frame={view.frame}
            lines={view.lines}
            spots={view.spots}
            theme="day"
            interactive={false}
            credits={false}
            onPicture={(picture) => onEarth(recapEarth(picture, inner))}
            fallback={null}
            style={styles.fill}
          />
        </View>
      ) : null}
      {earth ? (
        <>
          <Image source={{ uri: earth.uri }} style={[styles.corner, inner]} />
          <Svg width={inner.width} height={inner.height} style={styles.corner}>
            <Dots stops={earth.stops} />
          </Svg>
          <Text allowFontScaling={false} numberOfLines={1} style={[styles.credit, { backgroundColor: globeColors.routeCasing, color: globeColors.route }]}>
            {earth.credit}
          </Text>
        </>
      ) : (
        <Svg width={map.width} height={map.height} style={styles.corner}>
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
          <Dots stops={map.stops} />
        </Svg>
      )}
    </View>
  );
}

function Dots({ stops }: { stops: readonly { x: number; y: number }[] }) {
  const last = stops.length - 1;
  return stops.map((stop, index) => (
    <Circle
      key={index}
      cx={stop.x}
      cy={stop.y}
      r={index === last ? 6 : 4.5}
      fill={index === last ? globeColors.pins.city : globeColors.route}
      stroke={globeColors.pinBorder}
      strokeWidth={2}
    />
  ));
}

const styles = StyleSheet.create({
  // Bordure blanche AUTOUR du dessin (`content-box` n'existe pas ici : la vue est légèrement rognée, sans effet visible).
  stamp: { borderWidth: RECAP_BORDER, borderRadius: 14, overflow: 'hidden', transform: [{ rotate: '3deg' }] },
  live: { position: 'absolute', left: 0, top: 0, transformOrigin: '0% 0%', transform: [{ scale: 1 / RECAP_SCALE }] },
  fill: { flex: 1 },
  corner: { position: 'absolute', left: 0, top: 0 },
  credit: { position: 'absolute', left: 0, right: 0, bottom: 0, textAlign: 'center', opacity: 0.8, fontSize: RECAP_CREDIT.size, lineHeight: RECAP_CREDIT.height },
});
