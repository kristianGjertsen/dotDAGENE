import { hasJulefilmParticipation, saveCompletion } from './dodle.js';
import { isDayOpen } from '../server/advent.js';
import { playJulefilm } from '../server/julefilm.js';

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
  if (!isDayOpen('2026-12-13'))
    return res.status(403).json({ error: 'Denne luken er ikke åpen.' });
  // Samme nøkkel og Blob-lager som Dodle og dotillion.
  const secret = process.env.DODLE_SECRET || process.env.BLOB_READ_WRITE_TOKEN;
  if (!secret || !process.env.BLOB_READ_WRITE_TOKEN)
    return res
      .status(503)
      .json({ error: 'Konkurransen er ikke klar ennå. Prøv igjen senere.' });
  let body = req.body;
  if (typeof body === 'string') {
    try {
      body = JSON.parse(body);
    } catch {
      return res.status(400).json({ error: 'Ugyldig JSON.' });
    }
  }
  try {
    const result = await playJulefilm(body, {
      secret,
      save: saveCompletion,
      hasParticipated: hasJulefilmParticipation,
    });
    return res.status(result.code).json(result.body);
  } catch (error) {
    console.error(
      '[julefilm] Forespørsel feilet:',
      error instanceof Error ? error.name : 'Unknown error',
    );
    return res
      .status(503)
      .json({ error: 'Noe gikk galt. Prøv igjen om litt.' });
  }
}
