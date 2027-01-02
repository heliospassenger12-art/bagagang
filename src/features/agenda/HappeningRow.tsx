import { Image } from 'expo-image';
import { StyleSheet, View } from 'react-native';

import { webSearchUrl } from '@/data/transport/build';
import type { DatedHappening } from '@/domain/agenda';
import { formatDistance, haversineMeters, type GeoPoint } from '@/domain/itinerary';
import type { ISODate } from '@/domain/types';
import { t } from '@/i18n';
import { openEventLink } from '@/services/localEvents';
import { IconButton, IconTile, ListRow, useTheme, useToast } from '@/ui';

import { HAPPENING_ICONS, happeningArt, happeningKind, happeningWhen } from './agendaDisplay';

/** Sa page, ou, quand la source n'en donne pas, une recherche web neutre (son titre, l'année, sa ville). */
const pageOf = ({ url, title, town, venue, span }: DatedHappening): string => url ?? webSearchUrl(`${title} ${town || venue} ${span[0].slice(0, 4)}`);

/** Une ligne de « En ce moment » : le genre en gras, le titre, quand et où. `onPress` : la montrer sur la carte ; le bouton ouvre sa page. */
export function HappeningRow({ item, start, near, onPress, testID }: { item: DatedHappening; start: ISODate; /** Dire à quelle distance d'ici. */ near?: GeoPoint; onPress?: () => void; testID?: string }) {
  const { radius } = useTheme();
  const toast = useToast();
  const kind = happeningKind(item);
  const when = happeningWhen(item, start);
  const where = [item.league, near ? formatDistance(haversineMeters(near, item.point)) : '', item.venue, item.venue.includes(item.town) ? '' : item.town].filter(Boolean).join(' · ');
  const open = async () => {
    if (!(await openEventLink(pageOf(item)))) toast.show(t('stay.matches.cannotOpen'), { tone: 'danger' });
  };
  const art = happeningArt(item);
  const openLabel = t(item.url ? 'agenda.open' : 'agenda.find', { title: item.title });
  return (
    <ListRow
      kind={kind}
      title={item.title}
      subtitleLines={3}
      subtitle={`${when}\n${where}`}
      left={
        <View aria-hidden>
          {art ? <Image source={art as number} style={[styles.art, { borderRadius: radius.md }]} contentFit="cover" accessible={false} /> : <IconTile icon={HAPPENING_ICONS[item.kind]} size={56} />}
        </View>
      }
      onPress={onPress ?? (() => void open())}
      action={onPress ? <IconButton icon={item.url ? 'open-outline' : 'search'} onPress={() => void open()} accessibilityLabel={openLabel} testID={testID ? `${testID}-open` : undefined} /> : undefined}
      accessibilityLabel={`${kind}. ${item.title}. ${when}. ${where}. ${onPress ? t('agenda.onMap') : openLabel}`}
      testID={testID}
    />
  );
}

const styles = StyleSheet.create({ art: { width: 56, height: 56 } });
