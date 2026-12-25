import type { Stand } from '../../../components/Elements/StandMap';
import companiesData from '../ParticipatingCompanies/Companies.json';

const logoUrls = import.meta.glob<string>('../ParticipatingCompanies/Logos/*', {
  eager: true,
  import: 'default',
  query: '?url',
});

// Stand 1 er først i listen, stand 2 er nummer to, og så videre.
const companyNames = [
  'Maritime Optima',
  'Bekk',
  'Politiets IT-enhet',
  'Skatteetaten',
  'Tet',
  'Norsk Regnesentral',
  'Tripletex',
  'Xledger',
  'Itera',
  'DIPS',
  'Mastercard',
  'dotDAGENE',
];

const getLogo = (companyName: string): Stand['logo'] => {
  const company = companiesData.companies.find(
    ({ name }) => name === companyName,
  );
  const src =
    company?.logo &&
    logoUrls[`../ParticipatingCompanies/Logos/${company.logo}`];
  return src ? { src, scale: company.logoScaleStand } : undefined;
};

export const stands: Record<string, Stand> = Object.fromEntries(
  companyNames.map((company, index) => [
    `stand-${index + 1}`,
    { label: String(index + 1), company, logo: getLogo(company) },
  ]),
);
