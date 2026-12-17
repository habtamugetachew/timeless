import React, { useState } from 'react';
import {
  Pause,
  Play,
  Settings,
  Home,
  Volume2,
  VolumeX,
  Compass,
  Globe2,
  ArrowLeft,
  BookOpen,
  Route,
} from 'lucide-react';
import type { TemporalWorld } from '../data/worlds';
import type { InteractiveTarget } from './interaction';
import { PrimaryButton, SecondaryButton } from '../components/ui/Buttons';
import { SettingsPanel } from '../components/ui/SettingsPanel';
import { ArtifactInformationPanel } from '../components/discovery/ArtifactInformationPanel';
import { getDiscoveryById } from '../data/discoveries';

interface ExplorationHUDProps {
  world: TemporalWorld;
  sceneReady: boolean;
  isExploring: boolean;
  isPaused: boolean;
  isTouchDevice: boolean;
  activeTarget: InteractiveTarget | null;
  inspectedTarget: InteractiveTarget | null;
  soundActive: boolean;
  onToggleSound: () => void;
  onStartExplore: () => void;
  onResume: () => void;
  onPause: () => void;
  onOpenPortals: () => void;
  onOpenJournal: () => void;
  isGuidedTourActive: boolean;
  onToggleGuidedTour: () => void;
  onExitToMenu: () => void;
  onCloseInspection: () => void;
}

export const ExplorationHUD: React.FC<ExplorationHUDProps> = ({
  world,
  sceneReady,
  isExploring,
  isPaused,
  isTouchDevice,
  activeTarget,
  inspectedTarget,
  soundActive,
  onToggleSound,
  onStartExplore,
  onResume,
  onPause,
  onOpenPortals,
  onOpenJournal,
  isGuidedTourActive,
  onToggleGuidedTour,
  onExitToMenu,
  onCloseInspection,
}) => {
  const [showSettings, setShowSettings] = useState(false);

  return (
    <div className="pointer-events-none absolute inset-0 z-20 flex flex-col justify-between p-4 sm:p-6 lg:p-8">
      {/* Top Bar: World Title + Minimal Controls */}
      <div className="flex flex-wrap items-start justify-between gap-2 sm:gap-3">
        <div className="bg-[#100E0A]/75 backdrop-blur-sm border border-[#D8B46A]/25 px-3 py-1.5 sm:px-4 sm:py-2.5 min-w-0 max-w-full sm:max-w-[55%]">
          <p className="text-[9px] sm:text-[10px] uppercase tracking-[0.22em] sm:tracking-[0.26em] text-[#D8B46A] truncate">
            {world.era} · {world.year}
          </p>
          <h1 className="font-display text-xs sm:text-base text-[#E8DDC6] truncate mt-0.5">
            {world.title}
          </h1>
          <p className="hidden sm:block mt-1 text-[8px] uppercase tracking-[0.16em] text-[#E8DDC6]/50">
            {world.classification}
          </p>
        </div>

        <div className="pointer-events-auto flex flex-wrap items-center gap-1.5 sm:gap-2">
          {isExploring && !isPaused && (
            <button
              type="button"
              onClick={onOpenPortals}
              aria-label="Open destination portals"
              className="inline-flex items-center gap-1.5 sm:gap-2 px-2.5 py-2 sm:px-3 sm:py-2.5 bg-[#100E0A]/80 border border-[#D8B46A]/30 text-[10px] uppercase tracking-[0.18em] text-[#E8DDC6] hover:text-[#D8B46A] hover:border-[#D8B46A] transition-colors cursor-pointer"
            >
              <Globe2 className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Portals</span>
            </button>
          )}
          {isExploring && !isPaused && (
            <>
              <button
                type="button"
                onClick={onOpenJournal}
                aria-label="Open discovery journal"
                className="inline-flex items-center gap-1.5 sm:gap-2 px-2.5 py-2 sm:px-3 sm:py-2.5 bg-[#100E0A]/80 border border-[#D8B46A]/30 text-[10px] uppercase tracking-[0.18em] text-[#E8DDC6] hover:text-[#D8B46A] hover:border-[#D8B46A] transition-colors cursor-pointer"
              >
                <BookOpen className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">Journal</span>
              </button>
              <button
                type="button"
                onClick={onToggleGuidedTour}
                aria-label={isGuidedTourActive ? 'Exit guided tour' : 'Start guided tour'}
                className="inline-flex items-center gap-1.5 sm:gap-2 px-2.5 py-2 sm:px-3 sm:py-2.5 bg-[#100E0A]/80 border border-[#D8B46A]/30 text-[10px] uppercase tracking-[0.18em] text-[#E8DDC6] hover:text-[#D8B46A] hover:border-[#D8B46A] transition-colors cursor-pointer"
              >
                <Route className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">{isGuidedTourActive ? 'Exit tour' : 'Guided tour'}</span>
              </button>
            </>
          )}
          <button
            type="button"
            onClick={onToggleSound}
            aria-label={soundActive ? 'Mute temple ambience' : 'Enable temple ambience'}
            className="p-2 sm:p-2.5 bg-[#100E0A]/80 border border-[#D8B46A]/30 text-[#E8DDC6] hover:text-[#D8B46A] hover:border-[#D8B46A] transition-colors cursor-pointer"
          >
            {soundActive ? (
              <Volume2 className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-[#D8B46A]" />
            ) : (
              <VolumeX className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-[#E8DDC6]/60" />
            )}
          </button>

          {isExploring && !isPaused && (
            <button
              type="button"
              onClick={onPause}
              aria-label="Pause exploration"
              className="inline-flex items-center gap-1.5 sm:gap-2 px-2.5 py-2 sm:px-3 sm:py-2.5 bg-[#100E0A]/80 border border-[#D8B46A]/30 text-[10px] uppercase tracking-[0.22em] text-[#E8DDC6] hover:text-[#D8B46A] hover:border-[#D8B46A] transition-colors cursor-pointer"
            >
              <Pause className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Pause</span>
            </button>
          )}
        </div>
      </div>

      {/* Subtle Center Reticle during active exploration */}
      {isExploring && !isPaused && !inspectedTarget && (
        <div
          aria-hidden="true"
          className="pointer-events-none absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 flex items-center justify-center"
        >
          <div
            className={`transition-all duration-200 ${
              activeTarget
                ? 'w-4 h-4 rotate-45 border border-[#D8B46A] bg-[#D8B46A]/20 scale-110'
                : 'w-1.5 h-1.5 rounded-full bg-[#E8DDC6]/75'
            }`}
          />
        </div>
      )}

      {/* Bottom Area: Interaction Indicator & Minimal Instructions */}
      <div className="flex flex-col items-center gap-3 pointer-events-none">
        {isExploring && !isPaused && !inspectedTarget && activeTarget && (
          <div className="bg-[#100E0A]/88 backdrop-blur-md border border-[#D8B46A]/55 px-5 py-3 text-center max-w-md shadow-2xl">
            <div className="inline-flex items-center gap-2.5 text-xs uppercase tracking-[0.22em] text-[#D8B46A]">
              {!isTouchDevice && (
                <kbd className="px-2 py-0.5 text-[10px] font-semibold bg-[#D8B46A] text-[#100E0A]">
                  E
                </kbd>
              )}
              <span>{activeTarget.promptLabel}</span>
            </div>
            <p className="text-xs text-[#E8DDC6]/80 mt-1">{activeTarget.description}</p>
          </div>
        )}

        {isExploring && !isPaused && !inspectedTarget && !isTouchDevice && (
          <div className="hidden sm:flex items-center gap-5 px-4 py-1.5 bg-[#100E0A]/65 border border-[#D8B46A]/15 text-[10px] uppercase tracking-[0.2em] text-[#E8DDC6]/65">
            <span>WASD Move</span>
            <span>Mouse Look</span>
            <span>E Interact</span>
            <span>ESC Pause</span>
          </div>
        )}
      </div>

      {/* Pre-Entry Instruction Overlay (before activating pointer lock) */}
      {sceneReady && !isExploring && !isPaused && (
        <div className="pointer-events-auto fixed inset-0 z-30 flex items-center justify-center p-5 bg-[#100E0A]/80 backdrop-blur-md">
          <div className="w-full max-w-lg bg-[#100E0A] border border-[#D8B46A]/40 p-6 sm:p-9 shadow-2xl">
            <p className="text-[10px] uppercase tracking-[0.3em] text-[#D8B46A] mb-2">
              {world.era} · {world.year}
            </p>
            <h2 className="font-display text-2xl sm:text-3xl text-[#E8DDC6]">{world.title}</h2>
            <p className="font-editorial text-lg text-[#E8DDC6]/80 mt-3 leading-relaxed">
              {world.summary}
            </p>

            <div className="my-6 p-4 bg-[#29231B]/45 border border-[#D8B46A]/20 space-y-2.5 text-xs tracking-[0.12em]">
              <p className="text-[10px] uppercase tracking-[0.24em] text-[#D8B46A] mb-2">
                {isTouchDevice ? 'Touch Controls' : 'Exploration Controls'}
              </p>
              {isTouchDevice ? (
                <ul className="space-y-1.5 text-[#E8DDC6]/85">
                  <li>Left Joystick — Walk through the sanctuary</li>
                  <li>Right Screen Drag — Look around</li>
                  <li>Interact Button — Inspect relics &amp; activate portal</li>
                </ul>
              ) : (
                <div className="grid grid-cols-2 gap-y-2 gap-x-4 text-[#E8DDC6]/85">
                  <span>
                    <strong className="text-[#D8B46A]">W A S D</strong> · Move
                  </span>
                  <span>
                    <strong className="text-[#D8B46A]">Mouse</strong> · Look
                  </span>
                  <span>
                    <strong className="text-[#D8B46A]">E</strong> · Interact
                  </span>
                  <span>
                    <strong className="text-[#D8B46A]">ESC</strong> · Pause
                  </span>
                </div>
              )}
            </div>

            <div className="flex flex-col sm:flex-row gap-3">
              <PrimaryButton fullWidth size="lg" onClick={onStartExplore}>
                <Compass className="w-4 h-4" />
                {isTouchDevice ? 'Enter Sanctuary' : 'Lock Cursor & Explore'}
              </PrimaryButton>
              <SecondaryButton size="lg" onClick={onExitToMenu}>
                Exit
              </SecondaryButton>
            </div>
          </div>
        </div>
      )}

      {inspectedTarget && !isPaused && inspectedTarget.category !== 'portal' && (
        <ArtifactInformationPanel
          discovery={getDiscoveryById(inspectedTarget.id)}
          target={inspectedTarget}
          onClose={onCloseInspection}
        />
      )}

      {/* Pause Menu Overlay */}
      {isPaused && (
        <div
          className="pointer-events-auto fixed inset-0 z-40 flex items-center justify-center p-4 sm:p-6 bg-[#100E0A]/85 backdrop-blur-md overflow-y-auto"
          role="dialog"
          aria-modal="true"
          aria-label="Exploration Paused"
        >
          <div className="w-full max-w-2xl bg-[#100E0A] border border-[#D8B46A]/40 p-6 sm:p-8 my-auto shadow-2xl max-h-[90vh] overflow-y-auto">
            {showSettings ? (
              <div>
                <div className="flex items-center justify-between pb-5 mb-6 border-b border-[#D8B46A]/20">
                  <div>
                    <p className="text-[10px] uppercase tracking-[0.28em] text-[#D8B46A]">
                      Sanctuary Configuration
                    </p>
                    <h2 className="font-display text-2xl text-[#E8DDC6]">Settings</h2>
                  </div>
                  <SecondaryButton size="sm" onClick={() => setShowSettings(false)}>
                    <ArrowLeft className="w-3.5 h-3.5" />
                    Back
                  </SecondaryButton>
                </div>
                <SettingsPanel compact />
              </div>
            ) : (
              <div className="text-center space-y-6 py-2">
                <div>
                  <p className="text-[10px] uppercase tracking-[0.3em] text-[#D8B46A] mb-2">
                    Temporal Suspension
                  </p>
                  <h2 className="font-display text-3xl sm:text-4xl text-[#E8DDC6]">Paused</h2>
                  <p className="text-xs tracking-[0.18em] text-[#E8DDC6]/60 uppercase mt-2">
                    {world.title}
                  </p>
                </div>

                <div className="flex flex-col gap-3 max-w-xs mx-auto pt-2">
                  <PrimaryButton
                    fullWidth
                    size="lg"
                    onClick={() => {
                      setShowSettings(false);
                      onResume();
                    }}
                  >
                    <Play className="w-4 h-4" />
                    Resume
                  </PrimaryButton>

                  <SecondaryButton fullWidth size="lg" onClick={() => setShowSettings(true)}>
                    <Settings className="w-4 h-4" />
                    Settings
                  </SecondaryButton>

                  <SecondaryButton fullWidth size="lg" onClick={onExitToMenu}>
                    <Home className="w-4 h-4" />
                    Return to Main Menu
                  </SecondaryButton>
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
