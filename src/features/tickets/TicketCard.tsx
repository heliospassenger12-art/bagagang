import { StyleSheet, View } from 'react-native';

import type { Ticket, TimeZone } from '@/domain/types';
import { dateTimeWithZone } from '@/features/planning/planModel';
import { t } from '@/i18n';
import { Card, Chip, Icon, Text, useTheme, VisibilityBadge } from '@/ui';

import { FILE_KIND_ICONS, fileKindLabel, TICKET_TYPE_ICONS, ticketTypeLabel } from './ticketDisplay';
import { fileKindOf, isQrFormat } from './ticketModel';

export interface TicketCardProps {
  ticket: Ticket;
  /** Fuseau du téléphone : sert à savoir s'il faut préciser le fuseau du lieu. */
  deviceTz: TimeZone;
  /** Fuseau du voyage, utilisé si le billet n'a pas le sien. */
  tripTimezone: TimeZone;
  /** Nom du propriétaire quand ce n'est pas l'identité affichée (« Billet de Léa »). */
  ownerName?: string;
  onPress: () => void;
}

/**
 * Carte d'un billet dans la liste : type, titre, date et heure LOCALES du lieu,
 * état privé / partagé, puis des pastilles qui disent ce que contient le
 * billet (PDF, image, carte Wallet, QR code, lien avec le planning).
 */
export function TicketCard({ ticket, deviceTz, tripTimezone, ownerName, onPress }: TicketCardProps) {
  const { colors, radius, spacing } = useTheme();
  const when = ticket.startsAt
    ? dateTimeWithZone(ticket.startsAt, ticket.timezone ?? tripTimezone, deviceTz)
    : t('tickets.list.noDate');
  const kind = fileKindOf(ticket);

  return (
    <Card
      onPress={onPress}
      accessibilityLabel={t('tickets.list.cardLabel', { type: ticketTypeLabel(ticket.type), title: ticket.title, when })}
      testID={`ticket-card-${ticket.id}`}>
      <View style={[styles.row, { gap: spacing.md }]}>
        <View style={[styles.bubble, { backgroundColor: colors.accentSoft, borderRadius: radius.md }]}>
          <Icon name={TICKET_TYPE_ICONS[ticket.type]} size={22} tone="accent" />
        </View>
        <View style={[styles.flex, { gap: 2 }]}>
          <Text variant="headline" numberOfLines={2}>
            {ticket.title}
          </Text>
          <Text variant="subhead" weight="semibold" tone={ticket.startsAt ? 'primary' : 'tertiary'}>
            {when}
          </Text>
          {ownerName ? (
            <Text variant="footnote" tone="secondary" numberOfLines={1}>
              {t('tickets.list.ownerLine', { name: ownerName })}
            </Text>
          ) : null}
          <View style={[styles.meta, { gap: spacing.sm, marginTop: spacing.sm }]}>
            <VisibilityBadge
              visibility={ticket.visibility}
              sharedWithCount={ticket.sharedWith.length}
              testID={`ticket-badge-${ticket.visibility}`}
            />
            {kind ? <Chip label={fileKindLabel(kind)} icon={FILE_KIND_ICONS[kind]} tone="neutral" /> : null}
            {ticket.barcode ? (
              <Chip
                label={isQrFormat(ticket.barcode.format) ? t('tickets.list.qr') : t('tickets.list.barcode')}
                icon={isQrFormat(ticket.barcode.format) ? 'qr-code-outline' : 'barcode-outline'}
                tone="neutral"
              />
            ) : null}
            {ticket.planEventId ? (
              <Icon name="calendar-outline" size={16} tone="secondary" accessibilityLabel={t('tickets.list.inPlanning')} />
            ) : null}
          </View>
        </View>
      </View>
    </Card>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'flex-start' },
  flex: { flex: 1 },
  bubble: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center' },
  meta: { flexDirection: 'row', alignItems: 'center', flexWrap: 'wrap' },
});
