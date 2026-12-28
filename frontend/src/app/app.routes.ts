import { isDevMode } from '@angular/core';
import type { Routes } from '@angular/router';
import { knownSaves } from './features/menu/utils/known-saves';

export const routes: Routes = [
  {
    path: '',
    loadComponent: () =>
      import('./features/menu/pages/main-menu/main-menu').then((m) => m.MainMenu),
    resolve: { knownSaves },
    title: "Chronicle – My Father's Work",
  },
  {
    path: 'setup',
    loadComponent: () => import('./features/setup/pages/setup/setup').then((m) => m.Setup),
    title: 'Chronicle – new game',
  },
  {
    path: 'play',
    loadComponent: () => import('./features/storybook/pages/play/play').then((m) => m.Play),
    title: 'Chronicle – storybook',
  },
  {
    path: 'score',
    loadComponent: () => import('./features/scoring/pages/score/score').then((m) => m.Score),
    title: 'Chronicle – scoring',
  },
  {
    path: 'saves',
    loadComponent: () =>
      import('./features/saves/pages/saved-games/saved-games').then((m) => m.SavedGamesPage),
    resolve: { knownSaves },
    title: 'Chronicle – saved games',
  },
  {
    path: 'endings',
    loadComponent: () => import('./features/endings/pages/endings/endings').then((m) => m.Endings),
    title: 'Chronicle – endings',
  },
  {
    path: 'about',
    loadComponent: () => import('./features/info/pages/about/about').then((m) => m.About),
    title: 'Chronicle – about',
  },
  {
    path: 'whats-new',
    loadComponent: () =>
      import('./features/info/pages/whats-new/whats-new').then((m) => m.WhatsNew),
    title: "Chronicle – what's new",
  },
  {
    path: 'help',
    loadComponent: () => import('./features/info/pages/help/help').then((m) => m.Help),
    title: 'Chronicle – help',
  },
  {
    path: 'rules',
    loadComponent: () => import('./features/info/pages/rules/rules').then((m) => m.Rules),
    title: 'Chronicle – rules',
  },
  // Development only: compare voices and versions on each scenario's introduction.
  ...(isDevMode()
    ? [
        {
          path: 'voices',
          loadComponent: () => import('./features/dev/pages/voices/voices').then((m) => m.Voices),
          title: 'Chronicle – voice test',
        },
      ]
    : []),
  { path: '**', redirectTo: '' },
];
