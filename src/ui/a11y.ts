/**
 * États d'accessibilité (coché, sélectionné, désactivé, occupé).
 *
 * Sur iPhone et Android, React Native lit `accessibilityState`. Dans un
 * navigateur, seules les propriétés `aria-*` sont comprises. On fournit donc
 * les deux d'un coup : `<Pressable {...a11yState({ checked: true })} />`.
 */
export interface A11yStateInput {
  checked?: boolean;
  selected?: boolean;
  disabled?: boolean;
  busy?: boolean;
  /** Bloc dépliable : ouvert ou fermé. */
  expanded?: boolean;
}

export interface A11yStateProps {
  accessibilityState: A11yStateInput;
  'aria-checked'?: boolean;
  'aria-selected'?: boolean;
  'aria-disabled'?: boolean;
  'aria-busy'?: boolean;
  'aria-expanded'?: boolean;
}

export function a11yState(state: A11yStateInput): A11yStateProps {
  const props: A11yStateProps = { accessibilityState: state };
  if (state.checked !== undefined) props['aria-checked'] = state.checked;
  // Une case ou un rond « coché » n'est pas en plus « sélectionné » : le navigateur refuse les deux ensemble.
  if (state.selected !== undefined && state.checked === undefined) props['aria-selected'] = state.selected;
  if (state.disabled !== undefined) props['aria-disabled'] = state.disabled;
  if (state.busy !== undefined) props['aria-busy'] = state.busy;
  if (state.expanded !== undefined) props['aria-expanded'] = state.expanded;
  return props;
}
