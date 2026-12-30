import React from 'react';
import {BRAND} from '../branding';

interface AppLogoProps {
  size?: 'xs' | 'sm' | 'md' | 'lg' | 'xl';
  className?: string;
}

const SIZE_CLASSES: Record<NonNullable<AppLogoProps['size']>, string> = {
  xs: 'w-11 h-11 rounded-xl',
  sm: 'w-12 h-12 sm:w-[54px] sm:h-[54px] rounded-xl',
  md: 'w-14 h-14 sm:w-[60px] sm:h-[60px] rounded-2xl',
  lg: 'w-[58px] h-[58px] sm:w-[68px] sm:h-[68px] rounded-2xl',
  xl: 'w-28 h-28 sm:w-32 sm:h-32 rounded-3xl',
};

/**
 * Renders the FFIT CAB emblem cropped tightly inside a dark-navy rounded frame
 * so the surrounding white padding from the source JPEG is removed and the logo
 * stays large, crisp, and legible at every size.
 */
export const AppLogo: React.FC<AppLogoProps> = ({size = 'md', className = ''}) => {
  return (
    <span
      className={`relative inline-flex items-center justify-center overflow-hidden bg-[#07162B] shrink-0 shadow-[0_3px_12px_-3px_rgba(7,22,43,0.5)] ring-1 ring-black/10 ${SIZE_CLASSES[size]} ${className}`}
    >
      <img
        src={BRAND.appIconUrl}
        alt={BRAND.appName}
        className="w-full h-full object-cover object-center scale-[1.58] select-none pointer-events-none"
        draggable={false}
      />
    </span>
  );
};
