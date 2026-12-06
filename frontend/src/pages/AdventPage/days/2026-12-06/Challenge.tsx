import {
  useEffect,
  useRef,
  useState,
  type ComponentType,
  type FormEvent,
} from 'react';
import type { ChallengeProps } from '../types';
import { MAX_ATTEMPTS, normalizeWord, type LetterState } from './logic';
import './Dodle.css';
import { normalizeMobile } from './mobile';

interface GameView {
  token: string;
  name: string;
  hasMobile?: boolean;
  guesses: { word: string; scores: LetterState[] }[];
  status: 'playing' | 'won' | 'lost';
  // Present on the winning guess: the server stored the win in that request.
  submission?: Submission | null;
}
interface Submission {
  saved: boolean;
  preview: boolean;
  alreadySubmitted?: boolean;
}
const STORAGE_KEY = 'dotdagene-dodle-2026-12-06';
const stateLabels = {
  correct: 'riktig plass',
  present: 'feil plass',
  absent: 'ikke i ordet',
};
const priority = { absent: 1, present: 2, correct: 3 };
// Mobile numbers that already have a win in the draw, so replays skip submitting.
// The server enforces one entry per mobile; this only avoids a pointless request.
const SUBMITTED_KEY = 'dotdagene-dodle-2026-12-06-submitted';
type Saved = 'saved' | 'preview' | 'already';
const savedMessages: Record<Saved, string> = {
  saved: 'Resultatet er lagret. Du er med i konkurransen!',
  already: 'Du er allerede med i konkurransen, så denne runden sendes ikke inn',
  preview: 'Test fullført. Lokal forhåndsvisning lagrer ikke resultater.',
};

function submittedMobiles(): string[] {
  try {
    const list = JSON.parse(localStorage.getItem(SUBMITTED_KEY) ?? '[]');
    return Array.isArray(list) ? list : [];
  } catch {
    return [];
  }
}
function rememberSubmitted(mobile: string | null) {
  if (!mobile) return;
  try {
    const list = submittedMobiles();
    if (!list.includes(mobile))
      localStorage.setItem(SUBMITTED_KEY, JSON.stringify([...list, mobile]));
  } catch {
    /* Storage is optional. */
  }
}

function loadWonGame(): GameView | null {
  try {
    const game = JSON.parse(sessionStorage.getItem(STORAGE_KEY) ?? 'null');
    // Remove answers retained by earlier local test versions.
    if (
      game &&
      typeof game === 'object' &&
      ('debugAnswer' in game || 'answer' in game)
    ) {
      delete game.debugAnswer;
      delete game.answer;
      sessionStorage.setItem(STORAGE_KEY, JSON.stringify(game));
    }
    return game?.status === 'won' &&
      typeof game.token === 'string' &&
      typeof game.name === 'string' &&
      Array.isArray(game.guesses) &&
      game.guesses.length > 0 &&
      game.guesses.length <= MAX_ATTEMPTS
      ? game
      : null;
  } catch {
    return null;
  }
}

// Phones get the on-screen keyboard below; forcing focus there would open the
// system keyboard on top of it, so only mouse-and-keyboard devices keep focus.
const keepsFocus = () => window.matchMedia('(pointer: fine)').matches;

async function request<T>(body: unknown): Promise<T> {
  const response = await fetch('/api/dodle', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });
  const data = await response.json();
  if (!response.ok) throw new Error(data.error ?? 'Noe gikk galt. Prøv igjen.');
  return data;
}

export const Challenge: ComponentType<ChallengeProps> = () => {
  const [game, setGame] = useState<GameView | null>(loadWonGame);
  const [name, setName] = useState('');
  const [mobile, setMobile] = useState('');
  const [guess, setGuess] = useState('');
  const [message, setMessage] = useState('');
  const [busy, setBusy] = useState(false);
  const [saved, setSaved] = useState<Saved | null>(null);
  const input = useRef<HTMLInputElement>(null);
  const inFlight = useRef(false);

  function remember(next: GameView) {
    setGame(next);
    try {
      sessionStorage.setItem(STORAGE_KEY, JSON.stringify(next));
    } catch {
      /* Storage is optional. */
    }
  }
  async function run(action: () => Promise<void>) {
    if (inFlight.current) return;
    inFlight.current = true;
    setBusy(true);
    setMessage('');
    try {
      await action();
    } catch (error) {
      if (import.meta.env.DEV)
        console.error(
          '[Dodle]',
          error instanceof Error ? error.message : 'Forespørselen feilet',
        );
      setMessage(error instanceof Error ? error.message : 'Prøv igjen.');
    } finally {
      inFlight.current = false;
      setBusy(false);
    }
  }
  // Keep the guess field focused while playing, so typing always lands there.
  useEffect(() => {
    if (game?.status === 'playing' && !busy && keepsFocus())
      input.current?.focus();
  }, [game, busy]);

  function newGame() {
    void run(async () => {
      const next = await request<GameView>({
        action: 'start',
        name: name.trim(),
        mobile,
      });
      setGuess('');
      setSaved(null);
      remember(next);
    });
  }
  function start(event: FormEvent) {
    event.preventDefault();
    newGame();
  }
  // Starts straight away with the same name and number; the form only returns
  // when they are unknown, such as after a page reload.
  function playAgain() {
    if (name.trim() && normalizeMobile(mobile)) newGame();
    else reset();
  }
  // Sent automatically with no button, so brief network or storage failures
  // are retried here. A retry is safe: the server keeps one entry per mobile.
  async function sendComplete(token: string) {
    for (let attempt = 1; ; attempt++) {
      try {
        return await request<Submission>({ action: 'complete', token, mobile });
      } catch (error) {
        if (attempt === 3) throw error;
        await new Promise((resolve) => setTimeout(resolve, attempt * 1500));
      }
    }
  }
  async function submitWin(token: string, stored?: Submission | null) {
    const result = stored ?? (await sendComplete(token));
    if (result.alreadySubmitted) {
      rememberSubmitted(normalizedMobile);
      setSaved('already');
      return;
    }
    if (!result.saved && !result.preview)
      throw new Error('Resultatet ble ikke lagret. Prøv igjen.');
    if (result.saved) rememberSubmitted(normalizedMobile);
    setSaved(result.saved ? 'saved' : 'preview');
  }
  function submitGuess(event?: FormEvent) {
    event?.preventDefault();
    if (!game || game.status !== 'playing' || busy) return;
    const word = normalizeWord(guess);
    if (word.length !== 5) {
      setMessage('Ordet må ha fem bokstaver.');
      return;
    }
    void run(async () => {
      const next = await request<GameView>({
        action: 'guess',
        token: game.token,
        word,
      });
      remember(next);
      setGuess('');
      setMessage(
        next.status === 'playing'
          ? next.guesses
              .at(-1)!
              .scores.map(
                (score, i) => `${word[i].toUpperCase()}: ${stateLabels[score]}`,
              )
              .join(', ')
          : '',
      );
      // The server stores the win with the winning guess. Only when that
      // failed does the client send it again; later wins are never sent.
      if (next.status === 'won' && (next.submission || !alreadyIn))
        await submitWin(next.token, next.submission);
    });
  }
  function reset() {
    try {
      sessionStorage.removeItem(STORAGE_KEY);
    } catch {
      /* Storage is optional. */
    }
    setGame(null);
    setSaved(null);
    setGuess('');
    setMessage('');
  }
  const normalizedMobile = normalizeMobile(mobile);
  const alreadyIn =
    !!normalizedMobile && submittedMobiles().includes(normalizedMobile);
  const shownSaved: Saved | null = saved ?? (alreadyIn ? 'already' : null);
  const keys: Record<string, LetterState> = {};
  game?.guesses.forEach((row) =>
    [...row.word].forEach((letter, i) => {
      const score = row.scores[i];
      if (!keys[letter] || priority[score] > priority[keys[letter]])
        keys[letter] = score;
    }),
  );

  return (
    <div className="advent-popup__body dodle">
      <h2 id="package-title">Dodle</h2>

      {!game ? (
        <form onSubmit={start}>
          <label htmlFor="dodle-name">Navnet ditt</label>
          <input
            id="dodle-name"
            value={name}
            onChange={(e) => setName(e.target.value)}
            maxLength={80}
            autoComplete="name"
            required
            disabled={busy}
          />
          <label htmlFor="dodle-mobile" className="mt-4">
            Mobilnummer
          </label>
          <input
            id="dodle-mobile"
            type="tel"
            inputMode="tel"
            autoComplete="tel"
            value={mobile}
            onChange={(e) => setMobile(e.target.value)}
            maxLength={30}
            placeholder="8 siffer, eventuelt +47"
            required
            disabled={busy}
          />

          <button
            className="calendar-card__link"
            disabled={busy || !name.trim() || !normalizeMobile(mobile)}
          >
            {busy ? 'Starter …' : 'Start Dodle'}
          </button>
        </form>
      ) : (
        <>
          <div className="dodle__board" aria-label="Spillbrett">
            {Array.from({ length: MAX_ATTEMPTS }, (_, rowIndex) => {
              const row = game.guesses[rowIndex];
              const word =
                row?.word ?? (rowIndex === game.guesses.length ? guess : '');
              return (
                <div
                  className="dodle__row"
                  key={rowIndex}
                  aria-label={`Forsøk ${rowIndex + 1}`}
                >
                  {Array.from({ length: 5 }, (_, i) => (
                    <span
                      key={i}
                      className="dodle__tile"
                      data-state={row?.scores[i]}
                      aria-label={
                        row
                          ? `${word[i]}: ${stateLabels[row.scores[i]]}`
                          : word[i] || 'Tom rute'
                      }
                    >
                      {word[i]}
                    </span>
                  ))}
                </div>
              );
            })}
          </div>
          {game.status === 'playing' && (
            <>
              <form onSubmit={submitGuess}>
                <label htmlFor="dodle-guess">Ditt ord</label>
                <input
                  ref={input}
                  id="dodle-guess"
                  value={guess}
                  onChange={(e) => {
                    setGuess(
                      normalizeWord(e.target.value)
                        .replace(/[^a-zæøå]/g, '')
                        .slice(0, 5),
                    );
                    setMessage('');
                  }}
                  maxLength={5}
                  autoComplete="off"
                  autoCapitalize="none"
                  spellCheck={false}
                  readOnly={busy}
                  onBlur={(e) => {
                    // Clicks on empty space hand focus back; tabbing to a
                    // button or the close button still works.
                    if (!e.relatedTarget && keepsFocus())
                      requestAnimationFrame(() => input.current?.focus());
                  }}
                />
                <button className="calendar-card__link" disabled={busy}>
                  {busy ? 'Sjekker …' : 'Gjett'}
                </button>
              </form>
              <div
                className="dodle__keyboard"
                aria-label="Norsk tastatur"
                // Pressing on-screen keys must not take focus from the field.
                onMouseDown={(e) => e.preventDefault()}
              >
                {['qwertyuiopå', 'asdfghjkløæ', 'zxcvbnm'].map((row, i) => (
                  <div key={row} className="dodle__keys">
                    {i === 2 && (
                      <button
                        type="button"
                        className="dodle__wide"
                        disabled={busy}
                        onClick={() => submitGuess()}
                      >
                        Gjett
                      </button>
                    )}
                    {[...row].map((letter) => (
                      <button
                        key={letter}
                        type="button"
                        data-state={keys[letter]}
                        disabled={busy}
                        aria-label={`Bokstav ${letter}`}
                        onClick={() => {
                          setGuess((value) => (value + letter).slice(0, 5));
                          setMessage('');
                        }}
                      >
                        {letter.toUpperCase()}
                      </button>
                    ))}
                    {i === 2 && (
                      <button
                        type="button"
                        className="dodle__wide"
                        disabled={busy}
                        onClick={() => setGuess((value) => value.slice(0, -1))}
                      >
                        Slett
                      </button>
                    )}
                  </div>
                ))}
              </div>
            </>
          )}
          {game.status === 'won' && (
            <div role="status" className="mt-5">
              <h3 className="text-xl font-bold">Du klarte det, {game.name}!</h3>
              <p>Du fant ordet på {game.guesses.length} forsøk.</p>
              {shownSaved ? (
                <p>{savedMessages[shownSaved]}</p>
              ) : (
                busy && <p>Sender inn …</p>
              )}
              <div className="mt-2 flex flex-wrap justify-center gap-3">
                <button
                  type="button"
                  className="calendar-card__link"
                  disabled={busy}
                  onClick={playAgain}
                >
                  Spill igjen
                </button>
              </div>
            </div>
          )}
          {game.status === 'lost' && (
            <div role="status" className="mt-5">
              <h3 className="text-xl font-bold">Ingen forsøk igjen</h3>
              <p>
                Dette spillet blir ikke sendt inn. Du kan prøve igjen med et
                nytt ord.
              </p>
              <button
                type="button"
                className="calendar-card__link"
                disabled={busy}
                onClick={playAgain}
              >
                {busy ? 'Starter …' : 'Prøv et nytt ord'}
              </button>
            </div>
          )}
        </>
      )}
      <p className="dodle__feedback" role="status">
        {message}
      </p>
    </div>
  );
};
