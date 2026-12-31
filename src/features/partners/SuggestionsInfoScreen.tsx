import { View } from 'react-native';

import { PARTNER_PHOTOS, PARTNER_PROGRAMS, PLACE_PARTNERSHIPS } from '@/data/partners';
import { todayISO } from '@/domain/dates';
import { partnerPhotographers } from '@/domain/partnerPhotos';
import { isActiveProgram, isPartnershipActive } from '@/domain/partners';
import { t } from '@/i18n';
import { openOfficialLink } from '@/services/officialLinks';
import { Card, type IconName, IconTile, Screen, ScreenHeader, Text, useTheme } from '@/ui';

/** Clés des sections, dans l'ordre d'affichage. */
const SECTIONS = ['ranking', 'stars', 'paid', 'partners', 'seasonal', 'brands', 'daily', 'photos', 'privacy', 'contact'] as const;

const ICONS: Record<(typeof SECTIONS)[number], IconName> = {
  ranking: 'podium',
  stars: 'star',
  paid: 'shield-checkmark',
  partners: 'pricetag',
  seasonal: 'calendar',
  brands: 'storefront',
  daily: 'cart',
  photos: 'camera',
  privacy: 'lock-closed',
  contact: 'mail',
};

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
  // Photographes dont une licence court : leur nom, et le lien qu'ils ont choisi.
  const photographers = partnerPhotographers(PARTNER_PHOTOS, today);
  return (
    <Screen scroll header={<ScreenHeader look="ideas" sticker="beacon" large title={t('partners.rules.title')} back />} testID="suggestions-info">
      <View style={{ gap: spacing.lg, paddingTop: spacing.sm, paddingBottom: spacing.xl }}>
        <Text variant="body">{t('partners.rules.intro')}</Text>
        {SECTIONS.map((key) => (
          <Card key={key} elevated={false} padding="md">
            <View style={{ gap: spacing.xs }}>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.md }}>
                <IconTile icon={ICONS[key]} />
                <Text variant="headline" accessibilityRole="header" style={{ flex: 1 }}>
                  {t(`partners.rules.${key}Title`)}
                </Text>
              </View>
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
            {photographers.length > 0 ? (
              <Text variant="subhead" tone="secondary" testID="suggestions-info-photographers">
                {t('partners.rules.photographers')}{' '}
                {photographers.map((photographer, index) => (
                  <Text
                    key={photographer.name}
                    variant="subhead"
                    tone="primary"
                    accessibilityRole="link"
                    accessibilityLabel={t('partners.rules.photographerA11y', { name: photographer.name })}
                    onPress={() => void openOfficialLink(photographer.link)}>
                    {photographer.name}
                    {index < photographers.length - 1 ? ', ' : ''}
                  </Text>
                ))}
              </Text>
            ) : null}
          </View>
        </Card>
      </View>
    </Screen>
  );
}
