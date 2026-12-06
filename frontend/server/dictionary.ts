import { normalizeWord } from '../src/pages/AdventPage/days/2026-12-06/logic.js';
// Every five-letter Bokmål form in Norsk Ordbank (Språkbanken, 2022-02-01,
// CC BY 4.0), so guesses are checked locally without calling ord.uib.no.
// Regenerate with scripts/build-dodle-dictionary.py.
import words from './dodleDictionary.json' with { type: 'json' };

const dictionary = new Set<string>(words);

export async function isValidWord(word: string): Promise<boolean> {
  return dictionary.has(normalizeWord(word));
}
