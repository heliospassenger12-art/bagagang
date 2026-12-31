import { useLocalSearchParams } from 'expo-router';
import { useMemo, useState } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';

import { useRow } from '@/data/db';
import { useTripContext, type TripContext } from '@/data/hooks';
import { canManage, canView } from '@/domain/permissions';
import { cardSize, normalizeDesign, postcardPhotoAuthors, type PostcardSide } from '@/domain/postcards';
import type { Postcard } from '@/domain/types';
import { ItemUnavailable } from '@/features/planning/ItemUnavailable';
import { goBackOr } from '@/features/planning/planDisplay';
import { Notice } from '@/features/share/Notice';
import { CurrentUserChip, TripUnavailable } from '@/features/trip';
import { t } from '@/i18n';
import { Button, Screen, ScreenHeader, VisibilityControl, useTheme } from '@/ui';

import { PostcardEditor } from './editor/PostcardEditor';
import { postcardsPath } from './postcardContext';
import { PostcardView } from './render/PostcardView';

/**
 * Modification d'une carte. Seul son auteur arrive dans l'éditeur ; une personne avec qui la carte
 * est partagée la voit en lecture seule ; les autres voient « carte introuvable ».
 */
export default function EditPostcardScreen() {
  const ctx = useTripContext();
  const params = useLocalSearchParams<{ postcardId?: string | string[] }>();
  const postcardId = Array.isArray(params.postcardId) ? params.postcardId[0] : params.postcardId;
  const postcard = useRow('postcards', postcardId);
  if (!ctx) return <TripUnavailable />;

  const back = () => goBackOr(postcardsPath(ctx.tripId));
  // Carte d'un autre voyage, supprimée ou non partagée avec l'identité affichée : même réponse.
  if (!postcard || postcard.tripId !== ctx.tripId || !canView(postcard, ctx.me.id, ctx.trip)) {
    return (
      <ItemUnavailable
        headerTitle={t('postcards.title')}
        title={t('postcards.unavailable.title')}
        message={t('postcards.unavailable.message')}
        backLabel={t('postcards.unavailable.back')}
        onBack={back}
        testID="postcard-unavailable"
      />
    );
  }
  if (!canManage(postcard, ctx.me.id)) return <ReadOnlyPostcard key={ctx.me.id} ctx={ctx} postcard={postcard} onBack={back} />;
  // `key` : l'éditeur repart de zéro si l'on change de carte ou d'identité.
  return <OwnedPostcard key={`${postcard.id}-${ctx.me.id}`} ctx={ctx} postcard={postcard} onBack={back} />;
}

function OwnedPostcard({ ctx, postcard, onBack }: { ctx: TripContext; postcard: Postcard; onBack: () => void }) {
  // Le dessin de départ est lu UNE fois : ensuite c'est l'éditeur qui fait foi jusqu'à l'enregistrement.
  const [initial] = useState(() => ({ title: postcard.title, design: normalizeDesign(postcard.design) }));
  return <PostcardEditor ctx={ctx} postcardId={postcard.id} initialTitle={initial.title} initialDesign={initial.design} onExit={onBack} />;
}

function ReadOnlyPostcard({ ctx, postcard, onBack }: { ctx: TripContext; postcard: Postcard; onBack: () => void }) {
  const { me, members, usersById } = ctx;
  const { spacing } = useTheme();
  const [side, setSide] = useState<PostcardSide>('front');
  const [boxWidth, setBoxWidth] = useState(0);
  const design = useMemo(() => normalizeDesign(postcard.design), [postcard.design]);
  const owner = usersById[postcard.ownerId];
  const shape = cardSize(design.orientation, 100);
  const width = boxWidth > 0 ? Math.min(boxWidth, (420 * shape.width) / shape.height) : 0;
  const others = postcardPhotoAuthors(design)
    .filter((id) => id !== me.id)
    .map((id) => usersById[id]?.name)
    .filter((name): name is string => !!name);

  return (
    <Screen
      padded={false}
      header={<ScreenHeader look="cards" sticker="writer" title={postcard.title} subtitle={t('postcards.editor.readOnlyTitle')} back={onBack} right={<CurrentUserChip />} />}
      testID="postcard-readonly">
      <ScrollView contentContainerStyle={{ paddingHorizontal: spacing.lg, paddingBottom: spacing.xxl, gap: spacing.md }}>
        <View style={styles.badge}>
          <VisibilityControl
            value={{ visibility: postcard.visibility, sharedWith: postcard.sharedWith }}
            members={members}
            ownerId={postcard.ownerId}
            currentUserId={me.id}
            ownerName={owner?.name}
            long
            testID="postcard-readonly-visibility"
          />
        </View>
        <View style={styles.stage} onLayout={(event) => setBoxWidth(event.nativeEvent.layout.width)}>
          {width > 0 ? <PostcardView design={design} width={width} side={side} testID="postcard-readonly-card" /> : null}
        </View>
        <Button
          title={side === 'front' ? t('postcards.list.showBack') : t('postcards.list.showFront')}
          icon="sync-outline"
          variant="tonal"
          onPress={() => setSide((current) => (current === 'front' ? 'back' : 'front'))}
          accessibilityLabel={t('postcards.list.flip')}
          testID="postcard-readonly-flip"
        />
        <Notice
          icon="eye-outline"
          title={t('postcards.editor.readOnlyTitle')}
          lines={[t('postcards.list.sharedReadOnly', { name: owner?.name ?? '' })]}
          testID="postcard-readonly-notice"
        />
        {others.length > 0 ? (
          <Notice icon="hand-left-outline" tone="warning" lines={[t('postcards.list.photoOf', { names: others.join(', ') })]} />
        ) : null}
      </ScrollView>
    </Screen>
  );
}

const styles = StyleSheet.create({
  badge: { flexDirection: 'row' },
  stage: { alignItems: 'center', paddingVertical: 8 },
});
