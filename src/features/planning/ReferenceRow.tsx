import { useState } from 'react';
import { StyleSheet } from 'react-native';

import { isBookingCode, MASKED_CODE } from '@/domain/bookingCode';
import { t } from '@/i18n';
import { Button } from '@/ui';

import { DetailRow } from './DetailRow';

/**
 * Ligne « Référence » d'un billet ou d'une étape. Un numéro de dossier est masqué : avec le nom du voyageur, il suffit souvent pour
 * changer la réservation. « Voir » le montre, jusqu'à ce qu'on quitte la page. Un numéro de vol ou de train reste visible.
 */
export function ReferenceRow({ label, value, testID = 'reference-row' }: { label: string; value: string; testID?: string }) {
  const [shown, setShown] = useState(false);
  if (!isBookingCode(value)) return <DetailRow icon="pricetag-outline" label={label} value={value} testID={testID} />;
  return (
    <DetailRow icon="pricetag-outline" label={label} value={shown ? value : MASKED_CODE} valueA11y={shown ? undefined : t('common.code.hiddenA11y')} testID={testID}>
      <Button
        title={t(shown ? 'common.code.hide' : 'common.code.show')}
        icon={shown ? 'eye-off-outline' : 'eye-outline'}
        variant="ghost"
        size="sm"
        onPress={() => setShown(!shown)}
        accessibilityLabel={t(shown ? 'common.code.hideA11y' : 'common.code.showA11y')}
        style={styles.start}
        testID={`${testID}-toggle`}
      />
    </DetailRow>
  );
}

const styles = StyleSheet.create({ start: { alignSelf: 'flex-start' } });
