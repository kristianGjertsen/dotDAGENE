import logoWithTagline from '../../assets/logos/dotDAGENEhovedlogo.svg';
import logoOnBlack from '../../assets/logos/hovedlogoSvart.svg';
import logoWithTaglineOnGreen from '../../assets/logos/hovedlogoUndertekstGronn.svg';
import iconDark from '../../assets/logos/ikonMork.svg';
import iconOnBlack from '../../assets/logos/ikonSvart.svg';
import icon from '../../assets/logos/litenD.svg';
import iconOnGreen from '../../assets/logos/litenDfarget.svg';
import logo from '../../assets/logos/Logo_No_Text.svg';

export type LogoFile = {
  name: string;
  src: string;
  fileName: string;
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
  },
  {
    name: 'Ikon på svart bakgrunn',
    src: iconOnBlack,
    fileName: 'dotdagene-ikon-svart.svg',
  },
];
