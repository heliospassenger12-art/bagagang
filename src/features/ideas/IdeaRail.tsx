import type { Href } from 'expo-router';
import { router } from 'expo-router';

import type { Idea } from '@/domain/ideas';
import { KIND_ICONS } from '@/features/discover/discoverDisplay';

import { ideaWhere, photoSource, placeKind } from './ideaDisplay';
import { PhotoCard } from './PhotoCard';
import { Rail } from './Rail';

const SHOWN = 12;

export interface IdeaRailProps {
  title: string;
  ideas: readonly Idea[];
  onOpen: (idea: Idea) => void;
  /** Page d'un pays : la ville seule, pas le pays. */
  inCountry?: boolean;
  all: Href;
  testID: string;
}

/** Des lieux en grandes photos ; rien s'il n'y en a pas. */
export function IdeaRail({ title, ideas, onOpen, inCountry = false, all, testID }: IdeaRailProps) {
  if (ideas.length === 0) return null;
  return (
    <Rail title={title} onAll={ideas.length > 3 ? () => router.push(all) : undefined} testID={testID}>
      {ideas.slice(0, SHOWN).map((idea, index) => (
        <PhotoCard
          key={idea.place.id}
          title={idea.place.name}
          subtitle={ideaWhere(idea, inCountry) || placeKind(idea.place)}
          source={photoSource(idea.photo)}
          icon={KIND_ICONS[idea.place.kind]}
          onPress={() => onOpen(idea)}
          testID={`${testID}-${index}`}
        />
      ))}
    </Rail>
  );
}
