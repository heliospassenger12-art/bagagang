import { formatPhone } from '@/domain/phone';
import type { ID, User } from '@/domain/types';
import { t } from '@/i18n';
import { Avatar, ListRow } from '@/ui';

import { useVisiblePhone } from './useVisiblePhone';

export interface CallPersonRowProps {
  person: User;
  /** Identité affichée : elle ne voit que les numéros de ses compagnons de voyage. */
  viewerId: ID;
  onPress: () => void;
}

/** Ligne « qui appeler ? » : un voyageur et son numéro s'il en a un. */
export function CallPersonRow({ person, viewerId, onPress }: CallPersonRowProps) {
  const phone = useVisiblePhone(person, viewerId);
  return (
    <ListRow
      title={person.name}
      subtitle={phone ? formatPhone(phone) : t('calls.picker.noNumber')}
      left={<Avatar name={person.name} color={person.color} avatar={person.avatar} size={40} />}
      onPress={onPress}
      chevron
      accessibilityLabel={t(phone ? 'calls.open' : 'calls.openNoNumber', { name: person.name })}
      testID={`call-pick-${person.name}`}
    />
  );
}
