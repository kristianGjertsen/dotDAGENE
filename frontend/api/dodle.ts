import { BlobNotFoundError, head, put } from '@vercel/blob';
import { createHmac } from 'node:crypto';
import { publicEntries } from '../server/advent.js';
import { encrypt, playDodle, type Completion } from '../server/dodle.js';

export interface DotillionCompletion {
  id: string;
  name: string;
  mobile: string;
  score: number;
  challenge: 'dotillion-2026-11-29';
  completed: true;
  completedAt: string;
}

export class DuplicateParticipationError extends Error {}

export function dotillionSubmissionPath(mobile: string, secret: string) {
  const key = createHmac('sha256', secret)
    .update(`dotillion-2026-11-29:${mobile}`)
    .digest('hex');
  return `dotillion/submissions/${key}.json`;
}

export async function hasDotillionParticipation(
  mobile: string,
  config = {
    token: process.env.BLOB_READ_WRITE_TOKEN,
    secret: process.env.DODLE_SECRET || process.env.BLOB_READ_WRITE_TOKEN,
  },
  lookup = head,
): Promise<boolean> {
  if (!config.token || !config.secret)
    throw new Error('Missing storage configuration');
  try {
    await lookup(dotillionSubmissionPath(mobile, config.secret), {
      token: config.token,
    });
    return true;
  } catch (error) {
    if (error instanceof BlobNotFoundError) return false;
    throw error;
  }
}

export async function saveCompletion(
  result: Completion | DotillionCompletion,
  config = {
    token: process.env.BLOB_READ_WRITE_TOKEN,
    secret: process.env.DODLE_SECRET || process.env.BLOB_READ_WRITE_TOKEN,
    access: process.env.DODLE_BLOB_ACCESS,
  },
  storage = { put, head },
) {
  const secret = config.secret;
  const access = config.access === 'public' ? 'public' : 'private';
  if (!config.token || !secret)
    throw new Error('Missing Dodle storage configuration');
  // Dotillion accepts only the first result for each normalized mobile number.
  const data =
    access === 'public'
      ? { encrypted: encrypt(result, secret), version: 1 }
      : result;
  const game =
    result.challenge === 'dotillion-2026-11-29' ? 'dotillion' : 'dodle';
  const path =
    game === 'dotillion'
      ? dotillionSubmissionPath(result.mobile, secret)
      : `${game}/submissions/${result.id}.json`;
  try {
    await storage.put(path, JSON.stringify(data), {
      access,
      token: config.token,
      addRandomSuffix: false,
      allowOverwrite: game !== 'dotillion',
      contentType: 'application/json',
    });
  } catch (error) {
    if (game === 'dotillion') {
      const existing = await storage
        .head(path, { token: config.token })
        .catch(() => null);
      if (existing)
        throw new DuplicateParticipationError(
          'Dette mobilnummeret har allerede deltatt. Det første resultatet er beholdt.',
        );
    }
    throw error;
  }
  console.info(`[${game}] Resultat lagret i Blob:`, path);
}

type Response = {
  setHeader(name: string, value: string): void;
  status(code: number): Response;
  json(body: unknown): unknown;
};
export default async function handler(
  req: { method?: string; body?: unknown },
  res: Response,
) {
  res.setHeader('Cache-Control', 'no-store');
  if (req.method !== 'POST') {
    res.setHeader('Allow', 'POST');
    return res.status(405).json({ error: 'Bruk POST.' });
  }
  if (
    publicEntries().find((entry) => entry.date === '2026-12-09')?.status !==
    'published'
  )
    return res.status(403).json({ error: 'Denne luken er ikke åpen.' });
  const secret = process.env.DODLE_SECRET || process.env.BLOB_READ_WRITE_TOKEN;
  if (!secret || !process.env.BLOB_READ_WRITE_TOKEN)
    return res
      .status(503)
      .json({ error: 'Spillet er ikke klart ennå. Prøv igjen senere.' });
  try {
    const result = await playDodle(req.body, { secret, save: saveCompletion });
    return res.status(result.code).json(result.body);
  } catch (error) {
    console.error(
      '[Dodle] Blob-lagring feilet:',
      error instanceof Error ? error.name : 'Unknown error',
    );
    return res
      .status(503)
      .json({ error: 'Kunne ikke lagre resultatet. Prøv igjen.' });
  }
}
