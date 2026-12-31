import { View } from 'react-native';

import { adaptedServiceOf, PARKING_CARD_URL } from '@/data/transport/adapted';
import { webSearchUrl } from '@/data/transport/build';
import { t } from '@/i18n';
import { callPublicService } from '@/services/calls';
import { haptics } from '@/services/haptics';
import { openOfficialLink } from '@/services/officialLinks';
import { Button, Card, InfoButton, Text, useTheme, useToast } from '@/ui';

import { TransportSectionTitle } from './TransportSectionTitle';

export interface WheelchairCardProps {
  /** Ville affichée ; `null` : voyage avec son propre véhicule, seul le stationnement compte. */
  city: { name: string; place?: string } | null;
}

/**
 * « En fauteuil » : le service adapté de la ville (page officielle lue, sinon une recherche web) et le stationnement avec la carte.
 * Montrée seulement à qui a coché « mobilité réduite » dans « Qui vient ? », sur ce téléphone.
 */
export function WheelchairCard({ city }: WheelchairCardProps) {
  const { spacing } = useTheme();
  const toast = useToast();
  const service = city ? adaptedServiceOf(city.name) : null;
  const open = async (url: string) => {
    haptics.selection();
    if (!(await openOfficialLink(url))) toast.show(t('transport.openFailed'), { tone: 'danger' });
  };
  const call = async (phone: string) => {
    haptics.selection();
    if ((await callPublicService(phone)) !== 'opened') toast.show(t('transport.adapted.callFailed', { phone }));
  };
  return (
    <Card testID="transport-wheelchair">
      <TransportSectionTitle icon="accessibility" title={t('transport.adapted.title')} tone="primary" />
      <View style={{ gap: spacing.sm, marginTop: spacing.sm }}>
        {service ? (
          <>
            <Text variant="callout" weight="semibold">{service.name}</Text>
            <Text variant="footnote" tone="secondary">{t(`transport.adapted.services.${service.key}`)}</Text>
            <Button
              title={t('transport.adapted.call', { phone: service.phone })}
              icon="call-outline"
              variant="secondary"
              onPress={() => void call(service.phone)}
              fullWidth
              testID="transport-wheelchair-call"
            />
          </>
        ) : null}
        {city ? (
          <Button
            title={service ? t('transport.adapted.site') : t('transport.adapted.search')}
            icon={service ? 'open-outline' : 'search-outline'}
            variant="tonal"
            onPress={() => void open(service?.url ?? webSearchUrl(t('transport.adapted.query', { city: city.place ?? city.name })))}
            fullWidth
            testID="transport-wheelchair-open"
          />
        ) : null}
        <InfoButton
          title={t('transport.adapted.parking')}
          label={t('transport.adapted.parking')}
          lines={[t('transport.adapted.parking1'), t('transport.adapted.parking2'), t('transport.adapted.parking3')]}
          testID="transport-wheelchair-parking"
        />
        {city ? null : (
          <Button title={t('transport.adapted.parkingSite')} icon="open-outline" variant="ghost" size="sm" onPress={() => void open(PARKING_CARD_URL)} testID="transport-wheelchair-parking-site" />
        )}
      </View>
    </Card>
  );
}
