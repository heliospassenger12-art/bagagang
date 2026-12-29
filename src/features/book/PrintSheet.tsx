import { useMemo, type ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';

import { BOOK_PRINTERS } from '@/data/bookPrinters';
import { PARTNER_PROGRAMS } from '@/data/partners';
import { transportLink, type BookingLink } from '@/domain/partners';
import { printerBook, type BookInput } from '@/domain/tripBook';
import type { ID } from '@/domain/types';
import { PartnerMention } from '@/features/partners';
import { t, tn } from '@/i18n';
import { openBookingLink } from '@/services/booking';
import { Button, Card, Divider, Icon, ListRow, memoryColors, ProgressBar, Sheet, Text, useTheme, useToast } from '@/ui';

import { useBookFile } from './useBookFile';

/** Liens neutres tant qu'aucun contrat n'est signé (`src/data/partners`). */
const PRINTERS = BOOK_PRINTERS.map((printer) => ({ ...printer, link: transportLink(printer.url, PARTNER_PROGRAMS) }));
const PAID = PRINTERS.some(({ link }) => link.partner !== null);

export interface PrintSheetProps {
  visible: boolean;
  onClose: () => void;
  /** Le livre de l'écran : mêmes albums, mêmes accords. */
  input: BookInput;
  photos: ReadonlyMap<ID, string>;
  cover: number;
}

/**
 * « Le faire imprimer » : garder le fichier fait pour un imprimeur, savoir où le déposer et quoi choisir. L'app ne vend
 * rien et n'envoie rien : c'est la personne qui dépose son fichier.
 */
export function PrintSheet({ visible, onClose, input, photos, cover }: PrintSheetProps) {
  const { spacing } = useTheme();
  const toast = useToast();
  const { pages, missing } = useMemo(() => printerBook(input), [input]);
  const file = useBookFile({ pages, photos, cover, tripName: '', title: t('book.printFile'), printer: true });

  const open = async (link: BookingLink) => {
    if (!(await openBookingLink(link))) toast.show(t('partners.book.failed'), { tone: 'danger' });
  };

  return (
    <Sheet visible={visible} onClose={onClose} title={t('book.print')} scroll testID="book-print-sheet">
      {missing > 0 ? (
        <View style={{ gap: spacing.sm }}>
          <Text weight="semibold">{tn('book.printMissing', missing)}</Text>
          <Text tone="secondary">{t('book.printHome')}</Text>
        </View>
      ) : (
        <View style={{ gap: spacing.xl }}>
          <Step number={1} title={t('book.printKeep')}>
            {file.progress ? <ProgressBar value={file.progress.done / Math.max(1, file.progress.total)} /> : null}
            <Button
              title={file.progress ? t('book.creating', { done: Math.min(file.progress.done + 1, file.progress.total), total: file.progress.total }) : t(file.ready ? 'book.printSave' : 'book.printPrepare')}
              icon={file.ready ? 'download-outline' : 'document-outline'}
              onPress={() => void (file.ready ? file.share() : file.create())}
              disabled={!!file.progress}
              fullWidth
              testID={file.ready ? 'book-print-save' : 'book-print-prepare'}
            />
          </Step>
          <Step number={2} title={t('book.printSend')}>
            <Card padding="none">
              {PRINTERS.map(({ id, name, language, link }, index) => (
                <View key={id}>
                  {index > 0 ? <Divider /> : null}
                  <ListRow title={name} subtitle={t(language === 'fr' ? 'book.printFrench' : 'book.printEnglish')} right={<Icon name="open-outline" size={18} tone="secondary" />} onPress={() => void open(link)} testID={`book-printer-${id}`} />
                  {link.partner ? <PartnerMention kind="link" name={link.partner.name} /> : null}
                </View>
              ))}
            </Card>
          </Step>
          <Step number={3} title={t('book.printChoose')}>
            <Text testID="book-print-options">{t('book.printOptions', { count: pages.length })}</Text>
          </Step>
          <Text variant="footnote" tone="secondary">
            {PAID ? t('book.printPhotos') : `${t('book.printFree')} ${t('book.printPhotos')}`}
          </Text>
        </View>
      )}
    </Sheet>
  );
}

function Step({ number, title, children }: { number: number; title: string; children: ReactNode }) {
  const { spacing } = useTheme();
  const { fill, ink } = memoryColors.all;
  return (
    <View style={{ gap: spacing.md }}>
      <View style={[styles.row, { gap: spacing.md }]}>
        <View style={[styles.number, { backgroundColor: fill }]}>
          <Text weight="bold" style={{ color: ink }}>
            {number}
          </Text>
        </View>
        <Text variant="headline" style={styles.flex}>
          {title}
        </Text>
      </View>
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  row: { flexDirection: 'row', alignItems: 'center' },
  number: { width: 30, height: 30, borderRadius: 15, alignItems: 'center', justifyContent: 'center' },
});
