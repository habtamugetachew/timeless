import React from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';
import { PageTransition } from '../components/ui/PageTransition';
import { TEMPORAL_WORLDS } from '../data/worlds';

export const TimelinesPage: React.FC = () => {
  return (
    <PageTransition>
      <div className="max-w-5xl mx-auto px-5 sm:px-8 lg:px-12 py-16 sm:py-24">
        <header className="mb-16">
          <p className="text-[11px] uppercase tracking-[0.3em] text-[#D8B46A] mb-3">
            Chronology
          </p>
          <h1 className="font-display text-3xl sm:text-5xl text-[#E8DDC6]">
            Historical Timelines
          </h1>
          <p className="font-editorial text-xl text-[#E8DDC6]/75 mt-4 leading-relaxed max-w-2xl">
            Trace the continuum from ancient Nile sanctuaries to orbital citadels and realms
            beyond linear time.
          </p>
        </header>

        <div className="relative border-l border-[#D8B46A]/30 pl-8 sm:pl-12 space-y-12">
          {TEMPORAL_WORLDS.map((world) => (
            <div key={world.id} className="relative group">
              <span
                aria-hidden="true"
                className="absolute -left-[39px] sm:-left-[55px] top-1.5 w-3 h-3 rounded-full bg-[#D8B46A] ring-4 ring-[#100E0A]"
              />
              <p className="text-xs uppercase tracking-[0.25em] text-[#D8B46A] mb-1">
                {world.year} — {world.era}
              </p>
              <h2 className="font-display text-2xl text-[#E8DDC6] mb-2 transition-colors duration-300 group-hover:text-[#D8B46A]">{world.title}</h2>
              <p className="text-sm text-[#E8DDC6]/75 leading-relaxed max-w-2xl mb-4">
                {world.summary}
              </p>
              <Link
                to={`/experience/${world.id}`}
                className="inline-flex items-center gap-2 text-xs uppercase tracking-[0.2em] text-[#D8B46A] hover:text-[#E8DDC6] transition-colors"
              >
                Enter Era <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            </div>
          ))}
        </div>
      </div>
    </PageTransition>
  );
};
