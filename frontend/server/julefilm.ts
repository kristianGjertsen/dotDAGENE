import {
  createCipheriv,
  createDecipheriv,
  createHash,
  randomBytes,
  randomInt,
  randomUUID,
} from 'node:crypto';
import { existsSync, readFileSync, readdirSync, statSync } from 'node:fs';
import { basename, extname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { DuplicateParticipationError } from './dodle.js';
import config from '../content/julefilm/filmer.json' with { type: 'json' };

// Julefilm-konkurransen 13. desember, i to deler:
// Del 1: faste runder med fire filmer. Én trekkes tilfeldig og vises som
// fargepalett, og de fire filmene i runden er svaralternativene.
// Del 2: velg ett av ti tidspunkter, se bildet derfra og gjett filmen.
// Fasiten blir på serveren: nettleseren får bare bildet (uten filnavn) og
// svaralternativene, og alt spilleren har svart ligger i et kryptert token.

export const CHALLENGE_ID = 'julefilm-2026-12-13';
const GRACE_MS = 3000; // slingringsmonn for nettverk og lasting av bildet
const TOKEN_TTL_MS = 2 * 60 * 60 * 1000;
// Filmmappene finnes relativt til denne filen, ikke bare til process.cwd(): på
// Vercel er arbeidsmappen ikke frontend/, og da fant serveren ingen bilder.
const filmRootCandidates = () => {
  const candidates: string[] = [];
  try {
    candidates.push(
      fileURLToPath(new URL('../content/julefilm/filmer', import.meta.url)),
    );
  } catch {
    // import.meta.url finnes ikke i alle kjøremiljøer.
  }
  candidates.push(
    join(process.cwd(), 'content', 'julefilm', 'filmer'),
    join(process.cwd(), 'frontend', 'content', 'julefilm', 'filmer'),
  );
  return candidates;
};
const FILM_ROOT = () => {
  const candidates = filmRootCandidates();
  return candidates.find((dir) => existsSync(dir)) ?? candidates[0];
};

export interface JulefilmConfig {
  sekunderPerSporsmal: number;
  runderDel1: string[][]; // mappenavn, fire filmer per runde
  filmerDel2: number;
  tidspunkterPerFilm: number;
  riktigeForTrekning: number;
  svaralternativer: number;
  filmer: { tittel: string; mappe: string }[];
  ekstraFilmer: string[];
}

// En film slik den ligger på disk.
export interface CatalogFilm {
  title: string;
  folder: string;
  palette?: string; // filsti til palett.png (del 1)
  stills: Record<number, string>; // minutt -> filsti (del 2)
  unnamed?: boolean; // tittelen er ikke fylt inn ennå
}

interface Round {
  part: 1 | 2;
  film: string;
  options: string[];
  minutes?: number[]; // del 2: tidspunktene spilleren kan velge mellom
  minute?: number; // del 2: tidspunktet spilleren valgte
}

interface RoundResult {
  part: 1 | 2;
  film: string;
  minute?: number;
  answer: string | null;
  correct: boolean;
}

interface Game {
  id: string;
  name: string;
  mobile: string;
  rounds: Round[];
  index: number;
  startedAt: number;
  results: RoundResult[];
  expires: number;
}

// Det som lagres for spillere med nok riktige til trekningen. Samme felter som
// dotillion: bare navn, nummer og antall riktige, ikke svarene.
export interface JulefilmCompletion {
  id: string;
  name: string;
  mobile: string;
  score: number; // antall riktige av 6. Med i trekningen fra riktigeForTrekning (4).
  challenge: typeof CHALLENGE_ID;
  completed: true;
  completedAt: string;
}

export type Submission = {
  saved: boolean;
  preview: boolean;
  alreadySubmitted?: true;
};

type PlayOptions = {
  secret: string;
  save: (result: JulefilmCompletion) => Promise<void>;
  hasParticipated?: (mobile: string) => Promise<boolean>;
  preview?: boolean;
  config?: JulefilmConfig;
  catalog?: CatalogFilm[];
  now?: () => number;
  readImage?: (path: string) => string;
};

// ---------- Hjelpere ----------

const key = (secret: string) => createHash('sha256').update(secret).digest();

export function seal(value: unknown, secret: string): string {
  const iv = randomBytes(12);
  const cipher = createCipheriv('aes-256-gcm', key(secret), iv);
  const body = Buffer.concat([
    cipher.update(JSON.stringify(value), 'utf8'),
    cipher.final(),
  ]);
  return Buffer.concat([iv, cipher.getAuthTag(), body]).toString('base64url');
}

function open<T>(token: string, secret: string): T {
  const data = Buffer.from(token, 'base64url');
  const decipher = createDecipheriv(
    'aes-256-gcm',
    key(secret),
    data.subarray(0, 12),
  );
  decipher.setAuthTag(data.subarray(12, 28));
  return JSON.parse(
    Buffer.concat([
      decipher.update(data.subarray(28)),
      decipher.final(),
    ]).toString('utf8'),
  );
}

function shuffle<T>(items: T[]): T[] {
  const copy = [...items];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = randomInt(i + 1);
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

const normalize = (s: string) => s.trim().toLocaleLowerCase('nb-NO');

// Norske mobilnummer: 8 siffer som starter på 4 eller 9, med eller uten +47.
export function normalizeMobile(input: unknown): string | null {
  if (typeof input !== 'string') return null;
  const digits = input.replace(/[\s.-]/g, '').replace(/^(\+47|0047)/, '');
  return /^[49]\d{7}$/.test(digits) ? `+47${digits}` : null;
}

export function normalizeName(input: unknown): string | null {
  if (typeof input !== 'string') return null;
  const name = input.trim().replace(/\s+/g, ' ');
  return name && name.length <= 80 && !/[\p{Cc}<>]/u.test(name) ? name : null;
}

const MIME: Record<string, string> = {
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
};

// Bildene endres ikke mens serveren kjører, så de leses fra disk bare én gang.
const imageCache = new Map<string, string>();

export function readImageFile(path: string): string {
  const cached = imageCache.get(path);
  if (cached) return cached;
  const mime = MIME[extname(path).toLowerCase()];
  if (!mime) throw new Error(`Ukjent bildeformat: ${path}`);
  const dataUrl = `data:${mime};base64,${readFileSync(path).toString('base64')}`;
  imageCache.set(path, dataUrl);
  return dataUrl;
}

// ---------- Filmkatalogen ----------

// Vercel-svar kan være maks 4,5 MB, og base64 gjør bildet en tredel større.
const MAX_IMAGE_BYTES = 3 * 1024 * 1024;

export const hasAllStills = (film: CatalogFilm, cfg: JulefilmConfig) =>
  Object.keys(film.stills).length >= cfg.tidspunkterPerFilm;

// Leser content/julefilm/filmer/<mappe>/: palett.* og <minutt>.* (12.jpg ...)
export function loadCatalog(cfg: JulefilmConfig, root = FILM_ROOT()) {
  const problems: string[] = [];

  const films = cfg.filmer.map(({ tittel, mappe }): CatalogFilm => {
    const folder = basename(mappe);
    const dir = join(root, folder);
    const named = !!tittel.trim();
    const film: CatalogFilm = {
      title: named ? tittel.trim() : `Uten navn (${folder})`,
      folder,
      stills: {},
      ...(named ? {} : { unnamed: true }),
    };
    for (const file of existsSync(dir) ? readdirSync(dir) : []) {
      if (!MIME[extname(file).toLowerCase()]) continue;
      const path = join(dir, file);
      const stem = basename(file, extname(file)).toLowerCase();
      if (stem === 'palett' || stem === 'palette') film.palette = path;
      else if (/^\d{1,3}$/.test(stem)) film.stills[Number(stem)] = path;
      else {
        problems.push(
          `${tittel}: ${file} brukes ikke. Filnavnet må være palett eller et minutt, f.eks. 12.jpg.`,
        );
        continue;
      }
      if (statSync(path).size > MAX_IMAGE_BYTES)
        problems.push(`${tittel}: ${file} er for stor (maks 3 MB).`);
    }
    const count = Object.keys(film.stills).length;
    if (count > 0 && !hasAllStills(film, cfg))
      problems.push(
        `${tittel}: har ${count} av ${cfg.tidspunkterPerFilm} stillbilder i filmer/${folder}/.`,
      );
    return film;
  });

  cfg.runderDel1.forEach((folders, i) => {
    if (folders.length !== 4)
      problems.push(`Runde ${i + 1} har ${folders.length} filmer, skal ha 4.`);
    for (const folder of folders) {
      const film = films.find((f) => f.folder === folder);
      if (!film) {
        problems.push(`Runde ${i + 1}: ${folder} står ikke under "filmer".`);
        continue;
      }
      if (film.unnamed)
        problems.push(
          `Runde ${i + 1}: ${folder} mangler tittel i filmer.json.`,
        );
      if (!film.palette)
        problems.push(`Runde ${i + 1}: ${folder} mangler palett.`);
    }
  });
  const withStills = films.filter(
    (f) => !f.unnamed && hasAllStills(f, cfg),
  ).length;
  if (withStills < cfg.filmerDel2)
    problems.push(
      `Del 2: ${withStills} av ${cfg.filmerDel2} filmer har ${cfg.tidspunkterPerFilm} stillbilder.`,
    );

  return { films, problems };
}

export function isReady(films: CatalogFilm[], cfg: JulefilmConfig) {
  const ready = (folder: string) =>
    films.some((f) => f.folder === folder && f.palette && !f.unnamed);
  return (
    cfg.runderDel1.length > 0 &&
    cfg.runderDel1.every((round) => round.length > 0 && round.every(ready)) &&
    films.filter((f) => !f.unnamed && hasAllStills(f, cfg)).length >=
      cfg.filmerDel2
  );
}

// Lokal test: plassholder for et bilde som ikke er lagt inn ennå.
const placeholder = (file: string) =>
  `data:image/svg+xml;base64,${Buffer.from(
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1600 900"><rect width="1600" height="900" fill="#222"/><g font-family="sans-serif" text-anchor="middle"><text x="800" y="430" font-size="64" fill="#fff">Bilde mangler</text><text x="800" y="520" font-size="40" fill="#bbb">${file}</text></g></svg>`,
  ).toString('base64')}`;

const PLACEHOLDER_MINUTES = [5, 10, 20, 30, 40, 50, 60, 70, 80, 90];

// ---------- Spillet ----------

// Del 1: én tilfeldig film fra hver faste runde. Del 2: tilfeldige filmer, helst
// noen som ikke ble vist i del 1, og aldri samme film to ganger.
// I lokal test brukes også filmer som mangler bilder.
function pickRounds(
  cfg: JulefilmConfig,
  films: CatalogFilm[],
  preview: boolean,
): Round[] {
  const allTitles = [
    ...new Map(
      [
        ...cfg.filmer.map((f) => f.tittel).filter((t) => t.trim()),
        ...cfg.ekstraFilmer,
      ].map((t) => [normalize(t), t]),
    ).values(),
  ];
  const optionsFor = (film: CatalogFilm) =>
    shuffle([
      film.title,
      ...shuffle(
        allTitles.filter((t) => normalize(t) !== normalize(film.title)),
      ).slice(0, cfg.svaralternativer - 1),
    ]);

  const groups = cfg.runderDel1.map((folders) =>
    folders.flatMap((folder) => films.find((f) => f.folder === folder) ?? []),
  );
  const part1 = groups.map((group) => group[randomInt(group.length)]);
  const candidates = shuffle(
    films.filter((f) => !f.unnamed && (preview || hasAllStills(f, cfg))),
  );
  const part2 = [
    ...candidates.filter((f) => !part1.includes(f)),
    ...candidates.filter((f) => part1.includes(f)),
  ]
    // Lokal test: vis filmene som har bilder før plassholderne.
    .sort((a, b) => Number(hasAllStills(b, cfg)) - Number(hasAllStills(a, cfg)))
    .slice(0, cfg.filmerDel2);

  return [
    ...part1.map(
      (film, i): Round => ({
        part: 1,
        film: film.title,
        options: shuffle(groups[i].map((f) => f.title)),
      }),
    ),
    ...shuffle(part2).map((film): Round => {
      const real = shuffle(Object.keys(film.stills).map(Number));
      const fill = PLACEHOLDER_MINUTES.filter((m) => !real.includes(m));
      return {
        part: 2,
        film: film.title,
        options: optionsFor(film),
        minutes: [...real, ...(preview ? fill : [])]
          .slice(0, cfg.tidspunkterPerFilm)
          .sort((a, b) => a - b),
      };
    }),
  ];
}

// Del 2 starter med at spilleren velger tidspunkt. Klokka går først fra bildet
// vises.
const isChoosing = (round: Round) =>
  round.part === 2 && round.minute === undefined;

function view(
  game: Game,
  cfg: JulefilmConfig,
  films: CatalogFilm[],
  options: PlayOptions,
) {
  const round = game.rounds[game.index];
  const film = films.find((f) => f.title === round.film);
  if (!film) throw new Error('Filmen finnes ikke lenger i katalogen');
  const inPart = game.rounds.filter((r) => r.part === round.part);
  const common = {
    status: 'playing' as const,
    token: seal(game, options.secret),
    part: round.part,
    round: inPart.indexOf(round) + 1,
    total: inPart.length,
  };
  if (isChoosing(round))
    return { ...common, phase: 'choose' as const, minutes: round.minutes };

  const path = round.part === 1 ? film.palette : film.stills[round.minute!];
  if (!path && !options.preview) throw new Error('Bildet mangler');
  return {
    ...common,
    phase: 'guess' as const,
    seconds: cfg.sekunderPerSporsmal,
    image: path
      ? (options.readImage ?? readImageFile)(path)
      : placeholder(
          `${film.folder}/${round.part === 1 ? 'palett.png' : `${round.minute}.jpg`}`,
        ),
    options: round.options,
    ...(round.part === 2 ? { minute: round.minute } : {}),
  };
}

// Lagrer resultatet, men bare med nok riktige til trekningen (4 av 6). Som i
// Dodle kan spilleren prøve igjen til det lykkes, og bare den første
// godkjente runden per mobilnummer blir beholdt.
// Gir null hvis lagringen feilet, så spilleren kan prøve igjen.
async function submitResult(
  game: Game,
  cfg: JulefilmConfig,
  options: PlayOptions,
  completedAt: number,
): Promise<Submission | null> {
  const score = game.results.filter((r) => r.correct).length;
  if (score < cfg.riktigeForTrekning)
    return { saved: false, preview: !!options.preview };
  if (options.preview) return { saved: false, preview: true };
  try {
    await options.save({
      id: game.id,
      name: game.name,
      mobile: game.mobile,
      score,
      challenge: CHALLENGE_ID,
      completed: true,
      completedAt: new Date(completedAt).toISOString(),
    });
    return { saved: true, preview: false };
  } catch (error) {
    if (error instanceof DuplicateParticipationError)
      return { saved: false, preview: false, alreadySubmitted: true };
    console.error(
      '[julefilm] Lagring feilet:',
      error instanceof Error ? error.name : 'Unknown error',
    );
    return null;
  }
}

export async function playJulefilm(body: unknown, options: PlayOptions) {
  const cfg = options.config ?? (config as JulefilmConfig);
  const now = options.now ?? Date.now;
  const films = options.catalog ?? loadCatalog(cfg).films;

  if (!body || typeof body !== 'object')
    return { code: 400, body: { error: 'Ugyldig forespørsel.' } };
  const input = body as Record<string, unknown>;

  if (input.action === 'status') {
    const mobile = normalizeMobile(input.mobile);
    if (!mobile)
      return {
        code: 400,
        body: { error: 'Skriv inn et norsk mobilnummer med 8 siffer.' },
      };
    const participated =
      !options.preview && !!(await options.hasParticipated?.(mobile));
    return { code: 200, body: { participated } };
  }

  if (input.action === 'start') {
    const name = normalizeName(input.name);
    if (!name)
      return { code: 400, body: { error: 'Skriv inn et navn på 1–80 tegn.' } };
    const mobile = normalizeMobile(input.mobile);
    if (!mobile)
      return {
        code: 400,
        body: { error: 'Skriv inn et norsk mobilnummer med 8 siffer.' },
      };
    if (!options.preview && !isReady(films, cfg)) {
      // Vises i Vercel-loggen, så det er lett å se hva som mangler.
      console.error(
        '[julefilm] Ikke klar. Filmmappe:',
        FILM_ROOT(),
        loadCatalog(cfg).problems.slice(0, 5),
      );
      return {
        code: 503,
        body: { error: 'Konkurransen er ikke klar ennå. Prøv igjen senere.' },
      };
    }

    const game: Game = {
      id: randomUUID(),
      name,
      mobile,
      rounds: pickRounds(cfg, films, !!options.preview),
      index: 0,
      startedAt: now(),
      results: [],
      expires: now() + TOKEN_TTL_MS,
    };
    return {
      code: 200,
      body: view(game, cfg, films, options),
    };
  }

  if (!['answer', 'choose', 'complete'].includes(String(input.action)))
    return { code: 400, body: { error: 'Ukjent handling.' } };

  let game: Game;
  try {
    if (typeof input.token !== 'string' || input.token.length > 8000)
      throw new Error('invalid');
    game = open<Game>(input.token, options.secret);
    if (game.expires < now()) throw new Error('expired');
  } catch {
    return {
      code: 400,
      body: { error: 'Spillet er utløpt eller ugyldig. Start på nytt.' },
    };
  }
  const finished = game.index >= game.rounds.length;
  if (input.action === 'complete') {
    if (!finished)
      return { code: 400, body: { error: 'Spillet er ikke ferdig ennå.' } };
    const submission = await submitResult(game, cfg, options, now());
    return submission
      ? { code: 200, body: submission }
      : {
          code: 503,
          body: { error: 'Resultatet ble ikke lagret. Prøv igjen.' },
        };
  }
  if (finished)
    return { code: 409, body: { error: 'Spillet er allerede ferdig.' } };

  const round = game.rounds[game.index];
  if (input.action === 'choose') {
    const minute = Number(input.minute);
    if (!isChoosing(round) || !round.minutes?.includes(minute))
      return { code: 400, body: { error: 'Velg et av tidspunktene.' } };
    round.minute = minute;
    game.startedAt = now();
    return { code: 200, body: view(game, cfg, films, options) };
  }
  if (isChoosing(round))
    return { code: 400, body: { error: 'Velg et tidspunkt først.' } };

  // Svar som kommer etter fristen teller som feil.
  const inTime =
    now() - game.startedAt <= cfg.sekunderPerSporsmal * 1000 + GRACE_MS;
  const { part, film, minute, options: choices } = round;
  const answer =
    inTime && typeof input.answer === 'string' && choices.includes(input.answer)
      ? input.answer
      : null;
  game.results.push({
    part,
    film,
    ...(minute === undefined ? {} : { minute }),
    answer,
    correct: answer === film,
  });
  game.index++;

  if (game.index < game.rounds.length) {
    game.startedAt = now();
    return {
      code: 200,
      body: view(game, cfg, films, options),
    };
  }

  const score = game.results.filter((r) => r.correct).length;
  return {
    code: 200,
    body: {
      status: 'finished' as const,
      token: seal(game, options.secret),
      name: game.name,
      score,
      total: game.rounds.length,
      needed: cfg.riktigeForTrekning,
      qualified: score >= cfg.riktigeForTrekning,
      rounds: game.results.map((r) => ({ part: r.part, correct: r.correct })),
      submission: await submitResult(game, cfg, options, now()),
    },
  };
}
