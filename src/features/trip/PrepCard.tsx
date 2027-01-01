import { router, useIsFocused } from 'expo-router';
import { useEffect, useRef, useState, type ComponentRef } from 'react';
import { StyleSheet, View } from 'react-native';

import type { TripContext } from '@/data/hooks';
import { session } from '@/data/session';
import { hasGuestsToInvite } from '@/domain/companions';
import { countdownLabel, type TripStatus } from '@/domain/dates';
import { PREP_STEPS, prepMoment, prepShown, type PrepMoment, type PrepStep } from '@/domain/prepThread';
import { routeLabel } from '@/domain/roadTrip';
import { swipePath } from '@/features/discover/discoverDisplay';
import { SearchSites } from '@/features/partners';
import { planEventPath } from '@/features/planning/planDisplay';
import { t } from '@/i18n';
import { useParty } from '@/services/companions';
import { Badge, brand, BrandTitle, Button, Card, PressableScale, Text, useTheme } from '@/ui';

import { OwnWayPicker } from './OwnWayPicker';
import { bagLabel, prepActionPath, prepDonePath, prepFinishPath, prepMissingLine, stepName } from './prepDisplay';
import { PrepMomentModal } from './PrepMomentModal';
import { PrepSuitcase, PrepSuitcaseMini } from './PrepSuitcase';
import { PrepThread } from './PrepThread';
import { setPrepReturn } from './prepReturn';
import { usePrepProgress } from './usePrepProgress';

const RECAP: PrepMoment = { fresh: [], ready: false };
/** Le temps que l'écran d'où l'on revient ait fini de partir. */
const MOMENT_DELAY = 450;

type PrepCardProps = { ctx: TripContext; onReveal?: (card: ComponentRef<typeof View> | null) => void };

/** Le fil, quand il a sa place sur la page (`prepShown`). Montré une fois, il reste jusqu'à ce qu'on la quitte : la dernière étape a sa fête. */
export function PrepSection({ status, ...card }: PrepCardProps & { status: TripStatus }) {
  const shown = prepShown(status, usePrepProgress(card.ctx).progress);
  const [kept, setKept] = useState(shown);
  if (shown && !kept) setKept(true);
  return status !== 'past' && (shown || kept) ? <PrepCard {...card} /> : null;
}

/**
 * « Préparer le voyage » : le fil des six étapes, UNE question et UN bouton pour l'étape regardée, « Pas besoin »
 * pour la passer. Chaque étape faite pose un autocollant sur la petite valise ; toucher la petite valise la montre en grand. Rien n'est
 * bloqué : chaque étape se touche dans n'importe quel ordre. Règles : `src/domain/prepThread.ts`.
 * `onReveal` : la page amène la carte à l'écran quand on touche une étape ; sa question et son bouton sont souvent plus bas.
 */
function PrepCard({ ctx, onReveal }: PrepCardProps) {
  const { trip, tripId, me } = ctx;
  const { colors, spacing, dark } = useTheme();
  const focused = useIsFocused();
  const { counts, missing, progress, memory, stayId } = usePrepProgress(ctx);

  const [picked, setPicked] = useState<PrepStep | null>(null);
  const selected = picked ?? progress.current;
  const [moment, setMoment] = useState<PrepMoment>(RECAP);
  const [open, setOpen] = useState(false);
  const card = useRef<ComponentRef<typeof View>>(null);
  const [touches, setTouches] = useState(0);
  // Après l'affichage de la question : la carte n'a pas la même hauteur d'une étape à l'autre.
  useEffect(() => {
    if (touches > 0) onReveal?.(card.current);
  }, [touches, onReveal]);

  // Première ouverture : ce qui est déjà fait est montré, pas fêté.
  useEffect(() => {
    if (!memory) session.startPrep(tripId, me.id, progress);
  }, [memory, progress, tripId, me.id]);

  // Étape finie : son autocollant est déjà sur la petite valise, et le fil passe à la suivante sans rien interrompre.
  const [doneCount, setDoneCount] = useState(progress.done.length);
  if (doneCount !== progress.done.length) {
    setDoneCount(progress.done.length);
    // « On se débrouille » : on reste, le temps de demander par quel moyen.
    if (picked && progress.done.includes(picked) && !(picked === 'tickets' && counts.byCar)) setPicked(null);
  }

  // Les six étapes sont réglées : LA fête, une seule fois, et seulement quand cette page est à l'écran.
  useEffect(() => {
    // « On se débrouille » : la question du moyen d'abord ; la fête vient avec « Continuer ».
    if (!memory || !focused || open || (picked === 'tickets' && counts.byCar)) return;
    const next = prepMoment(progress, memory);
    if (!next) return;
    const timer = setTimeout(() => {
      setPicked(null);
      setMoment(next);
      setOpen(true);
      session.markPrepCelebrated(tripId, me.id, next.fresh, next.ready);
    }, MOMENT_DELAY);
    return () => clearTimeout(timer);
  }, [focused, memory, open, progress, tripId, me.id, picked, counts.byCar]);

  const go = (step: PrepStep) => {
    // La coche « Valider » (PrepReturnFab) ramènera ici.
    setPrepReturn({ tripId, step });
    router.push(progress.states[step] === 'started' ? prepFinishPath(step, tripId, missing) : prepActionPath(step, tripId));
  };
  const see = (step: PrepStep) => (step === 'program' ? router.navigate(prepDonePath(step, tripId)) : router.push(step === 'lodging' && stayId ? planEventPath(tripId, stayId) : prepDonePath(step, tripId)));
  const skip = (step: PrepStep, on: boolean) => {
    session.setPrepSkipped(tripId, me.id, step, on);
    setPicked(null);
  };
  const sayByCar = () => {
    session.setPrepByCar(tripId, me.id, true);
    // On reste sur l'étape : elle demande par quel moyen, sans l'exiger.
    setPicked('tickets');
  };
  const showBag = () => {
    setMoment({ fresh: [], ready: progress.current === null });
    setOpen(true);
  };

  // On invite à la FIN, quand tout est prêt (le « + » de la couverture reste là pour les pressés).
  const party = useParty(trip, me.id);
  const invite = hasGuestsToInvite(party, trip.memberIds.length) ? () => router.push(`/trip/${tripId}/invite`) : undefined;
  const total = PREP_STEPS.length;
  const ready = progress.current === null;
  const when = [routeLabel(trip.destination), countdownLabel(trip)].filter(Boolean).join(' · ');
  const bagInk = dark ? brand.colors.sable : brand.colors.nuit;
  const bagButton = { onPress: showBag, accessibilityRole: 'button', accessibilityLabel: `${bagLabel(progress)}. ${t('trip.prep.bagOpenHint')}`, testID: 'prep-bag' } as const;
  const state = selected ? progress.states[selected] : null;

  return (
    <>
      <View ref={card} collapsable={false}>
        <Card style={{ gap: spacing.sm }} testID="prep-card">
          {ready ? (
            <View style={[styles.ready, { gap: spacing.sm }]} testID="prep-card-ready">
              <PressableScale {...bagButton}>
                <PrepSuitcase progress={progress} counts={counts} width={124} ink={bagInk} />
              </PressableScale>
              <BrandTitle size={26} color={colors.text} style={styles.centered}>
                {t(counts.gang > 1 ? 'trip.prep.readyGang' : 'trip.prep.readySolo')}
              </BrandTitle>
              {invite ? <Button title={t('trip.prep.invite')} icon="paper-plane-outline" variant="accent" fullWidth onPress={invite} testID="prep-invite" /> : null}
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
          <PrepThread
            progress={progress}
            selected={selected}
            onSelect={(step) => {
              // Toucher deux fois la même étape la garde ; tout réglé, cela referme sa question.
              setPicked(ready && step === picked ? null : step);
              setTouches((count) => count + 1);
            }}
          />
          {selected && state ? (
            <View style={{ gap: spacing.md, marginTop: spacing.sm }} testID={`prep-panel-${selected}-${state}`}>
              <View style={{ gap: 2 }}>
                <BrandTitle size={21} color={colors.text} style={styles.centered}>
                  {state === 'done' && selected === 'tickets' && counts.byCar ? t('trip.prep.byCar.done') : state === 'done' ? t(`trip.prep.steps.${selected}.done`) : state === 'skipped' ? t('trip.prep.skippedTitle') : t(`trip.prep.steps.${selected}.question`)}
                </BrandTitle>
                {state === 'todo' ? (
                  <Text variant="subhead" tone="secondary" align="center">
                    {t(`trip.prep.steps.${selected}.hint`)}
                  </Text>
                ) : state === 'started' ? (
                  <Text variant="subhead" tone="secondary" align="center" testID="prep-missing">
                    {prepMissingLine(selected, missing)}
                  </Text>
                ) : null}
              </View>
              {state === 'todo' || state === 'started' ? (
                <View>
                  <Button title={t(`trip.prep.steps.${selected}.${state === 'started' ? 'finish' : 'action'}`)} variant="accent" fullWidth onPress={() => go(selected)} testID="prep-action" />
                  {/* Deux voies qui se combinent : la proposition laisse des cases à remplir soi-même. */}
                  {selected === 'program' ? (
                    <Button title={t('trip.prep.myself')} variant="tonal" fullWidth onPress={() => see('program')} style={{ marginTop: spacing.sm }} testID="prep-myself" />
                  ) : null}
                  {/* Sans billet à ranger, l'étape est FAITE, pas « passée ». */}
                  {selected === 'tickets' ? (
                    <Button title={t('trip.prep.byCar.action')} variant="tonal" fullWidth onPress={sayByCar} style={{ marginTop: spacing.sm }} testID="prep-by-car" />
                  ) : null}
                  <View style={[styles.links, { columnGap: spacing.sm }]}>
                    {/* Rien de réservé encore : où chercher, sur la même ligne que « Pas besoin ». */}
                    {state === 'todo' && (selected === 'tickets' || selected === 'lodging') ? <SearchSites step={selected} destination={trip.destination} /> : null}
                    <Button
                      title={t('trip.prep.skip')}
                      variant="ghost"
                      size="sm"
                      onPress={() => skip(selected, true)}
                      accessibilityLabel={t('trip.prep.skipA11y', { step: stepName(selected) })}
                      testID="prep-skip"
                    />
                  </View>
                </View>
              ) : state === 'skipped' ? (
                <Button title={t('trip.prep.resume')} variant="tonal" fullWidth onPress={() => skip(selected, false)} testID="prep-resume" />
              ) : selected === 'tickets' && counts.byCar ? (
                <>
                  <OwnWayPicker tripId={tripId} userId={me.id} />
                  <Button title={t('trip.prep.byCar.next')} variant="accent" fullWidth onPress={() => setPicked(null)} testID="prep-by-car-next" />
                  <Button title={t('trip.prep.byCar.undo')} variant="ghost" size="sm" onPress={() => session.setPrepByCar(tripId, me.id, false)} style={styles.skip} testID="prep-by-car-undo" />
                </>
              ) : (
                <>
                  {/* Les idées ne sont jamais « finies » : on y retourne d'ici, sans chercher. */}
                  {selected === 'wishes' ? <Button title={t('trip.prep.moreIdeas')} icon="heart-outline" variant="accent" fullWidth onPress={() => router.push(swipePath(tripId))} testID="prep-more-ideas" /> : null}
                  <Button title={t(`trip.prep.steps.${selected}.open`)} variant="tonal" fullWidth onPress={() => see(selected)} testID="prep-open" />
                </>
              )}
            </View>
          ) : null}
        </Card>
      </View>
      <PrepMomentModal
        visible={open}
        moment={moment}
        progress={progress}
        counts={counts}
        when={when}
        onClose={() => setOpen(false)}
        onInvite={
          invite
            ? () => {
                setOpen(false);
                invite();
              }
            : undefined
        }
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
  links: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', marginTop: 6, marginBottom: -6 },
});
