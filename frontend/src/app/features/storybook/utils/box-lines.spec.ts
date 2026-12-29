import type { Out } from '@chronicle/engine';
import { boxLines } from './box-lines';

const text = (key: string): Out => ({ t: 'text', key, kind: 'instruction', args: [] });
const br: Out = { t: 'br' };

describe('boxLines', () => {
  it('keeps the pieces of a sentence together and ends a line at a break', () => {
    const out = [br, text('turn'), text('page'), br, br, text('place'), br];
    expect(boxLines(out).map((line) => line.map((t) => t.key))).toEqual([
      ['turn', 'page'],
      ['place'],
    ]);
    expect(boxLines([br])).toEqual([]);
  });
});
