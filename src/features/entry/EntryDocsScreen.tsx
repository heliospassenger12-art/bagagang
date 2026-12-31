import { useMemo, useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { ALL_COUNTRIES, DESTINATION_COUNTRIES } from '@/data/destinations';
import { ENTRY_ADVICE_SITE, ENTRY_RULES, ENTRY_RULES_PENDING } from '@/data/entryRules';
import { useTripContext, type TripContext } from '@/data/hooks';
import { entryInfoForCountry } from '@/domain/entryRules';
import { goBackOr } from '@/features/planning/planDisplay';
import { CurrentUserChip, TripUnavailable } from '@/features/trip';
import { OptionSheet, type SheetOption } from '@/features/trip/OptionSheet';
import { t } from '@/i18n';
import { openOfficialLink } from '@/services/officialLinks';
import { useDestination } from '@/services/towns';
import { Button, Card, IconTile, Screen, ScreenHeader, Text, useTheme, useToast } from '@/ui';

import { EntryDocsContent } from './EntryDocsContent';
import { PapersCard } from './PapersCard';

/** « Papiers » : les papiers à montrer pour entrer dans le pays du voyage (ou un autre pays). */
export default function EntryDocsScreen() {
  const ctx = useTripContext();
  if (!ctx) return <TripUnavailable />;
  return <EntryDocsBody ctx={ctx} />;
}

const FRANCE = 'FR';

function EntryDocsBody({ ctx }: { ctx: TripContext }) {
  const { trip, tripId, me } = ctx;
  const { spacing } = useTheme();
  const toast = useToast();
  const tripCountry = useDestination(trip.destination)?.country ?? null;
  // Pays affiché : celui du voyage, ou celui choisi à la main pour vérifier une autre destination.
  const [chosen, setChosen] = useState<string | null>(null);
  const [picking, setPicking] = useState(false);
  const country = chosen ?? tripCountry;
  const info = country ? entryInfoForCountry(country, ENTRY_RULES) : null;
  const countryName = country ? (ALL_COUNTRIES[country]?.name ?? country) : null;

  const options = useMemo<SheetOption[]>(
    () =>
      Object.entries(DESTINATION_COUNTRIES)
        .map(([code, c]) => ({ value: code, label: c.name }))
        .sort((a, b) => a.label.localeCompare(b.label, 'fr')),
    [],
  );

  return (
    <Screen
      scroll
      header={
        <ScreenHeader
          look="papers"
          sticker="trunk"
          title={t('entry.screenTitle')}
          subtitle={trip.name}
          back={() => goBackOr(`/trip/${tripId}`)}
          right={<CurrentUserChip />}
        />
      }
      testID="entry-screen">
      <View style={{ gap: spacing.lg, paddingBottom: spacing.xl }}>
        <View style={[styles.row, { gap: spacing.sm }]}>
          <IconTile icon="flag" size={32} />
          <Text variant="headline" style={styles.flex} testID="entry-country">
            {countryName ? t('entry.forCountry', { country: countryName }) : t('entry.unknownCountry')}
          </Text>
        </View>

        {info ? (
          <Card testID="entry-page-card">
            <EntryDocsContent info={info} size="page" />
          </Card>
        ) : country === FRANCE ? (
          <Text variant="body" testID="entry-france">
            {t('entry.france')}
          </Text>
        ) : country && ENTRY_RULES_PENDING.includes(country) ? (
          // Pays connu, papiers pas encore relevés : rien d'écrit de mémoire, le site officiel répond.
          <View style={{ gap: spacing.md }}>
            <Text variant="body" testID="entry-pending">
              {t('entry.pending')}
            </Text>
            <Button
              title={t('entry.pendingSite')}
              icon="open-outline"
              variant="secondary"
              accessibilityLabel={t('entry.pendingSiteA11y')}
              onPress={async () => {
                if (!(await openOfficialLink(ENTRY_ADVICE_SITE))) toast.show(t('entry.linkFailed'), { tone: 'danger' });
              }}
              testID="entry-pending-site"
            />
          </View>
        ) : (
          <Text variant="body" tone="secondary" testID="entry-unknown">
            {t('entry.pickHint')}
          </Text>
        )}

        {/* Papiers de la personne affichée, gardés sur ce téléphone. */}
        <PapersCard key={me.id} rule={info?.rule ?? null} userId={me.id} />

        <Button
          title={t('entry.otherCountry')}
          icon="earth"
          variant="secondary"
          onPress={() => setPicking(true)}
          testID="entry-pick-country"
        />
      </View>
      <OptionSheet
        visible={picking}
        onClose={() => setPicking(false)}
        title={t('entry.otherCountry')}
        options={options}
        value={country ?? ''}
        onSelect={setChosen}
        searchPlaceholder={t('entry.search')}
        emptyLabel={t('entry.searchEmpty')}
        testID="entry-country-sheet"
      />
    </Screen>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center' },
  flex: { flex: 1 },
});
