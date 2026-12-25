import type { ReactNode } from 'react';
import { event, venue } from '../../../lib/event';
import AnimatedLogo from './AnimatedLogo';
import {
  CalendarIcon,
  InstagramIcon,
  LinkedinIcon,
  MailIcon,
  MapPinIcon,
} from './FooterIcons';
import { FooterPattern } from './FooterPattern';

const socialLinks = [
  { href: 'https://www.instagram.com/dotdagene/', icon: InstagramIcon },
  { href: 'https://www.linkedin.com/company/dotdagene/', icon: LinkedinIcon },
];

const ContactItem = ({
  icon: Icon,
  href,
  external = false,
  children,
}: {
  icon: typeof MailIcon;
  href?: string;
  external?: boolean;
  children: ReactNode;
}) => {
  return (
    <div className="footer-icon-trigger flex w-full max-w-[220px] flex-col items-center">
      <Icon size={35} className="text-tertiary h-8 w-8 shrink-0 mb-2" />
      {href ? (
        <a
          href={href}
          target={external ? '_blank' : undefined}
          rel={external ? 'noreferrer' : undefined}
          className="hover:text-tertiary transition-colors duration-150"
        >
          {children}
        </a>
      ) : (
        <p>{children}</p>
      )}
    </div>
  );
};

export const Footer = () => (
  <FooterPattern>
    <section className="footer-pattern__content relative z-10 mx-auto flex w-full max-w-[1400px] flex-col gap-8 px-8 pt-14 pb-4 sm:px-12 sm:pt-12 lg:px-16 lg:pt-10">
      <div className="flex flex-col gap-8 border-b-1 border-gray-100/80 pb-5 md:flex-row md:items-start md:justify-between">
        <section className="max-w-md">
          <AnimatedLogo className="md:mb-4" />
          <p className="mt-4 max-w-sm text-gray-100 md:text-xl">
            NTNUs nyeste karrieredag innen digitalisering og teknologi.
          </p>
        </section>

        <section className="flex flex-col gap-3 text-gray-100">
          <h2 className="text-lg md:text-2xl">Følg oss</h2>
          <div className="flex w-full gap-4">
            {socialLinks.map(({ href, icon: Icon }) => (
              <a key={href} href={href} target="_blank" rel="noreferrer" className="footer-icon-trigger">
                <Icon size={35} />
              </a>
            ))}
          </div>
        </section>
      </div>

      <section className="flex flex-col items-center justify-center gap-5 text-center text-gray-100 md:flex-row md:items-stretch md:gap-20">
        <ContactItem icon={MailIcon} href="mailto:kontakt@dotdagene.no">
          kontakt@dotdagene.no
        </ContactItem>
        <ContactItem icon={MapPinIcon} href={venue.mapUrl} external>
          {venue.building} {venue.room} NTNU {venue.campus}, {venue.city}
        </ContactItem>
        <ContactItem icon={CalendarIcon}>{event.date}</ContactItem>
      </section>

      <p className="w-full pt-2 text-center text-gray-100">© 2026 dotDAGENE</p>
    </section>
  </FooterPattern>
);
