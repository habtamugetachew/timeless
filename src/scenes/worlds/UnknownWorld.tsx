import React, { useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import type { GraphicsQuality } from '../../store/useAppStore';
import { InteractiveArtifact } from '../../engine/InteractiveArtifact';
import {
  PbrMaterialTracker,
  createAstralCarvedMaterial,
  createCrystalMaterial,
  createMetalMaterial,
  createNaturalGroundMaterial,
} from '../shared/pbrTextures';
import { AtmosphericMotes, DisplacedRock } from '../shared/NatureAndProps';
import { EraChronosPortal } from '../shared/EraChronosPortal';
import type { WorldModuleConfig, WorldRenderProps } from './types';

export const UNKNOWN_CONFIG: WorldModuleConfig = {
  bounds: { minX: -12.5, maxX: 12.5, minZ: -18.5, maxZ: 13.8 },
  spawnPosition: [0, 0, 10.5],
  floors: [
    // Stepped Rift Gate dais
    { type: 'disc', x: 0, z: -15, radius: 3.7, topY: 0.2 },
    { type: 'disc', x: 0, z: -15, radius: 2.95, topY: 0.36 },
  ],
  colliders: [
    // Flanking broken astral ruin piers & crystal outcrops
    { type: 'box', minX: -9.5, maxX: -6.4, minZ: -10.5, maxZ: -6.5, minY: 0, maxY: 8 },
    { type: 'box', minX: 6.4, maxX: 9.5, minZ: -10.5, maxZ: -6.5, minY: 0, maxY: 8 },
    { type: 'cylinder', x: -7.5, z: 3.5, radius: 1.4, minY: 0, maxY: 4 },
    { type: 'cylinder', x: 7.5, z: 2.8, radius: 1.4, minY: 0, maxY: 4 },
    // Interactive Unwritten Monolith & Keystone
    { type: 'box', minX: -4.1, maxX: -2.3, minZ: -4.9, maxZ: -3.1, minY: 0, maxY: 5 },
    { type: 'cylinder', x: 3.2, z: -8.0, radius: 0.95, minY: 0, maxY: 3 },
    // Rift Time Gate
    { type: 'box', minX: -2.8, maxX: 2.8, minZ: -15.6, maxZ: -14.4, minY: 0, maxY: 5 },
  ],
};

function useUnknownMaterials(quality: GraphicsQuality) {
  return useMemo(() => {
    const tracker = new PbrMaterialTracker();

    const astralSlate = createAstralCarvedMaterial(tracker, quality, '#29223e', '#6f48ad', 3, 6);
    const basaltCrag = createNaturalGroundMaterial(tracker, quality, '#29213a', '#161124', {
      repeatX: 6,
      repeatY: 6,
      roughness: 0.84,
      seed: 317,
    });
    const electrum = createMetalMaterial(tracker, quality, {
      baseHex: '#b4986a',
      patinaHex: '#4f3a6e',
      roughness: 0.28,
      metalness: 0.9,
      envMapIntensity: 1.35,
      seed: 331,
    });
    const amethystCrystal = createCrystalMaterial(tracker, quality, '#9a64e8', '#7338cf', 0.85);
    const cyanShard = createCrystalMaterial(tracker, quality, '#6ad7f5', '#2a8ab5', 0.72);
    const runeGlow = tracker.trackMaterial(
      new THREE.MeshStandardMaterial({
        color: '#dfc2ff',
        emissive: '#a161ff',
        emissiveIntensity: 1.45,
        roughness: 0.2,
      })
    );

    return {
      astralSlate,
      basaltCrag,
      electrum,
      amethystCrystal,
      cyanShard,
      runeGlow,
      dispose: () => tracker.dispose(),
    };
  }, [quality]);
}

type UnknownMatSet = ReturnType<typeof useUnknownMaterials>;

// Cluster of tapered hexagonal crystal spires emerging from displaced basalt rock
const CrystalCluster: React.FC<{
  position: [number, number, number];
  scale?: number;
  mats: UnknownMatSet;
  seed?: number;
}> = ({ position, scale = 1, mats, seed = 1 }) => (
  <group position={position} scale={scale}>
    <DisplacedRock position={[0, 0.25, 0]} scale={[1.2, 0.55, 1.1]} seed={seed} material={mats.basaltCrag} />
    {[
      { p: [0, 1.05, 0] as [number, number, number], r: [0.08, 0.12, 0.05] as [number, number, number], h: 1.65, rad: 0.22 },
      { p: [0.35, 0.78, 0.2] as [number, number, number], r: [0.22, 0.4, -0.35] as [number, number, number], h: 1.15, rad: 0.16 },
      { p: [-0.32, 0.72, -0.18] as [number, number, number], r: [-0.25, 0.9, 0.3] as [number, number, number], h: 1.05, rad: 0.15 },
    ].map((c, i) => (
      <group key={`cr-${i}`} position={c.p} rotation={c.r}>
        <mesh castShadow>
          <cylinderGeometry args={[c.rad * 0.72, c.rad, c.h, 6]} />
          <primitive object={i === 1 ? mats.cyanShard : mats.amethystCrystal} attach="material" />
        </mesh>
        <mesh position={[0, c.h * 0.5 + c.rad * 0.6, 0]}>
          <coneGeometry args={[c.rad * 0.72, c.rad * 1.2, 6]} />
          <primitive object={i === 1 ? mats.cyanShard : mats.amethystCrystal} attach="material" />
        </mesh>
      </group>
    ))}
  </group>
);

// Floating fractured basalt island bearing carved megalithic ruin fragments
const FloatingRuinIsland: React.FC<{
  position: [number, number, number];
  scale?: number;
  seed: number;
  mats: UnknownMatSet;
  hasPillar?: boolean;
}> = ({ position, scale = 1, seed, mats, hasPillar = true }) => {
  const groupRef = useRef<THREE.Group>(null);
  useFrame(({ clock }) => {
    if (groupRef.current) {
      groupRef.current.position.y =
        position[1] + Math.sin(clock.getElapsedTime() * 0.55 + seed) * 0.24;
    }
  });

  return (
    <group ref={groupRef} position={position} scale={scale}>
      <DisplacedRock position={[0, 0, 0]} scale={[2.8, 1.4, 2.4]} seed={seed} material={mats.basaltCrag} />
      <DisplacedRock position={[0.4, -1.35, -0.2]} scale={[1.35, 1.5, 1.2]} seed={seed + 7} material={mats.basaltCrag} />
      {/* Carved Ruin Capstone Deck */}
      <mesh position={[0, 1.02, 0]} receiveShadow>
        <cylinderGeometry args={[2.0, 2.2, 0.35, 8]} />
        <primitive object={mats.astralSlate} attach="material" />
      </mesh>
      {hasPillar && (
        <group position={[-0.5, 1.2, 0.2]} rotation={[0.05, 0.4, 0.08]}>
          <mesh position={[0, 1.15, 0]} castShadow>
            <boxGeometry args={[0.68, 2.3, 0.68]} />
            <primitive object={mats.astralSlate} attach="material" />
          </mesh>
          <mesh position={[0, 2.55, 0]} rotation={[0.2, 0.3, -0.15]}>
            <octahedronGeometry args={[0.32, 0]} />
            <primitive object={mats.amethystCrystal} attach="material" />
          </mesh>
        </group>
      )}
    </group>
  );
};

const UnwrittenMonolithArtifact: React.FC<{
  target: WorldRenderProps['world']['interactiveObjects'][number];
  mats: UnknownMatSet;
  focused: boolean;
}> = ({ target, mats, focused }) => {
  const crownRef = useRef<THREE.Mesh>(null);
  const ringRef = useRef<THREE.Mesh>(null);

  useFrame(({ clock }, delta) => {
    const t = clock.getElapsedTime();
    if (crownRef.current) {
      crownRef.current.position.y = 3.05 + Math.sin(t * 1.8) * 0.06;
      crownRef.current.rotation.y += delta * (focused ? 1.1 : 0.4);
    }
    if (ringRef.current) {
      ringRef.current.rotation.z += delta * (focused ? 0.9 : 0.35);
    }
  });

  return (
    <InteractiveArtifact
      target={target}
      ringPosition={[target.position[0], 0.05, target.position[2]]}
      ringRadius={1.15}
    >
      <group position={[target.position[0], 0, target.position[2]]} rotation={[0, 0.42, 0]}>
        {/* Stepped Carved Socket Base */}
        <mesh position={[0, 0.14, 0]} castShadow receiveShadow>
          <cylinderGeometry args={[1.05, 1.25, 0.28, 8]} />
          <primitive object={mats.astralSlate} attach="material" />
        </mesh>
        <mesh position={[0, 0.36, 0]} castShadow>
          <cylinderGeometry args={[0.78, 0.9, 0.2, 8]} />
          <primitive object={mats.electrum} attach="material" />
        </mesh>
        {/* Main Tapered Carved Obsidian Obelisk */}
        <mesh position={[0, 1.58, 0]} castShadow receiveShadow>
          <cylinderGeometry args={[0.32, 0.56, 2.28, 4]} />
          <primitive object={mats.astralSlate} attach="material" />
        </mesh>
        {/* Shifting Luminous Glyph Collar Bands */}
        {[1.0, 1.55, 2.1].map((gy, idx) => (
          <mesh key={`gl-${idx}`} position={[0, gy, 0]} rotation={[0, Math.PI / 4, 0]}>
            <boxGeometry args={[0.88 - idx * 0.12, 0.06, 0.88 - idx * 0.12]} />
            <primitive object={mats.runeGlow} attach="material" />
          </mesh>
        ))}
        {/* Hovering Severed Pyramidion Apex */}
        <mesh ref={crownRef} position={[0, 3.05, 0]} rotation={[0, Math.PI / 4, 0]} castShadow>
          <coneGeometry args={[0.34, 0.62, 4]} />
          <primitive object={mats.amethystCrystal} attach="material" />
        </mesh>
        <mesh ref={ringRef} position={[0, 2.8, 0]} rotation={[Math.PI / 2, 0, 0]}>
          <torusGeometry args={[0.58, 0.022, 10, 36]} />
          <primitive object={mats.electrum} attach="material" />
        </mesh>
        <pointLight
          position={[0, 2.2, 0.5]}
          color="#c794ff"
          intensity={focused ? 6.5 : 2.8}
          distance={6}
        />
      </group>
    </InteractiveArtifact>
  );
};

const RiftKeystoneArtifact: React.FC<{
  target: WorldRenderProps['world']['interactiveObjects'][number];
  mats: UnknownMatSet;
  focused: boolean;
}> = ({ target, mats, focused }) => {
  const prismRef = useRef<THREE.Mesh>(null);
  const gimbalRef = useRef<THREE.Group>(null);

  useFrame(({ clock }, delta) => {
    const t = clock.getElapsedTime();
    const s = focused ? 1.8 : 0.85;
    if (prismRef.current) {
      prismRef.current.position.y = 1.48 + Math.sin(t * 2.1) * 0.045;
      prismRef.current.rotation.y += delta * 0.7 * s;
    }
    if (gimbalRef.current) {
      gimbalRef.current.rotation.x += delta * 0.45 * s;
      gimbalRef.current.rotation.z -= delta * 0.55 * s;
    }
  });

  return (
    <InteractiveArtifact
      target={target}
      ringPosition={[target.position[0], 0.05, target.position[2]]}
      ringRadius={1.0}
    >
      <group position={[target.position[0], 0, target.position[2]]}>
        <mesh position={[0, 0.16, 0]} castShadow receiveShadow>
          <cylinderGeometry args={[0.85, 1.0, 0.32, 6]} />
          <primitive object={mats.astralSlate} attach="material" />
        </mesh>
        <mesh position={[0, 0.58, 0]} castShadow>
          <cylinderGeometry args={[0.42, 0.62, 0.56, 6]} />
          <primitive object={mats.astralSlate} attach="material" />
        </mesh>
        {/* 3 Electrum Containment Claws */}
        {[0, (2 * Math.PI) / 3, (4 * Math.PI) / 3].map((ang, i) => (
          <mesh
            key={`claw-${i}`}
            position={[Math.cos(ang) * 0.38, 1.12, Math.sin(ang) * 0.38]}
            rotation={[Math.sin(ang) * 0.32, -ang, -Math.cos(ang) * 0.32]}
            castShadow
          >
            <boxGeometry args={[0.08, 0.68, 0.12]} />
            <primitive object={mats.electrum} attach="material" />
          </mesh>
        ))}
        {/* Counter-Spinning Gyroscopic Gimbal */}
        <group ref={gimbalRef} position={[0, 1.48, 0]}>
          <mesh>
            <torusGeometry args={[0.44, 0.02, 10, 42]} />
            <primitive object={mats.electrum} attach="material" />
          </mesh>
          <mesh rotation={[Math.PI / 2, 0.4, 0]}>
            <torusGeometry args={[0.36, 0.016, 10, 36]} />
            <primitive object={mats.runeGlow} attach="material" />
          </mesh>
        </group>
        {/* Faceted Suspended Bipyramidal Prism */}
        <mesh ref={prismRef} position={[0, 1.48, 0]} scale={[0.75, 1.45, 0.75]} castShadow>
          <octahedronGeometry args={[0.26, 0]} />
          <primitive object={mats.cyanShard} attach="material" />
        </mesh>
        <pointLight
          position={[0, 1.68, 0]}
          color="#a3e8ff"
          intensity={focused ? 6.5 : 2.8}
          distance={6}
        />
      </group>
    </InteractiveArtifact>
  );
};

export const UnknownWorld: React.FC<WorldRenderProps> = ({
  world,
  quality,
  activeTargetId,
  guidedTargetId,
}) => {
  const mats = useUnknownMaterials(quality);
  const shadows = quality !== 'low';

  useEffect(() => () => mats.dispose(), [mats]);

  const monolithTarget = world.interactiveObjects.find((t) => t.id === 'rift-monolith');
  const keystoneTarget = world.interactiveObjects.find((t) => t.id === 'rift-keystone');
  const portalTarget = world.interactiveObjects.find((t) => t.category === 'portal');

  return (
    <group>
      {/* Solid Octagonal Carved Basalt Sanctuary Plateau & Jagged Cliff Underside */}
      <group position={[0, 0, -2]}>
        <mesh position={[0, -0.32, 0]} receiveShadow={shadows}>
          <cylinderGeometry args={[16.2, 13.5, 0.66, 8]} />
          <primitive object={mats.basaltCrag} attach="material" />
        </mesh>
        {/* Jagged Hanging Basalt Cliff Mass Underneath Island */}
        <DisplacedRock position={[-6, -3.4, -4]} scale={[8, 4.2, 12]} seed={2} material={mats.basaltCrag} castShadow={false} />
        <DisplacedRock position={[6, -3.6, -2]} scale={[7.5, 4.5, 11]} seed={5} material={mats.basaltCrag} castShadow={false} />
        <DisplacedRock position={[0, -4.4, 8]} scale={[10, 4.0, 7]} seed={9} material={mats.basaltCrag} castShadow={false} />
        <DisplacedRock position={[0, -4.6, -12]} scale={[9.5, 4.4, 7]} seed={14} material={mats.basaltCrag} castShadow={false} />
      </group>

      {/* Carved Astral Slate Sanctuary Causeway */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.02, -2]} receiveShadow={shadows}>
        <planeGeometry args={[6.2, 31]} />
        <primitive object={mats.astralSlate} attach="material" />
      </mesh>
      {[-3.2, 3.2].map((cx) => (
        <mesh key={`c-trim-${cx}`} position={[cx, 0.06, -2]} receiveShadow>
          <boxGeometry args={[0.25, 0.1, 31]} />
          <primitive object={mats.electrum} attach="material" />
        </mesh>
      ))}

      {/* Sculpted Tapered Megalithic Astral Archway Pylons & Floating Keystone Arc */}
      {[-8.0, 8.0].map((px) => {
        const inward = px < 0 ? 1 : -1;
        return (
          <group key={`arch-pylon-${px}`} position={[px, 0, -8.5]}>
            {/* Stepped Octagonal Socket Plinth */}
            <mesh position={[0, 0.45, 0]} castShadow={shadows} receiveShadow>
              <cylinderGeometry args={[1.65, 1.95, 0.9, 6]} />
              <primitive object={mats.astralSlate} attach="material" />
            </mesh>
            {/* Tapered Hexagonal Carved Obelisk Pier */}
            <mesh position={[0, 3.65, 0]} castShadow={shadows} receiveShadow>
              <cylinderGeometry args={[0.92, 1.45, 5.6, 6]} />
              <primitive object={mats.astralSlate} attach="material" />
            </mesh>
            {/* Electrum Ring Collars */}
            {[2.2, 4.4, 6.2].map((ry) => (
              <mesh key={`col-${ry}`} position={[0, ry, 0]}>
                <cylinderGeometry args={[1.28 - ry * 0.06, 1.32 - ry * 0.06, 0.14, 6]} />
                <primitive object={mats.electrum} attach="material" />
              </mesh>
            ))}
            {/* Inward Glowing Energy Conduit Spine */}
            <mesh position={[inward * 0.95, 3.6, 0]}>
              <boxGeometry args={[0.14, 4.8, 0.2]} />
              <primitive object={mats.runeGlow} attach="material" />
            </mesh>
            {/* Fractured Crystalline Spire Apex */}
            <mesh position={[0, 7.15, 0]} rotation={[0, 0.4, inward * 0.12]} castShadow>
              <coneGeometry args={[0.72, 1.45, 6]} />
              <primitive object={mats.amethystCrystal} attach="material" />
            </mesh>
            {/* Levitating Curved Ruin Arch Fragments Leaning Toward Center */}
            <mesh
              position={[inward * 2.25, 7.35, 0]}
              rotation={[0, 0, inward * -0.42]}
              castShadow={shadows}
            >
              <cylinderGeometry args={[0.45, 0.65, 3.2, 6]} />
              <primitive object={mats.astralSlate} attach="material" />
            </mesh>
          </group>
        );
      })}

      {/* Hexagonal Crystal Clusters Around Island Perimeter */}
      <CrystalCluster position={[-7.5, 0, 3.5]} scale={1.15} mats={mats} seed={3} />
      <CrystalCluster position={[7.5, 0, 2.8]} scale={1.08} mats={mats} seed={8} />
      <CrystalCluster position={[-9.5, 0, -12.5]} scale={1.35} mats={mats} seed={11} />
      <CrystalCluster position={[9.2, 0, -12.8]} scale={1.25} mats={mats} seed={17} />

      {/* Shattered Floating Archipelago Ruins Surrounding the Island */}
      <FloatingRuinIsland position={[-19, 3.2, -6]} scale={1.4} seed={21} mats={mats} />
      <FloatingRuinIsland position={[20, 4.8, -11]} scale={1.6} seed={33} mats={mats} />
      <FloatingRuinIsland position={[-28, 7.0, -24]} scale={1.65} seed={45} mats={mats} />
      <FloatingRuinIsland position={[16, 2.4, 4]} scale={1.15} seed={57} mats={mats} hasPillar={false} />
      <FloatingRuinIsland position={[15, 8.2, -38]} scale={2.1} seed={69} mats={mats} />

      {/* Distant Ringed Planet Silhouette Clear of Foreground Ruins */}
      <group position={[-18, 30, -90]} rotation={[0.42, 0.25, -0.3]}>
        <mesh>
          <sphereGeometry args={[11, 32, 24]} />
          <meshStandardMaterial color="#4e367a" emissive="#2a164a" emissiveIntensity={0.45} roughness={0.78} />
        </mesh>
        <mesh rotation={[Math.PI / 2, 0, 0]}>
          <ringGeometry args={[14.5, 19.5, 64]} />
          <meshBasicMaterial color="#b48cf0" transparent opacity={0.42} side={THREE.DoubleSide} />
        </mesh>
        <mesh rotation={[Math.PI / 2, 0, 0]}>
          <ringGeometry args={[20.5, 22.8, 64]} />
          <meshBasicMaterial color="#7ddcf5" transparent opacity={0.25} side={THREE.DoubleSide} />
        </mesh>
      </group>

      {/* Interactive Chronos Rift Artifacts */}
      {monolithTarget && (
        <UnwrittenMonolithArtifact
          target={monolithTarget}
          mats={mats}
          focused={activeTargetId === monolithTarget.id || guidedTargetId === monolithTarget.id}
        />
      )}
      {keystoneTarget && (
        <RiftKeystoneArtifact
          target={keystoneTarget}
          mats={mats}
          focused={activeTargetId === keystoneTarget.id || guidedTargetId === keystoneTarget.id}
        />
      )}
      {portalTarget && (
        <EraChronosPortal
          world={world}
          target={portalTarget}
          frameMaterial={mats.astralSlate}
          trimMaterial={mats.electrum}
          daisMaterial={mats.basaltCrag}
        />
      )}

      <AtmosphericMotes quality={quality} color="#cca3ff" bounds={[26, 10, 34]} sizeScale={26} />
    </group>
  );
};
