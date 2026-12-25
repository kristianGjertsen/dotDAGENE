import type { ReactNode } from 'react';
import { Link } from 'react-router-dom';

const contactLinkClasses =
  'underline decoration-2 decoration-black underline-offset-4 hover:text-primary hover:decoration-primary transition-colors duration-150';

type FaqItem = {
  question: string;
  answer: ReactNode;
};

//FAQ-innhold for studenter og bedrifter
export const faqsForStudents: FaqItem[] = [
  {
    question: 'Hvem kan delta som student på dotDAGENE?',
    answer:
      'Arrangementet er åpent for alle studenter ved NTNU som er nysgjerrige på IT, teknologi og digitalisering.',
  },
  {
    question: 'Må jeg melde meg på for å besøke standene?',
    answer:
      'Nei, som student trenger du bare å møte opp på dagen. Det er gratis å delta, og du kan gå inn og ut av arrangementet som du vil.',
  },
  {
    question: 'Hvordan holder jeg meg oppdatert som student?',
    answer:
      'Følg med på nettsiden og våre kanaler for oppdateringer. Vi legger også ut viktig informasjon via linjeforeningene og relevante grupper.',
  },
  {
    question: 'Hvorfor skal jeg delta på dotDAGENE?',
    answer:
      'dotDAGENE gir deg muligheten til å møte spennende bedrifter, lære om karrieremuligheter og få innsikt i bransjen. Det er en god anledning til å knytte kontakter og utforske fremtidige jobbmuligheter.',},
];
//FAQ-innhold for bedrifter
export const faqsForCompanies: FaqItem[] = [
  {
    question: 'Hvilke studenter kan vi forvente å møte på dotDAGENE?',
    answer:
      'Dere kan forvente å møte studenter fra informatikk og andre relevante studieretninger ved NTNU, med interesse for IT, teknologi og digitalisering.',
  },
  {
    question: 'Hvem kan delta som bedrift på dotDAGENE?',
    answer:
      'dotDAGENE er åpent for bedrifter innen IT, teknologi og digitalisering som ønsker å møte studenter ved NTNU. Ta kontakt via interesseskjemaet for mer informasjon.',
  },
  {
    question: 'Hvordan booker vi stand?',
    answer: (
      <>
        Bedrifter kan melde interesse via{' '}
        <Link to="/kontakt" className={contactLinkClasses}>
          interesseskjemaet
        </Link>{' '}
        eller e-post. Vi følger opp med praktisk informasjon, standplassering
        og avtale om videre samarbeid.
      </>
    ),
  },
  {
    question: 'Hvordan får vi beskjed om viktige frister?',
    answer:
      'Vi sender ut informasjon på e-post til alle påmeldte bedrifter, og holder nettsiden oppdatert med praktiske detaljer og frister.',
  },
  {
    question: 'Hvor mye koster det å delta som bedrift?',
    answer: (
      <>
        Pris og pakker tilpasses størrelsen på bedriften og hvordan dere ønsker
        å delta. Ta kontakt med oss via{' '}
        <Link to="/kontakt" className={contactLinkClasses}>
          interesseskjemaet
        </Link>
        , så finner vi en løsning som passer dere.
      </>
    ),
  },
];

export { contactLinkClasses };
