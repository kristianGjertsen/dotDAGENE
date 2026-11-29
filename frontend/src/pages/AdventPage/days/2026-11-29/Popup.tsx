import { DayPopupContent } from '../shared/DayPopupContent';
import type { DayPopupProps } from '../types';
import DotFisher from './dotFisher';
import background from './media/background.png';
import dotillionLogo from './media/dotillionLogo.png';
import './Dotillion.css';

export const Popup = (props: DayPopupProps) => (
  <DayPopupContent
    {...props}
    stickyFooter
    startLabel="Spill Dotillion"
    preview={
      <>
        <section
          className="dotillion__intro"
          aria-labelledby="dotillion-participation-title"
        >
          <h3 id="dotillion-participation-title" className="text-xl font-bold">
            Slik deltar du:
          </h3>
          <p className="mt-1 text-sm font-semibold text-[#a33330]">
            Du må gjøre begge deler for å være med i trekningen.
          </p>
          <ol className="mt-3 space-y-3">
            <li className="flex items-start gap-3">
              <span
                aria-hidden="true"
                className="flex size-8 shrink-0 items-center justify-center rounded-full bg-[#b6413e] font-bold text-white"
              >
                1
              </span>
              <div>
                <p className="font-medium">
                  På Instagram: Lik innlegget og tagg 2 personer
                </p>
                <a
                  href="https://www.instagram.com/p/DgUsUohF-J5/?img_index=1"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="mt-1 inline-block underline underline-offset-4 focus-visible:outline-2 focus-visible:outline-offset-4"
                >
                  Gå til Instagram ↗
                </a>
              </div>
            </li>
            <li className="flex items-center gap-3">
              <span
                aria-hidden="true"
                className="flex size-8 shrink-0 items-center justify-center rounded-full bg-[#b6413e] font-bold text-white"
              >
                2
              </span>
              <p className="font-medium">Her på siden: Spill Dotillion</p>
            </li>
          </ol>
        </section>
        <div
          className="dotillion dotillion__preview-container advent-popup__image"
          aria-hidden="true"
        >
          <div className="dotillion__preview-frame">
            <div className="dotillion__world dotillion__preview">
              <div
                className="dotillion__background"
                style={{ backgroundImage: `url(${background})` }}
              />
              <div className="relative z-10 flex flex-col items-center px-4 pt-4 sm:pt-10">
                <img
                  src={dotillionLogo}
                  alt=""
                  className="mb-4 h-auto w-64 sm:w-80"
                />
              </div>
              <div className="dotillion__fisher absolute right-1/2 w-[24%] max-w-[190px]">
                <DotFisher />
              </div>
            </div>
          </div>
        </div>
      </>
    }
  />
);
