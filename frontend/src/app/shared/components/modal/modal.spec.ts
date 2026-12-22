import { TestBed } from '@angular/core/testing';
import { Modal } from './modal';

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
    dialog.dispatchEvent(new MouseEvent(type, { clientX: x, clientY: 150, bubbles: true }));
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

  it('stays open when it needs an answer', async () => {
    const m = await open(false);
    m.press(50);
    m.release(50);
    expect(m.closed()).toBe(0);
  });
});
