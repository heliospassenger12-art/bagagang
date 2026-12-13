import { useState } from 'react';
import type { StyleProp, ViewStyle } from 'react-native';

import type { ShareSettings } from '@/domain/permissions';
import type { ID, User } from '@/domain/types';
import { t } from '@/i18n';
import { haptics } from '@/services/haptics';

import { sameShare } from './shareDraft';
import { useToast } from './Toast';
import { VisibilityBadge } from './VisibilityBadge';
import { VisibilityPicker } from './VisibilityPicker';

export interface VisibilityControlProps {
  /** Réglage de partage de l'élément (`{ visibility, sharedWith }`). */
  value: ShareSettings;
  /** Enregistre le nouveau réglage (appel à un service). Sans `onChange`, le contrôle est en lecture seule. */
  onChange?: (next: ShareSettings) => void | Promise<void>;
  members: User[];
  ownerId: ID;
  /** Identité affichée : seul le propriétaire peut modifier. */
  currentUserId: ID;
  ownerName?: string;
  /** Badge réduit à l'icône. */
  compact?: boolean;
  /** Libellé complet sur le badge (« Partagé avec le groupe »). */
  long?: boolean;
  allowCustom?: boolean;
  /** Phrase à afficher quand l'enregistrement est refusé (par défaut : message d'erreur générique). */
  describeError?: (error: unknown) => string;
  style?: StyleProp<ViewStyle>;
  testID?: string;
}

/**
 * Badge privé / partagé + feuille de réglage, prêts à l'emploi.
 * Toucher le badge ouvre la feuille : modifiable pour le propriétaire,
 * en simple consultation pour les autres. Un bandeau confirme le changement.
 */
export function VisibilityControl({
  value,
  onChange,
  members,
  ownerId,
  currentUserId,
  ownerName,
  compact,
  long,
  allowCustom,
  describeError,
  style,
  testID,
}: VisibilityControlProps) {
  const [open, setOpen] = useState(false);
  const toast = useToast();
  const canEdit = ownerId === currentUserId && !!onChange;

  const handleChange = (next: ShareSettings) => {
    if (!onChange || sameShare(next, value)) return;
    haptics.light();
    const becamePrivate = next.visibility === 'private';
    Promise.resolve()
      .then(() => onChange(next))
      .then(() =>
        toast.show(becamePrivate ? t('common.visibility.madePrivate') : t('common.visibility.madeShared'), {
          icon: becamePrivate ? 'lock-closed' : 'people',
        }),
      )
      .catch((error: unknown) => {
        // L'enregistrement a échoué : on le signale au lieu de laisser croire que c'est fait.
        console.warn('[VisibilityControl] changement de partage refusé', error);
        toast.show(describeError ? describeError(error) : t('common.error'), { tone: 'danger' });
      });
  };

  return (
    <>
      <VisibilityBadge
        visibility={value.visibility}
        sharedWithCount={value.sharedWith.length}
        compact={compact}
        long={long}
        editable={canEdit}
        onPress={() => setOpen(true)}
        style={style}
        testID={testID}
      />
      <VisibilityPicker
        visible={open}
        onClose={() => setOpen(false)}
        value={value}
        onChange={handleChange}
        members={members}
        ownerId={ownerId}
        canEdit={canEdit}
        ownerName={ownerName}
        allowCustom={allowCustom}
      />
    </>
  );
}
