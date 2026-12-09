import React from 'react';
import { cn } from '@/lib/utils';

// RecyGlo logo, bundled in /public/logo. Swaps to the white version in dark mode
// (or always, with onDark, for dark backgrounds like the login hero).
// variant: 'horizontal' (mark + wordmark), 'stacked' (mark above wordmark), 'mark' (icon only)
const FILES = {
  horizontal: 'recyglo-horizontal',
  stacked: 'recyglo-logo',
  mark: 'recyglo-mark',
};

const BrandLogo = ({ variant = 'horizontal', onDark = false, className, alt = 'RecyGlo' }) => {
  const base = `/logo/${FILES[variant] || FILES.horizontal}`;
  if (onDark) return <img src={`${base}-white.png`} alt={alt} className={cn('object-contain', className)} />;
  return (
    <>
      <img src={`${base}.png`} alt={alt} className={cn('object-contain dark:hidden', className)} />
      <img src={`${base}-white.png`} alt={alt} className={cn('object-contain hidden dark:block', className)} />
    </>
  );
};

export default BrandLogo;
