import { StyleSheet, View } from 'react-native';

import { PARTNER_PROGRAMS } from '@/data/partners';
import { transportLink } from '@/domain/partners';
import { CATEGORY_OF_KIND, type TransportOption } from '@/domain/transport';
import { PartnerMention } from '@/features/partners';
import { t } from '@/i18n';
import { Button, Card, Icon, Text, tonePalette, useTheme } from '@/ui';

import { CATEGORY_TONES, isSearchUrl, KIND_ICONS, openLabel } from './transportDisplay';

export interface TransportOptionCardProps {
  option: TransportOption;
  /** Mise en avant (option conseillée pour un trajet) : fine bordure colorée. */
  highlighted?: boolean;
  onOpen: (option: TransportOption) => void;
  testID?: string;
}

/**
 * Une façon de se déplacer : icône, nom, type, résumé, prix indicatif, durée, avantages,
 * mise en garde éventuelle et bouton qui ouvre l'app ou le site officiel.
 */
export function TransportOptionCard({ option, highlighted = false, onOpen, testID }: TransportOptionCardProps) {
  const theme = useTheme();
  const { colors, spacing, radius } = theme;
  const palette = tonePalette(theme, CATEGORY_TONES[CATEGORY_OF_KIND[option.kind]]);
  const kindLabel = t(`transport.kinds.${option.kind}`);
  const isWalk = option.kind === 'walk';
  // Site d'un partenaire signé : mention obligatoire juste sous le bouton.
  const partner = transportLink(option.url, PARTNER_PROGRAMS).partner;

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

      <Text variant="subhead" style={{ marginTop: spacing.md }}>
        {option.summary}
      </Text>

      {option.price || option.duration ? (
        <View style={[styles.facts, { gap: spacing.sm, marginTop: spacing.md }]}>
          {option.price ? (
            <View
              style={[styles.fact, { backgroundColor: colors.surfaceAlt, borderRadius: radius.sm, padding: spacing.sm, gap: spacing.sm }]}
              accessible
              accessibilityLabel={`${t('transport.option.price')} : ${option.price}`}>
              <Icon name="pricetag-outline" size={16} tone="secondary" />
              <View style={styles.flex}>
                <Text variant="caption" tone="secondary">
                  {t('transport.option.price')}
                </Text>
                <Text variant="footnote" weight="semibold">
                  {option.price}
                </Text>
              </View>
            </View>
          ) : null}
          {option.duration ? (
            <View
              style={[styles.fact, { backgroundColor: colors.surfaceAlt, borderRadius: radius.sm, padding: spacing.sm, gap: spacing.sm }]}
              accessible
              accessibilityLabel={`${t('transport.option.duration')} : ${option.duration}`}>
              <Icon name="time-outline" size={16} tone="secondary" />
              <View style={styles.flex}>
                <Text variant="caption" tone="secondary">
                  {t('transport.option.duration')}
                </Text>
                <Text variant="footnote" weight="semibold">
                  {option.duration}
                </Text>
              </View>
            </View>
          ) : null}
        </View>
      ) : null}

      {option.pros.length > 0 ? (
        <View style={{ gap: spacing.xs, marginTop: spacing.md }}>
          {option.pros.map((pro) => (
            <View key={pro} style={[styles.pro, { gap: spacing.sm }]}>
              <Icon name="checkmark-circle" size={16} tone="success" />
              <Text variant="footnote" tone="secondary" style={styles.flex}>
                {pro}
              </Text>
            </View>
          ))}
        </View>
      ) : null}

      {option.tip ? (
        <View
          style={[
            styles.pro,
            { gap: spacing.sm, marginTop: spacing.md, padding: spacing.sm, borderRadius: radius.sm, backgroundColor: colors.warningSoft },
          ]}
          accessible
          accessibilityLabel={`${t('transport.option.tip')} : ${option.tip}`}>
          <Icon name="information-circle" size={18} tone="warning" />
          <Text variant="footnote" style={styles.flex}>
            {option.tip}
          </Text>
        </View>
      ) : null}

      <Button
        title={openLabel(option)}
        onPress={() => onOpen(option)}
        variant="tonal"
        size="md"
        icon={isWalk ? 'navigate-outline' : isSearchUrl(option.url) ? 'search-outline' : 'open-outline'}
        fullWidth
        accessibilityLabel={t('transport.option.openA11y', { name: option.name })}
        style={{ marginTop: spacing.md }}
        testID={testID ? `${testID}-open` : undefined}
      />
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
  facts: { flexDirection: 'row' },
  fact: { flex: 1, flexDirection: 'row', alignItems: 'center' },
  pro: { flexDirection: 'row', alignItems: 'flex-start' },
});
