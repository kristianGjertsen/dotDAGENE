import { useEffect, useState } from 'react';
import { AdventBanner } from './AdventBanner';
import { AdventPopup } from './AdventPopup';
import { Header } from '../../components/PageSections/Header/Header';
import { Footer } from '../../components/PageSections/Footer/Footer';
import { AppLayout } from '../../components/Layout/AppLayout';
import type { AdventEntry } from './types';
import entries from 'virtual:advent-entries';
import './AdventPage.css';

export const AdventPage = () => {
  const [selected, setSelected] = useState<AdventEntry | null>(null);
  useEffect(() => {
    if (!window.location.hash) return;
    document.getElementById(window.location.hash.slice(1))?.scrollIntoView();
  }, []);

  return (
    <>
      <Header />
      <AppLayout>
        <section className="advent-page" aria-label="Adventskalender 2026">
          <AdventBanner entries={entries} onSelect={setSelected} />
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
