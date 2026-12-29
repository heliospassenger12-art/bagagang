import { memo, useRef } from 'react';
import { ScrollView, type ScrollViewInstance, StyleSheet, View } from 'react-native';

import { shownChoices, tintOf, type AvatarLook, type AvatarPart } from '@/domain/avatar';
import { a11yState, Icon, PressableScale, useTheme } from '@/ui';
import { readableOn } from '@/ui/theme';

import { choiceLabel, partName } from './names';

const ZONE = 46;

/** Une rangée de couleurs, à faire glisser. Celle qu'on porte est déjà en vue à l'ouverture. */
export const AvatarColors = memo(function AvatarColors({ part, look, onChoose }: { part: AvatarPart; look: AvatarLook; onChoose: (part: AvatarPart, choice: string) => void }) {
  const { colors, spacing } = useTheme();
  const choices = shownChoices(part);
  const worn = look[part];
  const list = useRef<ScrollViewInstance>(null);
  const placed = useRef(false);
  return (
    <ScrollView
      ref={list}
      horizontal
      showsHorizontalScrollIndicator={false}
      onLayout={({ nativeEvent }) => {
        if (placed.current) return;
        placed.current = true;
        const middle = choices.indexOf(worn) * ZONE + ZONE / 2 + spacing.md;
        if (middle > nativeEvent.layout.width - ZONE) list.current?.scrollTo({ x: middle - nativeEvent.layout.width / 2, animated: false });
      }}
      contentContainerStyle={{ paddingHorizontal: spacing.md }}
      accessibilityRole="radiogroup"
      accessibilityLabel={partName(part)}
      testID={`avatar-colors-${part}`}>
      {choices.map((choice) => {
        const tint = tintOf(look, part, choice);
        const selected = choice === worn;
        return (
          <PressableScale
            key={choice}
            onPress={() => onChoose(part, choice)}
            haptic="selection"
            scaleTo={0.86}
            accessibilityRole="radio"
            accessibilityLabel={choiceLabel(part, choice)}
            {...a11yState({ checked: selected })}
            testID={`avatar-${part}-${choice}`}
            style={styles.zone}>
            <View style={[styles.ring, { borderColor: selected ? colors.text : 'transparent' }]}>
              <View style={[styles.dot, tint ? { backgroundColor: tint, borderColor: colors.border } : { borderColor: colors.textTertiary, borderWidth: 1.5 }]}>
                {tint === null ? <Icon name="close" size={18} tone="tertiary" /> : choice === 'same' ? <Icon name="link" size={16} color={readableOn(tint)} /> : null}
              </View>
            </View>
          </PressableScale>
        );
      })}
    </ScrollView>
  );
});

const styles = StyleSheet.create({
  zone: { width: ZONE, height: ZONE, alignItems: 'center', justifyContent: 'center' },
  ring: { width: 42, height: 42, borderRadius: 21, borderWidth: 2.5, alignItems: 'center', justifyContent: 'center' },
  // Un filet : le blanc se voit sur un fond clair, le noir sur un fond sombre.
  dot: { width: 32, height: 32, borderRadius: 16, borderWidth: 1, alignItems: 'center', justifyContent: 'center' },
});
