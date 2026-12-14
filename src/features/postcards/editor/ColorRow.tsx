import { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';

import { colorNameOf } from '@/domain/colorNames';
import { POSTCARD_COLORS, POSTCARD_SHADES, luminanceOf } from '@/domain/postcardPalette';
import { t } from '@/i18n';
import { Icon, Sheet, Text, a11yState, useTheme } from '@/ui';

export interface ColorRowProps {
  label: string;
  value: string;
  onChange: (color: string) => void;
  /** Couleurs proposées (défaut : la palette rapide des cartes). */
  colors?: readonly string[];
  testID?: string;
}

const SWATCH = 32;

/** Nom d'une couleur tel que VoiceOver le lit (« bleu foncé »), jamais son code (« #1D3FA6 »). */
function spokenColor(color: string): string {
  const { hue, shade } = colorNameOf(color);
  return t(`postcards.editor.colorNames.shades.${shade}`, { hue: t(`postcards.editor.colorNames.hues.${hue}`) });
}

/** Pastille de couleur : cercle de 32 pt dans une zone de toucher de 44 pt. */
function Swatch({
  color,
  label,
  selected,
  onPress,
  testID,
}: {
  color: string;
  /** Texte lu par VoiceOver (nom de la rangée et nom de la couleur). */
  label: string;
  selected: boolean;
  onPress: () => void;
  testID?: string;
}) {
  const { colors } = useTheme();
  return (
    <Pressable
      onPress={onPress}
      style={styles.touch}
      accessibilityRole="button"
      accessibilityLabel={label}
      {...a11yState({ selected })}
      testID={testID}>
      <View style={[styles.ring, { borderColor: selected ? colors.primary : 'transparent' }]}>
        <View style={[styles.swatch, { backgroundColor: color, borderColor: colors.border }]}>
          {selected ? <Icon name="checkmark" size={16} color={luminanceOf(color) > 0.6 ? colors.text : colors.onPrimary} /> : null}
        </View>
      </View>
    </Pressable>
  );
}

/**
 * Choix d'une couleur : une rangée de pastilles rapides, puis un bouton « nuancier » qui ouvre
 * une grille de teintes plus complète.
 */
export function ColorRow({ label, value, onChange, colors: palette = POSTCARD_COLORS, testID }: ColorRowProps) {
  const theme = useTheme();
  const { colors, spacing } = theme;
  const [open, setOpen] = useState(false);
  const current = value.toUpperCase();
  // Une valeur vide (aucune couleur en cours, ex. fond en dégradé) n'ajoute pas de pastille.
  const known = current === '' || palette.some((color) => color.toUpperCase() === current);

  // Une ligne par teinte, des plus claires aux plus foncées : six pastilles larges, faciles à toucher.
  const hues = POSTCARD_SHADES[0].map((_, column) => POSTCARD_SHADES.map((row) => row[column]));

  return (
    <View style={{ gap: 2 }}>
      <Text variant="caption" tone="secondary">
        {label}
      </Text>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} keyboardShouldPersistTaps="handled" testID={testID}>
        {/* Couleur actuelle hors palette (choisie au nuancier) : on la montre en premier. */}
        {!known ? (
          <Swatch
            color={current}
            label={t('postcards.editor.controls.customColor', { label, name: spokenColor(current) })}
            selected
            onPress={() => setOpen(true)}
          />
        ) : null}
        {palette.map((color) => (
          <Swatch
            key={color}
            color={color}
            label={t('postcards.editor.controls.color', { label, name: spokenColor(color) })}
            selected={color.toUpperCase() === current}
            onPress={() => onChange(color)}
            testID={testID ? `${testID}-${color.replace('#', '')}` : undefined}
          />
        ))}
        <Pressable
          onPress={() => setOpen(true)}
          style={styles.touch}
          accessibilityRole="button"
          accessibilityLabel={t('postcards.editor.controls.moreColors')}
          testID={testID ? `${testID}-more` : undefined}>
          <View style={[styles.swatch, { backgroundColor: colors.surfaceAlt, borderColor: colors.border }]}>
            <Icon name="color-palette-outline" size={18} tone="secondary" />
          </View>
        </Pressable>
      </ScrollView>

      <Sheet visible={open} onClose={() => setOpen(false)} title={t('postcards.editor.controls.shadesTitle')} scroll testID={testID ? `${testID}-shades` : undefined}>
        <View style={{ gap: spacing.xs }}>
          {hues.map((row, index) => (
            <View key={index} style={[styles.shadeRow, { gap: spacing.xs }]}>
              {row.map((color) => {
                const selected = color.toUpperCase() === current;
                return (
                  <Pressable
                    key={color}
                    onPress={() => {
                      onChange(color);
                      setOpen(false);
                    }}
                    style={[
                      styles.shade,
                      { backgroundColor: color, borderColor: selected ? colors.primary : colors.border, borderWidth: selected ? 3 : StyleSheet.hairlineWidth },
                    ]}
                    accessibilityRole="button"
                    accessibilityLabel={t('postcards.editor.controls.color', { label, name: spokenColor(color) })}
                    {...a11yState({ selected })}
                  />
                );
              })}
            </View>
          ))}
        </View>
      </Sheet>
    </View>
  );
}

const styles = StyleSheet.create({
  touch: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center' },
  ring: { width: SWATCH + 8, height: SWATCH + 8, borderRadius: (SWATCH + 8) / 2, borderWidth: 2, alignItems: 'center', justifyContent: 'center' },
  swatch: {
    width: SWATCH,
    height: SWATCH,
    borderRadius: SWATCH / 2,
    borderWidth: StyleSheet.hairlineWidth,
    alignItems: 'center',
    justifyContent: 'center',
  },
  shadeRow: { flexDirection: 'row' },
  shade: { flex: 1, height: 44, borderRadius: 8 },
});
