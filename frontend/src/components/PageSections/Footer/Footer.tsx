import { useRef, type ReactNode } from 'react';
import type { IconHandle } from '@animateicons/react';
import {
  CalendarDays,
  Instagram,
  Linkedin,
  Mail,
  MapPinIcon,
} from '@animateicons/react/lucide';
import AnimatedLogo from './AnimatedLogo';
import { FooterPattern } from './FooterPattern';

const socialLinks = [
  { href: 'https://www.instagram.com/dotdagene/', icon: Instagram },
  { href: 'https://www.linkedin.com/company/dotdagene/', icon: Linkedin },
];

const ContactItem = ({
  icon: Icon,
  href,
  external = false,
  children,
}: {
  icon: typeof Mail;
  href?: string;
  external?: boolean;
  children: ReactNode;
}) => {
  const iconRef = useRef<IconHandle>(null);

  return (
    <div
      className="flex w-full max-w-[220px] flex-col items-center"
      onMouseEnter={() => iconRef.current?.startAnimation()}
      onMouseLeave={() => iconRef.current?.stopAnimation()}
    >
      <Icon
        ref={iconRef}
        size={35}
        className="text-tertiary mb-2 h-8 w-8 shrink-0"
      />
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
              <a key={href} href={href} target="_blank" rel="noreferrer">
                <Icon size={35} />
              </a>
            ))}
          </div>
        </section>
      </div>

      <section className="flex flex-col items-center justify-center gap-5 text-center text-gray-100 md:flex-row md:items-stretch md:gap-20">
        <ContactItem icon={Mail} href="mailto:kontakt@dotdagene.no">
          kontakt@dotdagene.no
        </ContactItem>
        <ContactItem
          icon={MapPinIcon}
          href="https://link.mazemap.com/aev0cjsq"
          external
        >
          Realfagbygget U1 NTNU Gløshaugen, Trondheim
        </ContactItem>
        <ContactItem icon={CalendarDays}>9. februar 2027</ContactItem>
      </section>

      <p className="w-full pt-2 text-center text-gray-100">© 2026 dotDAGENE</p>
    </section>
  </FooterPattern>
);
