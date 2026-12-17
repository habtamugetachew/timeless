import React, { useEffect, useRef, useState } from 'react';
import { Canvas } from '@react-three/fiber';
import * as THREE from 'three';
import type { GraphicsQuality } from '../../store/useAppStore';
import { createTempleMaterials, type TempleMaterialSet } from './materials';
import { TempleArchitecture } from './TempleArchitecture';
import { TimeMachinePortal } from './TimeMachinePortal';
import { CinematicCamera } from './CinematicCamera';
import {
  CinematicPostProcessing,
  ERA_ATMOSPHERE,
  EraEnvironmentMap,
  ProceduralSkyDome,
} from '../shared/EnvironmentLighting';

interface TempleCanvasProps {
  quality: GraphicsQuality;
  reduceMotion: boolean;
  isActivated: boolean;
  isPortalHovered: boolean;
  onPortalHoverChange: (hovered: boolean) => void;
  onPortalActivate: () => void;
  onLoadProgress: (percent: number, stage: string) => void;
  onSceneReady: () => void;
  onIntroComplete?: () => void;
}

export const TempleCanvas: React.FC<TempleCanvasProps> = ({
  quality,
  reduceMotion,
  isActivated,
  isPortalHovered,
  onPortalHoverChange,
  onPortalActivate,
  onLoadProgress,
  onSceneReady,
  onIntroComplete,
}) => {
  const [materials, setMaterials] = useState<TempleMaterialSet | null>(null);
  const progressCbRef = useRef(onLoadProgress);
  const readyCbRef = useRef(onSceneReady);

  useEffect(() => {
    progressCbRef.current = onLoadProgress;
    readyCbRef.current = onSceneReady;
  }, [onLoadProgress, onSceneReady]);

  useEffect(() => {
    let cancelled = false;
    let activeSet: TempleMaterialSet | null = null;
    setMaterials(null);

    createTempleMaterials(quality, (pct, stage) => {
      if (!cancelled) progressCbRef.current(pct, stage);
    }).then((matSet) => {
      if (cancelled) {
        matSet.dispose();
        return;
      }
      activeSet = matSet;
      setMaterials(matSet);
      readyCbRef.current();
    });

    return () => {
      cancelled = true;
      setMaterials(null);
      if (activeSet) {
        activeSet.dispose();
      }
    };
  }, [quality]);

  const dpr: [number, number] =
    quality === 'low' ? [0.75, 1] : quality === 'medium' ? [1, 1.35] : quality === 'high' ? [1, 1.75] : [1, 2];
  const shadows = quality !== 'low';
  const shadowSize = quality === 'ultra' ? 2048 : quality === 'high' ? 2048 : 1024;
  const atmo = ERA_ATMOSPHERE.ancient;

  return (
    <Canvas
      shadows={shadows}
      dpr={dpr}
      camera={{ position: [0, 5.4, 13.5], fov: 48, near: 0.1, far: 210 }}
      gl={{
        antialias: quality !== 'low',
        powerPreference: 'high-performance',
        toneMapping: THREE.ACESFilmicToneMapping,
        toneMappingExposure: 1.04,
      }}
      className="w-full h-full block"
    >
      <color attach="background" args={[atmo.fogColor]} />
      <fog attach="fog" args={[atmo.fogColor, atmo.fogNear, atmo.fogFar]} />

      <ProceduralSkyDome environment="ancient" reduceMotion={reduceMotion} />
      <EraEnvironmentMap environment="ancient" />

      <ambientLight intensity={0.3} color="#e8c896" />
      <hemisphereLight args={['#ffe3a8', '#523b24', 0.58]} />

      {quality !== 'low' && (
        <spotLight
          position={[0, 11.5, -10]}
          angle={0.34}
          penumbra={0.7}
          intensity={quality === 'ultra' || quality === 'high' ? 56 : 38}
          distance={30}
          decay={1.6}
          color="#ffe0a3"
        />
      )}

      {/* Golden Afternoon Desert Sunlight */}
      <directionalLight
        position={[14, 22, -26]}
        intensity={2.35}
        color="#ffe5b0"
        castShadow={shadows}
        shadow-bias={-0.0004}
        shadow-mapSize-width={shadowSize}
        shadow-mapSize-height={shadowSize}
        shadow-camera-near={2}
        shadow-camera-far={75}
        shadow-camera-left={-22}
        shadow-camera-right={22}
        shadow-camera-top={24}
        shadow-camera-bottom={-26}
      />

      {materials && (
        <>
          <TempleArchitecture materials={materials} quality={quality} />
          <TimeMachinePortal
            materials={materials}
            isHovered={isPortalHovered}
            isActivated={isActivated}
            onHoverChange={onPortalHoverChange}
            onActivate={onPortalActivate}
          />
        </>
      )}

      <CinematicCamera
        ready={Boolean(materials)}
        reduceMotion={reduceMotion}
        isActivated={isActivated}
        onIntroComplete={onIntroComplete}
      />
      <CinematicPostProcessing quality={quality} environment="ancient" />
    </Canvas>
  );
};
