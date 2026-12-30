import { useState } from 'react';
import { StyleSheet, useWindowDimensions, View } from 'react-native';
import QRCode from 'react-native-qrcode-svg';

import type { TicketBarcode } from '@/domain/types';
import { t } from '@/i18n';
import { Card, lightColors, SwitchRow, Text, useTheme } from '@/ui';

import { barcodeFormatLabel, isQrFormat } from './ticketModel';
import { useMaxBrightness } from './useMaxBrightness';

/** Au-delà, un QR code devient trop dense pour être redessiné lisiblement sur un écran de téléphone. */
const MAX_QR_LENGTH = 1200;

export interface BarcodeCardProps {
  barcode: TicketBarcode;
  /** Le billet a-t-il un fichier d'origine (qui contient le vrai code) ? */
  hasFile: boolean;
}

/**
 * Le code du billet, en grand, sur une carte BLANCHE dans les deux thèmes : un lecteur de QR code a besoin de noir sur blanc.
 * Seuls les QR codes sont redessinés ; les autres (Aztec, PDF417…) se scannent sur le billet d'origine, qu'on ouvre juste en
 * dessous : leur contenu, illisible, n'est écrit que s'il ne reste que lui. L'interrupteur monte la luminosité de l'écran le temps
 * du contrôle ; un navigateur ne le permet pas, il n'y est donc pas.
 */
export function BarcodeCard({ barcode, hasFile }: BarcodeCardProps) {
  const { radius, spacing } = useTheme();
  const { width } = useWindowDimensions();
  const brightness = useMaxBrightness();
  const [drawFailed, setDrawFailed] = useState(false);

  const format = barcodeFormatLabel(barcode.format);
  const isQr = isQrFormat(barcode.format);
  const drawable = isQr && barcode.value.length <= MAX_QR_LENGTH && !drawFailed;
  // Le code tient toujours dans l'écran, même sur un petit iPhone.
  const size = Math.max(160, Math.min(240, width - 2 * spacing.lg - 2 * spacing.xl));

  if (!drawable && hasFile) {
    return (
      <Text variant="subhead" tone="secondary" testID="ticket-barcode-on-file">
        {t('tickets.detail.rawCodeHint', { format })}
      </Text>
    );
  }

  return (
    <View style={{ gap: spacing.sm }}>
      <View
        style={[
          styles.white,
          // Blanc et encre du thème CLAIR, même en mode sombre : c'est ce que lisent les scanners.
          { backgroundColor: lightColors.surface, borderRadius: radius.xl, padding: spacing.xl, gap: spacing.md },
        ]}
        testID={drawable ? 'ticket-qr' : 'ticket-barcode-raw'}>
        {drawable ? (
          <>
            <QRCode
              value={barcode.value}
              size={size}
              color={lightColors.text}
              backgroundColor={lightColors.surface}
              ecl="M"
              // Appelé pendant le dessin : on attend la fin du rendu pour changer l'affichage.
              onError={() => setTimeout(() => setDrawFailed(true), 0)}
            />
            <Text variant="footnote" align="center" style={{ color: lightColors.textSecondary }}>
              {t('tickets.detail.scanHint')}
            </Text>
          </>
        ) : (
          <>
            <Text variant="footnote" weight="semibold" style={{ color: lightColors.textSecondary }}>
              {t('tickets.detail.rawCodeTitle', { format })}
            </Text>
            <Text variant="callout" selectable numberOfLines={6} style={[styles.raw, { color: lightColors.text }]}>
              {barcode.value}
            </Text>
          </>
        )}
      </View>
      {drawable ? null : (
        <Text variant="footnote" tone="secondary">
          {t('tickets.detail.rawCodeNoFile')}
        </Text>
      )}
      {brightness.available ? (
        <Card elevated={false} padding="none">
          <SwitchRow
            label={t('tickets.detail.brightness')}
            description={t('tickets.detail.brightnessHint')}
            icon="sunny-outline"
            value={brightness.on}
            onValueChange={brightness.setOn}
            testID="ticket-brightness"
          />
        </Card>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  white: { alignItems: 'center' },
  raw: { alignSelf: 'stretch', textAlign: 'center' },
});
