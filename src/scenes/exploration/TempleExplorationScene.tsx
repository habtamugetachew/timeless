import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { useAppStore, type GraphicsQuality } from '../../store/useAppStore';
import { createTempleMaterials, type TempleMaterialSet } from '../temple/materials';
import { TempleArchitecture } from '../temple/TempleArchitecture';
import { TimeMachinePortal } from '../temple/TimeMachinePortal';
import { FirstPersonController } from '../../engine/FirstPersonController';
import { InteractiveArtifact } from '../../engine/InteractiveArtifact';
import { useInteractionStore } from '../../engine/interaction';
import type { FloorSurface, WorldBounds, WorldCollider } from '../../engine/collision';
import type { TouchInputState } from '../../engine/MobileControls';
import { getWorldById } from '../../data/worlds';
import {
  CinematicPostProcessing,
  ERA_ATMOSPHERE,
  EraEnvironmentMap,
  ProceduralSkyDome,
} from '../shared/EnvironmentLighting';

const COLUMN_Z_POSITIONS = [10, 2, -6, -14];
const TEMPLE_SPAWN_POSITION: [number, number, number] = [0, 0, 12.5];

export const TEMPLE_BOUNDS: WorldBounds = {
  minX: -8.65,
  maxX: 8.65,
  minZ: -23.2,
  maxZ: 16.0,
};

export const TEMPLE_FLOORS: FloorSurface[] = [
  // Stepped circular dais beneath the Time Machine
  { type: 'disc', x: 0, z: -18.3, radius: 4.8, topY: 0.36 },
  { type: 'disc', x: 0, z: -18.3, radius: 4.1, topY: 0.55 },
];

export const TEMPLE_COLLIDERS: WorldCollider[] = [
  // 8 monumental columns (plinths 2.25 x 2.25)
  ...COLUMN_Z_POSITIONS.flatMap((z) =>
    [-5.4, 5.4].map(
      (x): WorldCollider => ({
        type: 'box',
        minX: x - 1.15,
        maxX: x + 1.15,
        minZ: z - 1.15,
        maxZ: z + 1.15,
        minY: 0,
        maxY: 9,
      })
    )
  ),
  // Portal flanking braziers
  { type: 'cylinder', x: -4.1, z: -16.8, radius: 0.58, minY: 0, maxY: 2.5 },
  { type: 'cylinder', x: 4.1, z: -16.8, radius: 0.58, minY: 0, maxY: 2.5 },
  // Carved guardian sphinx sculptures by the temple entrance
  { type: 'box', minX: -4.6, maxX: -2.4, minZ: 9.9, maxZ: 11.1, minY: 0, maxY: 2.4 },
  { type: 'box', minX: 2.4, maxX: 4.6, minZ: 9.9, maxZ: 11.1, minY: 0, maxY: 2.4 },
  // Central Time Machine arch plane so visitors stand on the dais in front of the core
  { type: 'box', minX: -3.85, maxX: 3.85, minZ: -19.25, maxZ: -18.05, minY: 0, maxY: 7 },
  // Artifact pedestals
  { type: 'box', minX: -3.82, maxX: -2.58, minZ: 0.88, maxZ: 2.12, minY: 0, maxY: 2.2 },
  { type: 'box', minX: 2.58, maxX: 3.82, minZ: -4.12, maxZ: -2.88, minY: 0, maxY: 3.2 },
  { type: 'box', minX: -3.82, maxX: -2.58, minZ: -10.62, maxZ: -9.38, minY: 0, maxY: 2.4 },
];

const AstrolabeRelic: React.FC<{ materials: TempleMaterialSet; focused: boolean }> = ({
  materials,
  focused,
}) => {
  const outerArmRef = useRef<THREE.Group>(null);
  const innerArmRef = useRef<THREE.Group>(null);

  useFrame((_, delta) => {
    const rate = focused ? 0.9 : 0.35;
    if (outerArmRef.current) outerArmRef.current.rotation.y += delta * rate;
    if (innerArmRef.current) {
      innerArmRef.current.rotation.x += delta * rate * 0.8;
      innerArmRef.current.rotation.z += delta * rate * 0.4;
    }
  });

  return (
    <group position={[-3.2, 0, 1.5]}>
      {/* Stepped Obsidian & Lotus-Carved Sandstone Pedestal */}
      <mesh position={[0, 0.1, 0]} castShadow receiveShadow>
        <boxGeometry args={[1.28, 0.2, 1.28]} />
        <primitive object={materials.darkObsidian} attach="material" />
      </mesh>
      <mesh position={[0, 0.62, 0]} castShadow receiveShadow>
        <cylinderGeometry args={[0.42, 0.5, 0.86, 16]} />
        <primitive object={materials.carvedSandstone} attach="material" />
      </mesh>
      <mesh position={[0, 1.12, 0]} castShadow>
        <cylinderGeometry args={[0.56, 0.42, 0.18, 16]} />
        <primitive object={materials.agedBronze} attach="material" />
      </mesh>
      <mesh position={[0, 1.24, 0]}>
        <boxGeometry args={[0.98, 0.06, 0.98]} />
        <primitive object={materials.polishedGold} attach="material" />
      </mesh>

      {/* Bronze Meridian Cradle */}
      <mesh position={[0, 1.68, 0]} rotation={[0, Math.PI / 4, 0]} castShadow>
        <torusGeometry args={[0.44, 0.028, 12, 48, Math.PI]} />
        <primitive object={materials.agedBronze} attach="material" />
      </mesh>
      <mesh position={[0, 1.32, 0]} castShadow>
        <cylinderGeometry args={[0.05, 0.09, 0.18, 12]} />
        <primitive object={materials.agedBronze} attach="material" />
      </mesh>

      {/* Multi-Ring Armillary Sphere */}
      <group ref={outerArmRef} position={[0, 1.72, 0]}>
        <mesh castShadow>
          <torusGeometry args={[0.38, 0.026, 16, 48]} />
          <primitive object={materials.polishedGold} attach="material" />
        </mesh>
        <mesh rotation={[Math.PI / 2, 0.41, 0]}>
          <torusGeometry args={[0.34, 0.02, 14, 48]} />
          <primitive object={materials.agedBronze} attach="material" />
        </mesh>
        {/* Sighting Alidade Bar */}
        <mesh rotation={[0.4, 0, Math.PI / 4]}>
          <cylinderGeometry args={[0.014, 0.014, 0.78, 8]} />
          <primitive object={materials.polishedGold} attach="material" />
        </mesh>
        <group ref={innerArmRef}>
          <mesh rotation={[Math.PI / 3, 0, 0]}>
            <torusGeometry args={[0.25, 0.018, 12, 40]} />
            <primitive object={materials.polishedGold} attach="material" />
          </mesh>
          <mesh>
            <octahedronGeometry args={[0.095, 0]} />
            <meshStandardMaterial
              color="#ffe296"
              emissive="#e0a943"
              emissiveIntensity={focused ? 1.5 : 0.65}
              metalness={0.85}
              roughness={0.18}
            />
          </mesh>
        </group>
      </group>

      <pointLight
        position={[0, 1.95, 0]}
        color="#f0c46c"
        intensity={focused ? 5.5 : 2.2}
        distance={5.5}
      />
    </group>
  );
};

function createArchSteleGeometry(): THREE.BufferGeometry {
  const shape = new THREE.Shape();
  shape.moveTo(-0.46, 0);
  shape.lineTo(0.46, 0);
  shape.lineTo(0.44, 1.45);
  shape.absarc(0, 1.45, 0.44, 0, Math.PI, false);
  shape.lineTo(-0.46, 0);
  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: 0.24,
    bevelEnabled: true,
    bevelThickness: 0.035,
    bevelSize: 0.03,
    bevelSegments: 2,
  });
  geo.translate(0, 0, -0.12);
  return geo;
}

const FoundationStele: React.FC<{ materials: TempleMaterialSet; focused: boolean }> = ({
  materials,
  focused,
}) => {
  const steleGeo = useMemo(() => createArchSteleGeometry(), []);
  useEffect(() => () => steleGeo.dispose(), [steleGeo]);

  return (
    <group position={[3.2, 0, -3.5]} rotation={[0, -0.45, 0]}>
      {/* Stepped Granite & Obsidian Offering Base */}
      <mesh position={[0, 0.12, 0.08]} castShadow receiveShadow>
        <boxGeometry args={[1.38, 0.24, 1.12]} />
        <primitive object={materials.darkObsidian} attach="material" />
      </mesh>
      <mesh position={[0, 0.36, 0]} castShadow receiveShadow>
        <boxGeometry args={[1.15, 0.26, 0.78]} />
        <primitive object={materials.graniteRed} attach="material" />
      </mesh>

      {/* Round-Topped Sculpted Egyptian Stele */}
      <mesh geometry={steleGeo} material={materials.carvedSandstone} position={[0, 0.48, -0.04]} castShadow receiveShadow />
      {/* Carved Relief Frame Border & Inscribed Stele Bands */}
      <mesh position={[0, 1.15, 0.085]} castShadow>
        <boxGeometry args={[0.74, 1.18, 0.04]} />
        <primitive object={materials.carvedFrieze} attach="material" />
      </mesh>

      {/* Gilded Winged Sun-Disc Relief Medallion in Lunette */}
      <mesh position={[0, 1.92, 0.13]} castShadow>
        <sphereGeometry args={[0.11, 16, 12]} />
        <primitive object={materials.polishedGold} attach="material" />
      </mesh>
      <mesh position={[0, 1.92, 0.11]} castShadow>
        <boxGeometry args={[0.56, 0.055, 0.04]} />
        <primitive object={materials.polishedGold} attach="material" />
      </mesh>

      {/* Libation Offering Jars on Front Offering Shelf */}
      {[-0.3, 0.3].map((ox) => (
        <mesh key={`jar-${ox}`} position={[ox, 0.38, 0.42]} castShadow>
          <cylinderGeometry args={[0.055, 0.085, 0.26, 12]} />
          <primitive object={materials.sandstoneColumn} attach="material" />
        </mesh>
      ))}
      <mesh position={[0, 0.34, 0.44]} castShadow>
        <cylinderGeometry args={[0.14, 0.09, 0.16, 14]} />
        <primitive object={materials.agedBronze} attach="material" />
      </mesh>

      <pointLight
        position={[-0.35, 1.75, 0.55]}
        color="#f0c46c"
        intensity={focused ? 5.2 : 1.9}
        distance={5.5}
      />
    </group>
  );
};

const AnkhAltar: React.FC<{ materials: TempleMaterialSet; focused: boolean }> = ({
  materials,
  focused,
}) => {
  const relicRef = useRef<THREE.Group>(null);
  useFrame(({ clock }, delta) => {
    if (relicRef.current) {
      relicRef.current.position.y = 1.62 + Math.sin(clock.getElapsedTime() * 1.8) * 0.035;
      relicRef.current.rotation.y += delta * (focused ? 0.9 : 0.4);
    }
  });

  return (
    <group position={[-3.2, 0, -10.0]}>
      {/* Stepped Obsidian Sanctuary Altar */}
      <mesh position={[0, 0.12, 0]} castShadow receiveShadow>
        <boxGeometry args={[1.32, 0.24, 1.32]} />
        <primitive object={materials.darkObsidian} attach="material" />
      </mesh>
      <mesh position={[0, 0.64, 0]} castShadow receiveShadow>
        <boxGeometry args={[1.04, 0.84, 1.04]} />
        <primitive object={materials.darkObsidian} attach="material" />
      </mesh>
      <mesh position={[0, 0.64, 0]} castShadow>
        <boxGeometry args={[1.08, 0.22, 1.08]} />
        <primitive object={materials.carvedFrieze} attach="material" />
      </mesh>
      <mesh position={[0, 1.12, 0]} castShadow>
        <boxGeometry args={[1.18, 0.1, 1.18]} />
        <primitive object={materials.agedBronze} attach="material" />
      </mesh>
      <mesh position={[0, 1.19, 0]}>
        <boxGeometry args={[1.02, 0.05, 1.02]} />
        <primitive object={materials.polishedGold} attach="material" />
      </mesh>

      {/* Corner Uraeus Standards */}
      {[-0.44, 0.44].map((x) => (
        <mesh key={`std-${x}`} position={[x, 1.32, 0.44]} castShadow>
          <cylinderGeometry args={[0.03, 0.055, 0.26, 10]} />
          <primitive object={materials.agedBronze} attach="material" />
        </mesh>
      ))}

      {/* Sculpted Golden Ankh */}
      <group ref={relicRef} position={[0, 1.62, 0]}>
        <mesh position={[0, 0.23, 0]} castShadow>
          <torusGeometry args={[0.145, 0.034, 16, 36]} />
          <primitive object={materials.polishedGold} attach="material" />
        </mesh>
        <mesh position={[0, 0.03, 0]} castShadow>
          <boxGeometry args={[0.38, 0.064, 0.064]} />
          <primitive object={materials.polishedGold} attach="material" />
        </mesh>
        <mesh position={[0, -0.15, 0]} castShadow>
          <cylinderGeometry args={[0.034, 0.044, 0.36, 12]} />
          <primitive object={materials.polishedGold} attach="material" />
        </mesh>
        <mesh position={[0, 0.04, 0]}>
          <octahedronGeometry args={[0.055, 0]} />
          <meshStandardMaterial
            color="#ffe5a3"
            emissive="#f2be5c"
            emissiveIntensity={focused ? 1.5 : 0.7}
            metalness={0.8}
            roughness={0.2}
          />
        </mesh>
      </group>

      <pointLight
        position={[0, 1.88, 0]}
        color="#f0c46c"
        intensity={focused ? 5.5 : 2.3}
        distance={5.5}
      />
    </group>
  );
};

interface TempleExplorationSceneProps {
  worldId: string;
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

export const TempleExplorationScene: React.FC<TempleExplorationSceneProps> = ({
  worldId,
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
  const [materials, setMaterials] = useState<TempleMaterialSet | null>(null);
  const reduceMotion = useAppStore((s) => s.reduceMotion);
  const activeTargetId = useInteractionStore((s) => s.activeTargetId);
  const guidedTargetId = useInteractionStore((s) => s.guidedTargetId);
  const inspectedTarget = useInteractionStore((s) => s.inspectedTarget);
  const [astrolabeTarget, steleTarget, ankhTarget, portalTarget] =
    getWorldById(worldId).interactiveObjects;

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
      if (activeSet) activeSet.dispose();
    };
  }, [quality]);

  const dpr: [number, number] =
    quality === 'low' ? [1, 1] : quality === 'medium' ? [1, 1.35] : quality === 'high' ? [1, 1.75] : [1, 2];
  const shadows = quality !== 'low';
  const shadowSize = quality === 'ultra' ? 2048 : quality === 'high' ? 2048 : 1024;
  const atmo = ERA_ATMOSPHERE.ancient;

  return (
    <Canvas
      shadows={shadows}
      dpr={dpr}
      camera={{ position: [0, 1.68, 12.5], fov: 62, near: 0.1, far: 210 }}
      onCreated={({ gl }) => {
        onCanvasReady(gl.domElement);
      }}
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

      <ProceduralSkyDome environment="ancient" reduceMotion={reduceMotion} />
      <EraEnvironmentMap environment="ancient" />

      <ambientLight intensity={0.32} color="#e6c794" />
      <hemisphereLight args={['#ffe3a8', '#523b24', 0.6]} />

      {/* Warm Golden Egyptian Sunlight Streaming Across the Sanctuary */}
      <directionalLight
        position={[14, 22, -26]}
        intensity={2.4}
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

          <InteractiveArtifact target={astrolabeTarget} ringPosition={[-3.2, 0.05, 1.5]}>
            <AstrolabeRelic
              materials={materials}
              focused={activeTargetId === astrolabeTarget.id || guidedTargetId === astrolabeTarget.id}
            />
          </InteractiveArtifact>

          <InteractiveArtifact target={steleTarget} ringPosition={[3.2, 0.05, -3.5]}>
            <FoundationStele
              materials={materials}
              focused={activeTargetId === steleTarget.id || guidedTargetId === steleTarget.id}
            />
          </InteractiveArtifact>

          <InteractiveArtifact target={ankhTarget} ringPosition={[-3.2, 0.05, -10.0]}>
            <AnkhAltar
              materials={materials}
              focused={activeTargetId === ankhTarget.id || guidedTargetId === ankhTarget.id}
            />
          </InteractiveArtifact>

          <InteractiveArtifact
            target={portalTarget}
            ringPosition={[0, 0.58, -16.8]}
            ringRadius={1.25}
          >
            <TimeMachinePortal
              materials={materials}
              isHovered={activeTargetId === portalTarget.id}
              isActivated={inspectedTarget?.id === portalTarget.id}
              interactiveCursor={false}
              onHoverChange={() => {}}
              onActivate={() => {
                if (activeTargetId === portalTarget.id) {
                  onInteractRequest();
                }
              }}
            />
          </InteractiveArtifact>
        </>
      )}

      <FirstPersonController
        spawnPosition={TEMPLE_SPAWN_POSITION}
        spawnYaw={0}
        colliders={TEMPLE_COLLIDERS}
        floors={TEMPLE_FLOORS}
        bounds={TEMPLE_BOUNDS}
        isExploring={isExploring}
        isPaused={isPaused}
        isInspecting={isInspecting}
        isTransitioning={isTransitioning}
        isTouchDevice={isTouchDevice}
        touchInputRef={touchInputRef}
        onPauseRequest={onPauseRequest}
        onInteractRequest={onInteractRequest}
        onEscapeRequest={onEscapeRequest}
        onTransitionComplete={onTransitionComplete}
        onPointerLockChange={onPointerLockChange}
      />
      <CinematicPostProcessing quality={quality} environment="ancient" />
    </Canvas>
  );
};
