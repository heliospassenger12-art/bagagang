import { View } from 'react-native';

import { PARTNER_PROGRAMS, PLACE_PARTNERSHIPS } from '@/data/partners';
import { isActiveProgram, isPartnershipActive } from '@/domain/partners';
import { todayISO } from '@/domain/dates';
import { t } from '@/i18n';
import { Card, Screen, ScreenHeader, Text, useTheme } from '@/ui';

/** Clés des sections, dans l'ordre d'affichage. */
const SECTIONS = ['ranking', 'stars', 'paid', 'partners', 'privacy', 'contact'] as const;

/**
 * Page « Comment sont choisies les suggestions ? » : critères de classement, rôle des partenaires,
 * liste des partenaires en cours. Obligation légale pour une app qui classe des offres de tiers
 * (article L111-7 du Code de la consommation) ; accessible depuis Découvrir, chaque mention
 * « Partenaire » et les Réglages.
 */
export function SuggestionsInfoScreen() {
  const { spacing } = useTheme();
  const today = todayISO();
  const names = [
    ...PARTNER_PROGRAMS.filter(isActiveProgram).map((program) => program.name),
    ...PLACE_PARTNERSHIPS.filter((item) => isPartnershipActive(item, today)).map((item) => item.partnerName),
  ];
  const unique = [...new Set(names)];
  return (
    <Screen scroll header={<ScreenHeader title={t('partners.rules.title')} back />} testID="suggestions-info">
      <View style={{ gap: spacing.lg, paddingTop: spacing.sm, paddingBottom: spacing.xl }}>
        <Text variant="body">{t('partners.rules.intro')}</Text>
        {SECTIONS.map((key) => (
          <Card key={key} elevated={false} padding="md">
            <View style={{ gap: spacing.xs }}>
              <Text variant="headline" accessibilityRole="header">
                {t(`partners.rules.${key}Title`)}
              </Text>
              <Text variant="subhead" tone="secondary">
                {t(`partners.rules.${key}`)}
              </Text>
            </View>
          </Card>
        ))}
        <Card elevated={false} padding="md" testID="suggestions-info-current">
          <View style={{ gap: spacing.xs }}>
            <Text variant="headline" accessibilityRole="header">
              {t('partners.rules.currentTitle')}
            </Text>
            <Text variant="subhead" tone="secondary">
              {unique.length === 0 ? t('partners.rules.currentNone') : t('partners.rules.currentSome', { names: unique.join(', ') })}
            </Text>
          </View>
        </Card>
      </View>
    </Screen>
  );
}
