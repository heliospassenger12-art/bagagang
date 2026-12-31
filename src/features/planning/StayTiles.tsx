import type { ReactNode } from 'react';
import { Image, ScrollView, StyleSheet, View, type ImageSourcePropType } from 'react-native';

import type { SavedStay, StayKind, StayWho } from '@/domain/savedStays';
import { t } from '@/i18n';
import { a11yState, BrandTitle, elevation, Icon, IconButton, KEYBOARD_DISMISS, PressableScale, stayColors, Text, useTheme } from '@/ui';
import { brand } from '@/ui/brand';

/** Les deux grands choix : une maison fleurie, une terrasse de vacances. */
const WHO_ART: Readonly<Record<StayWho, ImageSourcePropType>> = {
  own: require('@/assets/images/covers/city.jpg'),
  rental: require('@/assets/images/covers/party.jpg'),
};
const KIND_ART: Readonly<Record<StayKind, ImageSourcePropType>> = {
  home: require('@/assets/images/envies/cartes-postales-mini.webp'),
  flat: require('@/assets/images/activites/neighborhood-mini.webp'),
  hotel: require('@/assets/images/envies/villes-mini.webp'),
  campsite: require('@/assets/images/covers/nature.jpg'),
  tent: require('@/assets/images/covers/nature.jpg'),
  camper: require('@/assets/images/envies/nature-mini.webp'),
  boat: require('@/assets/images/envies/mer-mini.webp'),
  other: require('@/assets/images/envies/montagne-mini.webp'),
};

/** Le trait qui entoure le choix, et l'écart avec l'image. */
const RING = 3;

interface TileProps {
  art: ImageSourcePropType;
  label: string;
  colors: { fill: string; ink: string };
  selected: boolean;
  onPress: () => void;
  /** Un des deux grands choix ; sinon une petite image dans une rangée. */
  big?: boolean;
  testID: string;
}

/** Une image à choisir, son nom sur une couleur franche (comme dans Explorer) ; choisie : entourée et cochée. */
function StayTile({ art, label, colors, selected, onPress, big = false, testID }: TileProps) {
  const theme = useTheme();
  const { radius } = theme;
  const round = big ? radius.xl : radius.lg;
  return (
    <PressableScale
      haptic={selected ? undefined : 'selection'}
      onPress={onPress}
      accessibilityRole="radio"
      accessibilityLabel={label}
      {...a11yState({ checked: selected })}
      style={[big ? styles.big : styles.small, { borderRadius: round + 2 * RING, borderColor: selected ? theme.colors.text : 'transparent' }]}
      testID={testID}>
      <View style={[styles.flex, elevation(theme, 'sm'), { borderRadius: round, backgroundColor: colors.fill }]}>
        <View style={[styles.art, { borderTopLeftRadius: round, borderTopRightRadius: round }]}>
          <Image source={art} resizeMode="cover" accessible={false} accessibilityIgnoresInvertColors style={styles.fill} />
        </View>
        <View style={big ? styles.bigName : styles.smallName}>
          <BrandTitle size={big ? 18 : 14} color={colors.ink} numberOfLines={big ? 3 : 2}>
            {label}
          </BrandTitle>
        </View>
      </View>
      {selected ? (
        <View style={[styles.check, big ? styles.checkBig : styles.checkSmall]}>
          <Icon name="checkmark" size={big ? 20 : 15} color={brand.colors.nuit} />
        </View>
      ) : null}
    </PressableScale>
  );
}

/** « Chez moi, chez des proches » ou « Location ». */
export function StayWhoTiles({ value, onChange }: { value: StayWho; onChange: (who: StayWho) => void }) {
  return (
    <View style={styles.pair} accessibilityRole="radiogroup" accessibilityLabel={t('stay.home.title')}>
      {(['own', 'rental'] as const).map((who) => (
        <StayTile key={who} big art={WHO_ART[who]} label={t(`stay.where.${who}`)} colors={stayColors[who]} selected={who === value} onPress={() => onChange(who)} testID={`stay-who-${who}`} />
      ))}
    </View>
  );
}

/** Une rangée qui défile de bord à bord, sous un titre. */
function Row({ title, radio = false, children, testID }: { title: string; radio?: boolean; children: ReactNode; testID: string }) {
  const { colors, spacing } = useTheme();
  return (
    <View style={{ gap: spacing.sm }}>
      <BrandTitle size={20} color={colors.text} style={{ paddingHorizontal: spacing.lg }}>
        {title}
      </BrandTitle>
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode={KEYBOARD_DISMISS}
        accessibilityRole={radio ? 'radiogroup' : undefined}
        accessibilityLabel={title}
        // La place de l'ombre et du trait, en haut et en bas.
        contentContainerStyle={{ paddingHorizontal: spacing.lg - 2 * RING, paddingBottom: spacing.xs, gap: radio ? 0 : spacing.sm }}
        testID={testID}>
        {children}
      </ScrollView>
    </View>
  );
}

/** « Quel logement ? » : la sorte, en images. */
export function StayKindTiles({ kinds, value, onChange }: { kinds: readonly StayKind[]; value: StayKind; onChange: (kind: StayKind) => void }) {
  return (
    <Row title={t('stay.where.kindLabel')} radio testID="stay-kinds">
      {kinds.map((kind) => (
        <StayTile key={kind} art={KIND_ART[kind]} label={t(`stay.where.kinds.${kind}`)} colors={stayColors[kind]} selected={kind === value} onPress={() => onChange(kind)} testID={`stay-kind-${kind}`} />
      ))}
    </Row>
  );
}

interface SavedStaysProps {
  stays: readonly SavedStay[];
  /** Celui que le formulaire contient. */
  chosenId: string | undefined;
  onPick: (stay: SavedStay) => void;
  onForget: (stay: SavedStay) => void;
}

/** « Mes logements » : un toucher remplit tout. */
export function SavedStays({ stays, chosenId, onPick, onForget }: SavedStaysProps) {
  const theme = useTheme();
  const { colors, radius, spacing } = theme;
  return (
    <Row title={t('stay.where.mine')} testID="stay-saved">
      {stays.map((stay) => {
        const chosen = stay.id === chosenId;
        const label = stay.name || t(`stay.where.kinds.${stay.kind}`);
        return (
          <View key={stay.id} style={[elevation(theme, 'sm'), styles.saved, { marginLeft: 2 * RING, borderRadius: radius.xl, backgroundColor: colors.surface, borderColor: chosen ? colors.text : 'transparent' }]}>
            <PressableScale
              haptic="light"
              onPress={() => onPick(stay)}
              accessibilityRole="button"
              accessibilityLabel={stay.address ? `${label}, ${stay.address}` : label}
              {...a11yState({ selected: chosen })}
              style={[styles.savedPick, { gap: spacing.sm + 2 }]}
              testID={`stay-saved-${stay.id}`}>
              <Image source={KIND_ART[stay.kind]} resizeMode="cover" accessible={false} accessibilityIgnoresInvertColors style={[styles.savedArt, { borderRadius: radius.lg }]} />
              <View style={styles.savedText}>
                <Text variant="subhead" weight="bold" numberOfLines={stay.address ? 1 : 2}>
                  {label}
                </Text>
                {stay.address ? (
                  <Text variant="footnote" tone="secondary" numberOfLines={1}>
                    {stay.address}
                  </Text>
                ) : null}
              </View>
            </PressableScale>
            <IconButton icon="close" size="sm" tone="secondary" onPress={() => onForget(stay)} accessibilityLabel={t('stay.where.forgetA11y', { name: label })} testID={`stay-forget-${stay.id}`} />
          </View>
        );
      })}
    </Row>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  fill: { ...StyleSheet.absoluteFill, width: '100%', height: '100%' },
  // Les marges négatives rendent la place du trait : les images s'alignent sur le reste de la page.
  pair: { flexDirection: 'row', gap: 0, marginHorizontal: -2 * RING },
  big: { flex: 1, height: 208, padding: RING, borderWidth: RING },
  small: { width: 128, height: 138, padding: RING, borderWidth: RING },
  art: { flex: 1, overflow: 'hidden' },
  bigName: { minHeight: 58, justifyContent: 'center', paddingHorizontal: 12, paddingVertical: 6 },
  smallName: { minHeight: 44, justifyContent: 'center', paddingHorizontal: 10, paddingVertical: 4 },
  check: { position: 'absolute', alignItems: 'center', justifyContent: 'center', backgroundColor: brand.colors.soleil },
  checkBig: { top: 14, right: 14, width: 32, height: 32, borderRadius: 16 },
  checkSmall: { top: 11, right: 11, width: 24, height: 24, borderRadius: 12 },
  saved: { flexDirection: 'row', alignItems: 'center', borderWidth: RING, paddingRight: 6 },
  savedPick: { flexDirection: 'row', alignItems: 'center', padding: 7 },
  savedArt: { width: 52, height: 52 },
  savedText: { width: 138 },
});
