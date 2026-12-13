import { StyleSheet, View } from 'react-native';

import { t } from '@/i18n';
import { Button, Card, Icon, Text, useTheme, type IconName } from '@/ui';

export interface MultiShareCardProps {
  /** Le « un par un » a déjà commencé : on propose de repartir du premier. */
  canRestart: boolean;
  onRestart: () => void;
  onHowTo: () => void;
  disabled?: boolean;
}

/**
 * Explique honnêtement la limite avec plusieurs médias (un fichier par feuille
 * de partage) et les deux façons de faire. Les boutons eux-mêmes sont en bas de l'écran.
 */
export function MultiShareCard({ canRestart, onRestart, onHowTo, disabled = false }: MultiShareCardProps) {
  const { spacing } = useTheme();

  const option = (icon: IconName, title: string, text: string) => (
    <View style={[styles.option, { gap: spacing.md }]}>
      <Icon name={icon} size={22} tone="primary" />
      <View style={styles.texts}>
        <Text variant="subhead" weight="semibold">
          {title}
        </Text>
        <Text variant="footnote" tone="secondary">
          {text}
        </Text>
      </View>
    </View>
  );

  return (
    <Card elevated={false} padding="md" testID="share-multi">
      <View style={{ gap: spacing.md }}>
        <View style={{ gap: spacing.xs }}>
          <Text variant="headline">{t('share.multi.title')}</Text>
          <Text variant="footnote" tone="secondary">
            {t('share.multi.explain')}
          </Text>
        </View>
        {option('share-outline', t('share.multi.oneByOneTitle'), t('share.multi.oneByOneText'))}
        {option('albums-outline', t('share.multi.carouselTitle'), t('share.multi.carouselText'))}
        <View style={[styles.links, { gap: spacing.sm }]}>
          <Button
            title={t('share.multi.howTo')}
            onPress={onHowTo}
            variant="ghost"
            size="sm"
            icon="help-circle-outline"
            testID="share-carousel-howto"
          />
          {canRestart ? (
            <Button
              title={t('share.multi.restart')}
              onPress={onRestart}
              variant="ghost"
              size="sm"
              icon="refresh-outline"
              disabled={disabled}
              testID="share-restart"
            />
          ) : null}
        </View>
      </View>
    </Card>
  );
}

const styles = StyleSheet.create({
  option: { flexDirection: 'row', alignItems: 'flex-start' },
  texts: { flex: 1 },
  links: { flexDirection: 'row', flexWrap: 'wrap', marginLeft: -6 },
});
