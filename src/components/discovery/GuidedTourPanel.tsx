import React from 'react';
import { ArrowRight, X } from 'lucide-react';
import type { ArtifactDiscovery } from '../../data/discoveries';

interface GuidedTourPanelProps {
  discovery: ArtifactDiscovery;
  step: number;
  total: number;
  onNext: () => void;
  onExit: () => void;
}

export const GuidedTourPanel: React.FC<GuidedTourPanelProps> = ({
  discovery,
  step,
  total,
  onNext,
  onExit,
}) => (
  <aside
    className="pointer-events-auto fixed left-3 right-3 top-20 z-30 mx-auto border border-[#D8B46A]/40 bg-[#100E0A]/95 p-4 shadow-xl backdrop-blur-md sm:bottom-7 sm:left-auto sm:right-7 sm:top-auto sm:w-[min(22rem,calc(100vw-2rem))] sm:p-5"
    aria-live="polite"
    aria-label="Guided tour"
  >
    <div className="flex items-start justify-between gap-3">
      <div>
        <p className="text-[9px] uppercase tracking-[0.25em] text-[#D8B46A]">
          Guided tour · Stop {step + 1} of {total}
        </p>
        <h2 className="mt-1 font-display text-lg text-[#E8DDC6]">{discovery.title}</h2>
      </div>
      <button
        type="button"
        onClick={onExit}
        aria-label="Exit guided tour"
        className="p-1 text-[#E8DDC6]/60 hover:text-[#D8B46A]"
      >
        <X className="h-4 w-4" />
      </button>
    </div>
    <p className="mt-2 text-xs leading-relaxed text-[#E8DDC6]/75">{discovery.description}</p>
    <p className="mt-2 text-[10px] leading-relaxed text-[#D8B46A]/85">
      Find the highlighted object and interact to save it to your journal.
    </p>
    <div className="mt-4 flex items-center justify-between border-t border-[#D8B46A]/15 pt-3">
      <span className="text-[9px] uppercase tracking-[0.16em] text-[#E8DDC6]/45">
        {discovery.classification}
      </span>
      <button
        type="button"
        onClick={onNext}
        className="inline-flex items-center gap-2 border border-[#D8B46A]/45 px-3 py-2 text-[9px] uppercase tracking-[0.16em] text-[#E8DDC6] hover:border-[#D8B46A] hover:text-[#D8B46A]"
      >
        {step + 1 === total ? 'Finish tour' : 'Next stop'}
        <ArrowRight className="h-3 w-3" />
      </button>
    </div>
  </aside>
);
