import { router } from 'expo-router';
import { StyleSheet, View } from 'react-native';

import type { TripContext } from '@/data/hooks';
import { fitFrame, titleCardText } from '@/domain/montage';
import type { Montage } from '@/domain/types';
import { errorMessage } from '@/features/common/errorMessage';
import { goBackOr } from '@/features/planning/planDisplay';
import { Notice } from '@/features/share/Notice';
import { CurrentUserChip } from '@/features/trip';
import { t } from '@/i18n';
import { setMontageShare } from '@/services/montage';
import { Button, Chip, Icon, IconButton, Screen, ScreenHeader, Text, useTheme, VisibilityControl } from '@/ui';

import { MontageGuideCard } from './MontageGuideCard';
import { editMontagePath, montagePreviewPath, montagesPath } from './montagePaths';
import { MontageResultCard } from './MontageResultCard';
import { MontageSelectionCard } from './MontageSelectionCard';
import { MontageStatusChip } from './MontageStatusChip';
import { FORMAT_ICONS, formatLabel } from './montageText';
import { MontageThumbnail } from './MontageThumbnail';
import { useMontageActions } from './useMontageActions';
import { useMontageMedia, useTripMediaRows } from './useMontageData';

export interface MontageDetailProps {
  ctx: TripContext;
  /** Montage que l'identité affichée a le droit de voir (déjà vérifié par l'écran). */
  montage: Montage;
}

/** Côté le plus long de la vignette de l'en-tête, dessinée au format du film. */
const HERO_EDGE = 92;

/**
 * Fiche d'un montage.
 * - Son auteur : vidéo terminée, sélection, aperçu animé, les trois étapes CapCut, partage du
 *   montage, modification et suppression.
 * - Les autres personnes qui le voient : titre, état, vidéo terminée, et de la sélection
 *   uniquement les médias des albums partagés avec elles.
 */
export function MontageDetail({ ctx, montage }: MontageDetailProps) {
  const { tripId, trip, me, members, usersById } = ctx;
  const { spacing } = useTheme();
  const mine = montage.ownerId === me.id;
  const ownerName = usersById[montage.ownerId]?.name ?? '?';

  const rows = useTripMediaRows(tripId);
  // Jamais plus que ce que l'identité affichée a le droit de voir (ou, pour l'auteur, de diffuser).
  const selection = useMontageMedia(montage, trip, me, rows);
  const actions = useMontageActions(ctx, montage);

  const hero = fitFrame(montage.format, { width: HERO_EDGE, height: HERO_EDGE });
  const cardText = titleCardText(montage);
  const openEdit = () => router.push(editMontagePath(tripId, montage.id));
  const shareHint =
    montage.visibility === 'private'
      ? t('montage.form.privateHint')
      : montage.visibility === 'group'
        ? t('montage.form.groupHint')
        : t('montage.form.customHint');

  return (
    <Screen
      scroll
      header={
        <ScreenHeader
          title={t('montage.detail.headerTitle')}
          subtitle={trip.name}
          back={() => goBackOr(montagesPath(tripId))}
          right={
            <>
              {mine ? (
                <IconButton
                  icon="create-outline"
                  onPress={openEdit}
                  accessibilityLabel={t('montage.detail.edit')}
                  testID="montage-edit"
                />
              ) : null}
              <CurrentUserChip />
            </>
          }
        />
      }
      testID="montage-screen">
      <View style={{ gap: spacing.lg, paddingTop: spacing.sm }}>
        {/* --- Titre, partage, état -------------------------------------------------- */}
        <View style={[styles.hero, { gap: spacing.md }]}>
          <MontageThumbnail montage={montage} cover={selection.items[0]} width={hero.width} height={hero.height} />
          <View style={[styles.flex, { gap: spacing.sm }]}>
            <Text variant="title" accessibilityRole="header" testID="montage-title">
              {montage.title}
            </Text>
            <View style={[styles.wrap, { gap: spacing.sm }]}>
              <VisibilityControl
                value={{ visibility: montage.visibility, sharedWith: montage.sharedWith }}
                onChange={mine ? async (next) => void (await setMontageShare(montage.id, next, me.id)) : undefined}
                members={members}
                ownerId={montage.ownerId}
                currentUserId={me.id}
                ownerName={ownerName}
                describeError={(error) => errorMessage(error, { forbidden: t('montage.form.forbidden') })}
                testID={`montage-visibility-${montage.visibility}`}
              />
              <MontageStatusChip status={montage.status} />
            </View>
            {mine ? null : (
              <Text variant="footnote" tone="secondary" testID="montage-owner">
                {t('montage.detail.ownerLine', { name: ownerName })}
              </Text>
            )}
          </View>
        </View>

        <View style={[styles.wrap, { gap: spacing.sm }]}>
          <Chip
            label={`${formatLabel(montage.format)} · ${montage.format}`}
            icon={FORMAT_ICONS[montage.format]}
            testID="montage-format"
          />
          {cardText ? <Chip label={cardText} icon="text-outline" style={styles.shrink} testID="montage-intro" /> : null}
        </View>

        {/* Ce que le partage montre (et ne montre pas) : rappelé à l'auteur, là où il le règle. */}
        {mine ? (
          <View style={[styles.note, { gap: spacing.xs + 2 }]}>
            <Icon name="information-circle-outline" size={16} tone="secondary" />
            <Text variant="footnote" tone="secondary" style={styles.flex} testID="montage-share-hint">
              {montage.visibility === 'private' ? shareHint : `${shareHint} ${t('montage.form.mediaFollow')}`}
            </Text>
          </View>
        ) : null}

        {/* --- La vidéo terminée ------------------------------------------------------ */}
        {montage.resultFile ? (
          <MontageResultCard
            montage={montage}
            busy={actions.busy !== null}
            sharing={actions.busy === 'share'}
            saving={actions.busy === 'save'}
            onShare={actions.shareVideo}
            onSave={actions.saveVideo}
          />
        ) : mine ? null : (
          <Notice
            icon="hourglass-outline"
            title={t('montage.detail.waitingTitle')}
            lines={[t('montage.detail.waitingMessage', { name: ownerName })]}
            testID="montage-waiting"
          />
        )}

        {/* --- La sélection et son aperçu animé ---------------------------------------- */}
        <MontageSelectionCard
          selection={selection}
          isOwner={mine}
          onPreview={() => router.push(montagePreviewPath(tripId, montage.id))}
          onEdit={openEdit}
        />

        {/* --- Le montage dans CapCut, puis les actions de l'auteur ---------------------- */}
        {mine ? (
          <>
            <MontageGuideCard montage={montage} sendable={selection.items.length} actions={actions} />
            <View style={{ gap: spacing.sm }}>
              <Button
                title={t('montage.detail.edit')}
                icon="create-outline"
                variant="secondary"
                onPress={openEdit}
                fullWidth
                testID="montage-edit-button"
              />
              <Button
                title={t('montage.detail.delete')}
                icon="trash-outline"
                variant="danger"
                onPress={actions.remove}
                fullWidth
                testID="montage-delete"
              />
            </View>
          </>
        ) : null}
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  hero: { flexDirection: 'row', alignItems: 'flex-start' },
  flex: { flex: 1 },
  wrap: { flexDirection: 'row', alignItems: 'center', flexWrap: 'wrap' },
  shrink: { flexShrink: 1 },
  note: { flexDirection: 'row', alignItems: 'flex-start' },
});
