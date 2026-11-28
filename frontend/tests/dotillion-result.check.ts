import test from 'node:test';
import assert from 'node:assert/strict';
import { createDotillionHandler } from '../api/dotillion';
import type { DotillionCompletion } from '../api/dodle';
import { submitDotillionResult } from '../src/pages/AdventPage/days/2026-11-29/resultApi';

const submission = {
  id: 'a23deed9-1234-4a45-8b67-123456789abc',
  name: ' Test Spiller ',
  mobile: '91234567',
  score: 145,
};

test('result submission forwards name, mobile and score to the existing storage function', async (t) => {
  const saved: DotillionCompletion[] = [];
  const handler = createDotillionHandler(async (result) => {
    saved.push(result);
  });
  t.mock.method(globalThis, 'fetch', async (url: string, init: RequestInit) => {
    assert.equal(url, '/api/dotillion');
    let status = 200;
    let body: unknown;
    await handler(
      { method: init.method, body: init.body },
      {
        setHeader() {},
        status(code) {
          status = code;
          return this;
        },
        json(value) {
          body = value;
        },
      },
    );
    return Response.json(body, { status });
  });
  await submitDotillionResult(submission);
  assert.equal(saved.length, 1);
  assert.deepEqual(saved[0], {
    ...submission,
    name: 'Test Spiller',
    mobile: '+4791234567',
    challenge: 'dotillion-2026-11-29',
    completed: true,
    completedAt: saved[0].completedAt,
  });
  assert(Number.isFinite(Date.parse(saved[0].completedAt)));
});

test('zero points are saved; malformed results and failed storage are rejected', async () => {
  const saved: DotillionCompletion[] = [];
  const handler = createDotillionHandler(async (result) => {
    saved.push(result);
  });
  let status = 200;
  let body: unknown;
  const response = {
    setHeader() {},
    status(code: number) {
      status = code;
      return this;
    },
    json(value: unknown) {
      body = value;
    },
  };
  await handler(
    { method: 'POST', body: { ...submission, score: 0 } },
    response,
  );
  assert.equal(status, 200);
  assert.equal(saved[0].score, 0);
  for (const invalid of [
    null,
    '{',
    { ...submission, score: -1 },
    { ...submission, mobile: '123' },
    { ...submission, id: '../other' },
  ]) {
    await handler({ method: 'POST', body: invalid }, response);
    assert.equal(status, 400);
  }
  assert.equal(saved.length, 1);
  await createDotillionHandler(async () => {
    throw new Error('offline');
  })({ method: 'POST', body: submission }, response);
  assert.equal(status, 503);
  assert.deepEqual(body, {
    error: 'Resultatet ble ikke lagret. Kunne ikke kontakte serveren.',
  });
});

test('the client only reports success after the server confirms storage', async (t) => {
  for (const response of [
    Response.json({ saved: false }),
    Response.json({ error: 'offline' }, { status: 503 }),
    new Response('invalid'),
  ]) {
    const fetch = t.mock.method(globalThis, 'fetch', async () => response);
    await assert.rejects(submitDotillionResult(submission), /ikke lagret/);
    fetch.mock.restore();
  }
});

test('one result per normalized mobile survives concurrent submissions and changed game IDs', async () => {
  const { saveCompletion, DuplicateParticipationError } = await import(
    '../api/dodle'
  );
  const blobs = new Map<string, unknown>();
  const storage = {
    put: async (
      path: string,
      data: unknown,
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
  const config = {
    token: 'test-token',
    secret: 'test-secret',
    access: 'private',
  };
  const handler = createDotillionHandler((result) =>
    saveCompletion(result, config, storage),
  );
  async function submit(mobile: string, id: string, score: number) {
    let status = 200;
    let body: unknown;
    await handler(
      { method: 'POST', body: { ...submission, mobile, id, score } },
      {
        setHeader() {},
        status(code) {
          status = code;
          return this;
        },
        json(value) {
          body = value;
        },
      },
    );
    return { status, body };
  }
  const results = await Promise.all([
    submit('91234567', submission.id, 10),
    submit('+47 912 34 567', 'b23deed9-1234-4a45-8b67-123456789abc', 999),
  ]);
  assert.deepEqual(
    results.map((result) => result.status),
    [200, 409],
  );
  assert.equal(blobs.size, 1);
  assert.equal(JSON.parse([...blobs.values()][0] as string).score, 10);
  assert(![...blobs.keys()][0].includes('91234567'));
  assert.equal((await submit('004791234567', submission.id, 200)).status, 409);
  assert.equal((await submit('92345678', submission.id, 20)).status, 200);
  assert.equal(blobs.size, 2);
  assert(DuplicateParticipationError.prototype instanceof Error);
});

test('client identifies a previously registered mobile number', async (t) => {
  const { AlreadyParticipatedError } = await import(
    '../src/pages/AdventPage/days/2026-11-29/resultApi'
  );
  t.mock.method(globalThis, 'fetch', async () =>
    Response.json({ code: 'ALREADY_PARTICIPATED' }, { status: 409 }),
  );
  await assert.rejects(
    submitDotillionResult(submission),
    AlreadyParticipatedError,
  );
});

test('status checks normalize mobiles and never save a result', async () => {
  let checked = '';
  let status = 200;
  let body: unknown;
  const handler = createDotillionHandler(
    async () => {
      assert.fail('status must not save');
    },
    async (mobile) => {
      checked = mobile;
      return true;
    },
  );
  const response = {
    setHeader() {},
    status(code: number) {
      status = code;
      return this;
    },
    json(value: unknown) {
      body = value;
    },
  };
  await handler(
    { method: 'POST', body: { action: 'status', mobile: '0047 912 34 567' } },
    response,
  );
  assert.equal(status, 200);
  assert.equal(checked, '+4791234567');
  assert.deepEqual(body, { participated: true });
  await handler(
    { method: 'POST', body: { action: 'status', mobile: '123' } },
    response,
  );
  assert.equal(status, 400);
  await createDotillionHandler(
    async () => {},
    async () => {
      throw new Error('offline');
    },
  )(
    { method: 'POST', body: { action: 'status', mobile: '91234567' } },
    response,
  );
  assert.equal(status, 503);
});

test('participation lookup distinguishes missing entries from storage failures', async () => {
  const { hasDotillionParticipation, dotillionSubmissionPath } = await import(
    '../api/dodle'
  );
  const { BlobNotFoundError } = await import('@vercel/blob');
  const config = { token: 'test-token', secret: 'test-secret' };
  const missing = async (path: string) => {
    assert.equal(path, dotillionSubmissionPath('+4791234567', config.secret));
    throw new BlobNotFoundError();
  };
  assert.equal(
    await hasDotillionParticipation('+4791234567', config, missing),
    false,
  );
  await assert.rejects(
    hasDotillionParticipation('+4791234567', config, async () => {
      throw new Error('offline');
    }),
    /offline/,
  );
});
