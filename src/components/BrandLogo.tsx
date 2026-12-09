import React, { useState } from 'react';
import { SITE_CONFIG } from '../config/siteConfig';

interface BrandLogoProps {
  variant?: 'light' | 'dark';
  compact?: boolean;
}

/**
 * Displays the user-supplied EPR Bazaar | SWM logo emblem with an automatic
 * clean vector fallback so the header/footer wordmark never breaks.
 */
export const BrandLogo: React.FC<BrandLogoProps> = ({ variant = 'dark', compact = false }) => {
  const isLightText = variant === 'light';
  const [imgFailed, setImgFailed] = useState(false);

  return (
    <span
      data-no-translate="true"
      dir="ltr"
      className="inline-flex items-center gap-2 sm:gap-2.5 whitespace-nowrap shrink-0 select-none"
    >
      {!imgFailed ? (
        <img
          src={SITE_CONFIG.logoImageUrl}
          alt="EPR Bazaar | SWM Logo"
          width={compact ? 34 : 38}
          height={compact ? 34 : 38}
          onError={() => setImgFailed(true)}
          className={`${
            compact ? 'w-8 h-8 sm:w-[34px] sm:h-[34px]' : 'w-9 h-9'
          } rounded-lg object-contain shrink-0 bg-white`}
        />
      ) : (
        <svg
          width={compact ? 32 : 36}
          height={compact ? 32 : 36}
          viewBox="0 0 40 40"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
          aria-hidden="true"
          className="shrink-0"
        >
          <rect x="1" y="1" width="38" height="38" rx="10" fill="#0B1F3A" />
          <circle cx="20" cy="20" r="14" fill="#FFFFFF" />
          <path
            d="M20 11L25 16H21.8C21.8 18.8 23.6 20.4 26 21L24 25.5C20.1 24.4 17.5 21.3 17.5 16H15L20 11Z"
            fill="#16A34A"
          />
        </svg>
      )}

      <span
        className={`font-display font-bold tracking-tight whitespace-nowrap ${
          compact ? 'text-[15px]' : 'text-[16px] sm:text-[17px]'
        } ${isLightText ? 'text-white' : 'text-[#0B1F3A]'}`}
      >
        EPR Bazaar <span className="text-emerald-600 font-semibold">| SWM</span>
      </span>
    </span>
  );
};
