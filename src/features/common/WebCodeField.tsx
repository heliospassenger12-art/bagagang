import { useEffect, useState } from 'react';
import { View } from 'react-native';

import { t } from '@/i18n';
import { WEB_CODE_LENGTH, type WebCodeCheck } from '@/services/webLock';
import { Button, TextField, useTheme } from '@/ui';

export interface WebCodeFieldProps {
  label: string;
  action: string;
  /** Renvoie le résultat ; `ok` : c'est à l'appelant de continuer. */
  onSubmit: (code: string) => Promise<WebCodeCheck>;
  destructive?: boolean;
}

/** Saisie du code à 6 chiffres du site, avec l'attente imposée après trop d'erreurs. */
export function WebCodeField({ label, action, onSubmit, destructive = false }: WebCodeFieldProps) {
  const { spacing } = useTheme();
  const [code, setCode] = useState('');
  const [error, setError] = useState<string | undefined>();
  const [busy, setBusy] = useState(false);
  const [until, setUntil] = useState(0);
  const [now, setNow] = useState(() => Date.now());
  const seconds = Math.max(0, Math.ceil((until - now) / 1000));

  useEffect(() => {
    if (!until) return;
    const timer = setInterval(() => {
      setNow(Date.now());
      if (Date.now() >= until) setUntil(0);
    }, 1000);
    return () => clearInterval(timer);
  }, [until]);

  const submit = async (value: string) => {
    if (busy || seconds > 0 || value.length !== WEB_CODE_LENGTH) return;
    setBusy(true);
    setError(undefined);
    try {
      const result = await onSubmit(value);
      setCode('');
      if (result.status === 'wrong') setError(t('settings.security.webWrong'));
      if (result.status === 'wait') {
        setNow(Date.now());
        setUntil(result.until);
      }
    } catch {
      setError(t('settings.security.webFailed'));
    } finally {
      setBusy(false);
    }
  };

  return (
    <View style={{ gap: spacing.md, alignSelf: 'stretch' }}>
      <TextField
        label={label}
        value={code}
        onChangeText={(text) => {
          const digits = text.replace(/\D/g, '').slice(0, WEB_CODE_LENGTH);
          setCode(digits);
          setError(undefined);
        }}
        error={seconds > 0 ? t('settings.security.webWait', { seconds }) : error}
        secureTextEntry
        inputMode="numeric"
        autoComplete="off"
        maxLength={WEB_CODE_LENGTH}
        autoFocus
        onSubmitEditing={() => void submit(code)}
        testID="web-code"
      />
      <Button
        title={action}
        onPress={() => void submit(code)}
        loading={busy}
        disabled={code.length !== WEB_CODE_LENGTH || seconds > 0}
        variant={destructive ? 'danger' : 'primary'}
        fullWidth
        testID="web-code-submit"
      />
    </View>
  );
}
