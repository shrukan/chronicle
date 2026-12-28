import type { Out } from '@chronicle/engine';

type Block = Extract<Out, { t: 'block' }>;
type Link = Extract<Out, { t: 'link' }>;
export interface Panel {
  t: 'panel';
  title: Block;
  details: Block;
  /** The single, still open link: the whole panel is it. */
  action: Link | undefined;
  /** Every link already followed. */
  done: boolean;
}

function links(out: Out[]): Link[] {
  return out.flatMap((o) =>
    o.t === 'link' ? [o] : o.t === 'group' || o.t === 'block' ? links(o.children) : [],
  );
}

/**
 * Hub pages list their actions as a heading block followed by a details block: each pair
 * becomes one panel.
 */
export function panels(out: Out[]): (Out | Panel)[] {
  const result: (Out | Panel)[] = [];
  for (let k = 0; k < out.length; k++) {
    const title = out[k]!;
    let next = k + 1;
    while (out[next]?.t === 'br') next++;
    const details = out[next];
    if (
      title.t === 'block' &&
      title.style === 'hubTitle' &&
      details?.t === 'block' &&
      details.style === 'hubDetails'
    ) {
      const all = links(details.children);
      result.push({
        t: 'panel',
        title,
        details,
        action: all.length === 1 && !all[0]!.disabled ? all[0] : undefined,
        done: all.length > 0 && all.every((l) => l.disabled),
      });
      k = next;
    } else result.push(title);
  }
  return result;
}

/** What of a page can hold links of its own: all but the panels that are a button as a whole. */
export function linkable(out: Out[]): Out[] {
  return panels(out).flatMap((o) => (o.t !== 'panel' ? [o] : o.action ? [] : [o.title, o.details]));
}
