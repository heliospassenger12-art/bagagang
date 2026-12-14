import { useAudioPlayer, useAudioPlayerStatus } from 'expo-audio';
import { useEffect, useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { MUSIC_VOLUMES } from '@/domain/montageEdit';
import type { MontageEdit } from '@/domain/types';
import { t } from '@/i18n';
import { prepareMontageAudio } from '@/services/montageAudio';
import { a11yState, Card, Divider, Icon, PressableScale, SegmentedControl, SwitchRow, Text, useTheme } from '@/ui';

import { musicSource, PLAYABLE_MUSIC } from '../musicCatalog';
import { setPlayerVolume } from '../preview/playerControl';
import { musicMeta } from './studioText';

export interface MusicPickerProps {
  edit: MontageEdit;
  onChange: (patch: Partial<MontageEdit>) => void;
}

/**
 * Choix de la musique : chaque morceau peut s'écouter avant d'être choisi. Puis volume, fondus
 * d'entrée et de sortie, et son des vidéos.
 */
export function MusicPicker({ edit, onChange }: MusicPickerProps) {
  const { spacing } = useTheme();
  const [requested, setRequested] = useState<string | null>(null);
  const player = useAudioPlayer(null);
  const status = useAudioPlayerStatus(player);
  // Écoute finie (ou arrêtée) : le bouton redevient « écouter ».
  const listening = requested && !status.didJustFinish && (status.playing || !status.isLoaded) ? requested : null;

  useEffect(() => {
    void prepareMontageAudio();
  }, []);

  const listen = (id: string) => {
    try {
      if (listening === id) {
        player.pause();
        setRequested(null);
        return;
      }
      const source = musicSource(id);
      if (!source) return;
      player.replace(source);
      setPlayerVolume(player, 1);
      player.play();
      setRequested(id);
    } catch {
      setRequested(null);
    }
  };

  const choose = (id: string | null) => onChange({ musicId: id });

  return (
    <View style={{ gap: spacing.md }}>
      <Card padding="none">
        <MusicRow
          title={t('montage.studio.music.none')}
          meta={t('montage.studio.music.noneHint')}
          selected={edit.musicId === null}
          onChoose={() => choose(null)}
          testID="montage-music-none"
        />
        {PLAYABLE_MUSIC.map((track) => (
          <View key={track.id}>
            <Divider inset={spacing.lg} />
            <MusicRow
              title={track.title}
              meta={musicMeta(track)}
              selected={edit.musicId === track.id}
              onChoose={() => choose(track.id)}
              listening={listening === track.id}
              onListen={() => listen(track.id)}
              testID={`montage-music-${track.id}`}
            />
          </View>
        ))}
      </Card>

      {edit.musicId ? (
        <View style={{ gap: spacing.sm }}>
          <Text variant="subhead" weight="semibold">
            {t('montage.studio.music.volume')}
          </Text>
          {/* Sélecteur segmenté : les quatre volumes tiennent toujours sur une seule ligne. */}
          <SegmentedControl
            options={MUSIC_VOLUMES.map((volume) => ({
              value: volumeKey(volume),
              label: t('montage.studio.music.volumeValue', { value: Math.round(volume * 100) }),
            }))}
            value={volumeKey(nearestVolume(edit.musicVolume))}
            onChange={(key) => onChange({ musicVolume: Number(key) / 100 })}
            accessibilityLabel={t('montage.studio.music.volume')}
            testID="montage-volume"
          />
        </View>
      ) : null}

      <Card padding="none">
        <View style={{ paddingHorizontal: spacing.lg }}>
          <SwitchRow
            icon="trending-up-outline"
            label={t('montage.studio.music.fadeIn')}
            description={t('montage.studio.music.fadeInHint')}
            value={edit.musicFadeIn}
            onValueChange={(value) => onChange({ musicFadeIn: value })}
            disabled={!edit.musicId}
            testID="montage-music-fade-in"
          />
          <Divider />
          <SwitchRow
            icon="trending-down-outline"
            label={t('montage.studio.music.fadeOut')}
            description={t('montage.studio.music.fadeOutHint')}
            value={edit.musicFadeOut}
            onValueChange={(value) => onChange({ musicFadeOut: value })}
            disabled={!edit.musicId}
            testID="montage-music-fade-out"
          />
          <Divider />
          <SwitchRow
            icon="videocam-outline"
            label={t('montage.studio.music.videoSound')}
            description={t('montage.studio.music.videoSoundHint')}
            value={edit.videoSound}
            onValueChange={(value) => onChange({ videoSound: value })}
            testID="montage-video-sound"
          />
        </View>
      </Card>

      <View style={[styles.note, { gap: spacing.xs + 2 }]}>
        <Icon name="information-circle-outline" size={16} tone="secondary" />
        <Text variant="footnote" tone="secondary" style={styles.flex}>
          {t('montage.studio.music.provisional')}
        </Text>
      </View>
    </View>
  );
}

interface MusicRowProps {
  title: string;
  meta: string;
  selected: boolean;
  onChoose: () => void;
  listening?: boolean;
  onListen?: () => void;
  testID: string;
}

function MusicRow({ title, meta, selected, onChoose, listening = false, onListen, testID }: MusicRowProps) {
  const { colors, spacing } = useTheme();
  return (
    <View style={[styles.row, { paddingHorizontal: spacing.md, gap: spacing.sm }]}>
      {onListen ? (
        <PressableScale
          onPress={onListen}
          haptic="light"
          accessibilityRole="button"
          accessibilityLabel={listening ? t('montage.studio.music.stopListening') : t('montage.studio.music.listen', { title })}
          testID={`${testID}-listen`}
          style={[styles.listen, { backgroundColor: listening ? colors.primary : colors.primarySoft }]}>
          <Icon name={listening ? 'stop' : 'play'} size={18} color={listening ? colors.onPrimary : colors.primary} />
        </PressableScale>
      ) : (
        <View style={[styles.listen, { backgroundColor: colors.surfaceAlt }]}>
          <Icon name="volume-mute-outline" size={18} tone="secondary" />
        </View>
      )}
      <PressableScale
        onPress={onChoose}
        haptic="selection"
        scaleTo={0.99}
        accessibilityRole="radio"
        accessibilityLabel={`${title}, ${meta}`}
        {...a11yState({ checked: selected })}
        testID={testID}
        style={[styles.choose, { gap: spacing.sm }]}>
        <View style={styles.flex}>
          <Text variant="body" weight={selected ? 'semibold' : 'regular'} numberOfLines={1}>
            {title}
          </Text>
          <Text variant="footnote" tone="secondary" numberOfLines={2}>
            {meta}
          </Text>
        </View>
        <Icon
          name={selected ? 'radio-button-on' : 'radio-button-off'}
          size={24}
          color={selected ? colors.primary : colors.textTertiary}
        />
      </PressableScale>
    </View>
  );
}

/** Clé d'un volume pour le sélecteur segmenté : 0.75 → « 75 ». */
function volumeKey(volume: number): string {
  return String(Math.round(volume * 100));
}

/** Volume proposé le plus proche (un ancien réglage hors liste reste ainsi bien affiché). */
function nearestVolume(volume: number): number {
  return MUSIC_VOLUMES.reduce((best, option) => (Math.abs(option - volume) < Math.abs(best - volume) ? option : best));
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', minHeight: 64 },
  listen: { width: 44, height: 44, borderRadius: 22, alignItems: 'center', justifyContent: 'center' },
  choose: { flex: 1, flexDirection: 'row', alignItems: 'center', minHeight: 64 },
  flex: { flex: 1 },
  note: { flexDirection: 'row', alignItems: 'flex-start' },
});
