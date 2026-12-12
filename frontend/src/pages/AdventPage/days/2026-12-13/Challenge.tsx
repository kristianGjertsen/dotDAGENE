import { useEffect, useRef, useState, type FormEvent } from 'react';
import type { ChallengeProps } from '../types';
import './Julefilm.css';

interface PlayingView {
  status: 'playing';
  token: string;
  part: 1 | 2;
  round: number; // innenfor delen
  total: number;
}

// Del 2: spilleren velger hvilket minutt bildet skal komme fra.
interface ChooseView extends PlayingView {
  phase: 'choose';
  minutes: number[];
}

interface GuessView extends PlayingView {
  phase: 'guess';
  seconds: number;
  image: string;
  options: string[];
  minute?: number;
}

interface Submission {
  saved: boolean;
  preview: boolean;
  alreadySubmitted?: boolean;
}

interface FinishedView {
  status: 'finished';
  token: string;
  name: string;
  score: number;
  total: number;
  needed: number;
  qualified: boolean;
  rounds: { part: 1 | 2; correct: boolean }[];
  submission: Submission | null; // null: lagringen feilet
}

type View = ChooseView | GuessView | FinishedView;

async function request<T>(body: unknown): Promise<T> {
  const response = await fetch('/api/julefilm', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });
  const data = await response.json();
  if (!response.ok) throw new Error(data.error ?? 'Noe gikk galt. Prøv igjen.');
  return data;
}

const phoneLooksValid = (value: string) =>
  /^[49]\d{7}$/.test(value.replace(/[\s.-]/g, '').replace(/^(\+47|0047)/, ''));

// Nedtelling som sender inn et tomt svar når tiden er ute.
const useCountdown = (
  key: string | null,
  seconds: number,
  onTimeout: () => void,
) => {
  const [left, setLeft] = useState(seconds);
  const timeoutRef = useRef(onTimeout);

  useEffect(() => {
    timeoutRef.current = onTimeout;
  }, [onTimeout]);

  useEffect(() => {
    if (!key) return;
    const deadline = performance.now() + seconds * 1000;
    let fired = false;
    setLeft(seconds);
    const id = window.setInterval(() => {
      const remaining = Math.max(0, (deadline - performance.now()) / 1000);
      setLeft(remaining);
      if (remaining <= 0 && !fired) {
        fired = true;
        timeoutRef.current();
      }
    }, 100);
    return () => window.clearInterval(id);
  }, [key, seconds]);

  return left;
};

export const Challenge = ({ onComplete, onBack }: ChallengeProps) => {
  const [step, setStep] = useState<'form' | 'info' | 'game'>('form');
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [view, setView] = useState<View | null>(null);
  const [participated, setParticipated] = useState(false);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState('');
  const inFlight = useRef(false);

  const playing = view?.status === 'playing' ? view : null;
  const guessing = playing?.phase === 'guess' ? playing : null;
  const timerKey = guessing ? `${guessing.part}-${guessing.round}` : null;

  async function run(action: () => Promise<void>) {
    if (inFlight.current) return;
    inFlight.current = true;
    setBusy(true);
    setMessage('');
    try {
      await action();
    } catch (error) {
      setMessage(error instanceof Error ? error.message : 'Prøv igjen.');
    } finally {
      inFlight.current = false;
      setBusy(false);
    }
  }

  function startGame() {
    void run(async () => {
      setView(
        await request<View>({
          action: 'start',
          name: name.trim(),
          mobile: phone.trim(),
        }),
      );
      setStep('game');
    });
  }

  function answer(value: string | null) {
    if (!playing) return;
    const token = playing.token;
    void run(async () => {
      setView(await request<View>({ action: 'answer', token, answer: value }));
    });
  }

  function choose(minute: number) {
    if (!playing) return;
    const token = playing.token;
    void run(async () => {
      setView(await request<View>({ action: 'choose', token, minute }));
    });
  }

  const left = useCountdown(timerKey, guessing?.seconds ?? 30, () =>
    answer(null),
  );

  function submitForm(event: FormEvent) {
    event.preventDefault();
    if (!name.trim()) return setMessage('Skriv inn navnet ditt.');
    if (!phoneLooksValid(phone))
      return setMessage('Skriv inn et norsk mobilnummer med 8 siffer.');
    void run(async () => {
      const status = await request<{ participated: boolean }>({
        action: 'status',
        mobile: phone.trim(),
      });
      setParticipated(status.participated);
      setStep('info');
    });
  }

  function retrySave(finished: FinishedView) {
    void run(async () => {
      const submission = await request<Submission>({
        action: 'complete',
        token: finished.token,
      });
      setView({ ...finished, submission });
    });
  }

  const restart = () => {
    setView(null);
    setParticipated(true);
    setStep('info');
  };

  return (
    <div className="advent-popup__body julefilm">
      <h2 id="package-title">Gjett julefilmen</h2>

      {step === 'form' && (
        <form onSubmit={submitForm} noValidate>
          <p id="package-description">
            Kjenner du igjen julefilmen bare på fargene? Skriv inn navn og
            mobilnummer for å starte. Kun det første resultatet teller.
          </p>
          <label htmlFor="julefilm-name">Navn</label>
          <input
            id="julefilm-name"
            value={name}
            onChange={(e) => setName(e.target.value)}
            maxLength={80}
            autoComplete="name"
            required
          />
          <label htmlFor="julefilm-phone">Mobilnummer</label>
          <input
            id="julefilm-phone"
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
            inputMode="tel"
            autoComplete="tel"
            placeholder="8 siffer"
            maxLength={16}
            required
          />
          <p className="julefilm__hint">
            Mobilnummeret brukes bare til å kontakte deg hvis du vinner.
          </p>
          <button className="calendar-card__link" type="submit" disabled={busy}>
            {busy ? 'Sjekker …' : 'Start'}
          </button>
        </form>
      )}

      {step === 'info' && (
        <div>
          <p id="package-description">Slik fungerer det:</p>
          <ol className="julefilm__rules">
            <li>
              <strong>Del 1:</strong> Tre runder med farger. Du ser
              fargepaletten til én av fire julefilmer og gjetter hvilken det er.
            </li>
            <li>
              <strong>Del 2:</strong> Du får tre nye oppgaver. Velg ett av ti
              tidspunkter i filmen, se bildet derfra og gjett filmen.
            </li>
            <li>
              Du har <strong>30 sekunder</strong> på hvert bilde.
            </li>
            <li>
              Får du <strong>4 av 6</strong> riktige, er du med i trekningen.
            </li>
          </ol>
          {participated && (
            <p className="julefilm__notice">
              Dette mobilnummeret har allerede deltatt. Du kan gjerne spille
              igjen, men det er det første resultatet som teller.
            </p>
          )}
          <button
            type="button"
            className="calendar-card__link"
            onClick={startGame}
            disabled={busy}
          >
            {busy ? 'Starter …' : 'Jeg er klar'}
          </button>
        </div>
      )}

      {step === 'game' && playing && (
        <div className="julefilm__round">
          <p className="julefilm__part">
            {playing.part === 1
              ? 'Del 1: Gjett filmen ut fra fargene'
              : 'Del 2: Gjett filmen ut fra et bilde'}
          </p>
          <div className="julefilm__status">
            <span>
              Runde {playing.round} av {playing.total}
            </span>
            {guessing && (
              <span
                className={`julefilm__seconds ${left <= 10 ? 'julefilm__seconds--low' : ''}`}
                aria-live={left <= 10 ? 'polite' : 'off'}
              >
                {Math.ceil(left)} s
              </span>
            )}
          </div>

          {playing.phase === 'choose' && (
            <>
              <p className="julefilm__question" id="package-description">
                Velg et tidspunkt i filmen
              </p>
              <p className="julefilm__hint">
                Du får se bildet fra minuttet du velger. Klokka starter når
                bildet vises, og du kan bare velge én gang.
              </p>
              <div className="julefilm__options julefilm__options--time">
                {playing.minutes.map((minute) => (
                  <button
                    key={minute}
                    type="button"
                    disabled={busy}
                    onClick={() => choose(minute)}
                  >
                    {minute} min
                  </button>
                ))}
              </div>
            </>
          )}

          {guessing && (
            <>
              <div
                className="julefilm__timer"
                role="progressbar"
                aria-label="Tid igjen"
                aria-valuemin={0}
                aria-valuemax={guessing.seconds}
                aria-valuenow={Math.ceil(left)}
              >
                <span
                  style={{ width: `${(left / guessing.seconds) * 100}%` }}
                />
              </div>
              <img
                className={`julefilm__palette ${guessing.part === 1 ? 'julefilm__palette--colors' : ''}`}
                src={guessing.image}
                alt={
                  guessing.part === 1
                    ? 'Fargepaletten til en julefilm'
                    : `Bilde fra minutt ${guessing.minute} i en julefilm`
                }
              />
              <p className="julefilm__question" id="package-description">
                Hvilken julefilm er dette?
              </p>
              <div className="julefilm__options">
                {guessing.options.map((option) => (
                  <button
                    key={option}
                    type="button"
                    disabled={busy}
                    onClick={() => answer(option)}
                  >
                    {option}
                  </button>
                ))}
              </div>
            </>
          )}
        </div>
      )}

      {step === 'game' && view?.status === 'finished' && (
        <div role="status" className="julefilm__result">
          <p className="julefilm__score">
            {view.score} av {view.total} riktige
          </p>
          <ul className="julefilm__summary">
            {([1, 2] as const).map((part) => {
              const rounds = view.rounds.filter((r) => r.part === part);
              return (
                <li key={part}>
                  Del {part}: {rounds.filter((r) => r.correct).length} av{' '}
                  {rounds.length} riktige
                </li>
              );
            })}
          </ul>
          {view.submission?.alreadySubmitted ? (
            <p>
              Dette mobilnummeret har allerede deltatt. Det første resultatet er
              beholdt.
            </p>
          ) : (
            <>
              <h3>
                {!view.qualified
                  ? 'Ikke helt denne gangen'
                  : view.submission
                    ? `Du er med i trekningen, ${view.name}!`
                    : `Du klarte det, ${view.name}!`}
              </h3>
              {!view.qualified && (
                <p>
                  Du trengte {view.needed} av {view.total} riktige for å være
                  med i trekningen.
                </p>
              )}
              <p>
                {!view.submission
                  ? 'Resultatet ble ikke lagret. Prøv å lagre det igjen.'
                  : view.submission.preview
                    ? 'Lokal test: resultatet lagres ikke.'
                    : view.qualified
                      ? 'Resultatet er lagret. Vi tar kontakt på mobil hvis du vinner.'
                      : 'Resultatet er lagret.'}
              </p>
            </>
          )}
          <div className="julefilm__actions">
            {!view.submission ? (
              <button
                type="button"
                className="calendar-card__link"
                disabled={busy}
                onClick={() => retrySave(view)}
              >
                {busy ? 'Lagrer …' : 'Lagre på nytt'}
              </button>
            ) : (
              <>
                {view.qualified && (
                  <button
                    type="button"
                    className="calendar-card__link"
                    onClick={onComplete}
                  >
                    Ferdig
                  </button>
                )}
                <button
                  type="button"
                  className="calendar-card__link"
                  onClick={restart}
                >
                  Spill igjen
                </button>
              </>
            )}
          </div>
        </div>
      )}

      <p className="julefilm__feedback" role="status">
        {message}
      </p>
      {view?.status !== 'playing' && (
        <button
          type="button"
          className="calendar-card__link julefilm__back"
          onClick={onBack}
          disabled={busy}
        >
          Tilbake til pakken
        </button>
      )}
    </div>
  );
};
