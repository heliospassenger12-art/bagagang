import { StyleSheet, View } from 'react-native';

import type { Ticket, TimeZone } from '@/domain/types';
import { dayWithTime } from '@/features/planning/planModel';
import { t } from '@/i18n';
import { Card, Chip, Icon, IconTile, Text, useTheme, VisibilityBadge } from '@/ui';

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
  /** Mobilité réduite dans le gang, et l'assistance de ce départ n'est pas encore demandée. */
  askAssistance?: boolean;
  onPress: () => void;
}

/**
 * Carte d'un billet dans la liste : type, titre, date et heure LOCALES du lieu,
 * état privé / partagé, puis des pastilles qui disent ce que contient le
 * billet (PDF, image, carte Wallet, QR code, lien avec le planning).
 */
export function TicketCard({ ticket, deviceTz, tripTimezone, ownerName, askAssistance = false, onPress }: TicketCardProps) {
  const { spacing } = useTheme();
  const when = ticket.startsAt
    ? dayWithTime(ticket.startsAt, ticket.timezone ?? tripTimezone, deviceTz)
    : t('tickets.list.noDate');
  const kind = fileKindOf(ticket);

  return (
    <Card
      onPress={onPress}
      accessibilityLabel={[t('tickets.list.cardLabel', { type: ticketTypeLabel(ticket.type), title: ticket.title, when }), ...(askAssistance ? [t('tickets.assistance.toAsk')] : [])].join('. ')}
      testID={`ticket-card-${ticket.id}`}>
      <View style={[styles.row, { gap: spacing.md }]}>
        <IconTile icon={TICKET_TYPE_ICONS[ticket.type]} size={44} />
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
            {askAssistance ? <Chip label={t('tickets.assistance.toAsk')} icon="accessibility" tone="warning" /> : null}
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
  meta: { flexDirection: 'row', alignItems: 'center', flexWrap: 'wrap' },
});
