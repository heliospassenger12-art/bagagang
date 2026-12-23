import { router, useLocalSearchParams } from 'expo-router';
import { useMemo, useState } from 'react';
import { Platform, StyleSheet, View } from 'react-native';

import { AIRPORT_INFO } from '@/data/airportInfo';
import { AIRPORTS } from '@/data/airports';
import { useRows } from '@/data/db';
import { useTripContext, type TripContext } from '@/data/hooks';
import { ARRIVAL_PHRASES, type Phrase } from '@/data/phrases';
import {
  arrivalAirportOf,
  arrivalTimeOf,
  has112,
  lodgingAfter,
  offersArrivalHelp,
  PHRASE_LANGUAGES,
  phraseLanguageFor,
  type PhraseLanguage,
} from '@/domain/arrival';
import { airportInfoOf, hasAccessInfo } from '@/domain/airportInfo';
import { appleMapsDirectionsUrl, googleMapsDirectionsUrl, type GeoPoint, type TravelMode } from '@/domain/itinerary';
import { canView } from '@/domain/permissions';
import type { PlanEvent } from '@/domain/types';
import { ItemUnavailable } from '@/features/planning/ItemUnavailable';
import { goBackOr, planEventPath, planningPath } from '@/features/planning/planDisplay';
import { AirportInfoCard } from '@/features/airport/AirportInfoCard';
import { TripUnavailable } from '@/features/trip';
import { transportPath } from '@/features/transport';
import { t } from '@/i18n';
import { callEmergency112 } from '@/services/calls';
import { haptics } from '@/services/haptics';
import { openMapLink } from '@/services/places';
import { Button, Card, CategoryTile, CategoryTiles, Divider, Icon, InfoButton, ListRow, Screen, ScreenHeader, Text, useTheme, useToast } from '@/ui';

import { BigTextSheet } from './BigTextSheet';

/** Google Traduction, du texte détecté vers le français (l'app s'ouvre si elle est installée). */
const TRANSLATE_URL = 'https://translate.google.com/?sl=auto&tl=fr&op=translate';

/** « Je suis arrivé » → « Aide-moi » : aller au logement, se déplacer, traduire, phrases utiles, urgences. */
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
  const { tripId } = ctx;
  const { spacing } = useTheme();
  const toast = useToast();
  const airport = event.type === 'flight' ? arrivalAirportOf(event, AIRPORTS) : null;
  const country = airport?.country ?? null;
  const localLanguage = phraseLanguageFor(country);
  const [language, setLanguage] = useState<PhraseLanguage>(localLanguage);
  const [allLanguages, setAllLanguages] = useState(false);
  // Peu de choix à l'écran : la langue d'ici et l'anglais ; les autres derrière « Autres langues ».
  // La langue d'ici vient en tête : la rangée défile, elle doit rester en vue.
  const languages = [localLanguage, ...PHRASE_LANGUAGES.filter((item) => item !== localLanguage)];
  const languageChoices = allLanguages ? languages : languages.filter((item) => item === localLanguage || item === 'en' || item === language);
  const [big, setBig] = useState<BigText>(null);
  const lodging = lodgingAfter(visible, arrivalTimeOf(event));
  const lodgingPoint: GeoPoint | null =
    lodging && typeof lodging.latitude === 'number' && typeof lodging.longitude === 'number'
      ? { latitude: lodging.latitude, longitude: lodging.longitude }
      : null;
  const place = airport?.name ?? (event.endLocation || '');
  const official = airportInfoOf(airport?.code, AIRPORT_INFO);

  const openLink = async (url: string) => {
    if (await openMapLink(url)) haptics.light();
    else toast.show(t('arrival.linkFailed'), { tone: 'danger' });
  };
  const directions = (mode: TravelMode) => {
    if (!lodgingPoint) return;
    void openLink(Platform.OS === 'ios' ? appleMapsDirectionsUrl(lodgingPoint, mode) : googleMapsDirectionsUrl(lodgingPoint, mode));
  };
  const addressPhrase = ARRIVAL_PHRASES.find((phrase) => phrase.id === 'address');
  const showDriver = () => {
    if (!lodging) return;
    const address = lodging.location.trim() || lodging.title;
    setBig({ text: address, detail: addressPhrase?.translations[language] });
  };
  const showPhrase = (phrase: Phrase) => setBig({ text: phrase.translations[language], detail: phrase.fr });
  const call112 = async () => {
    if ((await callEmergency112()) === 'unavailable') toast.show(t('arrival.emergencyFailed'), { tone: 'danger' });
  };

  return (
    <Screen
      scroll
      header={<ScreenHeader title={t('arrival.title')} back={() => goBackOr(planEventPath(tripId, event.id))} />}
      testID="arrival-screen"
    >
      <View style={{ gap: spacing.xl, paddingBottom: spacing.xl }}>
        <Text variant="subhead" tone="secondary" testID="arrival-place">
          {place ? t('arrival.arrivedAt', { place }) : t('arrival.arrivedAtUnknown')}
        </Text>

        {/* --- Mon logement --------------------------------------------- */}
        <View style={{ gap: spacing.sm }}>
          <Text variant="title2" accessibilityRole="header">
            {t('arrival.lodging')}
          </Text>
          {lodging && lodgingPoint ? (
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
            <Text variant="footnote" tone="secondary" testID="arrival-no-lodging">
              {t('arrival.lodgingNone')}
            </Text>
          )}
        </View>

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

        {/* --- Urgences (112 seulement là où il répond) --------------------- */}
        {has112(country) ? (
          <View style={{ gap: spacing.sm }}>
            <Text variant="title2" accessibilityRole="header">
              {t('arrival.emergency')}
            </Text>
            <Card padding="sm">
              <ListRow
                title={t('arrival.emergency112')}
                subtitle={t('arrival.emergency112Hint')}
                left={<Icon name="call-outline" size={22} tone="danger" />}
                onPress={() => void call112()}
                testID="arrival-112"
              />
            </Card>
          </View>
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
