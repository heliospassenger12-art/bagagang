import { router } from 'expo-router';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';

import type { TripContext } from '@/data/hooks';
import { PRIVATE, type ShareSettings } from '@/domain/permissions';
import type { Album, CoverKey } from '@/domain/types';
import { errorMessage } from '@/features/common/errorMessage';
import { useUnsavedGuard } from '@/features/common/useUnsavedGuard';
import { CoverPicker } from '@/features/trip/CoverPicker';
import { t } from '@/i18n';
import { createAlbum, setAlbumShare, updateAlbum } from '@/services/albums';
import { haptics } from '@/services/haptics';
import {
  Button,
  Card,
  Icon,
  memoryColors,
  MoreOptions,
  sameShare,
  Screen,
  StickerTop,
  Text,
  TextField,
  useTheme,
  useToast,
  VisibilityBadge,
  VisibilityPicker,
} from '@/ui';

export interface AlbumFormProps {
  ctx: TripContext;
  /** Album à modifier ; absent = création. */
  album?: Album;
}

/**
 * Formulaire d'un album (création et modification) : nom, description,
 * illustration par défaut et partage. Un nouvel album est PRIVÉ par défaut.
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
  const [share, setShare] = useState<ShareSettings>(
    album ? { visibility: album.visibility, sharedWith: album.sharedWith } : PRIVATE,
  );
  const [shareOpen, setShareOpen] = useState(false);
  const { saving, setSaving } = useUnsavedGuard([name, description, coverKey, share]);

  const submit = async () => {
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
        if (!sameShare(before, share)) {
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
        const created = await createAlbum({ tripId, name, description, coverKey, share }, me.id);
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

  const shareHint =
    share.visibility === 'private'
      ? t('albums.form.privateHint')
      : share.visibility === 'group'
        ? t('albums.form.groupHint')
        : t('albums.form.customHint');

  return (
    <Screen
      scroll
      keyboardAvoiding
      padded={false}
      edges={['bottom']}
      footer={
        <Button
          title={editing ? t('albums.form.save') : t('albums.form.create')}
          onPress={submit}
          loading={saving}
          fullWidth
          size="lg"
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

        <CoverPicker value={coverKey} onChange={setCoverKey} size={104} />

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

        <View style={{ gap: spacing.sm }}>
          <Text variant="headline">{t('albums.form.visibilitySection')}</Text>
          <Card elevated={false} padding="md">
            <View style={[styles.shareRow, { gap: spacing.md }]}>
              <View style={[styles.flex, { gap: spacing.sm }]}>
                <VisibilityBadge
                  visibility={share.visibility}
                  sharedWithCount={share.sharedWith.length}
                  long
                  style={styles.badge}
                  testID={`album-form-badge-${share.visibility}`}
                />
                <Text variant="footnote" tone="secondary">
                  {shareHint}
                </Text>
              </View>
              <Button
                title={t('albums.form.changeVisibility')}
                variant="tonal"
                size="sm"
                onPress={() => setShareOpen(true)}
                testID="album-form-share"
              />
            </View>
          </Card>
          {/* Un média n'a pas de réglage à lui : il est vu par ceux qui voient l'album. */}
          <View style={[styles.follow, { gap: spacing.xs + 2 }]}>
            <Icon name="information-circle-outline" size={16} tone="secondary" />
            <Text variant="footnote" tone="secondary" style={styles.flex}>
              {t('albums.form.mediaFollow')}
            </Text>
          </View>
        </View>
      </View>

      {/* Toujours présent : on pilote `visible` (c'est ce qui permet l'animation de fermeture). */}
      <VisibilityPicker
        visible={shareOpen}
        onClose={() => setShareOpen(false)}
        value={share}
        onChange={setShare}
        members={members}
        ownerId={album?.ownerId ?? me.id}
        canEdit
      />
    </Screen>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  shareRow: { flexDirection: 'row', alignItems: 'center' },
  badge: { alignSelf: 'flex-start' },
  follow: { flexDirection: 'row', alignItems: 'flex-start' },
});
