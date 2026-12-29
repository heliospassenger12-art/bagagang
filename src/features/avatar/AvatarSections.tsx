import { ScrollView, StyleSheet, View } from 'react-native';

import { AVATAR_SECTIONS, type AvatarSection } from '@/domain/avatar';
import { t } from '@/i18n';
import { a11yState, avatarSectionColors, Icon, PressableScale, Text, useSafeInsets, useTheme, type IconName } from '@/ui';

export type AvatarTab = AvatarSection | 'start';
const TABS: readonly AvatarTab[] = ['start', ...(Object.keys(AVATAR_SECTIONS) as AvatarSection[])];
const ICONS: Readonly<Record<AvatarTab, IconName>> = {
  start: 'people',
  face: 'happy',
  hair: 'cut',
  body: 'body',
  clothes: 'shirt',
  extras: 'glasses',
  scene: 'image',
};

/** Les rubriques, en bas de l'écran : chacune sa couleur, comme une boîte de feutres. */
export function AvatarSections({ value, onChange }: { value: AvatarTab; onChange: (tab: AvatarTab) => void }) {
  const { colors, spacing } = useTheme();
  const insets = useSafeInsets();
  return (
    <View style={[styles.bar, { borderTopColor: colors.border, backgroundColor: colors.surface, paddingBottom: Math.max(insets.bottom - 6, spacing.xs) }]} accessibilityRole="tablist">
      <ScrollView horizontal showsHorizontalScrollIndicator={false} alwaysBounceHorizontal={false} contentContainerStyle={styles.content}>
        {TABS.map((tab) => {
          const selected = tab === value;
          const { fill, ink } = avatarSectionColors[tab];
          return (
            <PressableScale
              key={tab}
              onPress={() => onChange(tab)}
              haptic="selection"
              scaleTo={0.9}
              accessibilityRole="tab"
              accessibilityLabel={t(`avatar.sections.${tab}`)}
              {...a11yState({ selected })}
              testID={`avatar-section-${tab}`}
              style={styles.item}>
              <View style={[styles.ring, { borderColor: selected ? colors.text : 'transparent' }]}>
                <View style={[styles.tile, { backgroundColor: fill }]}>
                  <Icon name={ICONS[tab]} size={19} color={ink} />
                </View>
              </View>
              <Text variant="caption" weight={selected ? 'bold' : 'medium'} tone={selected ? 'default' : 'secondary'} numberOfLines={1} maxFontSizeMultiplier={1.2}>
                {t(`avatar.sections.${tab}`)}
              </Text>
            </PressableScale>
          );
        })}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  bar: { borderTopWidth: StyleSheet.hairlineWidth, paddingTop: 5 },
  content: { flexGrow: 1, paddingHorizontal: 4 },
  item: { flexGrow: 1, minWidth: 54, minHeight: 60, alignItems: 'center', justifyContent: 'center', gap: 1 },
  ring: { borderWidth: 2.5, borderRadius: 16, padding: 2 },
  tile: { width: 34, height: 34, borderRadius: 11, alignItems: 'center', justifyContent: 'center' },
});
