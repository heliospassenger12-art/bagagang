import { useIsFocused } from 'expo-router';
import { useEffect } from 'react';
import { Image, StyleSheet } from 'react-native';
import Animated, { cancelAnimation, Easing, useAnimatedStyle, useReducedMotion, useSharedValue, withTiming } from 'react-native-reanimated';

import type { User } from '@/domain/types';
import { PACKS } from '@/features/start/packLook';
import { AvatarPicture, flightOf } from '@/ui';

/** Le dessin des pochettes ; celui des avatars a la même échelle et le même bas (`drawFlight`). */
const ART = { width: 800, height: 741 };
/** Secondes que met l'avion à arriver. */
const ARRIVAL = 0.9;

/**
 * L'avion en papier de l'accueil : les voyageurs des pochettes, ou les avatars du gang dès que quelqu'un s'en est fait un.
 * Il arrive en montant, puis flotte à peine ; immobile avec « Réduire les animations ». Un décor : rien à lire, rien à toucher.
 */
export function HomeFlight({ gang, room, bottom }: { gang: readonly User[]; room: { width: number; height: number }; bottom: number }) {
  const reduced = useReducedMotion();
  const focused = useIsFocused();
  const time = useSharedValue(reduced ? ARRIVAL : 0);
  useEffect(() => {
    if (reduced || !focused) return;
    const start = time.get();
    time.set(withTiming(start + 3600, { duration: 3_600_000, easing: Easing.linear }));
    return () => cancelAnimation(time);
  }, [focused, reduced, time]);
  const moving = useAnimatedStyle(() => {
    const left = 1 - Math.min(1, time.get() / ARRIVAL);
    const far = left * left * left;
    const air = reduced ? 0 : time.get();
    return {
      opacity: 1 - far,
      transform: [
        { translateX: -46 * far + Math.sin(air * 0.9) * 2 },
        { translateY: 54 * far + Math.sin(air * 1.7) * 3.5 },
        { rotate: `${Math.sin(air * 1.15) * 1.1}deg` },
        { scale: 1 - 0.14 * far },
      ],
    };
  });
  const flight = flightOf(gang.map(({ avatar }) => avatar));
  // Aussi grand que la place le permet : un équipage assis bas laisse un avion plus large.
  const unit = Math.min(room.width / ART.width, room.height / (flight ? ART.height - flight.view[1] : ART.height));
  return (
    <Animated.View
      style={[styles.air, { width: ART.width * unit, height: ART.height * unit, bottom }, moving]}
      pointerEvents="none"
      accessible={false}
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      testID={flight ? 'home-flight-gang' : 'home-flight'}>
      {flight ? (
        // Le bord blanc dépasse un peu du cadre ; les têtes, au-dessus.
        <Animated.View style={{ position: 'absolute', left: flight.view[0] * unit, bottom: (ART.height - flight.view[1] - flight.view[3]) * unit }}>
          <AvatarPicture drawing={flight} width={flight.view[2] * unit} height={flight.view[3] * unit} />
        </Animated.View>
      ) : (
        <Image source={PACKS.ideas.people} style={styles.art} resizeMode="contain" accessibilityIgnoresInvertColors />
      )}
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  air: { position: 'absolute', right: 4 },
  art: { width: '100%', height: '100%' },
});
