import { DayPopupContent } from '../shared/DayPopupContent';
import type { DayPopupProps } from '../types';
import bunnpris from './media/bunnpris.svg';

const Prize = () => (
  <section
    aria-label="Premie: 1 vinner av et gavekort på 200 kroner hos Bunnpris"
    className="advent-popup__image bg-white"
  >
    <div className="flex flex-col items-center px-6 py-10 text-center text-black sm:py-14">
      <p
        aria-hidden="true"
        className="text-8xl leading-none font-black text-[#a33330] sm:text-9xl"
      >
        1
      </p>
      <p
        aria-hidden="true"
        className="mt-2 text-3xl font-black tracking-wide sm:text-4xl"
      >
        VINNER
      </p>
      <p aria-hidden="true" className="mt-1 text-xl font-medium sm:text-2xl">
        200 kr gavekort
      </p>
      <img
        src={bunnpris}
        alt=""
        className="mt-5 h-auto w-56 sm:w-72"
        width={127}
        height={25}
      />
    </div>
  </section>
);

export const Popup = (props: DayPopupProps) => (
  <DayPopupContent {...props} preview={<Prize />} />
);
