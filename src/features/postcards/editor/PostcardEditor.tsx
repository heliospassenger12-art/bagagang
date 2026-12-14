import { usePreventRemove } from 'expo-router';
import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';

import { useRow } from '@/data/db';
import type { TripContext } from '@/data/hooks';
import { PRIVATE, type ShareSettings } from '@/domain/permissions';
import { duplicateLayer, layerPosition, removeLayer, reorderLayer, setSlotPhoto } from '@/domain/postcardEdit';
import {
  POSTCARD_LIMITS,
  postcardDesignFiles,
  postcardPhotoAuthors,
  sameDesign,
  type PostcardDesign,
  type PostcardPhoto,
  type PostcardSide,
} from '@/domain/postcards';
import type { ID } from '@/domain/types';
import { errorMessage } from '@/features/common/errorMessage';
import { t } from '@/i18n';
import { createPostcard, discardPostcardFiles, setPostcardShare, updatePostcard } from '@/services/postcards';
import {
  Button,
  Icon,
  IconButton,
  Screen,
  SegmentedControl,
  Text,
  VisibilityControl,
  confirm,
  tonePalette,
  useTheme,
  useToast,
} from '@/ui';

import { templateContextFor } from '../postcardContext';
import { EditorCanvas } from './EditorCanvas';
import { EditorToolbar } from './EditorToolbar';
import { FieldsSheet } from './FieldsSheet';
import { BackgroundPanel } from './panels/BackgroundPanel';
import { FiltersPanel } from './panels/FiltersPanel';
import { FramePanel } from './panels/FramePanel';
import { MessagePanel } from './panels/MessagePanel';
import { PaperPanel } from './panels/PaperPanel';
import { PhotosPanel } from './panels/PhotosPanel';
import { PostmarkPanel } from './panels/PostmarkPanel';
import { RecipientPanel } from './panels/RecipientPanel';
import { SignaturePanel } from './panels/SignaturePanel';
import { StampPanel } from './panels/StampPanel';
import { StickersPanel } from './panels/StickersPanel';
import { TemplatesPanel } from './panels/TemplatesPanel';
import { TextPanel } from './panels/TextPanel';
import { PhotoSourceSheet } from './PhotoSourceSheet';
import { BACK_TOOLS, FRONT_TOOLS, usePostcardEditor } from './usePostcardEditor';

export interface PostcardEditorProps {
  ctx: TripContext;
  /** Carte déjà enregistrée que l'on modifie, ou `null` pour une nouvelle carte. */
  postcardId: ID | null;
  initialTitle: string;
  initialDesign: PostcardDesign;
  /** Photos déjà copiées pour cette carte avant l'ouverture de l'éditeur (photo d'album choisie d'avance). */
  initialSessionFiles?: readonly string[];
  /** Quitte l'éditeur (retour à l'écran précédent). */
  onExit: () => void;
}

/** Hauteur du panneau d'outil : fixe, pour que la carte ne saute pas quand on change d'outil. */
const PANEL_HEIGHT = 262;

/**
 * L'éditeur de carte postale : la carte au centre, les onglets Recto / Verso, une barre d'outils en
 * bas et, juste au-dessus, le panneau de l'outil choisi. Tout se règle au doigt sur la carte ou avec
 * les boutons du panneau. Rien n'est enregistré sans toucher « Enregistrer ».
 */
export function PostcardEditor({ ctx, postcardId, initialTitle, initialDesign, initialSessionFiles, onExit }: PostcardEditorProps) {
  const { tripId, trip, me, members, usersById } = ctx;
  const theme = useTheme();
  const { colors, spacing } = theme;
  const toast = useToast();
  const templateCtx = useMemo(() => templateContextFor(trip, me), [trip, me]);
  const editor = usePostcardEditor(initialDesign, templateCtx);
  const { design, committed, side, tool, selectedLayer } = editor;

  const [cardId, setCardId] = useState<ID | null>(postcardId);
  const row = useRow('postcards', cardId);
  const [title, setTitle] = useState(initialTitle);
  const [saved, setSaved] = useState<{ title: string; design: PostcardDesign } | null>(
    postcardId ? { title: initialTitle, design: initialDesign } : null,
  );
  /** Partage choisi avant le premier enregistrement (privé par défaut). */
  const [draftShare, setDraftShare] = useState<ShareSettings>(PRIVATE);
  const [saving, setSaving] = useState(false);
  const [leaving, setLeaving] = useState(false);
  const [renaming, setRenaming] = useState(false);
  const [photoSlot, setPhotoSlot] = useState<number | null>(null);

  const dirty = !saved || saved.title !== title || !sameDesign(saved.design, committed);

  // --- Photos copiées pendant cette séance ------------------------------------------
  // En quittant l'éditeur, celles qui ne sont dans aucune carte enregistrée sont effacées.
  const sessionFiles = useRef<string[]>([...(initialSessionFiles ?? [])]);
  const mounted = useRef(false);
  useEffect(() => {
    mounted.current = true;
    const files = sessionFiles.current;
    return () => {
      mounted.current = false;
      // Petit délai : en développement, React démonte puis remonte aussitôt l'écran une fois.
      setTimeout(() => {
        if (!mounted.current) void discardPostcardFiles(files);
      }, 0);
    };
  }, []);

  // --- Quitter avec des modifications non enregistrées ------------------------------
  usePreventRemove(dirty && !leaving, ({ repeat }) => {
    void confirm({
      title: t('postcards.editor.leaveTitle'),
      message: t('postcards.editor.leaveMessage'),
      confirmLabel: t('postcards.editor.leaveConfirm'),
      cancelLabel: t('postcards.editor.leaveStay'),
      destructive: true,
    }).then((ok) => {
      if (!ok) return;
      setLeaving(true);
      repeat();
    });
  });

  // --- Enregistrer --------------------------------------------------------------------
  const save = async () => {
    if (saving) return;
    if (!dirty) {
      toast.show(t('postcards.editor.nothingToSave'));
      return;
    }
    setSaving(true);
    try {
      const current = committed;
      const before = saved ? postcardDesignFiles(saved.design) : [];
      const result = cardId
        ? await updatePostcard(cardId, { title, design: current }, me.id)
        : await createPostcard(tripId, { title, design: current, share: draftShare }, me.id);
      setCardId(result.id);
      setTitle(result.title);
      setSaved({ title: result.title, design: current });
      // Les photos de l'ancienne version qui ne servent plus viennent d'être effacées :
      // on oublie les étapes « annuler » qui les montraient encore.
      const kept = new Set(postcardDesignFiles(result.design));
      const removed = before.filter((file) => !kept.has(file));
      if (removed.length > 0) editor.prune((state) => !postcardDesignFiles(state).some((file) => removed.includes(file)));
      toast.show(t('postcards.editor.saved'), { tone: 'success' });
    } catch (error) {
      toast.show(errorMessage(error), { tone: 'danger' });
    } finally {
      setSaving(false);
    }
  };

  // --- Photos -------------------------------------------------------------------------
  const onPhoto = (photo: PostcardPhoto, consentFrom: string | null) => {
    const slot = photoSlot ?? editor.activeSlot;
    sessionFiles.current.push(photo.file);
    editor.apply((current) => setSlotPhoto(current, slot, photo));
    editor.select({ kind: 'slot', index: slot });
    toast.show(
      consentFrom ? t('postcards.editor.photos.addedConsent', { name: consentFrom }) : t('postcards.editor.photos.added'),
      { tone: 'success' },
    );
  };

  /** Toucher un emplacement encore vide ouvre directement le choix d'une photo. */
  const onSlotChosen = (index: number) => {
    if (!committed.front.photos[index]?.photo) setPhotoSlot(index);
  };

  // --- Calque sélectionné ---------------------------------------------------------------
  const layerActions = (): ReactNode => {
    if (!selectedLayer) return null;
    const id = selectedLayer.id;
    const position = layerPosition(design, id);
    const duplicate = () => {
      const result = duplicateLayer(committed, id);
      if (!result.id) {
        toast.show(t('postcards.editor.layersFull'), { tone: 'danger' });
        return;
      }
      editor.apply(() => result.design);
      editor.select({ kind: 'layer', id: result.id });
    };
    return (
      <>
        <IconButton
          icon="copy-outline"
          size="sm"
          onPress={duplicate}
          accessibilityLabel={t('postcards.editor.layer.duplicate')}
          testID="postcard-layer-duplicate"
        />
        <IconButton
          icon="chevron-down-circle-outline"
          size="sm"
          onPress={() => editor.apply((current) => reorderLayer(current, id, 'backward'))}
          disabled={!position || position.index <= 0}
          accessibilityLabel={t('postcards.editor.layer.backward')}
          testID="postcard-layer-backward"
        />
        <IconButton
          icon="chevron-up-circle-outline"
          size="sm"
          onPress={() => editor.apply((current) => reorderLayer(current, id, 'forward'))}
          disabled={!position || position.index >= position.count - 1}
          accessibilityLabel={t('postcards.editor.layer.forward')}
          testID="postcard-layer-forward"
        />
        <IconButton
          icon="trash-outline"
          size="sm"
          tone="danger"
          onPress={() => {
            editor.apply((current) => removeLayer(current, id));
            editor.select(null);
          }}
          accessibilityLabel={t('postcards.editor.layer.delete')}
          testID="postcard-layer-delete"
        />
        <IconButton
          icon="checkmark-circle"
          size="sm"
          tone="primary"
          onPress={() => editor.select(null)}
          accessibilityLabel={t('postcards.editor.layer.deselect')}
          testID="postcard-layer-done"
        />
      </>
    );
  };

  const panel = (): ReactNode => {
    switch (tool) {
      case 'templates':
        return <TemplatesPanel editor={editor} />;
      case 'photos':
        return <PhotosPanel editor={editor} onPickPhoto={setPhotoSlot} />;
      case 'frame':
        return <FramePanel editor={editor} />;
      case 'filters':
        return <FiltersPanel editor={editor} />;
      case 'text':
        return <TextPanel editor={editor} />;
      case 'stickers':
        return <StickersPanel editor={editor} />;
      case 'background':
        return <BackgroundPanel editor={editor} />;
      case 'message':
        return <MessagePanel editor={editor} />;
      case 'stamp':
        return <StampPanel editor={editor} />;
      case 'postmark':
        return <PostmarkPanel editor={editor} />;
      case 'recipient':
        return <RecipientPanel editor={editor} />;
      case 'paper':
        return <PaperPanel editor={editor} />;
      default:
        return null;
    }
  };

  const consentNames = postcardPhotoAuthors(design)
    .filter((id) => id !== me.id)
    .map((id) => usersById[id]?.name)
    .filter((name): name is string => !!name);
  const warning = tonePalette(theme, 'warning');
  const share: ShareSettings = row ? { visibility: row.visibility, sharedWith: row.sharedWith } : draftShare;
  const layerTitle =
    selectedLayer && side === 'front'
      ? selectedLayer.kind === 'text'
        ? t('postcards.editor.layer.selectedText')
        : t('postcards.editor.layer.selectedSticker')
      : null;

  const header = (
    <View style={{ gap: spacing.xs, paddingBottom: spacing.sm }}>
      <View style={[styles.bar, { gap: spacing.xs }]}>
        <IconButton icon="chevron-back" size="lg" onPress={onExit} accessibilityLabel={t('common.back')} style={styles.back} testID="postcard-editor-back" />
        <Pressable
          onPress={() => setRenaming(true)}
          style={styles.title}
          accessibilityRole="button"
          accessibilityLabel={`${title}. ${t('postcards.editor.rename')}`}
          testID="postcard-editor-title">
          <View style={[styles.bar, { gap: spacing.xs }]}>
            <Text variant="headline" numberOfLines={1} style={styles.shrink}>
              {title}
            </Text>
            <Icon name="pencil" size={14} tone="secondary" />
          </View>
          {dirty ? (
            <Text variant="caption" tone="secondary" numberOfLines={1} testID="postcard-editor-unsaved">
              {t('postcards.editor.unsaved')}
            </Text>
          ) : null}
        </Pressable>
        <Button title={t('postcards.editor.save')} size="sm" onPress={() => void save()} loading={saving} testID="postcard-save" />
      </View>
      <View style={[styles.bar, { gap: spacing.xs }]}>
        <SegmentedControl<PostcardSide>
          options={[
            { value: 'front', label: t('postcards.editor.front') },
            { value: 'back', label: t('postcards.editor.back') },
          ]}
          value={side}
          onChange={editor.setSide}
          accessibilityLabel={t('postcards.editor.side')}
          style={styles.grow}
          testID="postcard-side"
        />
        <IconButton
          icon="arrow-undo"
          onPress={editor.undo}
          disabled={!editor.canUndo}
          accessibilityLabel={t('postcards.editor.undo')}
          testID="postcard-undo"
        />
        <IconButton
          icon="arrow-redo"
          onPress={editor.redo}
          disabled={!editor.canRedo}
          accessibilityLabel={t('postcards.editor.redo')}
          testID="postcard-redo"
        />
        {/* Privé / partagé : toujours visible, et modifiable par l'auteur (ici, forcément lui). */}
        <VisibilityControl
          value={share}
          onChange={(next) => (cardId ? setPostcardShare(cardId, next, me.id).then(() => undefined) : setDraftShare(next))}
          members={members}
          ownerId={row?.ownerId ?? me.id}
          currentUserId={me.id}
          describeError={errorMessage}
          testID="postcard-visibility"
        />
      </View>
    </View>
  );

  return (
    <Screen padded={false} header={header} testID="postcard-editor">
      <EditorCanvas editor={editor} onSlotChosen={onSlotChosen} />

      {consentNames.length > 0 ? (
        <View style={[styles.consent, { backgroundColor: warning.soft, paddingHorizontal: spacing.lg, gap: spacing.sm }]} testID="postcard-consent">
          <Icon name="hand-left-outline" size={16} color={warning.fg} />
          <Text variant="caption" style={styles.grow} numberOfLines={2}>
            {t(consentNames.length > 1 ? 'postcards.editor.consentMany' : 'postcards.editor.consent', { names: consentNames.join(', ') })}
          </Text>
        </View>
      ) : null}

      <View style={[styles.panel, { backgroundColor: colors.background, borderTopColor: colors.border }]}>
        <View style={[styles.panelHead, { paddingHorizontal: spacing.lg, gap: spacing.xs }]}>
          <Text variant="subhead" weight="semibold" numberOfLines={1} style={styles.grow} testID="postcard-panel-title">
            {layerTitle ?? t(`postcards.editor.tools.${tool}`)}
          </Text>
          {side === 'front' ? layerActions() : null}
        </View>
        {tool === 'signature' ? (
          // Pas de défilement ici : glisser le doigt doit dessiner, pas faire défiler.
          <View style={[styles.grow, { paddingHorizontal: spacing.lg, paddingBottom: spacing.sm }]}>
            <SignaturePanel editor={editor} />
          </View>
        ) : (
          <ScrollView
            style={styles.grow}
            contentContainerStyle={{ paddingHorizontal: spacing.lg, paddingBottom: spacing.lg }}
            keyboardShouldPersistTaps="handled"
            showsVerticalScrollIndicator
            testID="postcard-panel">
            {panel()}
          </ScrollView>
        )}
      </View>

      <EditorToolbar tools={side === 'front' ? FRONT_TOOLS : BACK_TOOLS} value={tool} onChange={editor.setTool} />

      <FieldsSheet
        visible={renaming}
        title={t('postcards.editor.rename')}
        fields={[
          {
            key: 'title',
            label: t('postcards.editor.titleLabel'),
            value: title,
            maxLength: POSTCARD_LIMITS.titleLength,
            placeholder: t('postcards.editor.titlePlaceholder'),
          },
        ]}
        onClose={() => setRenaming(false)}
        onSubmit={(values) => {
          const next = values.title.trim();
          if (next) setTitle(next);
        }}
        testID="postcard-title-sheet"
      />
      <PhotoSourceSheet visible={photoSlot !== null} onClose={() => setPhotoSlot(null)} ctx={ctx} onPhoto={onPhoto} />
    </Screen>
  );
}

const styles = StyleSheet.create({
  bar: { flexDirection: 'row', alignItems: 'center' },
  back: { marginLeft: -12 },
  title: { flex: 1, minHeight: 44, justifyContent: 'center' },
  shrink: { flexShrink: 1 },
  grow: { flex: 1 },
  consent: { flexDirection: 'row', alignItems: 'center', paddingVertical: 6 },
  panel: { height: PANEL_HEIGHT, borderTopWidth: StyleSheet.hairlineWidth },
  panelHead: { flexDirection: 'row', alignItems: 'center', minHeight: 44 },
});
