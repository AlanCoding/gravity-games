import { endingSeeds } from './catalog';

/** UI and art selectors use this projection, never the internal ending catalog. */
export function visibleEndings(completedIds: readonly string[]) {
  return endingSeeds.filter(ending => !ending.hiddenUntilComplete || completedIds.includes(String(ending.id)));
}
