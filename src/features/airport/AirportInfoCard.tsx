import { router } from 'expo-router';
import { View } from 'react-native';

import type { AirportInfo, AirportTransfer, AirportTransferKind } from '@/domain/airportInfo';
import { formatDayLong } from '@/domain/dates';
import { t } from '@/i18n';
import { startPhoneCall } from '@/services/calls';
import { haptics } from '@/services/haptics';
import { openMapLink } from '@/services/places';
import { Button, Card, Divider, Icon, InfoButton, Text, useTheme, useToast, type IconName } from '@/ui';

const KIND_ICONS: Record<AirportTransferKind, IconName> = {
  train: 'train-outline',
  bus: 'bus-outline',
  shuttle: 'bus-outline',
  tram: 'train-outline',
  metro: 'subway-outline',
};

export interface AirportInfoCardProps {
  info: AirportInfo;
  /** `to` : pour rejoindre l'aéroport ; `from` : en arrivant. */
  direction: 'to' | 'from';
  /** Afficher le lien des parkings officiels (voiture). */
  showParking?: boolean;
  testID?: string;
}

/** Ce que dit le site officiel de l'aéroport : navettes, trains, taxis, VTC, loueurs, contact. */
export function AirportInfoCard({ info, direction, showParking = false, testID = 'airport-info-card' }: AirportInfoCardProps) {
  const { spacing } = useTheme();
  const toast = useToast();
  const date = formatDayLong(info.checkedAt);

  const open = async (url: string | null) => {
    if (await openMapLink(url)) haptics.light();
    else toast.show(t('airport.linkFailed'), { tone: 'danger' });
  };
  const call = async (dial: string | null, label: string | null) => {
    if (!dial) return;
    if ((await startPhoneCall(dial)) === 'unavailable') toast.show(t('airport.info.callFailed', { phone: label ?? dial }), { tone: 'danger' });
  };

  const textRow = (icon: IconName, title: string, body: string, id: string, extra?: string | null) => (
    <View style={{ flexDirection: 'row', gap: spacing.sm }} testID={`${testID}-${id}`}>
      <Icon name={icon} size={20} tone="primary" />
      <View style={{ flexShrink: 1, gap: 2 }}>
        <Text variant="callout" weight="semibold">
          {title}
        </Text>
        <Text variant="footnote" tone="secondary">
          {body}
        </Text>
        {extra ? (
          <Text variant="footnote" weight="medium">
            {extra}
          </Text>
        ) : null}
      </View>
    </View>
  );

  const transferRow = (transfer: AirportTransfer, index: number) => {
    const facts = [transfer.price, transfer.duration].filter(Boolean).join(' · ');
    return (
      <View key={`${transfer.name}-${index}`} style={{ gap: spacing.xs }} testID={`${testID}-transfer-${index}`}>
        <View style={{ flexDirection: 'row', gap: spacing.sm }}>
          <Icon name={KIND_ICONS[transfer.kind]} size={20} tone="primary" />
          <View style={{ flexShrink: 1, gap: 2 }}>
            <Text variant="callout" weight="semibold">
              {transfer.name}
            </Text>
            <Text variant="footnote" tone="secondary">
              {[t(`airport.info.kinds.${transfer.kind}`), transfer.operator, transfer.to].filter(Boolean).join(' · ')}
            </Text>
            {facts ? (
              <Text variant="footnote" weight="medium">
                {facts}
              </Text>
            ) : null}
            {transfer.summary ? (
              <Text variant="footnote" tone="secondary">
                {transfer.summary}
              </Text>
            ) : null}
          </View>
        </View>
        <Button
          title={t('airport.info.officialSite')}
          icon="open-outline"
          variant="tonal"
          size="sm"
          onPress={() => void open(transfer.url)}
          accessibilityLabel={t('airport.info.officialA11y', { name: transfer.name })}
          style={{ alignSelf: 'flex-start' }}
          testID={`${testID}-transfer-${index}-link`}
        />
      </View>
    );
  };

  const blocks = [
    ...info.transfers.map(transferRow),
    info.taxi
      ? textRow('car-outline', t('airport.info.taxi'), info.taxi.summary, 'taxi', [info.taxi.price, info.taxi.phoneLabel].filter(Boolean).join(' · ') || null)
      : null,
    info.rideHailing ? textRow('phone-portrait-outline', t('airport.info.rideHailing'), info.rideHailing, 'vtc') : null,
    info.carRental ? textRow('key-outline', t('airport.info.carRental'), info.carRental, 'rental') : null,
  ].filter(Boolean);

  return (
    <View style={{ gap: spacing.sm }} testID={testID}>
      <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
        <Text variant="title2" accessibilityRole="header">
          {direction === 'to' ? t('airport.info.toAirport') : t('airport.info.fromAirport')}
        </Text>
        <InfoButton
          title={t('airport.info.about')}
          lines={[t('airport.info.about1', { date }), t('airport.info.about2'), t('airport.info.about3')]}
          testID={`${testID}-about`}
        />
      </View>
      {blocks.length > 0 ? (
        <Card padding="md">
          <View style={{ gap: spacing.md }}>
            {blocks.map((block, index) => (
              <View key={index} style={{ gap: spacing.md }}>
                {index > 0 ? <Divider /> : null}
                {block}
              </View>
            ))}
          </View>
        </Card>
      ) : null}
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm }}>
        {showParking && info.parkingUrl ? (
          <Button title={t('airport.info.parking')} icon="car-outline" variant="secondary" size="sm" onPress={() => void open(info.parkingUrl)} testID={`${testID}-parking`} />
        ) : null}
        {info.phoneDial ? (
          <Button title={t('airport.info.call')} icon="call-outline" variant="secondary" size="sm" onPress={() => void call(info.phoneDial, info.phoneLabel)} testID={`${testID}-call`} />
        ) : null}
        <Button title={t('airport.info.website')} icon="globe-outline" variant="secondary" size="sm" onPress={() => void open(info.website)} testID={`${testID}-website`} />
      </View>
      <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: spacing.sm }}>
        <Text variant="caption" tone="tertiary" style={{ flex: 1 }} testID={`${testID}-checked`}>
          {t('airport.info.checked', { date })}
        </Text>
        <Button
          title={t('airport.info.report')}
          icon="flag-outline"
          variant="ghost"
          size="sm"
          onPress={() => router.push({ pathname: '/feedback', params: { about: t('airport.info.reportAbout', { code: info.code, date }) } })}
          accessibilityLabel={t('airport.info.reportA11y')}
          testID={`${testID}-report`}
        />
      </View>
    </View>
  );
}
