import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { createWaveSimulation, type Side } from './waveSimulation';

type ToggleSliderOption<T extends string> = {
  value: T;
  label: string;
};

type ToggleSliderProps<T extends string> = {
  options: [ToggleSliderOption<T>, ToggleSliderOption<T>];
  value: T;
  onChange: (value: T) => void;
  ariaLabel?: string;
};

const MAX_FRAME_SECONDS = 1 / 30;
const SIMULATION_STEP = 1 / 240;

const labelClasses =
  'flex items-center justify-center px-2 py-2 text-center text-base font-semibold sm:px-8 sm:text-lg';

/**
 * Bryter der væske skyller over til det valgte alternativet. Væsken er et grønt
 * lag med hvit tekst som klippes til simuleringens form, så teksten skifter
 * farge akkurat der væsken er. Formen skrives rett til DOM-en for å unngå en React-render per bilde.
 */
export function ToggleSlider<T extends string>({
  options,
  value,
  onChange,
  ariaLabel,
}: ToggleSliderProps<T>) {
  const side: Side = options[1].value === value ? 1 : 0;
  const [simulation] = useState(() => {
    const initial = createWaveSimulation();
    initial.snap(side);
    return initial;
  });
  const containerRef = useRef<HTMLDivElement>(null);
  const fluidRef = useRef<HTMLDivElement>(null);
  const outlineRef = useRef<SVGPathElement>(null);
  const drawRef = useRef(() => {});

  useLayoutEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    let width = 0;
    let height = 0;
    drawRef.current = () => {
      const path = simulation.path(width, height);
      fluidRef.current?.style.setProperty('clip-path', `path("${path}")`);
      outlineRef.current?.setAttribute('d', path);
    };
    const measure = () => {
      width = container.clientWidth;
      height = container.clientHeight;
      drawRef.current();
    };

    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(container);
    return () => observer.disconnect();
  }, [simulation]);

  useEffect(() => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      simulation.snap(side);
      drawRef.current();
      return;
    }

    let frame = 0;
    let previous: number | null = null;
    const tick = (now: number) => {
      const elapsed =
        previous === null
          ? 0
          : Math.min((now - previous) / 1000, MAX_FRAME_SECONDS);
      previous = now;

      // Små, like steg gir samme bevegelse på 60 Hz- og 120 Hz-skjermer.
      let remaining = elapsed;
      let settled = false;
      while (remaining > 0 && !settled) {
        const dt = Math.min(remaining, SIMULATION_STEP);
        settled = simulation.step(dt, side);
        remaining -= dt;
      }

      if (settled) simulation.snap(side);
      drawRef.current();
      if (!settled) frame = requestAnimationFrame(tick);
    };

    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [side, simulation]);

  const labels = options.map((option) => (
    <span key={option.value} className={labelClasses}>
      {option.label}
    </span>
  ));

  return (
    <div
      ref={containerRef}
      className="relative mt-4 w-full max-w-md overflow-hidden border-3 border-black bg-white shadow-[6px_6px_0_0_rgba(0,0,0,0.15)] select-none"
      role="group"
      aria-label={ariaLabel}
    >
      <div aria-hidden="true" className="grid grid-cols-2 text-black">
        {labels}
      </div>
      <div
        ref={fluidRef}
        aria-hidden="true"
        className="bg-primary pointer-events-none absolute inset-0 grid grid-cols-2 text-white"
      >
        {labels}
      </div>
      <svg
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 h-full w-full"
      >
        <path
          ref={outlineRef}
          fill="none"
          stroke="black"
          strokeWidth={3}
          strokeLinejoin="round"
        />
      </svg>
      <div className="absolute inset-0 grid grid-cols-2">
        {options.map((option) => (
          <button
            key={option.value}
            type="button"
            aria-pressed={option.value === value}
            onClick={() => onChange(option.value)}
            className="cursor-pointer outline-offset-[-7px] outline-black focus-visible:outline-2"
          >
            <span className="sr-only">{option.label}</span>
          </button>
        ))}
      </div>
    </div>
  );
}
