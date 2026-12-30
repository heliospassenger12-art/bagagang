import { router } from 'expo-router';
import { useMemo, useState } from 'react';
import { StyleSheet, View } from 'react-native';

import type { TripContext } from '@/data/hooks';
import {
  addMediaIds,
  consentAuthorIds,
  consentKey,
  DEFAULT_MONTAGE_FORMAT,
  defaultIntro,
  initialMontageSelection,
  MAX_MONTAGE_MEDIA,
  MONTAGE_INTRO_MAX,
  MONTAGE_TITLE_MAX,
  moveMediaId,
  sameMediaOrder,
  toggleMediaId,
  type MontagePreselection,
} from '@/domain/montage';
import { PRIVATE, type ShareSettings } from '@/domain/permissions';
import type { ID, MediaItem, Montage, MontageFormat, User } from '@/domain/types';
import { errorMessage } from '@/features/common/errorMessage';
import { useUnsavedGuard } from '@/features/common/useUnsavedGuard';
import { goBackOr } from '@/features/planning/planDisplay';
import { Notice } from '@/features/share/Notice';
import { t, tn } from '@/i18n';
import { haptics } from '@/services/haptics';
import { createMontage, setMontageMedia, updateMontage } from '@/services/montage';
import {
  Button,
  Card,
  Icon,
  MoreOptions,
  Screen,
  ScreenHeader,
  Text,
  TextField,
  useTheme,
  useToast,
  VisibilityBadge,
  VisibilityPicker,
} from '@/ui';

import { MontageConsentCard } from './MontageConsentCard';
import { MontageFormatPicker } from './MontageFormatPicker';
import { MontageMediaList } from './MontageMediaList';
import { MontageMediaPicker } from './MontageMediaPicker';
import { montagePath } from './montagePaths';
import { defaultMontageTitle, kindsSummary, selectionSummary } from './montageText';
import { useMontageCandidates, useMontageMedia, useTripMediaRows } from './useMontageData';

export interface MontageFormProps {
  ctx: TripContext;
  /** Montage à modifier ; absent = création. */
  montage?: Montage;
  /** Création ouverte depuis un album : médias proposés d'office (album entier ou médias cochés). */
  preselection?: MontagePreselection;
}

/**
 * Formulaire d'un montage (création et modification) : titre, format, carton de titre, choix et
 * ordre des photos et vidéos, accord des autres auteurs, partage. Un nouveau montage est PRIVÉ.
 * L'écran qui l'affiche lui donne `key={me.id}` : tout repart de zéro si l'identité change.
 */
export function MontageForm({ ctx, montage, preselection }: MontageFormProps) {
  const { tripId, trip, me, members, usersById } = ctx;
  const { spacing } = useTheme();
  const toast = useToast();
  const editing = !!montage;

  const rows = useTripMediaRows(tripId);
  // Tout ce que l'identité affichée peut mettre dans un montage (albums vus ET médias diffusables).
  const groups = useMontageCandidates(trip, me, rows);
  const candidatesById = useMemo(() => {
    const map = new Map<ID, MediaItem>();
    for (const group of groups) for (const item of group.items) map.set(item.id, item);
    return map;
  }, [groups]);
  // En modification : ce qui reste utilisable de la sélection enregistrée.
  const saved = useMontageMedia(montage, trip, me, rows);

  const [title, setTitle] = useState(montage?.title ?? defaultMontageTitle(trip));
  const [titleError, setTitleError] = useState<string | undefined>(undefined);
  const [format, setFormat] = useState<MontageFormat>(montage?.format ?? DEFAULT_MONTAGE_FORMAT);
  const [intro, setIntro] = useState(montage ? montage.intro : defaultIntro(trip));
  // Création depuis un album : on part des médias demandés, réduits à ceux que je peux diffuser.
  const [preselected] = useState(() => (montage ? null : initialMontageSelection(groups, preselection)));
  const [mediaIds, setMediaIds] = useState<ID[]>(() => (preselected ? preselected.ids : saved.items.map((item) => item.id)));
  const [share, setShare] = useState<ShareSettings>(PRIVATE);
  const [shareOpen, setShareOpen] = useState(false);
  const [pickerOpen, setPickerOpen] = useState(false);
  // Empreinte de l'accord coché : si les médias concernés changent, la case se décoche toute seule.
  const [consentFor, setConsentFor] = useState<string | null>(null);
  const [consentError, setConsentError] = useState(false);
  const { saving, setSaving } = useUnsavedGuard([title, format, intro, mediaIds]);

  // Un média supprimé ou devenu invisible pendant la saisie sort tout seul de la liste.
  const items = useMemo(
    () => mediaIds.map((id) => candidatesById.get(id)).filter((item): item is MediaItem => !!item),
    [mediaIds, candidatesById],
  );
  const itemIds = useMemo(() => items.map((item) => item.id), [items]);
  const alreadyIn = montage?.mediaIds;
  const authorsToAsk = useMemo(
    () =>
      consentAuthorIds(items, me.id, alreadyIn)
        .map((id) => usersById[id])
        .filter((user): user is User => !!user),
    [items, me.id, alreadyIn, usersById],
  );
  const needKey = consentKey(items, me.id, alreadyIn);
  const needsConsent = needKey !== '';
  const consentGiven = needsConsent && consentFor === needKey;
  const noCandidates = groups.length === 0;

  const toggle = (mediaId: ID) => {
    const next = toggleMediaId(itemIds, mediaId);
    if (next.limitReached) haptics.warning();
    else haptics.selection();
    setMediaIds(next.ids);
  };

  const toggleAlbum = (ids: ID[], add: boolean) => {
    if (add) {
      const next = addMediaIds(itemIds, ids);
      if (next.skipped > 0) haptics.warning();
      setMediaIds(next.ids);
    } else {
      setMediaIds(itemIds.filter((id) => !ids.includes(id)));
    }
  };

  const removeOthers = () => {
    const known = new Set(alreadyIn ?? []);
    setMediaIds(items.filter((item) => item.authorId === me.id || known.has(item.id)).map((item) => item.id));
    setConsentError(false);
  };

  const submit = async () => {
    if (saving) return;
    if (title.trim().length === 0) {
      setTitleError(t('montage.form.titleRequired'));
      haptics.warning();
      return;
    }
    if (needsConsent && !consentGiven) {
      setConsentError(true);
      haptics.warning();
      toast.show(t('montage.form.needsConsent'), { tone: 'danger' });
      return;
    }
    setSaving(true);
    const messages = {
      forbidden: editing ? t('montage.form.forbidden') : t('montage.form.mediaForbidden'),
      'needs-author': t('montage.form.needsConsent'),
    };
    try {
      if (montage) {
        await updateMontage(montage.id, { title, format, intro }, me.id);
        if (!sameMediaOrder(montage.mediaIds, itemIds)) {
          try {
            await setMontageMedia(montage.id, itemIds, me.id, { authorConsent: consentGiven });
          } catch (error) {
            // Le titre est enregistré, mais la sélection est refusée : on reste ici et on dit pourquoi.
            setSaving(false);
            toast.show(errorMessage(error, { ...messages, forbidden: t('montage.form.mediaForbidden') }), {
              tone: 'danger',
            });
            return;
          }
        }
        haptics.success();
        toast.show(t('montage.form.saved'), { tone: 'success' });
        goBackOr(montagePath(tripId, montage.id));
      } else {
        const created = await createMontage(
          tripId,
          { title, format, intro, mediaIds: itemIds, authorConsent: consentGiven, share },
          me.id,
        );
        haptics.success();
        toast.show(t('montage.form.created'), { tone: 'success' });
        // `replace` : le bouton retour de la fiche ramène à la liste, pas à ce formulaire.
        router.replace(montagePath(tripId, created.id));
      }
    } catch (error) {
      setSaving(false);
      toast.show(errorMessage(error, messages), { tone: 'danger' });
    }
  };

  const shareHint =
    share.visibility === 'private'
      ? t('montage.form.privateHint')
      : share.visibility === 'group'
        ? t('montage.form.groupHint')
        : t('montage.form.customHint');
  const kinds = kindsSummary(items);

  return (
    <Screen
      scroll
      keyboardAvoiding
      header={<ScreenHeader title={editing ? t('montage.form.editTitle') : t('montage.form.createTitle')} back />}
      footer={
        <Button
          title={editing ? t('montage.form.save') : t('montage.form.create')}
          onPress={submit}
          loading={saving}
          fullWidth
          size="lg"
          testID="montage-form-submit"
        />
      }
      testID="montage-form-screen">
      <View style={{ gap: spacing.xl, paddingTop: spacing.sm, paddingBottom: spacing.lg }}>
        <TextField
          label={t('montage.form.titleLabel')}
          placeholder={t('montage.form.titlePlaceholder')}
          value={title}
          onChangeText={(text) => {
            setTitle(text);
            if (titleError) setTitleError(undefined);
          }}
          error={titleError}
          maxLength={MONTAGE_TITLE_MAX}
          returnKeyType="done"
          testID="montage-form-title"
        />

        <View style={{ gap: spacing.sm }}>
          <Text variant="headline">{t('montage.form.formatLabel')}</Text>
          <MontageFormatPicker value={format} onChange={setFormat} disabled={saving} />
        </View>

        <MoreOptions
          // L'intro est facultative : rangée, sauf si le montage modifié en a une.
          defaultOpen={!!montage?.intro.trim()}
          summary={t('montage.form.moreSummary')}
          testID="montage-form-more">
          <TextField
            label={t('montage.form.introLabel')}
            placeholder={t('montage.form.introPlaceholder')}
            helper={t('montage.form.introHelper')}
            value={intro}
            onChangeText={setIntro}
            maxLength={MONTAGE_INTRO_MAX}
            returnKeyType="done"
            testID="montage-form-intro"
          />
        </MoreOptions>

        <View style={{ gap: spacing.sm }}>
          <View style={[styles.sectionRow, { gap: spacing.sm }]}>
            <Text variant="headline" style={styles.flex}>
              {t('montage.form.mediaSection')}
            </Text>
            <Text variant="subhead" weight="semibold" tone="secondary" testID="montage-form-counter">
              {t('montage.form.counter', { count: items.length, max: MAX_MONTAGE_MEDIA })}
            </Text>
          </View>

          {preselected && preselected.ids.length > 0 ? (
            <Notice
              icon="albums-outline"
              tone="primary"
              title={tn('montage.form.preselected', preselected.ids.length)}
              lines={
                preselected.skipped > 0
                  ? [t('montage.form.preselectedHint'), tn('montage.form.preselectedSkipped', preselected.skipped, { max: MAX_MONTAGE_MEDIA })]
                  : [t('montage.form.preselectedHint')]
              }
              testID="montage-form-preselected"
            />
          ) : null}
          {preselected && preselected.ids.length === 0 && preselection ? (
            <Notice icon="alert-circle-outline" tone="warning" lines={[t('montage.form.preselectedNone')]} testID="montage-form-preselected-none" />
          ) : null}

          {items.length > 0 ? (
            <>
              <Text variant="footnote" tone="secondary" testID="montage-form-summary">
                {kinds
                  ? `${selectionSummary(items, { title, intro, mediaIds: itemIds, edit: montage?.edit })} · ${kinds}`
                  : selectionSummary(items, { title, intro, mediaIds: itemIds, edit: montage?.edit })}
              </Text>
              <MontageMediaList
                items={items}
                usersById={usersById}
                meId={me.id}
                onMove={(from, to) => setMediaIds(moveMediaId(itemIds, from, to))}
                onRemove={(mediaId) => setMediaIds(itemIds.filter((id) => id !== mediaId))}
                disabled={saving}
              />
              <View style={[styles.hint, { gap: spacing.xs + 2 }]}>
                <Icon name="swap-vertical-outline" size={16} tone="secondary" />
                <Text variant="footnote" tone="secondary" style={styles.flex}>
                  {t('montage.form.orderHint')}
                </Text>
              </View>
              <Button
                title={t('montage.form.addMore')}
                icon="images-outline"
                variant="tonal"
                onPress={() => setPickerOpen(true)}
                disabled={saving}
                fullWidth
                testID="montage-form-add-media"
              />
            </>
          ) : noCandidates ? (
            <Card elevated={false} padding="md" testID="montage-form-no-albums">
              <View style={{ gap: spacing.sm }}>
                <Text variant="subhead" weight="semibold">
                  {t('montage.form.noAlbumsTitle')}
                </Text>
                <Text variant="footnote" tone="secondary">
                  {t('montage.form.noAlbumsMessage')}
                </Text>
                <Button
                  title={t('montage.form.goToAlbums')}
                  icon="albums-outline"
                  variant="tonal"
                  size="sm"
                  onPress={() => router.push(`/trip/${tripId}/albums`)}
                  style={styles.start}
                  testID="montage-form-open-albums"
                />
              </View>
            </Card>
          ) : (
            <Card elevated={false} padding="md" testID="montage-form-no-media">
              <View style={{ gap: spacing.sm }}>
                <Text variant="subhead" weight="semibold">
                  {t('montage.form.noMediaTitle')}
                </Text>
                <Text variant="footnote" tone="secondary">
                  {t('montage.form.noMediaMessage')}
                </Text>
                <Button
                  title={t('montage.form.addMedia')}
                  icon="images-outline"
                  onPress={() => setPickerOpen(true)}
                  disabled={saving}
                  style={styles.start}
                  testID="montage-form-add-media"
                />
              </View>
            </Card>
          )}

          {editing && saved.unavailable > 0 ? (
            <Notice
              icon="alert-circle-outline"
              tone="warning"
              title={tn('montage.count.unavailable', saved.unavailable)}
              lines={[t('montage.form.willDrop')]}
              testID="montage-form-unavailable"
            />
          ) : null}
        </View>

        {needsConsent && authorsToAsk.length > 0 ? (
          <View style={{ gap: spacing.xs }}>
            <MontageConsentCard
              authors={authorsToAsk}
              confirmed={consentGiven}
              onToggle={() => {
                setConsentFor(consentGiven ? null : needKey);
                setConsentError(false);
              }}
              onRemove={removeOthers}
              disabled={saving}
            />
            {consentError && !consentGiven ? (
              <Text variant="footnote" tone="danger" accessibilityLiveRegion="polite" testID="montage-consent-error">
                {t('montage.form.needsConsent')}
              </Text>
            ) : null}
          </View>
        ) : null}

        {!editing ? (
          <View style={{ gap: spacing.sm }}>
            <Text variant="headline">{t('montage.form.visibilitySection')}</Text>
            <Card elevated={false} padding="md">
              <View style={[styles.sectionRow, { gap: spacing.md }]}>
                <View style={[styles.flex, { gap: spacing.sm }]}>
                  <VisibilityBadge
                    visibility={share.visibility}
                    sharedWithCount={share.sharedWith.length}
                    long
                    style={styles.start}
                    testID={`montage-form-badge-${share.visibility}`}
                  />
                  <Text variant="footnote" tone="secondary">
                    {shareHint}
                  </Text>
                </View>
                <Button
                  title={t('montage.form.changeVisibility')}
                  variant="tonal"
                  size="sm"
                  onPress={() => setShareOpen(true)}
                  testID="montage-form-share"
                />
              </View>
            </Card>
            {/* Partager le montage n'ouvre aucun album : chacun n'y voit que ce qu'il voyait déjà. */}
            <View style={[styles.hint, { gap: spacing.xs + 2 }]}>
              <Icon name="information-circle-outline" size={16} tone="secondary" />
              <Text variant="footnote" tone="secondary" style={styles.flex}>
                {t('montage.form.mediaFollow')}
              </Text>
            </View>
          </View>
        ) : null}
      </View>

      {/* Feuilles toujours présentes : on pilote `visible` (c'est ce qui permet l'animation de fermeture). */}
      <MontageMediaPicker
        visible={pickerOpen}
        onClose={() => setPickerOpen(false)}
        groups={groups}
        selectedIds={itemIds}
        usersById={usersById}
        meId={me.id}
        onToggle={toggle}
        onToggleAlbum={toggleAlbum}
      />
      <VisibilityPicker
        visible={shareOpen}
        onClose={() => setShareOpen(false)}
        value={share}
        onChange={setShare}
        members={members}
        ownerId={me.id}
        canEdit
      />
    </Screen>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  sectionRow: { flexDirection: 'row', alignItems: 'center' },
  hint: { flexDirection: 'row', alignItems: 'flex-start' },
  start: { alignSelf: 'flex-start' },
});
