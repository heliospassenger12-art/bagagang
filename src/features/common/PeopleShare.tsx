import type { ShareSettings } from '@/domain/permissions';
import type { ID, User } from '@/domain/types';
import { ShareCard, type ShareCardProps } from '@/features/planning/ShareCard';
import { t } from '@/i18n';
import { Button } from '@/ui';

export interface PeopleShareProps extends Pick<ShareCardProps, 'title' | 'hints' | 'changeLabel' | 'testID'> {
  /** `null` : pas demandé, « Juste moi » ou « Tout le gang » suffira. */
  value: ShareSettings | null;
  onChange: (next: ShareSettings) => void;
  members: User[];
  ownerId: ID;
}

/** Des personnes ont été choisies : la question « Juste moi ou tout le gang » ne se pose plus. */
export function peopleChosen(value: ShareSettings | null): boolean {
  return !!value && (value.visibility !== 'custom' || value.sharedWith.length > 0);
}

/** « Choisir des personnes » : partager avec certains seulement, sans encombrer ceux qui n'en ont pas besoin. À deux, inutile. */
export function PeopleShare({ value, onChange, members, testID, ...card }: PeopleShareProps) {
  if (members.length <= 2) return null;
  if (value) return <ShareCard {...card} value={value} onChange={onChange} members={members} opened testID={testID} />;
  return (
    <Button
      title={t('common.forWhom.people')}
      icon="person-add-outline"
      variant="ghost"
      size="sm"
      onPress={() => onChange({ visibility: 'custom', sharedWith: [] })}
      testID={`${testID}-people`}
    />
  );
}
