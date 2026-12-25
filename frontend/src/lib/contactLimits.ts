/** Maks antall tegn per felt. Brukes av både skjemaet og API-et. */
export const contactLimits = {
  bedriftsnavn: 120,
  kontaktperson: 100,
  stilling: 100,
  epost: 254,
  melding: 4000,
} as const;
