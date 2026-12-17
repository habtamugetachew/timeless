import React, { lazy, Suspense, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useLocation, useNavigate, useParams } from 'react-router-dom';
import { getWorldById, TEMPORAL_WORLDS, type TemporalWorld } from '../data/worlds';
import { useAppStore } from '../store/useAppStore';
import { useInteractionStore } from '../engine/interaction';
import { ExplorationHUD } from '../engine/ExplorationHUD';
import { MobileControls, type TouchInputState } from '../engine/MobileControls';
import { LoadingScreen } from '../components/ui/LoadingScreen';
import { PortalTravelPanel, PortalTravelTransition } from '../engine/PortalTravelUI';
import { templeAudio } from '../audio/templeAudio';
import { getDiscoveryById } from '../data/discoveries';
import { useDiscoveryStore } from '../store/useDiscoveryStore';
import { DiscoveryJournal } from '../components/discovery/DiscoveryJournal';
import { GuidedTourPanel } from '../components/discovery/GuidedTourPanel';
import { useAuth } from '../auth/useAuth';
import { useUserDataStore } from '../store/useUserDataStore';

const AncientTempleScene = lazy(() =>
  import('../scenes/exploration/TempleExplorationScene').then((module) => ({
    default: module.TempleExplorationScene,
  }))
);
const ProceduralWorldScene = lazy(() =>
  import('../scenes/exploration/ProceduralWorldScene').then((module) => ({
    default: module.ProceduralWorldScene,
  }))
);

function detectTouchCapable(): boolean {
  if (typeof window === 'undefined') return false;
  if (window.matchMedia('(pointer: coarse)').matches) return true;
  // Treat small viewports with touch hardware as touch devices, while preserving desktop mouse controls on touchscreen laptops.
  return window.innerWidth < 1024 && ('ontouchstart' in window || navigator.maxTouchPoints > 0);
}

export const ExperiencePage: React.FC = () => {
  const { worldId } = useParams<{ worldId: string }>();
  const world = getWorldById(worldId);
  return <ExperienceSession key={world.id} world={world} />;
};

const ExperienceSession: React.FC<{ world: TemporalWorld }> = ({ world }) => {
  const navigate = useNavigate();
  const location = useLocation();
  const { user } = useAuth();
  const userId = user?.id ?? null;
  const addNotification = useAppStore((s) => s.addNotification);
  const graphicsQuality = useAppStore((s) => s.graphicsQuality);
  const ambientVolume = useAppStore((s) => s.ambientVolume);

  const activeTargetId = useInteractionStore((s) => s.activeTargetId);
  const targets = useInteractionStore((s) => s.targets);
  const inspectedTarget = useInteractionStore((s) => s.inspectedTarget);
  const openInspection = useInteractionStore((s) => s.openInspection);
  const closeInspection = useInteractionStore((s) => s.closeInspection);
  const setGuidedTargetId = useInteractionStore((s) => s.setGuidedTargetId);
  const clearAllInteractions = useInteractionStore((s) => s.clearAll);
  const activeTarget = activeTargetId ? targets[activeTargetId] ?? null : null;
  const recordArtifactDiscovery = useDiscoveryStore((s) => s.recordArtifactDiscovery);
  const recordLocalWorldVisit = useDiscoveryStore((s) => s.recordWorldVisit);
  const saveAccountVisit = useUserDataStore((s) => s.recordWorldVisit);
  const saveAccountDiscovery = useUserDataStore((s) => s.toggleDiscovery);

  const [loadProgress, setLoadProgress] = useState(0);
  const [loadStage, setLoadStage] = useState(world.loadingStage);
  const [sceneReady, setSceneReady] = useState(false);
  const [isExploring, setIsExploring] = useState(false);
  const [isPaused, setIsPaused] = useState(false);
  const [showPortalMenu, setShowPortalMenu] = useState(false);
  const [showJournal, setShowJournal] = useState(false);
  const [tourStopIndex, setTourStopIndex] = useState<number | null>(null);
  const [travelDestination, setTravelDestination] = useState<TemporalWorld | null>(null);
  const [isArrivalVisible, setIsArrivalVisible] = useState(() => {
    const state = location.state as { arrival?: boolean } | null;
    return Boolean(state?.arrival);
  });
  const [soundActive, setSoundActive] = useState(false);
  const [isTouchDevice, setIsTouchDevice] = useState(detectTouchCapable);
  const [webglSupported] = useState(() => {
    try {
      const canvas = document.createElement('canvas');
      return Boolean(canvas.getContext('webgl2') || canvas.getContext('webgl'));
    } catch {
      return false;
    }
  });
  const tourTargets = useMemo(
    () => world.interactiveObjects.filter((target) => target.category !== 'portal'),
    [world]
  );
  const guidedTarget = tourStopIndex === null ? null : tourTargets[tourStopIndex] ?? null;
  const guidedDiscovery = guidedTarget ? getDiscoveryById(guidedTarget.id) : undefined;

  const canvasElRef = useRef<HTMLCanvasElement | null>(null);
  const touchInputRef = useRef<TouchInputState>({
    moveX: 0,
    moveY: 0,
    lookDeltaX: 0,
    lookDeltaY: 0,
  });

  useEffect(() => {
    const updateTouch = () => setIsTouchDevice(detectTouchCapable());
    window.addEventListener('resize', updateTouch);
    return () => window.removeEventListener('resize', updateTouch);
  }, []);

  useEffect(() => {
    if (!webglSupported) {
      setLoadProgress(100);
      setLoadStage('Simplified navigation ready');
      setSceneReady(true);
    }
  }, [webglSupported]);

  useEffect(() => {
    if (!sceneReady) return;
    recordLocalWorldVisit(world.id);
    if (userId) {
      void saveAccountVisit(userId, world.id).catch((error: unknown) => {
        addNotification({
          title: 'Visit Not Synced',
          message:
            error instanceof Error ? error.message : 'Your visit could not be saved to your account.',
          type: 'warning',
        });
      });
    }
  }, [
    sceneReady,
    world.id,
    userId,
    recordLocalWorldVisit,
    saveAccountVisit,
    addNotification,
  ]);

  useEffect(() => {
    return () => {
      clearAllInteractions();
      templeAudio.stop();
      if (document.pointerLockElement) document.exitPointerLock();
    };
  }, [clearAllInteractions]);

  useEffect(() => {
    if (!sceneReady || !isArrivalVisible) return;
    const timer = window.setTimeout(() => {
      setIsArrivalVisible(false);
      navigate(location.pathname, { replace: true, state: null });
    }, 1700);
    return () => window.clearTimeout(timer);
  }, [isArrivalVisible, sceneReady, navigate, location.pathname]);

  const requestDesktopPointerLock = useCallback(() => {
    if (isTouchDevice) return;
    const el = canvasElRef.current;
    if (el?.requestPointerLock) {
      try {
        const request = el.requestPointerLock() as unknown as Promise<void> | undefined;
        if (request && typeof request.catch === 'function') request.catch(() => {});
      } catch {
        // Browsers may deny pointer lock when the user gesture is no longer active.
      }
    }
  }, [isTouchDevice]);

  const releasePointerLock = useCallback(() => {
    if (document.pointerLockElement) document.exitPointerLock();
  }, []);

  const handleStartExplore = useCallback(() => {
    setIsExploring(true);
    setIsPaused(false);
    requestDesktopPointerLock();
  }, [requestDesktopPointerLock]);

  const handlePause = useCallback(() => {
    setIsPaused(true);
    releasePointerLock();
  }, [releasePointerLock]);

  const handleResume = useCallback(() => {
    setIsPaused(false);
    requestDesktopPointerLock();
  }, [requestDesktopPointerLock]);

  const handleExitToMenu = useCallback(() => {
    releasePointerLock();
    templeAudio.stop();
    navigate('/');
  }, [releasePointerLock, navigate]);

  const handleInteract = useCallback(() => {
    const state = useInteractionStore.getState();
    if (state.inspectedTarget) {
      closeInspection();
      requestDesktopPointerLock();
      return;
    }
    const target = state.activeTargetId ? state.targets[state.activeTargetId] : null;
    if (!target) return;

    releasePointerLock();
    if (target.category === 'portal') {
      setShowPortalMenu(true);
      return;
    }
    if (getDiscoveryById(target.id)) {
      recordArtifactDiscovery(target.id);
      if (userId) {
        void saveAccountDiscovery(userId, target.id, true).catch((error: unknown) => {
          addNotification({
            title: 'Discovery Not Synced',
            message: error instanceof Error ? error.message : 'Your discovery could not be saved.',
            type: 'warning',
          });
        });
      }
    } else {
      console.error(`Missing discovery catalog record for interactive artifact "${target.id}".`);
    }
    if (soundActive) templeAudio.playMechanicalPulse();
    openInspection(target);
  }, [
    closeInspection,
    openInspection,
    recordArtifactDiscovery,
    saveAccountDiscovery,
    releasePointerLock,
    requestDesktopPointerLock,
    soundActive,
    userId,
    addNotification,
  ]);

  const handleCloseInspection = useCallback(() => {
    closeInspection();
    requestDesktopPointerLock();
  }, [closeInspection, requestDesktopPointerLock]);

  const handleClosePortalMenu = useCallback(() => {
    setShowPortalMenu(false);
    requestDesktopPointerLock();
  }, [requestDesktopPointerLock]);

  const handleOpenPortals = useCallback(() => {
    releasePointerLock();
    setShowPortalMenu(true);
  }, [releasePointerLock]);

  const handleOpenJournal = useCallback(() => {
    releasePointerLock();
    setShowJournal(true);
  }, [releasePointerLock]);

  const handleCloseJournal = useCallback(() => {
    setShowJournal(false);
    if (isExploring && !isPaused) requestDesktopPointerLock();
  }, [isExploring, isPaused, requestDesktopPointerLock]);

  const handleToggleGuidedTour = useCallback(() => {
    if (tourStopIndex !== null) {
      setTourStopIndex(null);
      setGuidedTargetId(null);
      return;
    }
    if (tourTargets.length === 0) return;
    setTourStopIndex(0);
    setGuidedTargetId(tourTargets[0].id);
  }, [setGuidedTargetId, tourStopIndex, tourTargets]);

  const handleNextTourStop = useCallback(() => {
    if (tourStopIndex === null) return;
    const nextIndex = tourStopIndex + 1;
    if (nextIndex >= tourTargets.length) {
      setTourStopIndex(null);
      setGuidedTargetId(null);
      return;
    }
    setTourStopIndex(nextIndex);
    setGuidedTargetId(tourTargets[nextIndex].id);
  }, [setGuidedTargetId, tourStopIndex, tourTargets]);

  const handleExitGuidedTour = useCallback(() => {
    setTourStopIndex(null);
    setGuidedTargetId(null);
  }, [setGuidedTargetId]);

  const handleEscapeRequest = useCallback(() => {
    if (showPortalMenu) handleClosePortalMenu();
    else if (showJournal) handleCloseJournal();
    else if (inspectedTarget) handleCloseInspection();
  }, [
    showPortalMenu,
    showJournal,
    inspectedTarget,
    handleClosePortalMenu,
    handleCloseJournal,
    handleCloseInspection,
  ]);

  const handleTravel = useCallback(
    (worldToVisit: TemporalWorld) => {
      if (worldToVisit.id === world.id) return;
      if (soundActive) templeAudio.playPortalActivation();
      setTravelDestination(worldToVisit);
      setShowPortalMenu(false);
      releasePointerLock();
    },
    [releasePointerLock, soundActive, world.id]
  );

  const handleTransitionComplete = useCallback(() => {
    if (!travelDestination) return;
    navigate(`/experience/${travelDestination.id}`, { state: { arrival: true } });
  }, [navigate, travelDestination]);

  const handleToggleSound = useCallback(() => {
    if (soundActive) {
      templeAudio.stop();
      setSoundActive(false);
    } else {
      templeAudio.start(ambientVolume);
      setSoundActive(true);
    }
  }, [soundActive, ambientVolume]);

  const handleLoadProgress = useCallback((percent: number, stage: string) => {
    setLoadProgress(percent);
    setLoadStage(stage);
  }, []);
  const handleSceneReady = useCallback(() => setSceneReady(true), []);
  const handleCanvasReady = useCallback((el: HTMLCanvasElement) => {
    canvasElRef.current = el;
  }, []);
  const handlePointerLockChange = useCallback(() => {}, []);

  const sceneProps = {
    worldId: world.id,
    world,
    quality: graphicsQuality,
    isExploring,
    isPaused,
    isInspecting: Boolean(inspectedTarget) || showPortalMenu || showJournal,
    isTransitioning: Boolean(travelDestination),
    isTouchDevice,
    touchInputRef,
    onPauseRequest: handlePause,
    onInteractRequest: handleInteract,
    onEscapeRequest: handleEscapeRequest,
    onTransitionComplete: handleTransitionComplete,
    onPointerLockChange: handlePointerLockChange,
    onLoadProgress: handleLoadProgress,
    onSceneReady: handleSceneReady,
    onCanvasReady: handleCanvasReady,
  };

  return (
    <div className="relative h-[calc(100vh-5rem)] min-h-[540px] w-full select-none overflow-hidden bg-[#100E0A]">
      {webglSupported ? (
        <Suspense fallback={null}>
          {world.environment === 'ancient' ? (
            <AncientTempleScene {...sceneProps} />
          ) : (
            <ProceduralWorldScene {...sceneProps} />
          )}
        </Suspense>
      ) : (
        <section className="absolute inset-0 flex items-center justify-center px-6" aria-label="Simplified world navigation">
          <div className="max-w-xl border border-[#D8B46A]/30 bg-[#29231B]/50 p-8 text-center">
            <p className="text-xs uppercase tracking-[0.28em] text-[#D8B46A]">Simplified Navigation</p>
            <h1 className="mt-3 font-display text-3xl text-[#E8DDC6]">{world.title}</h1>
            <p className="mt-4 text-sm leading-relaxed text-[#E8DDC6]/75">{world.summary}</p>
            <button type="button" onClick={() => navigate('/discoveries')} className="mt-6 border border-[#D8B46A] px-5 py-3 text-xs uppercase tracking-[0.18em]">
              Browse Discoveries
            </button>
          </div>
        </section>
      )}

      {isTouchDevice &&
        isExploring &&
        !isPaused &&
        !inspectedTarget &&
        !showPortalMenu &&
        !showJournal && (
        <MobileControls
          inputRef={touchInputRef}
          activeTarget={activeTarget}
          onInteract={handleInteract}
        />
      )}

      <ExplorationHUD
        world={world}
        sceneReady={sceneReady}
        isExploring={isExploring}
        isPaused={isPaused}
        isTouchDevice={isTouchDevice}
        activeTarget={activeTarget}
        inspectedTarget={inspectedTarget}
        soundActive={soundActive}
        onToggleSound={handleToggleSound}
        onStartExplore={handleStartExplore}
        onResume={handleResume}
        onPause={handlePause}
        onOpenPortals={handleOpenPortals}
        onOpenJournal={handleOpenJournal}
        isGuidedTourActive={tourStopIndex !== null}
        onToggleGuidedTour={handleToggleGuidedTour}
        onExitToMenu={handleExitToMenu}
        onCloseInspection={handleCloseInspection}
      />

      {showJournal && <DiscoveryJournal onClose={handleCloseJournal} />}
      {guidedDiscovery && tourStopIndex !== null && (
        <GuidedTourPanel
          discovery={guidedDiscovery}
          step={tourStopIndex}
          total={tourTargets.length}
          onNext={handleNextTourStop}
          onExit={handleExitGuidedTour}
        />
      )}

      {showPortalMenu && (
        <PortalTravelPanel
          worlds={TEMPORAL_WORLDS}
          currentWorldId={world.id}
          onTravel={handleTravel}
          onClose={handleClosePortalMenu}
        />
      )}

      {travelDestination && (
        <PortalTravelTransition world={travelDestination} mode="departing" />
      )}
      {isArrivalVisible && sceneReady && (
        <PortalTravelTransition world={world} mode="arriving" />
      )}

      {!sceneReady && (
        <div className="absolute inset-0 z-40 bg-[#100E0A]">
          <LoadingScreen label={`Entering ${world.title}`} progress={loadProgress} stage={loadStage} />
        </div>
      )}
    </div>
  );
};
