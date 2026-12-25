import { useState } from 'react';
import { Button } from '../../components/Elements/Button';
import { AppLayout } from '../../components/Layout/AppLayout';
import { Footer } from '../../components/PageSections/Footer/Footer';
import { Header } from '../../components/PageSections/Header/Header';
import { downloadPng } from './downloadPng';
import { ownLogos, type LogoFile } from './logos';
import { useRoundedLogo } from './useRoundedLogo';

const getExtension = (fileName: string) =>
  fileName.split('.').pop()?.toUpperCase();

/** Rutemønsteret viser at logoen er gjennomsiktig. */
const getPreviewBackground = (hasBackground = false, isWhite = false) => {
  if (hasBackground) return '';
  return `bg-[length:12px_12px] ${
    isWhite
      ? 'bg-[repeating-conic-gradient(#333_0%_25%,#404040_0%_50%)]'
      : 'bg-[repeating-conic-gradient(#f0f0f0_0%_25%,#fafafa_0%_50%)]'
  }`;
};

const LogoCard = ({
  logo: {
    name,
    src: originalSrc,
    fileName: originalFileName,
    hasBackground,
    isWhite,
  },
  offerPng = false,
}: {
  logo: LogoFile;
  offerPng?: boolean;
}) => {
  const [hasError, setHasError] = useState(false);
  const [rounding, setRounding] = useState(0);
  const src = useRoundedLogo(originalSrc, hasBackground ? rounding : 0);
  const fileName =
    src === originalSrc
      ? originalFileName
      : originalFileName.replace(/\.svg$/, '-rounded.svg');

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
      <div
        className={`flex h-36 items-center justify-center p-4 ${getPreviewBackground(hasBackground, isWhite)}`}
      >
        <img
          src={src}
          alt={`Logo: ${name}`}
          className="h-full w-full object-contain"
          loading="lazy"
        />
      </div>
      <div className="flex grow flex-col justify-between gap-3 border-t-3 border-black p-4">
        <h3 className="text-xl font-medium">{name}</h3>
        {hasBackground && (
          <label className="flex items-center gap-3">
            <span className="shrink-0">Rounded</span>
            <input
              type="range"
              min={0}
              max={100}
              value={rounding}
              onChange={(event) => setRounding(event.target.valueAsNumber)}
              aria-label={`Runde hjørner på ${name}`}
              aria-valuetext={`${rounding} prosent`}
              className="accent-primary h-6 w-full min-w-0 cursor-pointer"
            />
            <span className="w-12 shrink-0 text-right">{rounding} %</span>
          </label>
        )}
        <div className="flex flex-wrap justify-between gap-2">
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
          <ul className="mt-6 grid gap-8 lg:grid-cols-2 xl:grid-cols-3">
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
