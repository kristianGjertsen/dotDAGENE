import { useEffect, useRef, useState } from 'react';
import { CompanyLogo } from './CompanyLogo';

export type Stand = {
  label: string;
  company: string;
  logo?: { src: string; scale?: number };
};

type StandMapProps = {
  title: string;
  description: string;
  /** Kart der hver stand er et element med klassen `hotspot` og en unik id. */
  svgUrl: string;
  /** Standene, med id-ene fra kartet som nøkler. */
  stands: Record<string, Stand>;
  showLogos?: boolean;
  className?: string;
};

type ActiveStand = {
  stand: Stand;
  /** Null på berøringsskjerm: da vises en fast boks under kartet. */
  position: { left: number; top: number; transform: string } | null;
};

const EDGE_PADDING = 12;
/** Avstand mellom standen og boksen. Skyggen under boksen er 6px. */
const TOOLTIP_GAP = 14;
/** Plassen boksen trenger over standen. Ellers vises den under. */
const TOOLTIP_SPACE = 160;

const clamp = (value: number, min: number, max: number) =>
  Math.min(Math.max(value, min), max);

const supportsHover = () =>
  window.matchMedia('(hover: hover) and (pointer: fine)').matches;

export const StandMap = ({
  title,
  description,
  svgUrl,
  stands,
  showLogos = false,
  className = '',
}: StandMapProps) => {
  const mapRef = useRef<HTMLDivElement>(null);
  const [active, setActive] = useState<ActiveStand | null>(null);
  const [hasError, setHasError] = useState(false);
  const tooltipWidth = showLogos ? 320 : 260;

  useEffect(() => {
    // Avbryter både nedlastingen og alle lytterne når kartet fjernes.
    const controller = new AbortController();
    const { signal } = controller;

    const getPosition = (hotspot: Element, map: Element) => {
      const mapRect = map.getBoundingClientRect();
      const standRect = hotspot.getBoundingClientRect();
      const inset = tooltipWidth / 2 + EDGE_PADDING;
      const left = clamp(
        standRect.left + standRect.width / 2 - mapRect.left,
        inset,
        mapRect.width - inset,
      );
      const standTop = standRect.top - mapRect.top;

      return standTop >= TOOLTIP_SPACE
        ? {
            left,
            top: standTop - TOOLTIP_GAP,
            transform: 'translate(-50%, -100%)',
          }
        : {
            left,
            top: standTop + standRect.height + TOOLTIP_GAP,
            transform: 'translateX(-50%)',
          };
    };

    const loadMap = async () => {
      const response = await fetch(svgUrl, { signal });
      if (!response.ok) {
        throw new Error(
          `Kunne ikke laste standkart (status ${response.status})`,
        );
      }
      const svgText = await response.text();
      const map = mapRef.current;
      if (!map || signal.aborted) return;
      map.innerHTML = svgText;

      map.querySelectorAll('.hotspot').forEach((hotspot) => {
        const stand = stands[hotspot.id];
        if (!stand) return;

        const show = () =>
          setActive({
            stand,
            position: supportsHover() ? getPosition(hotspot, map) : null,
          });

        hotspot.addEventListener('mouseenter', show, { signal });
        hotspot.addEventListener('click', show, { signal });
        hotspot.addEventListener('mouseleave', () => setActive(null), {
          signal,
        });
      });
    };

    loadMap().catch((error) => {
      if (signal.aborted) return;
      console.error(error);
      setHasError(true);
    });

    return () => controller.abort();
  }, [svgUrl, stands, tooltipWidth]);

  return (
    <div className={`relative mx-auto mb-20 max-w-4xl ${className}`}>
      <h2 className="text-center text-4xl font-medium">{title}</h2>
      <p className="p-4 text-center text-base font-medium text-slate-600">
        {description}
      </p>

      {/* Kartfilene har en blå hover-farge som ikke skal vises. */}
      <div className="relative">
        <div
          ref={mapRef}
          className="w-full [&_.hotspot]:fill-transparent! [&_svg]:h-auto [&_svg]:w-full"
        />

        {active?.position && (
          <div
            className="pointer-events-none absolute z-10 border-3 border-black bg-white px-5 py-4 text-sm shadow-[6px_6px_0px_#000]"
            style={{
              ...active.position,
              width: tooltipWidth,
            }}
          >
            <StandInfo
              stand={active.stand}
              showLogo={showLogos}
              logoClassName="justify-center"
            />
          </div>
        )}
      </div>

      {hasError && (
        <div className="absolute top-4 left-4 bg-red-100 px-3 py-2 text-sm text-red-700 shadow">
          Kunne ikke laste standkart akkurat nå.
        </div>
      )}

      {active && !active.position && (
        <div className="mt-6 w-full border-3 border-black bg-white px-5 py-4 text-sm shadow-[6px_6px_0px_#000]">
          <StandInfo
            stand={active.stand}
            showLogo={showLogos}
            logoClassName="justify-start"
          />
        </div>
      )}
    </div>
  );
};

const StandInfo = ({
  stand,
  showLogo,
  logoClassName,
}: {
  stand: Stand;
  showLogo: boolean;
  logoClassName: string;
}) => (
  <>
    <div className="text-base font-semibold">Stand {stand.label}</div>
    <div className="text-slate-700">{stand.company}</div>
    {showLogo &&
      (stand.logo ? (
        <div className={`mt-3 flex items-center ${logoClassName}`}>
          <CompanyLogo
            src={stand.logo.src}
            alt={stand.company}
            scale={stand.logo.scale}
            frameClassName="h-12 max-w-[220px]"
            imageClassName="h-full w-full"
          />
        </div>
      ) : (
        <div className="mt-2 text-xs text-gray-500">Logo ikke tilgjengelig</div>
      ))}
  </>
);
