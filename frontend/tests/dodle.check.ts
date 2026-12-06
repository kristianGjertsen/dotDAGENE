import test from 'node:test';
import assert from 'node:assert/strict';
import { scoreGuess } from '../src/pages/AdventPage/days/2026-12-06/logic';
const WORDS = ['nisse', 'pakke']; // Test dictionary only; production answers come from Blob.
import { playDodle, encrypt, decrypt, type Completion } from '../server/dodle';
const secret = 'local-test-secret';

test('duplicate-letter scoring', () => {
  assert.deepEqual(scoreGuess('nisse', 'nisse'), Array(5).fill('correct'));
  assert.deepEqual(scoreGuess('kaker', 'pakke'), [
    'present',
    'correct',
    'correct',
    'present',
    'absent',
  ]);
  assert.deepEqual(scoreGuess('nisse', 'smile'), [
    'absent',
    'present',
    'present',
    'absent',
    'correct',
  ]);
  assert.deepEqual(scoreGuess('snødd', 'snøen'), [
    'correct',
    'correct',
    'correct',
    'absent',
    'absent',
  ]);
});

test('only verified wins are saved; invalid guesses do not use attempts', async () => {
  const saved: Completion[] = [];
  const options = {
    secret,
    loadWords: async () => ['nisse'],
    validateWord: async (word: string) => WORDS.includes(word),
    save: async (result: Completion) => {
      saved.push(result);
    },
  };
  const start = await playDodle(
    { action: 'start', mobile: '91234567', name: ' Test Spiller ' },
    options,
  );
  assert.equal(start.code, 200);
  let token = (start.body as { token: string }).token;
  assert(!JSON.stringify(start.body).includes('nisse'));
  assert.equal(
    (await playDodle({ action: 'complete', token }, options)).code,
    400,
  );
  assert.equal(
    (await playDodle({ action: 'guess', token, word: 'abcde' }, options)).code,
    400,
  );
  const win = await playDodle(
    { action: 'guess', token, word: 'NISSE' },
    options,
  );
  token = (win.body as { token: string }).token;
  assert.equal((win.body as { status: string }).status, 'won');
  assert.deepEqual((win.body as { submission: unknown }).submission, {
    saved: true,
    preview: false,
  });
  assert.equal(saved.length, 1);
  assert.equal(saved[0].name, 'Test Spiller');
  assert.equal(saved[0].mobile, '+4791234567');
  assert.equal(saved[0].word, 'nisse');
  assert.equal('guesses' in saved[0], false);
  assert.equal(
    (await playDodle({ action: 'guess', token, word: 'nisse' }, options)).code,
    409,
  );
});

test('losses stop at six and are never saved; tampering is rejected', async () => {
  const options = {
    secret,
    loadWords: async () => ['nisse'],
    validateWord: async (word: string) => WORDS.includes(word),
    save: async () => {
      throw new Error('Must not save');
    },
  };
  let result = await playDodle(
    { action: 'start', mobile: '91234567', name: 'Test' },
    options,
  );
  for (let i = 0; i < 6; i++)
    result = await playDodle(
      {
        action: 'guess',
        token: (result.body as { token: string }).token,
        word: 'pakke',
      },
      options,
    );
  const data = result.body as { token: string; status: string; answer: string };
  assert.equal(data.status, 'lost');
  assert.equal(data.answer, undefined);
  assert.equal('debugAnswer' in result.body, false);
  assert.equal(
    (await playDodle({ action: 'complete', token: data.token }, options)).code,
    400,
  );
  assert.equal(
    (
      await playDodle(
        { action: 'guess', token: 'tampered', word: 'nisse' },
        options,
      )
    ).code,
    400,
  );
  assert.equal(
    (
      await playDodle(
        { action: 'guess', token: data.token, word: 'nisse' },
        options,
      )
    ).code,
    409,
  );
});

test('encrypted result round trip and preview skips storage', async () => {
  const game = {
    id: 'test',
    name: 'Private Name',
    mobile: '+4791234567',
    answer: 'nisse',
    guesses: ['nisse'],
    expires: Date.now() + 10000,
  };
  const token = encrypt(game, secret);
  assert(!token.includes(game.name));
  assert.deepEqual(decrypt(token, secret), game);
  assert.throws(() => decrypt(token, 'wrong-key'));
  const result = await playDodle(
    { action: 'complete', token },
    {
      secret,
      preview: true,
      save: async () => {
        throw Error('Must not save');
      },
    },
  );
  assert.deepEqual(result.body, { saved: false, preview: true });
});

test('dictionary words outside the answer list work; rejected words keep attempts', async () => {
  const options = {
    secret,
    loadWords: async () => ['nisse'],
    save: async () => {},
  };
  const start = await playDodle(
    { action: 'start', mobile: '91234567', name: 'Test' },
    options,
  );
  const token = (start.body as { token: string }).token;
  assert(!WORDS.includes('huset'));
  const valid = await playDodle(
    { action: 'guess', token, word: 'HUSET' },
    { ...options, validateWord: async (word) => word === 'huset' },
  );
  assert.equal(valid.code, 200);
  assert.equal((valid.body as { guesses: unknown[] }).guesses.length, 1);
  const invalid = await playDodle(
    { action: 'guess', token, word: 'abcde' },
    { ...options, validateWord: async () => false },
  );
  assert.equal(invalid.code, 400);
  assert.equal(decrypt(token, secret).guesses.length, 0);
});

test('mobile number is required and normalized; older wins can add it on submission', async () => {
  const saved: Completion[] = [];
  const options = {
    secret,
    loadWords: async () => ['nisse'],
    save: async (result: Completion) => {
      saved.push(result);
    },
  };
  for (const mobile of [undefined, '', '123', 'abcdefgh']) {
    const result = await playDodle(
      { action: 'start', name: 'Test', mobile },
      options,
    );
    assert.equal(result.code, 400);
  }
  const started = await playDodle(
    { action: 'start', name: 'Test', mobile: '+47 912 34 567' },
    options,
  );
  assert.equal(
    decrypt((started.body as { token: string }).token, secret).mobile,
    '+4791234567',
  );
  const token = encrypt(
    {
      id: 'old-win',
      name: 'Test',
      answer: 'nisse',
      guesses: ['nisse'],
      expires: Date.now() + 10000,
    },
    secret,
  );
  assert.equal(
    (await playDodle({ action: 'complete', token }, options)).code,
    400,
  );
  assert.equal(
    (
      await playDodle(
        { action: 'complete', token, mobile: '0047 91234567' },
        options,
      )
    ).code,
    200,
  );
  assert.equal(saved[0].mobile, '+4791234567');
});

test('only the first Dodle win per mobile is stored; replays send nothing', async () => {
  const { saveCompletion } = await import('../api/dodle');
  const blobs = new Map<string, string>();
  const storage = {
    put: async (
      path: string,
      data: string,
      options: { allowOverwrite?: boolean },
    ) => {
      assert.equal(options.allowOverwrite, false);
      if (blobs.has(path)) throw new Error('exists');
      blobs.set(path, data);
      return {};
    },
    head: async (path: string) => {
      if (!blobs.has(path)) throw new Error('missing');
      return {};
    },
  } as unknown as NonNullable<Parameters<typeof saveCompletion>[2]>;
  const config = { token: 'test-token', secret, access: 'private' };
  const options = {
    secret,
    loadWords: async () => ['nisse'],
    validateWord: async () => true,
    save: (result: Completion) => saveCompletion(result, config, storage),
  };
  async function play(name: string, mobile: string, win: boolean) {
    let body = (await playDodle({ action: 'start', name, mobile }, options))
      .body as { token: string };
    for (const word of win ? ['nisse'] : Array(6).fill('pakke'))
      body = (
        await playDodle({ action: 'guess', token: body.token, word }, options)
      ).body as { token: string; submission?: unknown };
    return body;
  }

  const lost = await play('Taper', '91234567', false);
  assert.equal('submission' in lost, false);
  assert.equal(
    (await playDodle({ action: 'complete', token: lost.token }, options)).code,
    400,
  );
  assert.equal(blobs.size, 0);
  assert.deepEqual((await play('Første', '91234567', true)).submission, {
    saved: true,
    preview: false,
  });
  assert.deepEqual((await play('Andre', '+47 912 34 567', true)).submission, {
    saved: false,
    preview: false,
    alreadySubmitted: true,
  });
  assert.equal(blobs.size, 1);
  assert.equal(JSON.parse([...blobs.values()][0]).name, 'Første');
  await play('Annen', '98765432', true);
  assert.equal(blobs.size, 2);
  for (const path of blobs.keys()) assert.ok(!path.includes('9123'));
});

test('the answer is accepted even when the dictionary lacks it', async () => {
  const options = {
    secret,
    loadWords: async () => ['dotty'],
    validateWord: async () => false,
    save: async () => {},
  };
  const start = await playDodle(
    { action: 'start', name: 'Test', mobile: '91234567' },
    options,
  );
  const token = (start.body as { token: string }).token;
  assert.equal(
    (await playDodle({ action: 'guess', token, word: 'nisse' }, options)).code,
    400,
  );
  const win = await playDodle(
    { action: 'guess', token, word: 'dotty' },
    options,
  );
  assert.equal((win.body as { status: string }).status, 'won');
});

test('the winning guess stores the win in the same request', async () => {
  const saved: Completion[] = [];
  let fail = false;
  const options = {
    secret,
    loadWords: async () => ['nisse'],
    validateWord: async () => true,
    save: async (result: Completion) => {
      if (fail) throw new Error('storage down');
      saved.push(result);
    },
  };
  async function win() {
    const start = await playDodle(
      { action: 'start', name: 'Test', mobile: '91234567' },
      options,
    );
    const token = (start.body as { token: string }).token;
    const miss = await playDodle(
      { action: 'guess', token, word: 'pakke' },
      options,
    );
    assert.equal('submission' in (miss.body as object), false);
    return playDodle(
      {
        action: 'guess',
        token: (miss.body as { token: string }).token,
        word: 'nisse',
      },
      options,
    );
  }
  const won = (await win()).body as {
    status: string;
    submission: unknown;
    token: string;
  };
  assert.equal(won.status, 'won');
  assert.deepEqual(won.submission, { saved: true, preview: false });
  assert.equal(saved.length, 1);

  // Storage failure still returns the win; 'complete' can then retry it.
  fail = true;
  const failed = (await win()).body as { submission: unknown; token: string };
  assert.equal(failed.submission, null);
  fail = false;
  const retry = await playDodle(
    { action: 'complete', token: failed.token },
    options,
  );
  assert.deepEqual(retry.body, { saved: true, preview: false });
});
