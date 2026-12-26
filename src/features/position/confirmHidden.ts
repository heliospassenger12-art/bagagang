import { t } from '@/i18n';
import { hideMyPosition } from '@/services/livePositions';
import { confirm } from '@/ui';

/** Avant de se déconnecter ou de réinitialiser : arrête mes partages ; sans réseau, on le dit et la personne décide. */
export async function confirmHidden(): Promise<boolean> {
  if (await hideMyPosition()) return true;
  return confirm({ title: t('position.leave.title'), message: t('position.leave.message'), confirmLabel: t('position.leave.anyway'), destructive: true });
}
