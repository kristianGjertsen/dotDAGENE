import { useState, type ElementType, type PropsWithChildren, type ReactNode } from 'react';
import { colorMap, type color } from '../../lib/colors';
import {
  backgroundPatternOpacity,
  type BackgroundPatternVariant,
} from '../../lib/backgroundPattern';
import backgroundImage from '../../assets/backgroundInv.svg';

type InfoWithButtonProps = PropsWithChildren<{
  title: string;
  color: color;
  backImg?: boolean | BackgroundPatternVariant;
  textColor?: 'white' | 'black';
  icon?: ElementType;
  button?: ReactNode;
  className?: string;
}>;

export const InfoWithButton = ({
  title,
  children,
  color,
  backImg = false,
  textColor,
  icon: Icon,
  button,
  className = '',
}: InfoWithButtonProps) => {
  const [rotated] = useState(() => Math.random() < 0.5);

  const darkText = ['tertiary', 'quaternary', 'white'].includes(color);
  const textClass =
    (textColor ?? (darkText ? 'black' : 'white')) === 'black'
      ? 'text-black'
      : 'text-white';

  const variant =
    backImg === true ? (color === 'white' ? 'white' : 'green') : backImg;

  const opacity = variant ? backgroundPatternOpacity.infoCard[variant] ?? 0 : 0;

  return (
    <section
      className={`relative flex h-full min-w-0 flex-1 basis-0 flex-col
        items-center justify-center gap-4 border-2 border-black p-6 pb-12
        text-center ${colorMap.get(color) ?? ''} ${textClass} ${className}`}
    >
      {opacity > 0 && (
        <div
          aria-hidden="true"
          className={`absolute inset-0 bg-cover bg-center ${rotated ? 'rotate-180' : ''}`}
          style={{ backgroundImage: `url(${backgroundImage})`, opacity }}
        />
      )}

      {Icon && <Icon className="relative z-10 h-16 w-16" />}
      <h2 className="relative z-10 text-2xl font-medium">{title}</h2>
      <div className="relative z-10">{children}</div>

      {button && (
        <div className="absolute bottom-0 left-1/2 z-10 -translate-x-1/2 translate-y-1/2">
          {button}
        </div>
      )}
    </section>
  );
};