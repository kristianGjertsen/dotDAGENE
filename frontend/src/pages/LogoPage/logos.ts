import logoWithTagline from '../../assets/logos/dotDAGENEhovedlogo.svg';
import logoBlack from '../../assets/logos/hovedlogoHelsvart.svg';
import logoWhite from '../../assets/logos/hovedlogoHvit.svg';
import logoOnBlack from '../../assets/logos/hovedlogoSvart.svg';
import logoWithTaglineOnGreen from '../../assets/logos/hovedlogoUndertekstGronn.svg';
import iconWhite from '../../assets/logos/ikonHvit.svg';
import iconDark from '../../assets/logos/ikonMork.svg';
import iconOnBlack from '../../assets/logos/ikonSvart.svg';
import icon from '../../assets/logos/litenD.svg';
import iconOnGreen from '../../assets/logos/litenDfarget.svg';
import logo from '../../assets/logos/Logo_No_Text.svg';

export type LogoFile = {
  name: string;
  src: string;
  fileName: string;
  /** SVG-en har en bakgrunn med id="bakgrunn" som kan få runde hjørner. */
  hasBackground?: boolean;
  /** Hvit logo uten bakgrunn, som må vises på en mørk flate. */
  isWhite?: boolean;
};

export const ownLogos: LogoFile[] = [
  {
    name: 'Hovedlogo med undertekst',
    src: logoWithTagline,
    fileName: 'dotdagene-hovedlogo.svg',
  },
  {
    name: 'Hovedlogo med undertekst på grønn bakgrunn',
    src: logoWithTaglineOnGreen,
    fileName: 'dotdagene-hovedlogo-gronn.svg',
    hasBackground: true,
  },
  {
    name: 'Hovedlogo uten undertekst',
    src: logo,
    fileName: 'dotdagene-logo.svg',
  },
  {
    name: 'Hovedlogo uten undertekst på svart bakgrunn',
    src: logoOnBlack,
    fileName: 'dotdagene-logo-svart.svg',
    hasBackground: true,
  },
  {
    name: 'Hvit hovedlogo uten bakgrunn',
    src: logoWhite,
    fileName: 'dotdagene-logo-hvit.svg',
    isWhite: true,
  },
  {
    name: 'Helsvart hovedlogo uten bakgrunn',
    src: logoBlack,
    fileName: 'dotdagene-logo-helsvart.svg',
  },
  { name: 'Ikon', src: icon, fileName: 'dotdagene-ikon.svg' },
  {
    name: 'Ikon med mørk prikk',
    src: iconDark,
    fileName: 'dotdagene-ikon-mork.svg',
  },
  {
    name: 'Ikon på grønn bakgrunn',
    src: iconOnGreen,
    fileName: 'dotdagene-ikon-gronn.svg',
    hasBackground: true,
  },
  {
    name: 'Ikon på svart bakgrunn',
    src: iconOnBlack,
    fileName: 'dotdagene-ikon-svart.svg',
    hasBackground: true,
  },
  {
    name: 'Hvitt ikon uten bakgrunn',
    src: iconWhite,
    fileName: 'dotdagene-ikon-hvit.svg',
    isWhite: true,
  },
];
