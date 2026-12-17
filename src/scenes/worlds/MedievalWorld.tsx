import React, { useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import type { GraphicsQuality } from '../../store/useAppStore';
import { InteractiveArtifact } from '../../engine/InteractiveArtifact';
import {
  PbrMaterialTracker,
  createAshlarStoneMaterial,
  createCobblestoneMaterial,
  createFoliageMaterial,
  createMetalMaterial,
  createNaturalGroundMaterial,
  createPlasterMaterial,
  createRoofShingleMaterial,
  createWoodPlankMaterial,
} from '../shared/pbrTextures';
import {
  AnimatedSmokePlume,
  AtmosphericMotes,
  BroadleafTree,
  DisplacedRock,
  RollingTerrain,
} from '../shared/NatureAndProps';
import { EraChronosPortal } from '../shared/EraChronosPortal';
import type { WorldModuleConfig, WorldRenderProps } from './types';

export const MEDIEVAL_CONFIG: WorldModuleConfig = {
  bounds: { minX: -14.2, maxX: 14.2, minZ: -19.2, maxZ: 15.0 },
  spawnPosition: [0, 0, 11.5],
  floors: [
    // Stepped stone dais leading toward the Ashenford Time Gate
    { type: 'disc', x: 0, z: -15, radius: 3.7, topY: 0.2 },
    { type: 'disc', x: 0, z: -15, radius: 2.95, topY: 0.36 },
  ],
  colliders: [
    // Gatehouse twin drum towers
    { type: 'cylinder', x: -7.2, z: -18.5, radius: 2.1, minY: 0, maxY: 12 },
    { type: 'cylinder', x: 7.2, z: -18.5, radius: 2.1, minY: 0, maxY: 12 },
    // Curtain wall flanking segments
    { type: 'box', minX: -16, maxX: -2.6, minZ: -20.5, maxZ: -18.2, minY: 0, maxY: 8 },
    { type: 'box', minX: 2.6, maxX: 16, minZ: -20.5, maxZ: -18.2, minY: 0, maxY: 8 },
    // Left half-timbered cottages
    { type: 'box', minX: -12.6, maxX: -6.8, minZ: 1.5, maxZ: 7.5, minY: 0, maxY: 6 },
    { type: 'box', minX: -12.8, maxX: -6.8, minZ: -11.5, maxZ: -5.5, minY: 0, maxY: 6 },
    // Right half-timbered cottages
    { type: 'box', minX: 6.8, maxX: 12.6, minZ: 1.5, maxZ: 7.5, minY: 0, maxY: 6 },
    { type: 'box', minX: 6.8, maxX: 12.8, minZ: -11.5, maxZ: -5.5, minY: 0, maxY: 6 },
    // Market stalls & stone well
    { type: 'box', minX: -6.2, maxX: -3.6, minZ: -0.8, maxZ: 1.6, minY: 0, maxY: 3 },
    { type: 'box', minX: 3.6, maxX: 6.2, minZ: -2.0, maxZ: 0.6, minY: 0, maxY: 3 },
    { type: 'cylinder', x: 4.5, z: 5.5, radius: 1.05, minY: 0, maxY: 3 },
    // Merchant cart
    { type: 'box', minX: -5.8, maxX: -3.6, minZ: 5.2, maxZ: 8.2, minY: 0, maxY: 2 },
    // Oak trees inside courtyard
    { type: 'cylinder', x: -11.5, z: -2.2, radius: 0.65, minY: 0, maxY: 5 },
    { type: 'cylinder', x: 11.2, z: -2.5, radius: 0.65, minY: 0, maxY: 5 },
    // Interactive artifact pedestals & portal frame
    { type: 'box', minX: -3.9, maxX: -2.5, minZ: -4.1, maxZ: -2.9, minY: 0, maxY: 2 },
    { type: 'box', minX: 2.3, maxX: 4.1, minZ: -7.9, maxZ: -6.1, minY: 0, maxY: 4 },
    { type: 'box', minX: -2.8, maxX: 2.8, minZ: -15.6, maxZ: -14.4, minY: 0, maxY: 5 },
  ],
};

function createGableRoofGeometry(width: number, height: number, depth: number): THREE.BufferGeometry {
  const hw = width * 0.5;
  const shape = new THREE.Shape();
  shape.moveTo(-hw, 0);
  shape.lineTo(hw, 0);
  shape.lineTo(0, height);
  shape.closePath();

  const geo = new THREE.ExtrudeGeometry(shape, {
    depth,
    bevelEnabled: false,
  });
  geo.translate(0, 0, -depth * 0.5);
  geo.computeVertexNormals();
  return geo;
}

function createBronzeBellGeometry(): THREE.BufferGeometry {
  const pts = [
    new THREE.Vector2(0.0, 0.72),
    new THREE.Vector2(0.12, 0.7),
    new THREE.Vector2(0.22, 0.62),
    new THREE.Vector2(0.25, 0.42),
    new THREE.Vector2(0.29, 0.2),
    new THREE.Vector2(0.41, 0.04),
    new THREE.Vector2(0.45, 0.0),
    new THREE.Vector2(0.38, 0.0),
    new THREE.Vector2(0.24, 0.18),
    new THREE.Vector2(0.18, 0.58),
    new THREE.Vector2(0.0, 0.62),
  ];
  const geo = new THREE.LatheGeometry(pts, 28);
  geo.computeVertexNormals();
  return geo;
}

function useMedievalMaterials(quality: GraphicsQuality) {
  return useMemo(() => {
    const tracker = new PbrMaterialTracker();
    const castleStone = createAshlarStoneMaterial(tracker, quality, {
      baseHex: '#736d62',
      mortarHex: '#3f3b34',
      rows: 7,
      cols: 4,
      repeatX: 4,
      repeatY: 3,
      baseRoughness: 0.88,
      normalStrength: 2.8,
      weatherStreak: 0.22,
      seed: 13,
    });
    const cobbleRoad = createCobblestoneMaterial(tracker, quality, {
      stoneHex: '#635d52',
      groutHex: '#2f2b24',
      dampness: 0.22,
      repeatX: 3,
      repeatY: 12,
      seed: 29,
    });
    const meadowEarth = createNaturalGroundMaterial(tracker, quality, '#464d31', '#5a4e37', {
      repeatX: 20,
      repeatY: 20,
      roughness: 0.94,
      seed: 41,
    });
    const plasterWall = createPlasterMaterial(tracker, quality, '#cfc2aa', '#9b8d75', 2, 2);
    const darkOak = createWoodPlankMaterial(tracker, quality, {
      baseHex: '#4a3320',
      grainHex: '#281a0e',
      planks: 4,
      repeatX: 1.5,
      repeatY: 2,
      roughness: 0.82,
      seed: 53,
    });
    const warmTimber = createWoodPlankMaterial(tracker, quality, {
      baseHex: '#6c4b2e',
      grainHex: '#3e2917',
      planks: 6,
      repeatX: 2,
      repeatY: 2,
      roughness: 0.76,
      seed: 67,
    });
    const shingleRoof = createRoofShingleMaterial(tracker, quality, '#453c38', '#3c4d32', 4, 3);
    const wroughtIron = createMetalMaterial(tracker, quality, {
      baseHex: '#252629',
      patinaHex: '#3f352f',
      roughness: 0.56,
      metalness: 0.82,
      rivets: true,
      envMapIntensity: 0.95,
      seed: 79,
    });
    const bellBronze = createMetalMaterial(tracker, quality, {
      baseHex: '#9c7742',
      patinaHex: '#4f6250',
      roughness: 0.34,
      metalness: 0.88,
      envMapIntensity: 1.2,
      seed: 91,
    });
    const redAwning = tracker.trackMaterial(
      new THREE.MeshStandardMaterial({
        color: '#7c2e24',
        roughness: 0.88,
        metalness: 0.02,
      })
    );
    const waxSeal = tracker.trackMaterial(
      new THREE.MeshStandardMaterial({
        color: '#8e1f1c',
        roughness: 0.32,
        metalness: 0.06,
        envMapIntensity: 0.9,
      })
    );
    const parchment = tracker.trackMaterial(
      new THREE.MeshStandardMaterial({
        color: '#dfd0af',
        roughness: 0.84,
        metalness: 0.01,
      })
    );
    const warmWindow = tracker.trackMaterial(
      new THREE.MeshStandardMaterial({
        color: '#f2b866',
        emissive: '#e09038',
        emissiveIntensity: 0.9,
        roughness: 0.25,
      })
    );
    const oakLeaf = createFoliageMaterial(tracker, quality, '#5c7c3a', '#2e451e', 509);

    return {
      castleStone,
      cobbleRoad,
      meadowEarth,
      plasterWall,
      darkOak,
      warmTimber,
      shingleRoof,
      wroughtIron,
      bellBronze,
      redAwning,
      waxSeal,
      parchment,
      warmWindow,
      oakLeaf,
      dispose: () => tracker.dispose(),
    };
  }, [quality]);
}

type MedievalMatSet = ReturnType<typeof useMedievalMaterials>;

const HalfTimberCottage: React.FC<{
  position: [number, number, number];
  rotationY: number;
  width?: number;
  depth?: number;
  mats: MedievalMatSet;
  roofGeo: THREE.BufferGeometry;
  quality: GraphicsQuality;
  hasChimneySmoke?: boolean;
}> = ({
  position,
  rotationY,
  width = 4.8,
  depth = 5.4,
  mats,
  roofGeo,
  quality,
  hasChimneySmoke = true,
}) => {
  const shadows = quality !== 'low';
  const halfW = width * 0.5;
  const halfD = depth * 0.5;

  return (
    <group position={position} rotation={[0, rotationY, 0]}>
      {/* Stone Masonry Foundation Plinth */}
      <mesh position={[0, 0.35, 0]} castShadow={shadows} receiveShadow>
        <boxGeometry args={[width + 0.16, 0.7, depth + 0.16]} />
        <primitive object={mats.castleStone} attach="material" />
      </mesh>

      {/* Ground Floor Limewashed Plaster Core */}
      <mesh position={[0, 1.55, 0]} castShadow={shadows} receiveShadow>
        <boxGeometry args={[width - 0.15, 1.75, depth - 0.15]} />
        <primitive object={mats.plasterWall} attach="material" />
      </mesh>

      {/* Jettied Overhanging Second Story */}
      <mesh position={[0, 3.25, 0]} castShadow={shadows} receiveShadow>
        <boxGeometry args={[width + 0.28, 1.7, depth + 0.28]} />
        <primitive object={mats.plasterWall} attach="material" />
      </mesh>

      {/* Corner & Mid Timber Framing Posts */}
      {[-halfW - 0.12, 0, halfW + 0.12].map((px) =>
        [-halfD - 0.12, halfD + 0.12].map((pz) => (
          <mesh key={`post-${px}-${pz}`} position={[px, 2.4, pz]} castShadow={shadows}>
            <boxGeometry args={[0.18, 3.4, 0.18]} />
            <primitive object={mats.darkOak} attach="material" />
          </mesh>
        ))
      )}

      {/* Horizontal Oak Wall Plates & Floor Beam */}
      {[0.72, 2.42, 4.08].map((py, idx) => (
        <mesh key={`plate-${idx}`} position={[0, py, 0]} castShadow={shadows}>
          <boxGeometry args={[width + 0.38, 0.16, depth + 0.38]} />
          <primitive object={mats.darkOak} attach="material" />
        </mesh>
      ))}

      {/* Diagonal Half-Timber Braces on Front & Back */}
      {[-1, 1].map((side) =>
        [-1, 1].map((dir) => (
          <mesh
            key={`brace-${side}-${dir}`}
            position={[dir * (width * 0.26), 3.25, side * (halfD + 0.14)]}
            rotation={[0, 0, dir * 0.62]}
          >
            <boxGeometry args={[0.12, 1.65, 0.1]} />
            <primitive object={mats.darkOak} attach="material" />
          </mesh>
        ))
      )}

      {/* Steep Pitched Shingled Gable Roof */}
      <mesh
        geometry={roofGeo}
        material={mats.shingleRoof}
        position={[0, 4.1, 0]}
        scale={[width + 0.7, 2.25, depth + 0.65]}
        castShadow={shadows}
        receiveShadow
      />

      {/* Oak Plank Entrance Door with Stone Step & Iron Hinges */}
      <group position={[0, 0, halfD + 0.02]}>
        <mesh position={[0, 0.08, 0.26]} receiveShadow>
          <boxGeometry args={[1.35, 0.16, 0.55]} />
          <primitive object={mats.castleStone} attach="material" />
        </mesh>
        <mesh position={[0, 1.12, 0]} castShadow>
          <boxGeometry args={[1.15, 1.85, 0.16]} />
          <primitive object={mats.darkOak} attach="material" />
        </mesh>
        <mesh position={[0, 1.05, 0.04]}>
          <boxGeometry args={[0.88, 1.68, 0.12]} />
          <primitive object={mats.warmTimber} attach="material" />
        </mesh>
        {[-0.45, 0.35].map((hy, idx) => (
          <mesh key={`hinge-${idx}`} position={[-0.14, 1.05 + hy, 0.11]}>
            <boxGeometry args={[0.56, 0.06, 0.03]} />
            <primitive object={mats.wroughtIron} attach="material" />
          </mesh>
        ))}
      </group>

      {/* Recessed Mullioned Windows with Warm Hearth Glow & Shutters */}
      {[-1.35, 1.35].map((wx) => (
        <group key={`win-${wx}`} position={[wx, 3.28, halfD + 0.15]}>
          <mesh>
            <boxGeometry args={[0.88, 0.96, 0.12]} />
            <primitive object={mats.darkOak} attach="material" />
          </mesh>
          <mesh position={[0, 0, 0.02]}>
            <boxGeometry args={[0.64, 0.72, 0.1]} />
            <primitive object={mats.warmWindow} attach="material" />
          </mesh>
          <mesh position={[0, 0, 0.08]}>
            <boxGeometry args={[0.06, 0.74, 0.04]} />
            <primitive object={mats.darkOak} attach="material" />
          </mesh>
          <mesh position={[0, 0, 0.08]}>
            <boxGeometry args={[0.66, 0.06, 0.04]} />
            <primitive object={mats.darkOak} attach="material" />
          </mesh>
          {[-0.48, 0.48].map((sx) => (
            <mesh key={`sh-${sx}`} position={[sx, 0, 0.06]} rotation={[0, sx < 0 ? 0.35 : -0.35, 0]}>
              <boxGeometry args={[0.26, 0.82, 0.05]} />
              <primitive object={mats.warmTimber} attach="material" />
            </mesh>
          ))}
        </group>
      ))}

      {/* Stone Hearth Chimney Stack + Rising Woodsmoke */}
      <group position={[halfW * 0.62, 4.9, -halfD * 0.4]}>
        <mesh castShadow={shadows}>
          <boxGeometry args={[0.72, 2.2, 0.72]} />
          <primitive object={mats.castleStone} attach="material" />
        </mesh>
        <mesh position={[0, 1.15, 0]} castShadow>
          <boxGeometry args={[0.86, 0.16, 0.86]} />
          <primitive object={mats.castleStone} attach="material" />
        </mesh>
        {hasChimneySmoke && quality !== 'low' && (
          <AnimatedSmokePlume
            origin={[0, 1.35, 0]}
            color="#c4bfb5"
            count={30}
            riseHeight={6.5}
            spread={1.3}
            speed={0.18}
            opacity={0.15}
          />
        )}
      </group>
    </group>
  );
};

const MarketStall: React.FC<{
  position: [number, number, number];
  rotationY: number;
  mats: MedievalMatSet;
}> = ({ position, rotationY, mats }) => (
  <group position={position} rotation={[0, rotationY, 0]}>
    {/* Timber Counter & Posts */}
    <mesh position={[0, 0.55, 0]} castShadow receiveShadow>
      <boxGeometry args={[2.4, 0.9, 1.15]} />
      <primitive object={mats.warmTimber} attach="material" />
    </mesh>
    <mesh position={[0, 1.03, 0]} castShadow receiveShadow>
      <boxGeometry args={[2.55, 0.08, 1.28]} />
      <primitive object={mats.darkOak} attach="material" />
    </mesh>
    {[-1.12, 1.12].map((x) =>
      [-0.5, 0.5].map((z) => (
        <mesh key={`st-${x}-${z}`} position={[x, 1.3, z]} castShadow>
          <boxGeometry args={[0.11, 2.6, 0.11]} />
          <primitive object={mats.darkOak} attach="material" />
        </mesh>
      ))
    )}
    {/* Slanted Cloth Awning */}
    <mesh position={[0, 2.48, 0.08]} rotation={[0.24, 0, 0]} castShadow>
      <boxGeometry args={[2.7, 0.07, 1.55]} />
      <primitive object={mats.redAwning} attach="material" />
    </mesh>
    {/* Goods on Display: Crates & Ceramic Jars */}
    <mesh position={[-0.65, 1.24, 0.1]} castShadow>
      <boxGeometry args={[0.48, 0.34, 0.42]} />
      <primitive object={mats.warmTimber} attach="material" />
    </mesh>
    {[0.25, 0.58].map((bx, i) => (
      <mesh key={`jar-${i}`} position={[bx, 1.22, -0.05]} castShadow>
        <cylinderGeometry args={[0.11, 0.15, 0.3, 12]} />
        <primitive object={mats.castleStone} attach="material" />
      </mesh>
    ))}
    {/* Coopered Barrel Next to Stall */}
    <group position={[1.45, 0, 0.25]}>
      <mesh position={[0, 0.42, 0]} castShadow receiveShadow>
        <cylinderGeometry args={[0.3, 0.28, 0.84, 14]} />
        <primitive object={mats.warmTimber} attach="material" />
      </mesh>
      {[0.18, 0.66].map((hy, i) => (
        <mesh key={i} position={[0, hy, 0]}>
          <cylinderGeometry args={[0.315, 0.315, 0.05, 14]} />
          <primitive object={mats.wroughtIron} attach="material" />
        </mesh>
      ))}
    </group>
  </group>
);

const StoneVillageWell: React.FC<{
  position: [number, number, number];
  mats: MedievalMatSet;
  roofGeo: THREE.BufferGeometry;
}> = ({ position, mats, roofGeo }) => (
  <group position={position}>
    <mesh position={[0, 0.45, 0]} castShadow receiveShadow>
      <cylinderGeometry args={[0.92, 0.98, 0.9, 16]} />
      <primitive object={mats.castleStone} attach="material" />
    </mesh>
    <mesh position={[0, 0.88, 0]} rotation={[-Math.PI / 2, 0, 0]}>
      <circleGeometry args={[0.68, 16]} />
      <meshStandardMaterial color="#122128" roughness={0.12} metalness={0.2} />
    </mesh>
    {[-0.74, 0.74].map((x) => (
      <mesh key={x} position={[x, 1.45, 0]} castShadow>
        <boxGeometry args={[0.14, 1.65, 0.14]} />
        <primitive object={mats.darkOak} attach="material" />
      </mesh>
    ))}
    <mesh position={[0, 1.72, 0]} rotation={[0, 0, Math.PI / 2]} castShadow>
      <cylinderGeometry args={[0.07, 0.07, 1.45, 10]} />
      <primitive object={mats.warmTimber} attach="material" />
    </mesh>
    <mesh
      geometry={roofGeo}
      material={mats.shingleRoof}
      position={[0, 2.22, 0]}
      scale={[1.95, 0.9, 1.55]}
      castShadow
    />
  </group>
);

const CastellanSealArtifact: React.FC<{
  target: WorldRenderProps['world']['interactiveObjects'][number];
  mats: MedievalMatSet;
  focused: boolean;
}> = ({ target, mats, focused }) => {
  const flameRef = useRef<THREE.Mesh>(null);
  useFrame(({ clock }) => {
    if (flameRef.current) {
      flameRef.current.scale.y = 1 + Math.sin(clock.getElapsedTime() * 8) * 0.14;
    }
  });

  return (
    <InteractiveArtifact
      target={target}
      ringPosition={[target.position[0], 0.05, target.position[2]]}
      ringRadius={0.95}
    >
      <group position={[target.position[0], 0, target.position[2]]} rotation={[0, 0.35, 0]}>
        {/* Flagstone Base */}
        <mesh position={[0, 0.06, 0]} receiveShadow>
          <boxGeometry args={[1.5, 0.12, 1.15]} />
          <primitive object={mats.castleStone} attach="material" />
        </mesh>
        {/* Heavy Oak Charter Table */}
        {[-0.52, 0.52].map((lx) =>
          [-0.36, 0.36].map((lz) => (
            <mesh key={`leg-${lx}-${lz}`} position={[lx, 0.52, lz]} castShadow>
              <boxGeometry args={[0.11, 0.88, 0.11]} />
              <primitive object={mats.darkOak} attach="material" />
            </mesh>
          ))
        )}
        <mesh position={[0, 0.32, 0]} castShadow>
          <boxGeometry args={[1.05, 0.08, 0.1]} />
          <primitive object={mats.darkOak} attach="material" />
        </mesh>
        <mesh position={[0, 0.98, 0]} castShadow receiveShadow>
          <boxGeometry args={[1.3, 0.1, 0.92]} />
          <primitive object={mats.warmTimber} attach="material" />
        </mesh>
        {/* Velvet Banner Runner */}
        <mesh position={[0, 1.036, 0]}>
          <boxGeometry args={[0.56, 0.02, 0.95]} />
          <primitive object={mats.redAwning} attach="material" />
        </mesh>
        {/* Unrolled Royal Parchment Charter */}
        <mesh position={[-0.08, 1.055, 0]} rotation={[0, -0.06, 0]} castShadow>
          <boxGeometry args={[0.54, 0.02, 0.66]} />
          <primitive object={mats.parchment} attach="material" />
        </mesh>
        {/* Scroll Roll Ends */}
        {[-0.33, 0.33].map((sz) => (
          <mesh key={`roll-${sz}`} position={[-0.08, 1.075, sz]} rotation={[0, -0.06, Math.PI / 2]}>
            <cylinderGeometry args={[0.032, 0.032, 0.54, 12]} />
            <primitive object={mats.parchment} attach="material" />
          </mesh>
        ))}
        {/* Crimson Wax Seal Medallion + Brass Signet */}
        <mesh position={[0.04, 1.075, 0.16]} castShadow>
          <cylinderGeometry args={[0.095, 0.105, 0.025, 18]} />
          <primitive object={mats.waxSeal} attach="material" />
        </mesh>
        <mesh position={[0.04, 1.09, 0.16]}>
          <torusGeometry args={[0.065, 0.012, 8, 20]} />
          <primitive object={mats.bellBronze} attach="material" />
        </mesh>
        {/* Brass Candlestick & Flame */}
        <mesh position={[0.38, 1.12, -0.18]} castShadow>
          <cylinderGeometry args={[0.035, 0.07, 0.16, 12]} />
          <primitive object={mats.bellBronze} attach="material" />
        </mesh>
        <mesh position={[0.38, 1.25, -0.18]} castShadow>
          <cylinderGeometry args={[0.025, 0.028, 0.12, 10]} />
          <primitive object={mats.parchment} attach="material" />
        </mesh>
        <mesh ref={flameRef} position={[0.38, 1.35, -0.18]}>
          <coneGeometry args={[0.026, 0.08, 8]} />
          <meshBasicMaterial color="#ffd57a" />
        </mesh>
        <pointLight
          position={[0.25, 1.65, 0]}
          color="#f2b25c"
          intensity={focused ? 5.0 : 2.2}
          distance={5}
        />
      </group>
    </InteractiveArtifact>
  );
};

const VillageBellArtifact: React.FC<{
  target: WorldRenderProps['world']['interactiveObjects'][number];
  mats: MedievalMatSet;
  bellGeo: THREE.BufferGeometry;
  roofGeo: THREE.BufferGeometry;
  focused: boolean;
}> = ({ target, mats, bellGeo, roofGeo, focused }) => {
  const bellSwingRef = useRef<THREE.Group>(null);
  useFrame(({ clock }) => {
    if (bellSwingRef.current) {
      const amp = focused ? 0.14 : 0.045;
      bellSwingRef.current.rotation.x = Math.sin(clock.getElapsedTime() * 1.6) * amp;
    }
  });

  return (
    <InteractiveArtifact
      target={target}
      ringPosition={[target.position[0], 0.05, target.position[2]]}
      ringRadius={1.05}
    >
      <group position={[target.position[0], 0, target.position[2]]} rotation={[0, -0.35, 0]}>
        {/* Beveled Ashlar Stone Base */}
        <mesh position={[0, 0.18, 0]} castShadow receiveShadow>
          <boxGeometry args={[1.65, 0.36, 1.65]} />
          <primitive object={mats.castleStone} attach="material" />
        </mesh>
        {/* 4 Timber Belfry Posts + Knee Braces */}
        {[-0.64, 0.64].map((x) =>
          [-0.64, 0.64].map((z) => (
            <mesh key={`bp-${x}-${z}`} position={[x, 1.48, z]} castShadow>
              <boxGeometry args={[0.14, 2.35, 0.14]} />
              <primitive object={mats.darkOak} attach="material" />
            </mesh>
          ))
        )}
        {/* Top Tie Beams */}
        <mesh position={[0, 2.55, 0]} castShadow>
          <boxGeometry args={[1.52, 0.14, 1.52]} />
          <primitive object={mats.darkOak} attach="material" />
        </mesh>
        {/* Pitched Shingled Belfry Roof */}
        <mesh
          geometry={roofGeo}
          material={mats.shingleRoof}
          position={[0, 2.6, 0]}
          scale={[1.85, 0.92, 1.85]}
          castShadow
        />
        {/* Swinging Timber Headstock & Lathe-Turned Bronze Bell */}
        <group ref={bellSwingRef} position={[0, 2.24, 0]}>
          <mesh castShadow>
            <boxGeometry args={[1.15, 0.16, 0.18]} />
            <primitive object={mats.warmTimber} attach="material" />
          </mesh>
          <mesh geometry={bellGeo} material={mats.bellBronze} position={[0, -0.78, 0]} castShadow />
          {/* Iron Clapper */}
          <mesh position={[0, -0.72, 0]}>
            <sphereGeometry args={[0.075, 10, 8]} />
            <primitive object={mats.wroughtIron} attach="material" />
          </mesh>
        </group>
        <pointLight
          position={[0, 1.85, 0.4]}
          color="#e8b86d"
          intensity={focused ? 4.8 : 1.6}
          distance={5}
        />
      </group>
    </InteractiveArtifact>
  );
};

export const MedievalWorld: React.FC<WorldRenderProps> = ({
  world,
  quality,
  activeTargetId,
  guidedTargetId,
}) => {
  const mats = useMedievalMaterials(quality);
  const shadows = quality !== 'low';
  const roofGeo = useMemo(() => createGableRoofGeometry(1, 1, 1), []);
  const bellGeo = useMemo(() => createBronzeBellGeometry(), []);

  useEffect(() => {
    return () => {
      mats.dispose();
      roofGeo.dispose();
      bellGeo.dispose();
    };
  }, [mats, roofGeo, bellGeo]);

  const sealTarget = world.interactiveObjects.find((t) => t.id === 'castle-seal');
  const bellTarget = world.interactiveObjects.find((t) => t.id === 'village-bell');
  const portalTarget = world.interactiveObjects.find((t) => t.category === 'portal');

  return (
    <group>
      {/* Rolling Verdant Valley Hills Encircling Ashenford */}
      <RollingTerrain
        innerFlatRadius={21}
        outerRadius={148}
        heightScale={8.5}
        seed={17}
        material={mats.meadowEarth}
        yOffset={-0.06}
      />

      {/* Central Packed Earth Village Ground */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.02, -3]} receiveShadow={shadows}>
        <planeGeometry args={[48, 56]} />
        <primitive object={mats.meadowEarth} attach="material" />
      </mesh>

      {/* Main Textured Cobblestone Village High Street */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.012, -2]} receiveShadow={shadows}>
        <planeGeometry args={[5.4, 38]} />
        <primitive object={mats.cobbleRoad} attach="material" />
      </mesh>
      {/* Stone Road Curbs */}
      {[-2.82, 2.82].map((cx) => (
        <mesh key={`curb-${cx}`} position={[cx, 0.05, -2]} receiveShadow={shadows}>
          <boxGeometry args={[0.26, 0.1, 38]} />
          <primitive object={mats.castleStone} attach="material" />
        </mesh>
      ))}

      {/* Monumental Castle Curtain Wall, Gatehouse Portcullis & Keep Donjon */}
      <group position={[0, 0, -19.4]}>
        {[-9.2, 9.2].map((wx) => (
          <group key={`wall-${wx}`} position={[wx, 0, 0]}>
            <mesh position={[0, 3.6, 0]} castShadow={shadows} receiveShadow>
              <boxGeometry args={[13.2, 7.2, 1.9]} />
              <primitive object={mats.castleStone} attach="material" />
            </mesh>
            {/* Parapet Walkway Stringcourse & Corbel Brackets */}
            <mesh position={[0, 7.05, 0.85]} castShadow={shadows}>
              <boxGeometry args={[13.2, 0.28, 0.5]} />
              <primitive object={mats.castleStone} attach="material" />
            </mesh>
            {/* Individual Crenellated Battlement Merlons */}
            {[-5.4, -3.6, -1.8, 0, 1.8, 3.6, 5.4].map((mx) => (
              <React.Fragment key={`merlon-${mx}`}>
                <mesh position={[mx, 7.65, 0.45]} castShadow={shadows}>
                  <boxGeometry args={[1.05, 0.95, 0.55]} />
                  <primitive object={mats.castleStone} attach="material" />
                </mesh>
                <mesh position={[mx, 6.75, 0.98]}>
                  <boxGeometry args={[0.32, 0.42, 0.28]} />
                  <primitive object={mats.castleStone} attach="material" />
                </mesh>
              </React.Fragment>
            ))}
          </group>
        ))}

        {/* Gatehouse Arch Bridge, Iron Portcullis & Heraldic Banners */}
        <mesh position={[0, 6.4, 0]} castShadow={shadows} receiveShadow>
          <boxGeometry args={[5.6, 2.2, 2.0]} />
          <primitive object={mats.castleStone} attach="material" />
        </mesh>
        {[-1.8, 0, 1.8].map((mx) => (
          <mesh key={`gate-m-${mx}`} position={[mx, 7.88, 0.55]} castShadow={shadows}>
            <boxGeometry args={[1.05, 0.9, 0.55]} />
            <primitive object={mats.castleStone} attach="material" />
          </mesh>
        ))}
        {/* Raised Wrought-Iron Portcullis Grille Behind Gate Opening */}
        <group position={[0, 4.35, -0.35]}>
          {[-1.8, -1.2, -0.6, 0, 0.6, 1.2, 1.8].map((px) => (
            <mesh key={`pg-${px}`} position={[px, 0, 0]}>
              <boxGeometry args={[0.09, 2.2, 0.09]} />
              <primitive object={mats.wroughtIron} attach="material" />
            </mesh>
          ))}
          {[-0.7, 0, 0.7].map((py) => (
            <mesh key={`ph-${py}`} position={[0, py, 0]}>
              <boxGeometry args={[4.4, 0.09, 0.09]} />
              <primitive object={mats.wroughtIron} attach="material" />
            </mesh>
          ))}
        </group>
        {/* Crimson & Gold Heraldic Castle Banners */}
        {[-3.4, 3.4].map((bx) => (
          <group key={`banner-${bx}`} position={[bx, 5.2, 1.06]}>
            <mesh position={[0, 1.05, 0]}>
              <boxGeometry args={[0.92, 0.08, 0.08]} />
              <primitive object={mats.darkOak} attach="material" />
            </mesh>
            <mesh position={[0, 0, 0]} castShadow>
              <boxGeometry args={[0.78, 2.1, 0.04]} />
              <primitive object={mats.redAwning} attach="material" />
            </mesh>
            <mesh position={[0, 0.2, 0.03]}>
              <boxGeometry args={[0.28, 0.36, 0.02]} />
              <primitive object={mats.bellBronze} attach="material" />
            </mesh>
          </group>
        ))}

        {/* Towering Central Keep Donjon with Corner Turrets & Arched Windows */}
        <group position={[0, 0, -9.2]}>
          <mesh position={[0, 7.4, 0]} castShadow={shadows} receiveShadow>
            <boxGeometry args={[9.4, 14.8, 8.8]} />
            <primitive object={mats.castleStone} attach="material" />
          </mesh>
          {/* Battlement Cornice Around Keep */}
          <mesh position={[0, 14.65, 0]} castShadow={shadows}>
            <boxGeometry args={[10.1, 0.55, 9.5]} />
            <primitive object={mats.castleStone} attach="material" />
          </mesh>
          <mesh
            geometry={roofGeo}
            material={mats.shingleRoof}
            position={[0, 14.9, 0]}
            scale={[9.8, 3.4, 9.0]}
            castShadow={shadows}
          />
          {/* Corner Bartizan Turrets */}
          {[-4.6, 4.6].map((tx) =>
            [-4.2, 4.2].map((tz) => (
              <group key={`kt-${tx}-${tz}`} position={[tx, 14.2, tz]}>
                <mesh position={[0, 0.85, 0]} castShadow={shadows}>
                  <cylinderGeometry args={[0.95, 0.82, 1.9, 12]} />
                  <primitive object={mats.castleStone} attach="material" />
                </mesh>
                <mesh position={[0, 2.5, 0]} castShadow={shadows}>
                  <coneGeometry args={[1.1, 1.65, 12]} />
                  <primitive object={mats.shingleRoof} attach="material" />
                </mesh>
              </group>
            ))
          )}
          {/* Vertical Pilaster Buttresses */}
          {[-4.2, 0, 4.2].map((bx) => (
            <mesh key={`but-${bx}`} position={[bx, 6.8, 4.42]} castShadow={shadows}>
              <boxGeometry args={[0.95, 13.6, 0.72]} />
              <primitive object={mats.castleStone} attach="material" />
            </mesh>
          ))}
          {/* Warm Hearth-Lit Keep Great Hall Windows */}
          {[-2.1, 2.1].map((wx) =>
            [9.6, 12.2].map((wy) => (
              <group key={`kw-${wx}-${wy}`} position={[wx, wy, 4.46]}>
                <mesh>
                  <boxGeometry args={[0.72, 1.35, 0.14]} />
                  <primitive object={mats.darkOak} attach="material" />
                </mesh>
                <mesh position={[0, 0, 0.03]}>
                  <boxGeometry args={[0.48, 1.12, 0.12]} />
                  <primitive object={mats.warmWindow} attach="material" />
                </mesh>
              </group>
            ))
          )}
        </group>
      </group>

      {/* Twin Flanking Drum Towers with Arrow Slits, Corbel Cornice & Conical Roofs */}
      {[-7.2, 7.2].map((tx) => (
        <group key={`tower-${tx}`} position={[tx, 0, -18.5]}>
          <mesh position={[0, 0.45, 0]} castShadow={shadows} receiveShadow>
            <cylinderGeometry args={[2.25, 2.55, 0.9, 24]} />
            <primitive object={mats.castleStone} attach="material" />
          </mesh>
          <mesh position={[0, 5.4, 0]} castShadow={shadows} receiveShadow>
            <cylinderGeometry args={[1.95, 2.15, 9.0, 24]} />
            <primitive object={mats.castleStone} attach="material" />
          </mesh>
          {/* Arrow-Slit Embrasures */}
          {[3.5, 6.8].map((ay) => (
            <mesh key={`slit-${ay}`} position={[0, ay, 2.02]}>
              <boxGeometry args={[0.16, 0.95, 0.18]} />
              <primitive object={mats.wroughtIron} attach="material" />
            </mesh>
          ))}
          <mesh position={[0, 10.05, 0]} castShadow={shadows}>
            <cylinderGeometry args={[2.22, 1.98, 0.54, 24]} />
            <primitive object={mats.castleStone} attach="material" />
          </mesh>
          <mesh position={[0, 11.98, 0]} castShadow={shadows}>
            <coneGeometry args={[2.38, 3.45, 24]} />
            <primitive object={mats.shingleRoof} attach="material" />
          </mesh>
          <mesh position={[0, 13.9, 0]}>
            <cylinderGeometry args={[0.04, 0.06, 0.9, 8]} />
            <primitive object={mats.wroughtIron} attach="material" />
          </mesh>
        </group>
      ))}

      {/* Four Distinct Half-Timbered Village Cottages Flanking the High Street */}
      <HalfTimberCottage
        position={[-9.7, 0, 4.5]}
        rotationY={Math.PI / 2}
        width={4.6}
        depth={5.2}
        mats={mats}
        roofGeo={roofGeo}
        quality={quality}
      />
      <HalfTimberCottage
        position={[-9.8, 0, -8.5]}
        rotationY={Math.PI / 2}
        width={5.0}
        depth={5.4}
        mats={mats}
        roofGeo={roofGeo}
        quality={quality}
        hasChimneySmoke={false}
      />
      <HalfTimberCottage
        position={[9.7, 0, 4.5]}
        rotationY={-Math.PI / 2}
        width={4.8}
        depth={5.2}
        mats={mats}
        roofGeo={roofGeo}
        quality={quality}
        hasChimneySmoke={false}
      />
      <HalfTimberCottage
        position={[9.8, 0, -8.5]}
        rotationY={-Math.PI / 2}
        width={4.9}
        depth={5.4}
        mats={mats}
        roofGeo={roofGeo}
        quality={quality}
      />

      {/* Market Stalls & Stone Village Well */}
      <MarketStall position={[-4.9, 0, 0.4]} rotationY={1.32} mats={mats} />
      <MarketStall position={[4.9, 0, -0.7]} rotationY={-1.42} mats={mats} />
      <StoneVillageWell position={[4.5, 0, 5.5]} mats={mats} roofGeo={roofGeo} />

      {/* Wooden Merchant Cart */}
      <group position={[-4.7, 0, 6.7]} rotation={[0, 0.28, 0]}>
        <mesh position={[0, 0.62, 0]} castShadow receiveShadow>
          <boxGeometry args={[1.35, 0.36, 2.1]} />
          <primitive object={mats.warmTimber} attach="material" />
        </mesh>
        {[-0.78, 0.78].map((wx) =>
          [-0.65, 0.65].map((wz) => (
            <mesh key={`cw-${wx}-${wz}`} position={[wx, 0.44, wz]} rotation={[0, 0, Math.PI / 2]} castShadow>
              <cylinderGeometry args={[0.42, 0.42, 0.1, 14]} />
              <primitive object={mats.darkOak} attach="material" />
            </mesh>
          ))
        )}
        <mesh position={[0, 1.0, 0.25]} castShadow>
          <cylinderGeometry args={[0.28, 0.26, 0.72, 12]} />
          <primitive object={mats.warmTimber} attach="material" />
        </mesh>
      </group>

      {/* Broadleaf Valley Oak Trees & Field Boulders */}
      <BroadleafTree
        position={[-11.5, 0, -2.2]}
        scale={1.08}
        seed={3}
        barkMaterial={mats.darkOak}
        foliageMaterial={mats.oakLeaf}
        castShadow={shadows}
      />
      <BroadleafTree
        position={[11.2, 0, -2.5]}
        scale={1.15}
        seed={7}
        barkMaterial={mats.darkOak}
        foliageMaterial={mats.oakLeaf}
        castShadow={shadows}
      />
      <BroadleafTree
        position={[-16.5, 0.1, -13]}
        scale={1.35}
        seed={12}
        barkMaterial={mats.darkOak}
        foliageMaterial={mats.oakLeaf}
        castShadow={false}
      />
      <BroadleafTree
        position={[16.2, 0.1, -12]}
        scale={1.25}
        seed={19}
        barkMaterial={mats.darkOak}
        foliageMaterial={mats.oakLeaf}
        castShadow={false}
      />
      <DisplacedRock position={[-13.5, 0.35, 9.5]} scale={[1.4, 0.9, 1.1]} seed={5} material={mats.castleStone} />
      <DisplacedRock position={[13.2, 0.3, 10.2]} scale={[1.2, 0.8, 1.3]} seed={9} material={mats.castleStone} />

      {/* Wrought-Iron Village Brazier Posts Lighting the Cobblestone Street */}
      {[
        [-3.4, 7.5],
        [3.4, 7.5],
        [-3.4, -10.5],
        [3.4, -10.5],
      ].map(([lx, lz], i) => (
        <group key={`torch-${i}`} position={[lx, 0, lz]}>
          <mesh position={[0, 1.15, 0]} castShadow>
            <cylinderGeometry args={[0.055, 0.085, 2.3, 8]} />
            <primitive object={mats.wroughtIron} attach="material" />
          </mesh>
          <mesh position={[0, 2.35, 0]}>
            <cylinderGeometry args={[0.24, 0.13, 0.25, 10]} />
            <primitive object={mats.wroughtIron} attach="material" />
          </mesh>
          <mesh position={[0, 2.55, 0]}>
            <coneGeometry args={[0.14, 0.32, 8]} />
            <meshBasicMaterial color="#ffb452" />
          </mesh>
          {quality !== 'low' && i >= 2 && (
            <pointLight position={[0, 2.75, 0]} color="#f0a854" intensity={6.5} distance={10} decay={1.8} />
          )}
        </group>
      ))}

      {/* Interactive Medieval Artifacts */}
      {sealTarget && (
        <CastellanSealArtifact
          target={sealTarget}
          mats={mats}
          focused={activeTargetId === sealTarget.id || guidedTargetId === sealTarget.id}
        />
      )}
      {bellTarget && (
        <VillageBellArtifact
          target={bellTarget}
          mats={mats}
          bellGeo={bellGeo}
          roofGeo={roofGeo}
          focused={activeTargetId === bellTarget.id || guidedTargetId === bellTarget.id}
        />
      )}
      {portalTarget && (
        <EraChronosPortal
          world={world}
          target={portalTarget}
          frameMaterial={mats.castleStone}
          trimMaterial={mats.wroughtIron}
          daisMaterial={mats.cobbleRoad}
        />
      )}

      <AtmosphericMotes quality={quality} color="#e3d5b2" bounds={[26, 8, 32]} sizeScale={20} />
    </group>
  );
};
