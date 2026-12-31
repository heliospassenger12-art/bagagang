import { StyleSheet, View } from 'react-native';

import { t } from '@/i18n';
import { Icon, Text, useTheme } from '@/ui';

export interface CapCutPathProps {
  /** Album créé dans l'app Photos (« BagaGang – … »), ou `null` si les médias sont dans « Récents ». */
  albumName: string | null;
}

/**
 * Le chemin à suivre dans CapCut, écrit comme une suite de boutons :
 * « Nouveau projet › Albums › BagaGang – titre › Tout sélectionner › Ajouter ».
 */
export function CapCutPath({ albumName }: CapCutPathProps) {
  const { colors, spacing, radius } = useTheme();
  const steps = albumName
    ? [
        { key: 'new', label: t('montage.guide.capcut.pathNew'), strong: false },
        { key: 'albums', label: t('montage.guide.capcut.pathAlbums'), strong: false },
        { key: 'album', label: albumName, strong: true },
        { key: 'select', label: t('montage.guide.capcut.pathSelect'), strong: false },
        { key: 'add', label: t('montage.guide.capcut.pathAdd'), strong: false },
      ]
    : [
        { key: 'new', label: t('montage.guide.capcut.pathNew'), strong: false },
        { key: 'recents', label: t('montage.guide.capcut.pathRecents'), strong: true },
        { key: 'add', label: t('montage.guide.capcut.pathAdd'), strong: false },
      ];

  return (
    <View
      accessible
      accessibilityRole="text"
      accessibilityLabel={
        albumName
          ? t('montage.guide.capcut.pathA11yAlbum', { album: albumName })
          : t('montage.guide.capcut.pathA11yRecents')
      }
      style={[styles.path, { gap: spacing.xs + 2 }]}
      testID="montage-capcut-path">
      {steps.map((step, index) => (
        // Le chevron reste collé à l'étape qu'il précède : à la ligne, on lit « › Albums », jamais un chevron seul.
        <View key={step.key} style={[styles.unit, { gap: spacing.xs + 2 }]}>
          {index > 0 ? <Icon name="chevron-forward" size={14} tone="tertiary" /> : null}
          <View
            style={[
              styles.step,
              {
                borderRadius: radius.sm,
                paddingHorizontal: spacing.sm,
                backgroundColor: step.strong ? colors.primarySoft : colors.surfaceAlt,
              },
            ]}>
            <Text
              variant="footnote"
              weight={step.strong ? 'semibold' : 'medium'}
              tone={step.strong ? 'primary' : 'default'}
              numberOfLines={2}>
              {step.label}
            </Text>
          </View>
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  path: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center' },
  unit: { flexDirection: 'row', alignItems: 'center', maxWidth: '100%' },
  step: { minHeight: 28, justifyContent: 'center', flexShrink: 1 },
});
