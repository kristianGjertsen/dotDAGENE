import test from 'node:test';
import assert from 'node:assert/strict';
import { isValidWord } from '../server/dictionary';
import words from '../server/dodleDictionary.json' with { type: 'json' };

test('the local dictionary holds only unique, sorted five-letter words', () => {
  assert(words.length > 10000);
  assert(words.every((word) => /^[a-zæøå]{5}$/.test(word)));
  assert.equal(new Set(words).size, words.length);
  assert.deepEqual([...words].sort(), words);
});

test('Bokmål words and inflected forms are accepted without any network call', async (t) => {
  const fetch = t.mock.method(globalThis, 'fetch', async () => {
    throw Error('Unexpected request');
  });
  for (const word of [
    'nisse',
    'pakke',
    'kanel',
    'snøen',
    'gløgg',
    'julen',
    ' ØNSKE ',
  ])
    assert.equal(await isValidWord(word), true, word);
  for (const word of ['abcde', 'qqqqq', 'hei', '12345', 'abc-d', 'abcdef'])
    assert.equal(await isValidWord(word), false, word);
  assert.equal(fetch.mock.callCount(), 0);
});
