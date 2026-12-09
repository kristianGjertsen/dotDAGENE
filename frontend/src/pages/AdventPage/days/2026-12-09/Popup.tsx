import { DayPopupContent } from '../shared/DayPopupContent';
import type { DayPopupProps } from '../types';
import grip from './media/grip.png';

const Prize = () => (
  <section
    aria-label="Premie: 2 vinnere av dagspass og leieutstyr for 2 personer hos Grip Klatring"
    className="advent-popup__image bg-white"
  >
    <div className="flex flex-col items-center px-6 py-10 text-center text-black sm:py-14">
      <p
        aria-hidden="true"
        className="text-8xl leading-none font-black text-[#a33330] sm:text-9xl"
      >
        2
      </p>
      <p
        aria-hidden="true"
        className="mt-2 text-3xl font-black tracking-wide sm:text-4xl"
      >
        VINNERE
      </p>
      <p aria-hidden="true" className="mt-1 text-xl font-medium sm:text-2xl">
        Dagspass og leieutstyr
        <br />
        for 2 personer
      </p>
      <img
        src={grip}
        alt=""
        className="mt-5 h-auto w-28 sm:w-32"
        width={720}
        height={400}
      />
      <p aria-hidden="true" className="mt-2 text-2xl font-semibold sm:text-3xl">
        Grip Klatring
      </p>
    </div>
  </section>
);

export const Popup = (props: DayPopupProps) => (
  <DayPopupContent {...props} preview={<Prize />} />
);
