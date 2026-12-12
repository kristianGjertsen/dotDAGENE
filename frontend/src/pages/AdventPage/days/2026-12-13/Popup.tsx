import { DayPopupContent } from '../shared/DayPopupContent';
import type { DayPopupProps } from '../types';
import klappbrett from './media/klappbrett.png';

export const Popup = (props: DayPopupProps) => (
  <DayPopupContent
    {...props}
    stickyFooter
    startLabel="Spill Gjett julefilmen"
    preview={
      <div
        className="advent-popup__image mx-auto w-[calc(100%-3rem)] max-w-[580px] border border-[#c5cbb9] bg-white px-6 py-10 sm:py-14"
        aria-hidden="true"
      >
        <div className="flex flex-col items-center gap-4 text-center">
          <img
            src={klappbrett}
            alt=""
            className="h-auto w-32 sm:w-40"
            width={426}
            height={480}
          />
          <p className="text-2xl font-black text-black sm:text-3xl">
            Hvilken julefilm er dette?
          </p>
        </div>
      </div>
    }
  />
);
