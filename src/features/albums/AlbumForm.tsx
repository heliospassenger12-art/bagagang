import { router } from 'expo-router';
import { useState } from 'react';
import { Platform, StyleSheet, View } from 'react-native';

import type { TripContext } from '@/data/hooks';
import { PRIVATE, type ShareSettings } from '@/domain/permissions';
import type { Album, CoverKey } from '@/domain/types';
import { errorMessage } from '@/features/common/errorMessage';
import { peopleChosen, PeopleShare } from '@/features/common/PeopleShare';
import { SaveFor, useTogether } from '@/features/common/SaveFor';
import { useFilesReach } from '@/features/common/useSharedFiles';
import { useUnsavedGuard } from '@/features/common/useUnsavedGuard';
import { ShareCard } from '@/features/planning/ShareCard';
import { CoverPicker } from '@/features/trip/CoverPicker';
import { coverChoice } from '@/features/trip/tripCover';
import { t } from '@/i18n';
import { createAlbum, setAlbumShare, updateAlbum } from '@/services/albums';
import { haptics } from '@/services/haptics';
import { Icon, memoryColors, MoreOptions, sameShare, Screen, StickerTop, Text, TextField, useTheme, useToast } from '@/ui';

export interface AlbumFormProps {
  ctx: TripContext;
  /** Album à modifier ; absent = création. */
  album?: Album;
}

/**
 * Formulaire d'un album (création et modification) : nom, description,
 * illustration par défaut et partage. À plusieurs, un nouvel album se crée
 * « Juste moi » ou « Tout le gang » (`SaveFor`) ; seul, il est privé.
 */
export function AlbumForm({ ctx, album }: AlbumFormProps) {
  const { tripId, trip, me, members } = ctx;
  const { spacing } = useTheme();
  const toast = useToast();
  const editing = !!album;

  const [name, setName] = useState(album?.name ?? '');
  const [nameError, setNameError] = useState<string | undefined>(undefined);
  const [description, setDescription] = useState(album?.description ?? '');
  const [coverKey, setCoverKey] = useState<CoverKey>(album?.coverKey ?? trip.coverKey);
  const together = useTogether(trip, me.id);
  // Création : `null` tant qu'on n'a pas demandé à choisir des personnes.
  const [share, setShare] = useState<ShareSettings | null>(album ? { visibility: album.visibility, sharedWith: album.sharedWith } : null);
  const { saving, setSaving } = useUnsavedGuard([name, description, coverKey, share]);

  const submit = async (answer?: ShareSettings) => {
    if (saving) return;
    if (name.trim().length === 0) {
      setNameError(t('albums.form.nameRequired'));
      haptics.warning();
      return;
    }
    setSaving(true);
    try {
      if (album) {
        await updateAlbum(album.id, { name, description, coverKey }, me.id);
        const before: ShareSettings = { visibility: album.visibility, sharedWith: album.sharedWith };
        if (share && !sameShare(before, share)) {
          try {
            await setAlbumShare(album.id, share, me.id);
          } catch (error) {
            // Le nom est enregistré, mais le partage est refusé : on reste sur l'écran et on dit pourquoi.
            setSaving(false);
            toast.show(
              errorMessage(error, {
                forbidden: t('albums.share.forbidden'),
                'needs-author': t('albums.share.needsAuthor'),
                invalid: t('albums.share.keepsAuthors'),
              }),
              { tone: 'danger' },
            );
            return;
          }
        }
        haptics.success();
        toast.show(t('albums.form.saved'), { tone: 'success' });
        if (router.canGoBack()) router.back();
        else router.replace(`/trip/${tripId}/album/${album.id}`);
      } else {
        const created = await createAlbum({ tripId, name, description, coverKey, share: answer ?? share ?? PRIVATE }, me.id);
        haptics.success();
        // `replace` : le bouton retour de l'album ramène à l'onglet, pas à ce formulaire.
        router.replace(`/trip/${tripId}/album/${created.id}`);
      }
    } catch (error) {
      setSaving(false);
      toast.show(
        errorMessage(error, {
          invalid: t('albums.form.nameRequired'),
          forbidden: t('albums.form.forbidden'),
          'needs-author': t('albums.share.needsAuthor'),
        }),
        { tone: 'danger' },
      );
    }
  };

  // « Tous les participants voient l'album » n'est vrai qu'une fois le gang invité.
  const reach = useFilesReach(tripId);
  const later = reach === 'notOnline';
  const card = {
    title: t('albums.form.visibilitySection'),
    onChange: setShare,
    members,
    ownerId: album?.ownerId ?? me.id,
    hints: { private: t('albums.form.privateHint'), group: t(later ? 'albums.form.laterHint' : 'albums.form.groupHint'), custom: t(later ? 'albums.form.laterHint' : 'albums.form.customHint') },
    changeLabel: t('albums.form.changeVisibility'),
    testID: 'album-form',
  };
  // Un média n'a pas de réglage à lui : il est vu par ceux qui voient l'album. Le site, lui, n'envoie pas tout.
  const fromSite = Platform.OS === 'web' && !later && !!share && share.visibility !== 'private';
  const follow = !fromSite ? t('albums.form.mediaFollow') : t(reach === 'stays' ? 'albums.detail.staysHere' : 'albums.form.mediaFollowSite');

  return (
    <Screen
      scroll
      keyboardAvoiding
      padded={false}
      edges={['bottom']}
      footer={
        <SaveFor
          title={editing ? t('albums.form.save') : t('albums.form.create')}
          ask={!editing && together && !peopleChosen(share)}
          loading={saving}
          onSave={(answer) => void submit(answer)}
          testID="album-form-submit"
        />
      }
      testID="album-form-screen">
      <StickerTop title={editing ? t('albums.form.editTitle') : t('albums.form.createTitle')} colors={memoryColors.memories} sticker="scrapbook" />
      <View style={{ gap: spacing.xl, paddingTop: spacing.xl, paddingHorizontal: spacing.lg }}>
        <TextField
          label={t('albums.form.nameLabel')}
          placeholder={t('albums.form.namePlaceholder')}
          value={name}
          onChangeText={(text) => {
            setName(text);
            if (nameError) setNameError(undefined);
          }}
          error={nameError}
          maxLength={60}
          autoFocus={!editing}
          returnKeyType="done"
          testID="album-form-name"
        />

        <CoverPicker value={coverKey} onChange={setCoverKey} art={(key) => coverChoice(key, trip)} size={104} />

        <MoreOptions
          // Facultatif : rangé, sauf si l'album modifié a déjà une description.
          defaultOpen={!!album?.description?.trim()}
          summary={t('albums.form.moreSummary')}
          testID="album-form-more">
          <TextField
            label={t('albums.form.descriptionLabel')}
            placeholder={t('albums.form.descriptionPlaceholder')}
            value={description}
            onChangeText={setDescription}
            maxLength={200}
            multiline
            testID="album-form-description"
          />
        </MoreOptions>

        {editing && share ? (
          <View style={{ gap: spacing.sm }}>
            <ShareCard {...card} value={share} />
            <View style={[styles.follow, { gap: spacing.xs + 2 }]}>
              <Icon name="information-circle-outline" size={16} tone="secondary" />
              <Text variant="footnote" tone="secondary" style={styles.flex}>
                {follow}
              </Text>
            </View>
          </View>
        ) : (
          <PeopleShare {...card} value={share} />
        )}
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  follow: { flexDirection: 'row', alignItems: 'flex-start' },
});
