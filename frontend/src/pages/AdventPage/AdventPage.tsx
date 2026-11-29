import { useEffect, useState } from 'react';
import { AdventBanner } from './AdventBanner';
import { AdventPopup } from './AdventPopup';
import { Header } from '../../components/PageSections/Header/Header';
import { Footer } from '../../components/PageSections/Footer/Footer';
import { AppLayout } from '../../components/Layout/AppLayout';
import type { AdventEntry } from './types';
import './AdventPage.css';

export const AdventPage = () => {
  const [selected, setSelected] = useState<AdventEntry | null>(null);
  const [entries, setEntries] = useState<AdventEntry[]>([]);
  const [state, setState] = useState<'loading' | 'ready' | 'error'>('loading');
  const [attempt, setAttempt] = useState(0);
  useEffect(() => {
    if (state !== 'ready' || !window.location.hash) return;
    document.getElementById(window.location.hash.slice(1))?.scrollIntoView();
  }, [state]);

  useEffect(() => {
    const controller = new AbortController();
    fetch('/api/advent', { signal: controller.signal })
      .then(async (response) => {
        if (!response.ok) throw new Error('Could not load calendar');
        const data: AdventEntry[] = await response.json();
        setEntries(data);
        setState('ready');
      })
      .catch(() => {
        if (!controller.signal.aborted) setState('error');
      });
    return () => controller.abort();
  }, [attempt]);

  return (
    <>
      <Header />
      <AppLayout>
        <section className="advent-page" aria-label="Adventskalender 2026">
          {state === 'loading' && <p role="status">Henter pakkene …</p>}
          {state === 'error' && (
            <div role="alert" className="advent-page__notice">
              <p>Vi fikk ikke hentet kalenderen. Prøv igjen om litt.</p>
              <button
                onClick={() => {
                  setState('loading');
                  setAttempt(attempt + 1);
                }}
              >
                Prøv igjen
              </button>
            </div>
          )}
          {state === 'ready' && (
            <AdventBanner entries={entries} onSelect={setSelected} />
          )}
          {selected && (
            <AdventPopup
              key={selected.date}
              entry={selected}
              onClose={() => setSelected(null)}
            />
          )}
        </section>
      </AppLayout>
      <Footer />
    </>
  );
};
