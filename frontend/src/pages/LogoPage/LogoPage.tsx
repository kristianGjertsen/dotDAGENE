import { useState } from 'react';
import { Button } from '../../components/Elements/Button';
import { AppLayout } from '../../components/Layout/AppLayout';
import { Footer } from '../../components/PageSections/Footer/Footer';
import { Header } from '../../components/PageSections/Header/Header';
import { downloadPng } from './downloadPng';
import { ownLogos, type LogoFile } from './logos';

const getExtension = (fileName: string) =>
  fileName.split('.').pop()?.toUpperCase();

const LogoCard = ({
  logo: { name, src, fileName },
  offerPng = false,
}: {
  logo: LogoFile;
  offerPng?: boolean;
}) => {
  const [hasError, setHasError] = useState(false);

  const handlePngDownload = async () => {
    setHasError(false);
    try {
      await downloadPng(src, fileName.replace(/\.svg$/, '.png'));
    } catch (error) {
      console.error(error);
      setHasError(true);
    }
  };

  return (
    <li className="flex flex-col border-3 border-black bg-white shadow-[8px_8px_0_0_rgba(0,0,0,0.1)]">
      <div className="flex h-48 items-center justify-center p-6">
        <img
          src={src}
          alt={`Logo: ${name}`}
          className="h-full w-full object-contain"
          loading="lazy"
        />
      </div>
      <div className="flex grow flex-col justify-between gap-4 border-t-3 border-black p-5">
        <h3 className="text-xl font-medium">{name}</h3>
        <div className="flex flex-wrap gap-3">
          <Button
            href={src}
            download={fileName}
            color="primary"
            size="xs"
            aria-label={`Last ned ${name} som ${getExtension(fileName)}`}
          >
            Last ned {getExtension(fileName)}
          </Button>
          {offerPng && (
            <Button
              color="white"
              size="xs"
              onClick={handlePngDownload}
              aria-label={`Last ned ${name} som PNG`}
            >
              Last ned PNG
            </Button>
          )}
        </div>
        {hasError && (
          <p role="alert" className="text-red-700">
            Klarte ikke å lage PNG. Prøv SVG i stedet.
          </p>
        )}
      </div>
    </li>
  );
};

export const LogoPage = () => (
  <>
    <Header />
    <AppLayout>
      <div className="px-3 py-16 sm:px-8 lg:px-12">
        <h1 className="text-center text-4xl font-medium md:text-5xl">Logoer</h1>

        <section className="mt-14">
          <h2 className="text-3xl font-medium">dotDAGENE</h2>
          <ul className="mt-6 grid gap-8 md:grid-cols-3">
            {ownLogos.map((logo) => (
              <LogoCard key={logo.fileName} logo={logo} offerPng />
            ))}
          </ul>
        </section>

      </div>
    </AppLayout>
    <Footer />
  </>
);
