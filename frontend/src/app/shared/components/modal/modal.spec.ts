import { TestBed } from '@angular/core/testing';
import { Modal } from './modal';
import { ModalStack } from './modal-stack';

async function open(dismissable: boolean) {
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

  it('stays open when it needs an answer', async () => {
    const m = await open(false);
    m.press(50);
    m.release(50);
    expect(m.closed()).toBe(0);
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
