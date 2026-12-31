import { useState } from 'react';
import { View } from 'react-native';

import { PARTNER_PROGRAMS } from '@/data/partners';
import { searchSites, type SearchStep, type SearchWhat } from '@/data/searchSites';
import { transportLink, type BookingLink } from '@/domain/partners';
import { t } from '@/i18n';
import { openBookingLink } from '@/services/booking';
import { useTripCountries } from '@/services/tripCountries';
import { Button, Card, Divider, Icon, ListRow, Sheet, stayColors, StickerTile, StickerTiles, Text, useTheme, useToast, type IconName } from '@/ui';

import { PartnerMention } from './PartnerMention';

const ICONS: Readonly<Record<SearchWhat, IconName>> = {
  train: 'train-outline',
  plane: 'airplane-outline',
  bus: 'bus-outline',
  boat: 'boat-outline',
  hotel: 'bed-outline',
  rental: 'key-outline',
  cottage: 'home-outline',
  hostel: 'people-outline',
};

interface SearchSitesProps {
  step: SearchStep;
  destination: string;
  /** « Où dormez-vous ? », côté « Location » : une grande tuile de couleur, « Chercher une location ». */
  rental?: boolean;
}

/**
 * « Chercher un billet », « Chercher un logement » : une ligne discrète, puis des sites connus ouverts dans le navigateur. Rien du voyage
 * n'y part (ni ville, ni dates, ni nom) : on réserve chez eux, puis on revient ranger ici.
 */
export function SearchSites({ step, destination, rental = false }: SearchSitesProps) {
  const [open, setOpen] = useState(false);
  const title = t(`partners.search.${rental ? 'rental' : step}`);
  return (
    <>
      {rental ? (
        <StickerTiles>
          <StickerTile label={title} hint={t('partners.search.rentalHint')} colors={stayColors.search} sticker="parasol" wide onPress={() => setOpen(true)} testID="search-rental" />
        </StickerTiles>
      ) : (
        <Button title={title} icon="search-outline" variant="ghost" size="sm" onPress={() => setOpen(true)} testID={`search-${step}`} />
      )}
      <Sheet visible={open} onClose={() => setOpen(false)} title={title} scroll testID="search-sites">
        <SiteList step={step} destination={destination} />
      </Sheet>
    </>
  );
}

function SiteList({ step, destination }: { step: SearchStep; destination: string }) {
  const { spacing } = useTheme();
  const toast = useToast();
  const sites = searchSites(step, useTripCountries(destination)).map((site) => ({ ...site, link: transportLink(site.url, PARTNER_PROGRAMS) }));
  const open = async (link: BookingLink) => {
    if (!(await openBookingLink(link))) toast.show(t('partners.book.failed'), { tone: 'danger' });
  };
  return (
    <View style={{ gap: spacing.md }}>
      <Text tone="secondary">{t('partners.search.hint')}</Text>
      <Card padding="none">
        {sites.map(({ id, name, what, link }, index) => (
          <View key={id}>
            {index > 0 ? <Divider /> : null}
            <ListRow
              title={name}
              subtitle={t(`partners.search.what.${what}`)}
              left={<Icon name={ICONS[what]} size={22} tone="primary" />}
              right={<Icon name="open-outline" size={18} tone="secondary" />}
              onPress={() => void open(link)}
              testID={`search-site-${id}`}
            />
            {link.partner ? <PartnerMention kind="link" name={link.partner.name} /> : null}
          </View>
        ))}
      </Card>
      <Text variant="footnote" tone="secondary">
        {sites.some(({ link }) => link.partner) ? t('partners.search.order') : `${t('partners.search.order')} ${t('partners.search.free')}`}
      </Text>
    </View>
  );
}
