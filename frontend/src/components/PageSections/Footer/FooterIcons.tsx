import type { ReactNode } from 'react';
import './FooterIcons.css';

// Tegningene er fra Lucide (lucide.dev, ISC). Animasjonene er tilpasset fra
// @animateicons/react og skrevet om til CSS.
// De spilles når en forelder med klassen `footer-icon-trigger` hovres.

type FooterIconProps = {
  size?: number;
  className?: string;
};

const IconFrame = ({
  name,
  size = 24,
  className = '',
  children,
}: FooterIconProps & { name: string; children: ReactNode }) => (
  <span
    aria-hidden="true"
    className={`footer-icon footer-icon--${name} inline-flex items-center justify-center ${className}`}
  >
    <svg
      xmlns="http://www.w3.org/2000/svg"
      className="shrink-0"
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      {children}
    </svg>
  </span>
);

export const InstagramIcon = (props: FooterIconProps) => (
  <IconFrame name="instagram" {...props}>
    <rect
      className="frame"
      width="20"
      height="20"
      x="2"
      y="2"
      rx="5"
      ry="5"
      pathLength={1}
    />
    <path
      className="lens"
      d="M16 11.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37z"
      pathLength={1}
    />
    <line className="flash" x1="17.5" x2="17.51" y1="6.5" y2="6.5" />
  </IconFrame>
);

export const LinkedinIcon = (props: FooterIconProps) => (
  <IconFrame name="linkedin" {...props}>
    <path
      className="letter"
      d="M16 8a6 6 0 0 1 6 6v7h-4v-7a2 2 0 0 0-2-2 2 2 0 0 0-2 2v7h-4v-7a6 6 0 0 1 6-6z"
      pathLength={1}
    />
    <rect className="stem" width="4" height="12" x="2" y="9" pathLength={1} />
    <circle className="stem" cx="4" cy="4" r="2" pathLength={1} />
  </IconFrame>
);

export const MailIcon = (props: FooterIconProps) => (
  <IconFrame name="mail" {...props}>
    <path className="flap" d="m22 7-8.991 5.727a2 2 0 0 1-2.009 0L2 7" />
    <rect x="2" y="4" width="20" height="16" rx="2" />
  </IconFrame>
);

export const MapPinIcon = (props: FooterIconProps) => (
  <IconFrame name="map-pin" {...props}>
    <path
      className="pin"
      d="M20 10c0 4.993-5.539 10.193-7.399 11.799a1 1 0 0 1-1.202 0C9.539 20.193 4 14.993 4 10a8 8 0 0 1 16 0"
    />
    <circle className="center" cx="12" cy="10" r="3" />
  </IconFrame>
);

const calendarDays = [14, 18].flatMap((y) =>
  [8, 12, 16].map((x) => ({ x, y })),
);

export const CalendarIcon = (props: FooterIconProps) => (
  <IconFrame name="calendar" {...props}>
    <path className="ring" d="M8 2v4" pathLength={1} />
    <path
      className="ring"
      d="M16 2v4"
      pathLength={1}
      style={{ animationDelay: '0.08s' }}
    />
    <rect
      className="sheet"
      width="18"
      height="18"
      x="3"
      y="4"
      rx="2"
      pathLength={1}
    />
    <path className="rule" d="M3 10h18" />
    {calendarDays.map(({ x, y }, index) => (
      <path
        key={`${x}-${y}`}
        className="day"
        d={`M${x} ${y}h.01`}
        style={{ animationDelay: `${0.38 + index * 0.06}s` }}
      />
    ))}
  </IconFrame>
);
