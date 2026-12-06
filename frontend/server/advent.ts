import entries from '../content/advent.json' with { type: 'json' };
import type { AdventEntry } from '../src/pages/AdventPage/types.js';

type SourceEntry = Omit<AdventEntry, 'status'> & { status: string };

// Draft content stays on the server, including after its calendar date.
// The calendar page gets only this filtered list, baked in at build time.
export const isDayOpen = (date: string) =>
  publicEntries().find((entry) => entry.date === date)?.status === 'published';

export function publicEntries(source: SourceEntry[] = entries): AdventEntry[] {
  return source.map((entry) => {
    const title = entry.title?.trim() ?? '';
    const description = entry.description?.trim() ?? '';
    if (
      !['published', 'finished'].includes(entry.status) ||
      !title ||
      !description
    ) {
      return { date: entry.date, status: 'coming' };
    }
    const link = /^(https?:\/\/|\/(?!\/))/.test(entry.link ?? '')
      ? entry.link
      : undefined;
    return {
      date: entry.date,
      status: entry.status as 'published' | 'finished',
      title: entry.title,
      description: entry.description,
      ...(entry.status === 'published' && link
        ? { link, linkLabel: entry.linkLabel || 'Delta her' }
        : {}),
    };
  });
}
