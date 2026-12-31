import { router, useIsFocused, usePreventRemove } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useCallback, useMemo, useState } from 'react';
import { StyleSheet, useWindowDimensions, View } from 'react-native';

import { useCurrentUser } from '@/data/hooks';
import { AVATAR_SECTIONS, backdropShapes, writeAvatar, type AvatarLook, type AvatarPage, type AvatarPart, type AvatarSection } from '@/domain/avatar';
import type { User } from '@/domain/types';
import { errorMessage } from '@/features/common/errorMessage';
import { t } from '@/i18n';
import { haptics } from '@/services/haptics';
import { setUserAvatar } from '@/services/users';
import { ActionSheet, brand, confirm, GlassButton, Icon, PressableScale, useBarColor, useSafeInsets, useTheme, useToast, type ActionSheetAction } from '@/ui';
import { readableOn } from '@/ui/theme';

import { AvatarPanel } from './AvatarPanel';
import { AvatarSections, type AvatarTab } from './AvatarSections';
import { AvatarStage } from './AvatarStage';
import { AvatarStarters } from './AvatarStarters';
import { AvatarWorn } from './AvatarWorn';
import { useAvatarEditor } from './useAvatarEditor';

/** Le panneau monte un peu sur la scène, avec ses coins ronds. */
const OVERLAP = 24;
const leave = () => (router.canGoBack() ? router.back() : router.replace('/'));

/** « Mon avatar » : un personnage entièrement réglable, jamais obligatoire. Rien n'est enregistré sans le demander. */
export function AvatarScreen() {
  const me = useCurrentUser();
  // `key` : un autre compte repart de son propre avatar.
  return me ? <AvatarStudio key={me.id} me={me} /> : null;
}

function AvatarStudio({ me }: { me: User }) {
  const { colors } = useTheme();
  const toast = useToast();
  const insets = useSafeInsets();
  const { width, height } = useWindowDimensions();
  const { look, changed, canUndo, choose, pick, random, undo, startAgain } = useAvatarEditor(me.avatar);
  const [tab, setTab] = useState<AvatarTab>(me.avatar ? 'face' : 'start');
  /** La page ouverte dans chaque rubrique : on la retrouve en y revenant. */
  const [pages, setPages] = useState<Partial<Record<AvatarSection, AvatarPage>>>({});
  const [beat, setBeat] = useState({ count: 0, hop: false });
  const [menu, setMenu] = useState(false);
  const [saving, setSaving] = useState(false);
  const [leaving, setLeaving] = useState(false);
  const page = tab === 'start' ? null : (pages[tab] ?? AVATAR_SECTIONS[tab][0]);

  // Grand écran : la scène à gauche, les réglages à droite.
  const beside = width >= 820;
  const panelWidth = beside ? Math.min(480, Math.round(width * 0.44)) : width;
  const stageWidth = beside ? width - panelWidth : width;
  const stageHeight = beside ? height : Math.round(Math.min(420, Math.max(250, height * 0.44)));
  const top = insets.top;
  const space = useMemo(() => ({ width: stageWidth, height: stageHeight, top: top + 6, bottom: beside ? 24 : OVERLAP + 6 }), [beside, stageHeight, stageWidth, top]);

  const sky = backdropShapes(look, me.color)[0]?.fill ?? me.color;
  const focused = useIsFocused();
  useBarColor(focused ? sky : null);

  usePreventRemove(changed && !leaving, ({ repeat }) => {
    void confirm({ title: t('avatar.leaveTitle'), message: t('avatar.leaveMessage'), confirmLabel: t('avatar.leaveConfirm'), cancelLabel: t('avatar.leaveStay'), destructive: true }).then((ok) => {
      if (!ok) return;
      setLeaving(true);
      repeat();
    });
  });

  const react = useCallback((hop: boolean) => setBeat(({ count }) => ({ count: count + 1, hop })), []);
  const onChoose = useCallback(
    (part: AvatarPart, choice: string) => {
      choose(part, choice);
      react(false);
    },
    [choose, react],
  );
  const onPick = (starter: AvatarLook) => {
    pick(starter);
    react(true);
  };
  const onRandom = () => {
    haptics.light();
    random();
    react(true);
  };

  const keep = async (recipe: string | null, message: string) => {
    if (saving) return;
    setSaving(true);
    try {
      await setUserAvatar(me.id, recipe, me.id);
      haptics.success();
      toast.show(message, { tone: 'success' });
      setLeaving(true);
      // Au tour suivant : la sortie n'est plus retenue.
      setTimeout(leave, 0);
    } catch (error) {
      toast.show(errorMessage(error), { tone: 'danger' });
      setSaving(false);
    }
  };
  const save = () => (writeAvatar(look) === me.avatar ? leave() : void keep(writeAvatar(look), t('avatar.saved')));
  const remove = async () => {
    const ok = await confirm({ title: t('avatar.removeTitle'), message: t('avatar.removeMessage'), confirmLabel: t('avatar.removeConfirm'), destructive: true });
    if (ok) await keep(null, t('avatar.removed'));
  };
  const actions: ActionSheetAction[] = [
    ...(changed ? [{ key: 'again', label: t('avatar.startAgain'), icon: 'refresh' as const, onPress: startAgain }] : []),
    ...(me.avatar ? [{ key: 'remove', label: t('avatar.remove'), icon: 'trash-outline' as const, destructive: true, onPress: () => void remove() }] : []),
  ];

  return (
    <View style={[styles.screen, beside && styles.beside, { backgroundColor: colors.background }]} testID="avatar-screen">
      {focused ? <StatusBar style={readableOn(sky) === readableOn(brand.colors.nuit) ? 'light' : 'dark'} /> : null}
      <View style={{ width: stageWidth, height: stageHeight }}>
        <AvatarStage look={look} page={page} mine={me.color} space={space} beat={beat} />
        <View style={[styles.controls, { top: top + 8 }]} pointerEvents="box-none">
          <View style={styles.pair}>
            <GlassButton icon="close" label={t('common.close')} onPress={leave} testID="avatar-close" />
            {actions.length > 0 ? <GlassButton icon="ellipsis-horizontal" label={t('avatar.more')} onPress={() => setMenu(true)} testID="avatar-more" /> : null}
          </View>
          <GlassButton icon="checkmark" label={t('avatar.save')} titled onPress={save} testID="avatar-save" />
        </View>
        <View style={[styles.controls, { bottom: beside ? 24 : OVERLAP + 10 }]} pointerEvents="box-none">
          {canUndo ? <GlassButton icon="arrow-undo" label={t('avatar.undo')} onPress={undo} testID="avatar-undo" /> : <View />}
          <PressableScale onPress={onRandom} scaleTo={0.88} accessibilityRole="button" accessibilityLabel={t('avatar.random')} testID="avatar-random" style={styles.dice}>
            <Icon name="dice" size={26} color={brand.colors.nuit} />
          </PressableScale>
        </View>
      </View>
      <View style={[styles.panel, beside ? { width: panelWidth } : styles.over, { backgroundColor: colors.background }]}>
        <View style={styles.flex}>
          {tab === 'start' || tab === 'extras' ? <AvatarWorn look={look} onChoose={onChoose} /> : null}
          {tab === 'start' || page === null ? (
            <AvatarStarters look={look} mine={me.color} width={panelWidth} onPick={onPick} />
          ) : (
            <AvatarPanel section={tab} page={page} look={look} mine={me.color} width={panelWidth} onPage={(next) => setPages((now) => ({ ...now, [tab]: next }))} onChoose={onChoose} />
          )}
        </View>
        <AvatarSections value={tab} onChange={setTab} />
      </View>
      <ActionSheet visible={menu} onClose={() => setMenu(false)} title={t('avatar.title')} actions={actions} />
    </View>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  screen: { flex: 1 },
  beside: { flexDirection: 'row' },
  panel: { flex: 1, overflow: 'hidden' },
  over: { marginTop: -OVERLAP, borderTopLeftRadius: OVERLAP, borderTopRightRadius: OVERLAP },
  controls: { position: 'absolute', left: 12, right: 12, flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  pair: { flexDirection: 'row', gap: 8 },
  dice: { width: 54, height: 54, borderRadius: 27, borderWidth: 3, borderColor: brand.colors.sable, backgroundColor: brand.colors.soleil, alignItems: 'center', justifyContent: 'center' },
});
