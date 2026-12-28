import { inject } from '@angular/core';
import { Router, type ResolveFn } from '@angular/router';
import { SavedGames } from '../../../core/services/saved-games';
import type { SaveSummary } from '../../../core/utils/save-migration';

/**
 * The saved games, read before the main menu or their list shows: everything is there at once
 * and the buttons don't jump. Not when the app starts, where there is no page to stay on while it waits.
 */
export const knownSaves: ResolveFn<SaveSummary[] | undefined> = () =>
  inject(Router).navigated
    ? inject(SavedGames)
        .list()
        .catch(() => undefined)
    : undefined;
