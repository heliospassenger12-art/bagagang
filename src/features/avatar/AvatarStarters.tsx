import { ScrollView, StyleSheet, View } from 'react-native';

import { STARTERS, writeAvatar, type AvatarLook } from '@/domain/avatar';
import { t } from '@/i18n';
import { a11yState, AvatarPicture, avatarSectionColors, InfoButton, portraitOf, PressableScale, Text, useTheme } from '@/ui';

import { TILE_RADIUS, TileMark } from './AvatarTile';

const GAP = 12;
const READY = STARTERS.map((look) => ({ look, recipe: writeAvatar(look) }));

export interface AvatarStartersProps {
  look: AvatarLook;
  mine: string;
  width: number;
  onPick: (look: AvatarLook) => void;
}

/** « Modèles » : douze visages pour ne pas partir de zéro, et à qui l'avatar se montre. */
export function AvatarStarters({ look, mine, width, onPick }: AvatarStartersProps) {
  const { spacing } = useTheme();
  const columns = width >= 460 ? 6 : 4;
  const size = Math.floor((width - spacing.lg * 2 - GAP * (columns - 1)) / columns);
  const worn = writeAvatar(look);
  return (
    <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingHorizontal: spacing.lg, paddingTop: spacing.lg, paddingBottom: spacing.lg }} testID="avatar-starters">
      <View style={[styles.grid, { gap: GAP }]}>
        {READY.map(({ look: starter, recipe }, index) => {
          const drawing = portraitOf(recipe, mine, 160);
          return (
            <PressableScale
              key={recipe}
              onPress={() => onPick(starter)}
              haptic="selection"
              scaleTo={0.93}
              accessibilityRole="radio"
              accessibilityLabel={t('avatar.starter', { number: index + 1 })}
              {...a11yState({ checked: recipe === worn })}
              testID={`avatar-starter-${index + 1}`}
              style={[styles.tile, { width: size, height: size }]}>
              {drawing ? <AvatarPicture drawing={drawing} width={size} height={size} /> : null}
              {recipe === worn ? <TileMark tint={avatarSectionColors.start} /> : null}
            </PressableScale>
          );
        })}
      </View>
      <Text variant="footnote" tone="secondary" align="center" style={{ paddingTop: spacing.md }}>
        {t('avatar.optional')}
      </Text>
      <InfoButton title={t('avatar.who.title')} lines={[t('avatar.who.friends'), t('avatar.who.sealed'), t('avatar.who.free')]} label={t('avatar.who.title')} testID="avatar-who" />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  grid: { flexDirection: 'row', flexWrap: 'wrap' },
  tile: { borderRadius: TILE_RADIUS, overflow: 'hidden' },
});
