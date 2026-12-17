import React, { useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import type { GraphicsQuality } from '../../store/useAppStore';
import { InteractiveArtifact } from '../../engine/InteractiveArtifact';
import {
  PbrMaterialTracker,
  createAshlarStoneMaterial,
  createCrystalMaterial,
  createFoliageMaterial,
  createMetalMaterial,
  createNaturalGroundMaterial,
  createRippledWaterMaterial,
  createWoodPlankMaterial,
} from '../shared/pbrTextures';
import { AtmosphericMotes, BroadleafTree, RollingTerrain } from '../shared/NatureAndProps';
import { EraChronosPortal } from '../shared/EraChronosPortal';
import type { WorldModuleConfig, WorldRenderProps } from './types';

export const FUTURE_CONFIG: WorldModuleConfig = {
  bounds: { minX: -14.2, maxX: 14.2, minZ: -19.2, maxZ: 15.0 },
  spawnPosition: [0, 0, 11.4],
  floors: [
    // Stepped Solaris Gate plaza dais
    { type: 'disc', x: 0, z: -15, radius: 3.7, topY: 0.2 },
    { type: 'disc', x: 0, z: -15, radius: 2.95, topY: 0.36 },
    // Elevated footbridges over central reflecting canal (at z=1 and z=-8.5)
    { type: 'box', minX: -2.2, maxX: 2.2, minZ: -0.5, maxZ: 2.5, topY: 0.24 },
    { type: 'box', minX: -2.2, maxX: 2.2, minZ: -10.5, maxZ: -7.5, topY: 0.24 },
  ],
  colliders: [
    // West & East Citadel Arcology Towers
    { type: 'box', minX: -15.5, maxX: -7.4, minZ: -17.5, maxZ: 8.5, minY: 0, maxY: 22 },
    { type: 'box', minX: 7.4, maxX: 15.5, minZ: -17.5, maxZ: 8.5, minY: 0, maxY: 22 },
    // Bio-garden planter beds & trees
    { type: 'box', minX: -6.2, maxX: -4.4, minZ: 1.8, maxZ: 6.2, minY: 0, maxY: 2.5 },
    { type: 'box', minX: 4.4, maxX: 6.2, minZ: 1.8, maxZ: 6.2, minY: 0, maxY: 2.5 },
    // Canal basin perimeter curbs (keep visitor on walkways/bridges)
    { type: 'box', minX: -1.4, maxX: 1.4, minZ: -7.4, maxZ: -0.6, minY: 0, maxY: 1.2 },
    { type: 'box', minX: -1.4, maxX: 1.4, minZ: 2.6, maxZ: 7.2, minY: 0, maxY: 1.2 },
    // Interactive Solar Oracle & Skyway Terminal
    { type: 'cylinder', x: -3.2, z: -4.0, radius: 0.85, minY: 0, maxY: 3 },
    { type: 'box', minX: 2.1, maxX: 4.3, minZ: -8.9, maxZ: -7.1, minY: 0, maxY: 2.8 },
    // Time Gate Frame
    { type: 'box', minX: -2.8, maxX: 2.8, minZ: -15.6, maxZ: -14.4, minY: 0, maxY: 5 },
  ],
};

function createFinRibGeometry(): THREE.BufferGeometry {
  const shape = new THREE.Shape();
  shape.moveTo(0, 0);
  shape.lineTo(1.6, 0);
  shape.quadraticCurveTo(1.25, 8.5, 0.72, 16.5);
  shape.lineTo(0.2, 17.5);
  shape.lineTo(0, 17.5);
  shape.closePath();
  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: 0.28,
    bevelEnabled: true,
    bevelThickness: 0.04,
    bevelSize: 0.03,
    bevelSegments: 2,
  });
  geo.translate(0, 0, -0.14);
  return geo;
}

function useFutureMaterials(quality: GraphicsQuality) {
  return useMemo(() => {
    const tracker = new PbrMaterialTracker();

    const travertine = createAshlarStoneMaterial(tracker, quality, {
      baseHex: '#cfc4ae',
      mortarHex: '#8d826e',
      rows: 4,
      cols: 4,
      repeatX: 6,
      repeatY: 8,
      baseRoughness: 0.42,
      metalness: 0.06,
      normalStrength: 1.6,
      weatherStreak: 0.04,
      envMapIntensity: 0.9,
      seed: 211,
    });
    const brushedTitanium = createMetalMaterial(tracker, quality, {
      baseHex: '#9ba9b4',
      roughness: 0.26,
      metalness: 0.88,
      brushed: true,
      envMapIntensity: 1.35,
      seed: 223,
    });
    const darkCarbon = createMetalMaterial(tracker, quality, {
      baseHex: '#1f2b36',
      roughness: 0.34,
      metalness: 0.72,
      brushed: true,
      envMapIntensity: 1.1,
      seed: 229,
    });
    const solarGold = createMetalMaterial(tracker, quality, {
      baseHex: '#ddb464',
      roughness: 0.2,
      metalness: 0.94,
      envMapIntensity: 1.4,
      seed: 241,
    });
    const solarGlass = tracker.trackMaterial(
      new THREE.MeshPhysicalMaterial({
        color: '#25586e',
        roughness: 0.08,
        metalness: 0.15,
        clearcoat: 1.0,
        clearcoatRoughness: 0.06,
        reflectivity: 0.95,
        envMapIntensity: 1.6,
      })
    );
    const cyanConduit = tracker.trackMaterial(
      new THREE.MeshStandardMaterial({
        color: '#6ff5ee',
        emissive: '#35d1cc',
        emissiveIntensity: 1.15,
        roughness: 0.2,
      })
    );
    const oracleCrystal = createCrystalMaterial(tracker, quality, '#72f3ec', '#2fc9c4', 0.75);
    const desertHorizon = createNaturalGroundMaterial(tracker, quality, '#c5a579', '#9b7b52', {
      ripples: true,
      repeatX: 18,
      repeatY: 18,
      roughness: 0.9,
      seed: 251,
    });
    const planterBark = createWoodPlankMaterial(tracker, quality, {
      baseHex: '#63523f',
      grainHex: '#3b2e21',
      planks: 6,
      roughness: 0.82,
      seed: 263,
    });
    const cypressLeaf = createFoliageMaterial(tracker, quality, '#568d5e', '#2c5334', 521);
    const canalWater = createRippledWaterMaterial(tracker, quality, '#1b7385', 2, 10);

    return {
      travertine,
      brushedTitanium,
      darkCarbon,
      solarGold,
      solarGlass,
      cyanConduit,
      oracleCrystal,
      desertHorizon,
      planterBark,
      cypressLeaf,
      canalWater,
      dispose: () => tracker.dispose(),
    };
  }, [quality]);
}

type FutureMatSet = ReturnType<typeof useFutureMaterials>;

const ArcologyWing: React.FC<{
  side: -1 | 1;
  mats: FutureMatSet;
  finGeo: THREE.BufferGeometry;
  quality: GraphicsQuality;
}> = ({ side, mats, finGeo, quality }) => {
  const shadows = quality !== 'low';
  const inwardRot = side < 0 ? 0 : Math.PI;
  const frontX = side < 0 ? 3.5 : -3.5;

  return (
    <group position={[side * 11.2, 0, -4.5]}>
      {/* Terraced Travertine Podium */}
      <mesh position={[0, 0.75, 0]} castShadow={shadows} receiveShadow>
        <boxGeometry args={[7.4, 1.5, 25.6]} />
        <primitive object={mats.travertine} attach="material" />
      </mesh>
      {/* Sculpted Glass Curtain Wall Core */}
      <mesh position={[0, 9.6, 0]} castShadow={shadows} receiveShadow>
        <boxGeometry args={[6.2, 16.5, 23.8]} />
        <primitive object={mats.solarGlass} attach="material" />
      </mesh>
      {/* Horizontal Floor Slab Louvers & Gold Brise-Soleil Balconies */}
      {[3.8, 7.2, 10.6, 14.0, 17.2].map((fy) => (
        <React.Fragment key={`floor-${fy}`}>
          <mesh position={[0, fy, 0]} castShadow={shadows}>
            <boxGeometry args={[7.0, 0.34, 24.6]} />
            <primitive object={mats.brushedTitanium} attach="material" />
          </mesh>
          <mesh position={[frontX * 0.96, fy + 0.18, 0]}>
            <boxGeometry args={[0.12, 0.08, 24.0]} />
            <primitive object={mats.solarGold} attach="material" />
          </mesh>
        </React.Fragment>
      ))}
      {/* Sweeping Curved Titanium Exoskeleton Ribs */}
      {[-10, -5, 0, 5, 10].map((fz) => (
        <mesh
          key={`fin-${fz}`}
          geometry={finGeo}
          material={mats.brushedTitanium}
          position={[frontX - (side < 0 ? 0.55 : -0.55), 0.2, fz]}
          rotation={[0, inwardRot, 0]}
          castShadow={shadows}
        />
      ))}
      {/* Roof Solar Collector Crown */}
      <mesh position={[0, 18.2, 0]} castShadow={shadows}>
        <boxGeometry args={[5.4, 0.65, 21.5]} />
        <primitive object={mats.darkCarbon} attach="material" />
      </mesh>
      <mesh position={[0, 18.75, 0]}>
        <boxGeometry args={[4.4, 0.24, 20.0]} />
        <primitive object={mats.solarGold} attach="material" />
      </mesh>
    </group>
  );
};

// Elevated Magnetic Skyway Viaduct with Gliding Maglev Capsule Train
const MaglevSkywayViaduct: React.FC<{ mats: FutureMatSet; quality: GraphicsQuality }> = ({
  mats,
  quality,
}) => {
  const trainRef = useRef<THREE.Group>(null);
  const shadows = quality !== 'low';

  useFrame(({ clock }) => {
    if (trainRef.current) {
      const t = clock.getElapsedTime();
      // Smooth continuous oscillation across the skybridge
      trainRef.current.position.x = Math.sin(t * 0.34) * 14.5;
    }
  });

  return (
    <group position={[0, 0, -10.5]}>
      {/* Twin Sculptural Titanium Support Pylons */}
      {[-6.8, 6.8].map((px) => (
        <group key={`mp-${px}`} position={[px, 0, 0]}>
          <mesh position={[0, 3.1, 0]} castShadow={shadows}>
            <cylinderGeometry args={[0.35, 0.55, 6.2, 12]} />
            <primitive object={mats.brushedTitanium} attach="material" />
          </mesh>
          <mesh position={[0, 6.25, 0]}>
            <boxGeometry args={[1.35, 0.3, 1.45]} />
            <primitive object={mats.solarGold} attach="material" />
          </mesh>
        </group>
      ))}
      {/* Main Superconducting Monorail Beam */}
      <mesh position={[0, 6.55, 0]} castShadow={shadows}>
        <boxGeometry args={[36, 0.48, 1.15]} />
        <primitive object={mats.darkCarbon} attach="material" />
      </mesh>
      <mesh position={[0, 6.82, 0]}>
        <boxGeometry args={[36, 0.08, 0.45]} />
        <primitive object={mats.cyanConduit} attach="material" />
      </mesh>

      {/* Streamlined Maglev Capsule Train */}
      <group ref={trainRef} position={[0, 7.12, 0]}>
        {[-2.2, 0, 2.2].map((cx, i) => (
          <group key={`car-${i}`} position={[cx, 0, 0]}>
            <mesh castShadow={shadows}>
              <boxGeometry args={[1.95, 0.72, 0.92]} />
              <primitive object={mats.brushedTitanium} attach="material" />
            </mesh>
            <mesh position={[0, 0.08, 0]}>
              <boxGeometry args={[1.65, 0.34, 0.96]} />
              <primitive object={mats.solarGlass} attach="material" />
            </mesh>
            <mesh position={[0, -0.32, 0]}>
              <boxGeometry args={[1.85, 0.08, 0.72]} />
              <primitive object={mats.cyanConduit} attach="material" />
            </mesh>
          </group>
        ))}
        {/* Tapered Nose Cones */}
        {[-3.38, 3.38].map((nx) => (
          <mesh key={`nose-${nx}`} position={[nx, 0, 0]} rotation={[0, 0, nx < 0 ? Math.PI / 2 : -Math.PI / 2]}>
            <coneGeometry args={[0.45, 0.68, 12]} />
            <primitive object={mats.brushedTitanium} attach="material" />
          </mesh>
        ))}
      </group>
    </group>
  );
};

const SolarOracleArtifact: React.FC<{
  target: WorldRenderProps['world']['interactiveObjects'][number];
  mats: FutureMatSet;
  focused: boolean;
}> = ({ target, mats, focused }) => {
  const ring1Ref = useRef<THREE.Mesh>(null);
  const ring2Ref = useRef<THREE.Mesh>(null);
  const crystalRef = useRef<THREE.Mesh>(null);

  useFrame(({ clock }, delta) => {
    const t = clock.getElapsedTime();
    const s = focused ? 1.5 : 0.7;
    if (ring1Ref.current) ring1Ref.current.rotation.y += delta * 0.8 * s;
    if (ring2Ref.current) {
      ring2Ref.current.rotation.x += delta * 0.55 * s;
      ring2Ref.current.rotation.z -= delta * 0.45 * s;
    }
    if (crystalRef.current) {
      crystalRef.current.position.y = 1.65 + Math.sin(t * 2) * 0.05;
      crystalRef.current.rotation.y -= delta * 0.6 * s;
    }
  });

  return (
    <InteractiveArtifact
      target={target}
      ringPosition={[target.position[0], 0.05, target.position[2]]}
      ringRadius={0.95}
    >
      <group position={[target.position[0], 0, target.position[2]]}>
        {/* Tiered Travertine & Titanium Pedestal */}
        <mesh position={[0, 0.14, 0]} castShadow receiveShadow>
          <cylinderGeometry args={[0.78, 0.92, 0.28, 24]} />
          <primitive object={mats.travertine} attach="material" />
        </mesh>
        <mesh position={[0, 0.66, 0]} castShadow receiveShadow>
          <cylinderGeometry args={[0.42, 0.56, 0.78, 18]} />
          <primitive object={mats.darkCarbon} attach="material" />
        </mesh>
        {/* 3 Curved Titanium Optical Prongs */}
        {[0, (2 * Math.PI) / 3, (4 * Math.PI) / 3].map((ang, i) => (
          <mesh
            key={`prong-${i}`}
            position={[Math.cos(ang) * 0.36, 1.32, Math.sin(ang) * 0.36]}
            rotation={[Math.sin(ang) * 0.28, -ang, -Math.cos(ang) * 0.28]}
            castShadow
          >
            <boxGeometry args={[0.08, 0.72, 0.12]} />
            <primitive object={mats.brushedTitanium} attach="material" />
          </mesh>
        ))}
        {/* Rotating Holographic Telemetry Rings */}
        <mesh ref={ring1Ref} position={[0, 1.65, 0]} rotation={[0.4, 0, 0]}>
          <torusGeometry args={[0.42, 0.018, 10, 48]} />
          <primitive object={mats.solarGold} attach="material" />
        </mesh>
        <mesh ref={ring2Ref} position={[0, 1.65, 0]} rotation={[1.1, 0.3, 0]}>
          <torusGeometry args={[0.32, 0.014, 10, 40]} />
          <primitive object={mats.cyanConduit} attach="material" />
        </mesh>
        {/* Hovering Crystalline Solar Core */}
        <mesh ref={crystalRef} position={[0, 1.65, 0]} castShadow>
          <octahedronGeometry args={[0.2, 0]} />
          <primitive object={mats.oracleCrystal} attach="material" />
        </mesh>
        <pointLight
          position={[0, 1.75, 0]}
          color="#67f2eb"
          intensity={focused ? 6.0 : 2.5}
          distance={6}
        />
      </group>
    </InteractiveArtifact>
  );
};

const SkylineTransitArtifact: React.FC<{
  target: WorldRenderProps['world']['interactiveObjects'][number];
  mats: FutureMatSet;
  focused: boolean;
}> = ({ target, mats, focused }) => {
  const podRef = useRef<THREE.Group>(null);
  useFrame(({ clock }) => {
    if (podRef.current) {
      const t = clock.getElapsedTime();
      podRef.current.position.x = Math.sin(t * 1.4) * 0.32;
      podRef.current.position.y = 1.42 + Math.sin(t * 2.8) * 0.025;
    }
  });

  return (
    <InteractiveArtifact
      target={target}
      ringPosition={[target.position[0], 0.05, target.position[2]]}
      ringRadius={1.05}
    >
      <group position={[target.position[0], 0, target.position[2]]} rotation={[0, -0.38, 0]}>
        <mesh position={[0, 0.14, 0]} castShadow receiveShadow>
          <boxGeometry args={[1.9, 0.28, 1.2]} />
          <primitive object={mats.travertine} attach="material" />
        </mesh>
        <mesh position={[0, 0.65, 0]} castShadow>
          <boxGeometry args={[1.45, 0.76, 0.78]} />
          <primitive object={mats.darkCarbon} attach="material" />
        </mesh>
        {/* Scale Maglev Track Demonstrator */}
        <mesh position={[0, 1.15, 0]} castShadow>
          <boxGeometry args={[1.72, 0.12, 0.42]} />
          <primitive object={mats.brushedTitanium} attach="material" />
        </mesh>
        <mesh position={[0, 1.23, 0]}>
          <boxGeometry args={[1.64, 0.04, 0.16]} />
          <primitive object={mats.cyanConduit} attach="material" />
        </mesh>
        {/* Hovering Scale Maglev Pod */}
        <group ref={podRef} position={[0, 1.42, 0]}>
          <mesh castShadow>
            <boxGeometry args={[0.72, 0.22, 0.28]} />
            <primitive object={mats.solarGold} attach="material" />
          </mesh>
          <mesh position={[0, 0.05, 0]}>
            <boxGeometry args={[0.56, 0.1, 0.3]} />
            <primitive object={mats.solarGlass} attach="material" />
          </mesh>
        </group>
        {/* Translucent Telemetry Display Fin */}
        <mesh position={[0, 1.56, -0.32]} rotation={[-0.22, 0, 0]}>
          <boxGeometry args={[1.15, 0.62, 0.03]} />
          <primitive object={mats.solarGlass} attach="material" />
        </mesh>
        <pointLight
          position={[0, 1.75, 0.35]}
          color="#67f2eb"
          intensity={focused ? 5.5 : 2.2}
          distance={5.5}
        />
      </group>
    </InteractiveArtifact>
  );
};

export const FutureWorld: React.FC<WorldRenderProps> = ({
  world,
  quality,
  activeTargetId,
  guidedTargetId,
}) => {
  const mats = useFutureMaterials(quality);
  const finGeo = useMemo(() => createFinRibGeometry(), []);
  const shadows = quality !== 'low';

  useEffect(() => {
    return () => {
      mats.dispose();
      finGeo.dispose();
    };
  }, [mats, finGeo]);

  const oracleTarget = world.interactiveObjects.find((t) => t.id === 'solar-oracle');
  const transitTarget = world.interactiveObjects.find((t) => t.id === 'skyline-transit');
  const portalTarget = world.interactiveObjects.find((t) => t.category === 'portal');

  return (
    <group>
      {/* Distant Desert Dunes Around Neo-Heliopolis */}
      <RollingTerrain
        innerFlatRadius={24}
        outerRadius={148}
        heightScale={5.5}
        seed={61}
        material={mats.desertHorizon}
        yOffset={-0.14}
      />

      {/* Main Travertine Eco-Plaza Deck */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.02, -3]} receiveShadow={shadows}>
        <planeGeometry args={[48, 56]} />
        <primitive object={mats.travertine} attach="material" />
      </mesh>

      {/* Central Reflecting Solar Water Canal */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.01, -0.5]} receiveShadow={shadows}>
        <planeGeometry args={[2.7, 17.5]} />
        <primitive object={mats.canalWater} attach="material" />
      </mesh>
      {[-1.45, 1.45].map((cx) => (
        <mesh key={`canal-curb-${cx}`} position={[cx, 0.08, -0.5]} receiveShadow>
          <boxGeometry args={[0.24, 0.16, 17.8]} />
          <primitive object={mats.brushedTitanium} attach="material" />
        </mesh>
      ))}
      {/* Footbridges Spanning the Solar Canal */}
      {[1.0, -9.0].map((bz) => (
        <group key={`bridge-${bz}`} position={[0, 0.12, bz]}>
          <mesh receiveShadow castShadow={shadows}>
            <boxGeometry args={[4.4, 0.24, 3.0]} />
            <primitive object={mats.travertine} attach="material" />
          </mesh>
          {[-1.4, 1.4].map((bzEdge) => (
            <mesh key={bzEdge} position={[0, 0.13, bzEdge]}>
              <boxGeometry args={[4.4, 0.04, 0.08]} />
              <primitive object={mats.cyanConduit} attach="material" />
            </mesh>
          ))}
        </group>
      ))}

      {/* Curved Exoskeleton Citadel Towers */}
      <ArcologyWing side={-1} mats={mats} finGeo={finGeo} quality={quality} />
      <ArcologyWing side={1} mats={mats} finGeo={finGeo} quality={quality} />

      {/* Overhead Louvered Architectural Shade Pergolas */}
      {[3.5, -2.5].map((pz) => (
        <group key={`pergola-${pz}`} position={[0, 7.6, pz]}>
          {[-1.5, -0.75, 0, 0.75, 1.5].map((lz) => (
            <mesh key={lz} position={[0, 0, lz]} rotation={[0.35, 0, 0]} castShadow={shadows}>
              <boxGeometry args={[14.8, 0.08, 0.42]} />
              <primitive object={mats.brushedTitanium} attach="material" />
            </mesh>
          ))}
        </group>
      ))}

      {/* Elevated Magnetic Skyway & Gliding Maglev Train */}
      <MaglevSkywayViaduct mats={mats} quality={quality} />

      {/* Terraced Bio-Garden Planters with Living Mediterranean Trees */}
      {[-5.3, 5.3].map((px) => (
        <group key={`planter-${px}`} position={[px, 0, 4.0]}>
          <mesh position={[0, 0.28, 0]} castShadow receiveShadow>
            <boxGeometry args={[1.9, 0.56, 4.4]} />
            <primitive object={mats.brushedTitanium} attach="material" />
          </mesh>
          <mesh position={[0, 0.52, 0]} receiveShadow>
            <boxGeometry args={[1.65, 0.12, 4.15]} />
            <primitive object={mats.desertHorizon} attach="material" />
          </mesh>
          <BroadleafTree
            position={[0, 0.55, 0]}
            scale={0.78}
            seed={px < 0 ? 15 : 24}
            barkMaterial={mats.planterBark}
            foliageMaterial={mats.cypressLeaf}
            castShadow={shadows}
          />
        </group>
      ))}

      {/* Distant Neo-Heliopolis Skyline Arcologies & Terraced Solar Citadel */}
      <group position={[0, 0, -52]}>
        <mesh position={[-24, 16, -6]}>
          <cylinderGeometry args={[3.4, 5.8, 32, 8]} />
          <primitive object={mats.solarGlass} attach="material" />
        </mesh>
        <mesh position={[-24, 18, -6]}>
          <torusGeometry args={[4.6, 0.22, 8, 24]} />
          <primitive object={mats.solarGold} attach="material" />
        </mesh>
        <mesh position={[23, 19, -10]}>
          <cylinderGeometry args={[3.0, 5.4, 38, 8]} />
          <primitive object={mats.solarGlass} attach="material" />
        </mesh>
        <mesh position={[23, 22, -10]}>
          <torusGeometry args={[4.2, 0.22, 8, 24]} />
          <primitive object={mats.solarGold} attach="material" />
        </mesh>

        {/* Terraced Architectural Golden-Glass Solar Citadel Pyramid */}
        <group position={[0, 0, -28]}>
          {[0, 1, 2, 3, 4, 5, 6].map((tier) => {
            const w = 26 - tier * 3.2;
            const h = 5.4;
            return (
              <group key={`cit-tier-${tier}`} position={[0, tier * 5.4 + 2.7, 0]}>
                <mesh>
                  <boxGeometry args={[w, h - 0.5, w]} />
                  <primitive object={mats.solarGlass} attach="material" />
                </mesh>
                <mesh position={[0, h * 0.45, 0]}>
                  <boxGeometry args={[w + 0.55, 0.38, w + 0.55]} />
                  <primitive object={mats.brushedTitanium} attach="material" />
                </mesh>
                <mesh position={[0, h * 0.45 + 0.25, 0]}>
                  <boxGeometry args={[w + 0.25, 0.14, w + 0.25]} />
                  <primitive object={tier % 2 === 0 ? mats.cyanConduit : mats.solarGold} attach="material" />
                </mesh>
              </group>
            );
          })}
          {/* Sweeping Titanium Structural Diagonal Ribs & Beacon Spire */}
          <mesh position={[0, 41, 0]} rotation={[0, Math.PI / 4, 0]}>
            <coneGeometry args={[3.2, 7.5, 4]} />
            <primitive object={mats.solarGold} attach="material" />
          </mesh>
          <mesh position={[0, 48, 0]}>
            <cylinderGeometry args={[0.16, 0.24, 9, 8]} />
            <primitive object={mats.cyanConduit} attach="material" />
          </mesh>
          {/* Floating Orbital Collector Halo Around Citadel Apex */}
          <mesh position={[0, 32, 0]} rotation={[Math.PI / 2 - 0.18, 0, 0]}>
            <torusGeometry args={[12.5, 0.35, 12, 48]} />
            <primitive object={mats.brushedTitanium} attach="material" />
          </mesh>
        </group>
      </group>

      {/* Interactive 2190 Artifacts */}
      {oracleTarget && (
        <SolarOracleArtifact
          target={oracleTarget}
          mats={mats}
          focused={activeTargetId === oracleTarget.id || guidedTargetId === oracleTarget.id}
        />
      )}
      {transitTarget && (
        <SkylineTransitArtifact
          target={transitTarget}
          mats={mats}
          focused={activeTargetId === transitTarget.id || guidedTargetId === transitTarget.id}
        />
      )}
      {portalTarget && (
        <EraChronosPortal
          world={world}
          target={portalTarget}
          frameMaterial={mats.brushedTitanium}
          trimMaterial={mats.solarGold}
          daisMaterial={mats.travertine}
        />
      )}

      <AtmosphericMotes quality={quality} color="#9ef9f4" bounds={[26, 9, 34]} sizeScale={22} />
    </group>
  );
};
