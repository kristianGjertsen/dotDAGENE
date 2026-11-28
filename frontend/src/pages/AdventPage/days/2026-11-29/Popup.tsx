import { DayPopupContent } from '../shared/DayPopupContent';
import type { DayPopupProps } from '../types';
import DotFisher from './dotFisher';
import background from './media/background.png';
import dotillionLogo from './media/dotillionLogo.png';
import './Dotillion.css';

export const Popup = (props: DayPopupProps) => (
  <DayPopupContent
    {...props}
    preview={
      <div className="dotillion advent-popup__image" aria-hidden="true">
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
    }
  />
);
