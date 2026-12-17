import React, { useEffect, useMemo, useRef } from 'react';
import { Canvas } from '@react-three/fiber';
import * as THREE from 'three';
import { FirstPersonController } from '../../engine/FirstPersonController';
import { useInteractionStore } from '../../engine/interaction';
import type { TouchInputState } from '../../engine/MobileControls';
import type { TemporalWorld, WorldEnvironment } from '../../data/worlds';
import { useAppStore, type GraphicsQuality } from '../../store/useAppStore';
import {
  CinematicPostProcessing,
  ERA_ATMOSPHERE,
  EraEnvironmentMap,
  ProceduralSkyDome,
} from '../shared/EnvironmentLighting';
import { MEDIEVAL_CONFIG, MedievalWorld } from '../worlds/MedievalWorld';
import { INDUSTRIAL_CONFIG, IndustrialWorld } from '../worlds/IndustrialWorld';
import { FUTURE_CONFIG, FutureWorld } from '../worlds/FutureWorld';
import { UNKNOWN_CONFIG, UnknownWorld } from '../worlds/UnknownWorld';
import type { WorldModuleConfig } from '../worlds/types';

interface ProceduralWorldSceneProps {
  world: TemporalWorld;
  quality: GraphicsQuality;
  isExploring: boolean;
  isPaused: boolean;
  isInspecting: boolean;
  isTransitioning: boolean;
  isTouchDevice: boolean;
  touchInputRef: React.MutableRefObject<TouchInputState>;
  onPauseRequest: () => void;
  onInteractRequest: () => void;
  onEscapeRequest: () => void;
  onTransitionComplete: () => void;
  onPointerLockChange: (locked: boolean) => void;
  onLoadProgress: (percent: number, stage: string) => void;
  onSceneReady: () => void;
  onCanvasReady: (el: HTMLCanvasElement) => void;
}

const WORLD_CONFIGS: Record<Exclude<WorldEnvironment, 'ancient'>, WorldModuleConfig> = {
  medieval: MEDIEVAL_CONFIG,
  modern: INDUSTRIAL_CONFIG,
  future: FUTURE_CONFIG,
  unknown: UNKNOWN_CONFIG,
};

const ERA_LIGHTS: Record<
  Exclude<WorldEnvironment, 'ancient'>,
  {
    ambientColor: string;
    ambientIntensity: number;
    hemiSky: string;
    hemiGround: string;
    hemiIntensity: number;
    sunPos: [number, number, number];
    sunColor: string;
    sunIntensity: number;
  }
> = {
  medieval: {
    ambientColor: '#d0d7df',
    ambientIntensity: 0.34,
    hemiSky: '#c9d7e3',
    hemiGround: '#3e3d30',
    hemiIntensity: 0.56,
    sunPos: [-16, 22, -20],
    sunColor: '#fff1d1',
    sunIntensity: 2.0,
  },
  modern: {
    ambientColor: '#9b7c66',
    ambientIntensity: 0.34,
    hemiSky: '#7d6c67',
    hemiGround: '#241e1a',
    hemiIntensity: 0.52,
    sunPos: [-18, 16, -24],
    sunColor: '#f5b06e',
    sunIntensity: 1.55,
  },
  future: {
    ambientColor: '#c4e7eb',
    ambientIntensity: 0.36,
    hemiSky: '#b8f2f5',
    hemiGround: '#4a4538',
    hemiIntensity: 0.62,
    sunPos: [14, 24, -22],
    sunColor: '#fff6e0',
    sunIntensity: 2.35,
  },
  unknown: {
    ambientColor: '#674e91',
    ambientIntensity: 0.42,
    hemiSky: '#8c65c9',
    hemiGround: '#1a1226',
    hemiIntensity: 0.56,
    sunPos: [10, 18, -24],
    sunColor: '#d3adff',
    sunIntensity: 1.55,
  },
};

export const ProceduralWorldScene: React.FC<ProceduralWorldSceneProps> = ({
  world,
  quality,
  isExploring,
  isPaused,
  isInspecting,
  isTransitioning,
  isTouchDevice,
  touchInputRef,
  onPauseRequest,
  onInteractRequest,
  onEscapeRequest,
  onTransitionComplete,
  onPointerLockChange,
  onLoadProgress,
  onSceneReady,
  onCanvasReady,
}) => {
  const reduceMotion = useAppStore((s) => s.reduceMotion);
  const activeTargetId = useInteractionStore((s) => s.activeTargetId);
  const guidedTargetId = useInteractionStore((s) => s.guidedTargetId);

  const envKey: Exclude<WorldEnvironment, 'ancient'> =
    world.environment === 'ancient' ? 'medieval' : world.environment;
  const config = WORLD_CONFIGS[envKey];
  const atmo = ERA_ATMOSPHERE[envKey];
  const lights = ERA_LIGHTS[envKey];

  const colliders = useMemo(() => config.colliders, [config]);
  const floors = useMemo(() => config.floors, [config]);

  const onLoadProgressRef = useRef(onLoadProgress);
  const onSceneReadyRef = useRef(onSceneReady);

  useEffect(() => {
    onLoadProgressRef.current = onLoadProgress;
    onSceneReadyRef.current = onSceneReady;
  }, [onLoadProgress, onSceneReady]);

  useEffect(() => {
    let active = true;
    onLoadProgressRef.current(22, world.loadingStage);
    const progressTimer = window.setTimeout(() => {
      if (active) onLoadProgressRef.current(68, `Synthesizing PBR Surfaces · ${world.title}`);
    }, 120);
    const readyTimer = window.setTimeout(() => {
      if (active) {
        onLoadProgressRef.current(100, `${world.title} Ready`);
        onSceneReadyRef.current();
      }
    }, 340);
    return () => {
      active = false;
      window.clearTimeout(progressTimer);
      window.clearTimeout(readyTimer);
    };
  }, [world]);

  const dpr: [number, number] =
    quality === 'low'
      ? [1, 1]
      : quality === 'medium'
        ? [1, 1.35]
        : quality === 'high'
          ? [1, 1.75]
          : [1, 2];
  const shadows = quality !== 'low';
  const shadowSize = quality === 'ultra' || quality === 'high' ? 2048 : 1024;

  const worldProps = {
    world,
    quality,
    reduceMotion,
    activeTargetId,
    guidedTargetId,
  };

  return (
    <Canvas
      shadows={shadows}
      dpr={dpr}
      camera={{
        position: [config.spawnPosition[0], config.spawnPosition[1] + 1.68, config.spawnPosition[2]],
        fov: 62,
        near: 0.1,
        far: 210,
      }}
      onCreated={({ gl }) => onCanvasReady(gl.domElement)}
      gl={{
        antialias: quality !== 'low',
        powerPreference: 'high-performance',
        toneMapping: THREE.ACESFilmicToneMapping,
        toneMappingExposure: 1.05,
      }}
      className="w-full h-full block"
    >
      <color attach="background" args={[atmo.fogColor]} />
      <fog attach="fog" args={[atmo.fogColor, atmo.fogNear, atmo.fogFar]} />

      <ProceduralSkyDome environment={envKey} reduceMotion={reduceMotion} />
      <EraEnvironmentMap environment={envKey} />

      <ambientLight intensity={lights.ambientIntensity} color={lights.ambientColor} />
      <hemisphereLight args={[lights.hemiSky, lights.hemiGround, lights.hemiIntensity]} />

      <directionalLight
        position={lights.sunPos}
        intensity={lights.sunIntensity}
        color={lights.sunColor}
        castShadow={shadows}
        shadow-bias={-0.0004}
        shadow-mapSize-width={shadowSize}
        shadow-mapSize-height={shadowSize}
        shadow-camera-near={2}
        shadow-camera-far={80}
        shadow-camera-left={-22}
        shadow-camera-right={22}
        shadow-camera-top={24}
        shadow-camera-bottom={-26}
      />

      {envKey === 'medieval' && <MedievalWorld {...worldProps} />}
      {envKey === 'modern' && <IndustrialWorld {...worldProps} />}
      {envKey === 'future' && <FutureWorld {...worldProps} />}
      {envKey === 'unknown' && <UnknownWorld {...worldProps} />}

      <FirstPersonController
        spawnPosition={config.spawnPosition}
        spawnYaw={0}
        colliders={colliders}
        floors={floors}
        bounds={config.bounds}
        isExploring={isExploring}
        isPaused={isPaused}
        isInspecting={isInspecting}
        isTransitioning={isTransitioning}
        isTouchDevice={isTouchDevice}
        touchInputRef={touchInputRef}
        onPauseRequest={onPauseRequest}
        onInteractRequest={onInteractRequest}
        onEscapeRequest={onEscapeRequest}
        onPointerLockChange={onPointerLockChange}
        onTransitionComplete={onTransitionComplete}
      />

      <CinematicPostProcessing quality={quality} environment={envKey} />
    </Canvas>
  );
};
