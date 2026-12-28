import { TestBed } from '@angular/core/testing';
import { Router, type ActivatedRouteSnapshot, type RouterStateSnapshot } from '@angular/router';
import { describe, expect, it, vi } from 'vitest';
import { SavedGames } from '../../../core/services/saved-games';
import { knownSaves } from './known-saves';

function resolve(navigated: boolean, list: () => Promise<unknown>) {
  TestBed.configureTestingModule({
    providers: [
      { provide: Router, useValue: { navigated } },
      { provide: SavedGames, useValue: { list } },
    ],
  });
  return TestBed.runInInjectionContext(() =>
    knownSaves({} as ActivatedRouteSnapshot, {} as RouterStateSnapshot),
  );
}

describe('knownSaves', () => {
  it('does not hold up the start of the app', () => {
    const list = vi.fn();
    expect(resolve(false, list)).toBeUndefined();
    expect(list).not.toHaveBeenCalled();
  });

  it('reads the saved games when coming from another page', async () => {
    expect(await resolve(true, async () => ['a game'])).toEqual(['a game']);
  });

  it('still opens the menu when they cannot be read', async () => {
    expect(await resolve(true, () => Promise.reject(new Error('blocked')))).toBeUndefined();
  });
});
