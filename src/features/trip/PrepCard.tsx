import { router, useIsFocused } from 'expo-router';
import { useEffect, useMemo, useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { useRows } from '@/data/db';
import type { TripContext } from '@/data/hooks';
import { session, useSession } from '@/data/session';
import { countdownLabel } from '@/domain/dates';
import { PREP_STEPS, prepCounts, prepKey, prepMoment, prepProgress, type PrepMoment, type PrepStep } from '@/domain/prepThread';
import { mainDestination, routeLabel } from '@/domain/roadTrip';
import { useDiscoverData } from '@/features/discover/useDiscoverData';
import { useSwipeCount } from '@/features/discover/useSwipeCount';
import { t, tn } from '@/i18n';
import { Badge, brand, BrandTitle, Button, Card, PressableScale, Text, useTheme } from '@/ui';

import { bagLabel, prepActionPath, prepDonePath, stepName } from './prepDisplay';
import { PrepMomentModal } from './PrepMomentModal';
import { PrepSuitcase, PrepSuitcaseMini } from './PrepSuitcase';
import { PrepThread } from './PrepThread';

const NO_STEPS: PrepStep[] = [];
const RECAP: PrepMoment = { fresh: [], ready: false };
/** Le temps que l'écran d'où l'on revient ait fini de partir. */
const MOMENT_DELAY = 450;

/**
 * « Préparer le voyage » : le fil des six étapes, UNE question et UN bouton pour l'étape regardée, « Pas besoin »
 * pour la passer. La valise se couvre d'autocollants ; toucher la petite valise la montre en grand. Rien n'est
 * bloqué : chaque étape se touche dans n'importe quel ordre. Règles : `src/domain/prepThread.ts`.
 */
export function PrepCard({ ctx }: { ctx: TripContext }) {
  const { trip, tripId, me } = ctx;
  const { colors, spacing, dark } = useTheme();
  const focused = useIsFocused();
  const memory = useSession((state) => state.prepByKey?.[prepKey(tripId, me.id)]);
  const skipped = memory?.skipped ?? NO_STEPS;

  const interests = useRows('tripInterests', (row) => row.tripId === tripId, [tripId]);
  const events = useRows('planEvents', (row) => row.tripId === tripId, [tripId]);
  const tickets = useRows('tickets', (row) => row.tripId === tripId, [tripId]);
  const checklists = useRows('checklists', (row) => row.tripId === tripId, [tripId]);
  const counts = useMemo(
    () => prepCounts({ trip, userId: me.id, interests, events, tickets, checklists }),
    [trip, me.id, interests, events, tickets, checklists],
  );
  const progress = useMemo(() => prepProgress(counts, skipped), [counts, skipped]);

  const [picked, setPicked] = useState<PrepStep | null>(null);
  const selected = picked ?? progress.current;
  const [moment, setMoment] = useState<PrepMoment>(RECAP);
  const [open, setOpen] = useState(false);

  // Première ouverture : ce qui est déjà fait est montré, pas fêté.
  useEffect(() => {
    if (!memory) session.startPrep(tripId, me.id, progress);
  }, [memory, progress, tripId, me.id]);

  // Une étape vient d'être finie : son moment, une seule fois, et seulement quand cette page est à l'écran.
  useEffect(() => {
    if (!memory || !focused || open) return;
    const next = prepMoment(progress, memory);
    if (!next) return;
    const timer = setTimeout(() => {
      setPicked(null);
      setMoment(next);
      setOpen(true);
      session.markPrepCelebrated(tripId, me.id, next.fresh, next.ready);
    }, MOMENT_DELAY);
    return () => clearTimeout(timer);
  }, [focused, memory, open, progress, tripId, me.id]);

  // « 12 idées à Lisbonne » : le même paquet que « Ça vous tente ? ».
  const discover = useDiscoverData(ctx);
  const ideas = useSwipeCount(ctx, discover);
  const go = (step: PrepStep) =>
    router.push(prepActionPath(step, tripId, { hasThemes: (discover.myRow?.themes.length ?? 0) > 0, hasIdeas: ideas > 0 }));
  const see = (step: PrepStep) => (step === 'program' || step === 'lodging' ? router.navigate(prepDonePath(step, tripId)) : router.push(prepDonePath(step, tripId)));
  const skip = (step: PrepStep, on: boolean) => {
    session.setPrepSkipped(tripId, me.id, step, on);
    setPicked(null);
  };
  const showBag = () => {
    setMoment({ fresh: [], ready: progress.current === null });
    setOpen(true);
  };

  const total = PREP_STEPS.length;
  const ready = progress.current === null;
  const when = [routeLabel(trip.destination), countdownLabel(trip)].filter(Boolean).join(' · ');
  const bagInk = dark ? brand.colors.sable : brand.colors.nuit;
  const bagButton = { onPress: showBag, accessibilityRole: 'button', accessibilityLabel: `${bagLabel(progress)}. ${t('trip.prep.bagOpenHint')}`, testID: 'prep-bag' } as const;
  const state = selected ? progress.states[selected] : null;

  return (
    <>
      <Card style={{ gap: spacing.sm }} testID="prep-card">
        {ready ? (
          <View style={[styles.ready, { gap: spacing.sm }]} testID="prep-card-ready">
            <PressableScale {...bagButton}>
              <PrepSuitcase progress={progress} counts={counts} width={124} ink={bagInk} />
            </PressableScale>
            <BrandTitle size={26} color={colors.text} style={styles.centered}>
              {t(counts.gang > 1 ? 'trip.prep.readyGang' : 'trip.prep.readySolo')}
            </BrandTitle>
          </View>
        ) : (
          <View style={[styles.row, { gap: spacing.sm }]}>
            <PressableScale {...bagButton}>
              <PrepSuitcaseMini progress={progress} counts={counts} ink={bagInk} />
            </PressableScale>
            <Text variant="headline" accessibilityRole="header" style={styles.flex} numberOfLines={2}>
              {t('trip.prep.title')}
            </Text>
            <Badge
              text={t('trip.prep.count', { done: progress.settled, total })}
              tone="primary"
              accessibilityLabel={t('trip.prep.countA11y', { done: progress.settled, total })}
              style={styles.badge}
            />
          </View>
        )}
        <PrepThread progress={progress} selected={selected} onSelect={(step) => setPicked(step === picked ? null : step)} />
        {selected && state ? (
          <View style={{ gap: spacing.md, marginTop: spacing.sm }} testID={`prep-panel-${selected}-${state}`}>
            <View style={{ gap: 2 }}>
              <BrandTitle size={21} color={colors.text} style={styles.centered}>
                {state === 'done' ? t(`trip.prep.steps.${selected}.done`) : state === 'skipped' ? t('trip.prep.skippedTitle') : t(`trip.prep.steps.${selected}.question`)}
              </BrandTitle>
              {state === 'todo' ? (
                <Text variant="subhead" tone="secondary" align="center">
                  {selected === 'wishes' && ideas > 0 ? tn('trip.prep.ideas', ideas, { place: discover.city?.name ?? mainDestination(trip.destination) }) : t(`trip.prep.steps.${selected}.hint`)}
                </Text>
              ) : null}
            </View>
            {state === 'todo' ? (
              <View>
                <Button title={t(`trip.prep.steps.${selected}.action`)} variant="accent" fullWidth onPress={() => go(selected)} testID="prep-action" />
                {/* Deux voies qui se combinent : la proposition laisse des cases à remplir soi-même. */}
                {selected === 'program' ? (
                  <Button title={t('trip.prep.myself')} variant="tonal" fullWidth onPress={() => see('program')} style={{ marginTop: spacing.sm }} testID="prep-myself" />
                ) : null}
                <Button
                  title={t('trip.prep.skip')}
                  variant="ghost"
                  size="sm"
                  onPress={() => skip(selected, true)}
                  accessibilityLabel={t('trip.prep.skipA11y', { step: stepName(selected) })}
                  style={styles.skip}
                  testID="prep-skip"
                />
              </View>
            ) : state === 'skipped' ? (
              <Button title={t('trip.prep.resume')} variant="tonal" fullWidth onPress={() => skip(selected, false)} testID="prep-resume" />
            ) : (
              <Button title={t(`trip.prep.steps.${selected}.open`)} variant="tonal" fullWidth onPress={() => see(selected)} testID="prep-open" />
            )}
          </View>
        ) : null}
      </Card>
      <PrepMomentModal
        visible={open}
        moment={moment}
        progress={progress}
        counts={counts}
        when={when}
        onClose={() => setOpen(false)}
        onNext={(step) => {
          setOpen(false);
          go(step);
        }}
      />
    </>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center' },
  flex: { flex: 1 },
  badge: { alignSelf: 'center' },
  ready: { alignItems: 'center' },
  centered: { textAlign: 'center' },
  skip: { alignSelf: 'center', marginTop: 6, marginBottom: -6 },
});
