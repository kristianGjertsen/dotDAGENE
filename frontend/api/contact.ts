import { Resend } from 'resend';
import { contactLimits } from '../src/lib/contactLimits.js';

export type ContactRequest = {
  method?: string;
  headers?: Record<string, string | string[] | undefined>;
  body?: unknown;
  [Symbol.asyncIterator]?: () => AsyncIterator<Buffer | string>;
};

export type ContactResponse = {
  status: (code: number) => ContactResponse;
  json: (body: unknown) => ContactResponse;
  end: () => ContactResponse;
};

type ContactPayload = Record<keyof typeof contactLimits, string>;

type EmailPayload = {
  from: string;
  to: string[];
  subject: string;
  text: string;
  replyTo?: string;
};

export type EmailClient = {
  send: (payload: EmailPayload) => Promise<unknown>;
};

async function readBody(req: ContactRequest) {
  if (req.body) {
    return typeof req.body === 'string' ? JSON.parse(req.body) : req.body;
  }

  if (!req[Symbol.asyncIterator]) {
    return {};
  }

  const chunks: Buffer[] = [];
  const stream = req as AsyncIterable<Buffer | string>;
  for await (const chunk of stream) {
    chunks.push(Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk));
  }

  const raw = Buffer.concat(chunks).toString('utf8');
  return raw ? JSON.parse(raw) : {};
}

const RATE_LIMIT = 5;
const RATE_WINDOW_MS = 10 * 60 * 1000;

/**
 * Begrenser innsendinger per IP-adresse. Tellingen ligger i minnet til hver
 * serverinstans, så den bremser spam, men er ingen absolutt grense.
 */
function createRateLimiter() {
  const submissions = new Map<string, number[]>();

  return (ip: string) => {
    const now = Date.now();
    for (const [key, times] of submissions) {
      const recent = times.filter((time) => now - time < RATE_WINDOW_MS);
      if (recent.length) submissions.set(key, recent);
      else submissions.delete(key);
    }

    const times = submissions.get(ip) ?? [];
    if (times.length >= RATE_LIMIT) return false;
    submissions.set(ip, [...times, now]);
    return true;
  };
}

/** Vercel setter disse selv, så avsenderen kan ikke forfalske dem. */
function getClientIp({ headers }: ContactRequest) {
  const value = headers?.['x-real-ip'] ?? headers?.['x-forwarded-for'];
  return (Array.isArray(value) ? value[0] : value)?.split(',')[0].trim();
}

function parsePayload(
  body: unknown,
): { payload: ContactPayload } | { error: string } {
  const input = (body && typeof body === 'object' ? body : {}) as Record<
    string,
    unknown
  >;

  // Feltet er skjult for mennesker, så bare roboter fyller det ut.
  if (input.ekstra_info) return { error: 'Innsendingen ble avvist' };

  const text = (key: keyof ContactPayload) => {
    const value = input[key];
    return typeof value === 'string' ? value.trim() : '';
  };
  const singleLine = (key: keyof ContactPayload) =>
    text(key).replace(/\s+/g, ' ');

  const payload: ContactPayload = {
    bedriftsnavn: singleLine('bedriftsnavn'),
    kontaktperson: singleLine('kontaktperson'),
    stilling: singleLine('stilling'),
    epost: text('epost'),
    melding: text('melding'),
  };
  const { bedriftsnavn, kontaktperson, stilling, epost } = payload;

  if (!bedriftsnavn || !kontaktperson || !stilling || !epost) {
    return { error: 'Mangler felt' };
  }

  const keys = Object.keys(contactLimits) as (keyof ContactPayload)[];
  if (keys.some((key) => payload[key].length > contactLimits[key])) {
    return { error: 'Et av feltene er for langt' };
  }

  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(epost)) {
    return { error: 'Ugyldig e-post' };
  }

  // Disse gjentas i kvitteringen, som går til en adresse vi ikke har bekreftet.
  if (/:\/\/|www\./i.test(`${bedriftsnavn} ${kontaktperson}`)) {
    return { error: 'Navn kan ikke inneholde lenker' };
  }

  return { payload };
}

function buildEmails({
  bedriftsnavn,
  kontaktperson,
  stilling,
  epost,
  melding,
}: ContactPayload) {
  return [
    {
      from: 'dotDAGENE <kontakt@dotdagene.no>',
      to: ['kontakt@dotdagene.no'],
      subject: `Henvendelse fra ${bedriftsnavn}`,
      text: `
Bedriftsnavn: ${bedriftsnavn}
Kontaktperson: ${kontaktperson}
Stilling: ${stilling}
E-post: ${epost}

Melding:
${melding || '(tom)'}
`.trim(),
      replyTo: epost,
    },
    {
      from: 'dotDAGENE <kontakt@dotdagene.no>',
      // Meldingen gjentas ikke her. Ellers kunne skjemaet brukes til å sende
      // egen tekst til fremmede.
      to: [epost],
      subject: 'Vi har mottatt henvendelsen din',
      text: `
Hei ${kontaktperson},

Takk for henvendelsen om ${bedriftsnavn}. Vi tar kontakt så snart vi kan.


Hilsen dotDAGENE
`.trim(),
    },
  ];
}

export function createResendClient(
  apiKey = process.env.RESEND_API_KEY,
): EmailClient {
  const resend = new Resend(apiKey);

  return {
    async send(payload) {
      const { data, error } = await resend.emails.send(payload);
      if (error) {
        throw new Error(`Resend: ${error.message}`);
      }
      return data;
    },
  };
}

export function createContactHandler(
  emailClient: EmailClient = createResendClient(),
) {
  const isAllowed = createRateLimiter();

  return async function handler(req: ContactRequest, res: ContactResponse) {
    try {
      if (req.method !== 'POST') return res.status(405).end();

      let body: unknown;
      try {
        body = await readBody(req);
      } catch {
        return res.status(400).json({ error: 'Ugyldig JSON' });
      }

      const result = parsePayload(body);
      if ('error' in result) {
        return res.status(400).json({ error: result.error });
      }

      const ip = getClientIp(req);
      if (ip && !isAllowed(ip)) {
        return res
          .status(429)
          .json({ error: 'For mange henvendelser. Prøv igjen om ti minutter' });
      }

      const emails = buildEmails(result.payload);

      await emailClient.send(emails[0]);

      // Henvendelsen er levert. En feil i kvitteringen skal ikke få avsender til
      // å tro at den ikke kom fram.
      try {
        await emailClient.send(emails[1]);
      } catch (err) {
        console.error('contact-api: kvittering kunne ikke sendes:', err);
      }

      return res.status(200).json({ ok: true });
    } catch (err) {
      console.error('contact-api error:', err);
      return res.status(500).json({ error: 'Internal error' });
    }
  };
}

// Gjenbrukes mellom kall, slik at tellingen av innsendinger huskes.
let defaultHandler: ReturnType<typeof createContactHandler> | undefined;

export default async function handler(
  req: ContactRequest,
  res: ContactResponse,
) {
  defaultHandler ??= createContactHandler();
  return defaultHandler(req, res);
}
