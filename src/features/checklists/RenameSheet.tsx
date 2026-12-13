import { useState } from 'react';

import { errorMessage } from '@/features/common/errorMessage';
import { t } from '@/i18n';
import { Button, Sheet, TextField } from '@/ui';

export interface RenameSheetProps {
  visible: boolean;
  /** Nom actuel, recopié dans le champ à chaque ouverture. */
  currentTitle: string;
  onClose: () => void;
  /** Enregistre ; doit lever l'erreur du service en cas d'échec (affichée dans la feuille). */
  onSave: (title: string) => Promise<void>;
}

/** Feuille « Renommer la liste ». */
export function RenameSheet({ visible, currentTitle, onClose, onSave }: RenameSheetProps) {
  const [title, setTitle] = useState(currentTitle);
  const [error, setError] = useState<string | undefined>(undefined);
  const [busy, setBusy] = useState(false);

  // À chaque ouverture on repart du nom actuel (la feuille reste montée entre deux ouvertures).
  const [wasVisible, setWasVisible] = useState(visible);
  if (visible !== wasVisible) {
    setWasVisible(visible);
    if (visible) {
      setTitle(currentTitle);
      setError(undefined);
      setBusy(false);
    }
  }

  const save = async () => {
    if (busy) return;
    if (title.trim().length === 0) {
      setError(t('checklists.rename.required'));
      return;
    }
    setBusy(true);
    try {
      await onSave(title);
    } catch (failure) {
      // Erreur affichée dans la feuille : un toast serait caché dessous sur iPhone.
      setError(
        errorMessage(failure, {
          invalid: t('checklists.rename.required'),
          forbidden: t('checklists.errors.forbiddenManage'),
        }),
      );
      setBusy(false);
    }
  };

  return (
    <Sheet
      visible={visible}
      onClose={onClose}
      title={t('checklists.rename.title')}
      footer={<Button title={t('common.save')} onPress={save} loading={busy} fullWidth testID="list-rename-save" />}
      testID="list-rename-sheet">
      <TextField
        label={t('checklists.rename.label')}
        value={title}
        onChangeText={(text) => {
          setTitle(text);
          if (error) setError(undefined);
        }}
        error={error}
        maxLength={60}
        autoFocus
        returnKeyType="done"
        onSubmitEditing={save}
        testID="list-rename-input"
      />
    </Sheet>
  );
}
