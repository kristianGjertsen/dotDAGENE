import {
  DuplicateParticipationError,
  saveCompletion,
  hasDotillionParticipation,
  type DotillionCompletion,
} from './dodle.js';
import { publicEntries } from '../server/advent.js';
import { validateParticipant } from '../src/pages/AdventPage/days/2026-11-29/dotillionGame.js';

interface ApiResponse {
  setHeader(name: string, value: string): void;
  status(code: number): ApiResponse;
  json(body: unknown): unknown;
}

const isDotillionOpen = () =>
  publicEntries().find((entry) => entry.date === '2026-11-29')?.status ===
  'published';

export function createDotillionHandler(
  save: (result: DotillionCompletion) => Promise<void> = saveCompletion,
  check: (mobile: string) => Promise<boolean> = hasDotillionParticipation,
  isOpen: () => boolean = () => true,
) {
  return async (req: { method?: string; body?: unknown }, res: ApiResponse) => {
    res.setHeader('Cache-Control', 'no-store');
    if (req.method !== 'POST') {
      res.setHeader('Allow', 'POST');
      return res.status(405).json({ error: 'Bruk POST.' });
    }
    let body = req.body;
    if (typeof body === 'string') {
      try {
        body = JSON.parse(body);
      } catch {
        return res.status(400).json({ error: 'Ugyldig JSON.' });
      }
    }
    const input = (body && typeof body === 'object' ? body : {}) as Record<
      string,
      unknown
    >;
    if (input.action === 'status') {
      const participant =
        typeof input.mobile === 'string'
          ? validateParticipant('Status', input.mobile)
          : null;
      if (!participant)
        return res.status(400).json({ error: 'Ugyldig mobilnummer.' });
      try {
        return res
          .status(200)
          .json({ participated: await check(participant.mobile) });
      } catch {
        return res
          .status(503)
          .json({
            error: 'Kunne ikke sjekke tidligere deltakelse. Prøv igjen.',
          });
      }
    }
    if (!isOpen())
      return res.status(403).json({ error: 'Denne luken er avsluttet.' });
    const participant =
      typeof input.name === 'string' && typeof input.mobile === 'string'
        ? validateParticipant(input.name, input.mobile)
        : null;
    if (
      !participant ||
      typeof input.id !== 'string' ||
      !/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(
        input.id,
      ) ||
      typeof input.score !== 'number' ||
      !Number.isFinite(input.score) ||
      input.score < 0
    ) {
      return res
        .status(400)
        .json({ error: 'Ugyldig navn, mobilnummer eller poengsum.' });
    }
    try {
      await save({
        id: input.id,
        ...participant,
        score: input.score,
        challenge: 'dotillion-2026-11-29',
        completed: true,
        completedAt: new Date().toISOString(),
      });
      return res.status(200).json({ saved: true });
    } catch (error) {
      if (error instanceof DuplicateParticipationError) {
        return res
          .status(409)
          .json({ code: 'ALREADY_PARTICIPATED', error: error.message });
      }
      return res.status(503).json({
        error: 'Resultatet ble ikke lagret. Kunne ikke kontakte serveren.',
      });
    }
  };
}

export default createDotillionHandler(
  saveCompletion,
  hasDotillionParticipation,
  isDotillionOpen,
);
