import { Image } from 'expo-image';
import { useEffect, useState } from 'react';
import { Platform, StyleSheet, View } from 'react-native';

import { useSyncState } from '@/data/syncState';
import { MOST_TICKET_BYTES } from '@/domain/sharedFiles';
import { storagePathOf } from '@/domain/sync';
import type { Ticket } from '@/domain/types';
import { DocumentViewer } from '@/features/common/DocumentViewer';
import { useLocalFileUri } from '@/features/common/useLocalFileUri';
import { missingFileText, useFilesReach, useMissingFile } from '@/features/common/useSharedFiles';
import { t } from '@/i18n';
import { previewDocument, shareDocument } from '@/services/documents';
import { keepPdfReader } from '@/services/pdfPages';
import { downloadRecap } from '@/services/recapImage';
import { mimeTypeForTicketFile, shareFileName } from '@/services/serviceHelpers';
import { shareFile } from '@/services/share';
import { Button, PressableScale, Text, useTheme, useToast } from '@/ui';

import { fileKindOf } from './ticketModel';

export interface TicketFileProps {
  ticket: Pick<Ticket, 'tripId' | 'visibility' | 'file' | 'fileKind' | 'fileName' | 'title'>;
  /** Prénom de qui a ajouté le document ; absent : c'est moi. */
  ownerName?: string;
  /** « Ouvrir le billet » par défaut. */
  openLabel?: string;
}

/**
 * Le document d'un billet ou d'une réservation : l'ouvrir en grand, le partager ou l'enregistrer. Le même bloc sur la fiche du
 * billet et sur celle du logement. Sur téléphone, l'aperçu du système ; sur le site, une fenêtre de l'app, même sans réseau.
 */
export function TicketFile({ ticket, ownerName, openLabel = t('tickets.detail.open') }: TicketFileProps) {
  const { colors, radius, spacing } = useTheme();
  const toast = useToast();
  const kind = fileKindOf(ticket);
  const uri = useLocalFileUri(ticket.file);
  const missing = useMissingFile(ticket.tripId, ticket.file);
  const note = useOwnFileNote(ticket, !ownerName);
  const [open, setOpen] = useState(false);
  const web = Platform.OS === 'web';
  const pdfHere = kind === 'pdf' && !!uri;
  // Le lecteur de PDF est gardé sur le téléphone dès qu'on voit la fiche : le jour J, la gare n'a pas forcément de réseau.
  useEffect(() => {
    if (pdfHere) keepPdfReader();
  }, [pdfHere]);

  if (!kind || !ticket.file) return null;
  if (!uri) {
    return (
      <Text variant="footnote" tone="secondary" testID="ticket-file-absent">
        {missingFileText(missing, ownerName)}
      </Text>
    );
  }
  const path = ticket.file;

  const share = async () => {
    let done = false;
    if (web) {
      const fileName = shareFileName(ticket.fileName || ticket.title, path);
      const outcome = await shareFile({ uri, mimeType: mimeTypeForTicketFile(kind, path) ?? '', fileName }, { dialogTitle: ticket.title });
      done = outcome.status === 'shared';
      if (!done && downloadRecap(uri, fileName)) {
        toast.show(t('common.document.downloaded'), { tone: 'success' });
        return;
      }
    } else done = await shareDocument(path, ticket.fileName || ticket.title);
    if (!done) toast.show(t('common.document.shareFailed'), { tone: 'danger' });
  };

  const show = async () => {
    if (web) setOpen(true);
    else if (!(await previewDocument(path, ticket.title))) toast.show(t('common.document.openFailed'), { tone: 'danger' });
  };
  // Une carte Wallet ne se dessine pas : sur le site, on la confie au téléphone.
  const shown = !(web && kind === 'pkpass');

  return (
    <View style={{ gap: spacing.sm }}>
      {kind === 'image' ? (
        <PressableScale onPress={show} accessibilityRole="button" accessibilityLabel={t('tickets.detail.previewLabel')} testID="ticket-image-open">
          <View style={[styles.preview, { backgroundColor: colors.surfaceAlt, borderRadius: radius.lg }]}>
            <Image source={{ uri }} contentFit="contain" style={styles.image} testID="ticket-image" />
          </View>
        </PressableScale>
      ) : null}
      {shown ? <Button title={openLabel} icon="open-outline" onPress={show} fullWidth testID="ticket-open" /> : null}
      <Button
        title={t('common.document.share')}
        icon="share-outline"
        variant={shown ? 'secondary' : 'primary'}
        onPress={share}
        fullWidth
        testID="ticket-share-file"
      />
      {note ? (
        <Text variant="footnote" tone="secondary" testID="ticket-file-note">
          {note}
        </Text>
      ) : null}
      {web ? <DocumentViewer file={open && shown ? { uri, kind } : null} title={ticket.title} onClose={() => setOpen(false)} onShare={share} /> : null}
    </View>
  );
}

/** Mon billet est partagé, mais les autres n'auront pas son fichier : on le dit sur sa fiche. */
function useOwnFileNote({ tripId, visibility, file }: TicketFileProps['ticket'], mine: boolean): string | null {
  const reach = useFilesReach(tripId);
  const refused = useSyncState((state) => !!file && state.refusedFiles.includes(storagePathOf(tripId, file)));
  if (!mine || visibility === 'private') return null;
  if (refused) return t('tickets.detail.fileRefused', { most: Platform.OS === 'web' ? MOST_TICKET_BYTES / 1_000_000 : 50 });
  return reach === 'stays' ? t('tickets.detail.fileStays') : null;
}

const styles = StyleSheet.create({
  preview: { height: 280, overflow: 'hidden' },
  image: { width: '100%', height: '100%' },
});
