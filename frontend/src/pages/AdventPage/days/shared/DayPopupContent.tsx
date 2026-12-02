import type { DayPopupProps } from '../types';
import type { ReactNode } from 'react';

export const DayPopupContent = ({
  entry,
  onStart,
  onClose,
  preview,
  stickyFooter = false,
  startLabel = 'Start challenge',
}: DayPopupProps & {
  preview?: ReactNode;
  stickyFooter?: boolean;
  startLabel?: string;
}) => (
  <>
    {entry.status === 'published' &&
      (preview ?? (
        <div className="advent-popup__image aspect-video" aria-hidden="true" />
      ))}
    <div
      className={[
        'advent-popup__body',
        stickyFooter ? 'advent-popup__body--sticky' : '',
      ]
        .filter(Boolean)
        .join(' ')}
    >
      <h2 id="package-title">{entry.title}</h2>
      <p id="package-description">{entry.description}</p>
      {entry.status === 'published' &&
        (onStart ? (
          <button
            type="button"
            className="calendar-card__link"
            onClick={onStart}
          >
            {startLabel}
          </button>
        ) : (
          entry.link && (
            <a
              className="calendar-card__link"
              href={entry.link}
              {...(/^https?:\/\//.test(entry.link)
                ? { target: '_blank', rel: 'noopener noreferrer' }
                : {})}
              onClick={onClose}
            >
              {entry.linkLabel}
            </a>
          )
        ))}
      {entry.status === 'finished' && (
        <p className="calendar-card__closed">
          Denne luken er avsluttet.
        </p>
      )}
    </div>
  </>
);
