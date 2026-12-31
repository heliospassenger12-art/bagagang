import { router, useLocalSearchParams } from 'expo-router';
import { useMemo, useState } from 'react';
import { Platform, StyleSheet, View } from 'react-native';

import { useRows } from '@/data/db';
import { useTripContext, type TripContext } from '@/data/hooks';
import { ARRIVAL_PHRASES, type Phrase } from '@/data/phrases';
import { mapAddress } from '@/domain/addressSearch';
import {
  arrivalTimeOf,
  canReachLodging,
  lodgingAfter,
  offersArrivalHelp,
  PHRASE_LANGUAGES,
  phraseLanguageFor,
  type PhraseLanguage,
} from '@/domain/arrival';
import { hasAccessInfo } from '@/domain/airportInfo';
import { zonedDayOf } from '@/domain/dates';
import { appleMapsDirectionsUrl, googleMapsDirectionsUrl, toGeoPoint, type TravelMode } from '@/domain/itinerary';
import { canManage, canView } from '@/domain/permissions';
import type { PlanEvent } from '@/domain/types';
import { ItemUnavailable } from '@/features/planning/ItemUnavailable';
import { goBackOr, planEventPath, planningPath } from '@/features/planning/planDisplay';
import { AirportInfoCard } from '@/features/airport/AirportInfoCard';
import { useAirportInfo } from '@/features/airport/useAirportInfo';
import { TripUnavailable } from '@/features/trip';
import { transportPath } from '@/features/transport';
import { t } from '@/i18n';
import { haptics } from '@/services/haptics';
import { openMapLink } from '@/services/places';
import { useTripCountries } from '@/services/tripCountries';
import { Button, Card, CategoryTile, CategoryTiles, Divider, Icon, InfoButton, ListRow, Screen, ScreenHeader, Text, useTheme, useToast } from '@/ui';

import { arrivalPlaceOf } from './arrivalPlace';
import { BigTextSheet } from './BigTextSheet';
import { EmergencyCard } from './EmergencyCard';

/** Google Traduction, du texte détecté vers le français (l'app s'ouvre si elle est installée). */
const TRANSLATE_URL = 'https://translate.google.com/?sl=auto&tl=fr&op=translate';

/** « Je suis arrivé » → « Aide-moi » : urgences, aller au logement, se déplacer, traduire, phrases utiles. */
export default function ArrivalHelpScreen() {
  const ctx = useTripContext();
  if (!ctx) return <TripUnavailable />;
  return <ArrivalHelp key={ctx.me.id} ctx={ctx} />;
}

function ArrivalHelp({ ctx }: { ctx: TripContext }) {
  const { tripId, trip, me } = ctx;
  const params = useLocalSearchParams<{ eventId?: string | string[] }>();
  const eventId = Array.isArray(params.eventId) ? params.eventId[0] : params.eventId;
  const events = useRows('planEvents', (row) => row.tripId === tripId, [tripId]);
  const visible = useMemo(() => events.filter((row) => canView(row, me.id, trip)), [events, me.id, trip]);
  const event = visible.find((row) => row.id === eventId);

  if (!event || !offersArrivalHelp(event.type)) {
    return (
      <ItemUnavailable
        headerTitle={t('arrival.title')}
        title={t('planning.unavailable.title')}
        message={t('planning.unavailable.message')}
        backLabel={t('planning.unavailable.back')}
        onBack={() => goBackOr(planningPath(tripId))}
        testID="arrival-unavailable"
      />
    );
  }
  return <ArrivalHelpContent ctx={ctx} event={event} visible={visible} />;
}

type BigText = { text: string; detail?: string } | null;

function ArrivalHelpContent({ ctx, event, visible }: { ctx: TripContext; event: PlanEvent; visible: PlanEvent[] }) {
  const { tripId, me } = ctx;
  const { spacing } = useTheme();
  const toast = useToast();
  const arrival = arrivalPlaceOf(event, ctx.trip, useTripCountries(ctx.trip.destination));
  const { airport } = arrival;
  const localLanguage = phraseLanguageFor(arrival.country);
  // En France, rien à traduire.
  const abroad = arrival.country !== 'FR';
  const [language, setLanguage] = useState<PhraseLanguage>(localLanguage);
  const [allLanguages, setAllLanguages] = useState(false);
  // Peu de choix à l'écran : la langue d'ici et l'anglais ; les autres derrière « Autres langues ».
  // La langue d'ici vient en tête : la rangée défile, elle doit rester en vue.
  const languages = [localLanguage, ...PHRASE_LANGUAGES.filter((item) => item !== localLanguage)];
  const languageChoices = allLanguages ? languages : languages.filter((item) => item === localLanguage || item === 'en' || item === language);
  const [big, setBig] = useState<BigText>(null);
  const arrivedAt = arrivalTimeOf(event);
  const lodging = lodgingAfter(visible.filter(canReachLodging), arrivedAt);
  // Le mien est noté, mais sans adresse : c'est là qu'elle s'ajoute, pas dans un second logement.
  const bare = lodging ? null : lodgingAfter(visible.filter((row) => canManage(row, me.id)), arrivedAt);
  // Son point, sinon l'adresse telle qu'elle est écrite : l'appli de cartes la cherche.
  const address = lodging ? mapAddress(lodging.location) : '';
  const lodgingPlace = lodging && (toGeoPoint(lodging.latitude, lodging.longitude) ?? address);
  // Le trajet du retour : on rentre chez soi, il n'y a pas de logement à ajouter.
  const goingHome = !ctx.trip.oneWay && zonedDayOf(arrivedAt, event.endTimezone ?? event.startTimezone) >= ctx.trip.endDate;
  const place = airport?.name ?? (event.endLocation || '');
  const official = useAirportInfo(airport?.code);

  const openLink = async (url: string) => {
    if (await openMapLink(url)) haptics.light();
    else toast.show(t('arrival.linkFailed'), { tone: 'danger' });
  };
  const directions = (mode: TravelMode) => {
    if (!lodgingPlace) return;
    void openLink(Platform.OS === 'ios' ? appleMapsDirectionsUrl(lodgingPlace, mode) : googleMapsDirectionsUrl(lodgingPlace, mode));
  };
  const addressPhrase = ARRIVAL_PHRASES.find((phrase) => phrase.id === 'address');
  const showDriver = () => {
    if (!lodging) return;
    // Ni le code de la porte ni l'étage : c'est écrit en grand, dans la rue.
    setBig({ text: address || lodging.title, detail: abroad ? addressPhrase?.translations[language] : undefined });
  };
  const showPhrase = (phrase: Phrase) => setBig({ text: phrase.translations[language], detail: phrase.fr });

  return (
    <Screen
      scroll
      header={<ScreenHeader look="transport" sticker="trunk" title={t('arrival.title')} back={() => goBackOr(planEventPath(tripId, event.id))} />}
      testID="arrival-screen"
    >
      <View style={{ gap: spacing.xl, paddingBottom: spacing.xl }}>
        <Text variant="subhead" tone="secondary" testID="arrival-place">
          {place ? t('arrival.arrivedAt', { place }) : t('arrival.arrivedAtUnknown')}
        </Text>

        {/* --- Urgences et santé, avant tout le reste ----------------------- */}
        <EmergencyCard ctx={ctx} place={arrival} />

        {/* --- Mon logement --------------------------------------------- */}
        {lodging || !goingHome ? (
          <View style={{ gap: spacing.sm }}>
            <Text variant="title2" accessibilityRole="header">
              {t('arrival.lodging')}
            </Text>
            {lodging ? (
              <Card padding="md" testID="arrival-lodging">
                <View style={{ gap: spacing.md }}>
                  <View style={styles.row}>
                    <Icon name="bed-outline" size={22} tone="primary" />
                    <View style={{ flexShrink: 1 }}>
                      <Text variant="headline">{lodging.title}</Text>
                      {lodging.location ? (
                        <Text variant="footnote" tone="secondary">
                          {lodging.location}
                        </Text>
                    ) : null}
                  </View>
                </View>
                <View style={styles.chips}>
                  <Button title={t('arrival.byTransit')} icon="bus-outline" size="sm" onPress={() => directions('transit')} testID="arrival-go-transit" />
                  <Button title={t('arrival.byCar')} icon="car-outline" size="sm" variant="secondary" onPress={() => directions('driving')} testID="arrival-go-car" />
                  <Button title={t('arrival.byWalk')} icon="walk-outline" size="sm" variant="secondary" onPress={() => directions('walking')} testID="arrival-go-walk" />
                </View>
                <Button
                  title={t('arrival.showDriver')}
                  icon="expand-outline"
                  variant="tonal"
                  onPress={showDriver}
                  accessibilityLabel={t('arrival.showDriverA11y')}
                  fullWidth
                  testID="arrival-show-driver"
                />
              </View>
            </Card>
          ) : (
            <Button
              title={t('arrival.lodgingAdd')}
              icon="bed-outline"
              variant="secondary"
              onPress={() => router.push(bare ? planEventPath(tripId, bare.id) : `/trip/${tripId}/planning/new?stay=1`)}
              fullWidth
              testID="arrival-no-lodging"
            />
          )}
        </View>
        ) : null}

        {/* --- Ce que dit le site officiel de l'aéroport d'arrivée ------------ */}
        {official && hasAccessInfo(official) ? <AirportInfoCard info={official} direction="from" testID="arrival-official" /> : null}

        {/* --- Taxis, VTC, trains (écran « Comment se déplacer ici ? ») ---- */}
        <Card padding="sm">
          <ListRow
            title={t('arrival.moving')}
            subtitle={t('arrival.movingHint')}
            left={<Icon name="navigate-outline" size={22} tone="primary" />}
            onPress={() => router.push(transportPath(tripId, { arrival: event.id }))}
            chevron
            testID="arrival-moving"
          />
        </Card>

        {/* --- Traduire --------------------------------------------------- */}
        {abroad ? (
          <>
            <View style={{ gap: spacing.sm }}>
              <View style={styles.titleRow}>
                <Text variant="title2" accessibilityRole="header">
                  {t('arrival.translate')}
                </Text>
                <InfoButton
                  title={t('arrival.translateInfo')}
                  lines={[t('arrival.translateInfo1'), t('arrival.translateInfo2'), t('arrival.translateInfo3')]}
                  testID="arrival-translate-info"
                />
              </View>
              <Button
                title={t('arrival.translateCamera')}
                icon="camera-outline"
                variant="secondary"
                onPress={() => void openLink(TRANSLATE_URL)}
                fullWidth
                testID="arrival-translate"
              />
            </View>

            {/* --- Phrases utiles (sans réseau) --------------------------------- */}
            <View style={{ gap: spacing.sm }}>
              <Text variant="title2" accessibilityRole="header">
                {t('arrival.phrases')}
              </Text>
              <CategoryTiles
                options={languageChoices.map((item) => ({ value: item, label: t(`arrival.languages.${item}`), testID: `arrival-language-${item}` }))}
                value={language}
                onChange={setLanguage}
                accessibilityLabel={t('arrival.languagesLabel')}
                trailing={
                  allLanguages ? null : (
                    <CategoryTile
                      label={t('arrival.moreLanguages')}
                      icon="language-outline"
                      onPress={() => setAllLanguages(true)}
                      accessibilityLabel={t('arrival.moreLanguagesA11y')}
                      testID="arrival-language-more"
                    />
                  )
                }
                testID="arrival-languages"
              />
              <Text variant="footnote" tone="secondary">
                {t('arrival.phrasesHint')}
              </Text>
              <Card padding="sm" testID="arrival-phrases">
                {ARRIVAL_PHRASES.map((phrase, index) => (
                  <View key={phrase.id}>
                    {index > 0 ? <Divider /> : null}
                    <ListRow
                      title={phrase.translations[language]}
                      subtitle={phrase.fr}
                      onPress={() => showPhrase(phrase)}
                      accessibilityLabel={t('arrival.phraseA11y', {
                        fr: phrase.fr,
                        language: t(`arrival.languages.${language}`),
                        text: phrase.translations[language],
                      })}
                      testID={`arrival-phrase-${phrase.id}`}
                    />
                  </View>
                ))}
              </Card>
            </View>
          </>
        ) : null}
      </View>

      <BigTextSheet
        visible={big !== null}
        onClose={() => setBig(null)}
        text={big?.text ?? ''}
        detail={big?.detail}
        testID="arrival-big"
      />
    </Screen>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  titleRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
});
