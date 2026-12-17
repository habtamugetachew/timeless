import React from 'react';
import { Link } from 'react-router-dom';
import { PageTransition } from '../components/ui/PageTransition';
import { PrimaryButton } from '../components/ui/Buttons';

export const AboutPage: React.FC = () => {
  return (
    <PageTransition>
      <div className="max-w-4xl mx-auto px-5 sm:px-8 lg:px-12 py-16 sm:py-24">
        <p className="text-[11px] uppercase tracking-[0.3em] text-[#D8B46A] mb-3">
          Philosophy
        </p>
        <h1 className="font-display text-3xl sm:text-5xl text-[#E8DDC6] mb-8">
          About TIMELESS
        </h1>

        <div className="space-y-6 font-editorial text-xl text-[#E8DDC6]/85 leading-relaxed">
          <p>
            TIMELESS was conceived as a digital monument—a quiet, atmospheric threshold between
            centuries. Rather than presenting history as flat text or static galleries, we craft
            real-time 3D sanctuaries you can walk through at your own pace.
          </p>
          <p>
            Drawing inspiration from ancient Egyptian temple geometry, obsidian stone, cast
            bronze, and solar light, every environment is engineered for both desktop immersion
            and responsive mobile exploration.
          </p>
        </div>

        <div className="mt-12 pt-8 border-t border-[#D8B46A]/20">
          <Link to="/explore">
            <PrimaryButton size="lg">Begin Your Expedition</PrimaryButton>
          </Link>
        </div>
      </div>
    </PageTransition>
  );
};
