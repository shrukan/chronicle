import { Injectable } from '@angular/core';

/** How long after a change of what is on screen a tap counts as the second half of a double tap. */
const TAP_GUARD_MS = 350;

/**
 * Keeps a double tap (or Enter pressed twice) from also answering what the first tap brought up,
 * unseen: the next page's first link, or a window's button – the hand-over's would show a
 * secret page to the wrong player. One clock for the pages and the windows over them.
 */
@Injectable({ providedIn: 'root' })
export class TapGuard {
  private changed = -Infinity;

  /** Something new came on screen: a page, a window, or the page behind a closed window. */
  restart(): void {
    this.changed = performance.now();
  }

  /** Whether a tap comes too soon to be meant for what is on screen now. */
  tooSoon(): boolean {
    return performance.now() - this.changed < TAP_GUARD_MS;
  }
}
