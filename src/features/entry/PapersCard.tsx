import { Image } from 'expo-image';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';

import type { EntryRule } from '@/domain/entryRules';
import { missingPapers, paperFor, paperSlots, type PaperSlot, type TravelPaper } from '@/domain/papers';
import type { ID } from '@/domain/types';
import { errorMessage } from '@/features/common/errorMessage';
import { t } from '@/i18n';
import { pickTicketDocument, pickTicketImage, type DocumentResult } from '@/services/documents';
import { deleteFile, uriFor } from '@/services/files';
import { isExposedPaper, isSealedPaper, paperImageUri, previewPaper } from '@/services/paperVault';
import { haptics } from '@/services/haptics';
import { addPaper, removePaper } from '@/services/papers';
import { ActionSheet, Button, Card, Icon, IconButton, IconTile, PressableScale, Sheet, Text, confirm, useTheme, useToast, type IconName } from '@/ui';

import { AlertDot } from './AlertDot';
import { useMyPapers } from './useMyPapers';
import { usePapersLock } from './usePapersLock';

const ICONS: Record<PaperSlot['kind'], IconName> = { 'id-card': 'id-card', passport: 'book', authorization: 'document-text' };

function slotLabel(slot: PaperSlot): string {
  return t(`entry.papers.kind.${slot.kind}`, { name: slot.name ?? '' });
}

/**
 * « Mes papiers » : photo ou PDF de sa carte d'identité, de son passeport et de l'autorisation
 * demandée (ESTA…), pour les montrer au guichet. Gardés sur ce téléphone seulement.
 */
/** `titled` : `false` quand le titre de la page dit déjà « Mes papiers ». */
export function PapersCard({ rule, userId, titled = true }: { rule: EntryRule | null; userId: ID; titled?: boolean }) {
  const { colors, spacing, radius } = useTheme();
  const toast = useToast();
  const papers = useMyPapers(userId);
  const missing = missingPapers(rule, papers);
  const [adding, setAdding] = useState<PaperSlot | null>(null);
  // Image montrée dans la feuille : adresse gardée en mémoire seulement (papier chiffré sur le téléphone).
  const [viewing, setViewing] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  // Photos des papiers cachées tant que Face ID (ou le code) n'a pas été donné.
  const lock = usePapersLock();

  /** Face ID avant de montrer ou retirer un papier ; vrai si l'on peut continuer. Téléphone sans code : on prévient avant de MONTRER. */
  const unlock = async (toShow: boolean): Promise<boolean> => {
    const result = await lock.ensureUnlocked();
    if (result === 'no-lock') {
      if (!toShow) return true;
      const ok = await confirm({ title: t('entry.papers.noLockTitle'), message: t('entry.papers.noLockMessage'), confirmLabel: t('entry.papers.openAnyway') });
      if (ok) lock.openAnyway();
      return ok;
    }
    if (result === 'failed') toast.show(t('entry.papers.unlockFailed'), { tone: 'danger' });
    return result === 'ok';
  };

  const store = async (slot: PaperSlot, pick: () => Promise<DocumentResult>) => {
    if (busy) return;
    setBusy(true);
    try {
      const result = await pick();
      if (result.status === 'cancelled') return;
      if (result.status === 'denied') return void toast.show(t('entry.papers.cameraDenied'), { tone: 'danger' });
      if (result.status === 'unavailable') return void toast.show(t('entry.papers.unavailable'), { tone: 'danger' });
      if (result.status === 'error') {
        const unsupported = result.message === 'unsupported_type';
        return void toast.show(t(unsupported ? 'entry.papers.unsupported' : 'entry.papers.failed'), { tone: 'danger' });
      }
      if (result.document.fileKind === 'pkpass') {
        await deleteFile(result.document.file);
        return void toast.show(t('entry.papers.unsupported'), { tone: 'danger' });
      }
      const added = await addPaper(userId, { kind: slot.kind, name: slot.name, file: result.document.file, fileKind: result.document.fileKind }, userId);
      // Rangé mais pas chiffré (coffre du téléphone muet, place manquante…) : on le dit, on ne fait pas semblant.
      if (isExposedPaper(added.file)) {
        haptics.warning();
        return void toast.show(t('entry.papers.addedPlain'), { tone: 'danger' });
      }
      haptics.success();
      toast.show(t('entry.papers.added'), { tone: 'success' });
    } catch (error) {
      toast.show(errorMessage(error), { tone: 'danger' });
    } finally {
      setBusy(false);
    }
  };

  const view = async (paper: TravelPaper, label: string) => {
    if (!(await unlock(true))) return;
    // Aperçu du téléphone (plein écran, zoom) ; sinon l'image dans une feuille.
    if (await previewPaper(paper.file, label)) return;
    const image = paper.fileKind === 'image' ? await paperImageUri(paper.file) : null;
    if (image) setViewing(image);
    else toast.show(t('entry.papers.previewFailed'), { tone: 'danger' });
  };

  const remove = async (paper: TravelPaper, label: string) => {
    if (!(await unlock(false))) return;
    const ok = await confirm({
      title: t('entry.papers.removeConfirm', { label }),
      message: t('entry.papers.removeMessage'),
      confirmLabel: t('entry.papers.remove'),
      destructive: true,
    });
    if (!ok) return;
    try {
      await removePaper(userId, paper.id, userId);
      toast.show(t('entry.papers.removed'), { tone: 'success' });
    } catch (error) {
      toast.show(errorMessage(error), { tone: 'danger' });
    }
  };

  return (
    <Card testID="papers-card">
      <View style={{ gap: spacing.md }}>
        {titled ? (
          <View style={[styles.row, { gap: spacing.sm }]}>
            <Icon name="lock-closed" size={18} tone="secondary" />
            <Text variant="title2" accessibilityRole="header" style={styles.flex}>
              {t('entry.papers.title')}
            </Text>
          </View>
        ) : null}
        {paperSlots(rule, papers).map((slot) => {
          const label = slotLabel(slot);
          const paper = paperFor(slot, papers);
          const alert =
            !paper && (slot.kind === 'authorization' ? missing.includes('authorization') : missing.includes('identity'));
          const key = slot.name ? `${slot.kind}-${slot.name}` : slot.kind;
          // Papier chiffré : pas de vignette (elle obligerait à l'ouvrir en mémoire), une icône suffit.
          const uri = paper?.fileKind === 'image' && !isSealedPaper(paper.file) ? uriFor(paper.file) : null;
          return (
            <View key={key} style={[styles.row, { gap: spacing.md }]} testID={`paper-${key}`}>
              <View>
                <IconTile icon={ICONS[slot.kind]} size={44} />
                {alert ? <AlertDot size={18} style={styles.iconDot} testID={`paper-${key}-alert`} /> : null}
              </View>
              <View style={styles.flex}>
                <Text variant="headline">{label}</Text>
                {alert ? (
                  <Text variant="footnote" tone="danger" weight="semibold" accessibilityLabel={t('entry.papers.missingA11y', { label })}>
                    {t('entry.papers.missing')}
                  </Text>
                ) : null}
                {paper && isExposedPaper(paper.file) ? (
                  <Text variant="footnote" tone="danger" weight="semibold" testID={`paper-${key}-plain`}>
                    {t('entry.papers.plain')}
                  </Text>
                ) : null}
              </View>
              {paper ? (
                <>
                  <PressableScale
                    onPress={() => void view(paper, label)}
                    accessibilityRole="button"
                    accessibilityLabel={t(lock.unlocked ? 'entry.papers.viewA11y' : 'entry.papers.lockedA11y', { label })}
                    style={[styles.thumb, { borderRadius: radius.sm, backgroundColor: colors.surfaceAlt, borderColor: colors.border }]}
                    testID={`paper-${key}-view`}>
                    {!lock.unlocked ? (
                      <Icon name="lock-closed" size={20} tone="secondary" />
                    ) : uri ? (
                      <Image source={{ uri }} style={StyleSheet.absoluteFill} contentFit="cover" />
                    ) : (
                      <Icon name={paper.fileKind === 'image' ? 'image' : 'document'} size={22} tone="secondary" />
                    )}
                  </PressableScale>
                  <IconButton
                    icon="trash-outline"
                    tone="secondary"
                    onPress={() => void remove(paper, label)}
                    accessibilityLabel={t('entry.papers.removeA11y', { label })}
                    testID={`paper-${key}-remove`}
                  />
                </>
              ) : (
                <Button
                  title={t('entry.papers.add')}
                  icon="add"
                  size="sm"
                  variant={alert ? 'primary' : 'secondary'}
                  onPress={() => setAdding(slot)}
                  accessibilityLabel={t('entry.papers.addA11y', { label })}
                  testID={`paper-${key}-add`}
                />
              )}
            </View>
          );
        })}
        {lock.noLock ? (
          <View style={[styles.row, { gap: spacing.sm }]} testID="papers-no-lock">
            <Icon name="warning" size={18} tone="danger" />
            <Text variant="footnote" tone="danger" weight="semibold" style={styles.flex}>
              {t('entry.papers.noLock')}
            </Text>
          </View>
        ) : null}
        <Text variant="caption" tone="tertiary">
          {t('entry.papers.note')}
        </Text>
      </View>

      <ActionSheet
        visible={adding !== null}
        onClose={() => setAdding(null)}
        title={adding ? t('entry.papers.addTitle', { label: slotLabel(adding) }) : undefined}
        actions={
          adding
            ? [
                { key: 'camera', label: t('entry.papers.camera'), icon: 'camera-outline', onPress: () => void store(adding, () => pickTicketImage('camera', 'papers')) },
                { key: 'library', label: t('entry.papers.library'), icon: 'image-outline', onPress: () => void store(adding, () => pickTicketImage('library', 'papers')) },
                { key: 'file', label: t('entry.papers.file'), icon: 'document-outline', onPress: () => void store(adding, () => pickTicketDocument('papers')) },
              ]
            : []
        }
      />
      <Sheet visible={viewing !== null} onClose={() => setViewing(null)} title={t('entry.papers.title')} testID="paper-viewer">
        {viewing ? <Image source={{ uri: viewing }} style={styles.full} contentFit="contain" /> : null}
      </Sheet>
    </Card>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center' },
  flex: { flex: 1 },
  icon: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center' },
  iconDot: { position: 'absolute', top: -6, right: -6 },
  thumb: { width: 56, height: 44, overflow: 'hidden', alignItems: 'center', justifyContent: 'center', borderWidth: 1 },
  full: { width: '100%', height: 420 },
});
