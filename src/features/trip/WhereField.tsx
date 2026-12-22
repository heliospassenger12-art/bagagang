import { View } from 'react-native';

import type { Destination } from '@/domain/destinations';
import { mainDestination } from '@/domain/roadTrip';
import type { ISODate } from '@/domain/types';
import { t } from '@/i18n';
import { SegmentedControl, useTheme } from '@/ui';

import { DestinationField } from './DestinationField';
import { RouteStopsEditor } from './RouteStopsEditor';

type Mode = 'single' | 'road';

export interface WhereFieldProps {
  value: string;
  error?: string;
  /** Vrai : plusieurs étapes (road trip). */
  road: boolean;
  onRoadChange: (road: boolean) => void;
  startDate: ISODate | null;
  endDate: ISODate | null;
  onChangeText: (text: string) => void;
  onRecognized: (destination: Destination) => void;
  /** Création : la question est déjà écrite en grand au-dessus, et le clavier s'ouvre tout de suite. */
  asked?: boolean;
  autoFocus?: boolean;
}

/** « Où allez-vous ? » : un seul endroit, ou un road trip (plusieurs étapes, écrites dans la destination). */
export function WhereField({ value, error, road, onRoadChange, startDate, endDate, onChangeText, onRecognized, asked = false, autoFocus = false }: WhereFieldProps) {
  const { spacing } = useTheme();
  return (
    <View style={{ gap: spacing.sm }}>
      <SegmentedControl<Mode>
        options={[
          { value: 'single', label: t('roadtrip.mode.single'), icon: 'location-outline' },
          { value: 'road', label: t('roadtrip.mode.road'), icon: 'car-outline' },
        ]}
        value={road ? 'road' : 'single'}
        onChange={(mode) => {
          const next = mode === 'road';
          if (next === road) return;
          // Retour à un seul endroit : on garde la première étape.
          if (!next) onChangeText(mainDestination(value));
          onRoadChange(next);
        }}
        accessibilityLabel={t('roadtrip.modeA11y')}
        testID="trip-mode"
      />
      {road ? (
        <RouteStopsEditor
          value={value}
          error={error}
          startDate={startDate}
          endDate={endDate}
          onChangeText={onChangeText}
          onRecognized={onRecognized}
        />
      ) : (
        <DestinationField
          value={value}
          error={error}
          onChangeText={onChangeText}
          onRecognized={onRecognized}
          hideLabel={asked}
          autoFocus={autoFocus}
          search={asked}
        />
      )}
    </View>
  );
}
