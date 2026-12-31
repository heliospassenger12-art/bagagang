import { View } from 'react-native';

import { webSearchUrl } from '@/data/transport/build';
import { placeSearchQuery, socialPageOf } from '@/domain/placeLinks';
import { isEatingPlace, isShopKind, type Place } from '@/domain/places';
import type { SkiResort } from '@/domain/skiResorts';
import { t } from '@/i18n';
import { openOfficialLink } from '@/services/officialLinks';
import { Button, useTheme, useToast, type IconName } from '@/ui';

import { usePlaceLinks } from './usePlaceLinks';

export interface PlaceLinkButtonsProps {
  place: Pick<Place, 'id' | 'name' | 'address'> & Partial<Pick<Place, 'kind' | 'wikidata' | 'website' | 'menu' | 'brand'>>;
  /** Ajoutée aux mots de la recherche web, quand aucun site n'est connu. */
  city: string;
  /** Séjour au ski : une activité sans site à elle renvoie aussi au site de la station. */
  resort?: SkiResort | null;
}

/**
 * Aller sur le site d'un lieu : le menu d'un restaurant, son site, celui de l'enseigne ou de la station. Seulement des liens ÉCRITS par
 * OpenStreetMap ou Wikidata. Aucun : une recherche web, qui dit que c'en est une. Le menu s'ouvre sur le site du restaurant : ces
 * sites refusent d'être affichés dans une autre page.
 */
export function PlaceLinkButtons({ place, city, resort = null }: PlaceLinkButtonsProps) {
  const { spacing } = useTheme();
  const toast = useToast();
  const { site, menu, brand, ready } = usePlaceLinks(place);
  const eats = place.kind !== undefined && isEatingPlace({ kind: place.kind });
  const shop = place.kind !== undefined && isShopKind(place.kind);

  const open = async (url: string) => {
    if (!(await openOfficialLink(url))) toast.show(t('tops.cannotOpen'), { tone: 'danger' });
  };
  const link = (key: 'menu' | 'site' | 'brand' | 'resort', url: string, icon: IconName, title: string, named = place.name) => (
    <Button
      title={title}
      icon={icon}
      variant="secondary"
      onPress={() => void open(url)}
      fullWidth
      accessibilityLabel={t('discover.links.a11y', { what: title, name: named })}
      testID={key === 'site' ? 'place-website' : `place-${key}`}
    />
  );

  const network = site ? socialPageOf(site) : null;
  const direct = site ?? brand;
  const station = ready && !direct && !menu && !eats && !shop ? (resort?.website ?? null) : null;
  if (!ready && !direct && !menu) return null;
  return (
    <View style={{ gap: spacing.sm }} testID="place-links">
      {menu ? link('menu', menu, 'reader-outline', t('discover.links.menu')) : null}
      {site ? link('site', site, 'globe-outline', network ? t('discover.links.page', { network }) : eats ? t('discover.links.restaurant') : t('discover.place.website')) : null}
      {!site && brand ? link('brand', brand, 'globe-outline', t('discover.links.brand'), place.brand ?? place.name) : null}
      {station ? link('resort', station, 'globe-outline', t('discover.links.resort'), resort?.name) : null}
      {!site && !menu && ready ? (
        <Button
          title={eats ? t('discover.links.searchMenu') : t('discover.links.search')}
          icon="search-outline"
          variant="ghost"
          onPress={() => void open(webSearchUrl(`${placeSearchQuery(place, city)}${eats ? ` ${t('discover.links.menuWord')}` : ''}`))}
          fullWidth
          accessibilityLabel={t('discover.links.searchA11y', { name: place.name })}
          testID="place-search"
        />
      ) : null}
    </View>
  );
}
