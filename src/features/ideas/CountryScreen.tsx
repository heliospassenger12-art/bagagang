import { router, useLocalSearchParams } from 'expo-router';
import { ActivityIndicator, View } from 'react-native';

import { ENTRY_ADVICE_SITE } from '@/data/entryRules';
import type { CountryIdeas } from '@/domain/ideas';
import { KindTile } from '@/features/tops/TopKindTile';
import { t } from '@/i18n';
import { useCountryIdeas } from '@/services/ideas';
import { openOfficialLink } from '@/services/officialLinks';
import { townArt } from '@/services/townArt';
import { Button, Card, EmptyState, Icon, InfoButton, ListRow, Screen, ScreenHeader, useTheme } from '@/ui';

import { ideaInfo } from './ideaDisplay';
import { cityPath, countryLabel, countryListPath, newTripPath } from './ideaPaths';
import { CityList, IdeaList } from './IdeaList';
import { IdeaRail } from './IdeaRail';
import { PhotoCard } from './PhotoCard';
import { Rail } from './Rail';
import { useIdeaSheet } from './useIdeaSheet';

/** Villes que l'on dessine : les vingt plus grandes. */
const DRAWN = 20;
const TOP_TILE = 170;

/** Un pays : ses grandes villes dessinées, ce qu'il ne faut pas manquer, l'insolite, ses tops. */
export function CountryScreen() {
  const params = useLocalSearchParams<{ country?: string; all?: string }>();
  // Le code choisit un fichier : deux lettres, rien d'autre.
  const code = /^[A-Z]{2}$/.test(params.country ?? '') ? (params.country as string) : 'FR';
  const { colors, spacing } = useTheme();
  const { data: page, failed, retry } = useCountryIdeas(code);
  const { open, sheet } = useIdeaSheet();
  const name = countryLabel(code);
  const all = params.all === 'cities' || params.all === 'sights' || params.all === 'odd' ? params.all : null;

  if (page && all) {
    return (
      <Screen padded={false} edges={['top']} header={<ScreenHeader look="ideas" sticker="beacon" title={t(`ideas.${all}`)} subtitle={name} back />} testID="ideas-country-list">
        {all === 'cities' ? <CityList cities={page.cities} /> : <IdeaList ideas={page[all]} onOpen={open} inCountry ranked={all === 'sights'} />}
        {sheet}
      </Screen>
    );
  }
  return (
    <Screen
      scroll
      padded={false}
      header={<ScreenHeader look="ideas" sticker="beacon" title={name} back right={<InfoButton title={name} lines={ideaInfo()} testID="ideas-info" />} />}
      testID="ideas-country">
      {page ? (
        <CountryPage page={page} code={code} name={name} onOpen={open} />
      ) : failed ? (
        <EmptyState sticker="beacon" title={t('ideas.offline')} actionLabel={t('ideas.retry')} onAction={retry} testID="ideas-offline" />
      ) : (
        <ActivityIndicator style={{ marginTop: spacing.xl }} color={colors.primary} accessibilityLabel={t('ideas.loading')} />
      )}
      {sheet}
    </Screen>
  );
}

function CountryPage({ page, code, name, onOpen }: { page: CountryIdeas; code: string; name: string; onOpen: ReturnType<typeof useIdeaSheet>['open'] }) {
  const { spacing } = useTheme();
  return (
    <View style={{ gap: spacing.lg, paddingTop: spacing.sm, paddingBottom: spacing.xxl }}>
      <View style={{ paddingHorizontal: spacing.lg }}>
        <Button title={t('ideas.create', { place: name })} icon="airplane-outline" onPress={() => router.push(newTripPath('', code))} fullWidth testID="ideas-country-trip" />
      </View>
      {page.cities.length > 0 ? (
        <Rail title={t('ideas.cities')} onAll={page.cities.length > 3 ? () => router.push(countryListPath(code, 'cities')) : undefined} note={t('ideas.drawings')} testID="ideas-cities">
          {page.cities.slice(0, DRAWN).map((city, index) => (
            <PhotoCard key={`${city.name}-${city.region}`} title={city.name} source={townArt(city.name, code)} icon="business-outline" width={190} height={140} onPress={() => router.push(cityPath(city))} testID={`ideas-city-${index}`} />
          ))}
        </Rail>
      ) : null}
      <IdeaRail title={t('ideas.sights')} ideas={page.sights} onOpen={onOpen} inCountry all={countryListPath(code, 'sights')} testID="ideas-sights" />
      <IdeaRail title={t('ideas.odd')} ideas={page.odd} onOpen={onOpen} inCountry all={countryListPath(code, 'odd')} testID="ideas-odd" />
      {page.tops.length > 0 ? (
        <Rail title={t('ideas.topsHere')} testID="ideas-tops">
          {page.tops.map((kind) => (
            <KindTile key={kind} kind={kind} country={code} width={TOP_TILE} />
          ))}
        </Rail>
      ) : null}
      {code === 'FR' ? null : (
        <Card padding="none" style={{ marginHorizontal: spacing.lg }}>
          <ListRow
            title={t('ideas.advice')}
            subtitle={t('ideas.adviceHint')}
            left={<Icon name="shield-checkmark-outline" tone="primary" />}
            onPress={() => void openOfficialLink(ENTRY_ADVICE_SITE)}
            chevron
            testID="ideas-advice"
          />
        </Card>
      )}
    </View>
  );
}
