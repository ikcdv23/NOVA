import Link from 'next/link';
import type { ComponentProps } from 'react';

const styles = {
  primary: 'button',
  secondary: 'secondary-button',
  light: 'button light',
  text: 'text-button',
};

type Appearance = { variant?: keyof typeof styles; full?: boolean; className?: string };

function buttonClass({ variant = 'primary', full, className }: Appearance) {
  return [styles[variant], full && 'full', className].filter(Boolean).join(' ');
}

export function Button({
  variant,
  full,
  className,
  ...props
}: ComponentProps<'button'> & Appearance) {
  return <button {...props} className={buttonClass({ variant, full, className })} />;
}

export function ButtonLink({
  variant,
  full,
  className,
  ...props
}: ComponentProps<typeof Link> & Appearance) {
  return <Link {...props} className={buttonClass({ variant, full, className })} />;
}
