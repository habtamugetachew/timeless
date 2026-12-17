import React from 'react';
import { Volume2, VolumeX, Sliders, Sparkles, Eye } from 'lucide-react';
import { useAppStore, type GraphicsQuality } from '../../store/useAppStore';
import { PrimaryButton } from './Buttons';
import { useAuth } from '../../auth/useAuth';
import { useUserDataStore } from '../../store/useUserDataStore';

const QUALITY_OPTIONS: { value: GraphicsQuality; label: string; desc: string }[] = [
  { value: 'low', label: 'Low', desc: 'Optimized for battery & mobile devices' },
  { value: 'medium', label: 'Medium', desc: 'Balanced PBR textures & shadows' },
  { value: 'high', label: 'High', desc: 'Detailed normal maps, IBL & soft shadows' },
  { value: 'ultra', label: 'Ultra', desc: 'Maximum 1K PBR textures, SMAA & dense detail' },
];

export const SettingsPanel: React.FC<{ compact?: boolean }> = ({ compact = false }) => {
  const { user } = useAuth();
  const saveUserSettings = useUserDataStore((state) => state.saveUserSettings);
  const accountError = useUserDataStore((state) => state.error);
  const loadAccount = useUserDataStore((state) => state.loadAccount);
  const {
    graphicsQuality,
    recommendedGraphicsQuality,
    audioEnabled,
    ambientVolume,
    mouseSensitivity,
    movementSpeed,
    invertY,
    reduceMotion,
    setGraphicsQuality,
    setAudioEnabled,
    setAmbientVolume,
    setMouseSensitivity,
    setMovementSpeed,
    setInvertY,
    setReduceMotion,
    addNotification,
  } = useAppStore();

  const handleSaveToast = async () => {
    if (user) {
      try {
        await saveUserSettings(user.id);
        addNotification({
          title: 'Account Settings Saved',
          message: 'Your preferences were securely saved to your TIMELESS account.',
          type: 'success',
        });
      } catch (error) {
        addNotification({
          title: 'Settings Not Saved',
          message: error instanceof Error ? error.message : 'Your account settings could not be saved.',
          type: 'warning',
        });
      }
      return;
    }

    addNotification({
      title: 'Preferences Saved on This Device',
      message: `Graphics set to ${graphicsQuality.toUpperCase()}. Sign in to sync settings to your account.`,
      type: 'info',
    });
  };

  return (
    <div className={compact ? 'space-y-6' : 'space-y-10'}>
      {user && accountError && (
        <div role="alert" className="flex flex-wrap items-center justify-between gap-3 border border-red-300/30 bg-red-950/20 p-4 text-sm text-red-100/85">
          <span>Account data could not be synchronized: {accountError}</span>
          <button
            type="button"
            onClick={() => void loadAccount(user.id)}
            className="text-xs uppercase tracking-[0.16em] text-[#D8B46A] underline underline-offset-2"
          >
            Retry
          </button>
        </div>
      )}
      {/* Graphics Quality */}
      <section className="p-6 sm:p-8 bg-[#29231B]/35 border border-[#D8B46A]/20">
        <div className="flex items-center gap-3 mb-6">
          <Sparkles className="w-4 h-4 text-[#D8B46A]" />
          <h2 className="font-display text-lg tracking-[0.12em] text-[#E8DDC6]">
            Adaptive Graphics Quality
          </h2>
        </div>

        <div className="mb-4 flex flex-wrap items-center justify-between gap-3 text-xs text-[#E8DDC6]/70">
          <span>
            Recommended for this device: <strong className="text-[#D8B46A]">{recommendedGraphicsQuality.toUpperCase()}</strong>
          </span>
          <button
            type="button"
            onClick={() => setGraphicsQuality(recommendedGraphicsQuality)}
            className="border border-[#D8B46A]/35 px-3 py-2 text-[10px] uppercase tracking-[0.16em] text-[#D8B46A] hover:border-[#D8B46A]"
          >
            Use Recommended
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          {QUALITY_OPTIONS.map((opt) => {
            const active = graphicsQuality === opt.value;
            return (
              <button
                key={opt.value}
                type="button"
                aria-pressed={active}
                onClick={() => setGraphicsQuality(opt.value)}
                className={`text-left p-4 border transition-all cursor-pointer ${
                  active
                    ? 'border-[#D8B46A] bg-[#D8B46A]/12 text-[#E8DDC6]'
                    : 'border-[#D8B46A]/20 bg-[#100E0A]/60 text-[#E8DDC6]/70 hover:border-[#D8B46A]/50'
                }`}
              >
                <p className="text-xs uppercase tracking-[0.2em] font-semibold text-[#D8B46A]">
                  {opt.label}
                </p>
                <p className="text-xs mt-1.5 leading-relaxed opacity-80">{opt.desc}</p>
              </button>
            );
          })}
        </div>
      </section>

      {/* Audio & Controls */}
      <section className="p-6 sm:p-8 bg-[#29231B]/35 border border-[#D8B46A]/20 space-y-6">
        <div className="flex items-center gap-3">
          <Sliders className="w-4 h-4 text-[#D8B46A]" />
          <h2 className="font-display text-lg tracking-[0.12em] text-[#E8DDC6]">
            Audio &amp; First-Person Controls
          </h2>
        </div>

        <div className="flex items-center justify-between gap-4 py-3 border-b border-[#D8B46A]/15">
          <div className="flex items-center gap-3">
            {audioEnabled ? (
              <Volume2 className="w-4 h-4 text-[#D8B46A]" />
            ) : (
              <VolumeX className="w-4 h-4 text-[#E8DDC6]/50" />
            )}
            <div>
              <p className="text-sm text-[#E8DDC6]">Ambient Soundscape</p>
              <p className="text-xs text-[#E8DDC6]/60">Spatial audio inside 3D environments</p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => setAudioEnabled(!audioEnabled)}
            className={`px-4 py-1.5 text-xs uppercase tracking-[0.18em] border cursor-pointer transition-colors ${
              audioEnabled
                ? 'border-[#D8B46A] bg-[#D8B46A] text-[#100E0A]'
                : 'border-[#D8B46A]/35 text-[#E8DDC6]/70'
            }`}
          >
            {audioEnabled ? 'Enabled' : 'Muted'}
          </button>
        </div>

        <div className="space-y-2 py-2">
          <div className="flex justify-between text-xs uppercase tracking-[0.18em] text-[#E8DDC6]/80">
            <span>Ambient Volume</span>
            <span className="text-[#D8B46A]">{Math.round(ambientVolume * 100)}%</span>
          </div>
          <input
            type="range"
            min={0}
            max={1}
            step={0.05}
            value={ambientVolume}
            onChange={(e) => setAmbientVolume(parseFloat(e.target.value))}
            className="w-full accent-[#D8B46A] cursor-pointer"
          />
        </div>

        <div className="space-y-2 py-2">
          <div className="flex justify-between text-xs uppercase tracking-[0.18em] text-[#E8DDC6]/80">
            <span>Camera Sensitivity</span>
            <span className="text-[#D8B46A]">{mouseSensitivity.toFixed(1)}x</span>
          </div>
          <input
            type="range"
            min={0.4}
            max={2.0}
            step={0.1}
            value={mouseSensitivity}
            onChange={(e) => setMouseSensitivity(parseFloat(e.target.value))}
            className="w-full accent-[#D8B46A] cursor-pointer"
          />
        </div>

        <div className="space-y-2 py-2">
          <div className="flex justify-between text-xs uppercase tracking-[0.18em] text-[#E8DDC6]/80">
            <span>Movement Speed</span>
            <span className="text-[#D8B46A]">{movementSpeed.toFixed(1)}x</span>
          </div>
          <input
            type="range"
            min={0.5}
            max={1.8}
            step={0.1}
            value={movementSpeed}
            onChange={(e) => setMovementSpeed(parseFloat(e.target.value))}
            className="w-full accent-[#D8B46A] cursor-pointer"
          />
        </div>

        <div className="flex items-center justify-between gap-4 pt-2">
          <div>
            <p className="text-sm text-[#E8DDC6]">Invert Vertical Look (Y-Axis)</p>
            <p className="text-xs text-[#E8DDC6]/60">Applies to mouse and touch camera</p>
          </div>
          <button
            type="button"
            onClick={() => setInvertY(!invertY)}
            className={`px-4 py-1.5 text-xs uppercase tracking-[0.18em] border cursor-pointer transition-colors ${
              invertY
                ? 'border-[#D8B46A] bg-[#D8B46A] text-[#100E0A]'
                : 'border-[#D8B46A]/35 text-[#E8DDC6]/70'
            }`}
          >
            {invertY ? 'Inverted' : 'Standard'}
          </button>
        </div>
      </section>

      {/* Accessibility */}
      <section className="p-6 sm:p-8 bg-[#29231B]/35 border border-[#D8B46A]/20 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-start gap-3">
          <Eye className="w-4 h-4 text-[#D8B46A] mt-0.5 shrink-0" />
          <div>
            <p className="text-sm text-[#E8DDC6]">Reduce Motion</p>
            <p className="text-xs text-[#E8DDC6]/60">
              Minimizes page transition animations across the interface
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={() => setReduceMotion(!reduceMotion)}
          className={`px-4 py-1.5 text-xs uppercase tracking-[0.18em] border cursor-pointer transition-colors self-start sm:self-center ${
            reduceMotion
              ? 'border-[#D8B46A] bg-[#D8B46A] text-[#100E0A]'
              : 'border-[#D8B46A]/35 text-[#E8DDC6]/70'
          }`}
        >
          {reduceMotion ? 'Reduced' : 'Standard'}
        </button>
      </section>

      <div className="flex justify-end">
        <PrimaryButton onClick={handleSaveToast}>Confirm Preferences</PrimaryButton>
      </div>
    </div>
  );
};
