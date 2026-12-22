import { useSession } from '@/data/session';
import { t } from '@/i18n';
import { setCatalogAuto } from '@/services/tripCatalog';
import { Card, SwitchRow, useTheme } from '@/ui';

/** Réglages : télécharger d'avance les lieux de chaque voyage (allumé d'office). */
export function CatalogSetting() {
  const { spacing } = useTheme();
  const on = useSession((state) => state.catalogAutoOff !== true);
  return (
    <Card padding="none" style={{ marginTop: spacing.sm }}>
      <SwitchRow
        label={t('stay.catalog.setting')}
        description={t('stay.catalog.settingHint')}
        value={on}
        onValueChange={(value) => void setCatalogAuto(value)}
        icon="cloud-download-outline"
        testID="settings-catalog-auto"
      />
    </Card>
  );
}
