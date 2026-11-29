export class AlreadyParticipatedError extends Error {}

export async function submitDotillionResult(result: {
  id: string;
  name: string;
  mobile: string;
  score: number;
}): Promise<void> {
  const response = await fetch('/api/dotillion', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(result),
    signal: AbortSignal.timeout(15_000),
  });
  const body: unknown = await response.json().catch(() => null);
  if (
    response.status === 409 &&
    body &&
    typeof body === 'object' &&
    'code' in body &&
    body.code === 'ALREADY_PARTICIPATED'
  ) {
    throw new AlreadyParticipatedError(
      'Dette mobilnummeret har allerede deltatt. Det første resultatet er beholdt.',
    );
  }
  if (
    !response.ok ||
    !body ||
    typeof body !== 'object' ||
    !('saved' in body) ||
    body.saved !== true
  ) {
    throw new Error(
      'Resultatet ble ikke lagret. Kunne ikke kontakte serveren.',
    );
  }
}

export async function checkDotillionParticipation(
  mobile: string,
  signal: AbortSignal,
): Promise<boolean> {
  const response = await fetch('/api/dotillion', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ action: 'status', mobile }),
    signal: AbortSignal.any([signal, AbortSignal.timeout(10_000)]),
  });
  const body: unknown = await response.json();
  if (
    !response.ok ||
    !body ||
    typeof body !== 'object' ||
    !('participated' in body) ||
    typeof body.participated !== 'boolean'
  ) {
    throw new Error('Kunne ikke sjekke tidligere deltakelse. Prøv igjen.');
  }
  return body.participated;
}
