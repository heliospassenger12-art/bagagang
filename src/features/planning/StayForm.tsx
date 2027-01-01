import { router, useLocalSearchParams } from 'expo-router';
import { useState, type ReactNode } from 'react';
import { StyleSheet, useWindowDimensions, View } from 'react-native';

import type { TripContext } from '@/data/hooks';
import { addDays, parseISODate, pickerDateToUtc, toISODate } from '@/domain/dates';
import { datedStops, isRoadTrip, parseRoute, stopOnDay } from '@/domain/roadTrip';
import { PRIVATE, type ShareSettings } from '@/domain/permissions';
import { canSaveStay, findSavedStay, STAY_KINDS, type SavedStay, type StayKind, type StayWho } from '@/domain/savedStays';
import { firstGap, nightsLeft } from '@/domain/stayNights';
import { errorMessage } from '@/features/common/errorMessage';
import { SaveFor, useTogether } from '@/features/common/SaveFor';
import { savedDraft, useDraft } from '@/features/common/useDraft';
import { leaveUnsaved, useUnsavedGuard } from '@/features/common/useUnsavedGuard';
import { SearchSites } from '@/features/partners';
import { ImportBookingSheet, ImportCall, saveImport, useNextPrepStep, usePrepReturn } from '@/features/trip';
import { t } from '@/i18n';
import { placeImportedEvent } from '@/services/bookingImport';
import { useNeedsAccess } from '@/services/companions';
import { haptics } from '@/services/haptics';
import { createPlanEvent } from '@/services/planning';
import { markRentalStay } from '@/services/rentalStays';
import { removeStay, saveStay, useSavedStays } from '@/services/savedStays';
import { Card, confirm, DateField, Divider, Icon, memoryColors, Screen, StickerTop, SwitchRow, Text, TextField, useTheme, useToast, type IconName } from '@/ui';
import { brand } from '@/ui/brand';

import { useMyProgram } from './useMyProgram';
import { morningAfter } from './PlanEventForm';
import { goBackOr, planEventPath } from './planDisplay';
import { SavedStays, StayKindTiles, StayWhoTiles } from './StayTiles';

/** Heure du lieu, un jour donné. */
function dayAt(day: string | null | undefined, hour: number): Date | null {
  if (!day) return null;
  const date = parseISODate(day);
  if (Number.isNaN(date.getTime())) return null;
  date.setHours(hour, 0, 0, 0);
  return date;
}

/**
 * « Où dormez-vous ? » : chez soi ou des proches, ou une location. En haut, « Déjà réservé ? Importer » (capture, PDF, mail) ; sinon la
 * sorte et l'adresse. Une location pas encore trouvée : « Chercher une location ». Dans un voyage à UN endroit, le logement dure tout le
 * séjour : aucune date n'est demandée. Un road trip, ou des nuits déjà réservées ailleurs : on dit quand on y est, à partir de la première
 * nuit sans toit. On y retourne souvent : « Enregistrer ce logement » le garde sur l'appareil, et un toucher le remet dans un autre voyage.
 * À plusieurs, on ajoute « Juste moi » ou « Tout le gang ». Pas de point à placer ici : sur le téléphone, l'adresse est cherchée ensuite,
 * sans faire attendre.
 */
export function StayForm({ ctx }: { ctx: TripContext }) {
  const { tripId, trip, me } = ctx;
  const needsAccess = useNeedsAccess(tripId, me.id);
  const { spacing } = useTheme();
  const { width, fontScale } = useWindowDimensions();
  const toast = useToast();
  const road = isRoadTrip(trip.destination);
  const draftKey = `stay:${tripId}`;
  const [resumed] = useState(() => savedDraft<{ who: StayWho; kind: StayKind; name: string; address: string }>(draftKey));
  const [who, setWho] = useState<StayWho>(resumed?.who ?? 'own');
  const [kind, setKind] = useState<StayKind>(resumed?.kind ?? 'home');
  // « Lequel ? » (autre), ou le nom sous lequel on le garde (« Chez mamie ») : il devient le titre de l'étape.
  const [name, setName] = useState(resumed?.name ?? '');
  const [keep, setKeep] = useState(false);
  // Rempli par un logement gardé qui a un nom : on le montre.
  const [named, setNamed] = useState(false);
  const saved = useSavedStays(me.id);
  const [address, setAddress] = useState(resumed?.address ?? '');
  const program = useMyProgram(ctx);
  const together = useTogether(trip, me.id);
  const [gap] = useState(() => firstGap(nightsLeft(trip, program)));
  const [dated] = useState(() => road || (gap !== null && program.some((event) => event.type === 'lodging')));
  const [start, setStart] = useState<Date | null>(() => dayAt(gap?.from ?? trip.startDate, 15));
  const [end, setEnd] = useState<Date | null>(() => {
    if (!gap) return start ? morningAfter(start) : null;
    // Jusqu'à la prochaine nuit réservée ; en road trip, tant qu'on reste dans cette ville (une nuit si on ne le sait pas).
    const leaves = road ? (stopOnDay(datedStops(parseRoute(trip.destination), trip.startDate), gap.from, trip.endDate)?.departure ?? addDays(gap.from, 1)) : gap.to;
    return dayAt(leaves < gap.to ? leaves : gap.to, 11);
  });
  const [importOpen, setImportOpen] = useState(false);
  const [importKey, setImportKey] = useState(0);
  const [error, setError] = useState<string | undefined>(undefined);
  const { saving, setSaving } = useUnsavedGuard([name, address], resumed !== null);
  useDraft(draftKey, saving || (!name.trim() && !address.trim()) ? null : { who, kind, name, address });

  const leave = () => goBackOr(`/trip/${tripId}`);
  // Venu du fil « Préparer le voyage » : une fois enregistré, on enchaîne sur l'étape suivante.
  // `thread=1` : le même renseignement, qui survit à un rechargement de la page.
  const { thread } = useLocalSearchParams<{ thread?: string }>();
  const fromThread = usePrepReturn()?.step === 'lodging' || thread === '1';
  const nights = dated && start ? { start: toISODate(start), end: end && end > start ? toISODate(end) : addDays(toISODate(start), 1) } : { start: trip.startDate, end: trip.oneWay ? trip.startDate : trip.endDate };
  const goNext = useNextPrepStep(ctx, 'lodging');
  const known = findSavedStay(saved, { who, kind, name, address });
  // Le nom compte avant l'adresse (« refuge »), ou se donne en gardant le logement.
  const nameFirst = kind === 'other' || named;
  const chooseKind = (next: StayKind) => {
    setKind(next);
    setError(undefined);
    // « Refuge » n'est pas le nom d'une tente.
    if (kind === 'other' && next !== 'other' && !keep) setName('');
  };
  const chooseWho = (next: StayWho) => {
    if (next === who) return;
    setWho(next);
    setKind(STAY_KINDS[next][0]);
    setNamed(false);
    if (!keep) setName('');
    setError(undefined);
  };
  const pick = (stay: SavedStay) => {
    setWho(stay.who);
    setKind(stay.kind);
    setName(stay.name);
    setNamed(stay.name !== '');
    setAddress(stay.address);
    setKeep(false);
    setError(undefined);
  };
  const forget = async (stay: SavedStay) => {
    const label = stay.name || t(`stay.where.kinds.${stay.kind}`);
    if (!(await confirm({ title: t('stay.where.forgetTitle', { name: label }), message: t('stay.where.forgetMessage'), confirmLabel: t('stay.where.forget'), destructive: true }))) return;
    await removeStay(me.id, stay.id, me.id).catch((failure: unknown) => toast.show(errorMessage(failure), { tone: 'danger' }));
  };
  const title = name.trim() || (kind === 'other' ? '' : who === 'own' && kind === 'home' ? t('stay.where.titleOwn') : t(`stay.where.kinds.${kind}`));
  // Le « check-in » ne vaut que pour une location : ailleurs, les jours suffisent.
  const dateMode = who === 'own' ? 'date' : 'datetime';

  const submit = async (share: ShareSettings = PRIVATE) => {
    if (saving) return;
    if (!title) {
      setError(t('stay.where.otherMissing'));
      return;
    }
    const keeping = keep && !known;
    if (keeping && !canSaveStay({ name, address })) {
      setError(t('stay.where.keepMissing'));
      return;
    }
    // Chez soi ou chez des proches, on n'a demandé que les jours : les heures sont celles de l'app, jamais montrées.
    const chosen = (date: Date | null, hour: number) => (date && who === 'own' ? dayAt(toISODate(date), hour) : date);
    const from = (dated ? chosen(start, 15) : null) ?? dayAt(trip.startDate, 15) ?? new Date();
    const to = (dated ? chosen(end, 11) : null) ?? (trip.oneWay ? null : dayAt(trip.endDate, 11));
    if (to && to.getTime() <= from.getTime()) {
      setError(t('stay.where.datesWrong'));
      return;
    }
    setSaving(true);
    try {
      const created = await createPlanEvent(
        tripId,
        {
          type: 'lodging',
          title,
          startsAt: pickerDateToUtc(from, trip.timezone),
          startTimezone: trip.timezone,
          endsAt: to ? pickerDateToUtc(to, trip.timezone) : null,
          endTimezone: to ? trip.timezone : null,
          location: address.trim(),
          // Chez soi ou chez des proches : pas de « check-in », donc aucun rappel. Une location garde les rappels conseillés.
          ...(who === 'own' ? { reminders: [] } : {}),
          share,
        },
        me.id,
      );
      if (who === 'rental') markRentalStay(created.id, me.id);
      const kept = keeping && (await saveStay(me.id, { who, kind, name, address }, me.id).then(() => true, () => false));
      haptics.success();
      toast.show(t(kept ? 'stay.where.addedKept' : 'stay.where.added'), { tone: 'success' });
      // Sur le téléphone, l'adresse est cherchée pour proposer les commerces autour (rien ne change si elle est introuvable).
      void placeImportedEvent(created.id, address, me.id);
      // Depuis le fil : l'étape est finie, on passe à la suivante (les envies). Sinon chez soi : rien à relire, on revient
      // d'où l'on vient ; une location saisie à la main : sa fiche (dates, rappel).
      if (fromThread) goNext();
      else if (who === 'own') leave();
      else router.replace(planEventPath(tripId, created.id));
    } catch (failure) {
      setSaving(false);
      toast.show(errorMessage(failure), { tone: 'danger' });
    }
  };

  // « dormez-vous » d'un seul tenant, quand la place à côté du chalet le permet.
  const heading = width >= 375 && fontScale <= 1 ? t('stay.home.title').replace(' ', '\n') : t('stay.home.title');
  const nameField = (
    <TextField
      label={t(kind === 'other' ? 'stay.where.otherLabel' : 'stay.where.nameLabel')}
      placeholder={t(kind === 'other' ? 'stay.where.otherPlaceholder' : 'stay.where.namePlaceholder')}
      value={name}
      onChangeText={(text) => {
        setName(text);
        setError(undefined);
      }}
      maxLength={80}
      testID="stay-name"
    />
  );

  return (
    <Screen
      scroll
      keyboardAvoiding
      padded={false}
      edges={['bottom']}
      footer={
        <View style={{ gap: spacing.sm }}>
          {error ? (
            <Text variant="subhead" weight="semibold" tone="danger" align="center" accessibilityRole="alert" testID="stay-error">
              {error}
            </Text>
          ) : null}
          <SaveFor title={t('stay.where.add')} ask={together} onSave={(share) => void submit(share)} loading={saving} testID="stay-submit" />
        </View>
      }
      testID="stay-screen">
      <StickerTop title={heading} colors={memoryColors.memories} sticker="chalet" back={leave}>
        <ImportCall
          label={t('trip.import.open')}
          onPress={() => {
            setImportKey((count) => count + 1);
            setImportOpen(true);
          }}
        />
      </StickerTop>
      <View style={{ gap: spacing.lg, paddingTop: spacing.lg }}>
        {saved.length > 0 ? <SavedStays stays={saved} chosenId={known?.id} onPick={pick} onForget={(stay) => void forget(stay)} /> : null}

        <View style={{ gap: spacing.md, paddingHorizontal: spacing.lg }}>
          <StayWhoTiles value={who} onChange={chooseWho} />
          {who === 'rental' ? <SearchSites step="lodging" destination={trip.destination} rental /> : null}
          {who === 'rental' && needsAccess ? <Text variant="footnote" tone="secondary" testID="stay-access-hint">{t('stay.where.accessHint')}</Text> : null}
        </View>

        <StayKindTiles key={who} kinds={STAY_KINDS[who]} value={kind} onChange={chooseKind} />

        <View style={{ gap: spacing.lg, paddingHorizontal: spacing.lg }}>
          {dated ? (
            <Card padding="none">
              <Day icon="log-in" color={brand.colors.lagon} label={t('stay.where.arrival')}>
                <DateField mode={dateMode} short bare value={start} onChange={(date) => { setStart(date); if (!end || end.getTime() <= date.getTime()) setEnd(morningAfter(date)); setError(undefined); }} testID="stay-start" />
              </Day>
              <Divider />
              <Day icon="log-out" color={brand.colors.corail} label={t('stay.where.departure')}>
                <DateField mode={dateMode} short bare value={end} openAt={start ? morningAfter(start) : null} onChange={(date) => { setEnd(date); setError(undefined); }} testID="stay-end" />
              </Day>
            </Card>
          ) : null}

          {nameFirst ? nameField : null}
          <TextField
            label={t('stay.where.addressLabel')}
            placeholder={t('stay.where.addressPlaceholder')}
            helper={t('stay.where.addressHelper')}
            left={<Icon name="location" size={20} color={brand.colors.corail} />}
            value={address}
            onChangeText={(text) => {
              setAddress(text);
              setError(undefined);
            }}
            maxLength={120}
            testID="stay-address"
          />

          {known ? null : (
            <Card padding="none">
              <SwitchRow
                label={t('stay.where.keep')}
                description={t('stay.where.keepHint')}
                icon="bookmark"
                value={keep}
                onValueChange={(next) => {
                  setKeep(next);
                  setError(undefined);
                  if (!next && kind !== 'other' && !named) setName('');
                }}
                testID="stay-keep"
              />
              {keep && !nameFirst ? <View style={{ paddingHorizontal: spacing.lg, paddingBottom: spacing.lg }}>{nameField}</View> : null}
            </Card>
          )}
        </View>
      </View>

      <ImportBookingSheet
        key={`stay-import-${importKey}`}
        visible={importOpen}
        initial={null}
        tripCurrency={trip.baseCurrency}
        stay={nights}
        together={together}
        onClose={() => setImportOpen(false)}
        onUse={(pending, share) => {
          setImportOpen(false);
          void saveImport(tripId, pending, trip.baseCurrency, me.id, share)
            .then(({ failed }) => {
              toast.show(t(failed ? 'trip.import.failed' : share?.visibility === 'group' ? 'trip.import.addedGang' : 'trip.import.added'), { tone: failed ? 'danger' : 'success' });
              const housed = pending.items.some((item) => item.booking.kind === 'lodging');
              leaveUnsaved();
              (fromThread && housed && !failed ? goNext : leave)();
            })
            .catch((failure: unknown) => toast.show(errorMessage(failure), { tone: 'danger' }));
        }}
      />
    </Screen>
  );
}

/** « Arrivée » ou « Départ » : une ligne de la carte des dates. */
function Day({ icon, color, label, children }: { icon: IconName; color: string; label: string; children: ReactNode }) {
  const { spacing } = useTheme();
  return (
    <View style={[styles.day, { gap: spacing.md, paddingHorizontal: spacing.md, paddingVertical: spacing.sm }]}>
      <View style={[styles.bubble, { backgroundColor: color }]}>
        <Icon name={icon} size={20} color={brand.packs.gloss} />
      </View>
      <View style={styles.grow}>
        <Text variant="footnote" weight="medium" tone="secondary">
          {label}
        </Text>
        {children}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  day: { flexDirection: 'row', alignItems: 'center' },
  bubble: { width: 40, height: 40, borderRadius: 20, alignItems: 'center', justifyContent: 'center' },
  grow: { flex: 1 },
});
