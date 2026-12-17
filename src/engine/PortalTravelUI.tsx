import React from 'react';
import { ArrowRight, Clock3, X } from 'lucide-react';
import type { TemporalWorld } from '../data/worlds';

interface PortalTravelPanelProps {
  worlds: TemporalWorld[];
  currentWorldId: string;
  onTravel: (world: TemporalWorld) => void;
  onClose: () => void;
}

const PORTAL_STYLES: Record<string, { accent: string; aura: string; symbol: string }> = {
  ancient: { accent: '#e4b85e', aura: 'rgba(228,184,94,.22)', symbol: '☼' },
  medieval: { accent: '#b8a47f', aura: 'rgba(184,164,127,.2)', symbol: '♜' },
  modern: { accent: '#d29355', aura: 'rgba(210,147,85,.2)', symbol: '⚙' },
  future: { accent: '#51d7d1', aura: 'rgba(81,215,209,.2)', symbol: '✧' },
  unknown: { accent: '#bd86ff', aura: 'rgba(189,134,255,.2)', symbol: '◇' },
};

export const PortalTravelPanel: React.FC<PortalTravelPanelProps> = ({
  worlds,
  currentWorldId,
  onTravel,
  onClose,
}) => (
  <div
    className="pointer-events-auto fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-[#09080c]/90 p-4 backdrop-blur-lg sm:p-8"
    role="dialog"
    aria-modal="true"
    aria-label="Choose a time travel destination"
  >
    <div className="my-auto w-full max-w-6xl border border-[#D8B46A]/35 bg-[#100E0A]/95 p-5 shadow-[0_0_90px_rgba(216,180,106,.12)] sm:p-8">
      <div className="mb-6 flex items-start justify-between gap-4 border-b border-[#D8B46A]/20 pb-5">
        <div>
          <p className="text-[10px] uppercase tracking-[0.3em] text-[#D8B46A]">Chronos Transit Network</p>
          <h2 className="mt-1 font-display text-2xl text-[#E8DDC6] sm:text-3xl">Choose a Destination</h2>
          <p className="mt-2 text-sm text-[#E8DDC6]/65">Five portals. Five distinct worlds.</p>
        </div>
        <button
          type="button"
          onClick={onClose}
          aria-label="Close destination portals"
          className="p-2 text-[#E8DDC6]/60 transition hover:text-[#D8B46A]"
        >
          <X className="h-5 w-5" />
        </button>
      </div>

      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
        {worlds.map((world) => {
          const portal = PORTAL_STYLES[world.environment];
          const isCurrentWorld = world.id === currentWorldId;
          return (
            <button
              key={world.id}
              type="button"
              disabled={isCurrentWorld}
              onClick={() => onTravel(world)}
              aria-label={`Travel to ${world.title}`}
              className="group min-h-64 border bg-[#17130f] p-4 text-left transition duration-300 hover:-translate-y-1 hover:bg-[#211b15] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2"
              style={{
                borderColor: `${portal.accent}55`,
                outlineColor: portal.accent,
                opacity: isCurrentWorld ? 0.62 : undefined,
                cursor: isCurrentWorld ? 'default' : undefined,
              }}
            >
              <span
                className="mb-5 flex h-16 w-16 items-center justify-center rounded-full border text-3xl shadow-[0_0_30px_var(--portal-aura)] transition group-hover:scale-105"
                style={{
                  color: portal.accent,
                  borderColor: `${portal.accent}99`,
                  background: `radial-gradient(circle, ${portal.aura}, rgba(8,7,10,.5) 72%)`,
                  boxShadow: `0 0 30px ${portal.aura}`,
                }}
                aria-hidden="true"
              >
                {portal.symbol}
              </span>
              <span className="block text-[9px] uppercase tracking-[0.2em]" style={{ color: portal.accent }}>
                {world.category}
              </span>
              <span className="mt-2 block font-display text-lg leading-tight text-[#E8DDC6]">
                {world.title}
              </span>
              <span className="mt-2 block text-[11px] leading-relaxed text-[#E8DDC6]/60">
                {world.era} · {world.year}
              </span>
              <span className="mt-4 flex items-center justify-between border-t border-white/10 pt-3 text-[9px] uppercase tracking-[0.14em] text-[#E8DDC6]/50">
                {isCurrentWorld ? (
                  <>Current destination <Clock3 className="h-3.5 w-3.5" /></>
                ) : (
                  <>Enter portal <ArrowRight className="h-3.5 w-3.5 transition group-hover:translate-x-1" /></>
                )}
              </span>
              <span className="sr-only">{world.classification}</span>
            </button>
          );
        })}
      </div>

      <p className="mt-5 text-center text-[10px] uppercase tracking-[0.16em] text-[#E8DDC6]/45">
        Historical settings are labeled as historical inspiration. Future and unknown worlds are speculative fiction.
      </p>
    </div>
  </div>
);

interface PortalTravelTransitionProps {
  world: TemporalWorld;
  mode: 'departing' | 'arriving';
}

export const PortalTravelTransition: React.FC<PortalTravelTransitionProps> = ({ world, mode }) => (
  <div
    className={`pointer-events-none fixed inset-0 z-[60] flex items-center justify-center bg-[#08070b] ${
      mode === 'departing' ? 'animate-portal-departure' : 'animate-portal-arrival'
    }`}
    role="status"
    aria-live="polite"
  >
    <div className="absolute inset-0 opacity-80" style={{ background: `radial-gradient(circle, ${world.palette.accent}35 0%, transparent 52%)` }} />
    <div
      className="relative flex h-40 w-40 items-center justify-center rounded-full border border-white/30 shadow-[0_0_100px_var(--portal-glow)] sm:h-56 sm:w-56"
      style={{
        borderColor: `${world.palette.accent}bb`,
        boxShadow: `0 0 100px ${world.palette.accent}55, inset 0 0 55px ${world.palette.accent}35`,
      }}
    >
      <div
        className="absolute inset-2 rounded-full border border-dashed animate-spin"
        style={{ borderColor: `${world.palette.accent}88`, animationDuration: '12s' }}
      />
      <div className="h-3/4 w-3/4 rounded-full blur-xl" style={{ backgroundColor: `${world.palette.accent}55` }} />
    </div>
    <div className="absolute bottom-[18%] px-5 text-center">
      <p className="text-[10px] uppercase tracking-[0.3em]" style={{ color: world.palette.accent }}>
        {mode === 'departing' ? 'Temporal transit' : 'Arrival sequence'}
      </p>
      <h2 className="mt-2 font-display text-2xl text-[#E8DDC6] sm:text-3xl">{world.title}</h2>
      <p className="mt-2 text-xs text-[#E8DDC6]/65">
        {mode === 'departing' ? 'Crossing the Chronos Gate…' : `Entering ${world.era} · ${world.year}`}
      </p>
    </div>
  </div>
);
