import assert from 'node:assert/strict';
import { mkdirSync, mkdtempSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import test from 'node:test';
import { julefilmSubmissionPath, saveCompletion } from '../api/dodle.js';
import {
  loadCatalog,
  normalizeMobile,
  playJulefilm,
  type CatalogFilm,
  type JulefilmCompletion,
  type JulefilmConfig,
} from './julefilm.js';

const config: JulefilmConfig = {
  sekunderPerSporsmal: 30,
  runderDel1: [
    ['a', 'b', 'c', 'd'],
    ['e', 'f', 'g', 'h'],
    ['i', 'j', 'k', 'l'],
  ],
  filmerDel2: 0, // del 2 testes for seg lenger ned
  tidspunkterPerFilm: 10,
  riktigeForTrekning: 2,
  svaralternativer: 4,
  filmer: [...'abcdefghijkl'].map((m) => ({
    tittel: `Film ${m.toUpperCase()}`,
    mappe: m,
  })),
  ekstraFilmer: ['Ekstra 1', 'Ekstra 2', 'Ekstra 3'],
};

const catalog: CatalogFilm[] = config.filmer.map((f) => ({
  title: f.tittel,
  folder: f.mappe,
  palette: `${f.mappe}/palett.png`,
  stills: {},
}));

// Bildet sier hvilken fil det er, så testen kan finne fasiten.
const readImage = (file: string) => `img:${file}`;
const filmFor = (image: string) =>
  catalog.find((f) => `img:${f.palette}` === image)!.title;

type Body = Record<string, unknown>;
const SECRET = 'test-secret-test-secret-test-secret';

async function play(
  plan: { correct: boolean; delayMs?: number }[],
  opts: { preview?: boolean; films?: CatalogFilm[] } = {},
) {
  let clock = 1_000_000;
  const saved: JulefilmCompletion[] = [];
  const shown: string[] = [];
  const choices: string[][] = [];
  const run = (body: unknown) =>
    playJulefilm(body, {
      secret: SECRET,
      save: async (e) => {
        saved.push(e);
      },
      config,
      catalog: opts.films ?? catalog,
      readImage,
      now: () => clock,
      preview: opts.preview,
    });

  let res = await run({ action: 'start', name: 'Kari', mobile: '912 34 567' });
  assert.equal(res.code, 200);
  for (const step of plan) {
    const view = res.body as Body;
    const film = filmFor(view.image as string);
    shown.push(film);
    choices.push(view.options as string[]);
    assert.ok((view.options as string[]).includes(film));
    clock += step.delayMs ?? 5000;
    res = await run({
      action: 'answer',
      token: view.token,
      answer: step.correct
        ? film
        : (view.options as string[]).find((o) => o !== film),
    });
  }
  return { result: res.body as Body, saved, shown, options: choices };
}

test('godtar norske mobilnummer', () => {
  assert.equal(normalizeMobile('912 34 567'), '+4791234567');
  assert.equal(normalizeMobile('+47 412 34 567'), '+4741234567');
  assert.equal(normalizeMobile('12345678'), null);
  assert.equal(normalizeMobile('9123456'), null);
});

test('hver runde trekker én av sine fire filmer, og bare de fire er svaralternativer', async () => {
  const seen = [new Set<string>(), new Set<string>(), new Set<string>()];
  for (let i = 0; i < 80; i++) {
    const { shown, options } = await play([
      { correct: true },
      { correct: true },
      { correct: true },
    ]);
    config.runderDel1.forEach((folders, r) => {
      const titles = folders.map((f) => `Film ${f.toUpperCase()}`);
      assert.ok(titles.includes(shown[r]));
      assert.deepEqual([...options[r]].sort(), titles);
      seen[r].add(shown[r]);
    });
  }
  // Alle fire filmene i hver runde kan komme opp.
  assert.deepEqual(
    seen.map((s) => s.size),
    [4, 4, 4],
  );
});

test('2 av 3 riktige gir plass i trekningen og lagres', async () => {
  const { result, saved } = await play([
    { correct: true },
    { correct: false },
    { correct: true },
  ]);
  assert.equal(result.status, 'finished');
  assert.equal(result.score, 2);
  assert.equal(result.qualified, true);
  assert.equal(saved.length, 1);
  assert.equal(saved[0].mobile, '+4791234567');
});

test('1 av 3 riktige lagres ikke, og spilleren kan prøve igjen', async () => {
  const { result, saved } = await play([
    { correct: true },
    { correct: false },
    { correct: false },
  ]);
  assert.equal(result.score, 1);
  assert.equal(result.qualified, false);
  assert.equal(saved.length, 0);
  assert.deepEqual(result.submission, { saved: false, preview: false });
});

test('svar etter 30 sekunder teller som feil', async () => {
  const { result } = await play([
    { correct: true, delayMs: 40_000 },
    { correct: true },
    { correct: true },
  ]);
  assert.equal(result.score, 2);
});

test('forhåndsvisning lagrer ikke, og viser plassholdere for manglende bilder', async () => {
  const options = {
    secret: SECRET,
    save: async () => assert.fail('skal ikke lagres'),
    preview: true,
    config: { ...config, filmerDel2: 3 },
    catalog: config.filmer.map((f) => ({
      title: f.tittel,
      folder: f.mappe,
      stills: {},
    })),
  };
  let body = (
    await playJulefilm(
      { action: 'start', name: 'Kari', mobile: '91234567' },
      options,
    )
  ).body as Body;
  for (let i = 0; i < 6; i++) {
    if (body.phase === 'choose') {
      assert.equal((body.minutes as number[]).length, 10);
      body = (
        await playJulefilm(
          { action: 'choose', token: body.token, minute: 20 },
          options,
        )
      ).body as Body;
    }
    assert.match(body.image as string, /^data:image\/svg/);
    body = (
      await playJulefilm(
        { action: 'answer', token: body.token, answer: null },
        options,
      )
    ).body as Body;
  }
  assert.equal(body.status, 'finished');
  assert.deepEqual(body.submission, { saved: false, preview: true });
});

test('den ekte konkurransen krever palett og tittel på alle filmene i rundene', async () => {
  const start = (films: CatalogFilm[]) =>
    playJulefilm(
      { action: 'start', name: 'Ola', mobile: '41234567' },
      {
        secret: SECRET,
        save: async () => {},
        config,
        catalog: films,
        readImage,
      },
    );
  assert.equal((await start(catalog)).code, 200);
  const without = (change: Partial<CatalogFilm>) =>
    catalog.map((f) => (f.folder === 'g' ? { ...f, ...change } : f));
  assert.equal((await start(without({ palette: undefined }))).code, 503);
  assert.equal((await start(without({ unnamed: true }))).code, 503);
});

test('katalogen finner paletter og stillbilder i mappene', () => {
  const root = mkdtempSync(join(tmpdir(), 'julefilm-'));
  const make = (dir: string, files: string[]) => {
    mkdirSync(join(root, dir));
    for (const f of files) writeFileSync(join(root, dir, f), 'x');
  };
  const ten = [3, 12, 20, 31, 40, 52, 60, 71, 80, 95];
  make('a', ['palett.png', ...ten.map((m) => `${m}.jpg`)]);
  make('b', ['Palett.JPG', '12.jpg', 'notat.txt']);
  make('c', ['annet.png']);
  const { films, problems } = loadCatalog(
    {
      ...config,
      runderDel1: [['a', 'b', 'c', 'd']],
      filmer: [
        ...config.filmer.slice(0, 3),
        { tittel: '', mappe: 'd' }, // navnet er ikke fylt inn
      ],
    },
    root,
  );
  assert.deepEqual(
    films.map((f) => !!f.palette),
    [true, true, false, false],
  );
  assert.deepEqual(Object.keys(films[0].stills).map(Number), ten);
  assert.equal(
    problems.some((p) => p.startsWith('Film A')),
    false,
  );
  assert.ok(problems.some((p) => p.includes('Film B: har 1 av 10')));
  assert.ok(problems.some((p) => p.includes('annet.png')));
  assert.ok(problems.some((p) => p.includes('d mangler palett')));
  assert.ok(problems.some((p) => p.includes('d mangler tittel')));
  assert.equal(films[3].unnamed, true);
});

// Falskt Blob-lager som oppfører seg som det ekte: nekter å overskrive.
function fakeBlob() {
  const files = new Map<string, string>();
  const state = { down: false };
  const storage = {
    put: async (path: string, data: string, o: { access: string }) => {
      if (state.down) throw new Error('nede');
      if (files.has(path)) throw new Error('finnes');
      assert.equal(o.access, 'private');
      files.set(path, data);
    },
    head: async (path: string) => {
      if (!files.has(path)) throw new Error('finnes ikke');
      return {};
    },
  } as unknown as Parameters<typeof saveCompletion>[2];
  const save = (result: JulefilmCompletion) =>
    saveCompletion(
      result,
      { token: 'token', secret: SECRET, access: undefined },
      storage,
    );
  return { files, state, save };
}

const single = {
  ...config,
  runderDel1: [['a']],
  riktigeForTrekning: 1,
};

async function playSingle(
  save: (r: JulefilmCompletion) => Promise<void>,
  correct: boolean,
) {
  const options = {
    secret: SECRET,
    save,
    config: single,
    catalog: catalog.slice(0, 1),
    readImage,
  };
  const start = await playJulefilm(
    { action: 'start', name: 'Kari', mobile: '91234567' },
    options,
  );
  const end = await playJulefilm(
    {
      action: 'answer',
      token: (start.body as Body).token,
      answer: correct ? 'Film A' : null,
    },
    options,
  );
  return { body: end.body as Body, options };
}

test('lagres som de andre spillene, og bare det første godkjente resultatet beholdes', async () => {
  const blob = fakeBlob();
  const failed = await playSingle(blob.save, false);
  assert.deepEqual(failed.body.submission, { saved: false, preview: false });
  assert.equal(blob.files.size, 0);
  const first = await playSingle(blob.save, true);
  assert.deepEqual(first.body.submission, { saved: true, preview: false });
  const second = await playSingle(blob.save, true);
  assert.deepEqual(second.body.submission, {
    saved: false,
    preview: false,
    alreadySubmitted: true,
  });

  const path = julefilmSubmissionPath('+4791234567', SECRET);
  assert.match(path, /^julefilm\/submissions\/[0-9a-f]{64}\.json$/);
  assert.deepEqual([...blob.files.keys()], [path]);
  const stored = JSON.parse(blob.files.get(path)!);
  assert.equal(stored.score, 1);
  assert.equal(stored.mobile, '+4791234567');
  assert.equal(stored.challenge, 'julefilm-2026-12-13');
  assert.equal(stored.completed, true);
  // Som dotillion: bare navn, nummer og poeng, ikke svarene.
  assert.deepEqual(Object.keys(stored).sort(), [
    'challenge',
    'completed',
    'completedAt',
    'id',
    'mobile',
    'name',
    'score',
  ]);
});

test('feiler lagringen, kan resultatet sendes inn på nytt', async () => {
  const blob = fakeBlob();
  blob.state.down = true;
  const { body, options } = await playSingle(blob.save, true);
  assert.equal(body.score, 1);
  assert.equal(body.submission, null);
  const retry = () =>
    playJulefilm({ action: 'complete', token: body.token }, options);
  assert.equal((await retry()).code, 503);
  blob.state.down = false;
  assert.deepEqual((await retry()).body, { saved: true, preview: false });
  assert.equal(blob.files.size, 1);
});

test('et uferdig spill kan ikke sendes inn', async () => {
  const options = {
    secret: SECRET,
    save: async () => assert.fail('skal ikke lagres'),
    config,
    catalog,
    readImage,
  };
  const start = await playJulefilm(
    { action: 'start', name: 'Kari', mobile: '91234567' },
    options,
  );
  const res = await playJulefilm(
    { action: 'complete', token: (start.body as Body).token },
    options,
  );
  assert.equal(res.code, 400);
});

// ---------- Del 2 ----------

const MINUTES = [3, 12, 20, 31, 40, 52, 60, 71, 80, 95];
const fullConfig = { ...config, filmerDel2: 3, riktigeForTrekning: 4 };
const fullCatalog: CatalogFilm[] = catalog.map((f) => ({
  ...f,
  stills: Object.fromEntries(MINUTES.map((m) => [m, `${f.folder}/${m}.jpg`])),
}));

async function playFull(films: CatalogFilm[], correctIn: number[]) {
  const saved: JulefilmCompletion[] = [];
  let clock = 1_000_000;
  const run = async (body: unknown) =>
    playJulefilm(body, {
      secret: SECRET,
      save: async (r) => {
        saved.push(r);
      },
      config: fullConfig,
      catalog: films,
      readImage,
      now: () => clock,
    });
  let res = await run({ action: 'start', name: 'Kari', mobile: '91234567' });
  const shown: Record<string, string[]> = { 1: [], 2: [] };
  for (let i = 0; i < 6; i++) {
    let body = res.body as Body;
    assert.equal(body.part, i < 3 ? 1 : 2);
    if (body.part === 2) {
      // Før valget: ti tidspunkter, men verken bilde eller svaralternativer.
      assert.equal(body.phase, 'choose');
      assert.deepEqual(body.minutes, MINUTES);
      assert.equal(body.image, undefined);
      assert.equal(body.options, undefined);
      const early = await run({ action: 'answer', token: body.token });
      assert.equal(early.code, 400);
      const wrong = await run({
        action: 'choose',
        token: body.token,
        minute: 13,
      });
      assert.equal(wrong.code, 400);
      clock += 60_000; // klokka går ikke mens man velger
      res = await run({ action: 'choose', token: body.token, minute: 40 });
      body = res.body as Body;
      assert.match(body.image as string, /^img:.\/40\.jpg$/);
      const again = await run({
        action: 'choose',
        token: body.token,
        minute: 12,
      });
      assert.equal(again.code, 400);
    }
    const folder = (body.image as string).slice(4, 5);
    const film = films.find((f) => f.folder === folder)!.title;
    shown[String(body.part)].push(film);
    clock += 10_000;
    res = await run({
      action: 'answer',
      token: body.token,
      answer: correctIn.includes(i)
        ? film
        : (body.options as string[]).find((o) => o !== film),
    });
  }
  return { result: res.body as Body, saved, shown };
}

test('to deler med tre filmer hver, og 4 av 6 gir plass i trekningen', async () => {
  const { result, saved } = await playFull(fullCatalog, [0, 1, 3, 5]);
  assert.equal(result.score, 4);
  assert.equal(result.qualified, true);
  assert.equal(saved[0].score, 4);
  assert.deepEqual(
    (result.rounds as { part: number; correct: boolean }[]).map((r) => [
      r.part,
      r.correct,
    ]),
    [
      [1, true],
      [1, true],
      [1, false],
      [2, true],
      [2, false],
      [2, true],
    ],
  );
  const low = await playFull(fullCatalog, [0, 1, 3]);
  assert.equal(low.result.score, 3);
  assert.equal(low.result.qualified, false);
  assert.equal(low.saved.length, 0);
});

test('del 2 bruker nye filmer, og aldri samme film to ganger', async () => {
  for (let i = 0; i < 20; i++) {
    const { shown } = await playFull(fullCatalog, []);
    assert.equal(new Set([...shown[1], ...shown[2]]).size, 6);
  }
});

test('starter ikke når stillbilder mangler', async () => {
  const res = await playJulefilm(
    { action: 'start', name: 'Ola', mobile: '41234567' },
    {
      secret: SECRET,
      save: async () => {},
      config: fullConfig,
      catalog,
      readImage,
    },
  );
  assert.equal(res.code, 503);
});
