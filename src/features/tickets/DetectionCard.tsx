import { StyleSheet, View } from 'react-native';

import { formatDateTime, formatDayLong, zonedDayOf } from '@/domain/dates';
import { atMidnight } from '@/domain/eventTime';
import type { TimeZone } from '@/domain/types';
import { capitalize } from '@/features/planning/planDisplay';
import { t } from '@/i18n';
import { Button, Icon, Text, useTheme } from '@/ui';

import { ticketTypeLabel } from './ticketDisplay';
import { barcodeFormatLabel, type TicketDetection } from './ticketModel';

export interface DetectionCardProps {
  detection: TicketDetection;
  /** Nom du fichier importé. */
  fileName: string;
  /** Fuseau dans lequel afficher la date lue sur une carte Wallet. */
  timezone: TimeZone;
  onChangeFile: () => void;
}

/**
 * Encart en haut du formulaire après un import : dit clairement ce que l'app
 * a reconnu (ou non) dans le fichier, pour que l'utilisateur sache quoi
 * vérifier et quoi compléter. Tout reste modifiable en dessous.
 */
export function DetectionCard({ detection, fileName, timezone, onChangeFile }: DetectionCardProps) {
  const { colors, radius, spacing } = useTheme();
  const format = detection.barcode ? barcodeFormatLabel(detection.barcode.format) : '';
  const readText = detection.source === 'pdfText' || detection.source === 'photoText';
  const found =
    detection.source === 'boardingPass' || detection.source === 'barcode' || detection.source === 'pkpass' || readText;

  const messages: Record<Exclude<TicketDetection['source'], 'manual'>, string> = {
    boardingPass: t('tickets.detected.boardingPass', { format }),
    barcode: t('tickets.detected.barcode', { format }),
    noBarcode: t('tickets.detected.noBarcode'),
    pkpass: t('tickets.detected.pkpass'),
    pkpassUnreadable: t('tickets.detected.pkpassUnreadable'),
    pdfText: t('tickets.detected.pdfText'),
    photoText: t('tickets.detected.photoText'),
    pdf: t('tickets.detected.pdf'),
    pdfScan: t('tickets.detected.pdfScan'),
    pdfLocked: t('tickets.detected.pdfLocked'),
  };
  if (detection.source === 'manual') return null;

  // Champs reconnus, dans l'ordre où on les lit sur un billet.
  const lines: [string, string][] = [];
  const add = (label: string, value: string) => {
    if (value.trim()) lines.push([label, value.trim()]);
  };
  if (detection.source === 'boardingPass') {
    add(t('tickets.detected.fields.flight'), detection.flight);
    add(t('tickets.detected.fields.route'), detection.route);
  }
  if (detection.source === 'pkpass') {
    add(t('tickets.detected.fields.title'), detection.title);
    add(t('tickets.detected.fields.place'), detection.location);
  }
  // Code-barres trouvé en plus du texte (image rangée dans le PDF, ou photo d'un billet).
  if (readText && detection.barcode) add(t('tickets.detected.fields.barcode'), format);
  // Texte d'un PDF ou d'une image : on montre tout ce qui a été repris, pour que la personne le vérifie.
  if (readText && detection.type !== 'other' && !detection.typeGuessed) {
    add(t('tickets.detected.fields.type'), ticketTypeLabel(detection.type));
  }
  if (detection.day) add(t('tickets.detected.fields.date'), capitalize(formatDayLong(detection.day)));
  if (detection.day && detection.time) add(t('tickets.detected.fields.time'), detection.time);
  if (readText) {
    add(t('tickets.detected.fields.place'), detection.location);
    add(t('tickets.detected.fields.reference'), detection.reference);
  }
  if (detection.startsAt) {
    const dayOnly = atMidnight(detection.startsAt, timezone);
    add(t('tickets.detected.fields.date'), dayOnly ? capitalize(formatDayLong(zonedDayOf(detection.startsAt, timezone))) : formatDateTime(detection.startsAt, timezone));
  }
  if (detection.source === 'boardingPass' || detection.source === 'pkpass') {
    add(t('tickets.detected.fields.passenger'), detection.passengerName);
    add(t('tickets.detected.fields.seat'), detection.seat);
    add(t('tickets.detected.fields.reference'), detection.reference);
  }

  return (
    <View
      style={[
        styles.card,
        {
          backgroundColor: found ? colors.successSoft : colors.surfaceAlt,
          borderRadius: radius.lg,
          padding: spacing.lg,
          gap: spacing.sm,
        },
      ]}
      testID={`ticket-detected-${detection.source}`}>
      <View style={[styles.row, { gap: spacing.sm }]}>
        <Icon name={found ? 'scan-outline' : 'information-circle-outline'} size={20} tone={found ? 'success' : 'secondary'} />
        <Text variant="headline" style={styles.flex}>
          {t('tickets.detected.title')}
        </Text>
      </View>
      <Text variant="subhead">{messages[detection.source]}</Text>
      {lines.map(([label, value]) => (
        <Text key={label} variant="subhead">
          <Text variant="subhead" tone="secondary">
            {label} :{' '}
          </Text>
          {value}
        </Text>
      ))}
      {detection.source === 'boardingPass' ? (
        <Text variant="subhead" weight="semibold">
          {t('tickets.detected.boardingPassTime')}
        </Text>
      ) : null}
      {detection.typeGuessed ? (
        <Text variant="footnote" tone="secondary">
          {t('tickets.detected.guessedType', { type: ticketTypeLabel(detection.type) })}
        </Text>
      ) : null}
      <View style={[styles.row, { gap: spacing.sm, marginTop: spacing.xs }]}>
        <Text variant="footnote" tone="secondary" numberOfLines={1} style={styles.flex}>
          {t('tickets.detected.file', { name: fileName })}
        </Text>
        <Button
          title={t('tickets.detected.changeFile')}
          variant="ghost"
          size="sm"
          onPress={onChangeFile}
          testID="ticket-change-file"
        />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: { alignSelf: 'stretch' },
  row: { flexDirection: 'row', alignItems: 'center' },
  flex: { flex: 1 },
});
