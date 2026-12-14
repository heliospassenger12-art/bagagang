import { router } from 'expo-router';
import { useMemo, useState } from 'react';
import { StyleSheet, View } from 'react-native';

import type { TripContext } from '@/data/hooks';
import { formatDateRange } from '@/domain/dates';
import { clockDuration, MONTAGE_INTRO_MAX, moveMediaId, sameMediaOrder } from '@/domain/montage';
import {
  applyMontageStyle,
  buildPlayback,
  changeMontageEdit,
  END_CREDITS_TEXT_MAX,
  normalizeMontageEdit,
  PHOTO_DURATIONS,
  sameMontageEdit,
  setClipEdit,
  TRANSITION_SPEEDS,
} from '@/domain/montageEdit';
import type { ID, Montage, MontageClipEdit, MontageEdit } from '@/domain/types';
import { errorMessage } from '@/features/common/errorMessage';
import { goBackOr } from '@/features/planning/planDisplay';
import { t } from '@/i18n';
import { haptics } from '@/services/haptics';
import { setMontageMedia, updateMontage, updateMontageEdit } from '@/services/montage';
import {
  Badge,
  Button,
  Card,
  Chip,
  confirm,
  Divider,
  Screen,
  ScreenHeader,
  SegmentedControl,
  SwitchRow,
  Text,
  TextField,
  useTheme,
  useToast,
} from '@/ui';

import { montagePath, montagePreviewPath } from '../montagePaths';
import { useMontageMedia, useTripMediaRows } from '../useMontageData';
import { ClipSheet } from './ClipSheet';
import { FilterPicker } from './FilterPicker';
import { MusicPicker } from './MusicPicker';
import { StudioSection } from './StudioSection';
import { StylePicker } from './StylePicker';
import { secondsLabel, styleName } from './studioText';
import { TimelineStrip } from './TimelineStrip';
import { TransitionPicker } from './TransitionPicker';

export interface MontageStudioProps {
  ctx: TripContext;
  /** Montage de l'identité affichée (seul son auteur le règle : vérifié par l'écran ET par le service). */
  montage: Montage;
}

type Speed = 'fast' | 'normal' | 'slow';
const SPEEDS: Record<Speed, number> = { fast: TRANSITION_SPEEDS[0], normal: TRANSITION_SPEEDS[1], slow: TRANSITION_SPEEDS[2] };

function speedOf(ms: number): Speed {
  if (ms <= (SPEEDS.fast + SPEEDS.normal) / 2) return 'fast';
  if (ms <= (SPEEDS.normal + SPEEDS.slow) / 2) return 'normal';
  return 'slow';
}

/**
 * « Régler le film » : style prêt à l'emploi, médias (légende, durée, transition, ordre), musique,
 * transitions, effets et textes. Rien n'est enregistré avant « Enregistrer » ou « Voir le film ».
 */
export function MontageStudio({ ctx, montage }: MontageStudioProps) {
  const { tripId, trip, me, members } = ctx;
  const { spacing } = useTheme();
  const toast = useToast();

  const rows = useTripMediaRows(tripId);
  const selection = useMontageMedia(montage, trip, me, rows);
  const savedEdit = useMemo(() => normalizeMontageEdit(montage.edit, montage.mediaIds), [montage.edit, montage.mediaIds]);
  const savedOrder = useMemo(() => selection.items.map((item) => item.id), [selection.items]);

  const [edit, setEdit] = useState<MontageEdit>(savedEdit);
  const [order, setOrder] = useState<ID[]>(savedOrder);
  const [intro, setIntro] = useState(montage.intro);
  const [openClip, setOpenClip] = useState<ID | null>(null);
  const [saving, setSaving] = useState(false);

  const itemsById = useMemo(() => new Map(selection.items.map((item) => [item.id, item])), [selection.items]);
  const items = useMemo(() => order.map((id) => itemsById.get(id)).filter((item) => !!item), [order, itemsById]);
  const clipIndex = openClip ? order.indexOf(openClip) : -1;

  const dirty =
    !sameMontageEdit(edit, savedEdit) || !sameMediaOrder(order, savedOrder) || intro.trim() !== montage.intro.trim();

  const playback = useMemo(
    () =>
      buildPlayback({
        montage: { title: montage.title, intro, mediaIds: order, edit },
        items,
        credits: { names: members.map((member) => member.name), startDate: trip.startDate, endDate: trip.endDate },
      }),
    [montage.title, intro, order, edit, items, members, trip.startDate, trip.endDate],
  );

  const change = (patch: Partial<Omit<MontageEdit, 'styleId' | 'clips'>>) => setEdit((current) => changeMontageEdit(current, patch));
  const changeClip = (mediaId: ID, patch: Partial<MontageClipEdit>) => setEdit((current) => setClipEdit(current, mediaId, patch));
  const move = (from: number, to: number) => {
    haptics.selection();
    setOrder((current) => moveMediaId(current, from, to));
  };

  const save = async (): Promise<boolean> => {
    if (saving) return false;
    setSaving(true);
    try {
      if (intro.trim() !== montage.intro.trim()) await updateMontage(montage.id, { intro }, me.id);
      if (!sameMediaOrder(order, savedOrder)) await setMontageMedia(montage.id, order, me.id);
      await updateMontageEdit(montage.id, edit, me.id);
      haptics.success();
      return true;
    } catch (error) {
      toast.show(errorMessage(error, { forbidden: t('montage.studio.forbidden') }), { tone: 'danger' });
      return false;
    } finally {
      setSaving(false);
    }
  };

  const saveAndStay = async () => {
    if (await save()) toast.show(t('montage.studio.saved'), { tone: 'success' });
  };
  const saveAndPlay = async () => {
    if (!dirty || (await save())) router.push(montagePreviewPath(tripId, montage.id));
  };
  const leave = async () => {
    if (dirty) {
      const ok = await confirm({
        title: t('montage.studio.discardTitle'),
        message: t('montage.studio.discardMessage'),
        confirmLabel: t('montage.studio.discard'),
        cancelLabel: t('montage.studio.keep'),
        destructive: true,
      });
      if (!ok) return;
    }
    goBackOr(montagePath(tripId, montage.id));
  };

  const credits = [montage.title, members.map((member) => member.name).join(' · '), formatDateRange(trip.startDate, trip.endDate)]
    .filter(Boolean)
    .join('\n');

  return (
    <Screen
      scroll
      keyboardAvoiding
      header={<ScreenHeader title={t('montage.studio.title')} subtitle={montage.title} back={leave} />}
      footer={
        <View style={{ gap: spacing.xs }}>
          {dirty ? (
            <Text variant="caption" tone="secondary" align="center" testID="montage-studio-dirty">
              {t('montage.studio.unsaved')}
            </Text>
          ) : null}
          <View style={[styles.row, { gap: spacing.sm }]}>
            <Button
              title={t('montage.studio.play')}
              icon="play"
              variant="tonal"
              size="lg"
              onPress={saveAndPlay}
              disabled={saving || items.length === 0}
              style={styles.flex}
              testID="montage-studio-play"
            />
            <Button
              title={t('montage.studio.save')}
              icon="checkmark"
              size="lg"
              onPress={saveAndStay}
              loading={saving}
              disabled={!dirty}
              style={styles.flex}
              testID="montage-studio-save"
            />
          </View>
        </View>
      }
      testID="montage-studio">
      <View style={{ gap: spacing.xxl, paddingTop: spacing.sm, paddingBottom: spacing.xl }}>
        <Text variant="subhead" tone="secondary" testID="montage-studio-duration">
          {t('montage.studio.duration', { duration: clockDuration(playback.totalMs) || '0:00' })}
        </Text>

        {/* --- Style ------------------------------------------------------------------------- */}
        <StudioSection
          icon="color-wand-outline"
          title={t('montage.studio.sections.styles')}
          hint={t('montage.studio.sections.stylesHint')}
          right={edit.styleId ? null : <Badge text={styleName(null)} tone="primary" />}
          testID="montage-studio-styles">
          <StylePicker
            value={edit.styleId}
            onChange={(id) => {
              haptics.selection();
              setEdit((current) => applyMontageStyle(current, id));
            }}
          />
        </StudioSection>

        {/* --- Médias ------------------------------------------------------------------------ */}
        {items.length > 0 ? (
          <StudioSection
            icon="images-outline"
            title={t('montage.studio.sections.timeline')}
            hint={t('montage.studio.sections.timelineHint')}
            testID="montage-studio-timeline">
            <TimelineStrip items={items} edit={edit} onOpen={setOpenClip} />
            <View style={{ gap: spacing.sm }}>
              <Text variant="subhead" weight="semibold">
                {t('montage.studio.transitions.photoDuration')}
              </Text>
              <View style={[styles.wrap, { gap: spacing.sm }]}>
                {PHOTO_DURATIONS.map((ms) => (
                  <Chip
                    key={ms}
                    label={secondsLabel(ms)}
                    icon="time-outline"
                    selected={edit.photoDurationMs === ms}
                    onPress={() => change({ photoDurationMs: ms })}
                    testID={`montage-duration-${ms}`}
                  />
                ))}
              </View>
            </View>
          </StudioSection>
        ) : null}

        {/* --- Musique ----------------------------------------------------------------------- */}
        <StudioSection icon="musical-notes-outline" title={t('montage.studio.sections.music')} testID="montage-studio-music">
          <MusicPicker edit={edit} onChange={change} />
        </StudioSection>

        {/* --- Transitions ------------------------------------------------------------------- */}
        <StudioSection
          icon="swap-horizontal-outline"
          title={t('montage.studio.sections.transitions')}
          hint={t('montage.studio.transitions.general')}
          testID="montage-studio-transitions">
          <TransitionPicker
            value={edit.transition}
            onChange={(transition) => change({ transition: transition ?? 'fade' })}
            testIDPrefix="montage-transition"
          />
          {edit.transition !== 'none' ? (
            <View style={{ gap: spacing.sm }}>
              <Text variant="subhead" weight="semibold">
                {t('montage.studio.transitions.speed')}
              </Text>
              <SegmentedControl<Speed>
                options={[
                  { value: 'fast', label: t('montage.studio.transitions.fast'), icon: 'flash-outline' },
                  { value: 'normal', label: t('montage.studio.transitions.normal') },
                  { value: 'slow', label: t('montage.studio.transitions.slow'), icon: 'hourglass-outline' },
                ]}
                value={speedOf(edit.transitionMs)}
                onChange={(speed) => change({ transitionMs: SPEEDS[speed] })}
                accessibilityLabel={t('montage.studio.transitions.speed')}
                testID="montage-transition-speed"
              />
            </View>
          ) : null}
        </StudioSection>

        {/* --- Effets ------------------------------------------------------------------------ */}
        <StudioSection icon="sparkles-outline" title={t('montage.studio.sections.effects')} testID="montage-studio-effects">
          <View style={{ gap: spacing.sm }}>
            <Text variant="subhead" weight="semibold">
              {t('montage.studio.effects.filter')}
            </Text>
            <FilterPicker
              value={edit.filter}
              onChange={(filter) => change({ filter })}
              sample={items.find((item) => item.kind === 'photo') ?? items[0]}
            />
          </View>
          <Card padding="none">
            <View style={{ paddingHorizontal: spacing.lg }}>
              <SwitchRow
                icon="scan-outline"
                label={t('montage.studio.effects.kenBurns')}
                description={t('montage.studio.effects.kenBurnsHint')}
                value={edit.kenBurns}
                onValueChange={(kenBurns) => change({ kenBurns })}
                testID="montage-effect-kenburns"
              />
              <Divider />
              <SwitchRow
                icon="ellipse-outline"
                label={t('montage.studio.effects.vignette')}
                description={t('montage.studio.effects.vignetteHint')}
                value={edit.vignette}
                onValueChange={(vignette) => change({ vignette })}
                testID="montage-effect-vignette"
              />
              <Divider />
              <SwitchRow
                icon="aperture-outline"
                label={t('montage.studio.effects.grain')}
                description={t('montage.studio.effects.grainHint')}
                value={edit.grain}
                onValueChange={(grain) => change({ grain })}
                testID="montage-effect-grain"
              />
              <Divider />
              <SwitchRow
                icon="tablet-landscape-outline"
                label={t('montage.studio.effects.letterbox')}
                description={t('montage.studio.effects.letterboxHint')}
                value={edit.letterbox}
                onValueChange={(letterbox) => change({ letterbox })}
                testID="montage-effect-letterbox"
              />
            </View>
          </Card>
        </StudioSection>

        {/* --- Textes ------------------------------------------------------------------------ */}
        <StudioSection icon="text-outline" title={t('montage.studio.sections.texts')} testID="montage-studio-texts">
          <Card padding="none">
            <View style={{ paddingHorizontal: spacing.lg }}>
              <SwitchRow
                icon="albums-outline"
                label={t('montage.studio.texts.titleCard')}
                description={t('montage.studio.texts.titleCardHint')}
                value={edit.titleCard}
                onValueChange={(titleCard) => change({ titleCard })}
                testID="montage-text-title"
              />
              <Divider />
              <SwitchRow
                icon="chatbox-ellipses-outline"
                label={t('montage.studio.texts.captions')}
                description={t('montage.studio.texts.captionsHint')}
                value={edit.captions}
                onValueChange={(captions) => change({ captions })}
                testID="montage-text-captions"
              />
              <Divider />
              <SwitchRow
                icon="people-outline"
                label={t('montage.studio.texts.credits')}
                description={t('montage.studio.texts.creditsHint')}
                value={edit.endCredits}
                onValueChange={(endCredits) => change({ endCredits })}
                testID="montage-text-credits"
              />
            </View>
          </Card>
          {edit.titleCard ? (
            <TextField
              label={t('montage.studio.texts.titleText')}
              placeholder={t('montage.form.introPlaceholder')}
              value={intro}
              onChangeText={setIntro}
              maxLength={MONTAGE_INTRO_MAX}
              returnKeyType="done"
              testID="montage-text-intro"
            />
          ) : null}
          {edit.endCredits ? (
            <View style={{ gap: spacing.sm }}>
              <Card elevated={false} padding="md" testID="montage-credits-preview">
                <Text variant="footnote" tone="secondary" align="center">
                  {credits}
                </Text>
              </Card>
              <TextField
                label={t('montage.studio.texts.creditsText')}
                placeholder={t('montage.studio.texts.creditsPlaceholder')}
                value={edit.endCreditsText}
                onChangeText={(endCreditsText) => change({ endCreditsText })}
                maxLength={END_CREDITS_TEXT_MAX}
                returnKeyType="done"
                testID="montage-text-credits-text"
              />
            </View>
          ) : null}
        </StudioSection>
      </View>

      <ClipSheet
        visible={openClip !== null && clipIndex >= 0}
        onClose={() => setOpenClip(null)}
        media={openClip ? itemsById.get(openClip) : undefined}
        index={Math.max(0, clipIndex)}
        count={order.length}
        edit={edit}
        onChange={changeClip}
        onMove={move}
      />
    </Screen>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  row: { flexDirection: 'row', alignItems: 'center' },
  wrap: { flexDirection: 'row', flexWrap: 'wrap' },
});
