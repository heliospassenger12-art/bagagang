import { router } from 'expo-router';
import { useEffect, useState } from 'react';
import { ActivityIndicator, Platform, StyleSheet, View } from 'react-native';

import type { TripContext } from '@/data/hooks';
import { deviceTimeZone } from '@/domain/dates';
import { shareEnd, shareLengths, type ShareLength } from '@/domain/livePosition';
import type { ID } from '@/domain/types';
import { errorMessage } from '@/features/common/errorMessage';
import { joinNames } from '@/features/planning/subgroupDisplay';
import { t, tn } from '@/i18n';
import { haptics } from '@/services/haptics';
import { reachableMembers, sharePosition, stopSharing, useMyPosition, type MyShare } from '@/services/livePositions';
import { getCurrentPosition, openAppSettings } from '@/services/places';
import { Avatar, Button, Chip, Icon, SegmentedControl, Sheet, Text, useTheme, useToast } from '@/ui';

import { endFromNow, untilText } from './positionDisplay';
import type { Positions } from './usePositions';

export interface ShareSheetProps {
  ctx: TripContext;
  positions: Positions;
  visible: boolean;
  onClose: () => void;
}

/** « Partager ma position » : avec qui, combien de temps, et ce que je partage déjà. */
export function ShareSheet({ ctx, positions, visible, onClose }: ShareSheetProps) {
  const { block, mine } = positions;
  const alone = ctx.members.length < 2;
  return (
    <Sheet visible={visible} onClose={onClose} title={t(mine.length > 0 ? 'position.share.active' : 'position.share.title')} scroll testID="position-sheet">
      {block || alone ? <Blocked ctx={ctx} positions={positions} onClose={onClose} /> : <ShareForm ctx={ctx} positions={positions} onClose={onClose} />}
    </Sheet>
  );
}

function Blocked({ ctx, positions, onClose }: Omit<ShareSheetProps, 'visible'>) {
  const { spacing } = useTheme();
  const { tripId } = ctx;
  const { block, mine } = positions;
  const leave = (path: '/account' | `/trip/${string}/invite`) => {
    onClose();
    router.push(path);
  };
  const text = block === 'account' ? (mine.length > 0 ? 'accountStop' : 'account') : block === 'offline-trip' ? 'offlineTrip' : (block ?? 'alone');
  return (
    <View style={{ gap: spacing.lg, paddingBottom: spacing.lg }} testID="position-blocked">
      {/* Clé changée : on ne peut plus partager ici, mais on peut toujours arrêter. */}
      {block === 'locked' ? <Ongoing ctx={ctx} positions={positions} /> : null}
      <Text variant="body" tone="secondary">
        {t(`position.block.${text}`)}
      </Text>
      {block === 'account' ? (
        <Button title={t('position.block.accountAction')} icon="person-outline" fullWidth onPress={() => leave('/account')} />
      ) : block === 'offline-trip' || block === null ? (
        <Button title={t('position.block.offlineTripAction')} icon="person-add" fullWidth onPress={() => leave(`/trip/${tripId}/invite`)} />
      ) : null}
    </View>
  );
}

/** Ce que je partage déjà, et de quoi l'arrêter. */
function Ongoing({ ctx: { tripId, me, members }, positions: { mine, now, refresh } }: Pick<ShareSheetProps, 'ctx' | 'positions'>) {
  const { spacing } = useTheme();
  const toast = useToast();
  if (mine.length === 0) return null;
  const stop = async (viewerIds: readonly ID[] | null) => {
    try {
      const told = await stopSharing(tripId, viewerIds, me.id);
      haptics.light();
      toast.show(t(told ? 'position.share.stopped' : 'position.share.stoppedOffline'));
      refresh();
    } catch (error) {
      toast.show(errorMessage(error), { tone: 'danger' });
    }
  };
  return (
    <View style={{ gap: spacing.sm }} testID="position-mine">
      <Text variant="subhead" weight="medium" tone="secondary">
        {t('position.share.now')}
      </Text>
      {mine.map((share) => (
        <ShareRow key={share.viewerId} share={share} person={members.find(({ id }) => id === share.viewerId)} now={now} onStop={() => void stop([share.viewerId])} />
      ))}
      {mine.length > 1 ? <Button title={t('position.share.stopAll')} variant="danger" icon="stop-circle-outline" fullWidth onPress={() => void stop(null)} testID="position-stop-all" /> : null}
    </View>
  );
}

function ShareForm({ ctx, positions, onClose }: Omit<ShareSheetProps, 'visible'>) {
  const { trip, tripId, me, members } = ctx;
  const { mine, now, refresh } = positions;
  const { colors, spacing } = useTheme();
  const toast = useToast();
  const [reachable, setReachable] = useState<readonly ID[] | null>(null);
  const [failed, setFailed] = useState<string | null>(null);
  /** Personne n'est choisi d'avance. */
  const [picked, setPicked] = useState<readonly ID[]>([]);
  const [length, setLength] = useState<ShareLength>('hour');
  const [busy, setBusy] = useState(false);
  const [refused, setRefused] = useState(false);
  const following = useMyPosition((state) => state.trouble);

  useEffect(() => {
    let gone = false;
    reachableMembers(tripId, me.id).then(
      (ids) => !gone && setReachable(ids),
      (error: unknown) => !gone && setFailed(errorMessage(error)),
    );
    return () => {
      gone = true;
    };
  }, [tripId, me.id]);

  const sharing = mine.map(({ viewerId }) => viewerId);
  const others = members.filter(({ id }) => id !== me.id && !sharing.includes(id));
  const ready = others.filter(({ id }) => reachable?.includes(id));
  const waiting = reachable ? others.filter(({ id }) => !reachable.includes(id)) : [];
  const chosen = picked.filter((id) => ready.some((one) => one.id === id));
  const tz = deviceTimeZone();
  const lengths = shareLengths(now, trip, tz);
  const wanted = lengths.includes(length) ? length : 'hour';
  const endsAt = shareEnd(wanted, now, trip, tz) ?? now;
  const toggle = (id: ID) => {
    haptics.selection();
    setPicked((before) => (before.includes(id) ? before.filter((one) => one !== id) : [...before, id]));
  };
  const all = chosen.length === ready.length;

  const share = async () => {
    if (busy || chosen.length === 0) return;
    setBusy(true);
    try {
      const found = await getCurrentPosition();
      if (found.status !== 'ok') {
        haptics.warning();
        setRefused(found.status === 'denied');
        toast.show(t(`position.trouble.${found.status}`), { tone: 'danger' });
        return;
      }
      setRefused(false);
      await sharePosition(tripId, { viewerIds: chosen, endsAt: endFromNow(wanted, trip), fix: { ...found.point, accuracy: found.accuracyMeters, at: found.at } }, me.id);
      haptics.success();
      toast.show(t('position.share.done'), { tone: 'success', icon: 'location' });
      setPicked([]);
      refresh();
      onClose();
    } catch (error) {
      toast.show(errorMessage(error), { tone: 'danger' });
    } finally {
      setBusy(false);
    }
  };

  return (
    <View style={{ gap: spacing.lg, paddingBottom: spacing.lg }}>
      <Ongoing ctx={ctx} positions={positions} />
      {following === 'denied' || refused ? <Refused /> : null}

      {failed ? (
        <Text variant="subhead" tone="danger">
          {failed}
        </Text>
      ) : !reachable ? (
        <ActivityIndicator color={colors.primary} />
      ) : (
        <>
          {ready.length > 0 ? (
            <>
              <View style={{ gap: spacing.sm }}>
                <Text variant="subhead" weight="medium" tone="secondary">
                  {t('position.share.who')}
                </Text>
                <View style={[styles.chips, { gap: spacing.sm }]}>
                  {ready.map(({ id, name }) => (
                    <Chip key={id} label={name} icon={chosen.includes(id) ? 'checkmark' : 'add'} selected={chosen.includes(id)} onPress={() => toggle(id)} testID={`position-pick-${id}`} />
                  ))}
                  {ready.length > 1 ? (
                    <Chip label={t('position.share.everyone')} icon="people-outline" selected={all} onPress={() => setPicked(all ? [] : ready.map(({ id }) => id))} testID="position-pick-all" />
                  ) : null}
                </View>
              </View>
              <View style={{ gap: spacing.sm }}>
                <Text variant="subhead" weight="medium" tone="secondary">
                  {t('position.share.howLong')}
                </Text>
                <SegmentedControl
                  options={lengths.map((value) => ({ value, label: t(`position.share.length.${value}`) }))}
                  value={wanted}
                  onChange={setLength}
                  accessibilityLabel={t('position.share.howLong')}
                  testID="position-length"
                />
                <Text variant="footnote" tone="secondary" align="center">
                  {untilText(endsAt, now)}
                </Text>
              </View>
            </>
          ) : null}
          {waiting.length > 0 ? (
            <Text variant="footnote" tone="secondary" testID="position-waiting">
              {tn('position.share.waiting', waiting.length, { names: joinNames(waiting.map(({ name }) => name)) })}
            </Text>
          ) : null}
          {ready.length > 0 ? (
            <>
              <View style={[styles.row, { gap: spacing.sm }]}>
                <Icon name="lock-closed-outline" size={18} color={colors.private} />
                <Text variant="footnote" tone="secondary" style={styles.flex}>
                  {t('position.share.promise')}
                </Text>
              </View>
              <Button title={t('position.share.submit')} icon="location" variant="accent" size="lg" fullWidth loading={busy} disabled={chosen.length === 0} onPress={() => void share()} testID="position-submit" />
            </>
          ) : null}
        </>
      )}
    </View>
  );
}

function ShareRow({ share, person, now, onStop }: { share: MyShare; person: { name: string; color: string; avatar?: string | null } | undefined; now: number; onStop: () => void }) {
  const { colors, spacing } = useTheme();
  const until = untilText(share.endsAt, now);
  const name = person?.name ?? '?';
  return (
    <View style={[styles.row, styles.share, { gap: spacing.md }]}>
      <Avatar name={name} color={person?.color ?? colors.border} avatar={person?.avatar} size={36} />
      <View style={styles.flex}>
        <Text variant="subhead" weight="semibold" numberOfLines={1}>
          {name}
        </Text>
        <Text variant="footnote" tone="secondary" numberOfLines={2}>
          {share.elsewhere ? t('position.share.elsewhere', { until }) : until}
        </Text>
      </View>
      <Button title={t('position.share.stop')} size="sm" variant="secondary" onPress={onStop} accessibilityLabel={t('position.share.stopOne', { name })} testID={`position-stop-${share.viewerId}`} />
    </View>
  );
}

function Refused() {
  const { spacing } = useTheme();
  const web = Platform.OS === 'web';
  return (
    <View style={[styles.row, { gap: spacing.sm }]} testID="position-refused">
      <Icon name="alert-circle-outline" size={20} tone="warning" />
      <Text variant="footnote" style={styles.flex}>
        {t(web ? 'position.trouble.web' : 'position.trouble.denied')}
      </Text>
      {web ? null : <Button title={t('position.trouble.settings')} size="sm" variant="tonal" onPress={() => void openAppSettings()} />}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center' },
  share: { minHeight: 48 },
  flex: { flex: 1, minWidth: 0 },
  chips: { flexDirection: 'row', flexWrap: 'wrap' },
});
