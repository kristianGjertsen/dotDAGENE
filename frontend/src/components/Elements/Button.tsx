import type { ComponentPropsWithoutRef } from 'react';
import { Link } from 'react-router-dom';
import { colorMap, type color } from '../../lib/colors';

const sizeClasses = {
  xs: 'px-3 py-1.5 text-base',
  sm: 'px-4 py-2 text-lg',
  md: 'px-5 py-2.5 text-xl',
  lg: 'px-6 py-3 text-2xl',
  xl: 'px-8 py-4 text-3xl',
};

type ButtonProps = {
  color: color;
  size?: keyof typeof sizeClasses;
} & (
  | (ComponentPropsWithoutRef<'button'> & { href?: never })
  | (ComponentPropsWithoutRef<'a'> & { href: string; disabled?: never })
);

export const Button = ({
  children,
  color,
  size = 'lg',
  className = '',
  ...props
}: ButtonProps) => {
  const textColor = ['tertiary', 'quaternary', 'white'].includes(color)
    ? 'text-black'
    : 'text-white';
  const outerClassName = `group relative inline-block cursor-pointer select-none whitespace-nowrap ${className}`;
  const content = (
    <>
      <span aria-hidden="true" className="absolute inset-0 bg-black" />
      <span
        className={`relative block border-2 border-black ${sizeClasses[size]} text-center font-medium transition-transform duration-150 group-hover:translate-x-1 group-hover:translate-y-1 ${textColor} ${colorMap.get(color) ?? ''}`}
      >
        <span className="pointer-events-none">{children}</span>
      </span>
    </>
  );

  // Interne lenker bytter side uten å laste hele nettsiden på nytt.
  // Nedlastinger peker også på egne adresser, men er filer og ikke sider.
  if (props.href?.startsWith('/') && props.download === undefined) {
    const { href, ...linkProps } = props;
    return (
      <Link
        {...linkProps}
        to={href}
        draggable={false}
        className={outerClassName}
      >
        {content}
      </Link>
    );
  }

  if (props.href !== undefined) {
    return (
      <a {...props} draggable={false} className={outerClassName}>
        {content}
      </a>
    );
  }

  return (
    <button
      {...props}
      type={props.type ?? 'button'}
      draggable={false}
      className={outerClassName}
    >
      {content}
    </button>
  );
};
