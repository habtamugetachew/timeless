import React from 'react';
import { PageTransition } from '../components/ui/PageTransition';
import { SettingsPanel } from '../components/ui/SettingsPanel';

export const SettingsPage: React.FC = () => {
  return (
    <PageTransition>
      <div className="max-w-4xl mx-auto px-5 sm:px-8 lg:px-12 py-16 sm:py-24">
        <header className="mb-12">
          <p className="text-[11px] uppercase tracking-[0.3em] text-[#D8B46A] mb-3">
            Configuration
          </p>
          <h1 className="font-display text-3xl sm:text-5xl text-[#E8DDC6]">
            User Preferences
          </h1>
          <p className="font-editorial text-xl text-[#E8DDC6]/75 mt-4 leading-relaxed">
            Calibrate adaptive graphics quality, spatial audio, and first-person camera
            controls.
          </p>
        </header>

        <SettingsPanel />
      </div>
    </PageTransition>
  );
};
