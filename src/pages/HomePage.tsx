import React, { useCallback, useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import gsap from 'gsap';
import { Compass, Clock, Volume2, VolumeX, Sparkles } from 'lucide-react';
import { TempleCanvas } from '../scenes/temple/TempleCanvas';
import { templeAudio } from '../audio/templeAudio';
import { useAppStore } from '../store/useAppStore';
import { PrimaryButton, SecondaryButton } from '../components/ui/Buttons';
import { LoadingScreen } from '../components/ui/LoadingScreen';

export const HomePage: React.FC = () => {
  const navigate = useNavigate();
  const graphicsQuality = useAppStore((s) => s.graphicsQuality);
  const reduceMotion = useAppStore((s) => s.reduceMotion);
  const ambientVolume = useAppStore((s) => s.ambientVolume);
  const setAmbientVolume = useAppStore((s) => s.setAmbientVolume);

  // Audio never autoplays unexpectedly; starts off until explicitly enabled by user click.
  const [soundActive, setSoundActive] = useState(false);
  const [loadProgress, setLoadProgress] = useState(0);
  const [loadStage, setLoadStage] = useState('Initializing Temple Geometry');
  const [sceneReady, setSceneReady] = useState(false);
  const [loaderVisible, setLoaderVisible] = useState(true);
  const [isPortalHovered, setIsPortalHovered] = useState(false);
  const [isActivated, setIsActivated] = useState(false);
  const [webglSupported] = useState(() => {
    try {
      const canvas = document.createElement('canvas');
      return Boolean(canvas.getContext('webgl2') || canvas.getContext('webgl'));
    } catch {
      return false;
    }
  });

  const heroTextRef = useRef<HTMLDivElement>(null);
  const loaderRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!webglSupported) {
      setLoadProgress(100);
      setLoadStage('Simplified view ready');
      setSceneReady(true);
    }
  }, [webglSupported]);

  const handleLoadProgress = useCallback((percent: number, stage: string) => {
    setLoadProgress(percent);
    setLoadStage(stage);
  }, []);

  const handleSceneReady = useCallback(() => {
    setSceneReady(true);
  }, []);

  // Fade out loading screen once assets and scene are ready
  useEffect(() => {
    if (!sceneReady) return;
    if (reduceMotion) {
      setLoaderVisible(false);
      return;
    }

    const el = loaderRef.current;
    if (!el) {
      setLoaderVisible(false);
      return;
    }

    const tween = gsap.to(el, {
      opacity: 0,
      duration: 0.75,
      delay: 0.2,
      ease: 'power2.out',
      onComplete: () => setLoaderVisible(false),
    });

    return () => {
      tween.kill();
    };
  }, [sceneReady, reduceMotion]);

  // Animate homepage typography into place alongside the camera reveal
  useEffect(() => {
    if (!sceneReady || reduceMotion || !heroTextRef.current) return;
    const ctx = gsap.context(() => {
      gsap.fromTo(
        '.hero-stagger',
        { opacity: 0, y: 18 },
        {
          opacity: 1,
          y: 0,
          duration: 0.9,
          stagger: 0.14,
          delay: 0.85,
          ease: 'power3.out',
        }
      );
    }, heroTextRef);

    return () => ctx.revert();
  }, [sceneReady, reduceMotion]);

  // Cleanup audio on leaving homepage
  useEffect(() => {
    return () => {
      templeAudio.stop();
      document.body.style.cursor = 'auto';
    };
  }, []);

  const toggleSound = () => {
    if (soundActive) {
      templeAudio.stop();
      setSoundActive(false);
    } else {
      templeAudio.start(ambientVolume);
      setSoundActive(true);
    }
  };

  const handleVolumeChange = (value: number) => {
    setAmbientVolume(value);
    templeAudio.setVolume(value);
    if (!soundActive && value > 0) {
      templeAudio.start(value);
      setSoundActive(true);
    }
  };

  const handlePortalHover = useCallback(
    (hovered: boolean) => {
      setIsPortalHovered(hovered);
      if (hovered && soundActive) {
        templeAudio.playMechanicalPulse();
      }
    },
    [soundActive]
  );

  const handleEnterExperience = useCallback(() => {
    if (isActivated) return;
    setIsActivated(true);
    if (soundActive) {
      templeAudio.playPortalActivation();
    }
    const delay = reduceMotion ? 150 : 950;
    window.setTimeout(() => {
      navigate('/experience/kemet-sun-temple');
    }, delay);
  }, [isActivated, soundActive, reduceMotion, navigate]);

  return (
    <div className="relative w-full h-[calc(100vh-5rem)] min-h-[540px] bg-[#100E0A] overflow-hidden">
      {/* 3D Temple Environment (isolated from React UI) */}
      <div className="absolute inset-0">
        {webglSupported ? <TempleCanvas
          quality={graphicsQuality}
          reduceMotion={reduceMotion}
          isActivated={isActivated}
          isPortalHovered={isPortalHovered}
          onPortalHoverChange={handlePortalHover}
          onPortalActivate={handleEnterExperience}
          onLoadProgress={handleLoadProgress}
          onSceneReady={handleSceneReady}
        /> : (
          <div className="h-full w-full bg-[radial-gradient(circle_at_center,#80502e55,#100E0A_70%)]" role="img" aria-label="Stylized temple sanctuary fallback" />
        )}
      </div>

      {/* Subtle Edge Vignette for Text Legibility without obscuring the Central Portal */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0"
        style={{
          background:
            'linear-gradient(90deg, rgba(16,14,10,0.82) 0%, rgba(16,14,10,0.42) 38%, rgba(16,14,10,0.08) 65%, rgba(16,14,10,0.35) 100%), linear-gradient(180deg, rgba(16,14,10,0.35) 0%, rgba(16,14,10,0) 25%, rgba(16,14,10,0.72) 100%)',
        }}
      />

      {isActivated && (
        <div
          aria-hidden="true"
          className={reduceMotion ? 'absolute inset-0 z-20 bg-[#D8B46A]/10' : 'portal-activation-flash absolute inset-0 z-20 pointer-events-none'}
        />
      )}

      {/* Interactive UI Overlay */}
      <div className="pointer-events-none relative z-10 h-full max-w-7xl mx-auto px-5 sm:px-8 lg:px-12 py-5 sm:py-10 lg:py-12 flex flex-col justify-between">
        {/* Top Row: Subtle Status & Audio Controls */}
        <div className="flex items-start justify-between gap-4">
          <div className="pointer-events-auto inline-flex items-center gap-2.5 px-3.5 py-1.5 bg-[#100E0A]/75 border border-[#D8B46A]/25 text-[10px] uppercase tracking-[0.26em] text-[#D8B46A]">
            <Sparkles className="w-3 h-3" />
            <span>Sanctum of Eternity</span>
          </div>

          {/* Optional Audio Control Pill */}
          <div className="pointer-events-auto flex items-center gap-3 px-3.5 py-2 bg-[#100E0A]/80 border border-[#D8B46A]/30">
            <button
              type="button"
              onClick={toggleSound}
              aria-label={soundActive ? 'Mute temple ambience' : 'Enable temple ambience'}
              className="inline-flex items-center gap-2 text-[10px] uppercase tracking-[0.22em] text-[#E8DDC6] hover:text-[#D8B46A] transition-colors cursor-pointer"
            >
              {soundActive ? (
                <Volume2 className="w-3.5 h-3.5 text-[#D8B46A]" />
              ) : (
                <VolumeX className="w-3.5 h-3.5 text-[#E8DDC6]/60" />
              )}
              <span className="hidden sm:inline">{soundActive ? 'Audio On' : 'Audio Muted'}</span>
            </button>
            <input
              type="range"
              min={0}
              max={1}
              step={0.05}
              value={ambientVolume}
              onChange={(e) => handleVolumeChange(parseFloat(e.target.value))}
              aria-label="Ambient volume"
              className="w-16 sm:w-20 accent-[#D8B46A] cursor-pointer"
            />
          </div>
        </div>

        {/* Main Typography & CTA */}
        <div ref={heroTextRef} className="max-w-xl my-auto py-4">
          <p className="hero-stagger text-[11px] sm:text-xs uppercase tracking-[0.34em] text-[#D8B46A] mb-3">
            BEYOND TIME. BEYOND REALITY.
          </p>

          <h1 className="hero-stagger font-display text-4xl sm:text-6xl lg:text-7xl font-semibold tracking-[0.14em] gold-text-gradient leading-none">
            TIMELESS
          </h1>

          <div className="hero-stagger mt-6 space-y-1.5 font-editorial text-xl sm:text-2xl text-[#E8DDC6]/90 leading-snug">
            <p>Explore civilizations.</p>
            <p>Discover lost worlds.</p>
            <p>Experience the future.</p>
          </div>

          <div className="hero-stagger pointer-events-auto mt-8 flex flex-col sm:flex-row items-stretch sm:items-center gap-3.5">
            <PrimaryButton size="lg" onClick={handleEnterExperience} disabled={isActivated}>
              <Compass className="w-4 h-4" />
              {isActivated ? 'Opening Portal...' : 'ENTER THE EXPERIENCE'}
            </PrimaryButton>
            <SecondaryButton size="lg" onClick={() => navigate('/timelines')}>
              <Clock className="w-4 h-4" />
              EXPLORE TIMELINES
            </SecondaryButton>
          </div>
        </div>

        {/* Bottom Interactive Hint */}
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-2 text-[10px] uppercase tracking-[0.24em] text-[#E8DDC6]/60">
          <span>
            {isPortalHovered
              ? 'Chronos Portal Aligned — Click to Enter'
              : 'Move pointer to shift perspective · Click the central portal to awaken'}
          </span>
          <span className="text-[#D8B46A]/75">
            {!webglSupported ? 'Simplified Navigation · ' : ''}Quality: {graphicsQuality.toUpperCase()}
          </span>
        </div>
      </div>

      {/* Actual Asset Loading Overlay */}
      {loaderVisible && (
        <div ref={loaderRef} className="absolute inset-0 z-30 bg-[#100E0A]">
          <LoadingScreen
            label="Preparing Ancient Sanctuary"
            progress={loadProgress}
            stage={loadStage}
          />
        </div>
      )}
    </div>
  );
};
