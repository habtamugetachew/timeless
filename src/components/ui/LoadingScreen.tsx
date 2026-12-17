import React from 'react';
import { TimelessLogo } from '../brand/TimelessLogo';

interface LoadingScreenProps {
  label?: string;
  progress?: number;
  stage?: string;
}

export const LoadingScreen: React.FC<LoadingScreenProps> = ({
  label = 'Synchronizing Temporal Coordinates',
  progress,
  stage,
}) => {
  const pct = typeof progress === 'number' ? Math.max(0, Math.min(100, Math.round(progress))) : null;

  return (
    <div className="w-full h-full min-h-[60vh] flex flex-col items-center justify-center px-6 py-20 text-center bg-[#100E0A]">
      <div className="relative flex items-center justify-center mb-8">
        <div
          className="w-24 h-24 rounded-full border border-[#D8B46A]/18 border-t-[#D8B46A] border-r-[#D8B46A]/45 animate-spin"
          style={{ animationDuration: '3.6s' }}
        />
        <div className="absolute w-16 h-16 rounded-full border border-[#D8B46A]/12" />
        <div className="absolute">
          <TimelessLogo compact />
        </div>
      </div>

      <p className="font-display text-sm sm:text-base tracking-[0.28em] uppercase text-[#D8B46A]">
        {label}
      </p>

      {stage && (
        <p className="text-xs text-[#E8DDC6]/70 tracking-[0.16em] uppercase mt-2.5">{stage}</p>
      )}

      {pct !== null ? (
        <div className="mt-6 w-56 max-w-full">
          <div className="h-[2px] w-full bg-[#29231B] overflow-hidden">
            <div
              className="h-full bg-[#D8B46A] transition-all duration-200 ease-out"
              style={{ width: `${pct}%` }}
            />
          </div>
          <p className="text-[11px] tracking-[0.25em] text-[#D8B46A]/85 mt-2">{pct}%</p>
        </div>
      ) : (
        <p className="text-xs text-[#E8DDC6]/55 tracking-[0.18em] uppercase mt-2">
          Beyond Time. Beyond Reality.
        </p>
      )}
    </div>
  );
};
