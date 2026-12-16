import { useState } from 'react';
import { Platform, StyleSheet, View } from 'react-native';

import { PARTNER_PROGRAMS } from '@/data/partners';
import { transportLink } from '@/domain/partners';
import { CATEGORY_OF_KIND, storeLinkFor, type TransportOption } from '@/domain/transport';
import { PartnerMention } from '@/features/partners';
import { t } from '@/i18n';
import { Button, Card, Icon, IconButton, Text, tonePalette, useTheme } from '@/ui';

import { CATEGORY_TONES, isSearchUrl, KIND_ICONS, openLabel } from './transportDisplay';

export interface TransportOptionCardProps {
  option: TransportOption;
  /** Mise en avant (option conseillée pour un trajet) : fine bordure colorée. */
  highlighted?: boolean;
  onOpen: (option: TransportOption) => void;
  testID?: string;
}

/**
 * Une façon de se déplacer : icône, nom, type, prix et durée, bouton qui ouvre l'app ou le site.
 * Le « i » déplie le résumé, les avantages et la mise en garde éventuelle.
 */
export function TransportOptionCard({ option, highlighted = false, onOpen, testID }: TransportOptionCardProps) {
  const theme = useTheme();
  const { colors, spacing, radius } = theme;
  const palette = tonePalette(theme, CATEGORY_TONES[CATEGORY_OF_KIND[option.kind]]);
  const kindLabel = t(`transport.kinds.${option.kind}`);
  const isWalk = option.kind === 'walk';
  // Site d'un partenaire signé : mention obligatoire juste sous le bouton.
  const partner = transportLink(option.url, PARTNER_PROGRAMS).partner;
  // Résumé, avantages et conseil : repliés par défaut, pour une liste courte à parcourir.
  const [open, setOpen] = useState(false);
  // App officielle du réseau : fiche App Store (iPhone) ou Google Play (Android).
  const storeUrl = storeLinkFor(option.stores, Platform.OS);

  return (
    <Card
      padding="md"
      style={highlighted ? { borderWidth: 1.5, borderColor: palette.fg } : undefined}
      testID={testID}>
      <View style={[styles.header, { gap: spacing.md }]}>
        <View style={[styles.icon, { backgroundColor: palette.soft, borderRadius: radius.md }]}>
          <Icon name={KIND_ICONS[option.kind]} size={24} color={palette.fg} />
        </View>
        <View style={styles.flex}>
          <Text variant="headline" numberOfLines={2}>
            {option.name}
          </Text>
          <Text variant="footnote" tone="secondary" numberOfLines={2}>
            {option.operator ? `${kindLabel} · ${t('transport.option.operator', { operator: option.operator })}` : kindLabel}
          </Text>
        </View>
      </View>

      {option.price || option.duration ? (
        <View style={[styles.facts, { gap: spacing.sm, marginTop: spacing.sm }]}>
          {option.price ? (
            <View
              style={[styles.fact, { backgroundColor: colors.surfaceAlt, borderRadius: radius.sm, paddingHorizontal: spacing.sm, paddingVertical: spacing.xs, gap: spacing.xs }]}
              accessible
              accessibilityLabel={`${t('transport.option.price')} : ${option.price}`}>
              <Icon name="pricetag-outline" size={14} tone="secondary" />
              <Text variant="footnote" weight="semibold" numberOfLines={2} style={styles.shrink}>
                {option.price}
              </Text>
            </View>
          ) : null}
          {option.duration ? (
            <View
              style={[styles.fact, { backgroundColor: colors.surfaceAlt, borderRadius: radius.sm, paddingHorizontal: spacing.sm, paddingVertical: spacing.xs, gap: spacing.xs }]}
              accessible
              accessibilityLabel={`${t('transport.option.duration')} : ${option.duration}`}>
              <Icon name="time-outline" size={14} tone="secondary" />
              <Text variant="footnote" weight="semibold" numberOfLines={2} style={styles.shrink}>
                {option.duration}
              </Text>
            </View>
          ) : null}
        </View>
      ) : null}

      {open ? (
        <View style={{ gap: spacing.sm, marginTop: spacing.md }} testID={testID ? `${testID}-details` : undefined}>
          <Text variant="subhead">{option.summary}</Text>
          {option.pros.map((pro) => (
            <View key={pro} style={[styles.pro, { gap: spacing.sm }]}>
              <Icon name="checkmark-circle" size={16} tone="success" />
              <Text variant="footnote" tone="secondary" style={styles.flex}>
                {pro}
              </Text>
            </View>
          ))}
          {option.tip ? (
            <View
              style={[styles.pro, { gap: spacing.sm, padding: spacing.sm, borderRadius: radius.sm, backgroundColor: colors.warningSoft }]}
              accessible
              accessibilityLabel={`${t('transport.option.tip')} : ${option.tip}`}>
              <Icon name="information-circle" size={18} tone="warning" />
              <Text variant="footnote" style={styles.flex}>
                {option.tip}
              </Text>
            </View>
          ) : null}
        </View>
      ) : null}

      <View style={[styles.actions, { gap: spacing.sm, marginTop: spacing.md }]}>
      <Button
        title={openLabel(option)}
        onPress={() => onOpen(option)}
        variant="tonal"
        size="md"
        icon={isWalk ? 'navigate-outline' : isSearchUrl(option.url) ? 'search-outline' : 'open-outline'}
        accessibilityLabel={t('transport.option.openA11y', { name: option.name })}
        style={styles.flex}
        testID={testID ? `${testID}-open` : undefined}
      />
        {storeUrl ? (
          <Button
            title={t('transport.option.getApp')}
            onPress={() => onOpen({ ...option, url: storeUrl, appUrl: undefined })}
            variant="secondary"
            size="md"
            icon="download-outline"
            accessibilityLabel={t('transport.option.getAppA11y', { name: option.name })}
            testID={testID ? `${testID}-app` : undefined}
          />
        ) : null}
        <IconButton
          icon={open ? 'chevron-up' : 'information-circle-outline'}
          tone="secondary"
          filled
          size="lg"
          onPress={() => setOpen((value) => !value)}
          accessibilityLabel={open ? t('common.lessDetails') : t('transport.option.detailsA11y', { name: option.name })}
          testID={testID ? `${testID}-more` : undefined}
        />
      </View>
      {partner ? (
        <View style={{ marginTop: spacing.sm }}>
          <PartnerMention kind="link" name={partner.name} testID={testID ? `${testID}-partner` : undefined} />
        </View>
      ) : null}
    </Card>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  header: { flexDirection: 'row', alignItems: 'center' },
  icon: { width: 48, height: 48, alignItems: 'center', justifyContent: 'center' },
  facts: { flexDirection: 'row', flexWrap: 'wrap' },
  fact: { flexShrink: 1, maxWidth: '100%', flexDirection: 'row', alignItems: 'center' },
  shrink: { flexShrink: 1 },
  actions: { flexDirection: 'row', alignItems: 'center' },
  pro: { flexDirection: 'row', alignItems: 'flex-start' },
});
