import { useEffect, useRef, useState, type CSSProperties } from 'react';
import { Snowflake } from 'lucide-react';
import './SnowOverlay.css';

interface SnowOverlayProps {
  count?: number;
  color?: string;
}

// Stable variation keeps the snow from jumping when the parent rerenders.
const variation = (index: number, seed: number) =>
  (((index + 1) * seed) % 101) / 101;

export const SnowOverlay = ({
  count = 45,
  color = 'var(--color-secondary)',
}: SnowOverlayProps) => {
  const overlay = useRef<HTMLDivElement>(null);
  const [height, setHeight] = useState(0);

  useEffect(() => {
    const element = overlay.current;
    if (!element) return;

    const observer = new ResizeObserver(([entry]) => {
      setHeight(entry.contentRect.height);
    });
    observer.observe(element);
    return () => observer.disconnect();
  }, []);

  return (
    <div
      ref={overlay}
      className="snow-overlay"
      aria-hidden="true"
      style={{ color }}
    >
      {Array.from(
        {
          length:
            height > 0 ? Math.min(150, Math.max(0, Math.floor(count) || 0)) : 0,
        },
        (_, index) => {
          // Keep each flake at a stable pixels-per-second speed on every page.
          const speed = 30 + variation(index, 37) * 40;
          const duration = (height + 80) / speed;

          return (
            <span
              key={index}
              className="snow-overlay__flake"
              style={
                {
                  left: `${variation(index, 61) * 100}%`,
                  opacity: 0.3 + variation(index, 43) * 0.5,
                  animationDuration: `${duration}s`,
                  animationDelay: `${-variation(index, 29) * duration}s`,
                  '--snow-drift': `${(variation(index, 17) - 0.5) * 120}px`,
                } as CSSProperties
              }
            >
              <Snowflake
                size={12 + variation(index, 53) * 20}
                strokeWidth={1.5}
              />
            </span>
          );
        },
      )}
    </div>
  );
};
