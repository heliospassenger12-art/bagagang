import { useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { useSession } from '@/data/session';
import { ASSISTANCE_SOURCE, assistanceFor } from '@/domain/assistance';
import { formatDateTime } from '@/domain/dates';
import type { ID, Ticket, TimeZone } from '@/domain/types';
import { errorMessage } from '@/features/common/errorMessage';
import { t } from '@/i18n';
import { assistanceAsked, setAssistanceAsked } from '@/services/assistance';
import { haptics } from '@/services/haptics';
import { openOfficialLink } from '@/services/officialLinks';
import { Button, Card, IconTile, InfoButton, Text, useTheme, useToast } from '@/ui';

export interface AssistanceCardProps {
  ticket: Ticket;
  actorId: ID;
  timezone: TimeZone;
}

/**
 * « Assistance » : quand la demander pour ce départ. Montrée seulement si quelqu'un est à mobilité réduite dans MON « Qui vient ? ».
 * « C'est demandé » reste sur ce téléphone.
 */
export function AssistanceCard({ ticket, actorId, timezone }: AssistanceCardProps) {
  const { spacing } = useTheme();
  const toast = useToast();
  const [now] = useState(() => new Date());
  const asked = useSession((state) => assistanceAsked(state, ticket, actorId));
  const help = assistanceFor(ticket, now);
  if (!help) return null;
  const toggle = async () => {
    try {
      await setAssistanceAsked(ticket.id, !asked, actorId);
      haptics.selection();
    } catch (error) {
      toast.show(errorMessage(error), { tone: 'danger' });
    }
  };
  const open = async () => {
    if (!(await openOfficialLink(ASSISTANCE_SOURCE))) toast.show(t('transport.openFailed'), { tone: 'danger' });
  };
  return (
    <Card testID="ticket-assistance">
      <View style={[styles.row, { gap: spacing.md }]}>
        <IconTile icon="accessibility" size={44} />
        <View style={[styles.flex, { gap: 2 }]}>
          <Text variant="headline" accessibilityRole="header">{t('tickets.assistance.title')}</Text>
          <Text variant="subhead" tone={help.late && !asked ? 'danger' : 'secondary'} testID="ticket-assistance-when">
            {asked
              ? t('tickets.assistance.done')
              : help.late
                ? t('tickets.assistance.late')
                : help.before
                  ? t('tickets.assistance.before', { when: formatDateTime(help.before, timezone) })
                  : t('tickets.assistance.hours', { hours: help.hours })}
          </Text>
        </View>
        <InfoButton
          title={t('tickets.assistance.title')}
          lines={[t('tickets.assistance.free'), t(`tickets.assistance.${help.transport}`), t('tickets.assistance.elsewhere')]}
          testID="ticket-assistance-info"
        />
      </View>
      <Button
        title={asked ? t('tickets.assistance.undo') : t('tickets.assistance.asked')}
        icon={asked ? 'arrow-undo-outline' : 'checkmark'}
        variant={asked ? 'ghost' : 'tonal'}
        onPress={() => void toggle()}
        fullWidth
        style={{ marginTop: spacing.md }}
        testID="ticket-assistance-asked"
      />
      <Button title={t('tickets.assistance.rights')} icon="open-outline" variant="ghost" size="sm" onPress={() => void open()} testID="ticket-assistance-rights" />
    </Card>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center' },
  flex: { flex: 1 },
});
