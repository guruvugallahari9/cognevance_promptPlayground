import React, { useId } from 'react';

interface BrandLogoProps {
  compact?: boolean;
  size?: 'sm' | 'md' | 'lg';
  showTagline?: boolean;
  className?: string;
}

export const BrandLogo: React.FC<BrandLogoProps> = ({
  compact = false,
  size = 'md',
  showTagline = false,
  className = '',
}) => {
  const gradientId = useId();
  const dimensions =
    size === 'sm' ? 'h-8 w-8' : size === 'lg' ? 'h-11 w-11' : 'h-9 w-9';

  return (
    <div className={`inline-flex items-center gap-2.5 select-none ${className}`}>
      <svg
        viewBox="0 0 40 40"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className={`${dimensions} shrink-0 drop-shadow-xs`}
        aria-hidden="true"
      >
        <defs>
          <linearGradient id={gradientId} x1="4" y1="4" x2="36" y2="36" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#4F46E5" />
            <stop offset="100%" stopColor="#7C3AED" />
          </linearGradient>
        </defs>
        <rect x="2" y="2" width="36" height="36" rx="10" fill={`url(#${gradientId})`} />
        <rect
          x="2.75"
          y="2.75"
          width="34.5"
          height="34.5"
          rx="9.25"
          stroke="rgba(255,255,255,0.18)"
          strokeWidth="1.5"
        />
        {/* Code brackets */}
        <path
          d="M13.25 14.5L8.75 19.75L13.25 25"
          stroke="#FFFFFF"
          strokeWidth="2.25"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <path
          d="M26.75 14.5L31.25 19.75L26.75 25"
          stroke="#FFFFFF"
          strokeWidth="2.25"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        {/* AI intelligence spark */}
        <path
          d="M20 11.5L21.7 16.55L26.75 18.25L21.7 19.95L20 25L18.3 19.95L13.25 18.25L18.3 16.55L20 11.5Z"
          fill="#FFFFFF"
        />
        {/* Prompt cursor bar */}
        <rect x="17.25" y="28.25" width="5.5" height="2" rx="1" fill="#E0E7FF" />
      </svg>

      {!compact && (
        <div className="min-w-0 leading-tight">
          <div className="flex items-center gap-1.5">
            <span
              className={`font-display font-bold tracking-tight text-slate-900 dark:text-slate-50 ${
                size === 'lg' ? 'text-lg' : 'text-[15px]'
              }`}
            >
              PromptLab{' '}
              <span className="text-[#4F46E5] dark:text-[#818CF8]">AI</span>
            </span>
          </div>
          {showTagline && (
            <p className="truncate text-[11px] font-medium text-slate-500 dark:text-slate-400">
              Cognevance Technologies
            </p>
          )}
        </div>
      )}
    </div>
  );
};
