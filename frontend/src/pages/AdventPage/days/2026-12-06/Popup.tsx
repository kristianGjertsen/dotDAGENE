import { DayPopupContent } from '../shared/DayPopupContent';
import type { DayPopupProps } from '../types';
import type { ReactNode } from 'react';
import type { LetterState } from './logic';
import './Dodle.css';

const title: [string, LetterState][] = [
  ['d', 'correct'],
  ['o', 'absent'],
  ['d', 'present'],
  ['l', 'absent'],
  ['e', 'correct'],
];

const Step = ({
  number,
  children,
}: {
  number: number;
  children: ReactNode;
}) => (
  <li className="flex items-start gap-3">
    <span
      aria-hidden="true"
      className="flex size-8 shrink-0 items-center justify-center rounded-full bg-[#b6413e] font-bold text-white"
    >
      {number}
    </span>
    <div className="pt-1">{children}</div>
  </li>
);

export const Popup = (props: DayPopupProps) => (
  <DayPopupContent
    {...props}
    stickyFooter
    startLabel="Spill Dodle"
    preview={
      <>
        <section
          className="px-6 py-5"
          aria-labelledby="dodle-participation-title"
        >
          <h3 id="dodle-participation-title" className="text-xl font-bold">
            Slik deltar du:
          </h3>
          <p className="mt-1 text-sm font-semibold text-[#a33330]">
            Du må gjøre begge deler for å være med i trekningen.
          </p>
          <ol className="mt-3 space-y-3">
            <Step number={1}>
              <p className="font-medium">
                På Instagram: Lik innlegget og tagg 1 person som{' '}
                <span className="underline underline-offset-4">
                  ikke følger dotDAGENE
                </span>
              </p>
              {props.entry.link && (
                <a
                  href={props.entry.link}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="mt-1 inline-block underline underline-offset-4 focus-visible:outline-2 focus-visible:outline-offset-4"
                >
                  Gå til Instagram ↗
                </a>
              )}
            </Step>
            <Step number={2}>
              <p className="font-medium">Spill Dodle</p>
            </Step>
          </ol>
        </section>
        <div
          className="advent-popup__image dodle mx-auto grid w-[calc(100%-3rem)] max-w-[580px] place-items-center border border-[#c5cbb9] bg-white px-6 py-10 sm:py-14"
          aria-hidden="true"
        >
          <div className="dodle__row w-full max-w-xs">
            {title.map(([letter, state], i) => (
              <span key={i} className="dodle__tile" data-state={state}>
                {letter}
              </span>
            ))}
          </div>
        </div>
      </>
    }
  />
);
