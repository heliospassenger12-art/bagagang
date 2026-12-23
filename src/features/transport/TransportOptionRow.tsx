import { useState } from 'react';
import { Platform, Pressable, StyleSheet, View } from 'react-native';

import { PARTNER_PROGRAMS } from '@/data/partners';
import { transportLink } from '@/domain/partners';
import { CATEGORY_OF_KIND, storeLinkFor, type TransportOption } from '@/domain/transport';
import { PartnerMention } from '@/features/partners';
import { t } from '@/i18n';
import { a11yState, Button, Card, Divider, Icon, Text, tonePalette, useTheme, type IconName } from '@/ui';

import { CATEGORY_TONES, isSearchUrl, KIND_ICONS, openLabel, optionLine, type OptionLineStyle } from './transportDisplay';

/** Largeur de la pastille d'icône : les filets et le détail s'alignent sur le texte. */
const ICON = 40;

export interface TransportOptionListProps {
  options: readonly TransportOption[];
  onOpen: (option: TransportOption) => void;
  /** Début du `testID` de chaque ligne, suivi de l'identifiant de l'option. */
  testIDPrefix: string;
  /** Première ligne mise en avant : fond doux (la plus directe ou la plus conseillée). */
  highlightFirst?: boolean;
  lineStyle?: OptionLineStyle;
}

/** Des façons de se déplacer, en lignes compactes dans une seule carte. */
export function TransportOptionList({ options, onOpen, testIDPrefix, highlightFirst = false, lineStyle }: TransportOptionListProps) {
  const { spacing } = useTheme();
  return (
    <Card padding="none">
      {options.map((option, index) => (
        <View key={option.id}>
          {index > 0 ? <Divider inset={spacing.md * 2 + ICON} /> : null}
          <TransportOptionRow
            option={option}
            highlighted={highlightFirst && index === 0}
            lineStyle={lineStyle}
            onOpen={onOpen}
            testID={`${testIDPrefix}-${option.id}`}
          />
        </View>
      ))}
    </Card>
  );
}

interface TransportOptionRowProps {
  option: TransportOption;
  highlighted: boolean;
  lineStyle?: OptionLineStyle;
  onOpen: (option: TransportOption) => void;
  testID: string;
}

/**
 * Une façon de se déplacer : icône, nom et une ligne (type et prix). Toucher la ligne déplie sur
 * place le résumé, le prix, la durée, les avantages, le conseil et les boutons d'ouverture.
 */
function TransportOptionRow({ option, highlighted, lineStyle, onOpen, testID }: TransportOptionRowProps) {
  const theme = useTheme();
  const { colors, spacing, radius } = theme;
  const palette = tonePalette(theme, CATEGORY_TONES[CATEGORY_OF_KIND[option.kind]]);
  const [open, setOpen] = useState(false);
  // Site d'un partenaire signé : mention obligatoire juste sous le bouton.
  const partner = transportLink(option.url, PARTNER_PROGRAMS).partner;
  // App officielle du réseau : fiche App Store (iPhone) ou Google Play (Android).
  const storeUrl = storeLinkFor(option.stores, Platform.OS);
  // Le fond doux s'efface au dépliage : le bouton et le conseil restent bien visibles.
  const tinted = highlighted && !open;
  const kind = t(`transport.kinds.${option.kind}`);
  // Déplié, le prix et la durée sont dans le détail : la ligne dit alors le type et l'exploitant.
  const line = !open
    ? optionLine(option, lineStyle)
    : option.operator
      ? `${kind} · ${t('transport.option.operator', { operator: option.operator })}`
      : kind;

  return (
    <View style={tinted ? { backgroundColor: palette.soft, borderRadius: radius.lg } : undefined} testID={testID}>
      <Pressable
        onPress={() => setOpen((value) => !value)}
        accessibilityRole="button"
        accessibilityLabel={`${option.name}, ${line}`}
        {...a11yState({ expanded: open })}
        style={({ pressed }) => [
          styles.row,
          { gap: spacing.md, paddingHorizontal: spacing.md, paddingVertical: spacing.sm + 2, borderRadius: radius.lg },
          pressed ? { backgroundColor: colors.pressed } : null,
        ]}
        testID={`${testID}-more`}>
        <View style={[styles.icon, { backgroundColor: tinted ? colors.surface : palette.soft, borderRadius: radius.md }]}>
          <Icon name={KIND_ICONS[option.kind]} size={20} color={palette.fg} />
        </View>
        <View style={styles.texts}>
          <Text variant="callout" weight="semibold" numberOfLines={open ? undefined : 2}>
            {/* Espaces insécables : un guillemet ne part pas seul à la ligne. */}
            {option.name.replace(/« /g, '«\u00a0').replace(/ »/g, '\u00a0»')}
          </Text>
          <Text variant="footnote" tone="secondary" numberOfLines={open ? undefined : 2}>
            {line}
          </Text>
        </View>
        <Icon name={open ? 'chevron-up' : 'chevron-down'} size={18} tone="tertiary" />
      </Pressable>

      {open ? (
        <View
          style={{ gap: spacing.md, paddingHorizontal: spacing.md, paddingTop: spacing.xs, paddingBottom: spacing.lg }}
          testID={`${testID}-details`}>
          <Text variant="subhead">{option.summary}</Text>
          <View style={{ gap: spacing.sm }}>
            {option.price ? <Fact icon="pricetag-outline" label={t('transport.option.price')} value={option.price} /> : null}
            {option.duration ? <Fact icon="time-outline" label={t('transport.option.duration')} value={option.duration} /> : null}
            {option.pros.map((pro) => (
              <View key={pro} style={[styles.fact, { gap: spacing.sm }]}>
                <Icon name="checkmark-circle" size={16} tone="success" />
                <Text variant="footnote" tone="secondary" style={styles.flex}>
                  {pro}
                </Text>
              </View>
            ))}
          </View>
          {option.tip ? (
            <View
              style={[styles.fact, { gap: spacing.sm, padding: spacing.sm, borderRadius: radius.sm, backgroundColor: colors.warningSoft }]}
              accessible
              accessibilityLabel={`${t('transport.option.tip')} : ${option.tip}`}>
              <Icon name="information-circle" size={18} tone="warning" />
              <Text variant="footnote" style={styles.flex}>
                {option.tip}
              </Text>
            </View>
          ) : null}
          <View style={[styles.actions, { gap: spacing.sm }]}>
            <Button
              title={openLabel(option)}
              onPress={() => onOpen(option)}
              variant="tonal"
              icon={option.kind === 'walk' ? 'navigate-outline' : isSearchUrl(option.url) ? 'search-outline' : 'open-outline'}
              accessibilityLabel={t('transport.option.openA11y', { name: option.name })}
              style={styles.flex}
              testID={`${testID}-open`}
            />
            {storeUrl ? (
              <Button
                title={t('transport.option.getApp')}
                onPress={() => onOpen({ ...option, url: storeUrl, appUrl: undefined })}
                variant="secondary"
                icon="download-outline"
                accessibilityLabel={t('transport.option.getAppA11y', { name: option.name })}
                testID={`${testID}-app`}
              />
            ) : null}
          </View>
          {partner ? <PartnerMention kind="link" name={partner.name} testID={`${testID}-partner`} /> : null}
        </View>
      ) : null}
    </View>
  );
}

/** Prix ou durée du détail : petite icône et valeur (le libellé est lu par VoiceOver). */
function Fact({ icon, label, value }: { icon: IconName; label: string; value: string }) {
  const { spacing } = useTheme();
  return (
    <View style={[styles.fact, { gap: spacing.sm }]} accessible accessibilityLabel={`${label} : ${value}`}>
      <Icon name={icon} size={16} tone="secondary" />
      <Text variant="footnote" weight="semibold" style={styles.flex}>
        {value}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  row: { flexDirection: 'row', alignItems: 'center', minHeight: 60 },
  icon: { width: ICON, height: ICON, alignItems: 'center', justifyContent: 'center' },
  texts: { flex: 1, gap: 2 },
  fact: { flexDirection: 'row', alignItems: 'flex-start' },
  actions: { flexDirection: 'row', alignItems: 'center' },
});
