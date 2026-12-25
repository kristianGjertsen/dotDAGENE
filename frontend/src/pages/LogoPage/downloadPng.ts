const PNG_WIDTH = 2000;

/** Gjør en SVG om til PNG med gjennomsiktig bakgrunn og laster den ned. */
export const downloadPng = async (svgUrl: string, fileName: string) => {
  const response = await fetch(svgUrl);
  if (!response.ok) throw new Error(`Kunne ikke hente ${svgUrl}`);

  const svg = new DOMParser().parseFromString(
    await response.text(),
    'image/svg+xml',
  ).documentElement;
  const [, , viewWidth, viewHeight] = (svg.getAttribute('viewBox') ?? '')
    .split(/[\s,]+/)
    .map(Number);
  const height = Math.round((PNG_WIDTH * viewHeight) / viewWidth);
  // Uten faste mål tegner ikke alle nettlesere SVG-en på et lerret.
  svg.setAttribute('width', `${PNG_WIDTH}`);
  svg.setAttribute('height', `${height}`);

  const image = new Image();
  image.src = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(
    new XMLSerializer().serializeToString(svg),
  )}`;
  await image.decode();

  const canvas = document.createElement('canvas');
  canvas.width = PNG_WIDTH;
  canvas.height = height;
  canvas.getContext('2d')?.drawImage(image, 0, 0, PNG_WIDTH, height);

  const link = document.createElement('a');
  link.href = canvas.toDataURL('image/png');
  link.download = fileName;
  link.click();
};
