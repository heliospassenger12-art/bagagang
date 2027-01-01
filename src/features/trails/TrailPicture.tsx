import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import Svg, { Circle, Polyline } from 'react-native-svg';

import { thumbUrl, type PlacePhoto } from '@/domain/placePhotos';
import { Icon, Rays, RemoteImage, type IconName } from '@/ui';

export interface TrailPictureProps {
  photo: PlacePhoto | null;
  /** Silhouette du parcours (100 × 100), dessinée quand il n'y a pas de photo. */
  shape?: string;
  icon: IconName;
  colors: { fill: string; ink: string };
  tilt?: number;
  /** La photo entière, pas la réduite. */
  big?: boolean;
}

/** L'image d'un sentier, posée comme une carte postale : la photo d'un lieu du parcours, sinon le dessin de son tracé. */
export function TrailPicture({ photo, shape, icon, colors, tilt = 0, big = false }: TrailPictureProps) {
  const [failed, setFailed] = useState(false);
  const first = shape?.split(' ')[0]?.split(',').map(Number);
  return (
    <View style={[styles.card, { transform: [{ rotate: `${tilt}deg` }] }]}>
      <View style={[styles.photo, { backgroundColor: colors.fill }]}>
        <View style={styles.rays}>
          <Rays size={320} color="#FFFFFF" strength={0.35} />
        </View>
        {shape ? (
          <Svg width="100%" height="84%" viewBox="-6 -6 112 112">
            <Polyline points={shape} fill="none" stroke={colors.ink} strokeWidth={6} strokeLinejoin="round" strokeLinecap="round" />
            {first ? <Circle cx={first[0]} cy={first[1]} r={7} fill={colors.ink} stroke={colors.fill} strokeWidth={3} /> : null}
          </Svg>
        ) : (
          <Icon name={icon} size={40} color={colors.ink} />
        )}
        {photo && !failed ? (
          <RemoteImage source={{ uri: big ? photo.url : thumbUrl(photo, 500) }} style={StyleSheet.absoluteFill} resizeMode="cover" onError={() => setFailed(true)} accessibilityIgnoresInvertColors />
        ) : null}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: { width: '96%', height: '95%', padding: 4, borderRadius: 8, backgroundColor: '#FFFFFF' },
  photo: { flex: 1, borderRadius: 5, overflow: 'hidden', alignItems: 'center', justifyContent: 'center' },
  rays: { ...StyleSheet.absoluteFill, alignItems: 'center', justifyContent: 'center' },
});
