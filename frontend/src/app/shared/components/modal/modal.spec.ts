import { TestBed } from '@angular/core/testing';
import { vi } from 'vitest';
import { TapGuard } from '../../../core/services/tap-guard';
import { Modal } from './modal';
import { ModalStack } from './modal-stack';

/** Opens a dialog; `rested`: long enough ago that a tap is meant for it. */
async function open(dismissable: boolean, rested = true) {
  // jsdom has no modal dialogs.
  const proto = HTMLDialogElement.prototype;
  if (!('showModal' in proto))
    Object.assign(proto, {
      showModal(this: HTMLDialogElement) {
        this.open = true;
      },
      close(this: HTMLDialogElement) {
        this.open = false;
      },
    });
  const fixture = TestBed.createComponent(Modal);
  fixture.componentRef.setInput('dismissable', dismissable);
  let closed = 0;
  fixture.componentInstance.closed.subscribe(() => closed++);
  await fixture.whenStable();
  const guard = TestBed.inject(TapGuard);
  const tooSoon = vi.spyOn(guard, 'tooSoon');
  if (rested) tooSoon.mockReturnValue(false);
  const dialog = (fixture.nativeElement as HTMLElement).querySelector('dialog')!;
  dialog.getBoundingClientRect = () => new DOMRect(100, 100, 200, 200);
  const at = (type: string, x: number) =>
    dialog.dispatchEvent(
      new MouseEvent(type, { clientX: x, clientY: 150, bubbles: true, cancelable: true }),
    );
  return {
    press: (x: number) => at('pointerdown', x),
    release: (x: number) => at('click', x),
    closed: () => closed,
    guard,
    rest: () => tooSoon.mockReturnValue(false),
    /** Adds a drop-down list; what it returns decides whether the list is open. */
    addList: () => vi.spyOn(dialog.appendChild(document.createElement('select')), 'matches'),
    /** Clicks a button in the dialog; whether the click arrived. */
    clickButton: () => {
      const button = dialog.querySelector('button')!;
      let clicked = false;
      button.addEventListener('click', () => (clicked = true), { once: true });
      button.click();
      return clicked;
    },
    close: async () => {
      fixture.componentRef.setInput('open', false);
      await fixture.whenStable();
    },
  };
}

describe('Modal', () => {
  it('closes with a tap outside', async () => {
    const m = await open(true);
    m.press(50);
    m.release(50);
    expect(m.closed()).toBe(1);
  });

  it('stays open for a tap on its frame, or a drag that ends outside', async () => {
    const m = await open(true);
    m.press(105);
    m.release(105);
    m.press(150);
    m.release(50);
    expect(m.closed()).toBe(0);
  });

  it('lets presses inside through, so that drop-down lists open', async () => {
    const m = await open(true);
    // `dispatchEvent` returns false for a cancelled event.
    expect(m.press(150)).toBe(true);
  });

  it('closes only an open drop-down list with the first tap outside', async () => {
    vi.stubGlobal('CSS', { supports: () => true });
    const m = await open(true);
    const matches = m.addList();
    matches.mockReturnValue(true);
    m.press(50);
    matches.mockReturnValue(false); // the browser closes the list
    m.release(50);
    expect(m.closed()).toBe(0);
    m.press(50);
    m.release(50);
    expect(m.closed()).toBe(1);
    vi.unstubAllGlobals();
  });

  it('stays open when it needs an answer', async () => {
    const m = await open(false);
    m.press(50);
    m.release(50);
    expect(m.closed()).toBe(0);
  });

  it('ignores the second half of the double tap that opened it', async () => {
    const m = await open(false, false);
    expect(m.clickButton()).toBe(false);
    m.rest();
    expect(m.clickButton()).toBe(true);
  });

  it('protects the page behind it when it closes', async () => {
    const m = await open(false);
    const restart = vi.spyOn(m.guard, 'restart');
    await m.close();
    expect(restart).toHaveBeenCalledOnce();
  });
});

describe('ModalStack', () => {
  it('shows a dialog opened in front at once, then the one it covered', () => {
    const stack = TestBed.inject(ModalStack);
    const [round, next, rules] = [1, 2, 3].map(() => ({ back: () => true }));
    stack.request(round!);
    stack.request(next!);
    expect(stack.active()).toBe(round);
    stack.request(rules!, true);
    expect(stack.active()).toBe(rules);
    stack.release(rules!);
    expect(stack.active()).toBe(round);
    stack.release(round!);
    expect(stack.active()).toBe(next);
  });
});
