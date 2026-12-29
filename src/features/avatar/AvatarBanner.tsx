import { useMemo, useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { backdropShapes, drawAvatar, placeBackdrop, readAvatar, STARTERS, type AvatarDrawing, type AvatarLook, type AvatarView } from '@/domain/avatar';
import type { User } from '@/domain/types';
import { t } from '@/i18n';
import { AvatarPicture, brand, BrandTitle, Icon, PressableScale, Text } from '@/ui';
import { readableOn } from '@/ui/theme';

const HEIGHT = 128;
/** Sans avatar : trois visages passent la tête, pour donner envie. */
const FACES = [STARTERS[4], STARTERS[0], STARTERS[3]] as readonly AvatarLook[];
/** Du plus haut chapeau aux épaules. */
const BUST: AvatarView = [32, 30, 176, 176];

export interface AvatarBannerProps {
  me: User;
  onPress: () => void;
  testID?: string;
}

/** « Mon avatar » : on le voit tout de suite, dans son décor. Sans avatar, une invitation à le créer — jamais un reproche. */
export function AvatarBanner({ me, onPress, testID }: AvatarBannerProps) {
  const [width, setWidth] = useState(0);
  const look = useMemo(() => readAvatar(me.avatar), [me.avatar]);
  const scene = useMemo(() => backdropShapes(look ?? { backdrop: 'rays' }, me.color), [look, me.color]);
  const ground = useMemo((): AvatarDrawing | null => {
    if (width === 0) return null;
    const view: AvatarView = [0, 0, width, HEIGHT];
    return { shapes: placeBackdrop(scene, view), view };
  }, [scene, width]);
  const people = useMemo(() => (look ? [look] : FACES).map((one) => ({ shapes: drawAvatar({ ...one, item: 'none' }).shapes, view: BUST })), [look]);
  const ink = readableOn(scene[0]?.fill ?? me.color);
  const action = t(look ? 'avatar.customize' : 'avatar.create');
  return (
    <PressableScale onPress={onPress} haptic="selection" accessibilityRole="button" accessibilityLabel={`${t('avatar.title')}, ${action}`} testID={testID} style={styles.banner} onLayout={({ nativeEvent }) => setWidth(Math.ceil(nativeEvent.layout.width))}>
      <View style={StyleSheet.absoluteFill}>{ground ? <AvatarPicture drawing={ground} width={width} height={HEIGHT} /> : null}</View>
      <View style={styles.people} pointerEvents="none">
        {people.map((drawing, index) => (
          <View key={index} style={look ? null : [styles.face, index === 1 && styles.front]}>
            <AvatarPicture drawing={drawing} width={look ? HEIGHT : 92} />
          </View>
        ))}
      </View>
      <View style={styles.text}>
        <BrandTitle size={23} color={ink}>
          {t('avatar.title')}
        </BrandTitle>
        <View style={styles.pill}>
          <Icon name={look ? 'color-palette' : 'add'} size={17} color={brand.colors.nuit} />
          <Text variant="subhead" weight="bold" maxFontSizeMultiplier={1.2} style={styles.pillText}>
            {action}
          </Text>
        </View>
      </View>
    </PressableScale>
  );
}

const styles = StyleSheet.create({
  banner: { height: HEIGHT, borderRadius: 24, overflow: 'hidden' },
  people: { position: 'absolute', right: 6, bottom: 0, flexDirection: 'row', alignItems: 'flex-end' },
  face: { marginLeft: -42, marginBottom: -4 },
  front: { zIndex: 1, transform: [{ scale: 1.16 }], transformOrigin: 'bottom' },
  text: { flex: 1, justifyContent: 'space-between', alignItems: 'flex-start', padding: 14 },
  pill: { height: 38, borderRadius: 19, paddingLeft: 11, paddingRight: 15, flexDirection: 'row', alignItems: 'center', gap: 6, backgroundColor: brand.colors.sable },
  pillText: { color: brand.colors.nuit },
});
