import { useMemo, useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { cardSize, normalizeDesign, postcardPhotoAuthors, type PostcardSide } from '@/domain/postcards';
import type { ID, Postcard, User } from '@/domain/types';
import { Notice } from '@/features/share/Notice';
import { t } from '@/i18n';
import { Button, Sheet, useTheme } from '@/ui';

import { PostcardView } from './render/PostcardView';

export interface PostcardPreviewSheetProps {
  /** Carte à montrer (`null` : feuille fermée). */
  postcard: Postcard | null;
  onClose: () => void;
  /** Identité affichée. */
  me: User;
  usersById: Record<ID, User>;
  /** Bouton « Modifier », proposé seulement à l'auteur. */
  onEdit?: (postcard: Postcard) => void;
}

/** Hauteur maximale de la carte dans la feuille (une carte en portrait ne doit pas déborder). */
const MAX_HEIGHT = 380;

/**
 * Aperçu d'une carte, recto et verso : la carte se retourne comme une vraie.
 * Pour une carte partagée par quelqu'un d'autre, c'est une simple consultation, et on le dit.
 */
export function PostcardPreviewSheet({ postcard, onClose, me, usersById, onEdit }: PostcardPreviewSheetProps) {
  const { spacing } = useTheme();
  const [side, setSide] = useState<PostcardSide>('front');
  const [boxWidth, setBoxWidth] = useState(0);
  // On garde la dernière carte montrée pendant que la feuille se referme.
  const [shown, setShown] = useState<Postcard | null>(postcard);
  if (postcard && postcard !== shown) {
    setShown(postcard);
    setSide('front');
  }
  const design = useMemo(() => (shown ? normalizeDesign(shown.design) : null), [shown]);

  const mine = shown?.ownerId === me.id;
  const ownerName = shown ? (usersById[shown.ownerId]?.name ?? '') : '';
  const others = design
    ? postcardPhotoAuthors(design)
        .filter((id) => id !== me.id)
        .map((id) => usersById[id]?.name)
        .filter((name): name is string => !!name)
    : [];

  let width = 0;
  if (design && boxWidth > 0) {
    const shape = cardSize(design.orientation, 100);
    width = Math.min(boxWidth, (MAX_HEIGHT * shape.width) / shape.height);
  }

  return (
    <Sheet visible={!!postcard} onClose={onClose} title={shown?.title} scroll testID="postcard-preview">
      <View style={{ gap: spacing.md }}>
        <View style={styles.stage} onLayout={(event) => setBoxWidth(event.nativeEvent.layout.width)}>
          {design && width > 0 ? <PostcardView design={design} width={width} side={side} testID="postcard-preview-card" /> : null}
        </View>
        <Button
          title={side === 'front' ? t('postcards.list.showBack') : t('postcards.list.showFront')}
          icon="sync-outline"
          variant="tonal"
          onPress={() => setSide((current) => (current === 'front' ? 'back' : 'front'))}
          accessibilityLabel={t('postcards.list.flip')}
          testID="postcard-preview-flip"
        />
        {shown && mine && onEdit ? (
          <Button
            title={t('postcards.list.edit')}
            icon="create-outline"
            onPress={() => {
              onClose();
              onEdit(shown);
            }}
            testID="postcard-preview-edit"
          />
        ) : null}
        {shown ? (
          mine ? (
            <Notice icon="information-circle-outline" lines={[t('postcards.list.ownerRule')]} testID="postcard-preview-owner-rule" />
          ) : (
            <Notice
              icon="eye-outline"
              title={t('postcards.editor.readOnlyTitle')}
              lines={[t('postcards.list.sharedReadOnly', { name: ownerName })]}
              testID="postcard-preview-readonly"
            />
          )
        ) : null}
        {others.length > 0 ? (
          <Notice icon="hand-left-outline" tone="warning" lines={[t('postcards.list.photoOf', { names: others.join(', ') })]} testID="postcard-preview-consent" />
        ) : null}
      </View>
    </Sheet>
  );
}

const styles = StyleSheet.create({
  stage: { alignItems: 'center', paddingVertical: 8 },
});
