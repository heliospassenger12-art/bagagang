import { memo } from 'react';
import { StyleSheet, View } from 'react-native';

import { tileShape, type AvatarPart } from '@/domain/avatar';
import { a11yState, AvatarPicture, avatarTile, Icon, PressableScale, tileOf } from '@/ui';

import { choiceLabel } from './names';

export interface AvatarTileProps {
  part: AvatarPart;
  choice: string;
  /** L'avatar portant ce choix, en recette : la vignette ne se redessine que si elle change. */
  recipe: string;
  /** Couleur de la personne (décor « Ma couleur »). */
  mine: string;
  width: number;
  selected: boolean;
  /** Couleur de la rubrique, et ce qui s'écrit dessus. */
  tint: { fill: string; ink: string };
  onChoose: (part: AvatarPart, choice: string) => void;
}

/** Un choix, montré sur son propre avatar : on voit ce que ça donnera avant de toucher. */
export const AvatarTile = memo(function AvatarTile({ part, choice, recipe, mine, width, selected, tint, onChoose }: AvatarTileProps) {
  const drawing = tileOf(recipe, part, mine, width);
  const height = Math.round(width * tileShape(part));
  return (
    <PressableScale
      onPress={() => onChoose(part, choice)}
      haptic="selection"
      scaleTo={0.93}
      accessibilityRole="radio"
      accessibilityLabel={choiceLabel(part, choice)}
      {...a11yState({ checked: selected })}
      testID={`avatar-${part}-${choice}`}
      style={[styles.tile, { width, height }]}>
      {drawing ? <AvatarPicture drawing={drawing} width={width} height={height} live /> : null}
      {selected ? <TileMark tint={tint} /> : null}
    </PressableScale>
  );
});

/** Ce qui est porté : un cadre et une coche de la couleur de la rubrique. */
export function TileMark({ tint }: { tint: AvatarTileProps['tint'] }) {
  return (
    <View style={[StyleSheet.absoluteFill, styles.ring, { borderColor: tint.fill }]} pointerEvents="none">
      <View style={[styles.tick, { backgroundColor: tint.fill }]}>
        <Icon name="checkmark" size={14} color={tint.ink} />
      </View>
    </View>
  );
}

export const TILE_RADIUS = 18;
const styles = StyleSheet.create({
  tile: { borderRadius: TILE_RADIUS, overflow: 'hidden', backgroundColor: avatarTile },
  ring: { borderRadius: TILE_RADIUS, borderWidth: 3.5 },
  tick: { position: 'absolute', right: -1, top: -1, width: 23, height: 23, borderBottomLeftRadius: 12, alignItems: 'center', justifyContent: 'center' },
});
