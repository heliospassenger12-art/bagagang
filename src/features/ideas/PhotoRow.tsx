import { useState } from 'react';
import { StyleSheet, View, type ImageSourcePropType } from 'react-native';

import { t } from '@/i18n';
import { Icon, PressableScale, RemoteImage, roundColor, solid, Text, useTheme, type IconName } from '@/ui';

export interface PhotoRowProps {
  title: string;
  subtitle: string;
  /** Petite phrase sous le lieu (insolites). */
  note?: string;
  source: ImageSourcePropType | null;
  /** L'image est un dessin du genre, pas une photo du lieu : c'est écrit dessus. */
  drawn?: boolean;
  icon: IconName;
  /** À la place de l'icône : le drapeau d'un pays. */
  emoji?: string;
  /** Son numéro dans la liste ; absent : pas de classement. */
  rank?: number;
  onPress: () => void;
  testID?: string;
}

/** Une ligne de liste : une belle vignette, un nom, où c'est. */
export function PhotoRow({ title, subtitle, note, source, drawn = false, icon, emoji, rank, onPress, testID }: PhotoRowProps) {
  const { colors, radius, spacing } = useTheme();
  const [failed, setFailed] = useState(false);
  // Sans photo : une couleur, tirée du nom pour que deux lignes voisines ne se ressemblent pas.
  const fill = roundColor(rank ?? [...title].reduce((sum, letter) => sum + letter.charCodeAt(0), 0));
  return (
    <PressableScale
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={rank ? t('ideas.rowA11y', { rank, name: title, place: subtitle }) : [title, subtitle].filter(Boolean).join('. ')}
      style={[styles.row, { backgroundColor: colors.surface, borderRadius: radius.lg, gap: spacing.md, paddingRight: spacing.md }]}
      testID={testID}>
      <View style={[styles.thumb, { backgroundColor: fill.fill, borderTopLeftRadius: radius.lg, borderBottomLeftRadius: radius.lg }]}>
        {emoji ? <Text style={styles.emoji} maxFontSizeMultiplier={1}>{emoji}</Text> : <Icon name={solid(icon)} size={30} color={fill.ink} />}
        {source && !failed ? <RemoteImage source={source} style={styles.image} resizeMode="cover" onError={() => setFailed(true)} accessibilityIgnoresInvertColors /> : null}
        {drawn && source && !failed ? (
          <View style={[styles.band, { backgroundColor: colors.inverseSurface }]}>
            <Text variant="caption" maxFontSizeMultiplier={1.2} numberOfLines={1} style={{ color: colors.onInverseSurface }}>
              {t('discover.place.illustration')}
            </Text>
          </View>
        ) : null}
        {rank ? (
          <View style={[styles.rank, { backgroundColor: rank <= 3 ? colors.primary : colors.surface }]}>
            <Text variant="caption" weight="bold" maxFontSizeMultiplier={1.2} style={{ color: rank <= 3 ? colors.onPrimary : colors.primary }}>
              {rank}
            </Text>
          </View>
        ) : null}
      </View>
      <View style={[styles.text, { paddingVertical: spacing.sm }]}>
        <Text variant="callout" weight="semibold" numberOfLines={2}>
          {title}
        </Text>
        {subtitle ? (
          <Text variant="footnote" tone="secondary" numberOfLines={1}>
            {subtitle}
          </Text>
        ) : null}
        {note ? (
          <Text variant="footnote" tone="tertiary" numberOfLines={2}>
            {note}
          </Text>
        ) : null}
      </View>
      <Icon name="chevron-forward" size={18} tone="tertiary" />
    </PressableScale>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', minHeight: 92, overflow: 'hidden' },
  thumb: { width: 104, alignSelf: 'stretch', minHeight: 92, alignItems: 'center', justifyContent: 'center', overflow: 'hidden' },
  emoji: { fontSize: 40, lineHeight: 50 },
  image: { ...StyleSheet.absoluteFill, width: '100%', height: '100%' },
  rank: { position: 'absolute', left: 6, top: 6, minWidth: 24, height: 24, borderRadius: 12, paddingHorizontal: 5, alignItems: 'center', justifyContent: 'center' },
  band: { position: 'absolute', left: 0, right: 0, bottom: 0, paddingVertical: 1, alignItems: 'center', opacity: 0.85 },
  text: { flex: 1, gap: 2 },
});
