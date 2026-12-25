import type { Stand } from '../../../components/Elements/StandMap';

const STAND_COUNT = 12;

// Bytt ut «Kommer snart» med bedriftsnavn etter hvert som standene fylles.
export const stands: Record<string, Stand> = Object.fromEntries(
  Array.from({ length: STAND_COUNT }, (_, index) => [
    `stand-${index + 1}`,
    { label: String(index + 1), company: 'Kommer snart' },
  ]),
);
