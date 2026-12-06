import { DayPopupContent } from '../shared/DayPopupContent';
import type { DayPopupProps } from '../types';
import type { LetterState } from './logic';
import './Dodle.css';

const title: [string, LetterState][] = [
  ['d', 'correct'],
  ['o', 'present'],
  ['d', 'absent'],
  ['l', 'correct'],
  ['e', 'present'],
];

const Preview = () => (
  <div
    className="advent-popup__image dodle grid place-items-center bg-white px-6 py-10 sm:py-14"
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
);

export const Popup = (props: DayPopupProps) => (
  <DayPopupContent {...props} startLabel="Spill Dodle" preview={<Preview />} />
);
