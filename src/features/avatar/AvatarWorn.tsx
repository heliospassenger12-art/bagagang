import { ScrollView, StyleSheet, View } from 'react-native';

import { wornExtras, type AvatarLook, type AvatarPart } from '@/domain/avatar';
import { t } from '@/i18n';
import { Icon, PressableScale, Text, useTheme } from '@/ui';

import { choiceName } from './names';

/** Ce que l'avatar porte en plus (casque, lunettes, sac…), chacun avec sa croix : on l'enlève d'un toucher, sans chercher sa page. */
export function AvatarWorn({ look, onChoose }: { look: AvatarLook; onChoose: (part: AvatarPart, choice: string) => void }) {
  const { colors, spacing } = useTheme();
  const worn = wornExtras(look);
  if (worn.length === 0) return null;
  return (
    <View testID="avatar-worn">
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ paddingHorizontal: spacing.lg, paddingTop: spacing.md, gap: 6 }}>
        {worn.map((part) => {
          const name = choiceName(part, look[part]);
          return (
            <PressableScale key={part} onPress={() => onChoose(part, 'none')} haptic="selection" accessibilityRole="button" accessibilityLabel={t('avatar.takeOff', { name })} testID={`avatar-off-${part}`} style={styles.zone}>
              <View style={[styles.chip, { backgroundColor: colors.surfaceAlt }]}>
                <Text variant="subhead" weight="semibold" maxFontSizeMultiplier={1.3}>
                  {name}
                </Text>
                <Icon name="close-circle" size={18} color={colors.textSecondary} />
              </View>
            </PressableScale>
          );
        })}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  zone: { minHeight: 44, justifyContent: 'center' },
  chip: { height: 36, borderRadius: 18, paddingLeft: 14, paddingRight: 8, flexDirection: 'row', alignItems: 'center', gap: 6 },
});
