import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import type { TripContext } from '@/data/hooks';
import { addDays, parseISODate, pickerDateToUtc, toISODate, utcToPickerDate } from '@/domain/dates';
import { isRoadTrip } from '@/domain/roadTrip';
import { errorMessage } from '@/features/common/errorMessage';
import { leaveUnsaved, useUnsavedGuard } from '@/features/common/useUnsavedGuard';
import { ImportBookingSheet, saveImport, useNextPrepStep, usePrepReturn } from '@/features/trip';
import { t } from '@/i18n';
import { placeImportedEvent } from '@/services/bookingImport';
import { haptics } from '@/services/haptics';
import { createPlanEvent } from '@/services/planning';
import { ActionSheet, Button, DateField, Icon, Screen, ScreenHeader, SelectRow, Text, TextField, useTheme, useToast, type IconName } from '@/ui';

import { useMyProgram } from './useMyProgram';
import { morningAfter } from './PlanEventForm';
import { goBackOr, planEventPath } from './planDisplay';

/** À qui est le logement : rien à réserver (chez soi, chez des proches) ou une location. */
type StayWho = 'own' | 'rental';

/** Sortes de logement du menu, par cas. Rien n'est enregistré à part : la sorte donne le TITRE de l'étape. */
const KINDS = {
  own: ['home', 'camper', 'tent', 'boat', 'other'],
  rental: ['flat', 'hotel', 'campsite', 'camper', 'other'],
} as const;
type StayKind = (typeof KINDS)[StayWho][number];
const KIND_ICONS: Record<StayKind, IconName> = {
  home: 'home-outline',
  flat: 'key-outline',
  hotel: 'bed-outline',
  campsite: 'bonfire-outline',
  camper: 'car-outline',
  tent: 'bonfire-outline',
  boat: 'boat-outline',
  other: 'ellipsis-horizontal',
};

/** Heure du lieu, un jour donné. */
function dayAt(day: string | null | undefined, hour: number): Date | null {
  if (!day) return null;
  const date = parseISODate(day);
  if (Number.isNaN(date.getTime())) return null;
  date.setHours(hour, 0, 0, 0);
  return date;
}

/**
 * « Où dormez-vous ? » : chez soi ou des proches (on donne l'adresse) ou une location (on importe la réservation :
 * capture, PDF, mail). Dans un voyage à UN endroit, le logement dure tout le séjour : aucune date n'est demandée ;
 * dans un road trip, on dit quand on y est. L'étape créée est PRIVÉE. Pas de point à placer ici : sur le téléphone,
 * l'adresse est cherchée ensuite, sans faire attendre.
 */
export function StayForm({ ctx }: { ctx: TripContext }) {
  const { tripId, trip, me } = ctx;
  const { colors, spacing, radius } = useTheme();
  const toast = useToast();
  const road = isRoadTrip(trip.destination);
  const [who, setWho] = useState<StayWho>('own');
  const [kind, setKind] = useState<StayKind>('home');
  const [menu, setMenu] = useState(false);
  const [other, setOther] = useState('');
  const [address, setAddress] = useState('');
  // Road trip : le logement suivant commence quand le dernier finit, et dure au moins une nuit.
  const program = useMyProgram(ctx);
  const [start, setStart] = useState<Date | null>(() => {
    const ends = program.filter((event) => event.type === 'lodging' && event.endsAt).map((event) => toISODate(utcToPickerDate(event.endsAt!, event.endTimezone ?? event.startTimezone)));
    const last = ends.sort().at(-1);
    return dayAt(last && last < trip.endDate ? last : trip.startDate, 15);
  });
  const [end, setEnd] = useState<Date | null>(() => (start ? morningAfter(start) : null));
  const [importOpen, setImportOpen] = useState(false);
  const [importKey, setImportKey] = useState(0);
  const [manual, setManual] = useState(false);
  const [error, setError] = useState<string | undefined>(undefined);
  const { saving, setSaving } = useUnsavedGuard([other, address]);

  const leave = () => goBackOr(`/trip/${tripId}`);
  // Venu du fil « Préparer le voyage » : une fois enregistré, on enchaîne sur l'étape suivante.
  // `thread=1` : le même renseignement, qui survit à un rechargement de la page.
  const { thread } = useLocalSearchParams<{ thread?: string }>();
  const fromThread = usePrepReturn()?.step === 'lodging' || thread === '1';
  const nights = road && start ? { start: toISODate(start), end: end && end > start ? toISODate(end) : addDays(toISODate(start), 1) } : { start: trip.startDate, end: trip.oneWay ? trip.startDate : trip.endDate };
  const goNext = useNextPrepStep(ctx, 'lodging');
  const chooseWho = (next: StayWho) => {
    haptics.selection();
    setWho(next);
    setKind(KINDS[next][0]);
    setError(undefined);
  };
  const title = kind === 'other' ? other.trim() : who === 'own' && kind === 'home' ? t('stay.where.titleOwn') : t(`stay.where.kinds.${kind}`);
  const askAddress = who === 'own' || manual;

  const submit = async () => {
    if (saving) return;
    if (!title) {
      setError(t('stay.where.otherMissing'));
      return;
    }
    const from = (road ? start : null) ?? dayAt(trip.startDate, 15) ?? new Date();
    const to = (road ? end : null) ?? (trip.oneWay ? null : dayAt(trip.endDate, 11));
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
        },
        me.id,
      );
      haptics.success();
      toast.show(t('stay.where.saved'), { tone: 'success' });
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

  return (
    <Screen
      scroll
      keyboardAvoiding
      header={<ScreenHeader title={t('stay.home.title')} back={leave} />}
      footer={
        askAddress ? (
          <Button title={t('stay.where.save')} onPress={() => void submit()} loading={saving} fullWidth size="lg" testID="stay-submit" />
        ) : (
          <Button
            title={t('stay.where.import')}
            icon="document-attach-outline"
            onPress={() => {
              setImportKey((count) => count + 1);
              setImportOpen(true);
            }}
            fullWidth
            size="lg"
            testID="stay-import"
          />
        )
      }
      testID="stay-screen">
      <View style={{ gap: spacing.xl, paddingTop: spacing.sm }}>
        <View style={{ gap: spacing.sm }} accessibilityRole="radiogroup">
          <SelectRow
            title={t('stay.where.own')}
            left={<Icon name="home-outline" size={22} color={colors.textSecondary} />}
            selected={who === 'own'}
            onPress={() => chooseWho('own')}
            testID="stay-who-own"
          />
          <SelectRow
            title={t('stay.where.rental')}
            left={<Icon name="key-outline" size={22} color={colors.textSecondary} />}
            selected={who === 'rental'}
            onPress={() => chooseWho('rental')}
            testID="stay-who-rental"
          />
        </View>

        <View style={{ gap: spacing.sm }}>
          <Text variant="subhead" weight="medium" tone="secondary">
            {t('stay.where.kindLabel')}
          </Text>
          <Pressable
            onPress={() => setMenu(true)}
            accessibilityRole="button"
            accessibilityLabel={t('stay.where.kindA11y', { kind: t(`stay.where.kinds.${kind}`) })}
            style={[styles.select, { borderColor: colors.border, backgroundColor: colors.surface, borderRadius: radius.md, padding: spacing.md, gap: spacing.md }]}
            testID="stay-kind">
            <Icon name={KIND_ICONS[kind]} size={20} color={colors.textSecondary} />
            <Text variant="body" style={styles.grow}>
              {t(`stay.where.kinds.${kind}`)}
            </Text>
            <Icon name="chevron-down" size={18} color={colors.textSecondary} />
          </Pressable>
          {kind === 'other' ? (
            <TextField
              label={t('stay.where.otherLabel')}
              placeholder={t('stay.where.otherPlaceholder')}
              value={other}
              onChangeText={(text) => {
                setOther(text);
                setError(undefined);
              }}
              maxLength={80}
              testID="stay-other"
            />
          ) : null}
        </View>

        {road ? (
          <View style={{ gap: spacing.md }}>
            <DateField label={t('stay.where.arrival')} mode="datetime" short value={start} onChange={(date) => { setStart(date); if (!end || end.getTime() <= date.getTime()) setEnd(morningAfter(date)); setError(undefined); }} testID="stay-start" />
            <DateField label={t('stay.where.departure')} mode="datetime" short value={end} openAt={start ? morningAfter(start) : null} onChange={(date) => { setEnd(date); setError(undefined); }} testID="stay-end" />
          </View>
        ) : null}

        {askAddress ? (
          <TextField
            label={t('stay.where.addressLabel')}
            placeholder={t('stay.where.addressPlaceholder')}
            helper={t('stay.where.addressHelper')}
            value={address}
            onChangeText={setAddress}
            maxLength={120}
            testID="stay-address"
          />
        ) : (
          <View style={{ gap: spacing.sm }}>
            <Text variant="footnote" tone="secondary">
              {t('stay.where.importHint')}
            </Text>
            <Button title={t('stay.where.noDocument')} variant="ghost" size="sm" onPress={() => setManual(true)} style={styles.start} testID="stay-manual" />
          </View>
        )}

        {error ? (
          <Text variant="footnote" tone="danger" accessibilityRole="alert">
            {error}
          </Text>
        ) : null}
      </View>

      <ActionSheet
        visible={menu}
        onClose={() => setMenu(false)}
        title={t('stay.where.kindLabel')}
        actions={KINDS[who].map((option) => ({
          key: option,
          label: t(`stay.where.kinds.${option}`),
          icon: KIND_ICONS[option],
          onPress: () => {
            setKind(option);
            setError(undefined);
          },
        }))}
      />
      <ImportBookingSheet
        key={`stay-import-${importKey}`}
        visible={importOpen}
        initial={null}
        tripCurrency={trip.baseCurrency}
        stay={nights}
        onClose={() => setImportOpen(false)}
        onUse={(pending) => {
          setImportOpen(false);
          void saveImport(tripId, pending, trip.baseCurrency, me.id)
            .then(({ failed }) => {
              toast.show(t(failed ? 'trip.import.failed' : 'trip.import.added'), { tone: failed ? 'danger' : 'success' });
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

const styles = StyleSheet.create({
  select: { flexDirection: 'row', alignItems: 'center', borderWidth: 1, minHeight: 48 },
  grow: { flex: 1 },
  start: { alignSelf: 'flex-start' },
});
