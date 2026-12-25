import { useEffect, useState } from 'react';

const roundBackground = (svgText: string, rounding: number) => {
  const svg = new DOMParser().parseFromString(svgText, 'image/svg+xml');
  const background = svg.getElementById('bakgrunn');
  if (!background) throw new Error('Logoen mangler id="bakgrunn"');

  const shortestSide = Math.min(
    Number(background.getAttribute('width')),
    Number(background.getAttribute('height')),
  );
  background.setAttribute('rx', `${(shortestSide / 2) * (rounding / 100)}`);

  return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(
    new XMLSerializer().serializeToString(svg),
  )}`;
};

export const useRoundedLogo = (src: string, rounding: number) => {
  const [svgText, setSvgText] = useState<string>();
  const isRounded = rounding > 0;

  useEffect(() => {
    if (!isRounded) return;
    let isCurrent = true;
    fetch(src)
      .then((response) => {
        if (!response.ok) throw new Error(`Kunne ikke hente ${src}`);
        return response.text();
      })
      .then((text) => {
        if (isCurrent) setSvgText(text);
      })
      .catch(console.error);
    return () => {
      isCurrent = false;
    };
  }, [src, isRounded]);

  return isRounded && svgText ? roundBackground(svgText, rounding) : src;
};
