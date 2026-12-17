import React from 'react';

interface TimelessLogoProps {
  compact?: boolean;
  className?: string;
}

export const TimelessLogo: React.FC<TimelessLogoProps> = ({ compact = false, className = '' }) => {
  return (
    <div className={`inline-flex items-center gap-3 select-none ${className}`}>
      <svg
        width={compact ? 30 : 36}
        height={compact ? 30 : 36}
        viewBox="0 0 48 48"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        aria-hidden="true"
        className="shrink-0"
      >
        <defs>
          <linearGradient id="timelessGold" x1="6" y1="6" x2="42" y2="42" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#E8DDC6" />
            <stop offset="50%" stopColor="#D8B46A" />
            <stop offset="100%" stopColor="#80502E" />
          </linearGradient>
        </defs>
        {/* Outer solar ring */}
        <circle cx="24" cy="24" r="20" stroke="url(#timelessGold)" strokeWidth="1.4" />
        {/* Inner horizon ring */}
        <circle cx="24" cy="24" r="13.5" stroke="url(#timelessGold)" strokeWidth="0.9" strokeOpacity="0.65" />
        {/* Sacred pyramid / obelisk axis */}
        <path d="M24 7L33 24L24 41L15 24L24 7Z" stroke="url(#timelessGold)" strokeWidth="1.2" />
        {/* Solar disc */}
        <circle cx="24" cy="24" r="3.6" fill="url(#timelessGold)" />
        {/* Cardinal time ticks */}
        <line x1="24" y1="1.5" x2="24" y2="6" stroke="url(#timelessGold)" strokeWidth="1.3" />
        <line x1="24" y1="42" x2="24" y2="46.5" stroke="url(#timelessGold)" strokeWidth="1.3" />
        <line x1="1.5" y1="24" x2="6" y2="24" stroke="url(#timelessGold)" strokeWidth="1.3" />
        <line x1="42" y1="24" x2="46.5" y2="24" stroke="url(#timelessGold)" strokeWidth="1.3" />
      </svg>

      {!compact && (
        <div className="flex flex-col leading-none">
          <span className="font-display text-base sm:text-lg tracking-[0.28em] font-semibold gold-text-gradient">
            TIMELESS
          </span>
          <span className="text-[9px] tracking-[0.34em] text-[#D8B46A]/70 uppercase mt-1 hidden sm:block">
            Beyond Time
          </span>
        </div>
      )}
    </div>
  );
};
