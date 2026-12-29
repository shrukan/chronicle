import type { Out } from '@chronicle/engine';
import type { TextOut } from '../../../core/utils/story-output';

/**
 * A listed box's lines, each with the texts it is made of: the story puts many sentences together
 * from pieces ("Turn to page", "**12**", "of the Village Chronicle."), and only a line break ends one.
 */
export function boxLines(out: Out[]): TextOut[][] {
  const lines: TextOut[][] = [[]];
  for (const o of out) {
    if (o.t === 'br') lines.push([]);
    else if (o.t === 'text') lines.at(-1)!.push(o);
  }
  return lines.filter((line) => line.length);
}
