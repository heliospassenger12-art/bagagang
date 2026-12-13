import { albums } from './albums';
import { chat } from './chat';
import { chatShare } from './chatShare';
import { checklists } from './checklists';
import { common } from './common';
import { expenses } from './expenses';
import { home } from './home';
import { onboarding } from './onboarding';
import { planning } from './planning';
import { settings } from './settings';
import { share } from './share';
import { tickets } from './tickets';
import { trip } from './trip';

/** Dictionnaire français : une section par fonctionnalité. */
export const fr = {
  common,
  onboarding,
  home,
  trip,
  checklists,
  expenses,
  albums,
  share,
  chat,
  chatShare,
  planning,
  tickets,
  settings,
} as const;
