import { useMemo, useState } from 'react';
import { Platform, StyleSheet, View } from 'react-native';

import { postcardFileBaseName } from '@/domain/postcardDelivery';
import { PRINT_LAYOUT_IDS, printPlan, type PrintLayoutId } from '@/domain/postcardPrint';
import type { PostcardDesign } from '@/domain/postcards';
import type { ID, Postcard } from '@/domain/types';
import { errorMessage } from '@/features/common/errorMessage';
import { Notice } from '@/features/share/Notice';
import { t, type TKey } from '@/i18n';
import { exportPostcardPdf, printPostcard } from '@/services/postcardDelivery';
import { recordPostcardSend } from '@/services/postcards';
import { Button, SelectRow, Sheet, Text, useTheme, type IconName, type Tone } from '@/ui';

import { fileLabels } from './deliveryLabels';
import { PrintPreview } from './PrintPreview';
import { useCardPdf } from './useCardPdf';
import type { PostcardRenders } from './usePostcardRenders';

export interface PrintSheetProps {
  visible: boolean;
  onClose: () => void;
  /** Appelé une fois la feuille réellement disparue. */
  onClosed?: () => void;
  postcard: Postcard;
  design: PostcardDesign;
  /** Identité affichée : le service revérifie que c'est bien l'auteur de la carte. */
  actorId: ID;
  renders: PostcardRenders;
}

const LAYOUT_TEXTS: Record<PrintLayoutId, { title: TKey; hint: TKey }> = {
  'a6-front': { title: 'postcards.print.a6Front', hint: 'postcards.print.a6FrontHint' },
  'a6-duplex': { title: 'postcards.print.a6Duplex', hint: 'postcards.print.a6DuplexHint' },
  'a4-sheet': { title: 'postcards.print.a4Sheet', hint: 'postcards.print.a4SheetHint' },
};

/** Un navigateur imprimerait l'écran, pas la carte : le site passe par le PDF. */
const canPrint = Platform.OS !== 'web';

/** Hauteur réservée à l'aperçu : elle ne bouge pas quand on change de mise en page. */
const PREVIEW_HEIGHT = 180;

/** Message affiché DANS la feuille après un essai (un toast serait caché derrière elle). */
interface Result {
  icon: IconName;
  tone: Tone;
  title?: string;
  text: string;
  /** Android : proposer de noter soi-même l'impression. */
  canLog?: boolean;
}

/**
 * Impression d'une carte : on choisit la mise en page (carte A6 recto seul, recto et verso sur deux
 * pages, ou feuille A4 à découper), on voit ce qui sortira, puis on imprime ou on exporte un PDF
 * (sur le site : le PDF seulement, que la feuille de partage du téléphone sait imprimer).
 */
export function PrintSheet({ visible, onClose, onClosed, postcard, design, actorId, renders }: PrintSheetProps) {
  const { spacing } = useTheme();
  const [layout, setLayout] = useState<PrintLayoutId>('a6-front');
  const [busy, setBusy] = useState<'print' | 'pdf' | null>(null);
  const [result, setResult] = useState<Result | null>(null);
  const [boxWidth, setBoxWidth] = useState(0);
  const plan = useMemo(() => printPlan(layout, design.orientation), [layout, design.orientation]);

  const caption = t('postcards.print.caption');
  const drawnPdf = useCardPdf(visible ? renders.drawn : null, plan, { title: postcardFileBaseName(fileLabels().prefix, postcard.title), caption });

  const input = () => ({ layout, caption, labels: fileLabels(), drawnUri: drawnPdf });
  const notReady: Result = { icon: 'warning-outline', tone: 'warning', text: t('postcards.images.notReady') };

  const print = async () => {
    if (busy) return;
    setBusy('print');
    setResult(null);
    try {
      const outcome = await printPostcard(postcard.id, input(), actorId);
      if (outcome.status === 'printed') setResult({ icon: 'checkmark-circle-outline', tone: 'success', text: t('postcards.print.printed') });
      else if (outcome.status === 'opened') {
        setResult({ icon: 'help-circle-outline', tone: 'primary', title: t('postcards.print.openedTitle'), text: t('postcards.print.opened'), canLog: true });
      } else if (outcome.status === 'cancelled') setResult({ icon: 'close-circle-outline', tone: 'neutral', text: t('postcards.print.cancelled') });
      else if (outcome.status === 'unavailable') setResult({ icon: 'warning-outline', tone: 'warning', text: t('postcards.print.unavailable') });
      else if (outcome.status === 'no-image') setResult(notReady);
      else setResult({ icon: 'alert-circle-outline', tone: 'danger', text: t('postcards.print.error') });
    } catch (error) {
      setResult({ icon: 'alert-circle-outline', tone: 'danger', text: errorMessage(error) });
    } finally {
      setBusy(null);
    }
  };

  const exportPdf = async () => {
    if (busy) return;
    setBusy('pdf');
    setResult(null);
    try {
      const outcome = await exportPostcardPdf(postcard.id, input(), actorId);
      if (outcome.status === 'shared' || outcome.status === 'downloaded') {
        setResult({ icon: 'checkmark-circle-outline', tone: 'success', text: t(outcome.status === 'shared' ? 'postcards.print.pdfShared' : 'postcards.print.pdfDownloaded') });
      }
      else if (outcome.status === 'unavailable') setResult({ icon: 'warning-outline', tone: 'warning', text: t('postcards.print.pdfUnavailable') });
      else if (outcome.status === 'no-image') setResult(notReady);
      else setResult({ icon: 'alert-circle-outline', tone: 'danger', text: t('postcards.print.pdfError') });
    } catch (error) {
      setResult({ icon: 'alert-circle-outline', tone: 'danger', text: errorMessage(error) });
    } finally {
      setBusy(null);
    }
  };

  /** Android ne dit pas si l'on a imprimé : la personne peut le noter elle-même. */
  const logPrint = async () => {
    try {
      await recordPostcardSend(postcard.id, { channel: 'print' }, actorId);
      setResult({ icon: 'checkmark-circle-outline', tone: 'success', text: t('postcards.print.logged') });
    } catch (error) {
      setResult({ icon: 'alert-circle-outline', tone: 'danger', text: errorMessage(error) });
    }
  };

  const waiting = renders.status === 'preparing' || renders.status === 'failed';

  return (
    <Sheet
      visible={visible}
      onClose={onClose}
      onClosed={() => {
        setResult(null);
        onClosed?.();
      }}
      title={t('postcards.print.title')}
      scroll
      padded={false}
      footer={
        <View style={{ gap: spacing.sm }}>
          {/* Le résultat du dernier essai, toujours visible au-dessus des boutons. */}
          {result ? <Notice icon={result.icon} tone={result.tone} title={result.title} lines={[result.text]} testID="postcard-print-result" /> : null}
          {result?.canLog ? (
            <Button title={t('postcards.print.logPrint')} icon="checkmark" variant="tonal" onPress={() => void logPrint()} testID="postcard-print-log" />
          ) : null}
          {canPrint ? (
            <Button
              title={t('postcards.print.print')}
              icon="print-outline"
              onPress={() => void print()}
              loading={busy === 'print'}
              disabled={waiting || busy === 'pdf'}
              fullWidth
              testID="postcard-print-go"
            />
          ) : null}
          <Button
            title={t('postcards.print.pdf')}
            icon="document-outline"
            variant={canPrint ? 'secondary' : 'primary'}
            onPress={() => void exportPdf()}
            loading={busy === 'pdf' || drawnPdf === undefined}
            disabled={waiting || busy === 'print'}
            fullWidth
            testID="postcard-print-pdf"
          />
        </View>
      }
      testID="postcard-print-sheet">
      <View style={{ gap: spacing.md, paddingBottom: spacing.sm }}>
        <View style={{ paddingHorizontal: spacing.lg, gap: spacing.md }}>
          {renders.status === 'preparing' ? <Notice icon="hourglass-outline" lines={[t('postcards.images.wait')]} testID="postcard-print-wait" /> : null}
          {renders.status === 'failed' ? (
            <View style={{ gap: spacing.sm }}>
              <Notice
                icon="warning-outline"
                tone="warning"
                lines={[t(renders.fontsMissing ? 'postcards.images.fontsMissing' : 'postcards.images.failed')]}
                testID="postcard-print-failed"
              />
              <Button title={t('postcards.images.retry')} icon="refresh" variant="tonal" onPress={renders.retry} testID="postcard-print-retry" />
            </View>
          ) : null}

          {/* Ce qui sortira de l'imprimante, dessiné avec la vraie carte. */}
          <View style={styles.preview} onLayout={(event) => setBoxWidth(event.nativeEvent.layout.width)}>
            {boxWidth > 0 ? (
              <PrintPreview
                plan={plan}
                design={design}
                width={boxWidth}
                maxHeight={PREVIEW_HEIGHT}
                accessibilityLabel={t('postcards.print.preview', { name: t(LAYOUT_TEXTS[layout].title) })}
                testID="postcard-print-preview"
              />
            ) : null}
          </View>
        </View>

        <View accessibilityRole="radiogroup" accessibilityLabel={t('postcards.print.layout')}>
          {PRINT_LAYOUT_IDS.map((id) => (
            <SelectRow
              key={id}
              title={t(LAYOUT_TEXTS[id].title)}
              subtitle={t(LAYOUT_TEXTS[id].hint)}
              selected={layout === id}
              onPress={() => {
                setLayout(id);
                setResult(null);
              }}
              testID={`postcard-print-layout-${id}`}
            />
          ))}
        </View>

        <Text variant="footnote" tone="secondary" style={{ paddingHorizontal: spacing.lg }}>
          {canPrint ? `${t('postcards.print.tip')} ${t('postcards.print.pdfHint')}` : t('postcards.print.siteTip')}
        </Text>
      </View>
    </Sheet>
  );
}

const styles = StyleSheet.create({
  preview: { height: PREVIEW_HEIGHT, justifyContent: 'center' },
});
