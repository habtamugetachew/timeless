import React from 'react';
import { Link } from 'react-router-dom';
import { TimelessLogo } from '../brand/TimelessLogo';

export const Footer: React.FC = () => {
  return (
    <footer className="border-t border-[#D8B46A]/20 bg-[#100E0A] text-[#E8DDC6]/75">
      <div className="max-w-7xl mx-auto px-5 sm:px-8 lg:px-12 py-14">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-10 pb-12 border-b border-[#D8B46A]/15">
          <div className="md:col-span-2 space-y-4">
            <TimelessLogo />
            <p className="font-editorial text-lg text-[#E8DDC6]/85 max-w-md leading-relaxed">
              An interactive first-person time-travel sanctuary where ancient civilizations,
              pivotal eras, and distant futures are experienced in real-time 3D.
            </p>
          </div>

          <div>
            <h3 className="text-[11px] uppercase tracking-[0.25em] text-[#D8B46A] mb-4">
              Destinations
            </h3>
            <ul className="space-y-2.5 text-xs tracking-[0.12em]">
              <li>
                <Link to="/explore" className="hover:text-[#D8B46A] transition-colors">
                  Explore Worlds
                </Link>
              </li>
              <li>
                <Link to="/timelines" className="hover:text-[#D8B46A] transition-colors">
                  Historical Timelines
                </Link>
              </li>
              <li>
                <Link to="/discoveries" className="hover:text-[#D8B46A] transition-colors">
                  Discoveries Archive
                </Link>
              </li>
            </ul>
          </div>

          <div>
            <h3 className="text-[11px] uppercase tracking-[0.25em] text-[#D8B46A] mb-4">
              Sanctuary
            </h3>
            <ul className="space-y-2.5 text-xs tracking-[0.12em]">
              <li>
                <Link to="/my-journey" className="hover:text-[#D8B46A] transition-colors">
                  My Journey
                </Link>
              </li>
              <li>
                <Link to="/about" className="hover:text-[#D8B46A] transition-colors">
                  About TIMELESS
                </Link>
              </li>
              <li>
                <Link to="/settings" className="hover:text-[#D8B46A] transition-colors">
                  Preferences
                </Link>
              </li>
            </ul>
          </div>
        </div>

        <div className="pt-8 flex flex-col sm:flex-row items-center justify-between gap-4 text-[11px] tracking-[0.2em] uppercase text-[#E8DDC6]/50">
          <p>© {new Date().getFullYear()} TIMELESS. Beyond Time. Beyond Reality.</p>
          <p>Obsidian &amp; Metallic Gold Edition</p>
        </div>
      </div>
    </footer>
  );
};
